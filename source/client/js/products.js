const FALLBACK_PRODUCT_IMAGE =
    'https://images.unsplash.com/photo-1560743173-567a3b5658b1?q=80&w=800&auto=format&fit=crop';

const MIN_PRICE_LIMIT = 0;
const MAX_PRICE_LIMIT = 999;

document.addEventListener('DOMContentLoaded', () => {
    setupFilters();
    initPriceRangeSlider();
    loadProducts(); // Initial load
});

function setupFilters() {
    const form = document.querySelector('.search-container form');
    const categorySelect = document.querySelector('.search-container select[name="category"]');

    if (form) {
        form.addEventListener('submit', (event) => {
            event.preventDefault();
            loadProducts();
        });
    }

    if (categorySelect) {
        categorySelect.addEventListener('change', () => {
            loadProducts();
        });
    }
}

function initPriceRangeSlider() {
    const minInput = document.getElementById('min-price');
    const maxInput = document.getElementById('max-price');
    const minSlider = document.getElementById('min');
    const maxSlider = document.getElementById('max');
    const rangeHighlight = document.querySelector('.range-slider .range');

    if (!minSlider || !maxSlider) return;

    minSlider.min = MIN_PRICE_LIMIT;
    minSlider.max = MAX_PRICE_LIMIT;
    maxSlider.min = MIN_PRICE_LIMIT;
    maxSlider.max = MAX_PRICE_LIMIT;

    function updateVisualTrack(minVal, maxVal) {
        if (!rangeHighlight) return;
        const span = MAX_PRICE_LIMIT - MIN_PRICE_LIMIT || 1;
        const leftPercent = ((minVal - MIN_PRICE_LIMIT) / span) * 100;
        const rightPercent = ((maxVal - MIN_PRICE_LIMIT) / span) * 100;

        rangeHighlight.style.left = `${leftPercent}%`;
        rangeHighlight.style.width = `${Math.max(0, rightPercent - leftPercent)}%`;
    }

    function handleSliderChange() {
        let minVal = Number(minSlider.value);
        let maxVal = Number(maxSlider.value);

        if (minVal > maxVal) {
            if (document.activeElement === minSlider) {
                maxVal = minVal;
                maxSlider.value = maxVal;
            } else {
                minVal = maxVal;
                minSlider.value = minVal;
            }
        }

        if (minInput) minInput.value = minVal;
        if (maxInput) maxInput.value = maxVal;
        updateVisualTrack(minVal, maxVal);
    }

    function handleNumberChange() {
        let minVal = minInput ? Number(minInput.value) : MIN_PRICE_LIMIT;
        let maxVal = maxInput ? Number(maxInput.value) : MAX_PRICE_LIMIT;

        if (Number.isNaN(minVal)) minVal = MIN_PRICE_LIMIT;
        if (Number.isNaN(maxVal)) maxVal = MAX_PRICE_LIMIT;

        minVal = Math.max(MIN_PRICE_LIMIT, Math.min(MAX_PRICE_LIMIT, minVal));
        maxVal = Math.max(MIN_PRICE_LIMIT, Math.min(MAX_PRICE_LIMIT, maxVal));

        if (minVal > maxVal) maxVal = minVal;

        minSlider.value = minVal;
        maxSlider.value = maxVal;
        if (minInput) minInput.value = minVal;
        if (maxInput) maxInput.value = maxVal;

        updateVisualTrack(minVal, maxVal);
        loadProducts();
    }

    minSlider.addEventListener('input', handleSliderChange);
    maxSlider.addEventListener('input', handleSliderChange);
    minSlider.addEventListener('change', loadProducts);
    maxSlider.addEventListener('change', loadProducts);
    if (minInput) minInput.addEventListener('change', handleNumberChange);
    if (maxInput) maxInput.addEventListener('change', handleNumberChange);

    const initialMin = minInput ? Number(minInput.value) || MIN_PRICE_LIMIT : MIN_PRICE_LIMIT;
    const initialMax = maxInput ? Number(maxInput.value) || MAX_PRICE_LIMIT : MAX_PRICE_LIMIT;
    minSlider.value = initialMin;
    maxSlider.value = initialMax;
    updateVisualTrack(initialMin, initialMax);
}

async function loadProducts() {
    const grid = document.getElementById('products-grid');
    if (!grid) return;

    const search = document.querySelector('.search-container input[name="search"]')?.value.trim() || '';
    const category = document.querySelector('.search-container select[name="category"]')?.value || '';
    const minPrice = document.getElementById('min-price')?.value ?? MIN_PRICE_LIMIT;
    const maxPrice = document.getElementById('max-price')?.value ?? MAX_PRICE_LIMIT;

    const params = new URLSearchParams();
    if (search) params.set('search', search);
    if (category) params.set('category', category);
    if (minPrice !== '') params.set('minPrice', minPrice);
    if (maxPrice !== '') params.set('maxPrice', maxPrice);

    const queryString = params.toString();
    const url = queryString ? `/pawshop/api/products?${queryString}` : '/pawshop/api/products';

    try {
        const response = await fetch(url);
        const products = await response.json();

        if (!response.ok || !Array.isArray(products) || products.length === 0) {
            grid.innerHTML = '<p>No matching products found.</p>';
            return;
        }

        grid.innerHTML = products
            .map((product) => {
                const imgSrc =
                    product.image_url && product.image_url.trim() !== ''
                        ? product.image_url
                        : FALLBACK_PRODUCT_IMAGE;

                return `
            <div class="product-card" data-product-id="${escapeHtml(product.product_id)}">
            <img src="${imgSrc}" alt="${escapeHtml(product.product_name)}">
            <div>
              <p class="product-category">${escapeHtml(product.category_name || 'General')}</p>
              <h3>${escapeHtml(product.product_name)}</h3>
              <p class="product-price">$${Number(product.price).toFixed(1)}</p>
              <p class="product-stock">In stock: ${Number(product.stock)}</p>
              <button class="add-to-cart-btn" 
                      data-id="${product.product_id}" 
                      data-name="${escapeHtml(product.product_name)}" 
                      data-price="${product.price}"
                      data-img="${imgSrc}">
                Add to Cart
              </button>
            </div>
          </div>
        `;
            })
            .join('');

        attachAddToCartListeners();

    } catch (error) {
        console.error('Error loading products:', error);
        grid.innerHTML = '<p>Unable to load products right now.</p>';
    }
}

function attachAddToCartListeners() {
  const grid = document.getElementById('products-grid');
  if (!grid) return;

  grid.addEventListener('click', (e) => {
    const button = e.target.closest('.add-to-cart-btn');
    if (!button) return;

    // 1. Check login
    const userString = localStorage.getItem('currentUser');
    if (!userString) {
      alert('Please login first to add items to your cart.');
      if(typeof openLoginModal === 'function') openLoginModal(e);
      return;
    }

    // 2. Get product data
    const id = button.getAttribute('data-id');
    const name = button.getAttribute('data-name');
    const price = parseFloat(button.getAttribute('data-price'));
    const img = button.getAttribute('data-img');

    // 3. Trigger Animation!
    triggerFlyToCartAnimation(button, img);

    // 4. Save to localStorage (delayed slightly to feel like it happens after the fly)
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
  });

  
}

// --- The Animation Logic ---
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