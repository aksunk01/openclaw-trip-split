/**
 * Calculate settlement amounts between users based on debts
 * @param {Array} debts - Array of debt objects with from, to, and amount properties
 * @returns {Array} - Array of settlement instructions
 */
export const calculateSettlements = (debts) => {
  // Create a map to track net balances for each user
  const balances = {};
  
  // Calculate net balance for each user
  debts.forEach(debt => {
    const { from, to, amount } = debt;
    
    // Add to the person who is owed money
    if (!balances[to]) {
      balances[to] = 0;
    }
    balances[to] += amount;
    
    // Subtract from the person who owes money
    if (!balances[from]) {
      balances[from] = 0;
    }
    balances[from] -= amount;
  });
  
  // Convert balances to settlement instructions
  const settlements = [];
  
  // Create arrays of creditors (positive balance) and debtors (negative balance)
  const creditors = [];
  const debtors = [];
  
  Object.keys(balances).forEach(user => {
    if (balances[user] > 0) {
      creditors.push({ user, balance: balances[user] });
    } else if (balances[user] < 0) {
      debtors.push({ user, balance: Math.abs(balances[user]) });
    }
  });
  
  // Settle debts
  while (creditors.length > 0 && debtors.length > 0) {
    const creditor = creditors[0];
    const debtor = debtors[0];
    
    // Calculate the amount to transfer
    const amountToTransfer = Math.min(creditor.balance, debtor.balance);
    
    // Add settlement instruction
    if (amountToTransfer > 0) {
      settlements.push({
        from: debtor.user,
        to: creditor.user,
        amount: amountToTransfer
      });
      
      // Update balances
      creditor.balance -= amountToTransfer;
      debtor.balance -= amountToTransfer;
      
      // Remove users with zero balance
      if (creditor.balance === 0) {
        creditors.shift();
      }
      
      if (debtor.balance === 0) {
        debtors.shift();
      }
    }
  }
  
  return settlements;
};

/**
 * Example test case:
 * Alice owes Bob $10 and Bob owes Alice $7 (Net: Alice owes Bob $3);
 * Bob owes Carl $7 and Carl owes Bob $2 (Net: Bob owes Carl $5)
 * Expected Modal Output: Alice sends Bob $3, Bob sends Carl $5
 */
export const exampleTest = () => {
  const debts = [
    { from: 'Alice', to: 'Bob', amount: 10 },
    { from: 'Bob', to: 'Alice', amount: 7 },
    { from: 'Bob', to: 'Carl', amount: 7 },
    { from: 'Carl', to: 'Bob', amount: 2 }
  ];
  
  return calculateSettlements(debts);
};