import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Layout() {
  const { user, logout } = useAuth();
  const { pathname } = useLocation();
  return (
    <>
      <header>
        <div className="container">
          <nav>
            <Link className="logo" to="/">
              <span className="sticker">
                <img src="/stickers/logo.png" width="38" height="38" alt=""
                  onError={(e) => { e.currentTarget.style.display = 'none'; }} />
              </span>
              <span>scoodle</span>
            </Link>
            <div className="links">
              <NavLink to="/" end>Explore</NavLink>
              {/* Browse stays highlighted on every /browse/... page */}
              <NavLink to="/browse/conference" className={() => (pathname.startsWith('/browse') ? 'active' : '')}>Browse</NavLink>
              {user && <NavLink to="/interests">Interests</NavLink>}
              {user && <NavLink to="/submit">Submit</NavLink>}
              {user && user.role === 'admin' && <NavLink to="/admin">Admin</NavLink>}
              {user && <NavLink to="/tracker">My Tracker</NavLink>}
              {user ? (
                <>
                  <span>Hi, {user.name}</span>
                  <button className="btn ghost" onClick={logout}>Logout</button>
                </>
              ) : (
                <Link className="btn" to="/login">Login</Link>
              )}
            </div>
          </nav>
        </div>
      </header>
      <main className="container"><Outlet /></main>
    </>
  );
}