const HeatMap = ({ data = [] }) => {
  const hours = Array.from({ length: 24 }, (_, i) => i);
  const endpoints = [...new Set(data.map(d => d.endpoint))].slice(0, 10);

  const getCount = (endpoint, hour) => {
    const entry = data.find(d => d.endpoint === endpoint && d.hour === hour);
    return entry ? entry.count : 0;
  };

  const maxCount = Math.max(...data.map(d => d.count), 1);

  const getHeatLevel = (count) => {
    if (count === 0) return 0;
    const ratio = count / maxCount;
    if (ratio < 0.15) return 1;
    if (ratio < 0.3) return 2;
    if (ratio < 0.5) return 3;
    if (ratio < 0.7) return 4;
    if (ratio < 0.85) return 5;
    return 6;
  };

  if (endpoints.length === 0) {
    return <div className="text-center py-10 text-gray-500 text-sm">No heatmap data available</div>;
  }

  return (
    <div className="overflow-x-auto">
      <div className="min-w-[600px]">
        <div className="flex mb-2">
          <div className="w-32 shrink-0" />
          {hours.map(h => (
            <div key={h} className="flex-1 text-center text-[9px] text-gray-500">{h}h</div>
          ))}
        </div>
        {endpoints.map(ep => (
          <div key={ep} className="flex items-center mb-1">
            <div className="w-32 shrink-0 text-xs text-gray-400 truncate pr-2 font-mono">{ep}</div>
            <div className="flex flex-1 gap-0.5">
              {hours.map(h => {
                const count = getCount(ep, h);
                const level = getHeatLevel(count);
                return (
                  <div
                    key={h}
                    className={`flex-1 h-6 rounded-sm heatmap-${level} transition-colors cursor-pointer`}
                    title={`${ep} at ${h}:00 — ${count} requests`}
                  />
                );
              })}
            </div>
          </div>
        ))}
        <div className="flex items-center gap-2 mt-4 justify-end">
          <span className="text-[10px] text-gray-500">Less</span>
          {[0, 1, 2, 3, 4, 5, 6].map(l => (
            <div key={l} className={`w-4 h-4 rounded-sm heatmap-${l}`} />
          ))}
          <span className="text-[10px] text-gray-500">More</span>
        </div>
      </div>
    </div>
  );
};

export default HeatMap;
