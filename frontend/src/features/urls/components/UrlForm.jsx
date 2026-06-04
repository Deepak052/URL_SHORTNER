import React, { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { shortenUrl, clearLastCreated, clearError } from "../urlSlice.js";
import Button from "../../../components/common/Button.jsx";
import Input from "../../../components/common/Input.jsx";
import Alert from "../../../components/common/Alert.jsx";
import { useNotification } from "../../../context/NotificationContext.jsx";
import { Settings, Link2, Copy, Check, ExternalLink, X, Type, KeyRound, CalendarDays, Lock, Eye } from "lucide-react";
import QRStudioModal from "./QRStudioModal.jsx";

export default function UrlForm({ onLoginPrompt }) {
  const dispatch = useDispatch();
  const { showNotification } = useNotification();
  const { loading, error, lastCreated } = useSelector((state) => state.urls);
  const { user } = useSelector((state) => state.auth);

  const [originalUrl, setOriginalUrl] = useState("");
  const [title, setTitle] = useState("");
  const [customAlias, setCustomAlias] = useState("");
  const [expirationDate, setExpirationDate] = useState("");
  const [password, setPassword] = useState("");

  const [showOptions, setShowOptions] = useState(false);
  const [copied, setCopied] = useState(false);
  const [isQRModalOpen, setIsQRModalOpen] = useState(false);

  const handlePremiumClick = (featureName) => {
    showNotification(
      `⭐ Premium Feature: Please sign in to configure ${featureName}.`,
      "premium",
      "Sign In Now",
      onLoginPrompt
    );
    onLoginPrompt();
  };

  const renderPremiumInput = (label, element, featureName) => {
    if (user) return element;
    return (
      <div 
        onClickCapture={(e) => {
          e.preventDefault();
          e.stopPropagation();
          handlePremiumClick(featureName);
        }}
        className="cursor-pointer"
      >
        <div className="pointer-events-none opacity-60">
          {element}
        </div>
      </div>
    );
  };



  const handleShorten = (e) => {
    e.preventDefault();
    if (!originalUrl.trim()) return;

    // Direct check if an anonymous user bypassed fields and tried to submit premium configurations
    const isPremiumAttempt = customAlias.trim() || expirationDate || title.trim() || password;
    if (!user && isPremiumAttempt) {
      onLoginPrompt();
      return;
    }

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
        showNotification("URL shortened successfully!", "success");
      }
    });
  };

  const handleCopy = (fullUrl) => {
    navigator.clipboard.writeText(fullUrl);
    setCopied(true);
    showNotification("Short URL copied to clipboard!", "success");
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
              {!user && (
                <div 
                  onClick={onLoginPrompt}
                  className="col-span-1 md:col-span-2 p-3 bg-indigo-500/10 border border-indigo-500/20 hover:bg-indigo-500/15 rounded-xl text-center text-xs text-indigo-300 font-bold select-none cursor-pointer transition-all duration-300 flex items-center justify-center space-x-2"
                >
                  <Lock className="h-3.5 w-3.5 animate-pulse text-indigo-400" />
                  <span>⭐ Premium Features: Click any feature below or Sign In to unlock Advanced Settings!</span>
                </div>
              )}

              {renderPremiumInput(
                "Custom Title",
                <Input
                  label="Custom Title"
                  placeholder="e.g. Summer Campaign Landing"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  icon={Type}
                />,
                "Custom Link Titles"
              )}

              {renderPremiumInput(
                "Custom Alias",
                <Input
                  label="Custom Alias"
                  placeholder="e.g. promo-link"
                  value={customAlias}
                  onChange={(e) => setCustomAlias(e.target.value)}
                  icon={Link2}
                />,
                "Custom Short Aliases"
              )}

              {renderPremiumInput(
                "Expiration Date",
                <Input
                  label="Expiration Date"
                  type="datetime-local"
                  value={expirationDate}
                  min={new Date().toISOString().slice(0, 16)}
                  onChange={(e) => setExpirationDate(e.target.value)}
                  icon={CalendarDays}
                />,
                "Link Expiration Dates"
              )}

              {renderPremiumInput(
                "Access Password",
                <Input
                  label="Access Password"
                  type="password"
                  placeholder="Set password to lock redirect"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  icon={KeyRound}
                />,
                "Password Lock Redirects"
              )}
            </div>
          )}
        </form>

        {lastCreated && (
          <div className="mt-6 p-5 bg-indigo-500/10 border border-indigo-500/20 rounded-3xl relative animate-fadeIn flex flex-col sm:flex-row items-center gap-6">
            <button
              onClick={() => dispatch(clearLastCreated())}
              className="absolute top-3 right-3 text-indigo-400/60 hover:text-indigo-400 focus:outline-none cursor-pointer p-1 rounded-lg hover:bg-white/5 transition-all"
            >
              <X className="h-4 w-4" />
            </button>

            {/* QR Code section */}
            <div className="flex flex-col items-center bg-slate-950/80 border border-slate-900 p-3.5 rounded-2xl shrink-0 group relative overflow-hidden">
              <div className="relative h-[110px] w-[110px]">
                <img
                  src={`https://api.qrserver.com/v1/create-qr-code/?size=110x110&color=6366f1&bgcolor=090d16&data=${encodeURIComponent(lastCreated.shortUrl)}`}
                  alt="QR Code"
                  className={`h-full w-full object-contain rounded-lg transition-transform duration-300 ${
                    !user ? "blur-[4px] select-none pointer-events-none" : "group-hover:scale-105"
                  }`}
                />
                {!user && (
                  <div 
                    onClick={() => handlePremiumClick("QR Code Scanning")}
                    className="absolute inset-0 flex items-center justify-center bg-slate-950/40 rounded-lg cursor-pointer"
                  >
                    <Lock className="h-4 w-4 text-indigo-400 animate-pulse" />
                  </div>
                )}
              </div>
              
              {/* Click to preview overlay */}
              <button
                type="button"
                onClick={() => {
                  if (!user) {
                    handlePremiumClick("QR Code Studio");
                  } else {
                    setIsQRModalOpen(true);
                  }
                }}
                className="absolute inset-0 bg-indigo-950/85 backdrop-blur-xs flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300 cursor-pointer"
              >
                {user ? (
                  <>
                    <Eye className="h-5 w-5 text-indigo-200 mb-1" />
                    <span className="text-[8px] font-bold text-indigo-300 uppercase tracking-wider">Preview / Studio</span>
                  </>
                ) : (
                  <>
                    <Lock className="h-5 w-5 text-indigo-400 mb-1" />
                    <span className="text-[8px] font-bold text-indigo-300 uppercase tracking-wider">Sign In to Unlock QR</span>
                  </>
                )}
              </button>

              <div className="flex space-x-3 mt-2 text-[9px] font-bold uppercase tracking-wider">
                <button
                  type="button"
                  onClick={() => {
                    if (!user) {
                      handlePremiumClick("QR Code Studio");
                    } else {
                      setIsQRModalOpen(true);
                    }
                  }}
                  className="text-indigo-400 hover:text-indigo-300 focus:outline-none cursor-pointer flex items-center space-x-0.5"
                >
                  {user ? <Eye className="h-2.5 w-2.5" /> : <Lock className="h-2.5 w-2.5" />}
                  <span>{user ? "Preview" : "Unlock QR"}</span>
                </button>
              </div>
            </div>

            {/* Link details section */}
            <div className="space-y-2 min-w-0 flex-1 text-center sm:text-left pr-6">
              <span className="text-[10px] text-indigo-400 font-bold uppercase tracking-wider block">Short Link Created</span>
              {lastCreated.title && (
                <h4 className="text-sm font-semibold text-slate-100 truncate">{lastCreated.title}</h4>
              )}
              <a
                href={lastCreated.shortUrl}
                target="_blank"
                rel="noreferrer"
                className="text-base font-bold text-indigo-200 hover:underline inline-flex items-center space-x-1.5"
              >
                <span>{lastCreated.shortUrl}</span>
                <ExternalLink className="h-4 w-4 text-indigo-400" />
              </a>
              <p className="text-xs text-slate-400 truncate max-w-sm">Target: {lastCreated.originalUrl}</p>
              
              <div className="flex flex-wrap gap-2 pt-1 justify-center sm:justify-start">
                {lastCreated.hasPassword && (
                  <span className="inline-flex items-center text-[9px] text-amber-400 font-bold uppercase tracking-wider bg-amber-500/10 px-2 py-0.5 rounded">
                    <KeyRound className="h-3 w-3 mr-1" /> Password Protected
                  </span>
                )}
                {lastCreated.expirationDate && (
                  <span className="inline-flex items-center text-[9px] text-indigo-300 font-bold uppercase tracking-wider bg-indigo-500/10 px-2 py-0.5 rounded">
                    <CalendarDays className="h-3 w-3 mr-1" /> Expires soon
                  </span>
                )}
              </div>
            </div>

            {/* Action buttons */}
            <div className="shrink-0 w-full sm:w-auto">
              <Button
                onClick={() => handleCopy(lastCreated.shortUrl)}
                variant="primary"
                className="w-full sm:w-auto h-10 px-5"
              >
                {copied ? (
                  <>
                    <Check className="h-4 w-4 mr-1.5" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4 mr-1.5" />
                    <span>Copy Link</span>
                  </>
                )}
              </Button>
            </div>
          </div>
        )}
      </div>
      
      <QRStudioModal
        isOpen={isQRModalOpen}
        onClose={() => setIsQRModalOpen(false)}
        urlItem={lastCreated}
        onLoginPrompt={onLoginPrompt}
      />
    </div>
  );
}
