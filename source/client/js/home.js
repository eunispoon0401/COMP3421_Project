document.addEventListener('DOMContentLoaded', () => {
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
        const imgSrc =
          product.image_url && product.image_url.trim() !== ''
            ? product.image_url
            : FALLBACK_PRODUCT_IMAGE;

        return `
          <div class="product-card">
            <img src="${imgSrc}" alt="${escapeHtml(product.product_name)}">
            <h3>${escapeHtml(product.product_name)}</h3>
            <p class = price>$${Number(product.price).toFixed(1)}</p>
            <p class = sold>Sold: ${Number(product.total_sold || 0)}</p>
          </div>
        `;
      })
      .join('');
  } catch (error) {
    console.error('Error loading top products:', error);
    grid.innerHTML = '<p>Unable to load recommended products.</p>';
  }
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text ?? '';
  return div.innerHTML;
}