document.addEventListener('DOMContentLoaded', () => {
  const userString = localStorage.getItem('currentUser');
  if (!userString) {
    alert('Please login first to view your personal information.');
    window.location.href = '/pawshop/home.html';
    return;
  }

  const user = JSON.parse(userString);
  document.getElementById('profile-user-id').textContent = user.user_id || '-';
  document.getElementById('profile-user-name').textContent = user.user_name || '-';
  document.getElementById('profile-email').textContent = user.email || '-';
  document.getElementById('profile-role').textContent = user.admin === 1 ? 'Admin' : 'Customer';
});