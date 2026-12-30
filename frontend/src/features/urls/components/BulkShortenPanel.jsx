import { useState } from "react";
import { useDispatch } from "react-redux";
import { bulkShortenUrls } from "../urlSlice.js";
import { useNotification } from "../../../context/useNotification.js";
import { downloadCsv, displayShortUrl } from "../../../utils/api.js";
import Button from "../../../components/common/Button.jsx";
import Alert from "../../../components/common/Alert.jsx";
import { Layers, Copy, Download, CheckCircle2, XCircle, Lock } from "lucide-react";

export default function BulkShortenPanel({ user, onLoginPrompt }) {
  const dispatch = useDispatch();
  const { showNotification } = useNotification();

  const [rawInput, setRawInput] = useState("");
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const parseLines = (text) => {
    return text
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const parts = line.split(",").map((p) => p.trim());
        return {
          originalUrl: parts[0] || "",
          customAlias: parts[1] || undefined,
          title: parts[2] || undefined,
        };
      });
  };

  const handleBulkSubmit = (e) => {
    e.preventDefault();
    if (!user) {
      onLoginPrompt();
      return;
    }

    const parsed = parseLines(rawInput);
    if (parsed.length === 0) {
      setError("Paste at least one URL (one per line).");
      return;
    }
    if (parsed.length > 25) {
      setError("Maximum 25 URLs per batch.");
      return;
    }

    setError("");
    setLoading(true);
    dispatch(bulkShortenUrls(parsed)).then((action) => {
      setLoading(false);
      if (action.type.endsWith("fulfilled")) {
        setResults(action.payload);
        const ok = action.payload.filter((r) => r.success).length;
        showNotification(`Bulk shortened ${ok} of ${action.payload.length} URLs!`, "success");
      } else {
        setError(action.payload || "Bulk shortening failed.");
      }
    });
  };

  const handleCopyAll = () => {
    if (!results) return;
    const links = results
      .filter((r) => r.success && r.data?.shortUrl)
      .map((r) => r.data.shortUrl)
      .join("\n");
    if (!links) return;
    navigator.clipboard.writeText(links);
    showNotification("All created short URLs copied!", "success");
  };

  const handleExportCsv = () => {
    if (!results) return;
    downloadCsv(
      "trimly-bulk-results.csv",
      ["Status", "Original URL", "Short URL", "Short Code", "Title", "Error"],
      results.map((r) => [
        r.success ? "OK" : "FAILED",
        r.input,
        r.data?.shortUrl || "",
        r.data?.shortCode || "",
        r.data?.title || "",
        r.error || "",
      ])
    );
  };

  if (!user) {
    return (
      <div className="p-6 bg-indigo-500/10 border border-indigo-500/20 rounded-2xl text-center space-y-3">
        <div className="inline-flex p-3 bg-indigo-500/15 rounded-2xl text-indigo-400">
          <Lock className="h-5 w-5" />
        </div>
        <h3 className="text-sm font-bold text-slate-200">Bulk URL Shortener</h3>
        <p className="text-xs text-slate-400 max-w-sm mx-auto">
          Sign in to shorten up to 25 URLs at once with optional custom aliases and titles, then export results as CSV.
        </p>
        <Button variant="primary" onClick={onLoginPrompt} className="mx-auto">
          Sign In to Unlock
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {error && (
        <Alert type="error" onClose={() => setError("")}>
          {error}
        </Alert>
      )}

      <form onSubmit={handleBulkSubmit} className="space-y-3">
        <div>
          <label className="block text-xs font-semibold text-slate-400 mb-1.5">
            One URL per line (optional CSV format:{" "}
            <span className="text-indigo-300 font-mono text-[11px]">url, custom-alias, title</span>)
          </label>
          <textarea
            rows={5}
            value={rawInput}
            onChange={(e) => setRawInput(e.target.value)}
            placeholder={
              "https://example.com/launch-post, launch26, Product Launch\nhttps://github.com/my-org/my-repo\nhttps://docs.example.com/guide, guide, User Guide"
            }
            className="w-full bg-slate-950/60 border border-slate-800 rounded-2xl p-3.5 text-xs font-mono text-slate-200 placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
          />
          <div className="flex justify-between items-center mt-1 text-[10px] text-slate-500">
            <span>{parseLines(rawInput).length} / 25 URLs detected</span>
            {rawInput && (
              <button
                type="button"
                onClick={() => {
                  setRawInput("");
                  setResults(null);
                }}
                className="text-slate-400 hover:text-slate-200 cursor-pointer"
              >
                Clear
              </button>
            )}
          </div>
        </div>

        <Button type="submit" loading={loading} variant="primary" className="w-full h-11">
          <Layers className="h-4 w-4" />
          <span>Shorten Batch</span>
        </Button>
      </form>

      {results && (
        <div className="space-y-3 pt-3 border-t border-slate-800/80 animate-fadeIn">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold text-slate-300">
              Batch Results ({results.filter((r) => r.success).length}/{results.length} succeeded)
            </span>
            <div className="flex items-center space-x-2">
              <Button variant="outline" onClick={handleCopyAll} className="px-3 py-1.5 text-xs h-8">
                <Copy className="h-3.5 w-3.5" />
                <span>Copy All</span>
              </Button>
              <Button variant="outline" onClick={handleExportCsv} className="px-3 py-1.5 text-xs h-8">
                <Download className="h-3.5 w-3.5" />
                <span>CSV</span>
              </Button>
            </div>
          </div>

          <div className="max-h-56 overflow-y-auto space-y-2 pr-1">
            {results.map((row) => (
              <div
                key={row.index}
                className={`p-3 rounded-xl border text-xs flex items-center justify-between gap-3 ${
                  row.success
                    ? "bg-emerald-950/15 border-emerald-900/40"
                    : "bg-rose-950/15 border-rose-900/40"
                }`}
              >
                <div className="flex items-start space-x-2 min-w-0">
                  {row.success ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
                  ) : (
                    <XCircle className="h-4 w-4 text-rose-400 shrink-0 mt-0.5" />
                  )}
                  <div className="min-w-0">
                    <div className="text-slate-200 font-semibold truncate">
                      {row.success ? displayShortUrl(row.data.shortUrl) : row.input}
                    </div>
                    <div className="text-[10px] text-slate-400 truncate">
                      {row.success ? row.data.originalUrl : row.error}
                    </div>
                  </div>
                </div>
                {row.success && (
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(row.data.shortUrl);
                      showNotification("Copied!", "success");
                    }}
                    className="p-1.5 rounded-lg bg-slate-900/80 text-slate-300 hover:text-white cursor-pointer shrink-0"
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
