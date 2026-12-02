document.addEventListener('DOMContentLoaded', () => {
  checkLoginStatus();
  protectRoutes();
  setupProtectedNavLinks();
  setupUserDropdownClick();
});

// Helper to get currently logged-in user
function getCurrentUser() {
  const userString = localStorage.getItem('currentUser');
  if (!userString) return null;
  try {
    return JSON.parse(userString);
  } catch (err) {
    return null;
  }
}

// Intercept clicks on Transaction and Cart links when not logged in
function setupProtectedNavLinks() {
  const protectedLinks = document.querySelectorAll(
    'a[href*="transaction.html"], a[href*="cart.html"]'
  );

  protectedLinks.forEach((link) => {
    link.addEventListener('click', (event) => {
      if (!getCurrentUser()) {
        event.preventDefault();
        openLoginModal(event);
      }
    });
  });
}

function setupUserDropdownClick() {
  const dropdownBtn = document.getElementById('nav-username');
  const dropdownContent = document.querySelector('.user-dropdown-content');

  if (dropdownBtn && dropdownContent) {
    dropdownBtn.addEventListener('click', (event) => {
      event.stopPropagation();
      const isOpen = dropdownContent.classList.contains('show');
      dropdownContent.classList.toggle('show', !isOpen);
    });

    document.addEventListener('click', (event) => {
      if (!event.target.closest('.user-dropdown')) {
        dropdownContent.classList.remove('show');
      }
    });
  }
}

