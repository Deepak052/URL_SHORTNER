import React, { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { updateUrl, deleteUrl } from "../urlSlice.js";
import { fetchAnalytics, clearCurrentAnalytics } from "../../analytics/analyticsSlice.js";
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
} from "lucide-react";

export default function UrlItem({ item, onEditClick, onQRClick }) {
  const dispatch = useDispatch();
  const activeAnalytics = useSelector((state) => state.analytics.current);
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(item.shortUrl);
    setCopied(true);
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
  const displayName = item.title || item.shortCode;

  return (
    <div className="bg-slate-900/20 border border-slate-900 hover:border-slate-800/80 rounded-2xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 transition-all duration-300">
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
            <span>{item.shortUrl}</span>
            <ExternalLink className="h-3 w-3 inline" />
          </a>
          
          <div className="flex items-center gap-1.5 ml-1">
            <span
              className={`text-[9px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider ${
                isExpired
                  ? "bg-rose-500/10 text-rose-400"
                  : item.isActive
                  ? "bg-emerald-500/10 text-emerald-400"
                  : "bg-slate-800 text-slate-500"
              }`}
            >
              {isExpired ? "Expired" : item.isActive ? "Active" : "Inactive"}
            </span>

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

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[10px] text-slate-500 font-medium">
          <span>
            Clicks: <strong className="text-indigo-400">{item.hitCount || 0}</strong>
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
      </div>

      <div className="flex items-center justify-end space-x-2 border-t md:border-t-0 border-slate-900/60 pt-3 md:pt-0 shrink-0">
        <button
          onClick={handleCopy}
          className="p-2 bg-slate-950/60 hover:bg-slate-900 text-slate-400 hover:text-slate-200 border border-slate-900 rounded-xl transition-all cursor-pointer"
          title="Copy Short URL"
        >
          {copied ? <Check className="h-4 w-4 text-emerald-400 animate-pulse" /> : <Copy className="h-4 w-4" />}
        </button>
        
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
  );
}
