import PageHead from '../components/PageHead';
import { useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import useFetch from '../hooks/useFetch';
import api, { errMsg } from '../api';
import { useAuth } from '../context/AuthContext';
import OpportunityCard from '../components/OpportunityCard';

const TYPES = ['conference', 'hackathon', 'competition', 'webinar', 'government', 'funding', 'scholarship'];
const SUBS = {
  conference: 'Free, paid and merit-based conferences.',
  hackathon: 'Build something in a weekend.',
  competition: 'Case studies, coding contests and design challenges.',
  webinar: 'Free sessions you can join from home.',
  government: 'Schemes and challenges from MyGov, MY Bharat and more.',
  funding: 'Grants and seed funding.',
  scholarship: 'Money for your studies.',
};

// The outer component reads the route param. The "key" makes React reset the filters
// automatically whenever the category changes.
export default function Category() {
  const { type } = useParams();
  if (!TYPES.includes(type)) return <Navigate to="/browse/conference" replace />;
  return <CategoryView key={type} type={type} />;
}

function CategoryView({ type }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [f, setF] = useState({ cost: '', selection: '', mode: '', page: 1 });
  const [saved, setSaved] = useState({});

  const params = new URLSearchParams({ type, page: f.page, limit: 9 });
  ['cost', 'selection', 'mode'].forEach((k) => f[k] && params.set(k, f[k]));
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
      <PageHead title={type[0].toUpperCase() + type.slice(1) + 's'} sub={SUBS[type]} left="sticker4" right="sticker1" />

      <div className="chips">
        {TYPES.map((t) => (
          <Link key={t} to={`/browse/${t}`} className={`chip ${t === type ? 'active' : ''}`}>{t}</Link>
        ))}
      </div>

      <div className="filters">
        <select value={f.cost} onChange={(e) => set({ cost: e.target.value })}>
          <option value="">Free or paid</option><option value="free">Free</option><option value="paid">Paid</option>
        </select>
        <select value={f.selection} onChange={(e) => set({ selection: e.target.value })}>
          <option value="">Any selection</option>
          <option value="open">Open to all</option>
          <option value="merit-based">Merit-based</option>
          <option value="application-based">Application-based</option>
        </select>
        <select value={f.mode} onChange={(e) => set({ mode: e.target.value })}>
          <option value="">Any mode</option><option value="online">Online</option><option value="offline">Offline</option><option value="hybrid">Hybrid</option>
        </select>
      </div>

      {loading && <div className="msg">Loading...</div>}
      {error && <div className="msg">{error}</div>}
      {data && (
        <>
          <div className="grid">
            {data.results.length === 0 && <div className="msg">Nothing here yet. Try changing the filters.</div>}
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
      <div style={{ height: 60 }} />
    </>
  );
}