import { useState, useEffect } from 'react';
import { HiOutlineBan, HiOutlinePlus } from 'react-icons/hi';
import BlockedIPsTable from '../components/BlockedIPsTable';
import { getBlockedIPs, blockIP, unblockIP } from '../services/api';

const BlockedIPs = () => {
  const [blockedIPs, setBlockedIPs] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ ip: '', reason: '', threatLevel: 'high', duration: 60 });

  const fetchBlocked = async () => {
    try {
      const res = await getBlockedIPs(page, 20);
      setBlockedIPs(res.data.blockedIPs || []);
      setTotal(res.data.total || 0);
    } catch (err) { console.error(err); }
  };

  useEffect(() => { fetchBlocked(); }, [page]);

  const handleBlock = async (e) => {
    e.preventDefault();
    try {
      await blockIP(form.ip, form.reason, form.threatLevel, form.duration);
      setShowForm(false);
      setForm({ ip: '', reason: '', threatLevel: 'high', duration: 60 });
      fetchBlocked();
    } catch (err) { console.error(err); }
  };

  const handleUnblock = async (ip) => {
    try { await unblockIP(ip); fetchBlocked(); } catch (err) { console.error(err); }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2"><HiOutlineBan className="text-red-400" /> Blocked IPs</h1>
          <p className="text-sm text-gray-400 mt-1">{total} total blocked addresses</p>
        </div>
        <button onClick={() => setShowForm(!showForm)} className="flex items-center gap-2 px-4 py-2 text-sm rounded-lg bg-red-500/10 text-red-400 border border-red-500/20 hover:bg-red-500/20 transition-all">
          <HiOutlinePlus className="w-4 h-4" /> Block IP
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleBlock} className="glass-card p-5 grid grid-cols-1 md:grid-cols-5 gap-4">
          <input value={form.ip} onChange={e => setForm({...form, ip: e.target.value})} placeholder="IP Address" required className="bg-cyber-darker border border-cyber-border rounded-lg px-3 py-2 text-sm text-white focus:border-cyan-500/50 outline-none" />
          <input value={form.reason} onChange={e => setForm({...form, reason: e.target.value})} placeholder="Reason" className="bg-cyber-darker border border-cyber-border rounded-lg px-3 py-2 text-sm text-white focus:border-cyan-500/50 outline-none" />
          <select value={form.threatLevel} onChange={e => setForm({...form, threatLevel: e.target.value})} className="bg-cyber-darker border border-cyber-border rounded-lg px-3 py-2 text-sm text-white outline-none">
            <option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option><option value="critical">Critical</option>
          </select>
          <input type="number" value={form.duration} onChange={e => setForm({...form, duration: parseInt(e.target.value)})} placeholder="Duration (min)" className="bg-cyber-darker border border-cyber-border rounded-lg px-3 py-2 text-sm text-white outline-none" />
          <button type="submit" className="px-4 py-2 bg-red-500/20 text-red-400 border border-red-500/30 rounded-lg hover:bg-red-500/30 transition-all text-sm font-medium">Block</button>
        </form>
      )}

      <div className="glass-card p-5">
        <BlockedIPsTable blockedIPs={blockedIPs} onUnblock={handleUnblock} />
      </div>
    </div>
  );
};

export default BlockedIPs;
