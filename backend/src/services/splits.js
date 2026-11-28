/** Returns [{ user_tag_id, share }] — each participant's dollar share of a transaction. */
function computeShares(tx, splits) {
  if (tx.split_type === 'exact') {
    return splits.map((s) => ({ user_tag_id: s.user_tag_id, share: Number(s.value) }));
  }
  if (tx.split_type === 'percentage') {
    return splits.map((s) => ({ user_tag_id: s.user_tag_id, share: (Number(tx.amount) * Number(s.value)) / 100 }));
  }
  const share = Number(tx.amount) / splits.length;
  return splits.map((s) => ({ user_tag_id: s.user_tag_id, share }));
}

function validateSplitTotal(tx, splits) {
  if (tx.split_type === 'equal' || !splits.length) return true;
  const total = splits.reduce((sum, s) => sum + Number(s.value || 0), 0);
  if (tx.split_type === 'exact') return Math.abs(total - Number(tx.amount)) < 0.01;
  if (tx.split_type === 'percentage') return Math.abs(total - 100) < 0.01;
  return true;
}

module.exports = { computeShares, validateSplitTotal };
