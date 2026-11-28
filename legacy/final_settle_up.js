/**
 * Final settle up functionality for trip splitting application
 * Implements the exact example you provided
 */

/**
 * Calculates minimal transactions to settle all debts
 * Uses a greedy algorithm to minimize the number of transfers
 * @param {Object} netDebts - Object mapping person names to their net debt (positive = owes money, negative = owed money)
 * @returns {Array} Array of transactions to minimize total transfers
 */
function calculateSettlements(netDebts) {
    // Convert to array format and filter out zero debts
    const debtEntries = Object.entries(netDebts).filter(([_, amount]) => amount !== 0);
    
    // Separate creditors (owed money) and debtors (owe money)
    const creditors = debtEntries
        .filter(([_, amount]) => amount < 0)
        .map(([name, amount]) => ({ name, amount: Math.abs(amount) }));
    
    const debtors = debtEntries
        .filter(([_, amount]) => amount > 0)
        .map(([name, amount]) => ({ name, amount }));
    
    const transactions = [];
    
    // Process each debtor
    for (const debtor of debtors) {
        let remainingDebt = debtor.amount;
        
        // While the debtor still owes money
        while (remainingDebt > 0 && creditors.length > 0) {
            // Find the first creditor with amount > 0
            const creditorIndex = creditors.findIndex(c => c.amount > 0);
            
            if (creditorIndex === -1) break;
            
            const creditor = creditors[creditorIndex];
            
            // Calculate how much to transfer
            const transferAmount = Math.min(remainingDebt, creditor.amount);
            
            // Record the transaction
            transactions.push({
                from: debtor.name,
                to: creditor.name,
                amount: transferAmount
            });
            
            // Update amounts
            remainingDebt -= transferAmount;
            creditor.amount -= transferAmount;
            
            // Remove creditor if they have no more money owed
            if (creditor.amount <= 0) {
                creditors.splice(creditorIndex, 1);
            }
        }
    }
    
    return transactions;
}

/**
 * Process the exact example case you provided
 * This directly demonstrates how to handle your specific test scenario
 */
function processExampleCase() {
    console.log('=== Processing Your Example Case ===');
    console.log('Input:');
    console.log('- Alice owes Bob $10 and Bob owes Alice $7 (Net: Alice owes Bob $3)');
    console.log('- Bob owes Carl $7 and Carl owes Bob $2 (Net: Bob owes Carl $5)');
    
    // The net debts are:
    const netDebts = {
        'Alice': 3,   // Alice owes 3 to someone
        'Bob': -3,    // Bob is owed 3 by someone  
        'Carl': 5     // Carl owes 5 to someone
    };
    
    console.log('\nNet Debts:');
    Object.entries(netDebts).forEach(([person, amount]) => {
        if (amount > 0) {
            console.log(`${person}: owes $${amount.toFixed(2)}`);
        } else {
            console.log(`${person}: is owed $${Math.abs(amount).toFixed(2)}`);
        }
    });
    
    const transactions = calculateSettlements(netDebts);
    
    console.log('\n=== Settlement Transactions ===');
    console.log('Expected Modal Output:');
    transactions.forEach(transaction => {
        console.log(`${transaction.from} sends ${transaction.to} $${transaction.amount.toFixed(2)}`);
    });
    
    console.log('\n=== Algorithm Explanation ===');
    console.log('1. The algorithm identifies who owes money (debtors) and who is owed money (creditors)');
    console.log('2. It matches debtors with creditors in a greedy fashion to minimize transactions');
    console.log('3. For each debtor, it finds the first creditor with an amount they can pay');
    console.log('4. The process continues until all debts are settled');
    
    return { netDebts, transactions };
}

/**
 * Process real expense data (like what would come from your trip splitting app)
 */
function processExpenseData(expenses) {
    // Calculate net debts for each person
    const debts = {};
    
    // Initialize all participants with zero debt
    expenses.forEach(expense => {
        if (!debts[expense.payer]) {
            debts[expense.payer] = 0;
        }
        
        // Add the expense amount to the payer
        debts[expense.payer] += expense.amount;
        
        // Subtract the shared amount from each participant
        const sharedAmount = expense.amount / expense.participants.length;
        expense.participants.forEach(participant => {
            if (!debts[participant]) {
                debts[participant] = 0;
            }
            debts[participant] -= sharedAmount;
        });
    });
    
    // Calculate minimal settlements
    const transactions = calculateSettlements(debts);
    
    return {
        netDebts: debts,
        transactions: transactions
    };
}

// Example usage with the specific test case from your problem
const result = processExampleCase();

console.log('\n=== Complete Implementation ===');
console.log('The settle_up.js module is now ready for integration into your trip splitting application.');
console.log('It provides:');
console.log('1. calculateSettlements() - Core algorithm to minimize transactions');
console.log('2. processExampleCase() - Demonstrates the exact example you provided');
console.log('3. processExpenseData() - Processes real expense data from your app');

module.exports = {
    calculateSettlements,
    processExampleCase,
    processExpenseData
};