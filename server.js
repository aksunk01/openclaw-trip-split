const express = require('express');
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { promisify } = require('util');

// Promisify needed fs functions – non‑blocking I/O
const readFile = promisify(fs.readFile);
const writeFile = promisify(fs.writeFile);
const rename = promisify(fs.rename);
const access = promisify(fs.access);

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static(__dirname));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

const upload = multer({ dest: 'uploads/' });

// ---------- Database (JSON file) ----------
const DB_FILE = path.join(__dirname, 'db.json');
const INITIAL_DATA = { trips: [], user_tags: [], transactions: [], transaction_splits: [] };

/**
 * Reads the JSON DB safely. If the file does not exist it is created with
 * a clean skeleton. Returns a cloned object to avoid accidental mutation.
 */
async function readDB() {
  try {
    await access(DB_FILE, fs.constants.F_OK);
  } catch (_) {
    // File missing – initialise it
    await writeFile(DB_FILE, JSON.stringify(INITIAL_DATA, null, 2));
    return JSON.parse(JSON.stringify(INITIAL_DATA));
  }
  const raw = await readFile(DB_FILE, 'utf8');
  try {
    return JSON.parse(raw);
  } catch (e) {
    console.error('Corrupted DB JSON – resetting to default:', e);
    await writeFile(DB_FILE, JSON.stringify(INITIAL_DATA, null, 2));
    return JSON.parse(JSON.stringify(INITIAL_DATA));
  }
}

/** Writes the DB atomically (temp‑file → rename) for crash‑safety. */
async function writeDB(data) {
  const tmpPath = `${DB_FILE}.tmp`;
  await writeFile(tmpPath, JSON.stringify(data, null, 2));
  await rename(tmpPath, DB_FILE);
}

// ---------- Helper for async route handlers ----------
const asyncHandler = fn => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

// ---------- Trips ----------
app.get('/api/trips', asyncHandler(async (req, res) => {
  const db = await readDB();
  res.json(db.trips);
}));

app.post('/api/trips', asyncHandler(async (req, res) => {
  const { name } = req.body;
  if (!name || typeof name !== 'string') {
    return res.status(400).json({ error: 'Trip name is required and must be a string.' });
  }
  const db = await readDB();
  const newTrip = { id: Date.now(), name: name.trim(), created_at: new Date().toISOString() };
  db.trips.push(newTrip);
  await writeDB(db);
  res.status(201).json({ id: newTrip.id });
}));

app.put('/api/trips/:id', asyncHandler(async (req, res) => {
  const { name } = req.body;
  if (!name || typeof name !== 'string') {
    return res.status(400).json({ error: 'Trip name is required and must be a string.' });
  }
  const db = await readDB();
  const trip = db.trips.find(t => t.id == req.params.id);
  if (!trip) return res.status(404).json({ error: 'Trip not found' });
  trip.name = name.trim();
  await writeDB(db);
  res.json({ success: true });
}));

app.delete('/api/trips/:id', asyncHandler(async (req, res) => {
  const db = await readDB();
  const tripId = parseInt(req.params.id, 10);
  // Cascade delete associated data
  db.trips = db.trips.filter(t => t.id !== tripId);
  const tagsToRemove = db.user_tags.filter(t => t.trip_id === tripId).map(t => t.id);
  db.user_tags = db.user_tags.filter(t => t.trip_id !== tripId);
  db.transactions = db.transactions.filter(t => t.trip_id !== tripId);
  db.transaction_splits = db.transaction_splits.filter(s => !tagsToRemove.includes(s.user_tag_id));
  await writeDB(db);
  res.json({ success: true });
}));

// ---------- Participants (User Tags) ----------
app.get('/api/trips/:tripId/tags', asyncHandler(async (req, res) => {
  const db = await readDB();
  const tags = db.user_tags.filter(t => t.trip_id == req.params.tripId);
  res.json(tags);
}));

app.post('/api/trips/:tripId/tags', asyncHandler(async (req, res) => {
  const { name } = req.body;
  if (!name || typeof name !== 'string') {
    return res.status(400).json({ error: 'Tag name is required.' });
  }
  const db = await readDB();
  const newTag = { id: Date.now(), name: name.trim(), trip_id: parseInt(req.params.tripId, 10) };
  db.user_tags.push(newTag);
  await writeDB(db);
  res.status(201).json({ id: newTag.id });
}));

app.put('/api/tags/:id', asyncHandler(async (req, res) => {
  const { name } = req.body;
  if (!name || typeof name !== 'string') {
    return res.status(400).json({ error: 'Tag name is required.' });
  }
  const db = await readDB();
  const tag = db.user_tags.find(t => t.id == req.params.id);
  if (!tag) return res.status(404).json({ error: 'Tag not found' });
  tag.name = name.trim();
  await writeDB(db);
  res.json({ success: true });
}));

