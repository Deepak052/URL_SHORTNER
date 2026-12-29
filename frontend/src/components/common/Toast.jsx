import { useEffect } from "react";
import { X, Sparkles, AlertCircle, CheckCircle2, AlertTriangle, XCircle } from "lucide-react";

export default function Toast({
  message,
  type = "info",
  onClose,
  duration = 4000,
  actionLabel,
  onAction,
}) {
  useEffect(() => {
    const timer = setTimeout(() => {
      onClose();
    }, duration);
    return () => clearTimeout(timer);
  }, [duration, onClose]);

  const bgStyles = {
    info: "bg-slate-900/95 border-slate-800 text-slate-100",
    premium: "bg-indigo-950/95 border-indigo-500/40 text-indigo-100 shadow-indigo-500/10",
    success: "bg-emerald-950/95 border-emerald-500/40 text-emerald-100 shadow-emerald-500/10",
    warning: "bg-amber-950/95 border-amber-500/40 text-amber-100 shadow-amber-500/10",
    error: "bg-rose-950/95 border-rose-500/40 text-rose-100 shadow-rose-500/10",
  };

  const iconMap = {
    info: <AlertCircle className="h-5 w-5 text-slate-400" />,
    premium: <Sparkles className="h-5 w-5 text-indigo-400 animate-pulse" />,
    success: <CheckCircle2 className="h-5 w-5 text-emerald-400" />,
    warning: <AlertTriangle className="h-5 w-5 text-amber-400" />,
    error: <XCircle className="h-5 w-5 text-rose-400" />,
  };

  return (
    <div
      className={`w-full p-4 rounded-2xl border backdrop-blur-md shadow-2xl flex items-start space-x-3.5 transition-all duration-300 hover:scale-[1.02] ${
        bgStyles[type] || bgStyles.info
      }`}
    >
      <div className="mt-0.5 shrink-0">{iconMap[type] || iconMap.info}</div>

      <div className="flex-1 space-y-2 min-w-0">
        <p className="text-xs font-semibold leading-relaxed break-words">{message}</p>
        {actionLabel && onAction && (
          <button
            onClick={onAction}
            className="text-[10px] font-bold uppercase tracking-wider text-indigo-400 hover:text-indigo-300 transition-colors focus:outline-none cursor-pointer block"
          >
            {actionLabel}
          </button>
        )}
      </div>

      <button
        onClick={onClose}
        className="text-slate-400 hover:text-slate-200 focus:outline-none cursor-pointer p-0.5 rounded hover:bg-white/5 transition-all shrink-0"
        aria-label="Close notification"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}
