import React from "react";

export default function Button({
  children,
  type = "button",
  variant = "primary", // primary, secondary, danger, outline
  onClick,
  disabled = false,
  loading = false,
  className = "",
  ...props
}) {
  const baseStyle =
    "px-5 py-2.5 rounded-xl text-sm font-semibold transition-all duration-300 focus:outline-none flex items-center justify-center space-x-2 active:scale-97 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100 select-none shadow-lg";

  const variants = {
    primary:
      "bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 hover:from-indigo-600 hover:via-purple-600 hover:to-pink-600 text-white shadow-indigo-500/20 hover:shadow-indigo-500/35 border border-indigo-400/20",
    secondary:
      "bg-slate-900 hover:bg-slate-800 text-slate-200 hover:text-white border border-slate-800 shadow-black/10",
    danger:
      "bg-rose-500 hover:bg-rose-600 text-white shadow-rose-500/25 hover:shadow-rose-500/40 border border-rose-400/20",
    outline:
      "bg-transparent hover:bg-slate-900 text-slate-300 hover:text-white border border-slate-800",
  };

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled || loading}
      className={`${baseStyle} ${variants[variant]} ${className}`}
      {...props}
    >
      {loading && (
        <svg
          className="animate-spin -ml-1 mr-2 h-4 w-4 text-current"
          fill="none"
          viewBox="0 0 24 24"
        >
          <circle
            className="opacity-25"
            cx="12"
            cy="12"
            r="10"
            stroke="currentColor"
            strokeWidth="4"
          />
          <path
            className="opacity-75"
            fill="currentColor"
            d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
          />
        </svg>
      )}
      <span>{children}</span>
    </button>
  );
}
