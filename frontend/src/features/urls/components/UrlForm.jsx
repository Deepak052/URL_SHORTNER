import { useState, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { shortenUrl, clearLastCreated, clearError } from "../urlSlice.js";
import Button from "../../../components/common/Button.jsx";
import Input from "../../../components/common/Input.jsx";
import Alert from "../../../components/common/Alert.jsx";
import { useNotification } from "../../../context/useNotification.js";
import { apiFetch, getMinLocalDateTime, displayShortUrl } from "../../../utils/api.js";
import {
  Settings,
  Link2,
  Copy,
  Check,
  ExternalLink,
  X,
  Type,
  KeyRound,
  CalendarDays,
  Lock,
  Eye,
  Tag,
  Gauge,
  Shuffle,
  CheckCircle2,
  XCircle,
  Loader2,
  Megaphone,
  Layers,
  StickyNote,
} from "lucide-react";
import QRStudioModal from "./QRStudioModal.jsx";
import BulkShortenPanel from "./BulkShortenPanel.jsx";

const ALIAS_WORDS = ["go", "try", "get", "my", "hub", "pro", "app", "now", "top", "fast"];
function generateSuggestedAlias() {
  const word = ALIAS_WORDS[Math.floor(Math.random() * ALIAS_WORDS.length)];
  const suffix = Math.random().toString(36).slice(2, 6);
  return `${word}-${suffix}`;
}
const UTM_PRESETS = [
  { label: "X / Twitter", source: "twitter", medium: "social" },
  { label: "LinkedIn", source: "linkedin", medium: "social" },
  { label: "Instagram", source: "instagram", medium: "social" },
  { label: "Newsletter", source: "newsletter", medium: "email" },
  { label: "YouTube", source: "youtube", medium: "video" },
  { label: "Google Ads", source: "google", medium: "cpc" },
];

export default function UrlForm({ onLoginPrompt }) {
  const dispatch = useDispatch();
  const { showNotification } = useNotification();
  const { loading, error, lastCreated } = useSelector((state) => state.urls);
  const { user } = useSelector((state) => state.auth);

  const [mode, setMode] = useState("single"); // "single" | "bulk"
  const [originalUrl, setOriginalUrl] = useState("");
  const [title, setTitle] = useState("");
  const [notes, setNotes] = useState("");
  const [customAlias, setCustomAlias] = useState("");
  const [expirationDate, setExpirationDate] = useState("");
  const [password, setPassword] = useState("");
  const [maxClicks, setMaxClicks] = useState("");
  const [redirectType, setRedirectType] = useState("302");
  const [tagInput, setTagInput] = useState("");
  const [tags, setTags] = useState([]);

  // UTM builder
  const [showUtm, setShowUtm] = useState(false);
  const [utm, setUtm] = useState({ source: "", medium: "", campaign: "", term: "", content: "" });

  // Live alias availability checker
  const [aliasCheck, setAliasCheck] = useState({ alias: "", checking: false, available: null, reason: "" });

  const [showOptions, setShowOptions] = useState(false);
  const [copied, setCopied] = useState(false);
  const [isQRModalOpen, setIsQRModalOpen] = useState(false);

  const trimmedAlias = customAlias.trim();
  const shouldCheckAlias = Boolean(user && trimmedAlias);

  useEffect(() => {
    if (!shouldCheckAlias) return;

    let cancelled = false;
    const timer = setTimeout(async () => {
      setAliasCheck({ alias: trimmedAlias, checking: true, available: null, reason: "" });
      try {
        const { response, data } = await apiFetch(
          `/api/url/check-alias/${encodeURIComponent(trimmedAlias)}`
        );
        if (!cancelled && response.ok && data?.success) {
          setAliasCheck({
            alias: trimmedAlias,
            checking: false,
            available: data.data.available,
            reason: data.data.reason,
          });
        } else if (!cancelled) {
          setAliasCheck({ alias: trimmedAlias, checking: false, available: null, reason: "" });
        }
      } catch {
        if (!cancelled) {
          setAliasCheck({ alias: trimmedAlias, checking: false, available: null, reason: "" });
        }
      }
    }, 350);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [shouldCheckAlias, trimmedAlias]);

  const aliasStatus = shouldCheckAlias && aliasCheck.alias === trimmedAlias
    ? aliasCheck
    : { checking: shouldCheckAlias, available: null, reason: "" };

  const handleSuggestAlias = () => {
    if (!user) {
      handlePremiumClick("Custom Short Aliases");
      return;
    }
    setCustomAlias(generateSuggestedAlias());
  };

  const handleAddTag = (raw) => {
    const cleaned = raw.trim().toLowerCase().replace(/[^a-z0-9-_ ]/g, "").slice(0, 24);
    if (!cleaned || tags.includes(cleaned) || tags.length >= 10) return;
    setTags((prev) => [...prev, cleaned]);
    setTagInput("");
  };

  const handleRemoveTag = (target) => {
    setTags((prev) => prev.filter((t) => t !== target));
  };

  const handlePremiumClick = (featureName) => {
    showNotification(
      `Premium Feature: Sign in (free) to configure ${featureName}.`,
      "premium",
      "Sign In Now",
      onLoginPrompt
    );
    onLoginPrompt();
  };

  const renderPremiumInput = (element, featureName) => {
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
        <div className="pointer-events-none opacity-60">{element}</div>
      </div>
    );
  };

  const buildUtmPreview = () => {
    if (!originalUrl.trim()) return "";
    const hasUtm = Object.values(utm).some((v) => v.trim());
    if (!hasUtm) return "";
    try {
      const candidate = /^https?:\/\//i.test(originalUrl.trim())
        ? originalUrl.trim()
        : `https://${originalUrl.trim()}`;
      const parsed = new URL(candidate);
      Object.entries(utm).forEach(([k, v]) => {
        if (v.trim()) parsed.searchParams.set(`utm_${k}`, v.trim());
      });
      return parsed.toString();
    } catch {
      return "";
    }
  };

  const utmPreview = showUtm ? buildUtmPreview() : "";

  const resetFormFields = () => {
    setOriginalUrl("");
    setTitle("");
    setNotes("");
    setCustomAlias("");
    setExpirationDate("");
    setPassword("");
    setMaxClicks("");
    setRedirectType("302");
    setTags([]);
    setTagInput("");
    setUtm({ source: "", medium: "", campaign: "", term: "", content: "" });
    setShowUtm(false);
    setAliasCheck({ alias: "", checking: false, available: null, reason: "" });
  };

  const handleShorten = (e) => {
    e.preventDefault();
    if (!originalUrl.trim()) return;

    const hasUtm = Object.values(utm).some((v) => v.trim());
    const isPremiumAttempt =
      customAlias.trim() ||
      expirationDate ||
      title.trim() ||
      notes.trim() ||
      password ||
      maxClicks ||
      tags.length > 0 ||
      redirectType === "301" ||
      hasUtm;

    if (!user && isPremiumAttempt) {
      onLoginPrompt();
      return;
    }

    if (aliasStatus.available === false && customAlias.trim()) {
      showNotification(aliasStatus.reason || "Please choose an available custom alias.", "warning");
      return;
    }

    dispatch(
      shortenUrl({
        originalUrl: originalUrl.trim(),
        customAlias: showOptions ? customAlias.trim() || null : null,
        expirationDate: showOptions && expirationDate ? new Date(expirationDate).toISOString() : null,
        title: showOptions ? title.trim() || null : null,
        notes: showOptions ? notes.trim() || null : null,
        tags: showOptions ? tags : [],
        maxClicks: showOptions && maxClicks ? Number(maxClicks) : null,
        redirectType: showOptions ? Number(redirectType) : 302,
        utm: showOptions && hasUtm ? utm : null,
        password: showOptions ? password || null : null,
      })
    ).then((action) => {
      if (action.type.endsWith("fulfilled")) {
        resetFormFields();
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
      setTitle("");
      setNotes("");
      setCustomAlias("");
      setExpirationDate("");
      setPassword("");
      setMaxClicks("");
      setRedirectType("302");
      setTags([]);
      setTagInput("");
      setUtm({ source: "", medium: "", campaign: "", term: "", content: "" });
      setShowUtm(false);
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
        <div className="absolute top-0 right-0 h-40 w-40 bg-indigo-500/5 rounded-full blur-3xl -z-10" />

        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <h2 className="text-lg font-semibold text-slate-200 flex items-center space-x-2">
            <span>{mode === "single" ? "Shorten a URL" : "Bulk URL Shortener"}</span>
          </h2>

          <div className="flex bg-slate-950/70 p-1 rounded-xl border border-slate-800/80 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setMode("single")}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer flex items-center space-x-1.5 ${
                mode === "single"
                  ? "bg-indigo-500 text-white shadow-md shadow-indigo-500/20"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              <Link2 className="h-3.5 w-3.5" />
              <span>Single</span>
            </button>
            <button
              type="button"
              onClick={() => setMode("bulk")}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer flex items-center space-x-1.5 ${
                mode === "bulk"
                  ? "bg-indigo-500 text-white shadow-md shadow-indigo-500/20"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              <Layers className="h-3.5 w-3.5" />
              <span>Bulk</span>
            </button>
          </div>
        </div>

        {mode === "bulk" ? (
          <BulkShortenPanel user={user} onLoginPrompt={onLoginPrompt} />
        ) : (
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

            <div className="flex items-center justify-between flex-wrap gap-2">
              <button
                type="button"
                onClick={handleToggleOptions}
                className="text-xs text-indigo-400 hover:text-indigo-300 font-medium flex items-center space-x-1.5 focus:outline-none cursor-pointer select-none"
              >
                <Settings
                  className={`h-3.5 w-3.5 transition-transform duration-300 ${
                    showOptions ? "rotate-90" : ""
                  }`}
                />
                <span>
                  Custom & Advanced Options (Alias, Tags, UTM, Click Limit, Expiration, Password)
                </span>
              </button>
            </div>

            {showOptions && (
              <div className="space-y-4 pt-4 border-t border-slate-900/60 animate-fadeIn">
                {!user && (
                  <div
                    onClick={onLoginPrompt}
                    className="p-3 bg-indigo-500/10 border border-indigo-500/20 hover:bg-indigo-500/15 rounded-xl text-center text-xs text-indigo-300 font-bold select-none cursor-pointer transition-all flex items-center justify-center space-x-2"
                  >
                    <Lock className="h-3.5 w-3.5 animate-pulse text-indigo-400" />
                    <span>Free Account Features: Sign In to unlock Custom & Advanced Options</span>
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {renderPremiumInput(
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
                    <div className="space-y-1">
                      <div className="flex items-end space-x-2">
                        <Input
                          label="Custom Alias"
                          placeholder="e.g. promo-link"
                          value={customAlias}
                          onChange={(e) => setCustomAlias(e.target.value)}
                          icon={Link2}
                        />
                        <button
                          type="button"
                          onClick={handleSuggestAlias}
                          className="h-[42px] px-3 rounded-xl bg-slate-950/60 border border-slate-800 text-slate-400 hover:text-indigo-400 hover:border-indigo-500/40 transition-all cursor-pointer shrink-0"
                          title="Suggest random alias"
                        >
                          <Shuffle className="h-4 w-4" />
                        </button>
                      </div>
                      {customAlias.trim() && (
                        <div className="text-[10px] font-semibold flex items-center space-x-1 pl-1">
                          {aliasStatus.checking ? (
                            <span className="text-slate-400 inline-flex items-center space-x-1">
                              <Loader2 className="h-3 w-3 animate-spin" />
                              <span>Checking availability...</span>
                            </span>
                          ) : aliasStatus.available === true ? (
                            <span className="text-emerald-400 inline-flex items-center space-x-1">
                              <CheckCircle2 className="h-3 w-3" />
                              <span>{aliasStatus.reason}</span>
                            </span>
                          ) : aliasStatus.available === false ? (
                            <span className="text-rose-400 inline-flex items-center space-x-1">
                              <XCircle className="h-3 w-3" />
                              <span>{aliasStatus.reason}</span>
                            </span>
                          ) : null}
                        </div>
                      )}
                    </div>,
                    "Custom Short Aliases"
                  )}

                  {renderPremiumInput(
                    <Input
                      label="Expiration Date"
                      type="datetime-local"
                      value={expirationDate}
                      min={getMinLocalDateTime()}
                      onChange={(e) => setExpirationDate(e.target.value)}
                      icon={CalendarDays}
                    />,
                    "Link Expiration Dates"
                  )}

                  {renderPremiumInput(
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

                  {renderPremiumInput(
                    <Input
                      label="Max Click Limit (Self-destruct)"
                      type="number"
                      min="1"
                      placeholder="e.g. 100 clicks"
                      value={maxClicks}
                      onChange={(e) => setMaxClicks(e.target.value)}
                      icon={Gauge}
                    />,
                    "Click Limits"
                  )}

                  {renderPremiumInput(
                    <div className="flex flex-col space-y-1.5">
                      <label className="block text-xs font-semibold text-slate-400 tracking-wider">
                        Redirect Type
                      </label>
                      <select
                        value={redirectType}
                        onChange={(e) => setRedirectType(e.target.value)}
                        className="w-full h-[42px] bg-slate-950/60 border border-slate-800 rounded-xl px-3.5 text-sm text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
                      >
                        <option value="302">302 — Temporary (Recommended)</option>
                        <option value="301">301 — Permanent (SEO)</option>
                      </select>
                    </div>,
                    "Redirect Type"
                  )}
                </div>

                {/* Tags & Notes */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {renderPremiumInput(
                    <div className="flex flex-col space-y-1.5">
                      <label className="block text-xs font-semibold text-slate-400 tracking-wider">
                        Tags (press Enter or comma)
                      </label>
                      <div className="flex items-center space-x-2">
                        <Input
                          placeholder="marketing, launch, social"
                          value={tagInput}
                          onChange={(e) => {
                            const val = e.target.value;
                            if (val.endsWith(",")) {
                              handleAddTag(val.slice(0, -1));
                            } else {
                              setTagInput(val);
                            }
                          }}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              handleAddTag(tagInput);
                            }
                          }}
                          icon={Tag}
                        />
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => handleAddTag(tagInput)}
                          className="h-[42px] px-3 text-xs shrink-0"
                        >
                          Add
                        </Button>
                      </div>
                      {tags.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {tags.map((tag) => (
                            <span
                              key={tag}
                              className="inline-flex items-center space-x-1 bg-indigo-500/15 text-indigo-300 border border-indigo-500/30 text-[10px] font-bold px-2 py-0.5 rounded-full"
                            >
                              <span>#{tag}</span>
                              <button
                                type="button"
                                onClick={() => handleRemoveTag(tag)}
                                className="hover:text-white cursor-pointer"
                              >
                                <X className="h-2.5 w-2.5" />
                              </button>
                            </span>
                          ))}
                        </div>
                      )}
                    </div>,
                    "Link Tags"
                  )}

                  {renderPremiumInput(
                    <Input
                      label="Notes (Optional)"
                      placeholder="Short memo about where this link is shared"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      icon={StickyNote}
                    />,
                    "Link Notes"
                  )}
                </div>

                {/* UTM Campaign Builder */}
                {renderPremiumInput(
                  <div className="border border-slate-800/80 rounded-2xl p-4 bg-slate-950/30 space-y-3">
                    <button
                      type="button"
                      onClick={() => setShowUtm(!showUtm)}
                      className="w-full flex items-center justify-between text-xs font-bold text-indigo-300 cursor-pointer"
                    >
                      <span className="inline-flex items-center space-x-2">
                        <Megaphone className="h-4 w-4 text-indigo-400" />
                        <span>UTM Campaign Builder</span>
                      </span>
                      <span className="text-[10px] text-slate-500 uppercase">
                        {showUtm ? "Hide" : "Expand"}
                      </span>
                    </button>

                    {showUtm && (
                      <div className="space-y-3 pt-2 border-t border-slate-800/60 animate-fadeIn">
                        <div className="flex flex-wrap gap-1.5">
                          {UTM_PRESETS.map((preset) => (
                            <button
                              key={preset.label}
                              type="button"
                              onClick={() =>
                                setUtm((prev) => ({
                                  ...prev,
                                  source: preset.source,
                                  medium: preset.medium,
                                }))
                              }
                              className="text-[10px] font-semibold px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 hover:border-indigo-500/40 hover:text-indigo-300 cursor-pointer transition-colors"
                            >
                              {preset.label}
                            </button>
                          ))}
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                          <Input
                            label="utm_source"
                            placeholder="newsletter"
                            value={utm.source}
                            onChange={(e) => setUtm({ ...utm, source: e.target.value })}
                          />
                          <Input
                            label="utm_medium"
                            placeholder="email"
                            value={utm.medium}
                            onChange={(e) => setUtm({ ...utm, medium: e.target.value })}
                          />
                          <Input
                            label="utm_campaign"
                            placeholder="summer_sale"
                            value={utm.campaign}
                            onChange={(e) => setUtm({ ...utm, campaign: e.target.value })}
                          />
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <Input
                            label="utm_term (optional)"
                            placeholder="keyword"
                            value={utm.term}
                            onChange={(e) => setUtm({ ...utm, term: e.target.value })}
                          />
                          <Input
                            label="utm_content (optional)"
                            placeholder="cta_button"
                            value={utm.content}
                            onChange={(e) => setUtm({ ...utm, content: e.target.value })}
                          />
                        </div>

                        {utmPreview && (
                          <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-[11px] text-slate-300 break-all">
                            <span className="text-[9px] font-bold uppercase text-indigo-400 block mb-0.5">
                              Final Tagged URL Preview
                            </span>
                            {utmPreview}
                          </div>
                        )}
                      </div>
                    )}
                  </div>,
                  "UTM Campaign Builder"
                )}
              </div>
            )}
          </form>
        )}

        {lastCreated && mode === "single" && (
          <div className="mt-6 p-5 bg-indigo-500/10 border border-indigo-500/20 rounded-3xl relative animate-fadeIn flex flex-col sm:flex-row items-center gap-6">
            <button
              onClick={() => dispatch(clearLastCreated())}
              className="absolute top-3 right-3 text-indigo-400/60 hover:text-indigo-400 focus:outline-none cursor-pointer p-1 rounded-lg hover:bg-white/5 transition-all"
              aria-label="Dismiss"
            >
              <X className="h-4 w-4" />
            </button>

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
                    <span className="text-[8px] font-bold text-indigo-300 uppercase tracking-wider">
                      Preview / Studio
                    </span>
                  </>
                ) : (
                  <>
                    <Lock className="h-5 w-5 text-indigo-400 mb-1" />
                    <span className="text-[8px] font-bold text-indigo-300 uppercase tracking-wider">
                      Sign In to Unlock QR
                    </span>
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
                  <span>{user ? "Studio" : "Unlock QR"}</span>
                </button>
              </div>
            </div>

            <div className="space-y-2 min-w-0 flex-1 text-center sm:text-left pr-6">
              <span className="text-[10px] text-indigo-400 font-bold uppercase tracking-wider block">
                Short Link Created
              </span>
              {lastCreated.title && (
                <h4 className="text-sm font-semibold text-slate-100 truncate">
                  {lastCreated.title}
                </h4>
              )}
              <a
                href={lastCreated.shortUrl}
                target="_blank"
                rel="noreferrer"
                className="text-base font-bold text-indigo-200 hover:underline inline-flex items-center space-x-1.5 break-all"
              >
                <span>{displayShortUrl(lastCreated.shortUrl)}</span>
                <ExternalLink className="h-4 w-4 text-indigo-400 shrink-0" />
              </a>
              <p className="text-xs text-slate-400 truncate max-w-sm">
                Target: {lastCreated.originalUrl}
              </p>

              <div className="flex flex-wrap gap-2 pt-1 justify-center sm:justify-start">
                {lastCreated.hasPassword && (
                  <span className="inline-flex items-center text-[9px] text-amber-400 font-bold uppercase tracking-wider bg-amber-500/10 px-2 py-0.5 rounded">
                    <KeyRound className="h-3 w-3 mr-1" /> Password Protected
                  </span>
                )}
                {lastCreated.expirationDate && (
                  <span className="inline-flex items-center text-[9px] text-indigo-300 font-bold uppercase tracking-wider bg-indigo-500/10 px-2 py-0.5 rounded">
                    <CalendarDays className="h-3 w-3 mr-1" /> Expires{" "}
                    {new Date(lastCreated.expirationDate).toLocaleDateString()}
                  </span>
                )}
                {lastCreated.maxClicks && (
                  <span className="inline-flex items-center text-[9px] text-purple-300 font-bold uppercase tracking-wider bg-purple-500/10 px-2 py-0.5 rounded">
                    <Gauge className="h-3 w-3 mr-1" /> Limit: {lastCreated.maxClicks} clicks
                  </span>
                )}
              </div>
            </div>

            <div className="shrink-0 w-full sm:w-auto">
              <Button
                onClick={() => handleCopy(lastCreated.shortUrl)}
                variant="primary"
                className="w-full sm:w-auto h-10 px-5"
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
