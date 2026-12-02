document.addEventListener('DOMContentLoaded', () => {
    // 1. Check if user is an admin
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

    loadAdminProducts();
    setupFormSubmit();
    setupFilters();
});

let allProducts = [];

// Fetch Products for this Admin's Supplier ID
async function loadAdminProducts() {
    const tbody = document.getElementById('admin-product-list');
    const user = JSON.parse(localStorage.getItem('currentUser'));

    try {
        const response = await fetch('/pawshop/api/admin/products/list', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ user_id: user.user_id })
        });

        if (!response.ok) throw new Error('Failed to fetch products');

        allProducts = await response.json();
        renderTable();
    } catch (error) {
        console.error(error);
        tbody.innerHTML = '<tr><td colspan="6">Error loading products.</td></tr>';
    }
}

// Render Table
function renderTable() {
    const tbody = document.getElementById('admin-product-list');

    const statusFilter = document.getElementById('filter-status')?.value || 'all';
    const categoryFilter = document.getElementById('filter-category')?.value || 'all';

    let filteredProducts = allProducts;

    if (statusFilter !== 'all') {
        const isActive = statusFilter === 'active';
        filteredProducts = filteredProducts.filter(p => (p.is_active === 1) === isActive);
    }

    if (categoryFilter !== 'all') {
        filteredProducts = filteredProducts.filter(p => p.category_id === categoryFilter);
    }

    if (filteredProducts.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6">No products found.</td></tr>';
        return;
    }

    tbody.innerHTML = filteredProducts.map(prod => {
        const isInactive = prod.is_active === 0;
        const fallbackImg = 'https://images.unsplash.com/photo-1560743173-567a3b5658b1?q=80&w=2069&auto=format&fit=crop';
        const imgSrc = (prod.image_url && prod.image_url.trim() !== '') ? prod.image_url : fallbackImg;

        // Determine buttons based on status
        let actionButtons = '';
        if (isInactive) {
            actionButtons = `<button class="btn-resume" onclick="resumeProduct('${prod.product_id}')">Resume</button>`;
        } else {
            actionButtons = `
                <button class="btn-edit" onclick="openProductModal('${prod.product_id}')">Edit</button>
                <button class="btn-delete" onclick="deleteProduct('${prod.product_id}')">Delete</button>
            `;
        }

        return `
      <tr class="product-row ${isInactive ? 'inactive' : ''}">
        <td><img src="${imgSrc}" alt="Product"></td>
        <td>${prod.product_name}</td>
        <td>$${prod.price.toFixed(1)}</td>
        <td>${prod.stock}</td>
        <td>
          ${isInactive
                ? '<span class="badge-inactive">Deleted</span>'
                : '<span style="color: green; font-weight: bold;">Active</span>'}
        </td>
        <td>
          ${actionButtons}
        </td>
      </tr>
    `;
    }).join('');
}

// Open Modal (For Add or Edit)
function openProductModal(productId = null) {
    const modal = document.getElementById('product-modal');
    const form = document.getElementById('product-form');
    const title = document.getElementById('modal-title');

    form.reset();
    document.getElementById('edit-product-id').value = '';

    if (productId) {
        // Edit Mode
        title.textContent = 'Edit Product';
        const prod = allProducts.find(p => p.product_id === productId);
        if (prod) {
            document.getElementById('edit-product-id').value = prod.product_id;
            document.getElementById('prod-name').value = prod.product_name;
            document.getElementById('prod-price').value = prod.price;
            document.getElementById('prod-stock').value = prod.stock;
            document.getElementById('prod-category').value = prod.category_id;
            document.getElementById('prod-image').value = prod.image_url || '';
        }
    } else {
        title.textContent = 'Add New Product';
    }

    modal.style.display = 'flex';
}

function closeProductModal() {
    document.getElementById('product-modal').style.display = 'none';
}

// Handle Form Submit (Add or Update)
function setupFormSubmit() {
    const form = document.getElementById('product-form');

    form.addEventListener('submit', async (e) => {
        e.preventDefault();

        const user = JSON.parse(localStorage.getItem('currentUser'));
        const productId = document.getElementById('edit-product-id').value;
        const isEdit = productId !== '';

        const payload = {
            user_id: user.user_id,
            product_name: document.getElementById('prod-name').value.trim(),
            price: parseFloat(document.getElementById('prod-price').value),
            stock: parseInt(document.getElementById('prod-stock').value),
            category_id: document.getElementById('prod-category').value,
            image_url: document.getElementById('prod-image').value.trim()
        };

        const url = isEdit
            ? `/pawshop/api/admin/products/${productId}`
            : '/pawshop/api/admin/products/add';

        const method = isEdit ? 'PUT' : 'POST';

        const btn = document.getElementById('save-product-btn');
        btn.textContent = 'Saving...';
        btn.disabled = true;

        try {
            const response = await fetch(url, {
                method: method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });

            if (response.ok) {
                closeProductModal();
                loadAdminProducts(); // Refresh table
            } else {
                const data = await response.json();
                alert('Error: ' + (data.error || 'Failed to save product'));
            }
        } catch (error) {
            console.error(error);
            alert('Network error. Please try again.');
        } finally {
            btn.textContent = 'Save Product';
            btn.disabled = false;
        }
    });
}

// Delete Product
async function deleteProduct(productId) {
    if (!confirm('Are you sure you want to delete this product? It will be marked as inactive.')) return;

    const user = JSON.parse(localStorage.getItem('currentUser'));

    try {
        const response = await fetch(`/pawshop/api/admin/products/${productId}`, {
            method: 'DELETE',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ user_id: user.user_id })
        });

        if (response.ok) {
            loadAdminProducts();
        } else {
            const data = await response.json();
            alert('Error: ' + (data.error || 'Failed to delete product'));
        }
    } catch (error) {
        console.error(error);
        alert('Network error.');
    }
}

// Resume Product
async function resumeProduct(productId) {
    if (!confirm('Are you sure you want to resume this product?')) return;

    const user = JSON.parse(localStorage.getItem('currentUser'));

    try {
        const response = await fetch(`/pawshop/api/admin/products/${productId}/resume`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ user_id: user.user_id })
        });

        if (response.ok) {
            loadAdminProducts();
        } else {
            const data = await response.json();
            alert('Error: ' + (data.error || 'Failed to resume product'));
        }
    } catch (error) {
        console.error(error);
        alert('Network error.');
    }
}

function setupFilters() {
    const statusFilter = document.getElementById('filter-status');
    const categoryFilter = document.getElementById('filter-category');

    if (statusFilter) {
        statusFilter.addEventListener('change', renderTable);
    }
    if (categoryFilter) {
        categoryFilter.addEventListener('change', renderTable);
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