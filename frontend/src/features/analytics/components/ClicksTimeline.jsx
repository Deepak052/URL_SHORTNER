import React from "react";

export default function ClicksTimeline({ dailyClicks = [] }) {
  if (!dailyClicks || dailyClicks.length === 0) {
    return (
      <div className="text-center py-6">
        <p className="text-xs text-slate-600">No clicks recorded in the last 30 days.</p>
      </div>
    );
  }

  // Find max clicks to scale
  const maxClicks = Math.max(...dailyClicks.map((d) => d.clicks), 0);
  
  // Height & padding configurations
  const height = 120;
  const width = 500;
  const padding = 15;

  const chartHeight = height - padding * 2;
  const chartWidth = width - padding * 2;

  // Calculate points
  const points = dailyClicks.map((d, index) => {
    const x = padding + (index / Math.max(dailyClicks.length - 1, 1)) * chartWidth;
    const y = padding + chartHeight - (maxClicks > 0 ? (d.clicks / maxClicks) * chartHeight : 0);
    return { x, y, ...d };
  });

  // Construct SVG path for area and line
  let linePath = "";
  let areaPath = "";

  if (points.length > 0) {
    if (points.length === 1) {
      // Just a single point, draw a flat line or dot
      linePath = `M ${padding} ${points[0].y} L ${width - padding} ${points[0].y}`;
      areaPath = `M ${padding} ${points[0].y} L ${width - padding} ${points[0].y} L ${width - padding} ${height - padding} L ${padding} ${height - padding} Z`;
    } else {
      linePath = `M ${points[0].x} ${points[0].y} ` + points.slice(1).map((p) => `L ${p.x} ${p.y}`).join(" ");
      areaPath = `${linePath} L ${points[points.length - 1].x} ${height - padding} L ${points[0].x} ${height - padding} Z`;
    }
  }

  return (
    <div className="space-y-2">
      <div className="flex justify-between items-center text-[10px] text-slate-500 font-semibold uppercase tracking-wider">
        <span>Clicks Timeline (Last 30 Days)</span>
        <span className="text-indigo-400 font-bold">Peak: {maxClicks} click{maxClicks !== 1 ? 's' : ''}/day</span>
      </div>

      <div className="bg-slate-950/40 border border-slate-900/60 rounded-2xl p-4 shadow-inner">
        {maxClicks === 0 ? (
          <div className="h-[100px] flex items-center justify-center">
            <span className="text-xs text-slate-600">No clicks recorded yet.</span>
          </div>
        ) : (
          <div className="relative">
            <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto overflow-visible">
              <defs>
                <linearGradient id="chartGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#6366f1" stopOpacity="0.4" />
                  <stop offset="100%" stopColor="#ec4899" stopOpacity="0.0" />
                </linearGradient>
                <linearGradient id="lineGradient" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#6366f1" />
                  <stop offset="50%" stopColor="#8b5cf6" />
                  <stop offset="100%" stopColor="#ec4899" />
                </linearGradient>
              </defs>

              {/* Horizontal Grid Lines */}
              <line x1={padding} y1={padding} x2={width - padding} y2={padding} stroke="#1e293b" strokeDasharray="3" />
              <line x1={padding} y1={padding + chartHeight / 2} x2={width - padding} y2={padding + chartHeight / 2} stroke="#1e293b" strokeDasharray="3" />
              <line x1={padding} y1={height - padding} x2={width - padding} y2={height - padding} stroke="#1e293b" />

              {/* Area path */}
              <path d={areaPath} fill="url(#chartGradient)" />

              {/* Line path */}
              <path d={linePath} fill="none" stroke="url(#lineGradient)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />

              {/* Data points dots */}
              {points.map((p, i) => (
                <g key={i} className="group cursor-pointer">
                  <circle 
                    cx={p.x} 
                    cy={p.y} 
                    r="4" 
                    fill="#0f172a" 
                    stroke="#8b5cf6" 
                    strokeWidth="2.5" 
                    className="transition-all hover:scale-150 hover:fill-indigo-500 duration-200" 
                  />
                  <title>{`${p.date}: ${p.clicks} clicks`}</title>
                </g>
              ))}
            </svg>
            
            {/* Timeline X-Axis Dates */}
            <div className="flex justify-between text-[8px] font-bold text-slate-500 mt-2 px-1">
              <span>{points[0]?.date ? new Date(points[0].date).toLocaleDateString(undefined, {month: 'short', day: 'numeric'}) : ''}</span>
              <span>{points[Math.floor(points.length / 2)]?.date ? new Date(points[Math.floor(points.length / 2)].date).toLocaleDateString(undefined, {month: 'short', day: 'numeric'}) : ''}</span>
              <span>{points[points.length - 1]?.date ? new Date(points[points.length - 1].date).toLocaleDateString(undefined, {month: 'short', day: 'numeric'}) : ''}</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
