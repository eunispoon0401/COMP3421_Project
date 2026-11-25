document.addEventListener('DOMContentLoaded', () => {
    renderTransactionRecords();
});

function renderTransactionRecords() {
    const transactionList = document.getElementById('transaction-list');
    if (!transactionList) return;

    const transactions = JSON.parse(localStorage.getItem('transactions')) || [];

    if (transactions.Length === 0){
        transactionList.innerHTML = '<p>No transaction records found.</p>';
        return;
    }

    transactionList.innerHTML = transactions.map(transaction => {
        return `
        <div class="transaction-record-item" style="border: 1px solid #ccc; padding: 15px; margin-bottom: 10px; border-radius: 8px;">
            <h3>Transaction ID: ${transaction.transactionId}</h3>
            <p>Date: ${transaction.date}</p>
            <p>Total Amount: $${transaction.totalAmount.toFixed(1)}</p>
            <h4>Items:</h4>
            <ul>
                ${transaction.items.map(item => `
                    <li>${item.name} - Quantity: ${item.quantity}, Price: $${item.price.toFixed(1)}</li>
                `).join('')}
            </ul>
        </div>
        `;
    }).join('');
}