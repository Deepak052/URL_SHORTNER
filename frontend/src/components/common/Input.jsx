import React, { useState } from "react";
import { Eye, EyeOff } from "lucide-react";

export default function Input({
  label,
  type = "text",
  placeholder,
  value,
  onChange,
  required = false,
  className = "",
  error = "",
  helperText = "",
  icon: Icon,
  ...props
}) {
  const [showPassword, setShowPassword] = useState(false);
  const isPassword = type === "password";

  const handleTogglePassword = () => {
    setShowPassword(!showPassword);
  };

  const currentType = isPassword ? (showPassword ? "text" : "password") : type;

  return (
    <div className={`w-full flex flex-col space-y-1.5 ${className}`}>
      {label && (
        <label className="block text-xs font-semibold text-slate-400 tracking-wider">
          {label} {required && <span className="text-rose-500">*</span>}
        </label>
      )}
      <div className="relative flex items-center">
        {Icon && (
          <div className="absolute left-3.5 text-slate-500">
            <Icon className="h-4 w-4" />
          </div>
        )}
        <input
          type={currentType}
          placeholder={placeholder}
          value={value}
          onChange={onChange}
          required={required}
          className={`w-full bg-slate-950/60 border ${
            error
              ? "border-rose-500/50 focus:ring-rose-500/30 focus:border-rose-500"
              : "border-slate-800 focus:ring-indigo-500/30 focus:border-indigo-500"
          } rounded-xl py-2.5 ${Icon ? "pl-10" : "px-3.5"} ${
            isPassword ? "pr-10" : "pr-3.5"
          } focus:outline-none focus:ring-2 text-sm text-slate-200 placeholder:text-slate-600 transition-all`}
          {...props}
        />
        {isPassword && value && (
          <button
            type="button"
            onClick={handleTogglePassword}
            className="absolute right-3 text-slate-500 hover:text-slate-300 focus:outline-none cursor-pointer"
          >
            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        )}
      </div>
      {error && <span className="text-xs text-rose-400">{error}</span>}
      {!error && helperText && <span className="text-[10px] text-slate-500">{helperText}</span>}
    </div>
  );
}
