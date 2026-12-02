document.addEventListener('DOMContentLoaded', () => {
  const userString = localStorage.getItem('currentUser');
  if (!userString) {
    window.location.href = '/pawshop/home.html';
    return;
  }
  const user = JSON.parse(userString);
  if (user.admin == 1) {
    alert('Access Denied. Admins cannot access the transaction page.');
    window.location.href = '/pawshop/admin.html';
    return;
  }

  loadTransactionHistory();
  setupFilters();
});

function setupFilters() {
  const statusFilter = document.getElementById('filter-status');
  const monthFilter = document.getElementById('filter-month');
  const clearBtn = document.getElementById('clear-filters');

  if (statusFilter) statusFilter.addEventListener('change', loadTransactionHistory);
  if (monthFilter) monthFilter.addEventListener('change', loadTransactionHistory);

  if (clearBtn) {
    clearBtn.addEventListener('click', () => {
      if (statusFilter) statusFilter.value = '';
      if (monthFilter) monthFilter.value = '';
      loadTransactionHistory();
    });
  }
}

async function loadTransactionHistory() {
  const transList = document.getElementById('transaction-list');
  if (!transList) return;

  const userString = localStorage.getItem('currentUser');
  if (!userString) return; // Protected route handles redirect

  const user = JSON.parse(userString);

  const status = document.getElementById('filter-status')?.value || '';
  const monthValue = document.getElementById('filter-month')?.value || '';

  const params = new URLSearchParams();
  if (status !== '') params.append('status', status);

  if (monthValue) {
    const year = monthValue.split('-')[0];
    const month = monthValue.split('-')[1];
    const startDate = `${year}-${month}-01`;
    const lastDay = new Date(year, month, 0).getDate();
    const endDate = `${year}-${month}-${lastDay}`;

    params.append('startDate', startDate);
    params.append('endDate', endDate);
  }

  const queryString = params.toString();
  const url = queryString ? `/pawshop/api/transaction?${queryString}` : '/pawshop/api/transaction';

  try {
    const response = await fetch(url, {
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
      const date = new Date(trans.trans_time.replace(' ', 'T') + 'Z').toLocaleString(undefined, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
      });
      const isCompleted = trans.status === 1;

      const statusText = isCompleted ? 'Completed' : 'Pending';
      const statusClass = isCompleted ? 'status-completed' : 'status-pending';

      const itemsHtml = trans.items.map(item => `
        <div class="transaction-item">
          <img src="${item.image_url || 'https://images.unsplash.com/photo-1560743173-567a3b5658b1?q=80&w=2069&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D'}" alt="${item.product_name}" class="item-image">
          <div class="item-details">
            <p class="item-name">${item.product_name}</p>
            <p class="item-qty-price">Qty: ${item.quantity} x $${item.unit_price.toFixed(1)}</p>
          </div>
        </div>
      `).join('');


      return `
        <div class="transaction-card">
          <div class="transaction-header">
            <div class="transaction-title">
              <h3>Order #${trans.trans_id}</h3>
              <p class="transaction-date">${date}</p>
            </div>
            <div class="transaction-summary">
              <span class="status-badge ${statusClass}">${statusText}</span>
              <h3 class="total-price">Total: $${trans.total_price.toFixed(1)}</h3>
            </div>
          </div>
          <div class="transaction-items">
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

//top button
let mybutton = document.getElementById("myBtn");

window.onscroll = function () { scrollFunction() };

function scrollFunction() {
  if (document.body.scrollTop > 20 || document.documentElement.scrollTop > 20) {
    mybutton.style.display = "block";
  } else {
    mybutton.style.display = "none";
  }
}

function topFunction() {
  document.body.scrollTop = 0;
  document.documentElement.scrollTop = 0;
}