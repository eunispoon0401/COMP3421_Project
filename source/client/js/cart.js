document.addEventListener('DOMContentLoaded', () => {
  const userString = localStorage.getItem('currentUser');
  if (!userString) {
    window.location.href = '/pawshop/home.html';
    return;
  }
  const user = JSON.parse(userString);
  if (user.admin == 1) {
    alert('Access Denied. Admins cannot access the cart page.');
    window.location.href = '/pawshop/admin.html';
    return;
  }

  renderCart();
});

function renderCart() {
  const cartList = document.getElementById('cart-list');
  if (!cartList) return;

  const cart = JSON.parse(localStorage.getItem('cart')) || [];

  if (cart.length === 0) {
    cartList.innerHTML = '<p>Your cart is empty.</p>';
    return;
  }

  let totalPrice = 0;

  cartList.innerHTML = cart.map(item => {
    const imgSrc = (item.img && item.img.trim() !== '')
      ? item.img
      : 'https://images.unsplash.com/photo-1560743173-567a3b5658b1?q=80&w=2069&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D';
    totalPrice += item.price * item.quantity;
    return `
      <div class="cart-item">
        <img src="${imgSrc}" alt="${item.name}" class="cart-item-image">
        <div class="cart-item-info">
          <h3 class="cart-item-name">${item.name}</h3>
          <p class="cart-item-price">$${item.price.toFixed(1)}</p>
        </div>
        <div class="cart-item-controls">
          <button onclick="updateQuantity('${item.id}', -1)" class="qty-btn">-</button>
          <span class="qty-display">${item.quantity}</span>
          <button onclick="updateQuantity('${item.id}', 1)" class="qty-btn">+</button>
          <button onclick="removeItem('${item.id}')" class="remove-btn">Remove</button>
        </div>
      </div>
    `;
  }).join('');

  // Add total price at the bottom
  cartList.innerHTML += `
    <div class="cart-footer">
      <h3 class="cart-total">Total: $${totalPrice.toFixed(1)}</h3>
      <button onclick="handleCheckout()" class="checkout-btn">Checkout</button>
    </div>
  `;
}

// Function to increase or decrease quantity
function updateQuantity(productId, change) {
  let cart = JSON.parse(localStorage.getItem('cart')) || [];
  const item = cart.find(i => i.id === productId);

  if (item) {
    item.quantity += change;
    if (item.quantity <= 0) {
      // Remove if quantity drops to 0
      cart = cart.filter(i => i.id !== productId);
    }
    localStorage.setItem('cart', JSON.stringify(cart));
    renderCart(); // Re-render the page
  }
}

// Function to remove an item completely
function removeItem(productId) {
  let cart = JSON.parse(localStorage.getItem('cart')) || [];
  cart = cart.filter(i => i.id !== productId);
  localStorage.setItem('cart', JSON.stringify(cart));
  renderCart(); // Re-render the page
}

// Function to buy the item in cart
function handleCheckout() {
  const userString = localStorage.getItem('currentUser');
  if (!userString) {
    alert('Please login first to checkout.');
    return;
  }

  const cart = JSON.parse(localStorage.getItem('cart')) || [];
  if (cart.length === 0) {
    alert('Your cart is empty.');
    return;
  }

  // Show the custom modal
  document.getElementById('checkout-modal').style.display = 'flex';
}

// 2. Close the modal
function closeCheckoutModal() {
  document.getElementById('checkout-modal').style.display = 'none';
}

// 3. Actually process the order
async function confirmCheckout() {
  const userString = localStorage.getItem('currentUser');
  const user = JSON.parse(userString);
  const cart = JSON.parse(localStorage.getItem('cart')) || [];

  const items = cart.map(item => ({
    product_id: item.id,
    quantity: item.quantity
  }));

  const confirmBtn = document.getElementById('confirm-checkout-btn');
  confirmBtn.textContent = 'Processing...';
  confirmBtn.disabled = true;

  try {
    const response = await fetch('/pawshop/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        user_id: user.user_id,
        items: items
      })
    });

    const data = await response.json();

    if (response.ok) {
      // Clear local cart
      localStorage.removeItem('cart');

      // Show success state in the modal
      const modalContent = document.querySelector('#checkout-modal .modal-content');
      modalContent.innerHTML = `
        <div class="modal-success-icon">✓</div>
        <h2 class="modal-success-title">Order Successful!</h2>
        <p class="modal-success-text">Transaction ID: <strong>${data.data.trans_id}</strong></p>
        <p class="modal-success-total">Total: $${data.data.total_price.toFixed(1)}</p>
        <button onclick="window.location.href='/pawshop/transaction.html'" class="modal-success-btn">View Transaction History</button>
      `;

      // Remove the cancel button if it was left over
      const cancelBtn = modalContent.querySelector('.btn-cancel');
      if (cancelBtn) cancelBtn.remove();

    } else {
      // Show error inside the modal
      document.getElementById('checkout-modal').style.display = 'none';
      alert(`Checkout failed: ${data.error}`);

      confirmBtn.textContent = 'Yes, Checkout';
      confirmBtn.disabled = false;
    }
  } catch (error) {
    console.error('Checkout error:', error);
    alert('Unable to connect to the server.');

    confirmBtn.textContent = 'Yes, Checkout';
    confirmBtn.disabled = false;
  }
}

setTimeout(() => {
  let cart = JSON.parse(localStorage.getItem('cart')) || [];
  const existingItem = cart.find(item => item.id === id);
  if (existingItem) {
    existingItem.quantity += 1;
  } else {
    cart.push({ id, name, price, img, quantity: 1 });
  }

  const cartString = JSON.stringify(cart);

  // Save to the generic active cart (for immediate display)
  localStorage.setItem('cart', cartString);

  // Save to the user-specific cart (so it persists)
  const userString = localStorage.getItem('currentUser');
  if (userString) {
    const user = JSON.parse(userString);
    localStorage.setItem(`cart_${user.user_id}`, cartString);
  }
}, 400);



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