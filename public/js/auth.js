let mode = 'login'; // "login" or "register"

const $ = (id) => document.getElementById(id);

// Switch between the Login and Register tabs
function setMode(m) {
  mode = m;
  const isLogin = m === 'login';
  $('tabLogin').classList.toggle('active', isLogin);
  $('tabRegister').classList.toggle('active', !isLogin);
  $('name').style.display = isLogin ? 'none' : 'block';
  $('authTitle').textContent = isLogin ? 'Welcome back' : 'Join Scoodle';
  $('authSub').textContent = isLogin
    ? 'Log in to save and track opportunities.'
    : 'Create a free account in 10 seconds.';
  $('submitBtn').textContent = isLogin ? 'Login' : 'Create account';
  $('error').textContent = '';
}

// Calls the login API and stores the token and user in localStorage
async function doLogin(email, password) {
  const data = await api('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
  localStorage.setItem('token', data.token);
  localStorage.setItem('user', JSON.stringify(data.user));
}

$('tabLogin').onclick = () => setMode('login');
$('tabRegister').onclick = () => setMode('register');

$('authForm').addEventListener('submit', async (e) => {
  e.preventDefault(); // stop the page from reloading
  $('error').textContent = '';
  const email = $('email').value.trim();
  const password = $('password').value;

  try {
    if (mode === 'register') {
      await api('/auth/register', {
        method: 'POST',
        body: JSON.stringify({ name: $('name').value.trim(), email, password }),
      });
    }
    // After registering we log in straight away, so the user does it only once
    await doLogin(email, password);
    location.href = '/index.html';
  } catch (err) {
    $('error').textContent = err.message; // e.g. "Invalid email or password"
  }
});