import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import useFetch from '../hooks/useFetch';
import api, { errMsg } from '../api';
import { useAuth } from '../context/AuthContext';
import OpportunityCard from '../components/OpportunityCard';

const TYPES = ['hackathon', 'competition', 'webinar', 'conference', 'government', 'funding', 'scholarship'];

export default function Explore() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [draft, setDraft] = useState('');
  const [f, setF] = useState({ q: '', type: '', cost: '', page: 1 });
  const [saved, setSaved] = useState({});

  const params = new URLSearchParams({ page: f.page, limit: 9 });
  ['q', 'type', 'cost'].forEach((k) => f[k] && params.set(k, f[k]));
  const { data, loading, error } = useFetch(`/opportunities?${params}`);

  const set = (patch) => setF((p) => ({ ...p, page: 1, ...patch }));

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

  return (
    <>
      <section className="hero">
        <h1>Every opportunity.<br /><span>One place.</span></h1>
        <p>Hackathons, scholarships, conferences, competitions and more.</p>
        <form className="search" onSubmit={(e) => { e.preventDefault(); set({ q: draft.trim() }); }}>
          <input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Search e.g. AI, scholarship..." />
          <button className="btn" type="submit">Search</button>
        </form>
      </section>

      <div className="chips">
        {['', ...TYPES].map((t) => (
          <span key={t || 'all'} className={`chip ${f.type === t ? 'active' : ''}`} onClick={() => set({ type: t })}>
            {t || 'All'}
          </span>
        ))}
      </div>

      <div className="filters">
        <select value={f.cost} onChange={(e) => set({ cost: e.target.value })}>
          <option value="">Any cost</option>
          <option value="free">Free only</option>
          <option value="paid">Paid</option>
        </select>
      </div>

      {loading && <div className="msg">Loading...</div>}
      {error && <div className="msg">{error}</div>}
      {data && (
        <>
          <div className="grid">
            {data.results.length === 0 && <div className="msg">Nothing matches your filters.</div>}
            {data.results.map((o) => <OpportunityCard key={o.id} o={o} saved={saved[o.id]} onSave={onSave} />)}
          </div>
          {data.pages > 1 && (
            <div className="pager">
              <button className="btn ghost" disabled={data.page <= 1} onClick={() => setF((p) => ({ ...p, page: p.page - 1 }))}>Prev</button>
              <span>Page {data.page} of {data.pages}</span>
              <button className="btn ghost" disabled={data.page >= data.pages} onClick={() => setF((p) => ({ ...p, page: p.page + 1 }))}>Next</button>
            </div>
          )}
        </>
      )}
    </>
  );
}