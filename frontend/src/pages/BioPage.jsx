import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { apiFetch } from "../utils/api.js";
import { ExternalLink, Lock, Link2, Eye, Sparkles } from "lucide-react";

const THEME_STYLES = {
  indigo: {
    orb: "bg-indigo-500/15",
    badge: "from-indigo-500 via-purple-500 to-pink-500",
    cardHover: "hover:border-indigo-500/50 hover:bg-indigo-950/20",
    accent: "text-indigo-400",
  },
  emerald: {
    orb: "bg-emerald-500/15",
    badge: "from-emerald-500 to-teal-500",
    cardHover: "hover:border-emerald-500/50 hover:bg-emerald-950/20",
    accent: "text-emerald-400",
  },
  rose: {
    orb: "bg-rose-500/15",
    badge: "from-rose-500 to-pink-500",
    cardHover: "hover:border-rose-500/50 hover:bg-rose-950/20",
    accent: "text-rose-400",
  },
  amber: {
    orb: "bg-amber-500/15",
    badge: "from-amber-500 to-orange-500",
    cardHover: "hover:border-amber-500/50 hover:bg-amber-950/20",
    accent: "text-amber-400",
  },
  sky: {
    orb: "bg-sky-500/15",
    badge: "from-sky-500 to-indigo-500",
    cardHover: "hover:border-sky-500/50 hover:bg-sky-950/20",
    accent: "text-sky-400",
  },
};

export default function BioPage() {
  const { slug } = useParams();
  const [result, setResult] = useState({ slug: null, page: null, error: "" });

  useEffect(() => {
    let cancelled = false;

    apiFetch(`/api/collections/public/${encodeURIComponent(slug)}`)
      .then(({ response, data }) => {
        if (cancelled) return;
        if (!response.ok || !data?.success) {
          setResult({ slug, page: null, error: data?.message || "Bio page not found." });
        } else {
          setResult({ slug, page: data.data, error: "" });
        }
      })
      .catch(() => {
        if (!cancelled) {
          setResult({ slug, page: null, error: "Could not load bio page." });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [slug]);

  const loading = result.slug !== slug;
  const page = loading ? null : result.page;
  const error = loading ? "" : result.error;

  const theme = THEME_STYLES[page?.theme] || THEME_STYLES.indigo;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans antialiased flex flex-col items-center py-14 px-4 relative overflow-hidden">
      <div className={`absolute top-12 left-1/2 -translate-x-1/2 h-80 w-80 ${theme.orb} rounded-full blur-3xl -z-10`} />

      <div className="w-full max-w-md space-y-6">
        {loading && (
          <div className="py-20 flex flex-col items-center space-y-3">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-500" />
            <p className="text-xs text-slate-500">Loading bio page...</p>
          </div>
        )}

        {!loading && error && (
          <div className="bg-slate-900/50 border border-slate-800 rounded-3xl p-8 text-center space-y-4">
            <h1 className="text-lg font-bold text-slate-100">Bio Page Unavailable</h1>
            <p className="text-xs text-slate-400">{error}</p>
            <Link
              to="/"
              className="inline-block text-xs font-bold text-indigo-400 hover:text-indigo-300"
            >
              Create your own on Trimly →
            </Link>
          </div>
        )}

        {!loading && page && (
          <>
            <div className="text-center space-y-3">
              <div
                className={`mx-auto h-16 w-16 rounded-2xl bg-gradient-to-tr ${theme.badge} flex items-center justify-center shadow-xl`}
              >
                <Sparkles className="h-7 w-7 text-white" />
              </div>
              <h1 className="text-2xl font-extrabold text-white">{page.title}</h1>
              {page.bio && (
                <p className="text-sm text-slate-400 max-w-sm mx-auto leading-relaxed">
                  {page.bio}
                </p>
              )}
              <div className="inline-flex items-center space-x-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-500 bg-slate-900/70 border border-slate-800 px-3 py-1 rounded-full">
                <Eye className="h-3 w-3" />
                <span>{page.views} views</span>
              </div>
            </div>

            <div className="space-y-3 pt-2">
              {page.links.length === 0 ? (
                <div className="text-center text-xs text-slate-500 py-8 border border-dashed border-slate-800 rounded-2xl">
                  No active links added to this page yet.
                </div>
              ) : (
                page.links.map((link) => (
                  <a
                    key={link.id}
                    href={link.shortUrl}
                    target="_blank"
                    rel="noreferrer"
                    className={`flex items-center justify-between p-4 bg-slate-900/60 border border-slate-800 rounded-2xl transition-all duration-200 ${theme.cardHover} group`}
                  >
                    <div className="min-w-0 pr-3">
                      <div className="text-sm font-bold text-slate-100 truncate flex items-center space-x-2">
                        <span>{link.title}</span>
                        {link.hasPassword && <Lock className="h-3.5 w-3.5 text-amber-400 shrink-0" />}
                      </div>
                      <div className={`text-[11px] font-medium truncate mt-0.5 ${theme.accent}`}>
                        /{link.shortCode}
                      </div>
                    </div>
                    <ExternalLink className="h-4 w-4 text-slate-500 group-hover:text-white transition-colors shrink-0" />
                  </a>
                ))
              )}
            </div>
          </>
        )}

        <div className="pt-8 text-center">
          <Link
            to="/"
            className="inline-flex items-center space-x-1.5 text-[11px] font-bold text-slate-500 hover:text-indigo-400 transition-colors"
          >
            <Link2 className="h-3.5 w-3.5" />
            <span>Powered by Trimly</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
