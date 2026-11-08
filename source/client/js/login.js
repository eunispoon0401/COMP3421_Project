function openLoginModal(event) {
        event.preventDefault();
        document.getElementById('login-modal').style.display = 'flex';
        switchAuthView('login'); // Default to login view when opened
        document.getElementById('menu-toggle').checked = false; // Close mobile menu if open
      }

      function closeLoginModal() {
        document.getElementById('login-modal').style.display = 'none';
      }

      function switchAuthView(view) {
        const loginContainer = document.getElementById('login-container');
        const registerContainer = document.getElementById('register-container');
        
        if (view === 'register') {
          loginContainer.style.display = 'none';
          registerContainer.style.display = 'block';
        } else {
          loginContainer.style.display = 'block';
          registerContainer.style.display = 'none';
        }
      }

      // Close modal if user clicks outside the modal content box
      window.onclick = function(event) {
        const modal = document.getElementById('login-modal');
        if (event.target === modal) {
          modal.style.display = 'none';
        }
      }