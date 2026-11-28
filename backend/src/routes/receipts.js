const express = require('express');
const multer = require('multer');
const { scanReceipt } = require('../services/ollama');

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } });

router.post('/trips/:tripId/receipts/scan', upload.single('receipt'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'A receipt image file is required.' });

  try {
    const result = await scanReceipt(req.file.buffer);
    res.json(result);
  } catch (err) {
    console.error('Receipt scan failed:', err);
    res.status(502).json({ error: 'Could not reach the local AI model to scan this receipt.' });
  }
});

module.exports = router;
