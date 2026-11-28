const { z } = require('zod');

const OLLAMA_URL = process.env.OLLAMA_URL || 'http://localhost:11434';
const OLLAMA_MODEL = process.env.OLLAMA_MODEL || 'qwen2.5vl:7b';

const receiptSchema = z.object({
  merchant: z.string().nullable().optional(),
  date: z.string().nullable().optional(),
  total: z.number().positive().nullable().optional(),
  currency: z.string().nullable().optional(),
  line_items: z
    .array(z.object({ description: z.string(), amount: z.number() }))
    .optional()
    .default([]),
  confidence: z.enum(['high', 'low']).default('low')
});

const PROMPT = `You are reading a photo of a purchase receipt. Extract the following fields and
respond with ONLY a single JSON object, no markdown fences, no commentary:

{
  "merchant": string or null,
  "date": "YYYY-MM-DD" or null,
  "total": number or null (the final total amount paid),
  "currency": 3-letter currency code or null,
  "line_items": [{ "description": string, "amount": number }],
  "confidence": "high" or "low" (use "low" if the image is blurry, cropped, or any key field is unreadable)
}`;

/**
 * Sends a receipt image (raw buffer) to the local Ollama vision model and returns
 * validated, structured fields. Throws on a request failure; returns low-confidence/
 * empty fields (never throws) when the model's output doesn't parse as valid JSON.
 */
async function scanReceipt(imageBuffer) {
  const imageBase64 = imageBuffer.toString('base64');

  const res = await fetch(`${OLLAMA_URL}/api/generate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: OLLAMA_MODEL,
      prompt: PROMPT,
      images: [imageBase64],
      stream: false,
      format: 'json'
    })
  });

  if (!res.ok) {
    throw new Error(`Ollama request failed: ${res.status} ${await res.text()}`);
  }

  const data = await res.json();

  let parsed;
  try {
    parsed = JSON.parse(data.response);
  } catch {
    return { merchant: null, date: null, total: null, currency: null, line_items: [], confidence: 'low' };
  }

  const result = receiptSchema.safeParse(parsed);
  if (!result.success) {
    return { merchant: null, date: null, total: null, currency: null, line_items: [], confidence: 'low' };
  }
  return result.data;
}

module.exports = { scanReceipt, OLLAMA_MODEL };
