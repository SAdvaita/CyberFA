import { useState, useEffect } from 'react';
import { HiOutlineBell } from 'react-icons/hi';
import { useSocket } from '../context/SocketContext';
import { getAnomalies } from '../services/api';

const Alerts = () => {
  const { alerts: liveAlerts, clearAlerts } = useSocket();
  const [anomalies, setAnomalies] = useState([]);
  const [page, setPage] = useState(1);

  useEffect(() => {
    const fetch = async () => {
      try { const res = await getAnomalies(page, 30); setAnomalies(res.data.anomalies || []); } catch (err) { console.error(err); }
    };
    fetch();
  }, [page]);

  const severityStyles = {
    critical: 'bg-red-500/10 text-red-400 border-red-500/20',
    high: 'bg-orange-500/10 text-orange-400 border-orange-500/20',
    medium: 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20',
    low: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2"><HiOutlineBell className="text-amber-400" /> Alerts & Anomalies</h1>
          <p className="text-sm text-gray-400 mt-1">{liveAlerts.length} live alerts, {anomalies.length} recorded anomalies</p>
        </div>
        <button onClick={clearAlerts} className="px-4 py-2 text-xs rounded-lg border border-gray-600 text-gray-400 hover:bg-gray-700/50 transition-all">Clear Live Alerts</button>
      </div>

      {/* Live Alerts */}
      {liveAlerts.length > 0 && (
        <div className="glass-card p-5">
          <h2 className="text-sm font-semibold text-cyan-400 mb-4">🔴 Live Alerts ({liveAlerts.length})</h2>
          <div className="space-y-2 max-h-[300px] overflow-y-auto">
            {liveAlerts.map((alert, i) => (
              <div key={alert.id || i} className={`p-3 rounded-lg border ${alert.type === 'ip_blocked' ? 'bg-red-500/5 border-red-500/20' : 'bg-amber-500/5 border-amber-500/20'} animate-slide-up`}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span>{alert.type === 'ip_blocked' ? '🚫' : '⚠️'}</span>
                    <span className="font-mono text-cyan-400 text-sm">{alert.ip}</span>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${alert.riskScore >= 0.8 ? 'bg-red-500/20 text-red-400' : 'bg-amber-500/20 text-amber-400'}`}>{(alert.riskScore * 100).toFixed(0)}%</span>
                  </div>
                  <span className="text-[10px] text-gray-500">{new Date(alert.timestamp).toLocaleTimeString()}</span>
                </div>
                {alert.reason && <p className="text-xs text-gray-400 mt-1 ml-7">{alert.reason}</p>}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Recorded Anomalies */}
      <div className="glass-card p-5">
        <h2 className="text-sm font-semibold text-gray-200 mb-4">Recorded Anomalies</h2>
        {anomalies.length === 0 ? (
          <p className="text-gray-500 text-sm text-center py-8">No anomalies detected yet</p>
        ) : (
          <div className="space-y-3">
            {anomalies.map((a, i) => (
              <div key={a._id || i} className="p-4 rounded-lg border border-cyber-border/30 hover:border-cyber-border/60 transition-all bg-cyber-darker/50">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-cyan-400 text-sm">{a.ip}</span>
                    <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold border ${severityStyles[a.severity]}`}>{a.severity?.toUpperCase()}</span>
                    <span className="text-xs text-gray-500">{a.anomalyType?.replace(/_/g, ' ')}</span>
                  </div>
                  <span className="text-xs text-gray-500">{new Date(a.detectedAt).toLocaleString()}</span>
                </div>
                <p className="text-sm text-gray-400">{a.description}</p>
                <div className="flex items-center gap-4 mt-2">
                  <span className="text-xs text-gray-500">Risk: <span className="text-amber-400">{(a.riskScore * 100).toFixed(0)}%</span></span>
                  <span className="text-xs text-gray-500">Action: <span className="text-cyan-400">{a.actionTaken}</span></span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Alerts;
