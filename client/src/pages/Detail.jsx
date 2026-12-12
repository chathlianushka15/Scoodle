import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import useFetch from '../hooks/useFetch';
import api, { errMsg } from '../api';
import { useAuth } from '../context/AuthContext';
import OpportunityCard, { Cover, daysLeft } from '../components/OpportunityCard';

const SOURCE_LABELS = {
  'confs.tech': 'confs.tech (open-source conference dataset)',
  gitnation: 'GitNation public API',
  hackclub: 'Hack Club events API',
  ctftime: 'CTFtime.org (open API)',
  codeforces: 'Codeforces API',
  opportunitydesk: 'Opportunity Desk (public feed)',
  curated: 'Curated sample data',
  'unstop-sample': 'Sample data',
  'youth-forum-sample': 'Sample data',
  manual: 'Community submission',
};

// The application form, built from the questions stored inside the opportunity
function ApplyBox({ o }) {
  const { user } = useAuth();
  const questions = (o.form && o.form.questions) || [];
  const needsCheck = !!user && questions.length > 0;
  const [answers, setAnswers] = useState({});
  const [applied, setApplied] = useState(false);
  const [checking, setChecking] = useState(needsCheck);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  // Has this student already applied?
  useEffect(() => {
    if (!needsCheck) return;
    api.get('/responses/mine')
      .then((r) => setApplied(r.data.some((x) => x.opportunityId === o.id)))
      .catch(() => {})
      .finally(() => setChecking(false));
  }, [needsCheck, o.id]);

  if (!questions.length) return null;

  if (!user) {
    return (
      <div className="apply-box">
        <h2>Apply on Scoodle</h2>
        <p>This opportunity has an application form. <Link to="/login"><strong>Log in</strong></Link> to fill it.</p>
      </div>
    );
  }
  if (checking) return <div className="apply-box"><p className="muted">Checking...</p></div>;
  if (applied || done) {
    return (
      <div className="apply-box">
        <h2>Apply on Scoodle</h2>
        <p className="success">
          {done ? 'Application submitted! It is now marked as applied in your tracker.' : 'You have already applied.'}{' '}
          <Link to="/tracker"><strong>Open My Tracker</strong></Link>
        </p>
      </div>
    );
  }

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    const missing = questions.find((q) => q.required && !(answers[q.id] || '').trim());
    if (missing) return setError(`"${missing.label}" is required`);
    setBusy(true);
    try {
      await api.post('/responses', { opportunityId: o.id, answers });
      setDone(true);
    } catch (err) {
      setError(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  const set = (id) => (e) => setAnswers({ ...answers, [id]: e.target.value });

  return (
    <div className="apply-box">
      <h2>Apply on Scoodle</h2>
      <form onSubmit={submit} noValidate>
        {questions.map((q) => (
          <div key={q.id} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <label htmlFor={q.id}>{q.label}{q.required && <span className="req"> *</span>}</label>
            {q.type === 'textarea' && <textarea id={q.id} rows="4" value={answers[q.id] || ''} onChange={set(q.id)} />}
            {q.type === 'select' && (
              <select id={q.id} value={answers[q.id] || ''} onChange={set(q.id)}>
                <option value="">Choose...</option>
                {q.options.map((op) => <option key={op}>{op}</option>)}
              </select>
            )}
            {q.type === 'text' && <input id={q.id} value={answers[q.id] || ''} onChange={set(q.id)} />}
          </div>
        ))}
        <button className="btn" disabled={busy}>{busy ? 'Submitting...' : 'Submit application'}</button>
      </form>
      <div className="auth-error">{error}</div>
    </div>
  );
}

function Related({ type, exceptId }) {
  const { data } = useFetch(`/opportunities?type=${encodeURIComponent(type)}&limit=6`);
  const list = data ? data.results.filter((r) => r.id !== exceptId).slice(0, 3) : [];
  if (!list.length) return null;
  return (
    <>
      <h2 className="section">More {type}s</h2>
      <div className="grid">{list.map((r) => <OpportunityCard key={r.id} o={r} />)}</div>
    </>
  );
}

export default function Detail() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const { data: o, loading, error } = useFetch(`/opportunities/${id}`);
  const [saveText, setSaveText] = useState('Save');

  const save = async () => {
    if (!user) return navigate('/login');
    try {
      await api.post('/applications', { opportunityId: o.id });
      setSaveText('Saved ✓');
    } catch (e) {
      setSaveText(errMsg(e) === 'Already in your tracker' ? 'Saved ✓' : 'Error');
    }
  };

  if (loading) return <div className="msg">Loading...</div>;
  if (error) return <div className="msg">{error}</div>;

  const left = daysLeft(o.deadline);
  const hasForm = !!(o.form && o.form.questions && o.form.questions.length);
  const age = o.ageMin || o.ageMax ? `${o.ageMin || 'Any'} to ${o.ageMax || 'Any'} years` : 'No age limit stated';
  const when = o.startDate
    ? (o.endDate && o.endDate !== o.startDate ? `${o.startDate} to ${o.endDate}` : o.startDate)
    : null;

  const facts = [
    [o.startDate ? 'Event date' : 'Deadline', when || o.deadline || 'Not announced'],
    ['Location', o.location || (o.mode === 'online' ? 'Online' : '')],
    ['Format', o.mode],
    ['Cost', o.cost === 'varies' ? 'Varies. Check the official site' : o.cost],
    ['Age', age],
    ['Countries', (o.countries || []).join(', ') || 'Open internationally or not stated'],
    ['Selection', o.selection || 'open'],
    ['Listed from', SOURCE_LABELS[o.source] || o.source || 'Unknown'],
  ].filter(([, v]) => v);

  return (
    <>
      <Link className="back" to={`/browse/${o.type}`}>← Back to {o.type}s</Link>
      <div className="detail-box">
        <div className={`detail-img t-${o.type}`}><Cover o={o} /></div>
        <div className="detail-main">
          <div className="badges">
            <span className="badge">{o.type}</span>
            <span className={`badge ${o.cost === 'free' ? 'free' : ''}`}>{o.cost}</span>
            <span className="badge">{o.mode}</span>
            {left !== null && <span className={`badge ${left <= 7 ? 'urgent' : ''}`}>{left < 0 ? 'Closed' : `${left} days left`}</span>}
          </div>
          <h1>{o.title}</h1>
          <p className="muted">by {o.organizer}</p>

          <div className="facts">
            {facts.map(([label, value]) => (
              <div className="fact" key={label}><div className="lbl">{label}</div><div>{value}</div></div>
            ))}
          </div>

          <h2>About</h2>
          <p>{o.description || 'Details are on the official website.'}</p>
          {o.eligibility && <><h2>Eligibility</h2><p>{o.eligibility}</p></>}
          {o.benefits && <><h2>What you get</h2><p>{o.benefits}</p></>}
          {o.howToApply && <><h2>How to apply</h2><p>{o.howToApply}</p></>}
          {o.tags && o.tags.length > 0 && (
            <div className="badges" style={{ marginTop: 14 }}>{o.tags.map((t) => <span className="badge" key={t}>{t}</span>)}</div>
          )}

          {/* key resets the form when you move to another opportunity */}
          <ApplyBox key={o.id} o={o} />

          <div className="note">Details can change. Always confirm dates, prices and eligibility on the official website before you register.</div>

          <div className="actions" style={{ marginTop: 20 }}>
            {o.link && (
              <a className={`btn ${hasForm ? 'ghost' : ''}`} href={o.link} target="_blank" rel="noopener noreferrer">
                {hasForm ? 'Organizer website ↗' : 'Go to official website ↗'}
              </a>
            )}
            <button className="btn ghost" onClick={save}>{saveText}</button>
          </div>
        </div>
      </div>

      <Related type={o.type} exceptId={o.id} />
      <div style={{ height: 60 }} />
    </>
  );
}