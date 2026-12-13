import PageHead from '../components/PageHead';
import { useState } from 'react';
import api, { errMsg } from '../api';
import useFetch from '../hooks/useFetch';

export default function Interests() {
  const tags = useFetch('/feed/tags');
  const me = useFetch('/auth/me');
  const [selected, setSelected] = useState(null); // null means "use what the server has"
  const [query, setQuery] = useState('');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  // Current selection: the user's edits, or the saved interests from the server
  const current = selected ?? new Set((me.data && me.data.interests) || []);

  const toggle = (t) => {
    const next = new Set(current);
    next.has(t) ? next.delete(t) : next.add(t);
    setSelected(next);
    setMsg('');
  };

  const save = async () => {
    setBusy(true);
    try {
      await api.put('/feed/interests', { interests: [...current] });
      setMsg('Saved! Check the For You button on Explore.');
    } catch (e) {
      setMsg(errMsg(e));
    } finally {
      setBusy(false);
    }
  };

  const all = (tags.data || []).filter((t) => t.includes(query.trim().toLowerCase()));
  // Selected tags first, then the rest (limited so the page stays light)
  const shown = [...all.filter((t) => current.has(t)), ...all.filter((t) => !current.has(t))].slice(0, 80);

  return (
    <>
      <PageHead title="Pick your interests" sub="We use these to rank your For You feed. Click to select, then save." left="sticker2" right="sticker3" />

      <div className="panel interest-panel">
        <input
          style={{ width: '100%', maxWidth: 360 }}
          placeholder="Search tags, e.g. ai, finance..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        {(tags.loading || me.loading) && <div className="msg">Loading...</div>}
        {(tags.error || me.error) && <div className="msg">{tags.error || me.error}</div>}
        <div className="chips">
          {shown.map((t) => (
            <span key={t} className={`chip ${current.has(t) ? 'active' : ''}`} onClick={() => toggle(t)}>{t}</span>
          ))}
          {!tags.loading && shown.length === 0 && <div className="msg">No tags match.</div>}
        </div>
        <p className="muted">{current.size} selected{all.length > 80 ? ' · type to find more tags' : ''}</p>
        <button className="btn" onClick={save} disabled={busy}>{busy ? 'Saving...' : 'Save interests'}</button>
        <div className="success">{msg}</div>
      </div>
    </>
  );
}