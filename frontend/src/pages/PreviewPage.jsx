import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import Button from "../components/common/Button.jsx";
import { apiFetch } from "../utils/api.js";
import {
  ShieldCheck,
  ShieldAlert,
  ExternalLink,
  Lock,
  Home,
  Tag,
  CalendarDays,
  Gauge,
  Link2,
} from "lucide-react";

export default function PreviewPage() {
  const { shortCode } = useParams();
  const [result, setResult] = useState({ shortCode: null, data: null, error: "" });

  useEffect(() => {
    let cancelled = false;

    apiFetch(`/api/url/preview/${encodeURIComponent(shortCode)}`)
      .then(({ response, data: res }) => {
        if (cancelled) return;
        if (!response.ok || !res?.success) {
          setResult({
            shortCode,
            data: null,
            error: res?.message || "Link preview unavailable.",
          });
        } else {
          setResult({ shortCode, data: res.data, error: "" });
        }
      })
      .catch(() => {
        if (!cancelled) {
          setResult({
            shortCode,
            data: null,
            error: "Could not reach the server to inspect this link.",
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [shortCode]);

  const loading = result.shortCode !== shortCode;
  const data = loading ? null : result.data;
  const error = loading ? "" : result.error;

  const unavailable = data && (!data.isActive || data.isExpired || data.isLimitReached);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans antialiased flex flex-col items-center justify-center p-4 relative overflow-hidden">
      <div className="absolute top-1/4 left-1/4 h-72 w-72 bg-indigo-500/10 rounded-full blur-3xl -z-10" />
      <div className="absolute bottom-1/4 right-1/4 h-80 w-80 bg-emerald-500/5 rounded-full blur-3xl -z-10" />

      <div className="w-full max-w-lg bg-slate-900/50 border border-slate-800/80 rounded-3xl p-8 backdrop-blur-md shadow-2xl space-y-6">
        <div className="flex items-center space-x-3">
          <div className="p-3 bg-gradient-to-tr from-indigo-500 via-purple-500 to-pink-500 rounded-2xl text-white">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <div>
            <span className="text-[10px] font-bold uppercase tracking-widest text-indigo-400">
              Safe Link Inspector
            </span>
            <h1 className="text-xl font-extrabold text-slate-100">/{shortCode}</h1>
          </div>
        </div>

        {loading && (
          <div className="py-10 flex flex-col items-center space-y-3">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-500" />
            <p className="text-xs text-slate-500">Inspecting destination safely...</p>
          </div>
        )}

        {!loading && error && (
          <div className="p-4 rounded-2xl bg-rose-950/30 border border-rose-900/50 text-rose-200 text-sm flex items-center space-x-2.5">
            <ShieldAlert className="h-5 w-5 text-rose-400 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {!loading && data && (
          <div className="space-y-4">
            {data.title && (
              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Link Title
                </div>
                <div className="text-base font-bold text-slate-100 mt-0.5">{data.title}</div>
              </div>
            )}

            <div className="p-4 rounded-2xl bg-slate-950/70 border border-slate-800/80 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Destination
                </span>
                {data.hasPassword ? (
                  <span className="inline-flex items-center text-[10px] font-bold text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded-full">
                    <Lock className="h-3 w-3 mr-1" /> Password Protected
                  </span>
                ) : data.isHttps ? (
                  <span className="inline-flex items-center text-[10px] font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full">
                    <ShieldCheck className="h-3 w-3 mr-1" /> HTTPS Encrypted
                  </span>
                ) : (
                  <span className="inline-flex items-center text-[10px] font-bold text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded-full">
                    <ShieldAlert className="h-3 w-3 mr-1" /> HTTP (Unencrypted)
                  </span>
                )}
              </div>

              {data.hasPassword ? (
                <p className="text-xs text-slate-400">
                  Destination URL is hidden because this link is password protected.
                </p>
              ) : (
                <>
                  <p className="text-sm font-semibold text-indigo-300 break-all">
                    {data.originalUrl}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Domain: <span className="text-slate-300 font-medium">{data.destinationDomain}</span>
                  </p>
                </>
              )}
            </div>

            {data.notes && (
              <p className="text-xs text-slate-400 bg-slate-950/40 border border-slate-800/60 p-3 rounded-xl">
                {data.notes}
              </p>
            )}

            <div className="flex flex-wrap gap-2 text-[11px] font-semibold">
              <span
                className={`px-2.5 py-1 rounded-lg ${
                  unavailable
                    ? "bg-rose-500/10 text-rose-400"
                    : "bg-emerald-500/10 text-emerald-400"
                }`}
              >
                {data.isExpired
                  ? "Expired"
                  : data.isLimitReached
                  ? "Click Limit Reached"
                  : data.isActive
                  ? "Active"
                  : "Inactive"}
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-slate-800/80 text-slate-300">
                HTTP {data.redirectType} Redirect
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-slate-800/80 text-slate-300 inline-flex items-center">
                <Gauge className="h-3 w-3 mr-1 text-indigo-400" />
                {data.hitCount}
                {data.maxClicks ? ` / ${data.maxClicks}` : ""} clicks
              </span>
              {data.expirationDate && (
                <span className="px-2.5 py-1 rounded-lg bg-slate-800/80 text-slate-300 inline-flex items-center">
                  <CalendarDays className="h-3 w-3 mr-1 text-amber-400" />
                  Expires {new Date(data.expirationDate).toLocaleDateString()}
                </span>
              )}
            </div>

            {data.tags?.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {data.tags.map((tag) => (
                  <span
                    key={tag}
                    className="inline-flex items-center text-[10px] font-semibold bg-indigo-500/10 text-indigo-300 border border-indigo-500/20 px-2 py-0.5 rounded-full"
                  >
                    <Tag className="h-2.5 w-2.5 mr-1" />
                    {tag}
                  </span>
                ))}
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              {!unavailable && (
                <a
                  href={data.shortUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="flex-1"
                >
                  <Button variant="primary" className="w-full h-11">
                    <span>{data.hasPassword ? "Continue to Unlock" : "Proceed to Destination"}</span>
                    <ExternalLink className="h-4 w-4" />
                  </Button>
                </a>
              )}
              <Link to="/" className={unavailable ? "w-full" : ""}>
                <Button variant="outline" className="w-full h-11">
                  <Home className="h-4 w-4" />
                  <span>Dashboard</span>
                </Button>
              </Link>
            </div>
          </div>
        )}

        <div className="pt-4 border-t border-slate-800/80 flex justify-center items-center space-x-2 text-[10px] text-slate-600 font-bold uppercase tracking-wider">
          <Link2 className="h-3.5 w-3.5" />
          <span>Inspecting never counts as a click</span>
        </div>
      </div>
    </div>
  );
}
