import React from "react";

export function MetricCard({ value, label, subtext }) {
  return (
    <div className="bg-slate-950/60 p-4 rounded-2xl border border-slate-900/60 text-center">
      <span className="text-2xl font-bold bg-gradient-to-r from-indigo-400 to-purple-400 bg-clip-text text-transparent block">
        {value}
      </span>
      <span className="text-[9px] uppercase tracking-wider font-semibold text-slate-400 block mt-1">
        {label}
      </span>
      {subtext && <span className="text-[9px] text-slate-600 block mt-0.5">{subtext}</span>}
    </div>
  );
}

export function StatBar({ label, count, percentage }) {
  return (
    <div className="text-xs">
      <div className="flex justify-between text-slate-400 mb-1.5">
        <span className="truncate max-w-[150px] font-medium">{label}</span>
        <span className="font-semibold text-slate-300">
          {count} click{count !== 1 ? "s" : ""} ({percentage}%)
        </span>
      </div>
      <div className="w-full bg-slate-950 h-2 rounded-full overflow-hidden border border-slate-900">
        <div
          className="bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 h-full rounded-full transition-all duration-500"
          style={{ width: `${percentage}%` }}
        ></div>
      </div>
    </div>
  );
}
