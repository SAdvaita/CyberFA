import { HiOutlineBell } from 'react-icons/hi';

const AlertsFeed = ({ alerts = [], maxItems = 10 }) => {
  const displayed = alerts.slice(0, maxItems);
  const typeStyles = {
    ip_blocked: { color: 'text-red-400', bg: 'bg-red-500/10', border: 'border-red-500/20', icon: '🚫' },
    suspicious_activity: { color: 'text-amber-400', bg: 'bg-amber-500/10', border: 'border-amber-500/20', icon: '⚠️' },
    default: { color: 'text-cyan-400', bg: 'bg-cyan-500/10', border: 'border-cyan-500/20', icon: '📡' }
  };

  if (displayed.length === 0) {
    return (
      <div className="text-center py-10 text-gray-500">
        <HiOutlineBell className="w-10 h-10 mx-auto mb-3 opacity-30" />
        <p className="text-sm">No alerts yet</p>
      </div>
    );
  }

  return (
    <div className="space-y-2 max-h-[400px] overflow-y-auto pr-1">
      {displayed.map((alert, idx) => {
        const style = typeStyles[alert.type] || typeStyles.default;
        return (
          <div key={alert.id || idx} className={`p-3 rounded-lg border ${style.bg} ${style.border} animate-slide-up`}>
            <div className="flex items-start gap-2">
              <span className="text-lg">{style.icon}</span>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between mb-1">
                  <span className={`text-xs font-semibold uppercase ${style.color}`}>{alert.type?.replace(/_/g, ' ')}</span>
                  <span className="text-[10px] text-gray-500">{alert.timestamp ? new Date(alert.timestamp).toLocaleTimeString() : 'now'}</span>
                </div>
                <p className="text-sm text-gray-300">
                  <span className="font-mono text-cyan-400">{alert.ip}</span>
                  {alert.riskScore && <span className="ml-2 text-xs text-amber-400">Risk: {(alert.riskScore * 100).toFixed(0)}%</span>}
                </p>
                {alert.reason && <p className="text-xs text-gray-500 mt-1 truncate">{alert.reason}</p>}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default AlertsFeed;
