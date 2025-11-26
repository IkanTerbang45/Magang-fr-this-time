// Development login script - do not include directly, use the server endpoint for form submission.
// Copied from login.js
document.getElementById("loginForm")?.addEventListener("submit", async (e) => {
  e.preventDefault();
  const username = document.getElementById("username")?.value.trim();
  const password = document.getElementById("password")?.value.trim();
  const errorEl = document.getElementById("loginError");
  if (errorEl) errorEl.textContent = "";
  try {
    const res = await fetch("http://localhost:3000/api/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ username, password}), });
    const data = await res.json();
    if (res.ok) { localStorage.setItem('authToken', data.token); window.location.href = 'index.html'; } else { if (errorEl) errorEl.textContent = data.message || 'Login gagal!'; }
  } catch (err) { if (errorEl) errorEl.textContent = 'Gagal terhubung ke server!'; }
});
