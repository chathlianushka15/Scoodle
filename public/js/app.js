// Saved login details live in the browser's localStorage
const getToken = () => localStorage.getItem('token');
const getUser = () => JSON.parse(localStorage.getItem('user') || 'null');

// One helper for every API call: adds the JWT, parses JSON, throws on errors
async function api(path, options = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (getToken()) headers.Authorization = `Bearer ${getToken()}`;
  const res = await fetch('/api' + path, { ...options, headers });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Something went wrong');
  return data;
}

// Escape HTML so user-submitted text can never run as a script (XSS protection)
const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Only allow http/https links
const safeUrl = (u) => (/^https?:\/\//i.test(u) ? u : '#');

function logout() {
  localStorage.clear();
  location.href = '/index.html';
}

// Builds the navbar on every page
function renderNav() {
  const user = getUser();
  const links = [
    '<a href="/index.html">Explore</a>',
    '<a href="/tracker.html">My Tracker</a>',
    '<a href="/submit.html">Submit</a>',
  ];
    if (user) links.splice(2, 0, '<a href="/interests.html">Interests</a>');
  if (user && user.role === 'admin') links.push('<a href="/admin.html">Admin</a>');
  links.push(
    user
      ? `<span>Hi, ${esc(user.name)}</span><button class="btn ghost" onclick="logout()">Logout</button>`
      : '<a class="btn" href="/login.html">Login</a>'
  );
  document.getElementById('nav').innerHTML =
    `<div class="container"><nav><a class="logo" href="/index.html">scoodle</a><div class="links">${links.join('')}</div></nav></div>`;
}
renderNav();