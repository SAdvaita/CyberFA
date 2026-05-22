import { Doughnut } from 'react-chartjs-2';
import { Chart as ChartJS, ArcElement, Tooltip, Legend } from 'chart.js';

ChartJS.register(ArcElement, Tooltip, Legend);

const RiskGauge = ({ score = 0, label = 'Risk Score' }) => {
  const percentage = Math.round(score * 100);
  const color = score >= 0.8 ? '#ef4444' : score >= 0.5 ? '#f59e0b' : '#10b981';

  const data = {
    datasets: [{
      data: [percentage, 100 - percentage],
      backgroundColor: [color, 'rgba(31, 41, 55, 0.5)'],
      borderWidth: 0,
      cutout: '80%',
      rotation: -90,
      circumference: 180,
    }]
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { display: false }, tooltip: { enabled: false } }
  };

  return (
    <div className="relative flex flex-col items-center">
      <div className="w-40 h-20 relative">
        <Doughnut data={data} options={options} />
        <div className="absolute inset-0 flex items-end justify-center pb-1">
          <span className="text-2xl font-bold" style={{ color }}>{percentage}%</span>
        </div>
      </div>
      <p className="text-xs text-gray-400 mt-2">{label}</p>
    </div>
  );
};

export default RiskGauge;
