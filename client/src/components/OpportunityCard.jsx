import { Link } from 'react-router-dom';

export const daysLeft = (d) => (d ? Math.ceil((new Date(d) - Date.now()) / 86400000) : null);

export function Cover({ o }) {
  const initials = (o.title || '').split(/\s+/).filter((w) => /^[A-Za-z]/.test(w)).slice(0, 2)
    .map((w) => w[0].toUpperCase()).join('') || 'S';
  const img = o.poster || o.image;
  return (
    <>
      <div className="cover">
        <div className="cover-initials">{initials}</div>
        <div className="cover-type">{o.type}</div>
      </div>
      {img && <img src={img} alt="" loading="lazy" onError={(e) => { e.currentTarget.style.display = 'none'; }} />}
    </>
  );
}

export default function OpportunityCard({ o, saved, onSave }) {
  const left = daysLeft(o.deadline);
  return (
    <div className="card">
      <Link to={`/opportunity/${o.id}`} className={`thumb t-${o.type}`}><Cover o={o} /></Link>
      <div className="card-body">
        <div className="badges">
          <span className="badge">{o.type}</span>
          <span className={`badge ${o.cost === 'free' ? 'free' : ''}`}>{o.cost}</span>
          <span className="badge">{o.mode}</span>
          {left !== null && (
            <span className={`badge ${left <= 7 ? 'urgent' : ''}`}>{left < 0 ? 'Closed' : `${left} days left`}</span>
          )}
        </div>
        <h3><Link to={`/opportunity/${o.id}`}>{o.title}</Link></h3>
        <div className="org">{o.organizer}{o.deadline ? ` · ${o.deadline}` : ''}</div>
        <div className="actions">
          <Link className="btn" to={`/opportunity/${o.id}`}>Details</Link>
          {onSave && <button className="btn ghost" onClick={() => onSave(o.id)}>{saved ? 'Saved ✓' : 'Save'}</button>}
        </div>
      </div>
    </div>
  );
}