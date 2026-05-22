import { useState } from 'react';
import { HiOutlineShieldCheck } from 'react-icons/hi';
import { login, register } from '../services/api';

const Login = ({ onLogin }) => {
  const [isRegister, setIsRegister] = useState(false);
  const [form, setForm] = useState({ username: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      let res;
      if (isRegister) {
        res = await register(form.username, form.email, form.password);
      } else {
        res = await login(form.email, form.password);
      }
      onLogin(res.data.token, res.data.user);
    } catch (err) {
      setError(err.response?.data?.error || 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-cyber-darker flex items-center justify-center p-4 relative overflow-hidden">
      {/* Background effects */}
      <div className="absolute inset-0 pointer-events-none" style={{
        backgroundImage: 'linear-gradient(rgba(6,182,212,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(6,182,212,0.03) 1px, transparent 1px)',
        backgroundSize: '60px 60px'
      }} />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-cyan-500/5 rounded-full blur-[120px]" />

      <div className="w-full max-w-md relative z-10 animate-fade-in">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center shadow-lg shadow-cyan-500/20 mb-4">
            <HiOutlineShieldCheck className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-3xl font-bold gradient-text">CyberFA</h1>
          <p className="text-sm text-gray-500 mt-2">Context-Aware API Abuse Detection Gateway</p>
        </div>

        {/* Form */}
        <div className="glass-card p-8 glow-border">
          <h2 className="text-lg font-semibold text-white mb-6">{isRegister ? 'Create Account' : 'Sign In'}</h2>
          {error && <div className="mb-4 p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-sm">{error}</div>}
          <form onSubmit={handleSubmit} className="space-y-4">
            {isRegister && (
              <div>
                <label className="block text-xs text-gray-400 mb-1.5 uppercase tracking-wider">Username</label>
                <input type="text" value={form.username} onChange={e => setForm({...form, username: e.target.value})} required
                  className="w-full bg-cyber-darker border border-cyber-border rounded-lg px-4 py-3 text-sm text-white focus:border-cyan-500/50 focus:shadow-[0_0_10px_rgba(6,182,212,0.1)] outline-none transition-all" placeholder="admin" />
              </div>
            )}
            <div>
              <label className="block text-xs text-gray-400 mb-1.5 uppercase tracking-wider">Email</label>
              <input type="email" value={form.email} onChange={e => setForm({...form, email: e.target.value})} required
                className="w-full bg-cyber-darker border border-cyber-border rounded-lg px-4 py-3 text-sm text-white focus:border-cyan-500/50 focus:shadow-[0_0_10px_rgba(6,182,212,0.1)] outline-none transition-all" placeholder="admin@cyberfa.com" />
            </div>
            <div>
              <label className="block text-xs text-gray-400 mb-1.5 uppercase tracking-wider">Password</label>
              <input type="password" value={form.password} onChange={e => setForm({...form, password: e.target.value})} required
                className="w-full bg-cyber-darker border border-cyber-border rounded-lg px-4 py-3 text-sm text-white focus:border-cyan-500/50 focus:shadow-[0_0_10px_rgba(6,182,212,0.1)] outline-none transition-all" placeholder="••••••••" />
            </div>
            <button type="submit" disabled={loading}
              className="w-full py-3 rounded-lg bg-gradient-to-r from-cyan-500 to-blue-600 text-white font-medium text-sm hover:from-cyan-400 hover:to-blue-500 transition-all shadow-lg shadow-cyan-500/20 disabled:opacity-50">
              {loading ? 'Processing...' : isRegister ? 'Create Account' : 'Sign In'}
            </button>
          </form>
          <p className="text-center text-xs text-gray-500 mt-6">
            {isRegister ? 'Already have an account?' : "Don't have an account?"}{' '}
            <button onClick={() => { setIsRegister(!isRegister); setError(''); }} className="text-cyan-400 hover:underline">{isRegister ? 'Sign In' : 'Register'}</button>
          </p>
          {!isRegister && <p className="text-center text-[10px] text-gray-600 mt-3">Default: admin@cyberfa.com / admin123</p>}
        </div>
      </div>
    </div>
  );
};

export default Login;
