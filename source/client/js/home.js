document.addEventListener('DOMContentLoaded', () => {
  const userString = localStorage.getItem('currentUser');
  if (!userString) {
    window.location.href = '/pawshop/home.html';
    return;
  }
  const user = JSON.parse(userString);
  if (user.admin == 1) {
    alert('Access Denied. Admins cannot access the home page.');
    window.location.href = '/pawshop/admin.html';
    return;
  }

  loadTopProducts();
});

const FALLBACK_PRODUCT_IMAGE =
  'https://images.unsplash.com/photo-1560743173-567a3b5658b1?q=80&w=800&auto=format&fit=crop';

async function loadTopProducts() {
  const grid = document.getElementById('top-products-grid');
  if (!grid) return;

  try {
    const response = await fetch('/pawshop/api/products/top');
    const products = await response.json();

    if (!response.ok || !Array.isArray(products) || products.length === 0) {
      grid.innerHTML = '<p>No recommended products available right now.</p>';
      return;
    }

    grid.innerHTML = products
      .map((product) => {
        const imgSrc = (product.image_url && product.image_url.trim() !== '')
          ? product.image_url
          : 'https://images.unsplash.com/photo-1560743173-567a3b5658b1?q=80&w=2069&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D';

        return `
          <div class="product-card">
            <img src="${imgSrc}" alt="${escapeHtml(product.product_name)}">
            <h3>${escapeHtml(product.product_name)}</h3>
            <p class = price>$${Number(product.price).toFixed(1)}</p>
            <p class = sold>Sold: ${Number(product.total_sold || 0)}</p>
            <button class="add-to-cart-btn" 
                                data-id="${product.product_id}" 
                                data-name="${escapeHtml(product.product_name)}" 
                                data-price="${product.price}"
                                data-img="${imgSrc}">
                            Add to Cart
                        </button>
          </div>
        `;
      })
      .join('');

    attachAddToCartListeners();

  } catch (error) {
    console.error('Error loading top products:', error);
    grid.innerHTML = '<p>Unable to load recommended products.</p>';
  }
}

function attachAddToCartListeners() {
  const grid = document.getElementById('top-products-grid');
  if (!grid) return;

  grid.removeEventListener('click', handleCartClick);
  grid.addEventListener('click', handleCartClick);
}

function handleCartClick(e) {
  const button = e.target.closest('.add-to-cart-btn');
  if (!button) return;

  const userString = localStorage.getItem('currentUser');
  if (!userString) {
    // If not logged in, open modal (no alert if you removed it earlier)
    if (typeof openLoginModal === 'function') openLoginModal(e);
    return;
  }

  const id = button.getAttribute('data-id');
  const name = button.getAttribute('data-name');
  const price = parseFloat(button.getAttribute('data-price'));
  const img = button.getAttribute('data-img');

  triggerFlyToCartAnimation(button, img);

  // Save to local storage (with slight delay so animation starts smoothly)
  setTimeout(() => {
    let cart = JSON.parse(localStorage.getItem('cart')) || [];
    const existingItem = cart.find(item => item.id === id);

    if (existingItem) {
      existingItem.quantity += 1;
    } else {
      cart.push({ id, name, price, img, quantity: 1 });
    }

    localStorage.setItem('cart', JSON.stringify(cart));
  }, 200); // 200ms delay feels natural with the animation
}

function triggerFlyToCartAnimation(sourceElement, imageSrc) {
  // 1. Find the cart icon in the navbar
  const cartIcon = document.querySelector('.fa-shopping-cart') || document.querySelector('.fa');
  if (!cartIcon) return;

  // 2. Get the exact positions of the source button and the target cart icon
  const sourceRect = sourceElement.getBoundingClientRect();
  const targetRect = cartIcon.getBoundingClientRect();

  // 3. Create the flying image clone
  const flyingImg = document.createElement('img');
  flyingImg.src = imageSrc;
  flyingImg.classList.add('flying-cart-item');

  // Set initial position and size (matches the product card image)
  flyingImg.style.width = '80px';
  flyingImg.style.height = '80px';
  flyingImg.style.left = `${sourceRect.left}px`;
  flyingImg.style.top = `${sourceRect.top}px`;

  document.body.appendChild(flyingImg);

  // 4. Force a browser reflow so the transition works, then start the animation
  requestAnimationFrame(() => {
    // Calculate the distance to the cart icon (center of the cart icon)
    const targetX = targetRect.left + (targetRect.width / 2) - 40; // offset by half width
    const targetY = targetRect.top + (targetRect.height / 2) - 40;

    // Move the image to the cart icon and scale it down
    flyingImg.style.left = `${targetX}px`;
    flyingImg.style.top = `${targetY}px`;
    flyingImg.style.transform = 'scale(0.1)';
    flyingImg.style.opacity = '0';
  });

  // 5. Clean up the DOM and add bounce effect after animation completes
  setTimeout(() => {
    flyingImg.remove();

    // Add a bounce to the cart icon
    cartIcon.classList.add('cart-icon-bounce');
    setTimeout(() => {
      cartIcon.classList.remove('cart-icon-bounce');
    }, 300);
  }, 800); // Matches the CSS transition duration
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text ?? '';
  return div.innerHTML;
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