// 2. Handle Login Form Submission
const loginForm = document.getElementById('login-form');
if (loginForm) {
  loginForm.addEventListener('submit', async function (event) {
    event.preventDefault();

    const email = document.getElementById('login-email').value;
    const password = document.getElementById('login-password').value;

    try {
      const response = await fetch('/pawshop/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });

      const data = await response.json();

      if (response.ok && data.message === 'Login successful') {
        localStorage.setItem('currentUser', JSON.stringify(data.user));
        const savedCart = localStorage.getItem(`cart_${data.user.user_id}`);
        if (savedCart) {
          localStorage.setItem('cart', savedCart);
        } else {
          localStorage.removeItem('cart');
        }
        checkLoginStatus();
        closeLoginModal();
        if (data.user.admin == 1){
          window.location.href = '/pawshop/admin.html';
        }else{
          location.reload();
        }
      } else {
        alert('Login failed: ' + (data.error || 'Invalid credentials'));
      }
    } catch (error) {
      console.error('Connection error:', error);
      alert('Unable to connect to the server.');
    }
  });
}

// 3. Update Navbar and Side Menu based on Login Status
function checkLoginStatus() {
  const user = getCurrentUser();
  const loginBtn = document.getElementById('nav-login-btn');
  const userProfile = document.getElementById('nav-user-profile');
  const usernameDisplay = document.getElementById('nav-username');
  const navbar = document.querySelector('.navbar');
  const sideMenuLinks = document.querySelector('.side-menu-links');
  const standardLinks = ['home.html', 'products.html', 'about.html', 'transaction.html', 'cart.html'];
  
  // Get current path for active link checking
  const currentPath = window.location.pathname;

  if (user) {
    document.body.classList.add('logged-in');
    document.body.classList.remove('logged-out');

    if (loginBtn) {
      loginBtn.style.setProperty('display', 'none', 'important');
    }
    if (userProfile) {
      userProfile.style.setProperty('display', 'inline-block', 'important');
    }
    if (usernameDisplay) {
      usernameDisplay.textContent = `Hi, ${user.user_name}`;
    }

    if (user.admin === 1) {
      // --- ADMIN LOGGED IN ---
      document.querySelectorAll('.navbar > a').forEach((link) => {
        if (standardLinks.some((url) => link.href.includes(url))) {
          link.style.display = 'none';
        }
      });

      // Check which page we are on to set the active class
      const isAdminPage = currentPath.includes('admin.html');
      const isOrderPage = currentPath.includes('order_manage.html');

      if (sideMenuLinks) {
        sideMenuLinks.innerHTML = `
          <li><a href="/pawshop/admin.html" class="${isAdminPage ? 'active' : ''}">Admin Panel</a></li>
          <li><a href="/pawshop/order_manage.html" class="${isOrderPage ? 'active' : ''}">Order Management</a></li>
          <li><a href="#" onclick="logoutUser(event)">Logout</a></li>
        `;
      }

      if (navbar && !document.getElementById('nav-admin-link')) {
        const rightEl = navbar.querySelector('.right');

        const adminLink = document.createElement('a');
        adminLink.id = 'nav-admin-link';
        adminLink.href = '/pawshop/admin.html';
        adminLink.textContent = 'Admin Panel';
        // Add active class if on admin page
        if (isAdminPage) adminLink.classList.add('active');

        const orderLink = document.createElement('a');
        orderLink.id = 'nav-order-link';
        orderLink.href = '/pawshop/order_manage.html';
        orderLink.textContent = 'Order Management';
        // Add active class if on order page
        if (isOrderPage) orderLink.classList.add('active');

        if (rightEl) {
          navbar.insertBefore(adminLink, rightEl);
          navbar.insertBefore(orderLink, rightEl);
        } else {
          navbar.appendChild(adminLink);
          navbar.appendChild(orderLink);
        }
      } else {
         // If the links already exist, just update their active state
         const existingAdmin = document.getElementById('nav-admin-link');
         const existingOrder = document.getElementById('nav-order-link');
         if (existingAdmin) {
             if (isAdminPage) existingAdmin.classList.add('active');
             else existingAdmin.classList.remove('active');
         }
         if (existingOrder) {
             if (isOrderPage) existingOrder.classList.add('active');
             else existingOrder.classList.remove('active');
         }
      }

    } else {
      // --- CUSTOMER LOGGED IN ---
      document.querySelectorAll('.navbar > a').forEach((link) => {
        if (standardLinks.some((url) => link.href.includes(url))) {
          link.style.display = 'block';
        }
      });

      document.getElementById('nav-admin-link')?.remove();
      document.getElementById('nav-order-link')?.remove();

      // Set active class for customer pages in side menu
      const isHome = currentPath.includes('home.html') || currentPath.endsWith('/');
      const isProducts = currentPath.includes('products.html');
      const isAbout = currentPath.includes('about.html');
      const isTrans = currentPath.includes('transaction.html');
      const isProfile = currentPath.includes('profile.html');
      const isCart = currentPath.includes('cart.html');

      if (sideMenuLinks) {
        sideMenuLinks.innerHTML = `
          <li><a href="./home.html" class="${isHome ? 'active' : ''}">Home</a></li>
          <li><a href="./products.html" class="${isProducts ? 'active' : ''}">Products</a></li>
          <li><a href="./about.html" class="${isAbout ? 'active' : ''}">About us</a></li>
          <li><a href="./transaction.html" class="${isTrans ? 'active' : ''}">Transaction</a></li>
          <li><a href="./profile.html" class="${isProfile ? 'active' : ''}">Personal Information</a></li>
          <li><a href="./cart.html" class="${isCart ? 'active' : ''}">Cart</a></li>
          <li><a href="#" onclick="logoutUser(event)">Logout</a></li>
        `;
      }
    }
  } else {
    // --- USER IS LOGGED OUT ---
    document.body.classList.add('logged-out');
    document.body.classList.remove('logged-in');

    if (loginBtn) {
      loginBtn.style.setProperty('display', 'inline-block', 'important');
    }
    if (userProfile) {
      userProfile.style.setProperty('display', 'none', 'important');
    }
    if (usernameDisplay) {
      usernameDisplay.textContent = 'Hi, User';
    }

    document.getElementById('nav-admin-link')?.remove();
    document.getElementById('nav-order-link')?.remove();

    document.querySelectorAll('.navbar > a').forEach((link) => {
      if (link.id !== 'nav-login-btn') {
        link.style.display = 'block';
      }
    });

    const isHome = currentPath.includes('home.html') || currentPath.endsWith('/');
    const isProducts = currentPath.includes('products.html');
    const isAbout = currentPath.includes('about.html');
    const isTrans = currentPath.includes('transaction.html');
    const isCart = currentPath.includes('cart.html');

    if (sideMenuLinks) {
      sideMenuLinks.innerHTML = `
        <li><a href="./home.html" class="${isHome ? 'active' : ''}">Home</a></li>
        <li><a href="./products.html" class="${isProducts ? 'active' : ''}">Products</a></li>
        <li><a href="./about.html" class="${isAbout ? 'active' : ''}">About us</a></li>
        <li><a href="./transaction.html" class="${isTrans ? 'active' : ''}">Transaction</a></li>
        <li><a href="#" onclick="openLoginModal(event)">Login</a></li>
        <li><a href="./cart.html" class="${isCart ? 'active' : ''}">Cart</a></li>
      `;
    }
  }
}

// 4. Protect Cart & Transaction Pages on Direct Load
function protectRoutes() {
  const user = getCurrentUser();
  const currentPath = window.location.pathname;

  if (currentPath.includes('cart.html') || currentPath.includes('transaction.html')) {
    if (!user) {
      window.location.href = '/pawshop/home.html';
    }
  }
}

// 5. Handle Logout
function logoutUser(event) {
  if (event) event.preventDefault();
  const user = getCurrentUser();
  if (user) {
    const currentCart = localStorage.getItem('cart');
    if (currentCart) {
      localStorage.setItem(`cart_${user.user_id}`, currentCart);
    }else{
      localStorage.removeItem(`cart_${user.user_id}`);
    }
  }
  localStorage.removeItem('currentUser');
  localStorage.removeItem('cart');
  alert('You have been logged out.');
  window.location.href = '/pawshop/home.html';
}

// --- Modal Functions ---
function openLoginModal(event) {
  if (event) event.preventDefault();
  const modal = document.getElementById('login-modal');
  if (modal) modal.style.display = 'flex';
  switchAuthView('login');
  const menuToggle = document.getElementById('menu-toggle');
  if (menuToggle) menuToggle.checked = false;
}

function closeLoginModal() {
  const modal = document.getElementById('login-modal');
  if (modal) modal.style.display = 'none';
}

function switchAuthView(view) {
  const loginContainer = document.getElementById('login-container');
  const registerContainer = document.getElementById('register-container');

  if (view === 'register') {
    if (loginContainer) loginContainer.style.display = 'none';
    if (registerContainer) registerContainer.style.display = 'block';
  } else {
    if (loginContainer) loginContainer.style.display = 'block';
    if (registerContainer) registerContainer.style.display = 'none';
  }
}

window.addEventListener('click', function (event) {
  const modal = document.getElementById('login-modal');
  if (modal && event.target === modal) {
    modal.style.display = 'none';
  }
});

// 6. Handle Registration Form Submission
const registerForm = document.getElementById('register-form');
if (registerForm) {
  registerForm.addEventListener('submit', async function (event) {
    event.preventDefault();

    const user_name = document.getElementById('reg-name').value.trim();
    const email = document.getElementById('reg-email').value.trim();
    const password = document.getElementById('reg-password').value;
    const role = document.getElementById('reg-role').value;
    const admin = role === 'admin' ? 1 : 0;

    if (!user_name || !email || !password || !role) {
      alert('Please fill in all fields and select a role.');
      return;
    }

    try {
      const response = await fetch('/pawshop/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_name, email, password, admin })
      });

      const data = await response.json();

      if (response.ok && data.message === 'Registered successfully') {
        alert('Account created successfully! You can now log in.');
        registerForm.reset();
        switchAuthView('login');
      } else {
        alert('Sign up failed: ' + (data.error || 'Unable to register'));
      }
    } catch (error) {
      console.error('Connection error:', error);
      alert('Unable to connect to the server.');
    }
  });
}