import { useDispatch, useSelector } from "react-redux";
import { clearCurrentAnalytics, fetchAnalytics } from "../analyticsSlice.js";
import { MetricCard, StatBar } from "./MetricCard.jsx";
import ClicksTimeline from "./ClicksTimeline.jsx";
import { downloadCsv } from "../../../utils/api.js";
import {
  BarChart3,
  X,
  Globe,
  Monitor,
  Smartphone,
  Cpu,
  RefreshCw,
  Download,
  Clock,
} from "lucide-react";

export default function AnalyticsPanel() {
  const dispatch = useDispatch();
  const { current: activeAnalytics, loading, error } = useSelector((state) => state.analytics);

  if (loading) {
    return (
      <div className="bg-slate-900/40 border border-slate-900 rounded-3xl p-6 backdrop-blur-sm shadow-2xl min-h-[400px] flex flex-col items-center justify-center space-y-4">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-500" />
        <p className="text-xs text-slate-500">Retrieving aggregated metrics...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-slate-900/40 border border-slate-900 rounded-3xl p-6 backdrop-blur-sm shadow-2xl min-h-[400px] flex flex-col items-center justify-center space-y-4">
        <div className="p-3 bg-rose-500/10 text-rose-400 rounded-2xl border border-rose-500/20">
          <BarChart3 className="h-6 w-6" />
        </div>
        <div className="text-center">
          <h3 className="text-sm font-semibold text-slate-300">Failed to load analytics</h3>
          <p className="text-xs text-slate-500 mt-1 max-w-xs">{error}</p>
        </div>
        <button
          onClick={() => dispatch(clearCurrentAnalytics())}
          className="text-xs text-indigo-400 hover:text-indigo-300 font-semibold cursor-pointer"
        >
          Dismiss
        </button>
      </div>
    );
  }

  if (!activeAnalytics) {
    return (
      <div className="bg-slate-900/40 border border-slate-900 rounded-3xl p-6 backdrop-blur-sm shadow-2xl min-h-[400px] flex flex-col items-center justify-center text-center space-y-4 py-20">
        <div className="p-3.5 bg-slate-950 rounded-2xl border border-slate-900/60 text-slate-600">
          <BarChart3 className="h-8 w-8" />
        </div>
        <div className="max-w-[220px]">
          <h3 className="text-xs font-semibold text-slate-300">No link selected</h3>
          <p className="text-[10px] text-slate-500 mt-1 leading-relaxed">
            Click the analytics icon <BarChart3 className="h-3 w-3 inline mx-0.5" /> next to any link in your directory to inspect clicks, browsers, OS, devices, and referrers.
          </p>
        </div>
      </div>
    );
  }

  const { urlInfo, analytics } = activeAnalytics;
  const totalClicks = analytics.totalClicks || 0;
  const operatingSystems = analytics.operatingSystems || [];
  const recentClicks = analytics.recentClicks || [];

  const handleRefresh = () => {
    dispatch(fetchAnalytics(urlInfo.shortCode));
  };

  const handleExportCsv = () => {
    const rows = [];
    (analytics.dailyClicks || []).forEach((d) => rows.push(["Daily Clicks", d.date, d.clicks]));
    (analytics.referrers || []).forEach((r) => rows.push(["Referrer", r.referer, r.count]));
    (analytics.browsers || []).forEach((b) => rows.push(["Browser", b.browser, b.count]));
    operatingSystems.forEach((o) => rows.push(["OS", o.os, o.count]));
    (analytics.devices || []).forEach((d) => rows.push(["Device", d.device, d.count]));

    downloadCsv(`trimly-analytics-${urlInfo.shortCode}.csv`, ["Category", "Label", "Count"], rows);
  };

  return (
    <div className="bg-slate-900/40 border border-slate-900 rounded-3xl p-6 backdrop-blur-sm shadow-2xl space-y-6 animate-fadeIn">
      <div className="flex items-start justify-between border-b border-slate-800/80 pb-4 gap-2">
        <div className="min-w-0">
          <span className="text-[9px] text-indigo-400 font-bold uppercase tracking-wider block">
            Analytics View
          </span>
          <h3
            className="font-bold text-slate-100 text-sm truncate"
            title={urlInfo.title || `/${urlInfo.shortCode}`}
          >
            {urlInfo.title ? urlInfo.title : `/${urlInfo.shortCode}`}
          </h3>
          <p className="text-[10px] text-slate-500 truncate mt-0.5">{urlInfo.originalUrl}</p>
        </div>
        <div className="flex items-center space-x-1.5 shrink-0">
          <button
            onClick={handleRefresh}
            className="p-1.5 bg-slate-950 hover:bg-slate-900 text-slate-400 hover:text-indigo-300 rounded-lg border border-slate-900 transition-all cursor-pointer"
            title="Refresh analytics"
          >
            <RefreshCw className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={handleExportCsv}
            className="p-1.5 bg-slate-950 hover:bg-slate-900 text-slate-400 hover:text-emerald-300 rounded-lg border border-slate-900 transition-all cursor-pointer"
            title="Export analytics CSV"
          >
            <Download className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={() => dispatch(clearCurrentAnalytics())}
            className="p-1.5 bg-slate-950 hover:bg-slate-900 text-slate-400 hover:text-slate-200 rounded-lg border border-slate-900 transition-all cursor-pointer"
            title="Close analytics"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <MetricCard value={totalClicks} label="Total Clicks" />
        <MetricCard
          value={analytics.uniqueVisitors ?? "—"}
          label="Unique Visitors"
        />
        <MetricCard
          value={analytics.clicksLast7Days ?? 0}
          label="Last 7 Days"
        />
        <MetricCard
          value={
            urlInfo.lastAccessedAt
              ? new Date(urlInfo.lastAccessedAt).toLocaleDateString(undefined, {
                  month: "short",
                  day: "numeric",
                })
              : "Never"
          }
          label="Last Clicked"
          subtext={
            urlInfo.lastAccessedAt
              ? new Date(urlInfo.lastAccessedAt).toLocaleTimeString(undefined, {
                  hour: "2-digit",
                  minute: "2-digit",
                })
              : null
          }
        />
      </div>

      <ClicksTimeline dailyClicks={analytics.dailyClicks} />

      <div className="space-y-3 pt-1">
        <h4 className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center space-x-1.5">
          <Globe className="h-3.5 w-3.5 text-indigo-400" />
          <span>Top Referrers</span>
        </h4>
        {analytics.referrers.length === 0 ? (
          <p className="text-xs text-slate-600 italic">No referrer details recorded.</p>
        ) : (
          <div className="space-y-2.5">
            {analytics.referrers.slice(0, 4).map((ref) => {
              const pct = totalClicks > 0 ? Math.round((ref.count / totalClicks) * 100) : 0;
              return (
                <StatBar
                  key={ref.referer}
                  label={ref.referer === "Direct" ? "Direct / Email / SMS" : ref.referer}
                  count={ref.count}
                  percentage={pct}
                />
              );
            })}
          </div>
        )}
      </div>

      <div className="space-y-3 pt-1">
        <h4 className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center space-x-1.5">
          <Monitor className="h-3.5 w-3.5 text-indigo-400" />
          <span>Top Browsers</span>
        </h4>
        {analytics.browsers.length === 0 ? (
          <p className="text-xs text-slate-600 italic">No browser details recorded.</p>
        ) : (
          <div className="space-y-2.5">
            {analytics.browsers.slice(0, 4).map((b) => {
              const pct = totalClicks > 0 ? Math.round((b.count / totalClicks) * 100) : 0;
              return <StatBar key={b.browser} label={b.browser} count={b.count} percentage={pct} />;
            })}
          </div>
        )}
      </div>

      <div className="space-y-3 pt-1">
        <h4 className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center space-x-1.5">
          <Cpu className="h-3.5 w-3.5 text-indigo-400" />
          <span>Operating Systems</span>
        </h4>
        {operatingSystems.length === 0 ? (
          <p className="text-xs text-slate-600 italic">No OS details recorded.</p>
        ) : (
          <div className="space-y-2.5">
            {operatingSystems.slice(0, 4).map((o) => {
              const pct = totalClicks > 0 ? Math.round((o.count / totalClicks) * 100) : 0;
              return <StatBar key={o.os} label={o.os} count={o.count} percentage={pct} />;
            })}
          </div>
        )}
      </div>

      <div className="space-y-3 pt-1">
        <h4 className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center space-x-1.5">
          <Smartphone className="h-3.5 w-3.5 text-indigo-400" />
          <span>Top Devices</span>
        </h4>
        {analytics.devices.length === 0 ? (
          <p className="text-xs text-slate-600 italic">No device details recorded.</p>
        ) : (
          <div className="space-y-2.5">
            {analytics.devices.slice(0, 4).map((d) => {
              const pct = totalClicks > 0 ? Math.round((d.count / totalClicks) * 100) : 0;
              return <StatBar key={d.device} label={d.device} count={d.count} percentage={pct} />;
            })}
          </div>
        )}
      </div>

      {recentClicks.length > 0 && (
        <div className="space-y-2.5 pt-2 border-t border-slate-800/70">
          <h4 className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center space-x-1.5">
            <Clock className="h-3.5 w-3.5 text-indigo-400" />
            <span>Recent Click Activity</span>
          </h4>
          <div className="space-y-1.5 max-h-44 overflow-y-auto pr-1">
            {recentClicks.map((click, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between text-[10px] bg-slate-950/50 border border-slate-900 rounded-xl px-2.5 py-2"
              >
                <div className="min-w-0 pr-2">
                  <div className="text-slate-300 font-semibold truncate">
                    {click.browser} · {click.os}
                  </div>
                  <div className="text-slate-500 truncate">
                    {click.device} · {click.referer === "Direct" ? "Direct" : click.referer}
                  </div>
                </div>
                <span className="text-slate-500 shrink-0">
                  {new Date(click.clickedAt).toLocaleTimeString(undefined, {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
