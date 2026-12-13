import PageHead from '../components/PageHead';
import { useState } from 'react';
import useFetch from '../hooks/useFetch';
import api, { errMsg } from '../api';

export default function Admin() {
  const [tick, setTick] = useState(0);
  // Changing the "r" query value makes useFetch load fresh data
  const stats = useFetch(`/admin/stats?r=${tick}`);
  const pending = useFetch(`/opportunities/pending?r=${tick}`);
  const [ingest, setIngest] = useState({ busy: false, msg: '' });
  const refresh = () => setTick((t) => t + 1);

  const approve = async (id) => {
    try { await api.patch(`/opportunities/${id}/approve`); refresh(); } catch (e) { alert(errMsg(e)); }
  };

  const reject = async (id) => {
    if (!window.confirm('Reject and delete this submission?')) return;
    try { await api.delete(`/opportunities/${id}`); refresh(); } catch (e) { alert(errMsg(e)); }
  };

  const runIngest = async () => {
    setIngest({ busy: true, msg: 'Running...' });
    try {
      const { data } = await api.post('/admin/ingest');
      const s = data.summary;
      setIngest({ busy: false, msg: `Done: ${s.added} added, ${s.duplicates} duplicates skipped, ${s.invalid} invalid.` });
      refresh();
    } catch (e) {
      setIngest({ busy: false, msg: errMsg(e) });
    }
  };

  const s = stats.data;
  const types = s ? Object.entries(s.opportunities.byType).map(([k, v]) => `${k}: ${v}`).join(' · ') : '';
  const tiles = s ? [
    [s.users, 'Users'],
    [s.opportunities.approved, 'Approved'],
    [s.opportunities.pending, 'Pending'],
    [s.opportunities.closingSoon, 'Closing this week'],
    [s.applications.total, 'Tracker records'],
  ] : [];

  return (
    <>
      <PageHead title="Admin dashboard" sub="Review submissions, run aggregation and watch the numbers." left="sticker3" right="sticker1" />

      {stats.loading && <div className="msg">Loading...</div>}
      {stats.error && <div className="msg">{stats.error}</div>}
      {s && (
        <div className="stats">
          {tiles.map(([n, l]) => (
            <div className="stat" key={l}><div className="num">{n}</div><div className="lbl">{l}</div></div>
          ))}
          <div className="stat wide"><div className="lbl">By type</div><div>{types || 'No data'}</div></div>
        </div>
      )}

      <h2 className="section">Aggregation</h2>
      <div className="panel">
        <p className="muted">Pulls listings from the local sources, normalizes them and skips duplicates.</p>
        <button className="btn" onClick={runIngest} disabled={ingest.busy}>Run aggregation</button>
        <div className="success">{ingest.msg}</div>
      </div>

      <h2 className="section">Pending approvals</h2>
      <div className="panel" style={{ alignItems: 'stretch' }}>
        {pending.loading && <div className="muted">Loading...</div>}
        {pending.error && <div className="muted">{pending.error}</div>}
        {pending.data && pending.data.length === 0 && <div className="msg">No pending submissions.</div>}
        {pending.data && pending.data.map((o) => (
          <div className="row" key={o.id}>
            <div>
              <strong>{o.title}</strong>
              <div className="org">{o.type} · {o.organizer} · {o.cost} · {o.mode}{o.deadline ? ` · ${o.deadline}` : ''}</div>
              {o.link && <a className="org" href={o.link} target="_blank" rel="noopener noreferrer">{o.link}</a>}
            </div>
            <div className="row-actions">
              <button className="btn" onClick={() => approve(o.id)}>Approve</button>
              <button className="btn ghost" onClick={() => reject(o.id)}>Reject</button>
            </div>
          </div>
        ))}
      </div>
      <div style={{ height: 60 }} />
    </>
  );
}