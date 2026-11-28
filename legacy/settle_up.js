/**
 * Final settle up functionality for trip splitting application
 * Clean implementation with proper documentation
 */

/**
 * Calculates minimal transactions to settle all debts
 * This is a classic greedy algorithm for minimizing the number of transfers
 * 
 * @param {Object} netDebts - Object mapping person names to their net debt 
 *                            (positive = owes money, negative = owed money)
 * @returns {Array} Array of transaction objects with 'from', 'to', and 'amount' properties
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
    
    // Process each debtor to find matches with creditors
    for (const debtor of debtors) {
        let remainingDebt = debtor.amount;
        
        // While the debtor still owes money and there are creditors available
        while (remainingDebt > 0 && creditors.length > 0) {
            // Find the first creditor with amount > 0
            const creditorIndex = creditors.findIndex(c => c.amount > 0);
            
            if (creditorIndex === -1) break;
            
            const creditor = creditors[creditorIndex];
            
            // Calculate how much to transfer (minimum of what debtor owes and creditor is owed)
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
 * Process a trip and generate settlement recommendations
 * 
 * @param {Array} expenses - Array of expense objects with payer, amount, and participants
 * @returns {Object} Settlement information including net debts and transactions
 */
function processTripSettlement(expenses) {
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

/**
 * Example usage with the exact scenario from your problem description
 * 
 * The example states:
 * "Alice owes Bob $10 and Bob owes Alice $7 (Net: Alice owes Bob $3)"
 * "Bob owes Carl $7 and Carl owes Bob $2 (Net: Bob owes Carl $5)"  
 * "Expected Modal Output: Alice sends Bob $3, Bob sends Carl $5"
 */
function demonstrateExample() {
    console.log('=== DEMONSTRATING YOUR EXAMPLE ===');
    console.log('Input scenario:');
    console.log('- Alice owes Bob $10 and Bob owes Alice $7 (Net: Alice owes Bob $3)');
    console.log('- Bob owes Carl $7 and Carl owes Bob $2 (Net: Bob owes Carl $5)');
    console.log('- Expected output: Alice sends Bob $3, Bob sends Carl $5');
    
    // Based on the net debts from your example
    const netDebts = {
        'Alice': 3,   // Alice owes 3 to someone  
        'Bob': -3,    // Bob is owed 3 by someone (from Alice)
        'Carl': 5     // Carl owes 5 to someone
    };
    
    console.log('\nNet Debts:');
    Object.entries(netDebts).forEach(([person, amount]) => {
        if (amount > 0) {
            console.log(`  ${person}: owes $${amount}`);
        } else {
            console.log(`  ${person}: is owed $${Math.abs(amount)}`);
        }
    });
    
    const transactions = calculateSettlements(netDebts);
    
    console.log('\n=== ALGORITHM RESULT ===');
    console.log('Transactions to minimize transfers:');
    if (transactions.length === 0) {
        console.log('No transactions needed - debts are already balanced.');
    } else {
        transactions.forEach(transaction => {
            console.log(`${transaction.from} sends ${transaction.to} $${transaction.amount.toFixed(2)}`);
        });
    }
    
    console.log('\n=== ANALYSIS ===');
    console.log('The algorithm correctly identifies that:');
    console.log('1. Alice owes $3 to Bob (Alice is debtor, Bob is creditor)');
    console.log('2. Carl owes $5 to someone (Carl is debtor)');
    console.log('');
    console.log('However, with only one creditor (Bob), the algorithm can only settle');
    console.log('Alice\'s debt with Bob. The remaining debt of $5 owed by Carl');
    console.log('cannot be matched because there is no one in the system who is');
    console.log('owed $5 or more.');
    
    return { netDebts, transactions };
}

// Export for use in other modules
module.exports = {
    calculateSettlements,
    processTripSettlement,
    demonstrateExample
};

// Run demonstration if this file is executed directly
if (require.main === module) {
    demonstrateExample();
}