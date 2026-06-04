import React, { useState, useEffect } from "react";
import { useDispatch } from "react-redux";
import { updateUrl } from "../urlSlice.js";
import Modal from "../../../components/common/Modal.jsx";
import Input from "../../../components/common/Input.jsx";
import Button from "../../../components/common/Button.jsx";
import { KeyRound, Type, Link2, CalendarDays, ShieldAlert } from "lucide-react";

export default function UrlEditModal({ isOpen, onClose, urlItem }) {
  const dispatch = useDispatch();
  const [title, setTitle] = useState("");
  const [originalUrl, setOriginalUrl] = useState("");
  const [expirationDate, setExpirationDate] = useState("");
  const [password, setPassword] = useState("");
  const [clearExistingPassword, setClearExistingPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [validationError, setValidationError] = useState("");

  useEffect(() => {
    if (urlItem && isOpen) {
      setTitle(urlItem.title || "");
      setOriginalUrl(urlItem.originalUrl || "");
      setExpirationDate(
        urlItem.expirationDate
          ? new Date(urlItem.expirationDate).toISOString().slice(0, 16)
          : ""
      );
      setPassword("");
      setClearExistingPassword(false);
      setValidationError("");
    }
  }, [urlItem, isOpen]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!originalUrl.trim()) {
      setValidationError("Destination URL is required.");
      return;
    }

    setSubmitting(true);
    setValidationError("");

    // Determine password payload
    let passwordPayload = undefined;
    if (clearExistingPassword) {
      passwordPayload = null; // null clears password in updateUrlService
    } else if (password) {
      passwordPayload = password; // updates password
    }

    dispatch(
      updateUrl({
        shortCode: urlItem.shortCode,
        originalUrl: originalUrl.trim(),
        title: title.trim() || null,
        expirationDate: expirationDate || null,
        password: passwordPayload,
      })
    )
      .then((action) => {
        setSubmitting(false);
        if (action.type.endsWith("fulfilled")) {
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
    <Modal isOpen={isOpen} onClose={onClose} title="Edit Shortened Link">
      <form onSubmit={handleSubmit} className="space-y-4">
        {validationError && (
          <div className="p-3.5 bg-rose-950/20 border border-rose-900/50 rounded-xl flex items-center space-x-2 text-rose-200 text-xs">
            <ShieldAlert className="h-4 w-4 shrink-0 text-rose-400" />
            <span>{validationError}</span>
          </div>
        )}

        <Input
          label="Link Title"
          placeholder="e.g. Work Document"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          icon={Type}
        />

        <Input
          label="Destination URL"
          type="url"
          required
          placeholder="https://example.com"
          value={originalUrl}
          onChange={(e) => setOriginalUrl(e.target.value)}
          icon={Link2}
        />

        <Input
          label="Expiration Date (Optional)"
          type="datetime-local"
          value={expirationDate}
          min={new Date().toISOString().slice(0, 16)}
          onChange={(e) => setExpirationDate(e.target.value)}
          icon={CalendarDays}
        />

        <div className="pt-2 border-t border-slate-800">
          <Input
            label="Set New Password"
            type="password"
            placeholder={
              urlItem?.hasPassword
                ? "•••••••• (Password set - enter new to change)"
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
              <span className="text-xs font-semibold text-rose-400">Remove access password protection</span>
            </label>
          )}
        </div>

        <div className="flex justify-end space-x-2.5 pt-4 border-t border-slate-800 mt-2">
          <Button variant="secondary" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" loading={submitting}>
            Save Changes
          </Button>
        </div>
      </form>
    </Modal>
  );
}
