import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import useFetch from '../hooks/useFetch';
import api, { errMsg } from '../api';
import { useAuth } from '../context/AuthContext';
import OpportunityCard from '../components/OpportunityCard';

const TYPES = ['hackathon', 'competition', 'webinar', 'conference', 'government', 'funding', 'scholarship'];

// Counter strip: real numbers from /api/stats
function Stats() {
  const { data } = useFetch('/stats');
  if (!data) return null;
  const when = data.updated
    ? (new Date(data.updated).toDateString() === new Date().toDateString() ? 'today' : data.updated.slice(0, 10))
    : 'not yet';
  const tiles = [
    [data.total, 'Open opportunities'],
    [data.live, 'Fetched live'],
    [data.liveSources, 'Live sources'],
    [data.categories, 'Categories'],
    [data.closingSoon, 'Closing this week'],
    [when, 'Last updated'],
  ];
  return (
    <div className="stats-strip">
      {tiles.map(([n, l]) => (
        <div className="stat-tile" key={l}>
          <div className="stat-num">{n}</div>
          <div className="stat-label">{l}</div>
        </div>
      ))}
    </div>
  );
}

export default function Explore() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [draft, setDraft] = useState('');
  const [f, setF] = useState({ q: '', type: '', cost: '', mode: '', sort: '', page: 1, forYou: false });
  const [saved, setSaved] = useState({});

  const params = new URLSearchParams({ page: f.page, limit: 9 });
  ['q', 'type', 'cost', 'mode', 'sort'].forEach((k) => f[k] && params.set(k, f[k]));

  const closing = useFetch('/opportunities/closing-soon');
  const { data, loading, error } = useFetch(f.forYou ? '/feed' : `/opportunities?${params}`);
  const items = data ? data.results : [];

  const set = (patch) => setF((p) => ({ ...p, page: 1, forYou: false, ...patch }));

  const onSave = async (id) => {
    if (!user) return navigate('/login');
    try {
      await api.post('/applications', { opportunityId: id });
      setSaved((s) => ({ ...s, [id]: true }));
    } catch (e) {
      if (errMsg(e) === 'Already in your tracker') setSaved((s) => ({ ...s, [id]: true }));
      else alert(errMsg(e));
    }
  };

  const listTitle = f.forYou
    ? (data && data.personalised ? 'For You' : 'Trending (log in and pick interests for a personalised feed)')
    : 'All opportunities';

  return (
    <>
      <section className="hero">
        <img className="rs rs-a" src="/stickers/sticker1.png" alt="" onError={(e) => { e.currentTarget.style.display = 'none'; }} />
        <img className="rs rs-b" src="/stickers/sticker2.png" alt="" onError={(e) => { e.currentTarget.style.display = 'none'; }} />
        <img className="rs rs-c" src="/stickers/sticker3.png" alt="" onError={(e) => { e.currentTarget.style.display = 'none'; }} />
        <img className="rs rs-d" src="/stickers/sticker4.png" alt="" onError={(e) => { e.currentTarget.style.display = 'none'; }} />
        <h1>Every opportunity.<br /><span>One place.</span></h1>
        <p>Hackathons, free webinars, conferences, government schemes, funding and more.</p>
        <form className="search" onSubmit={(e) => { e.preventDefault(); set({ q: draft.trim() }); }}>
          <input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Search e.g. Deloitte, AI, scholarship..." />
          <button className="btn" type="submit">Search</button>
        </form>
      </section>

      <Stats />

      <div className="chips">
        {['', ...TYPES].map((t) => (
          <span key={t || 'all'} className={`chip ${f.type === t && !f.forYou ? 'active' : ''}`} onClick={() => set({ type: t })}>
            {t || 'All'}
          </span>
        ))}
      </div>

      <div className="filters">
        <select value={f.cost} onChange={(e) => set({ cost: e.target.value })}>
          <option value="">Any cost</option><option value="free">Free only</option><option value="paid">Paid</option>
        </select>
        <select value={f.mode} onChange={(e) => set({ mode: e.target.value })}>
          <option value="">Any mode</option><option value="online">Online</option><option value="offline">Offline</option><option value="hybrid">Hybrid</option>
        </select>
        <select value={f.sort} onChange={(e) => set({ sort: e.target.value })}>
          <option value="">Nearest deadline</option><option value="latest">Latest added</option>
        </select>
        <button className="btn ghost" onClick={() => setF((p) => ({ ...p, forYou: !p.forYou }))}>
          {f.forYou ? 'Show all' : 'For You'}
        </button>
      </div>

      <h2 className="section">Closing this week</h2>
      <div className="grid">
        {closing.loading && <div className="msg">Loading...</div>}
        {closing.data && closing.data.length === 0 && <div className="msg">Nothing closing this week.</div>}
        {closing.data && closing.data.map((o) => <OpportunityCard key={o.id} o={o} saved={saved[o.id]} onSave={onSave} />)}
      </div>

      <h2 className="section">{listTitle}</h2>
      {loading && <div className="msg">Loading...</div>}
      {error && <div className="msg">{error}</div>}
      {data && (
        <>
          <div className="grid">
            {items.length === 0 && <div className="msg">Nothing matches your filters.</div>}
            {items.map((o) => <OpportunityCard key={o.id} o={o} saved={saved[o.id]} onSave={onSave} />)}
          </div>
          {!f.forYou && data.pages > 1 && (
            <div className="pager">
              <button className="btn ghost" disabled={data.page <= 1} onClick={() => setF((p) => ({ ...p, page: p.page - 1 }))}>Prev</button>
              <span>Page {data.page} of {data.pages}</span>
              <button className="btn ghost" disabled={data.page >= data.pages} onClick={() => setF((p) => ({ ...p, page: p.page + 1 }))}>Next</button>
            </div>
          )}
        </>
      )}
      <div style={{ height: 60 }} />
    </>
  );
}