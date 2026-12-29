import { parseLocalDate } from "../../../utils/api.js";

export default function ClicksTimeline({ dailyClicks = [] }) {
  if (!dailyClicks || dailyClicks.length === 0) {
    return (
      <div className="text-center py-6">
        <p className="text-xs text-slate-600">No clicks recorded in the last 30 days.</p>
      </div>
    );
  }

  const maxClicks = Math.max(...dailyClicks.map((d) => d.clicks), 0);

  const height = 120;
  const width = 500;
  const padding = 15;

  const chartHeight = height - padding * 2;
  const chartWidth = width - padding * 2;

  const points = dailyClicks.map((d, index) => {
    const x =
      dailyClicks.length === 1
        ? padding + chartWidth / 2
        : padding + (index / (dailyClicks.length - 1)) * chartWidth;
    const y = padding + chartHeight - (maxClicks > 0 ? (d.clicks / maxClicks) * chartHeight : 0);
    return { x, y, ...d };
  });

  let linePath;
  let areaPath;

  if (points.length === 1) {
    linePath = `M ${padding} ${points[0].y} L ${width - padding} ${points[0].y}`;
    areaPath = `M ${padding} ${points[0].y} L ${width - padding} ${points[0].y} L ${width - padding} ${height - padding} L ${padding} ${height - padding} Z`;
  } else {
    linePath =
      `M ${points[0].x} ${points[0].y} ` +
      points
        .slice(1)
        .map((p) => `L ${p.x} ${p.y}`)
        .join(" ");
    areaPath = `${linePath} L ${points[points.length - 1].x} ${height - padding} L ${points[0].x} ${height - padding} Z`;
  }

  const formatLabel = (dateStr) => {
    const d = parseLocalDate(dateStr);
    if (!d) return "";
    return d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
  };

  return (
    <div className="space-y-2">
      <div className="flex justify-between items-center text-[10px] text-slate-500 font-semibold uppercase tracking-wider">
        <span>Clicks Timeline (30 Days)</span>
        <span className="text-indigo-400 font-bold">
          Peak: {maxClicks} click{maxClicks !== 1 ? "s" : ""}/day
        </span>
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

              <line
                x1={padding}
                y1={padding}
                x2={width - padding}
                y2={padding}
                stroke="#1e293b"
                strokeDasharray="3"
              />
              <line
                x1={padding}
                y1={padding + chartHeight / 2}
                x2={width - padding}
                y2={padding + chartHeight / 2}
                stroke="#1e293b"
                strokeDasharray="3"
              />
              <line
                x1={padding}
                y1={height - padding}
                x2={width - padding}
                y2={height - padding}
                stroke="#1e293b"
              />

              <path d={areaPath} fill="url(#chartGradient)" />
              <path
                d={linePath}
                fill="none"
                stroke="url(#lineGradient)"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {points.map((p, i) => (
                <g key={i} className="group cursor-pointer">
                  <circle
                    cx={p.x}
                    cy={p.y}
                    r="4.5"
                    fill="#0f172a"
                    stroke="#8b5cf6"
                    strokeWidth="2.5"
                    className="transition-all hover:fill-indigo-500 duration-200"
                  />
                  <title>{`${formatLabel(p.date)}: ${p.clicks} click${p.clicks !== 1 ? "s" : ""}`}</title>
                </g>
              ))}
            </svg>

            <div className="flex justify-between text-[9px] font-bold text-slate-500 mt-2 px-1">
              <span>{formatLabel(points[0]?.date)}</span>
              {points.length > 2 && (
                <span>{formatLabel(points[Math.floor(points.length / 2)]?.date)}</span>
              )}
              {points.length > 1 && <span>{formatLabel(points[points.length - 1]?.date)}</span>}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
