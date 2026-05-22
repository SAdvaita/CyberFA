import { HiOutlineBan, HiOutlineLockOpen } from 'react-icons/hi';

const BlockedIPsTable = ({ blockedIPs = [], onUnblock }) => {
  const threatColors = {
    critical: 'threat-critical',
    high: 'threat-high',
    medium: 'threat-medium',
    low: 'threat-low'
  };

  const attackIcons = {
    brute_force: '🔓',
    scraping: '🕷️',
    ddos: '💥',
    bot: '🤖',
    unknown: '❓'
  };

  if (blockedIPs.length === 0) {
    return (
      <div className="text-center py-12 text-gray-500">
        <HiOutlineBan className="w-12 h-12 mx-auto mb-3 opacity-30" />
        <p className="text-sm">No blocked IPs</p>
        <p className="text-xs mt-1">The gateway is running clean</p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-cyber-border/50">
            <th className="text-left py-3 px-4 text-gray-400 font-medium text-xs uppercase tracking-wider">IP Address</th>
            <th className="text-left py-3 px-4 text-gray-400 font-medium text-xs uppercase tracking-wider">Threat</th>
            <th className="text-left py-3 px-4 text-gray-400 font-medium text-xs uppercase tracking-wider">Type</th>
            <th className="text-left py-3 px-4 text-gray-400 font-medium text-xs uppercase tracking-wider">Risk</th>
            <th className="text-left py-3 px-4 text-gray-400 font-medium text-xs uppercase tracking-wider">Reason</th>
            <th className="text-left py-3 px-4 text-gray-400 font-medium text-xs uppercase tracking-wider">Blocked At</th>
            <th className="text-right py-3 px-4 text-gray-400 font-medium text-xs uppercase tracking-wider">Action</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-cyber-border/30">
          {blockedIPs.map((ip, idx) => (
            <tr key={ip._id || idx} className="hover:bg-white/[0.02] transition-colors">
              <td className="py-3 px-4">
                <span className="font-mono text-cyan-400 text-sm">{ip.ip}</span>
              </td>
              <td className="py-3 px-4">
                <span className={`px-2 py-1 rounded-md text-xs font-medium border ${threatColors[ip.threatLevel] || threatColors.medium}`}>
                  {ip.threatLevel?.toUpperCase()}
                </span>
              </td>
              <td className="py-3 px-4">
                <span className="text-sm">
                  {attackIcons[ip.attackType] || '❓'} {ip.attackType?.replace('_', ' ')}
                </span>
              </td>
              <td className="py-3 px-4">
                <div className="flex items-center gap-2">
                  <div className="w-16 h-1.5 bg-gray-700 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${
                        ip.riskScore >= 0.8 ? 'bg-red-500' : ip.riskScore >= 0.5 ? 'bg-amber-500' : 'bg-emerald-500'
                      }`}
                      style={{ width: `${(ip.riskScore || 0) * 100}%` }}
                    />
                  </div>
                  <span className="text-xs text-gray-400">{((ip.riskScore || 0) * 100).toFixed(0)}%</span>
                </div>
              </td>
              <td className="py-3 px-4 max-w-[200px]">
                <p className="text-xs text-gray-400 truncate">{ip.reason}</p>
              </td>
              <td className="py-3 px-4 text-xs text-gray-500">
                {ip.blockedAt ? new Date(ip.blockedAt).toLocaleString() : '—'}
              </td>
              <td className="py-3 px-4 text-right">
                {onUnblock && (
                  <button
                    onClick={() => onUnblock(ip.ip)}
                    className="px-3 py-1.5 text-xs rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 hover:bg-emerald-500/20 transition-all flex items-center gap-1 ml-auto"
                  >
                    <HiOutlineLockOpen className="w-3.5 h-3.5" />
                    Unblock
                  </button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default BlockedIPsTable;
