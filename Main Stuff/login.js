/**
 * LOGIN FORM HANDLER (Development Reference)
 * NOTE: For production, use server-side handling via Express routes
 * This is kept as a reference for client-side authentication flow
 */

document.addEventListener('DOMContentLoaded', function() {
  const loginForm = document.getElementById('loginForm');
  if (!loginForm) return;

  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    const username = document.getElementById('username')?.value.trim();
    const password = document.getElementById('password')?.value.trim();
    const errorEl = document.getElementById('loginError');

    if (!username || !password) {
      if (errorEl) errorEl.textContent = 'Username dan password harus diisi!';
      return;
    }

    if (errorEl) errorEl.textContent = '';

    try {
      const res = await fetch('http://localhost:3000/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });

      const data = await res.json();

      if (res.ok) {
        localStorage.setItem('authToken', data.token);
        window.location.href = 'index.html';
      } else {
        if (errorEl) errorEl.textContent = data.message || 'Login gagal!';
      }
    } catch (err) {
      console.error('Login error:', err);
      if (errorEl) errorEl.textContent = 'Gagal terhubung ke server!';
    }
  });
});
