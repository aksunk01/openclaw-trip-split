const express = require('express');
const db = require('../db');

const router = express.Router();

router.get('/trips/:tripId/tags', async (req, res) => {
  const tags = await db('user_tags').where({ trip_id: req.params.tripId }).orderBy('id');
  res.json(tags);
});

router.post('/trips/:tripId/tags', async (req, res) => {
  const { name } = req.body;
  if (!name || typeof name !== 'string' || !name.trim()) {
    return res.status(400).json({ error: 'Participant name is required.' });
  }
  const tripId = Number(req.params.tripId);
  const existing = await db('user_tags')
    .where({ trip_id: tripId })
    .whereRaw('lower(name) = lower(?)', [name.trim()])
    .first();
  if (existing) {
    return res.status(409).json({ error: 'A participant with that name already exists on this trip.' });
  }
  const [row] = await db('user_tags').insert({ name: name.trim(), trip_id: tripId }).returning('id');
  res.status(201).json({ id: row.id ?? row });
});

router.put('/tags/:id', async (req, res) => {
  const { name } = req.body;
  if (!name || typeof name !== 'string' || !name.trim()) {
    return res.status(400).json({ error: 'Participant name is required.' });
  }
  const tag = await db('user_tags').where({ id: req.params.id }).first();
  if (!tag) return res.status(404).json({ error: 'Participant not found' });

  const dup = await db('user_tags')
    .where({ trip_id: tag.trip_id })
    .whereNot({ id: tag.id })
    .whereRaw('lower(name) = lower(?)', [name.trim()])
    .first();
  if (dup) return res.status(409).json({ error: 'A participant with that name already exists on this trip.' });

  await db('user_tags').where({ id: req.params.id }).update({ name: name.trim() });
  res.json({ success: true });
});

router.get('/tags/:id/transactions', async (req, res) => {
  const tagId = Number(req.params.id);
  const owned = await db('transactions').where({ owner_tag_id: tagId });
  res.json(owned);
});

router.delete('/tags/:id', async (req, res) => {
  try {
    await db('user_tags').where({ id: req.params.id }).del();
    res.json({ success: true });
  } catch (err) {
    if (/FOREIGN KEY/i.test(err.message)) {
      return res
        .status(409)
        .json({ error: 'This person owns expenses. Reassign or delete those expenses first.' });
    }
    throw err;
  }
});

module.exports = router;
