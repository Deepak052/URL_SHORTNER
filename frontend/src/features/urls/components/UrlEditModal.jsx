import { useState, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { updateUrl } from "../urlSlice.js";
import { useNotification } from "../../../context/useNotification.js";
import Modal from "../../../components/common/Modal.jsx";
import Input from "../../../components/common/Input.jsx";
import Button from "../../../components/common/Button.jsx";
import { apiFetch, toLocalDateTimeInput, getMinLocalDateTime } from "../../../utils/api.js";
import {
  KeyRound,
  Type,
  Link2,
  CalendarDays,
  ShieldAlert,
  Tag,
  Gauge,
  StickyNote,
  X,
  CheckCircle2,
  XCircle,
  Loader2,
} from "lucide-react";

export default function UrlEditModal({ isOpen, onClose, urlItem }) {
  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Edit Shortened Link">
      {isOpen && urlItem && (
        <UrlEditForm key={urlItem.shortCode} urlItem={urlItem} onClose={onClose} />
      )}
    </Modal>
  );
}

function UrlEditForm({ urlItem, onClose }) {
  const dispatch = useDispatch();
  const { showNotification } = useNotification();
  const { user } = useSelector((state) => state.auth);

  const [title, setTitle] = useState(urlItem.title || "");
  const [notes, setNotes] = useState(urlItem.notes || "");
  const [customAlias, setCustomAlias] = useState(urlItem.shortCode || "");
  const [originalUrl, setOriginalUrl] = useState(urlItem.originalUrl || "");
  const [expirationDate, setExpirationDate] = useState(
    toLocalDateTimeInput(urlItem.expirationDate)
  );
  const [maxClicks, setMaxClicks] = useState(
    urlItem.maxClicks ? String(urlItem.maxClicks) : ""
  );
  const [redirectType, setRedirectType] = useState(String(urlItem.redirectType || 302));
  const [tags, setTags] = useState(Array.isArray(urlItem.tags) ? urlItem.tags : []);
  const [tagInput, setTagInput] = useState("");
  const [password, setPassword] = useState("");
  const [clearExistingPassword, setClearExistingPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [validationError, setValidationError] = useState("");
  const [aliasCheck, setAliasCheck] = useState({ alias: "", checking: false, available: null, reason: "" });

  const trimmedAlias = customAlias.trim();
  const shouldCheckAlias = Boolean(user && trimmedAlias && trimmedAlias !== urlItem.shortCode);

  useEffect(() => {
    if (!shouldCheckAlias) return;

    let cancelled = false;
    const timer = setTimeout(async () => {
      setAliasCheck({ alias: trimmedAlias, checking: true, available: null, reason: "" });
      try {
        const { response, data } = await apiFetch(
          `/api/url/check-alias/${encodeURIComponent(trimmedAlias)}?exclude=${encodeURIComponent(urlItem.shortCode)}`
        );
        if (!cancelled && response.ok && data?.success) {
          setAliasCheck({
            alias: trimmedAlias,
            checking: false,
            available: data.data.available,
            reason: data.data.reason,
          });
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
  }, [shouldCheckAlias, trimmedAlias, urlItem.shortCode]);

  const aliasStatus = shouldCheckAlias && aliasCheck.alias === trimmedAlias
    ? aliasCheck
    : { checking: shouldCheckAlias, available: null, reason: "" };

  const handleAddTag = (raw) => {
    const cleaned = raw.trim().toLowerCase().replace(/[^a-z0-9-_ ]/g, "").slice(0, 24);
    if (!cleaned || tags.includes(cleaned) || tags.length >= 10) return;
    setTags((prev) => [...prev, cleaned]);
    setTagInput("");
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!originalUrl.trim()) {
      setValidationError("Destination URL is required.");
      return;
    }

    if (
      user &&
      customAlias.trim() !== urlItem.shortCode &&
      aliasStatus.available === false
    ) {
      setValidationError(aliasStatus.reason || "Custom alias is not available.");
      return;
    }

    setSubmitting(true);
    setValidationError("");

    let passwordPayload = undefined;
    if (clearExistingPassword) {
      passwordPayload = null;
    } else if (password) {
      passwordPayload = password;
    }

    const payload = {
      shortCode: urlItem.shortCode,
      originalUrl: originalUrl.trim(),
    };

    if (user) {
      payload.title = title.trim() || null;
      payload.notes = notes.trim() || null;
      payload.tags = tags;
      payload.maxClicks = maxClicks ? Number(maxClicks) : null;
      payload.redirectType = Number(redirectType);
      payload.expirationDate = expirationDate ? new Date(expirationDate).toISOString() : null;
      if (customAlias.trim() && customAlias.trim() !== urlItem.shortCode) {
        payload.newAlias = customAlias.trim();
      }
      if (passwordPayload !== undefined) {
        payload.password = passwordPayload;
      }
    }

    dispatch(updateUrl(payload))
      .then((action) => {
        setSubmitting(false);
        if (action.type.endsWith("fulfilled")) {
          showNotification("Link updated successfully!", "success");
          onClose();
        } else {
          setValidationError(action.payload || "Failed to update link details.");
        }
      })
      .catch(() => {
        setSubmitting(false);
        setValidationError("An unexpected error occurred.");
      });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
        {validationError && (
          <div className="p-3.5 bg-rose-950/20 border border-rose-900/50 rounded-xl flex items-center space-x-2 text-rose-200 text-xs">
            <ShieldAlert className="h-4 w-4 shrink-0 text-rose-400" />
            <span>{validationError}</span>
          </div>
        )}

        <Input
          label="Destination URL"
          type="url"
          required
          placeholder="https://example.com"
          value={originalUrl}
          onChange={(e) => setOriginalUrl(e.target.value)}
          icon={Link2}
        />

        {user && (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input
                label="Link Title"
                placeholder="e.g. Work Document"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                icon={Type}
              />

              <div className="space-y-1">
                <Input
                  label="Custom Alias"
                  placeholder="custom-slug"
                  value={customAlias}
                  onChange={(e) => setCustomAlias(e.target.value)}
                  icon={Link2}
                />
                {customAlias.trim() !== urlItem?.shortCode && customAlias.trim() && (
                  <div className="text-[10px] font-semibold flex items-center space-x-1 pl-1">
                    {aliasStatus.checking ? (
                      <span className="text-slate-400 inline-flex items-center space-x-1">
                        <Loader2 className="h-3 w-3 animate-spin" />
                        <span>Checking...</span>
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
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input
                label="Expiration Date (Optional)"
                type="datetime-local"
                value={expirationDate}
                min={getMinLocalDateTime()}
                onChange={(e) => setExpirationDate(e.target.value)}
                icon={CalendarDays}
              />

              <Input
                label="Max Click Limit (Optional)"
                type="number"
                min="1"
                placeholder="Unlimited"
                value={maxClicks}
                onChange={(e) => setMaxClicks(e.target.value)}
                icon={Gauge}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="flex flex-col space-y-1.5">
                <label className="block text-xs font-semibold text-slate-400 tracking-wider">
                  Redirect Type
                </label>
                <select
                  value={redirectType}
                  onChange={(e) => setRedirectType(e.target.value)}
                  className="w-full h-[42px] bg-slate-950/60 border border-slate-800 rounded-xl px-3.5 text-sm text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
                >
                  <option value="302">302 — Temporary</option>
                  <option value="301">301 — Permanent</option>
                </select>
              </div>

              <Input
                label="Notes"
                placeholder="Optional memo"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                icon={StickyNote}
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-400 tracking-wider">
                Tags
              </label>
              <div className="flex items-center space-x-2">
                <Input
                  placeholder="Add tag and press Enter"
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === ",") {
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
                        onClick={() => setTags((prev) => prev.filter((t) => t !== tag))}
                        className="hover:text-white cursor-pointer"
                      >
                        <X className="h-2.5 w-2.5" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="pt-3 border-t border-slate-800">
              <Input
                label="Set New Password"
                type="password"
                placeholder={
                  urlItem?.hasPassword
                    ? "•••••••• (Leave blank to keep current)"
                    : "Enter password to lock redirect"
                }
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (e.target.value) setClearExistingPassword(false);
                }}
                icon={KeyRound}
                disabled={clearExistingPassword}
              />

              {urlItem?.hasPassword && (
                <label className="flex items-center space-x-2 mt-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={clearExistingPassword}
                    onChange={(e) => {
                      setClearExistingPassword(e.target.checked);
                      if (e.target.checked) setPassword("");
                    }}
                    className="rounded border-slate-800 bg-slate-950 text-indigo-500 focus:ring-indigo-500/30"
                  />
                  <span className="text-xs font-semibold text-rose-400">
                    Remove access password protection
                  </span>
                </label>
              )}
            </div>
          </>
        )}

        <div className="flex justify-end space-x-2.5 pt-4 border-t border-slate-800 mt-2">
          <Button variant="secondary" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" loading={submitting}>
            Save Changes
          </Button>
        </div>
      </form>
  );
}
