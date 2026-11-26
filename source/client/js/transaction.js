document.addEventListener('DOMContentLoaded', () => {
  loadTransactionHistory();
});

async function loadTransactionHistory() {
  const transList = document.getElementById('transaction-list');
  if (!transList) return;

  const userString = localStorage.getItem('currentUser');
  if (!userString) return; // Protected route handles redirect
  
  const user = JSON.parse(userString);

  try {
    const response = await fetch('/pawshop/api/transaction', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ user_id: user.user_id }) 
    });

    const result = await response.json();

    if (!response.ok) {
      transList.innerHTML = '<p>Failed to load transactions.</p>';
      return;
    }

    if (!result.data || result.data.length === 0) {
      transList.innerHTML = '<p>No transaction history found.</p>';
      return;
    }

    transList.innerHTML = result.data.map(trans => {
      const date = new Date(trans.trans_time).toLocaleString();
      const statusText = trans.status === 1 ? 'Completed' : 'Pending';
      const statusColor = trans.status === 1 ? 'green' : 'red';

      const itemsHtml = trans.items.map(item => `
        <div style="display: flex; align-items: center; margin-bottom: 10px;">
          <img src="${item.image_url || 'https://via.placeholder.com/50'}" alt="${item.product_name}" style="width: 50px; height: 50px; object-fit: cover; border-radius: 4px; margin-right: 15px;">
          <div style="flex: 1;">
            <p style="margin: 0; font-weight: bold;">${item.product_name}</p>
            <p style="margin: 0; font-size: 0.9rem; color: #666;">Qty: ${item.quantity} x $${item.unit_price.toFixed(1)}</p>
          </div>
        </div>
      `).join('');

      return `
        <div class="transaction-card" style="border: 1px solid #eee; border-radius: 8px; padding: 20px; margin-bottom: 20px; background: #fff;">
          <div style="display: flex; justify-content: space-between; border-bottom: 1px solid #eee; padding-bottom: 10px; margin-bottom: 15px;">
            <div>
              <h3 style="margin: 0; color: #333;">Order #${trans.trans_id}</h3>
              <p style="margin: 5px 0 0 0; font-size: 0.9rem; color: #666;">${date}</p>
            </div>
            <div style="text-align: right;">
              <span style="background-color: ${statusColor}; color: white; padding: 4px 10px; border-radius: 20px; font-size: 0.8rem; font-weight: bold;">${statusText}</span>
              <h3 style="margin: 5px 0 0 0;">Total: $${trans.total_price.toFixed(1)}</h3>
            </div>
          </div>
          <div>
            ${itemsHtml}
          </div>
        </div>
      `;
    }).join('');

  } catch (error) {
    console.error('Error loading transactions:', error);
    transList.innerHTML = '<p>Unable to load history.</p>';
  }
}