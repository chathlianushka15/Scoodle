import { Link, NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Layout() {
  const { user, logout } = useAuth();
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