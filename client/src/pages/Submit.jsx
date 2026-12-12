import PageHead from '../components/PageHead';
import { useState } from 'react';
import api, { errMsg } from '../api';

const TYPES = ['hackathon', 'competition', 'webinar', 'conference', 'government', 'funding', 'scholarship'];
const EMPTY = { title: '', organizer: '', type: '', cost: 'free', mode: 'online', deadline: '', link: '', tags: '', description: '' };

export default function Submit() {
  const [f, setF] = useState(EMPTY);
  const [error, setError] = useState('');
  const [ok, setOk] = useState('');
  const [busy, setBusy] = useState(false);

  const on = (key) => (e) => setF({ ...f, [key]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setOk('');
    if (!f.title.trim() || !f.organizer.trim() || !f.type) return setError('Title, organizer and type are required');
    setBusy(true);
    try {
      const body = {
        title: f.title.trim(),
        organizer: f.organizer.trim(),
        type: f.type,
        cost: f.cost,
        mode: f.mode,
        link: f.link.trim(),
        description: f.description.trim(),
        // "ai, business" becomes ["ai", "business"]
        tags: f.tags.split(',').map((t) => t.trim()).filter(Boolean),
      };
      if (f.deadline) body.deadline = f.deadline; // an empty date is not sent
      const { data } = await api.post('/opportunities', body);
      setOk(data.status === 'pending'
        ? 'Thanks! Your submission is waiting for admin approval.'
        : 'Published! (Admin submissions go live immediately.)');
      setF(EMPTY);
    } catch (err) {
      setError(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHead title="Submit an opportunity" sub="Found something we are missing? Add it. An admin reviews it before it goes live." left="sticker1" right="sticker2" />

      <div className="auth-box form-box">
        <div className="auth-bar">● ● ●&nbsp;&nbsp; scoodle.com/submit</div>
        <div className="auth-body">
          <form onSubmit={submit} noValidate>
            <input placeholder="Title *" value={f.title} onChange={on('title')} />
            <input placeholder="Organizer * (e.g. Deloitte)" value={f.organizer} onChange={on('organizer')} />
            <div className="form-row">
              <select value={f.type} onChange={on('type')}>
                <option value="">Type *</option>
                {TYPES.map((t) => <option key={t}>{t}</option>)}
              </select>
              <select value={f.cost} onChange={on('cost')}>
                <option value="free">Free</option><option value="paid">Paid</option>
              </select>
            </div>
            <div className="form-row">
              <select value={f.mode} onChange={on('mode')}>
                <option value="online">Online</option><option value="offline">Offline</option><option value="hybrid">Hybrid</option>
              </select>
              <input type="date" value={f.deadline} onChange={on('deadline')} />
            </div>
            <input type="url" placeholder="Official link (https://...)" value={f.link} onChange={on('link')} />
            <input placeholder="Tags, separated by commas (e.g. ai, business)" value={f.tags} onChange={on('tags')} />
            <textarea rows="4" placeholder="Short description (optional)" value={f.description} onChange={on('description')} />
            <button className="btn" disabled={busy}>{busy ? 'Submitting...' : 'Submit for review'}</button>
          </form>
          <div className="auth-error">{error}</div>
          <div className="success">{ok}</div>
        </div>
      </div>
      <div style={{ height: 60 }} />
    </>
  );
}