import { Link, useNavigate, useParams } from 'react-router-dom';
import useFetch from '../hooks/useFetch';
import api, { errMsg } from '../api';
import { useAuth } from '../context/AuthContext';
import { Cover, daysLeft } from '../components/OpportunityCard';

export default function Detail() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const { data: o, loading, error } = useFetch(`/opportunities/${id}`);

  const save = async () => {
    if (!user) return navigate('/login');
    try {
      await api.post('/applications', { opportunityId: o.id });
      alert('Saved to your tracker');
    } catch (e) { alert(errMsg(e)); }
  };

  if (loading) return <div className="msg">Loading...</div>;
  if (error) return <div className="msg">{error}</div>;

  const left = daysLeft(o.deadline);
  const facts = [
    ['Deadline', o.deadline || 'Not announced'],
    ['Location', o.location || o.mode],
    ['Cost', o.cost],
    ['Selection', o.selection],
    ['Listed from', o.source],
  ];

  return (
    <>
      <Link className="back" to="/">← Back to explore</Link>
      <div className="detail-box">
        <div className={`detail-img t-${o.type}`}><Cover o={o} /></div>
        <div className="detail-main">
          <div className="badges">
            <span className="badge">{o.type}</span>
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
          <div className="actions" style={{ marginTop: 20 }}>
            {o.link && <a className="btn" href={o.link} target="_blank" rel="noopener noreferrer">Official website ↗</a>}
            <button className="btn ghost" onClick={save}>Save</button>
          </div>
        </div>
      </div>
    </>
  );
}