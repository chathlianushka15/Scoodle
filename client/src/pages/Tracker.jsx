import PageHead from '../components/PageHead';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import useFetch from '../hooks/useFetch';
import api, { errMsg } from '../api';
import { Cover } from '../components/OpportunityCard';

const STATUSES = ['saved', 'applied', 'shortlisted', 'rejected'];

export default function Tracker() {
  const { data, loading, error } = useFetch('/applications/me');
  const [records, setRecords] = useState([]);
  const [tab, setTab] = useState('');

  useEffect(() => {
    if (data) setRecords([...data].sort((a, b) => (a.daysLeft ?? 9999) - (b.daysLeft ?? 9999)));
  }, [data]);

  const change = async (r, status) => {
    try {
      await api.patch(`/applications/${r.id}`, { status });
      setRecords((rs) => rs.map((x) => (x.id === r.id ? { ...x, status } : x)));
    } catch (e) { alert(errMsg(e)); }
  };

  const remove = async (r) => {
    try {
      await api.delete(`/applications/${r.id}`);
      setRecords((rs) => rs.filter((x) => x.id !== r.id));
    } catch (e) { alert(errMsg(e)); }
  };

  const shown = records.filter((r) => r.opportunity && (!tab || r.status === tab));

  return (
    <>
      <PageHead title="My Tracker" sub="Everything you saved or applied to, with deadlines in one place." left="sticker3" right="sticker4" />
      <div className="chips">
        {['', ...STATUSES].map((s) => (
          <span key={s || 'all'} className={`chip ${tab === s ? 'active' : ''}`} onClick={() => setTab(s)}>
            {s || 'All'} ({s ? records.filter((r) => r.status === s).length : records.length})
          </span>
        ))}
      </div>
      {loading && <div className="msg">Loading...</div>}
      {error && <div className="msg">{error}</div>}
      <div className="grid">
        {!loading && shown.length === 0 && <div className="msg">Nothing here yet. Save something from Explore.</div>}
        {shown.map((r) => (
          <div className="card" key={r.id}>
            <Link to={`/opportunity/${r.opportunity.id}`} className={`thumb t-${r.opportunity.type}`}><Cover o={r.opportunity} /></Link>
            <div className="card-body">
              <div className="badges">
                <span className="badge">{r.opportunity.type}</span>
                {r.daysLeft !== null && <span className={`badge ${r.daysLeft <= 7 ? 'urgent' : ''}`}>{r.daysLeft < 0 ? 'Closed' : `${r.daysLeft} days left`}</span>}
              </div>
              <h3>{r.opportunity.title}</h3>
              <select className="status-select" value={r.status} onChange={(e) => change(r, e.target.value)}>
                {STATUSES.map((s) => <option key={s}>{s}</option>)}
              </select>
              <div className="actions">
                <Link className="btn" to={`/opportunity/${r.opportunity.id}`}>Details</Link>
                <button className="btn ghost" onClick={() => remove(r)}>Remove</button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}