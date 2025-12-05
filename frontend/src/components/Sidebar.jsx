import { NavLink, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { 
  FiGrid, FiFolder, FiCheckSquare, FiCalendar, 
  FiUsers, FiFileText, FiUser, FiAlertCircle, 
  FiStar, FiVideo, FiLogOut
} from 'react-icons/fi';
import './Sidebar.css';

const LOGO_URL = 'https://www.brihaspathi.com/highbtlogo%20white-%20tm.png';

const Sidebar = ({ isOpen, onClose }) => {
  const { user, logout, isEmployee } = useAuth();
  const location = useLocation();

  const menuItems = [
    { path: '/dashboard', icon: FiGrid, label: 'Dashboard', roles: ['Admin', 'Manager', 'Employee'] },
    { path: '/projects', icon: FiFolder, label: 'Projects', roles: ['Admin', 'Manager'] },
    { path: '/tasks', icon: FiCheckSquare, label: 'Tasks', roles: ['Admin', 'Manager', 'Employee'] },
    { path: '/meetings', icon: FiVideo, label: 'Meetings', roles: ['Admin', 'Manager', 'Employee'] },
    { path: '/calendar', icon: FiCalendar, label: 'Calendar', roles: ['Admin', 'Manager', 'Employee'] },
    { path: '/reports', icon: FiFileText, label: 'Reports', roles: ['Admin', 'Manager'] },
    { path: '/users', icon: FiUsers, label: 'Users', roles: ['Admin', 'Manager'] },
    { path: '/issues', icon: FiAlertCircle, label: 'Issues', roles: ['Admin', 'Manager', 'Employee'] },
    { path: '/ratings', icon: FiStar, label: 'Ratings', roles: ['Admin', 'Manager', 'Employee'] },
    { path: '/profile', icon: FiUser, label: 'Profile', roles: ['Admin', 'Manager', 'Employee'] },
  ];

  const filteredItems = menuItems.filter(item => item.roles.includes(user?.role));

  return (
    <aside className={`sidebar ${isOpen ? 'open' : ''}`}>
      <div className="sidebar-header">
        <div className="logo">
          <div className="logo-icon">
            <img src={LOGO_URL} alt="TMS Logo" className="sidebar-logo-image" />
          </div>
          <span className="logo-text">TMS</span>
        </div>
      </div>

      <nav className="sidebar-nav">
        {filteredItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
          >
            <item.icon className="nav-icon" />
            <span className="nav-label">{item.label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="sidebar-footer">
        <div className="user-info">
          <div className="avatar">
            {user?.image_base64 ? (
              <img src={user.image_base64} alt={user.name} />
            ) : (
              user?.name?.charAt(0).toUpperCase()
            )}
          </div>
          <div className="user-details">
            <p className="user-name">{user?.name}</p>
            <p className="user-role">{user?.role}</p>
          </div>
        </div>
        <button className="logout-btn" onClick={logout}>
          <FiLogOut />
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
