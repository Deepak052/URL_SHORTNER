import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link } from "react-router-dom";
import { updateUrl, deleteUrl } from "../urlSlice.js";
import { fetchAnalytics, clearCurrentAnalytics } from "../../analytics/analyticsSlice.js";
import { useNotification } from "../../../context/useNotification.js";
import { displayShortUrl } from "../../../utils/api.js";
import {
  Copy,
  Check,
  ToggleLeft,
  ToggleRight,
  BarChart3,
  Trash2,
  CalendarDays,
  KeyRound,
  ExternalLink,
  Edit2,
  Clock,
  QrCode,
  ShieldCheck,
  Gauge,
} from "lucide-react";

export default function UrlItem({ item, onEditClick, onQRClick }) {
  const dispatch = useDispatch();
  const { showNotification } = useNotification();
  const activeAnalytics = useSelector((state) => state.analytics.current);
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(item.shortUrl);
    setCopied(true);
    showNotification("Short URL copied!", "success");
    setTimeout(() => setCopied(false), 2000);
  };

  const handleStatusToggle = () => {
    dispatch(
      updateUrl({
        shortCode: item.shortCode,
        isActive: !item.isActive,
      })
    );
  };

  const handleDelete = () => {
    if (
      window.confirm(
        `Are you sure you want to delete "${item.title || item.shortCode}"? All click tracking stats will be permanently removed.`
      )
    ) {
      dispatch(deleteUrl(item.shortCode));
      if (activeAnalytics?.urlInfo?.shortCode === item.shortCode) {
        dispatch(clearCurrentAnalytics());
      }
    }
  };

  const handleViewAnalytics = () => {
    dispatch(fetchAnalytics(item.shortCode));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const isExpired = item.expirationDate && new Date(item.expirationDate) < new Date();
  const isLimitReached = item.maxClicks && (item.hitCount || 0) >= item.maxClicks;
  const clickPct = item.maxClicks
    ? Math.min(100, Math.round(((item.hitCount || 0) / item.maxClicks) * 100))
    : 0;

  return (
    <div className="bg-slate-900/20 border border-slate-900 hover:border-slate-800/80 rounded-2xl p-4 flex flex-col gap-3 transition-all duration-300">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1.5 min-w-0 flex-1">
          <div className="flex items-center flex-wrap gap-2">
            {item.title && (
              <h4 className="font-semibold text-slate-100 text-sm truncate mr-1">
                {item.title}
              </h4>
            )}
            <a
              href={item.shortUrl}
              target="_blank"
              rel="noreferrer"
              className="text-xs font-semibold text-indigo-300 hover:text-indigo-200 hover:underline flex items-center space-x-1"
            >
              <span>{displayShortUrl(item.shortUrl)}</span>
              <ExternalLink className="h-3 w-3 inline" />
            </a>

            <div className="flex items-center gap-1.5 ml-1">
              <span
                className={`text-[9px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider ${
                  isExpired || isLimitReached
                    ? "bg-rose-500/10 text-rose-400"
                    : item.isActive
                    ? "bg-emerald-500/10 text-emerald-400"
                    : "bg-slate-800 text-slate-500"
                }`}
              >
                {isExpired
                  ? "Expired"
                  : isLimitReached
                  ? "Limit Hit"
                  : item.isActive
                  ? "Active"
                  : "Inactive"}
              </span>

              {item.redirectType === 301 && (
                <span className="text-[9px] px-1.5 py-0.5 rounded bg-sky-500/10 text-sky-400 font-bold">
                  301
                </span>
              )}

              {item.hasPassword && (
                <span className="p-0.5 bg-amber-500/10 rounded text-amber-400" title="Password Protected">
                  <KeyRound className="h-3.5 w-3.5" />
                </span>
              )}
            </div>
          </div>

          <p className="text-xs text-slate-500 truncate max-w-lg">
            Target: <span className="text-slate-400">{item.originalUrl}</span>
          </p>

          {item.notes && (
            <p className="text-[11px] text-slate-400/80 italic truncate max-w-lg">{item.notes}</p>
          )}

          {item.tags?.length > 0 && (
            <div className="flex flex-wrap gap-1 pt-0.5">
              {item.tags.map((tag) => (
                <span
                  key={tag}
                  className="text-[9px] font-bold bg-indigo-500/10 text-indigo-300 border border-indigo-500/20 px-2 py-0.5 rounded-full"
                >
                  #{tag}
                </span>
              ))}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[10px] text-slate-500 font-medium">
            <span className="inline-flex items-center space-x-1">
              <span>Clicks:</span>
              <strong className="text-indigo-400">
                {item.hitCount || 0}
                {item.maxClicks ? ` / ${item.maxClicks}` : ""}
              </strong>
            </span>
            <span className="flex items-center">
              <Clock className="h-3 w-3 mr-1 text-slate-600" />
              Created: {new Date(item.createdAt).toLocaleDateString()}
            </span>
            {item.expirationDate && (
              <span
                className={`flex items-center ${
                  isExpired ? "text-rose-400" : "text-amber-500/80"
                }`}
              >
                <CalendarDays className="h-3 w-3 mr-1" />
                Expires: {new Date(item.expirationDate).toLocaleDateString()}
              </span>
            )}
          </div>

          {item.maxClicks && (
            <div className="max-w-xs pt-1">
              <div className="flex items-center justify-between text-[9px] text-slate-500 mb-1">
                <span className="inline-flex items-center">
                  <Gauge className="h-2.5 w-2.5 mr-1 text-purple-400" />
                  Click limit progress
                </span>
                <span>{clickPct}%</span>
              </div>
              <div className="w-full h-1.5 bg-slate-950 rounded-full overflow-hidden border border-slate-800">
                <div
                  className={`h-full rounded-full transition-all ${
                    clickPct >= 100
                      ? "bg-rose-500"
                      : clickPct >= 75
                      ? "bg-amber-500"
                      : "bg-indigo-500"
                  }`}
                  style={{ width: `${clickPct}%` }}
                />
              </div>
            </div>
          )}
        </div>

        <div className="flex items-center justify-end flex-wrap gap-1.5 border-t md:border-t-0 border-slate-900/60 pt-3 md:pt-0 shrink-0">
          <button
            onClick={handleCopy}
            className="p-2 bg-slate-950/60 hover:bg-slate-900 text-slate-400 hover:text-slate-200 border border-slate-900 rounded-xl transition-all cursor-pointer"
            title="Copy Short URL"
          >
            {copied ? (
              <Check className="h-4 w-4 text-emerald-400 animate-pulse" />
            ) : (
              <Copy className="h-4 w-4" />
            )}
          </button>

          <Link
            to={`/preview/${encodeURIComponent(item.shortCode)}`}
            className="p-2 bg-slate-950/60 hover:bg-slate-900 text-slate-400 hover:text-emerald-400 border border-slate-900 rounded-xl transition-all cursor-pointer"
            title="Safe Preview / Inspect"
          >
            <ShieldCheck className="h-4 w-4" />
          </Link>

          <button
            onClick={handleStatusToggle}
            className="p-2 bg-slate-950/60 hover:bg-slate-900 text-slate-400 hover:text-slate-200 border border-slate-900 rounded-xl transition-all cursor-pointer"
            title={item.isActive ? "Deactivate Link" : "Activate Link"}
          >
            {item.isActive ? (
              <ToggleRight className="h-4 w-4 text-indigo-400" />
            ) : (
              <ToggleLeft className="h-4 w-4 text-slate-600" />
            )}
          </button>

          <button
            onClick={() => onEditClick(item)}
            className="p-2 bg-slate-950/60 hover:bg-slate-900 text-slate-400 hover:text-indigo-400 border border-slate-900 rounded-xl transition-all cursor-pointer"
            title="Edit Link Details"
          >
            <Edit2 className="h-4 w-4" />
          </button>

          <button
            onClick={() => onQRClick(item)}
            className="p-2 bg-slate-950/60 hover:bg-slate-900 text-slate-400 hover:text-indigo-400 border border-slate-900 rounded-xl transition-all cursor-pointer"
            title="QR Code Studio"
          >
            <QrCode className="h-4 w-4" />
          </button>

          <button
            onClick={handleViewAnalytics}
            className="p-2 bg-slate-950/60 hover:bg-slate-900 text-slate-400 hover:text-indigo-400 border border-slate-900 rounded-xl transition-all cursor-pointer"
            title="View Analytics"
          >
            <BarChart3 className="h-4 w-4" />
          </button>

          <button
            onClick={handleDelete}
            className="p-2 bg-slate-950/60 hover:bg-slate-900 text-slate-400 hover:text-rose-400 border border-slate-900 rounded-xl transition-all cursor-pointer"
            title="Delete Link"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