app.delete('/api/tags/:id', asyncHandler(async (req, res) => {
  const db = await readDB();
  const tagId = parseInt(req.params.id, 10);
  // Remove tag and any split references
  db.user_tags = db.user_tags.filter(t => t.id !== tagId);
  db.transaction_splits = db.transaction_splits.filter(s => s.user_tag_id !== tagId);
  await writeDB(db);
  res.json({ success: true });
}));

// ---------- Transactions ----------
app.get('/api/trips/:tripId/transactions', asyncHandler(async (req, res) => {
  const db = await readDB();
  const { tripId } = req.params;
  const transactions = db.transactions
    .filter(tx => tx.trip_id == tripId)
    .map(tx => {
      const owner = db.user_tags.find(t => t.id == tx.owner_tag_id);
      const splits = db.transaction_splits
        .filter(s => s.transaction_id == tx.id)
        .map(s => db.user_tags.find(t => t.id == s.user_tag_id))
        .filter(Boolean);
      return { ...tx, owner_name: owner ? owner.name : 'Unknown', splits };
    });
  res.json(transactions);
}));

app.post('/api/trips/:tripId/transactions', upload.single('receipt'), asyncHandler(async (req, res) => {
  const { amount, description, owner_tag_id, split_tags } = req.body;
  if (!description || !amount || !owner_tag_id) {
    return res.status(400).json({ error: 'Missing required transaction fields.' });
  }
  const tripId = req.params.tripId;
  const receiptUrl = req.file ? `/uploads/${req.file.filename}` : null;
  const parsedSplitTags = Array.isArray(JSON.parse(split_tags || '[]')) ? JSON.parse(split_tags) : [];
  const db = await readDB();
  const txId = Date.now();
  const newTx = {
    id: txId,
    trip_id: parseInt(tripId, 10),
    amount: parseFloat(amount),
    description: description.trim(),
    receipt_url: receiptUrl,
    owner_tag_id: parseInt(owner_tag_id, 10)
  };
  db.transactions.push(newTx);
  db.transaction_splits.push(...parsedSplitTags.map(tagId => ({ transaction_id: txId, user_tag_id: parseInt(tagId, 10) })));
  await writeDB(db);
  res.status(201).json({ id: txId });
}));

app.put('/api/trips/:tripId/transactions/:txId', upload.single('receipt'), asyncHandler(async (req, res) => {
  const { amount, description, owner_tag_id, split_tags } = req.body;
  const { txId } = req.params;
  const parsedSplitTags = Array.isArray(JSON.parse(split_tags || '[]')) ? JSON.parse(split_tags) : [];
  const db = await readDB();
  const tx = db.transactions.find(t => t.id == txId);
  if (!tx) return res.status(404).json({ error: 'Transaction not found' });
  tx.amount = parseFloat(amount);
  tx.description = description.trim();
  tx.owner_tag_id = parseInt(owner_tag_id, 10);
  if (req.file) tx.receipt_url = `/uploads/${req.file.filename}`;
  // Replace splits
  db.transaction_splits = db.transaction_splits.filter(s => s.transaction_id != txId);
  db.transaction_splits.push(...parsedSplitTags.map(tagId => ({ transaction_id: parseInt(txId, 10), user_tag_id: parseInt(tagId, 10) })));
  await writeDB(db);
  res.json({ success: true });
}));

app.delete('/api/trips/:tripId/transactions', asyncHandler(async (req, res) => {
  const { ids } = req.body;
  if (!Array.isArray(ids) || ids.length === 0) {
    return res.status(400).json({ error: 'Array of IDs required.' });
  }
  const db = await readDB();
  const toDelete = ids.map(id => parseInt(id, 10));
  db.transactions = db.transactions.filter(tx => !toDelete.includes(tx.id));
  db.transaction_splits = db.transaction_splits.filter(s => !toDelete.includes(s.transaction_id));
  await writeDB(db);
  res.json({ success: true });
}));

// ---------- Balance Calculation ----------
app.get('/api/trips/:tripId/balances', asyncHandler(async (req, res) => {
  const db = await readDB();
  const { tripId } = req.params;
  const tags = db.user_tags.filter(t => t.trip_id == tripId);
  const balances = {};
  tags.forEach(t => (balances[t.id] = 0));
  const transactions = db.transactions.filter(tx => tx.trip_id == tripId);
  for (const tx of transactions) {
    const splits = db.transaction_splits.filter(s => s.transaction_id == tx.id);
    if (!splits.length) continue;
    const perPerson = tx.amount / splits.length;
    for (const split of splits) {
      if (split.user_tag_id !== tx.owner_tag_id) {
        balances[split.user_tag_id] -= perPerson;
        balances[tx.owner_tag_id] += perPerson;
      }
    }
  }
  const result = tags.map(t => ({ id: t.id, name: t.name, balance: balances[t.id] }));
  res.json(result);
}));

// ---------- Global error handler (JSON) ----------
app.use((err, req, res, next) => {
  console.error('Unexpected error:', err);
  res.status(500).json({ error: 'Internal Server Error', details: err.message });
});

app.listen(3000, () => console.log('Server running on http://localhost:3000'));
