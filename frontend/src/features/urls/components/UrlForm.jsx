import React, { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { shortenUrl, clearLastCreated, clearError } from "../urlSlice.js";
import Button from "../../../components/common/Button.jsx";
import Input from "../../../components/common/Input.jsx";
import Alert from "../../../components/common/Alert.jsx";
import { Settings, Link2, Copy, Check, ExternalLink, X, Type, KeyRound, CalendarDays } from "lucide-react";

export default function UrlForm() {
  const dispatch = useDispatch();
  const { loading, error, lastCreated } = useSelector((state) => state.urls);

  const [originalUrl, setOriginalUrl] = useState("");
  const [title, setTitle] = useState("");
  const [customAlias, setCustomAlias] = useState("");
  const [expirationDate, setExpirationDate] = useState("");
  const [password, setPassword] = useState("");

  const [showOptions, setShowOptions] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleShorten = (e) => {
    e.preventDefault();
    if (!originalUrl.trim()) return;

    dispatch(
      shortenUrl({
        originalUrl: originalUrl.trim(),
        customAlias: showOptions ? (customAlias.trim() || null) : null,
        expirationDate: showOptions ? (expirationDate || null) : null,
        title: showOptions ? (title.trim() || null) : null,
        password: showOptions ? (password || null) : null,
      })
    ).then((action) => {
      if (action.type.endsWith("fulfilled")) {
        setOriginalUrl("");
        setTitle("");
        setCustomAlias("");
        setExpirationDate("");
        setPassword("");
        setShowOptions(false);
      }
    });
  };

  const handleCopy = (fullUrl) => {
    navigator.clipboard.writeText(fullUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleToggleOptions = () => {
    if (showOptions) {
      // Clear advanced configurations on close
      setTitle("");
      setCustomAlias("");
      setExpirationDate("");
      setPassword("");
    }
    setShowOptions(!showOptions);
  };

  return (
    <div className="space-y-6">
      {error && (
        <Alert type="error" onClose={() => dispatch(clearError())}>
          {error}
        </Alert>
      )}

      <div className="bg-slate-900/40 border border-slate-900 rounded-3xl p-6 backdrop-blur-sm relative overflow-hidden shadow-2xl">
        <div className="absolute top-0 right-0 h-40 w-40 bg-indigo-500/5 rounded-full blur-3xl -z-10"></div>
        
        <h2 className="text-lg font-semibold text-slate-200 mb-4 flex items-center space-x-2">
          <span>Shorten a URL</span>
        </h2>

        <form onSubmit={handleShorten} className="space-y-5">
          <div className="flex flex-col md:flex-row gap-3 items-end">
            <div className="flex-1 w-full">
              <Input
                type="url"
                required
                placeholder="Paste your long link here (e.g. https://example.com/very-long-path)"
                value={originalUrl}
                onChange={(e) => setOriginalUrl(e.target.value)}
                icon={Link2}
              />
            </div>
            <Button
              type="submit"
              loading={loading}
              className="w-full md:w-auto h-[46px] shrink-0"
            >
              Shorten
            </Button>
          </div>

          <div className="flex items-center">
            <button
              type="button"
              onClick={handleToggleOptions}
              className="text-xs text-indigo-400 hover:text-indigo-300 font-medium flex items-center space-x-1.5 focus:outline-none cursor-pointer select-none"
            >
              <Settings className={`h-3.5 w-3.5 transition-transform duration-300 ${showOptions ? "rotate-90" : ""}`} />
              <span>Advanced Settings (Title, Alias, Expiration, Password)</span>
            </button>
          </div>

          {showOptions && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-slate-900/60 animate-fadeIn">
              <Input
                label="Custom Title"
                placeholder="e.g. Summer Campaign Landing"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                icon={Type}
              />
              
              <Input
                label="Custom Alias"
                placeholder="e.g. promo-link"
                value={customAlias}
                onChange={(e) => setCustomAlias(e.target.value)}
                icon={Link2}
              />

              <Input
                label="Expiration Date"
                type="datetime-local"
                value={expirationDate}
                min={new Date().toISOString().slice(0, 16)}
                onChange={(e) => setExpirationDate(e.target.value)}
                icon={CalendarDays}
              />

              <Input
                label="Access Password"
                type="password"
                placeholder="Set password to lock redirect"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                icon={KeyRound}
              />
            </div>
          )}
        </form>

        {lastCreated && (
          <div className="mt-6 p-4 bg-indigo-500/10 border border-indigo-500/30 rounded-2xl relative animate-fadeIn flex flex-col md:flex-row md:items-center justify-between gap-4">
            <button
              onClick={() => dispatch(clearLastCreated())}
              className="absolute top-2 right-2 text-indigo-400/60 hover:text-indigo-400 focus:outline-none cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
            <div className="space-y-1.5 min-w-0 pr-6">
              <span className="text-[10px] text-indigo-400 font-bold uppercase tracking-wider block">Short Link Created</span>
              {lastCreated.title && (
                <h4 className="text-sm font-semibold text-slate-100 truncate">{lastCreated.title}</h4>
              )}
              <a
                href={lastCreated.shortUrl}
                target="_blank"
                rel="noreferrer"
                className="text-base font-semibold text-indigo-200 hover:underline inline-flex items-center space-x-1.5"
              >
                <span>{lastCreated.shortUrl}</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
              <p className="text-xs text-slate-400 truncate max-w-md">Target: {lastCreated.originalUrl}</p>
              {lastCreated.hasPassword && (
                <span className="inline-flex items-center text-[10px] text-amber-400/90 font-bold uppercase tracking-wider bg-amber-500/10 px-2 py-0.5 rounded-md mt-1">
                  <KeyRound className="h-3 w-3 mr-1" /> Password Protected
                </span>
              )}
            </div>
            <Button
              onClick={() => handleCopy(lastCreated.shortUrl)}
              variant="primary"
              className="shrink-0"
            >
              {copied ? (
                <>
                  <Check className="h-4 w-4" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" />
                  <span>Copy Link</span>
                </>
              )}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
