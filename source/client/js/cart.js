document.addEventListener('DOMContentLoaded', () => {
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
    totalPrice += item.price * item.quantity;
    return `
      <div class="cart-item" style="display: flex; align-items: center; border-bottom: 1px solid #eee; padding: 15px 0;">
        <img src="${item.img}" alt="${item.name}" style="width: 80px; height: 80px; object-fit: cover; border-radius: 8px; margin-right: 20px;">
        <div style="flex: 1;">
          <h3 style="margin: 0 0 5px 0;">${item.name}</h3>
          <p style="margin: 0; color: #cd7d01; font-weight: bold;">$${item.price.toFixed(1)}</p>
        </div>
        <div style="display: flex; align-items: center; gap: 10px;">
          <button onclick="updateQuantity('${item.id}', -1)" style="padding: 5px 10px; cursor: pointer;">-</button>
          <span>${item.quantity}</span>
          <button onclick="updateQuantity('${item.id}', 1)" style="padding: 5px 10px; cursor: pointer;">+</button>
          <button onclick="removeItem('${item.id}')" style="padding: 5px 10px; color: red; cursor: pointer; background: none; border: none;">Remove</button>
        </div>
      </div>
    `;
  }).join('');

  // Add total price at the bottom
  cartList.innerHTML += `
    <div style="text-align: right; margin-top: 20px;">
      <h3>Total: $${totalPrice.toFixed(1)}</h3>
      <button style="padding: 12px 25px; background-color: #333; color: white; border: none; border-radius: 4px; font-size: 1.1rem; cursor: pointer; margin-top: 10px;">Checkout</button>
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

window.onscroll = function() {scrollFunction()};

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