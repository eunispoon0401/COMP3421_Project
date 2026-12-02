let allOrders = [];

document.addEventListener('DOMContentLoaded', () => {
    // Verify Admin Access
    const userString = localStorage.getItem('currentUser');
    if (!userString) {
        window.location.href = '/pawshop/home.html';
        return;
    }
    const user = JSON.parse(userString);
    if (user.admin !== 1) {
        alert('Access Denied. You are not an admin.');
        window.location.href = '/pawshop/home.html';
        return;
    }

    loadOrders();
    setupFilters();
});

// Check whether all items belonging to the current supplier in this order are done
function isSupplierOrderCompleted(order) {
    const items = Array.isArray(order.items) ? order.items : [];
    if (items.length === 0) return order.status === 1;
    return items.every(item => Number(item.status) === 1);
}

// Setup Filter Listener
function setupFilters() {
    const statusFilter = document.getElementById('filter-status');
    if (statusFilter) {
        statusFilter.addEventListener('change', () => {
            renderOrders();
        });
    }
}

// Fetch Orders
async function loadOrders() {
    const orderList = document.getElementById('order-list');
    const user = JSON.parse(localStorage.getItem('currentUser'));

    try {
        const response = await fetch('/pawshop/api/admin/orders/list', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ user_id: user.user_id })
        });

        if (!response.ok) throw new Error('Failed to fetch orders');

        const data = await response.json();
        allOrders = data.data || [];

        renderOrders();
    } catch (error) {
        console.error(error);
        orderList.innerHTML = '<p>Error loading orders.</p>';
    }
}

// Render Orders (with Filter Logic)
function renderOrders() {
    const orderList = document.getElementById('order-list');
    const filterValue = document.getElementById('filter-status')?.value || 'all';

    // Filter based on this supplier's completion state (1 = Completed, 0 = Pending)
    let filteredOrders = allOrders;
    if (filterValue !== 'all') {
        const statusToMatch = parseInt(filterValue, 10);
        filteredOrders = allOrders.filter(order => {
            const supplierDone = isSupplierOrderCompleted(order) ? 1 : 0;
            return supplierDone === statusToMatch;
        });
    }

    if (filteredOrders.length === 0) {
        orderList.innerHTML = '<p>No orders found for this filter.</p>';
        return;
    }

    orderList.innerHTML = filteredOrders.map(order => {
        const isCompleted = isSupplierOrderCompleted(order);

        const orderDate = new Date(order.trans_time.replace(' ', 'T') + 'Z').toLocaleString(undefined, {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
        });

        let finishedDate = '';
        if (isCompleted && order.items && order.items.length > 0) {
            const completedItem = order.items.find(i => i.finish_date);
            if (completedItem) {
                const dateObj = new Date(completedItem.finish_date.replace(' ', 'T') + 'Z');
                finishedDate = dateObj.toLocaleString(undefined, {
                    year: 'numeric',
                    month: 'short',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                    second: '2-digit'
                });
            } else {
                finishedDate = 'Completed';
            }
        }


        const itemsHtml = (order.items || []).map(item => {
            const fallbackImg = 'https://images.unsplash.com/photo-1560743173-567a3b5658b1?q=80&w=2069&auto=format&fit=crop';
            const imgSrc = (item.image_url && item.image_url.trim() !== '') ? item.image_url : fallbackImg;
            const itemDone = Number(item.status) === 1;

            return `
        <div class="order-item-row">
          <div class="item-info">
            <img src="${imgSrc}" alt="${item.product_name}" class="order-item-img">
            <span class="item-name">${item.product_name}</span>
          </div>
          <div class="item-qty">Qty: ${item.quantity} · ${itemDone ? 'Done' : 'Pending'}</div>
        </div>
      `;
        }).join('');

        return `
      <div class="order-card">
        <div class="order-header">
          <div class="order-customer">Customer: ${order.user_name}</div>
          <div class="order-date">Order Date: ${orderDate}</div>
          <div class="order-status">
            <span class="status-badge ${isCompleted ? 'completed' : 'pending'}">
              ${isCompleted ? 'Completed' : 'Pending'}
            </span>
          </div>
        </div>

        <div class="order-items">
          ${itemsHtml}
        </div>

        <div class="order-footer">
            <div class="order-id">Transaction ID: ${order.trans_id}</div>
            ${isCompleted
                ? `<div class="finished-date">Finished: ${finishedDate}</div>`
                : `<button class="btn-done" onclick="markAsDone('${order.trans_id}')">Mark as Done</button>`
            }
        </div>
      </div>
    `;
    }).join('');
}

// Mark Supplier's Items in Transaction as Done
async function markAsDone(trans_id) {
    const user = JSON.parse(localStorage.getItem('currentUser'));

    try {
        const response = await fetch('/pawshop/api/admin/orders/update', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                user_id: user.user_id,
                trans_id: trans_id,
                status: 1
            })
        });

        if (response.ok) {
            await loadOrders();
        } else {
            const data = await response.json();
            alert('Error: ' + (data.error || 'Failed to update order'));
        }
    } catch (error) {
        console.error(error);
        alert('Network error.');
    }
}

// Top button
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