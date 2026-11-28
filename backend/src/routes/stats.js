const express = require('express');
const db = require('../db');

const router = express.Router();

router.get('/trips/:tripId/stats', async (req, res) => {
  const tripId = req.params.tripId;
  const txs = await db('transactions').where({ trip_id: tripId });
  const owners = await db('user_tags').where({ trip_id: tripId });
  const ownerById = Object.fromEntries(owners.map((o) => [o.id, o]));

  const totalSpent = txs.reduce((sum, t) => sum + Number(t.amount), 0);

  const byCategory = {};
  const byParticipant = {};
  for (const t of txs) {
    byCategory[t.category] = (byCategory[t.category] || 0) + Number(t.amount);
    const name = ownerById[t.owner_tag_id]?.name || 'Unknown';
    byParticipant[name] = (byParticipant[name] || 0) + Number(t.amount);
  }

  const dates = txs.map((t) => t.occurred_at).filter(Boolean).sort();

  res.json({
    total_spent: Math.round(totalSpent * 100) / 100,
    transaction_count: txs.length,
    average_transaction: txs.length ? Math.round((totalSpent / txs.length) * 100) / 100 : 0,
    by_category: Object.entries(byCategory).map(([category, total]) => ({
      category,
      total: Math.round(total * 100) / 100
    })),
    by_participant: Object.entries(byParticipant).map(([name, total]) => ({
      name,
      total: Math.round(total * 100) / 100
    })),
    date_range: dates.length ? { start: dates[0], end: dates[dates.length - 1] } : null
  });
});

module.exports = router;
