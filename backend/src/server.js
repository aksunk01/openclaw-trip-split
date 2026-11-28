const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express();
app.use(cors());
app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

app.use('/api', require('./routes/trips'));
app.use('/api', require('./routes/tags'));
app.use('/api', require('./routes/transactions'));
app.use('/api', require('./routes/settlements'));
app.use('/api', require('./routes/stats'));
app.use('/api', require('./routes/receipts'));

app.get('/api/health', (req, res) => res.json({ ok: true }));

app.use((err, req, res, next) => {
  console.error('Unexpected error:', err);
  res.status(500).json({ error: 'Internal Server Error', details: err.message });
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => console.log(`TripSplit API running on http://localhost:${PORT}`));
