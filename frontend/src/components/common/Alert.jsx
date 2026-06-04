import React from "react";
import { AlertCircle, CheckCircle, Info, X } from "lucide-react";

export default function Alert({
  children,
  type = "error", // error, success, info
  onClose,
  className = "",
}) {
  const styles = {
    error: "bg-rose-950/20 border-rose-900/50 text-rose-200",
    success: "bg-emerald-950/20 border-emerald-900/50 text-emerald-200",
    info: "bg-indigo-950/20 border-indigo-900/50 text-indigo-200",
  };

  const icons = {
    error: <AlertCircle className="h-5 w-5 shrink-0 text-rose-400" />,
    success: <CheckCircle className="h-5 w-5 shrink-0 text-emerald-400" />,
    info: <Info className="h-5 w-5 shrink-0 text-indigo-400" />,
  };

  return (
    <div
      className={`border rounded-xl p-4 flex items-center justify-between space-x-3 text-sm animate-fadeIn shadow-lg ${styles[type]} ${className}`}
    >
      <div className="flex items-center space-x-3">
        {icons[type]}
        <span>{children}</span>
      </div>
      {onClose && (
        <button
          onClick={onClose}
          className="text-slate-400 hover:text-slate-200 focus:outline-none cursor-pointer p-0.5 rounded hover:bg-white/5 transition-all"
        >
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}
