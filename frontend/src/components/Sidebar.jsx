import { NavLink } from 'react-router-dom';
import { useSocket } from '../context/SocketContext';
import { 
  HiOutlineShieldCheck, 
  HiOutlineChartBar, 
  HiOutlineBan, 
  HiOutlineBell, 
  HiOutlineLogout,
  HiOutlineStatusOnline
} from 'react-icons/hi';

const Sidebar = ({ user, onLogout }) => {
  const { connected, alerts } = useSocket();
  const unreadAlerts = alerts.filter(a => a.type === 'ip_blocked').length;

  const navItems = [
    { path: '/', label: 'Dashboard', icon: HiOutlineChartBar },
    { path: '/blocked-ips', label: 'Blocked IPs', icon: HiOutlineBan },
    { path: '/alerts', label: 'Alerts', icon: HiOutlineBell, badge: unreadAlerts },
    { path: '/analytics', label: 'Analytics', icon: HiOutlineStatusOnline },
  ];

  return (
    <aside className="fixed left-0 top-0 h-full w-64 bg-cyber-dark border-r border-cyber-border/50 flex flex-col z-50">
      {/* Logo */}
      <div className="p-6 border-b border-cyber-border/50">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center shadow-lg shadow-cyan-500/20">
            <HiOutlineShieldCheck className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-lg font-bold gradient-text">CyberFA</h1>
            <p className="text-[10px] text-gray-500 uppercase tracking-widest">API Gateway</p>
          </div>
        </div>
      </div>

      {/* Connection Status */}
      <div className="px-6 py-3 border-b border-cyber-border/30">
        <div className="flex items-center gap-2">
          <span className={connected ? 'status-online' : 'status-offline'} />
          <span className="text-xs text-gray-400">
            {connected ? 'Gateway Connected' : 'Disconnected'}
          </span>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 py-4 px-3">
        <ul className="space-y-1">
          {navItems.map(({ path, label, icon: Icon, badge }) => (
            <li key={path}>
              <NavLink
                to={path}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all duration-200 group
                  ${isActive 
                    ? 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 shadow-[0_0_10px_rgba(6,182,212,0.1)]' 
                    : 'text-gray-400 hover:text-gray-200 hover:bg-white/5'
                  }`
                }
                end={path === '/'}
              >
                <Icon className="w-5 h-5 transition-transform group-hover:scale-110" />
                <span>{label}</span>
                {badge > 0 && (
                  <span className="ml-auto px-2 py-0.5 text-[10px] font-bold bg-red-500/20 text-red-400 border border-red-500/30 rounded-full">
                    {badge}
                  </span>
                )}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      {/* User Section */}
      <div className="p-4 border-t border-cyber-border/50">
        <div className="flex items-center gap-3 mb-3">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center text-white text-xs font-bold">
            {user?.username?.[0]?.toUpperCase() || 'A'}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-gray-200 truncate">{user?.username || 'Admin'}</p>
            <p className="text-[10px] text-gray-500 truncate">{user?.email || 'admin@cyberfa.com'}</p>
          </div>
        </div>
        <button
          onClick={onLogout}
          className="flex items-center gap-2 w-full px-3 py-2 rounded-lg text-xs text-gray-400 hover:text-red-400 hover:bg-red-500/10 transition-all duration-200"
        >
          <HiOutlineLogout className="w-4 h-4" />
          Sign Out
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
