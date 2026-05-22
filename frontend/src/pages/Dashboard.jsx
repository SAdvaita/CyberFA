import { useState, useEffect } from 'react';
import { HiOutlineShieldCheck, HiOutlineBan, HiOutlineExclamation, HiOutlineLightningBolt, HiOutlineClock, HiOutlineStatusOnline } from 'react-icons/hi';
import StatsCard from '../components/StatsCard';
import TrafficChart from '../components/TrafficChart';
import BlockedIPsTable from '../components/BlockedIPsTable';
import AlertsFeed from '../components/AlertsFeed';
import HeatMap from '../components/HeatMap';
import { useSocket } from '../context/SocketContext';
import { getStats, getTrafficChart, getBlockedIPs, getHeatmap, unblockIP, simulateNormal, simulateBruteForce, simulateScraping, simulateDDoS, resetSimulation } from '../services/api';

const Dashboard = () => {
  const { alerts, liveTraffic } = useSocket();
  const [stats, setStats] = useState(null);
  const [chartData, setChartData] = useState([]);
  const [blockedIPs, setBlockedIPs] = useState([]);
  const [heatmapData, setHeatmapData] = useState([]);
  const [period, setPeriod] = useState('1h');
  const [loading, setLoading] = useState(true);
  const [simulating, setSimulating] = useState('');

  const fetchAll = async () => {
    try {
      const [statsRes, chartRes, blockedRes, heatRes] = await Promise.all([
        getStats(), getTrafficChart(period), getBlockedIPs(), getHeatmap()
      ]);
      setStats(statsRes.data);
      setChartData(chartRes.data);
      setBlockedIPs(blockedRes.data.blockedIPs || []);
      setHeatmapData(heatRes.data);
    } catch (err) {
      console.error('Failed to fetch dashboard data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchAll(); const interval = setInterval(fetchAll, 15000); return () => clearInterval(interval); }, [period]);

  const handleUnblock = async (ip) => {
    try { await unblockIP(ip); fetchAll(); } catch (err) { console.error(err); }
  };

  const handleSimulate = async (type) => {
    setSimulating(type);
    try {
      if (type === 'normal') await simulateNormal(100);
      else if (type === 'brute') await simulateBruteForce('10.0.0.99', 300);
      else if (type === 'scrape') await simulateScraping('10.0.0.88', 200);
      else if (type === 'ddos') await simulateDDoS();
      else if (type === 'reset') await resetSimulation();
      setTimeout(fetchAll, 500);
    } catch (err) { console.error(err); }
    finally { setSimulating(''); }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Security Dashboard</h1>
          <p className="text-sm text-gray-400 mt-1">Real-time API threat monitoring</p>
        </div>
        <div className="flex items-center gap-2">
          {['normal', 'brute', 'scrape', 'ddos', 'reset'].map(t => (
            <button key={t} onClick={() => handleSimulate(t)} disabled={!!simulating}
              className={`px-3 py-1.5 text-xs rounded-lg border transition-all ${
                t === 'reset' ? 'border-gray-600 text-gray-400 hover:bg-gray-700/50' :
                t === 'normal' ? 'border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/10' :
                'border-red-500/30 text-red-400 hover:bg-red-500/10'
              } ${simulating === t ? 'opacity-50' : ''}`}>
              {simulating === t ? '...' : t === 'reset' ? '🗑 Reset' : t === 'normal' ? '✅ Normal' : t === 'brute' ? '🔓 Brute' : t === 'scrape' ? '🕷 Scrape' : '💥 DDoS'}
            </button>
          ))}
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        <StatsCard title="Requests (24h)" value={stats?.totalRequests24h?.toLocaleString() || '0'} icon={HiOutlineStatusOnline} color="cyan" animate />
        <StatsCard title="Blocked (24h)" value={stats?.blockedRequests24h?.toLocaleString() || '0'} icon={HiOutlineBan} color="red" animate />
        <StatsCard title="Flagged (24h)" value={stats?.flaggedRequests24h?.toLocaleString() || '0'} icon={HiOutlineExclamation} color="amber" animate />
        <StatsCard title="Active Blocks" value={stats?.activeBlocks || '0'} icon={HiOutlineShieldCheck} color="purple" animate />
        <StatsCard title="Anomalies" value={stats?.totalAnomalies || '0'} icon={HiOutlineLightningBolt} color="blue" animate />
        <StatsCard title="Block Rate" value={`${stats?.blockRate || 0}%`} subtitle={`${stats?.requestsPerMinute || 0} req/min`} icon={HiOutlineClock} color="emerald" animate />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 glass-card p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-gray-200">Traffic Overview</h2>
            <div className="flex gap-1">
              {['1h', '6h', '24h'].map(p => (
                <button key={p} onClick={() => setPeriod(p)}
                  className={`px-3 py-1 text-xs rounded-md transition-all ${period === p ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/30' : 'text-gray-500 hover:text-gray-300'}`}>
                  {p}
                </button>
              ))}
            </div>
          </div>
          <TrafficChart data={chartData} period={period} />
        </div>
        <div className="glass-card p-5">
          <h2 className="text-sm font-semibold text-gray-200 mb-4">Live Alerts</h2>
          <AlertsFeed alerts={alerts} maxItems={8} />
        </div>
      </div>

      {/* Heatmap & Blocked IPs */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="glass-card p-5">
          <h2 className="text-sm font-semibold text-gray-200 mb-4">Request Heatmap (24h)</h2>
          <HeatMap data={heatmapData} />
        </div>
        <div className="glass-card p-5">
          <h2 className="text-sm font-semibold text-gray-200 mb-4">Blocked IPs ({blockedIPs.length})</h2>
          <BlockedIPsTable blockedIPs={blockedIPs.slice(0, 5)} onUnblock={handleUnblock} />
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
