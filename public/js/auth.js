let mode = 'login'; // "login" or "register"
const $ = (id) => document.getElementById(id);

const COMMON = ['12345678', '123456789', '1234567890', 'password', 'password1', 'password123', 'qwerty123',
  'qwertyuiop', '11111111', 'abcd1234', 'iloveyou', 'admin123', 'welcome1', 'letmein123'];
const LABELS = ['Too weak', 'Weak', 'Weak', 'Fair', 'Good', 'Strong'];
const COLORS = ['#c9533f', '#c9533f', '#e08a3c', '#d9b53d', '#8fb35a', '#4f8a3a'];

// Scores a password from 0 to 5 and checks the required rules
function checkPassword(p) {
  const rules = {
    length: p.length >= 8,
    case: /[a-z]/.test(p) && /[A-Z]/.test(p),
    number: /\d/.test(p),
    symbol: /[^A-Za-z0-9]/.test(p),
    common: !COMMON.includes(p.toLowerCase()),
  };
  let score = 0;
  if (p.length >= 8) score++;
  if (p.length >= 12) score++;
  if (rules.case) score++;
  if (rules.number) score++;
  if (rules.symbol) score++;
  if (!rules.common) score = Math.min(score, 1);
  const ok = rules.length && rules.case && rules.number && rules.common; // symbol is optional
  return { rules, score, ok };
}

// Updates the meter and the checklist while the user types
function updateMeter() {
  const p = $('password').value;
  const r = checkPassword(p);
  $('meterBar').style.width = p ? (Math.max(r.score, 1) / 5) * 100 + '%' : '0';
  $('meterBar').style.background = COLORS[r.score];
  $('meterLabel').textContent = p ? (r.rules.common ? LABELS[r.score] : 'Too common, choose another') : '';
  document.querySelectorAll('#rules li').forEach((li) => {
    li.classList.toggle('ok', !!r.rules[li.dataset.rule]);
  });
}

// Switch between the Login and Register tabs
function setMode(m) {
  mode = m;
  const isLogin = m === 'login';
  $('tabLogin').classList.toggle('active', isLogin);
  $('tabRegister').classList.toggle('active', !isLogin);
  $('authBox').classList.toggle('wide', !isLogin);
  document.querySelectorAll('.reg-only').forEach((el) => { el.style.display = isLogin ? 'none' : ''; });
  $('password').placeholder = isLogin ? 'Password' : 'Create a password';
  $('password').autocomplete = isLogin ? 'current-password' : 'new-password';
  $('authTitle').textContent = isLogin ? 'Welcome back' : 'Join Scoodle';
  $('authSub').textContent = isLogin
    ? 'Log in to save and track opportunities.'
    : 'Create a free account. It takes a minute.';
  $('submitBtn').textContent = isLogin ? 'Login' : 'Create account';
  $('error').textContent = '';
}

async function doLogin(email, password) {
  const data = await api('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) });
  localStorage.setItem('token', data.token);
  localStorage.setItem('user', JSON.stringify(data.user));
}

$('tabLogin').onclick = () => setMode('login');
$('tabRegister').onclick = () => setMode('register');
$('password').addEventListener('input', updateMeter);

$('authForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  $('error').textContent = '';
  const email = $('email').value.trim();
  const password = $('password').value;

  try {
    if (!email || !password) throw new Error('Enter your email and password');

    if (mode === 'register') {
      // Browser-side checks (the server checks everything again)
      if (!$('name').value.trim()) throw new Error('Enter your name');
      if (!checkPassword(password).ok) throw new Error('Your password does not meet the rules below');
      if (password !== $('confirm').value) throw new Error('The two passwords do not match');
      if (!$('college').value.trim()) throw new Error('Enter your college or school');
      if (!$('stream').value) throw new Error('Choose your stream');
      if (!$('year').value) throw new Error('Choose your year of study');
      if (!$('country').value) throw new Error('Choose your country');
      const age = Number($('age').value);
      if (!age || age < 13 || age > 70) throw new Error('Enter a valid age (13 to 70)');

      await api('/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          name: $('name').value.trim(),
          email,
          password,
          college: $('college').value.trim(),
          stream: $('stream').value,
          yearOfStudy: $('year').value,
          country: $('country').value,
          age,
          lookingFor: [...document.querySelectorAll('#looking input:checked')].map((c) => c.value),
        }),
      });
    }

    await doLogin(email, password);
    location.href = '/index.html';
  } catch (err) {
    $('error').textContent = err.message;
  }
});

setMode('login');