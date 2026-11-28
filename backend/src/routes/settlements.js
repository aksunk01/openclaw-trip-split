const express = require('express');
const db = require('../db');
const { computeShares } = require('../services/splits');
const { minimizeSettlements } = require('../services/settlement');

const router = express.Router();

async function netBalances(tripId) {
  const tags = await db('user_tags').where({ trip_id: tripId });
  const balances = Object.fromEntries(tags.map((t) => [t.id, 0]));

  const txs = await db('transactions').where({ trip_id: tripId });
  const splits = await db('transaction_splits').whereIn(
    'transaction_id',
    txs.map((t) => t.id)
  );

  for (const tx of txs) {
    const txSplits = splits.filter((s) => s.transaction_id === tx.id);
    if (!txSplits.length) continue;
    const shares = computeShares(tx, txSplits);
    for (const { user_tag_id, share } of shares) {
      if (user_tag_id !== tx.owner_tag_id) {
        balances[user_tag_id] = (balances[user_tag_id] ?? 0) - share;
        balances[tx.owner_tag_id] = (balances[tx.owner_tag_id] ?? 0) + share;
      }
    }
  }

  const confirmed = await db('settlements').where({ trip_id: tripId });
  for (const s of confirmed) {
    balances[s.from_tag_id] = (balances[s.from_tag_id] ?? 0) + Number(s.amount);
    balances[s.to_tag_id] = (balances[s.to_tag_id] ?? 0) - Number(s.amount);
  }

  return { tags, balances };
}

router.get('/trips/:tripId/balances', async (req, res) => {
  const { tags, balances } = await netBalances(req.params.tripId);
  res.json(tags.map((t) => ({ id: t.id, name: t.name, balance: Math.round((balances[t.id] || 0) * 100) / 100 })));
});

router.get('/trips/:tripId/settlements', async (req, res) => {
  const { tags, balances } = await netBalances(req.params.tripId);
  const transfers = minimizeSettlements(balances);
  const tagById = Object.fromEntries(tags.map((t) => [String(t.id), t]));
  res.json(
    transfers.map((t) => ({
      from: tagById[t.from],
      to: tagById[t.to],
      amount: t.amount
    }))
  );
});

router.post('/trips/:tripId/settlements', async (req, res) => {
  const { from_tag_id, to_tag_id, amount } = req.body;
  if (!from_tag_id || !to_tag_id || !amount || Number(amount) <= 0) {
    return res.status(400).json({ error: 'from_tag_id, to_tag_id, and a positive amount are required.' });
  }
  const [row] = await db('settlements')
    .insert({
      trip_id: Number(req.params.tripId),
      from_tag_id: Number(from_tag_id),
      to_tag_id: Number(to_tag_id),
      amount: Number(amount)
    })
    .returning('id');
  res.status(201).json({ id: row.id ?? row });
});

router.get('/trips/:tripId/settlements/history', async (req, res) => {
  const history = await db('settlements').where({ trip_id: req.params.tripId }).orderBy('settled_at', 'desc');
  const tags = await db('user_tags').where({ trip_id: req.params.tripId });
  const tagById = Object.fromEntries(tags.map((t) => [t.id, t]));
  res.json(
    history.map((h) => ({
      ...h,
      from: tagById[h.from_tag_id],
      to: tagById[h.to_tag_id]
    }))
  );
});

module.exports = router;
