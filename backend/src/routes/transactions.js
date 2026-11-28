const express = require('express');
const multer = require('multer');
const path = require('path');
const db = require('../db');
const { validateSplitTotal } = require('../services/splits');

const router = express.Router();
const upload = multer({ dest: path.join(__dirname, '../../uploads') });

const CATEGORIES = ['food', 'transport', 'lodging', 'activities', 'other'];
const SPLIT_TYPES = ['equal', 'exact', 'percentage'];

function parseSplits(body) {
  try {
    const raw = JSON.parse(body.split_tags || '[]');
    if (!Array.isArray(raw)) return [];
    // Each entry is either a tag id (equal split) or { tag_id, value } (exact/percentage)
    return raw.map((entry) =>
      typeof entry === 'object' && entry !== null
        ? { user_tag_id: Number(entry.tag_id), value: entry.value !== undefined ? Number(entry.value) : null }
        : { user_tag_id: Number(entry), value: null }
    );
  } catch {
    return [];
  }
}

async function attachSplits(transactions) {
  const ids = transactions.map((t) => t.id);
  if (!ids.length) return transactions;
  const splits = await db('transaction_splits').whereIn('transaction_id', ids);
  const tags = await db('user_tags').whereIn(
    'id',
    splits.map((s) => s.user_tag_id)
  );
  const tagById = Object.fromEntries(tags.map((t) => [t.id, t]));
  return transactions.map((tx) => ({
    ...tx,
    splits: splits
      .filter((s) => s.transaction_id === tx.id)
      .map((s) => ({ ...tagById[s.user_tag_id], value: s.value })),
    split_tag_ids: splits.filter((s) => s.transaction_id === tx.id).map((s) => s.user_tag_id)
  }));
}

router.get('/trips/:tripId/transactions', async (req, res) => {
  const txs = await db('transactions').where({ trip_id: req.params.tripId }).orderBy('occurred_at', 'desc');
  const owners = await db('user_tags').whereIn(
    'id',
    txs.map((t) => t.owner_tag_id)
  );
  const ownerById = Object.fromEntries(owners.map((o) => [o.id, o]));
  const withSplits = await attachSplits(txs);
  res.json(withSplits.map((tx) => ({ ...tx, owner_name: ownerById[tx.owner_tag_id]?.name || 'Unknown' })));
});

router.post('/trips/:tripId/transactions', upload.single('receipt'), async (req, res) => {
  const { amount, description, owner_tag_id, category, split_type, occurred_at } = req.body;
  if (!description || !amount || !owner_tag_id) {
    return res.status(400).json({ error: 'Description, amount, and owner are required.' });
  }
  if (Number(amount) <= 0) return res.status(400).json({ error: 'Amount must be greater than zero.' });

  const splitType = SPLIT_TYPES.includes(split_type) ? split_type : 'equal';
  const splits = parseSplits(req.body);
  if (!splits.length) return res.status(400).json({ error: 'At least one split participant is required.' });

  const fakeTx = { amount: Number(amount), split_type: splitType };
  if (!validateSplitTotal(fakeTx, splits)) {
    return res.status(400).json({ error: 'Split values do not add up to the transaction total.' });
  }

  const tripId = Number(req.params.tripId);
  const owner = await db('user_tags').where({ id: owner_tag_id, trip_id: tripId }).first();
  if (!owner) return res.status(400).json({ error: 'Owner must be a participant of this trip.' });

  const receiptUrl = req.file ? `/uploads/${req.file.filename}` : null;

  const [row] = await db('transactions')
    .insert({
      trip_id: tripId,
      amount: Number(amount),
      description: description.trim(),
      category: CATEGORIES.includes(category) ? category : 'other',
      split_type: splitType,
      receipt_url: receiptUrl,
      owner_tag_id: Number(owner_tag_id),
      occurred_at: occurred_at || new Date().toISOString().slice(0, 10)
    })
    .returning('id');
  const txId = row.id ?? row;

  await db('transaction_splits').insert(
    splits.map((s) => ({ transaction_id: txId, user_tag_id: s.user_tag_id, value: s.value }))
  );

  res.status(201).json({ id: txId });
});

router.put('/trips/:tripId/transactions/:txId', upload.single('receipt'), async (req, res) => {
  const { amount, description, owner_tag_id, category, split_type, occurred_at } = req.body;
  const tx = await db('transactions').where({ id: req.params.txId }).first();
  if (!tx) return res.status(404).json({ error: 'Transaction not found' });

  const splitType = SPLIT_TYPES.includes(split_type) ? split_type : tx.split_type;
  const splits = parseSplits(req.body);
  if (!splits.length) return res.status(400).json({ error: 'At least one split participant is required.' });

  const nextAmount = amount !== undefined ? Number(amount) : Number(tx.amount);
  if (!validateSplitTotal({ amount: nextAmount, split_type: splitType }, splits)) {
    return res.status(400).json({ error: 'Split values do not add up to the transaction total.' });
  }

  const updates = {
    amount: nextAmount,
    description: (description ?? tx.description).trim(),
    owner_tag_id: Number(owner_tag_id ?? tx.owner_tag_id),
    category: CATEGORIES.includes(category) ? category : tx.category,
    split_type: splitType,
    occurred_at: occurred_at || tx.occurred_at
  };
  if (req.file) updates.receipt_url = `/uploads/${req.file.filename}`;

  await db('transactions').where({ id: req.params.txId }).update(updates);
  await db('transaction_splits').where({ transaction_id: req.params.txId }).del();
  await db('transaction_splits').insert(
    splits.map((s) => ({ transaction_id: Number(req.params.txId), user_tag_id: s.user_tag_id, value: s.value }))
  );

  res.json({ success: true });
});

router.delete('/trips/:tripId/transactions', async (req, res) => {
  const { ids } = req.body;
  if (!Array.isArray(ids) || ids.length === 0) {
    return res.status(400).json({ error: 'Array of transaction IDs is required.' });
  }
  await db('transactions')
    .where({ trip_id: req.params.tripId })
    .whereIn('id', ids.map(Number))
    .del();
  res.json({ success: true });
});

module.exports = router;
