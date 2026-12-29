import { useSearchParams, Link } from "react-router-dom";
import Button from "../components/common/Button.jsx";
import { AlertTriangle, Home, Link2Off, CalendarDays, Gauge } from "lucide-react";

export default function InactivePage() {
  const [searchParams] = useSearchParams();
  const code = searchParams.get("code") || "";
  const isExpired = searchParams.get("expired") === "true";
  const isLimitReached = searchParams.get("limit") === "true";

  let title = "Link Inactive or Not Found";
  let description = code
    ? `The shortened link /${code} may have been temporarily deactivated, deleted, or never existed.`
    : "The page or shortened link you are looking for does not exist.";
  let gradient = "bg-gradient-to-tr from-rose-500 to-red-600";
  let icon = <Link2Off className="h-6 w-6" />;

  if (isExpired) {
    title = "Link Has Expired";
    description = `The shortened link /${code} has passed its expiration date and is no longer active.`;
    gradient = "bg-gradient-to-tr from-amber-500 to-orange-600";
    icon = <CalendarDays className="h-6 w-6" />;
  } else if (isLimitReached) {
    title = "Click Limit Reached";
    description = `The shortened link /${code} has reached its maximum allowed clicks and is now closed.`;
    gradient = "bg-gradient-to-tr from-purple-500 to-indigo-600";
    icon = <Gauge className="h-6 w-6" />;
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans antialiased flex flex-col items-center justify-center p-4 relative overflow-hidden">
      <div className="absolute top-1/4 left-1/3 h-80 w-80 bg-rose-500/5 rounded-full blur-3xl -z-10 animate-pulse" />
      <div className="absolute bottom-1/4 right-1/3 h-80 w-80 bg-indigo-500/5 rounded-full blur-3xl -z-10" />

      <div className="w-full max-w-md bg-slate-900/40 border border-slate-900 rounded-3xl p-8 backdrop-blur-md shadow-2xl relative text-center">
        <div className="absolute top-0 right-0 h-28 w-28 bg-rose-500/5 rounded-full blur-2xl -z-10" />

        <div className="flex flex-col items-center space-y-4 mb-6">
          <div className={`p-4 rounded-2xl shadow-xl text-white relative ${gradient}`}>{icon}</div>
          <div>
            <h2 className="text-xl font-extrabold text-slate-100">{title}</h2>
            <p className="text-xs text-slate-500 mt-2 max-w-[290px] mx-auto leading-relaxed">
              {description}
            </p>
          </div>
        </div>

        <div className="border-t border-slate-900 pt-5 mt-5 flex flex-col space-y-3">
          <Link to="/" className="w-full">
            <Button variant="primary" className="w-full justify-center">
              <Home className="h-4 w-4" />
              <span>Go to Dashboard</span>
            </Button>
          </Link>
        </div>

        <div className="mt-8 pt-4 border-t border-slate-900 flex justify-center items-center space-x-2 text-[10px] text-slate-600 font-bold uppercase tracking-wider">
          <AlertTriangle className="h-3.5 w-3.5 text-rose-500" />
          <span>Trimly Link Notice</span>
        </div>
      </div>
    </div>
  );
}
