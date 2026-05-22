import { useState, useEffect } from 'react';
import { Bar, Doughnut } from 'react-chartjs-2';
import { Chart as ChartJS, BarElement, CategoryScale, LinearScale, ArcElement, Tooltip, Legend } from 'chart.js';
import { HiOutlineStatusOnline } from 'react-icons/hi';
import RiskGauge from '../components/RiskGauge';
import { getTopIPs, getTraffic, getStats } from '../services/api';

ChartJS.register(BarElement, CategoryScale, LinearScale, ArcElement, Tooltip, Legend);

const Analytics = () => {
  const [topIPs, setTopIPs] = useState([]);
  const [traffic, setTraffic] = useState([]);
  const [stats, setStats] = useState(null);

  useEffect(() => {
    const fetch = async () => {
      try {
        const [ipRes, trafficRes, statsRes] = await Promise.all([getTopIPs(), getTraffic('1h', 200), getStats()]);
        setTopIPs(ipRes.data || []);
        setTraffic(trafficRes.data || []);
        setStats(statsRes.data);
      } catch (err) { console.error(err); }
    };
    fetch();
  }, []);

  const avgRisk = topIPs.length > 0 ? topIPs.reduce((sum, ip) => sum + ip.avgRisk, 0) / topIPs.length : 0;

  // Method distribution
  const methodCounts = {};
  traffic.forEach(t => { methodCounts[t.method] = (methodCounts[t.method] || 0) + 1; });

  const methodData = {
    labels: Object.keys(methodCounts),
    datasets: [{
      data: Object.values(methodCounts),
      backgroundColor: ['rgba(6,182,212,0.7)', 'rgba(139,92,246,0.7)', 'rgba(245,158,11,0.7)', 'rgba(239,68,68,0.7)', 'rgba(16,185,129,0.7)'],
      borderWidth: 0
    }]
  };

  // Top IPs bar chart
  const topIPData = {
    labels: topIPs.slice(0, 10).map(ip => ip.ip),
    datasets: [{
      label: 'Requests',
      data: topIPs.slice(0, 10).map(ip => ip.totalRequests),
      backgroundColor: topIPs.slice(0, 10).map(ip => ip.avgRisk >= 0.5 ? 'rgba(239,68,68,0.6)' : 'rgba(6,182,212,0.6)'),
      borderRadius: 4
    }]
  };

  const barOptions = {
    responsive: true, maintainAspectRatio: false, indexAxis: 'y',
    plugins: { legend: { display: false }, tooltip: { backgroundColor: '#111827', borderColor: 'rgba(6,182,212,0.2)', borderWidth: 1 } },
    scales: {
      x: { grid: { color: 'rgba(31,41,55,0.5)' }, ticks: { color: '#6b7280', font: { size: 10 } } },
      y: { grid: { display: false }, ticks: { color: '#9ca3af', font: { size: 10, family: 'JetBrains Mono' } } }
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-white flex items-center gap-2"><HiOutlineStatusOnline className="text-cyan-400" /> Analytics</h1>
        <p className="text-sm text-gray-400 mt-1">Deep traffic analysis and risk assessment</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Risk Gauge */}
        <div className="glass-card p-6 flex flex-col items-center justify-center">
          <h3 className="text-sm font-semibold text-gray-200 mb-4">Average Risk Score</h3>
          <RiskGauge score={avgRisk} label="Across all active IPs" />
          <div className="mt-4 grid grid-cols-3 gap-4 w-full text-center">
            <div><p className="text-lg font-bold text-emerald-400">{topIPs.filter(ip => ip.avgRisk < 0.3).length}</p><p className="text-[10px] text-gray-500">Low Risk</p></div>
            <div><p className="text-lg font-bold text-amber-400">{topIPs.filter(ip => ip.avgRisk >= 0.3 && ip.avgRisk < 0.7).length}</p><p className="text-[10px] text-gray-500">Medium</p></div>
            <div><p className="text-lg font-bold text-red-400">{topIPs.filter(ip => ip.avgRisk >= 0.7).length}</p><p className="text-[10px] text-gray-500">High Risk</p></div>
          </div>
        </div>

        {/* Method Distribution */}
        <div className="glass-card p-6">
          <h3 className="text-sm font-semibold text-gray-200 mb-4">HTTP Methods</h3>
          <div className="h-[200px] flex items-center justify-center">
            <Doughnut data={methodData} options={{ responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom', labels: { color: '#9ca3af', padding: 15, font: { size: 11 } } } } }} />
          </div>
        </div>

        {/* ML Engine Status */}
        <div className="glass-card p-6">
          <h3 className="text-sm font-semibold text-gray-200 mb-4">System Status</h3>
          <div className="space-y-4">
            <div className="flex items-center justify-between p-3 rounded-lg bg-cyber-darker/50 border border-cyber-border/30">
              <span className="text-sm text-gray-400">ML Engine</span>
              <span className={`px-2 py-1 rounded text-xs font-medium ${stats?.mlEngineStatus === 'online' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-red-500/10 text-red-400'}`}>{stats?.mlEngineStatus || 'unknown'}</span>
            </div>
            <div className="flex items-center justify-between p-3 rounded-lg bg-cyber-darker/50 border border-cyber-border/30">
              <span className="text-sm text-gray-400">Gateway</span>
              <span className="px-2 py-1 rounded text-xs font-medium bg-emerald-500/10 text-emerald-400">Online</span>
            </div>
            <div className="flex items-center justify-between p-3 rounded-lg bg-cyber-darker/50 border border-cyber-border/30">
              <span className="text-sm text-gray-400">Database</span>
              <span className="px-2 py-1 rounded text-xs font-medium bg-emerald-500/10 text-emerald-400">Connected</span>
            </div>
            <div className="flex items-center justify-between p-3 rounded-lg bg-cyber-darker/50 border border-cyber-border/30">
              <span className="text-sm text-gray-400">Req/min</span>
              <span className="text-sm font-mono text-cyan-400">{stats?.requestsPerMinute || 0}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Top IPs */}
      <div className="glass-card p-5">
        <h3 className="text-sm font-semibold text-gray-200 mb-4">Top IPs by Request Volume (Last Hour)</h3>
        <div className="h-[350px]">
          {topIPs.length > 0 ? <Bar data={topIPData} options={barOptions} /> : <p className="text-gray-500 text-sm text-center pt-16">No IP data yet — simulate traffic to see results</p>}
        </div>
      </div>
    </div>
  );
};

export default Analytics;
