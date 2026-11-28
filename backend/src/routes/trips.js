const express = require('express');
const db = require('../db');

const router = express.Router();

router.get('/trips', async (req, res) => {
  const trips = await db('trips').orderBy('created_at', 'desc');
  const stats = await db('transactions')
    .select('trip_id')
    .sum({ total: 'amount' })
    .count({ count: '*' })
    .groupBy('trip_id');
  const tagCounts = await db('user_tags').select('trip_id').count({ count: '*' }).groupBy('trip_id');

  const statsByTrip = Object.fromEntries(stats.map((s) => [s.trip_id, s]));
  const tagsByTrip = Object.fromEntries(tagCounts.map((t) => [t.trip_id, t.count]));

  res.json(
    trips.map((t) => ({
      ...t,
      total_spent: Number(statsByTrip[t.id]?.total || 0),
      transaction_count: Number(statsByTrip[t.id]?.count || 0),
      participant_count: Number(tagsByTrip[t.id] || 0)
    }))
  );
});

router.get('/trips/:id', async (req, res) => {
  const trip = await db('trips').where({ id: req.params.id }).first();
  if (!trip) return res.status(404).json({ error: 'Trip not found' });
  res.json(trip);
});

router.post('/trips', async (req, res) => {
  const { name, currency } = req.body;
  if (!name || typeof name !== 'string' || !name.trim()) {
    return res.status(400).json({ error: 'Trip name is required.' });
  }
  const [row] = await db('trips')
    .insert({ name: name.trim(), currency: currency || 'USD' })
    .returning('id');
  res.status(201).json({ id: row.id ?? row });
});

router.put('/trips/:id', async (req, res) => {
  const { name, currency, archived } = req.body;
  const trip = await db('trips').where({ id: req.params.id }).first();
  if (!trip) return res.status(404).json({ error: 'Trip not found' });

  const updates = {};
  if (name !== undefined) {
    if (typeof name !== 'string' || !name.trim()) {
      return res.status(400).json({ error: 'Trip name must be a non-empty string.' });
    }
    updates.name = name.trim();
  }
  if (currency !== undefined) updates.currency = currency;
  if (archived !== undefined) updates.archived = !!archived;

  await db('trips').where({ id: req.params.id }).update(updates);
  res.json({ success: true });
});

router.delete('/trips/:id', async (req, res) => {
  await db('trips').where({ id: req.params.id }).del();
  res.json({ success: true });
});

module.exports = router;
