/**
 * Given a map of { tagId: netBalance } (positive = owed money, negative = owes money),
 * returns the minimal set of transfers that settles all balances.
 */
function minimizeSettlements(netBalances) {
  const creditors = [];
  const debtors = [];

  for (const [id, balance] of Object.entries(netBalances)) {
    const rounded = Math.round(balance * 100) / 100;
    if (rounded > 0) creditors.push({ id, balance: rounded });
    else if (rounded < 0) debtors.push({ id, balance: -rounded });
  }

  creditors.sort((a, b) => b.balance - a.balance);
  debtors.sort((a, b) => b.balance - a.balance);

  const transfers = [];
  let i = 0;
  let j = 0;
  while (i < debtors.length && j < creditors.length) {
    const debtor = debtors[i];
    const creditor = creditors[j];
    const amount = Math.round(Math.min(debtor.balance, creditor.balance) * 100) / 100;

    if (amount > 0) {
      transfers.push({ from: debtor.id, to: creditor.id, amount });
      debtor.balance -= amount;
      creditor.balance -= amount;
    }

    if (debtor.balance <= 0.004) i += 1;
    if (creditor.balance <= 0.004) j += 1;
  }

  return transfers;
}

module.exports = { minimizeSettlements };
