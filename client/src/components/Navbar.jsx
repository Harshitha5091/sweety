import { Activity, BarChart3, Droplets, LogOut } from 'lucide-react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/login');
  }

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link to="/" className="brand">
          <span className="brand-mark" aria-hidden="true">
            <Droplets size={18} />
          </span>
          <span>Sweety</span>
        </Link>

        <nav className="nav-links" aria-label="Main navigation">
          <NavLink
            to="/"
            end
            className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
          >
            <Activity size={16} />
            Readings
          </NavLink>
          <NavLink
            to="/reports"
            className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
          >
            <BarChart3 size={16} />
            Reports
          </NavLink>
        </nav>

        <div className="nav-user">
          {user && <span className="user-pill">{user.name}</span>}
          <button type="button" className="btn btn-secondary btn-sm" onClick={handleLogout}>
            <LogOut size={15} />
            Log out
          </button>
        </div>
      </div>
    </header>
  );
}
