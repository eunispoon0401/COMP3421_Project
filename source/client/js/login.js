// 1. Check Login Status, Protect Routes, and Bind Nav/Menu Guards on Page Load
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

// Toggle user dropdown when clicking "Hi, <user_name>"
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
            localStorage.removeItem('cart'); // Start with an empty cart for new users
        }
        checkLoginStatus();
        closeLoginModal();
        location.reload();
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
  const sideMenuLinks = document.querySelector('.side-menu-links');

  if (user) {
    if (loginBtn) loginBtn.style.display = 'none';
    if (userProfile) userProfile.style.display = 'inline-block';
    if (usernameDisplay) usernameDisplay.textContent = `Hi, ${user.user_name}`;

    // Update side-menu: replace Login with Personal Information + Logout
    if (sideMenuLinks) {
      const existingLoginLi = sideMenuLinks.querySelector('a[onclick*="openLoginModal"]')?.parentElement;
      if (existingLoginLi) {
        existingLoginLi.remove();
      }

      if (!document.getElementById('side-personal-info')) {
        const personalLi = document.createElement('li');
        personalLi.id = 'side-personal-info';
        personalLi.innerHTML = `<a href="./profile.html">Personal Information</a>`;
        sideMenuLinks.appendChild(personalLi);
      }

      if (!document.getElementById('side-logout')) {
        const logoutLi = document.createElement('li');
        logoutLi.id = 'side-logout';
        logoutLi.innerHTML = `<a href="#" onclick="logoutUser(event)">Logout</a>`;
        sideMenuLinks.appendChild(logoutLi);
      }
    }
  } else {
    if (loginBtn) loginBtn.style.display = 'inline-block';
    if (userProfile) userProfile.style.display = 'none';

    // Restore Login in side-menu if logged out
    if (sideMenuLinks) {
      document.getElementById('side-personal-info')?.remove();
      document.getElementById('side-logout')?.remove();

      if (!sideMenuLinks.querySelector('a[onclick*="openLoginModal"]')) {
        const loginLi = document.createElement('li');
        loginLi.innerHTML = `<a href="#" onclick="openLoginModal(event)">Login</a>`;
        sideMenuLinks.appendChild(loginLi);
      }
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
  const userString = localStorage.getItem('currentUser');
  if (userString) {
    const user = JSON.parse(userString);
    const currentCart = localStorage.getItem('cart');
    if (currentCart) {
      localStorage.setItem(`cart_${user.user_id}`, currentCart);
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

