import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api, { errMsg } from '../api';
import { useAuth } from '../context/AuthContext';

const COMMON = ['12345678', '123456789', '1234567890', 'password', 'password1', 'password123', 'qwerty123',
  'qwertyuiop', '11111111', 'abcd1234', 'iloveyou', 'admin123', 'welcome1', 'letmein123'];
const LABELS = ['Too weak', 'Weak', 'Weak', 'Fair', 'Good', 'Strong'];
const COLORS = ['#c9533f', '#c9533f', '#e08a3c', '#d9b53d', '#8fb35a', '#4f8a3a'];

const STREAMS = ['Engineering / Technology', 'Science', 'Commerce / Business', 'Arts / Humanities', 'Law', 'Medicine / Health', 'Design', 'Other'];
const YEARS = ['School (11-12)', '1st', '2nd', '3rd', '4th', '5th', 'Postgraduate', 'Other'];
const COUNTRIES = ['India', 'Nepal', 'Bangladesh', 'Sri Lanka', 'United States', 'United Kingdom', 'Other'];
const LOOKING = [['hackathon', 'Hackathons'], ['competition', 'Competitions'], ['scholarship', 'Scholarships'],
  ['conference', 'Conferences'], ['webinar', 'Webinars'], ['funding', 'Funding'], ['government', 'Government']];

// Scores a password from 0 to 5 and checks each rule (the server enforces them again)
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
  return { rules, score, ok: rules.length && rules.case && rules.number && rules.common };
}

const EMPTY = { name: '', email: '', password: '', confirm: '', college: '', stream: '', year: '', country: '', age: '', looking: [] };

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState('login');
  const [f, setF] = useState(EMPTY);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const isLogin = mode === 'login';
  const pw = checkPassword(f.password);

  // One handler for every text input (controlled components)
  const on = (key) => (e) => setF({ ...f, [key]: e.target.value });
  const toggleLooking = (v) =>
    setF({ ...f, looking: f.looking.includes(v) ? f.looking.filter((x) => x !== v) : [...f.looking, v] });

  const switchMode = (m) => { setMode(m); setError(''); };

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      if (!f.email || !f.password) throw new Error('Enter your email and password');

      if (!isLogin) {
        if (!f.name.trim()) throw new Error('Enter your name');
        if (!pw.ok) throw new Error('Your password does not meet the rules below');
        if (f.password !== f.confirm) throw new Error('The two passwords do not match');
        if (!f.college.trim()) throw new Error('Enter your college or school');
        if (!f.stream) throw new Error('Choose your stream');
        if (!f.year) throw new Error('Choose your year of study');
        if (!f.country) throw new Error('Choose your country');
        const age = Number(f.age);
        if (!age || age < 13 || age > 70) throw new Error('Enter a valid age (13 to 70)');
      }

      setBusy(true);
      if (!isLogin) {
        await api.post('/auth/register', {
          name: f.name.trim(),
          email: f.email.trim(),
          password: f.password,
          college: f.college.trim(),
          stream: f.stream,
          yearOfStudy: f.year,
          country: f.country,
          age: Number(f.age),
          lookingFor: f.looking,
        });
      }
      // After registering, log in straight away
      const { data } = await api.post('/auth/login', { email: f.email.trim(), password: f.password });
      login(data.token, data.user);
      navigate('/');
    } catch (err) {
      setError(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={`auth-box ${isLogin ? '' : 'wide'}`}>
      <div className="auth-bar">● ● ●&nbsp;&nbsp; scoodle.com/account</div>
      <div className="auth-body">
        <div className="tabs">
          <button type="button" className={`tab ${isLogin ? 'active' : ''}`} onClick={() => switchMode('login')}>Login</button>
          <button type="button" className={`tab ${!isLogin ? 'active' : ''}`} onClick={() => switchMode('register')}>Register</button>
        </div>

        <h1>{isLogin ? 'Welcome back' : 'Join Scoodle'}</h1>
        <p className="muted">{isLogin ? 'Log in to save and track opportunities.' : 'Create a free account. It takes a minute.'}</p>

        <form onSubmit={submit} noValidate>
          {!isLogin && <input placeholder="Your name" value={f.name} onChange={on('name')} />}
          <input type="email" placeholder="Email" value={f.email} onChange={on('email')} />
          <input type="password" placeholder={isLogin ? 'Password' : 'Create a password'}
            autoComplete={isLogin ? 'current-password' : 'new-password'} value={f.password} onChange={on('password')} />

          {!isLogin && (
            <>
              {/* Live strength meter and rule checklist */}
              <div>
                <div className="meter">
                  <div className="meter-bar" style={{ width: f.password ? `${(Math.max(pw.score, 1) / 5) * 100}%` : 0, background: COLORS[pw.score] }} />
                </div>
                <div className="meter-label">{f.password ? (pw.rules.common ? LABELS[pw.score] : 'Too common, choose another') : ''}</div>
                <ul className="rules">
                  <li className={pw.rules.length ? 'ok' : ''}>At least 8 characters</li>
                  <li className={pw.rules.case ? 'ok' : ''}>Upper and lower case letters</li>
                  <li className={pw.rules.number ? 'ok' : ''}>At least one number</li>
                  <li className={pw.rules.symbol ? 'ok' : ''}>A symbol like ! or @ (makes it stronger)</li>
                </ul>
              </div>

              <input type="password" placeholder="Confirm password" autoComplete="new-password" value={f.confirm} onChange={on('confirm')} />

              <div className="reg-section">About you</div>
              <input placeholder="College or school" value={f.college} onChange={on('college')} />
              <div className="form-row">
                <select value={f.stream} onChange={on('stream')}>
                  <option value="">Stream</option>
                  {STREAMS.map((s) => <option key={s}>{s}</option>)}
                </select>
                <select value={f.year} onChange={on('year')}>
                  <option value="">Year of study</option>
                  {YEARS.map((y) => <option key={y}>{y}</option>)}
                </select>
              </div>
              <div className="form-row">
                <select value={f.country} onChange={on('country')}>
                  <option value="">Country</option>
                  {COUNTRIES.map((c) => <option key={c}>{c}</option>)}
                </select>
                <input type="number" min="13" max="70" placeholder="Age" value={f.age} onChange={on('age')} />
              </div>

              <div className="reg-section">What are you looking for?</div>
              <div className="looking">
                {LOOKING.map(([value, label]) => (
                  <label key={value}>
                    <input type="checkbox" checked={f.looking.includes(value)} onChange={() => toggleLooking(value)} /> {label}
                  </label>
                ))}
              </div>
            </>
          )}

          <button className="btn" disabled={busy}>
            {busy ? 'Please wait...' : isLogin ? 'Login' : 'Create account'}
          </button>
        </form>
        <div className="auth-error">{error}</div>
      </div>
    </div>
  );
}