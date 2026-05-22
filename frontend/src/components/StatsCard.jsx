const StatsCard = ({ title, value, subtitle, icon: Icon, color = 'cyan', trend, animate = false }) => {
  const colorMap = {
    cyan: {
      bg: 'from-cyan-500/10 to-cyan-600/5',
      border: 'border-cyan-500/20',
      icon: 'from-cyan-500 to-cyan-600',
      text: 'text-cyan-400',
      glow: 'shadow-cyan-500/10'
    },
    red: {
      bg: 'from-red-500/10 to-red-600/5',
      border: 'border-red-500/20',
      icon: 'from-red-500 to-red-600',
      text: 'text-red-400',
      glow: 'shadow-red-500/10'
    },
    amber: {
      bg: 'from-amber-500/10 to-amber-600/5',
      border: 'border-amber-500/20',
      icon: 'from-amber-500 to-amber-600',
      text: 'text-amber-400',
      glow: 'shadow-amber-500/10'
    },
    emerald: {
      bg: 'from-emerald-500/10 to-emerald-600/5',
      border: 'border-emerald-500/20',
      icon: 'from-emerald-500 to-emerald-600',
      text: 'text-emerald-400',
      glow: 'shadow-emerald-500/10'
    },
    purple: {
      bg: 'from-purple-500/10 to-purple-600/5',
      border: 'border-purple-500/20',
      icon: 'from-purple-500 to-purple-600',
      text: 'text-purple-400',
      glow: 'shadow-purple-500/10'
    },
    blue: {
      bg: 'from-blue-500/10 to-blue-600/5',
      border: 'border-blue-500/20',
      icon: 'from-blue-500 to-blue-600',
      text: 'text-blue-400',
      glow: 'shadow-blue-500/10'
    }
  };

  const c = colorMap[color] || colorMap.cyan;

  return (
    <div className={`glass-card-hover bg-gradient-to-br ${c.bg} border ${c.border} p-5 ${animate ? 'animate-slide-up' : ''}`}>
      <div className="flex items-start justify-between mb-3">
        <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${c.icon} flex items-center justify-center shadow-lg ${c.glow}`}>
          {Icon && <Icon className="w-5 h-5 text-white" />}
        </div>
        {trend !== undefined && (
          <span className={`text-xs font-medium px-2 py-1 rounded-md ${
            trend >= 0 ? 'bg-emerald-500/10 text-emerald-400' : 'bg-red-500/10 text-red-400'
          }`}>
            {trend >= 0 ? '↑' : '↓'} {Math.abs(trend)}%
          </span>
        )}
      </div>
      <p className="text-2xl font-bold text-white mb-1">{value ?? '—'}</p>
      <p className="text-sm font-medium text-gray-300">{title}</p>
      {subtitle && <p className="text-xs text-gray-500 mt-1">{subtitle}</p>}
    </div>
  );
};

export default StatsCard;
