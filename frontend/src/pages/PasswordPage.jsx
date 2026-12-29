import { useState } from "react";
import { useParams, Link } from "react-router-dom";
import Input from "../components/common/Input.jsx";
import Button from "../components/common/Button.jsx";
import Alert from "../components/common/Alert.jsx";
import { apiFetch } from "../utils/api.js";
import { KeyRound, Lock, ArrowRight, Link2 } from "lucide-react";

export default function PasswordPage() {
  const { shortCode } = useParams();
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!password) return;

    setLoading(true);
    setError("");

    try {
      const { response, data } = await apiFetch(
        `/api/url/verify-password/${encodeURIComponent(shortCode)}`,
        {
          method: "POST",
          body: JSON.stringify({ password }),
        }
      );

      if (!response.ok || !data?.success) {
        throw new Error(data?.message || "Incorrect password. Please try again.");
      }

      window.location.replace(data.data.originalUrl);
    } catch (err) {
      setLoading(false);
      setError(err.message || "Failed to verify password.");
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans antialiased flex flex-col items-center justify-center p-4 relative overflow-hidden">
      <div className="absolute top-1/4 left-1/4 h-72 w-72 bg-indigo-500/10 rounded-full blur-3xl -z-10" />
      <div className="absolute bottom-1/4 right-1/4 h-80 w-80 bg-pink-500/5 rounded-full blur-3xl -z-10" />

      <div className="w-full max-w-md bg-slate-900/40 border border-slate-900 rounded-3xl p-8 backdrop-blur-md shadow-2xl relative">
        <div className="absolute top-0 right-0 h-28 w-28 bg-indigo-500/5 rounded-full blur-2xl -z-10" />

        <div className="flex flex-col items-center text-center space-y-4 mb-8">
          <div className="p-4 bg-gradient-to-tr from-indigo-500 via-purple-500 to-pink-500 rounded-2xl shadow-xl shadow-indigo-500/10 text-white relative">
            <Lock className="h-6 w-6 animate-pulse" />
            <KeyRound className="h-3 w-3 absolute -bottom-1 -right-1 text-amber-300 bg-slate-900 rounded-full p-0.5" />
          </div>
          <div>
            <h2 className="text-xl font-extrabold text-slate-100">Link is Protected</h2>
            <p className="text-xs text-slate-500 mt-1 max-w-[260px]">
              The link <span className="text-indigo-400 font-semibold">/{shortCode}</span> is locked. Enter the password below to gain access.
            </p>
          </div>
        </div>

        {error && (
          <Alert type="error" className="mb-5" onClose={() => setError("")}>
            {error}
          </Alert>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Access Password"
            type="password"
            placeholder="Enter password..."
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            icon={KeyRound}
            autoFocus
          />

          <Button type="submit" loading={loading} className="w-full h-11" variant="primary">
            <span>Unlock Link</span>
            <ArrowRight className="h-4 w-4" />
          </Button>
        </form>

        <div className="mt-6 text-center">
          <Link to="/" className="text-xs text-slate-500 hover:text-indigo-400 transition-colors">
            ← Back to Trimly Dashboard
          </Link>
        </div>

        <div className="mt-6 pt-4 border-t border-slate-900 flex justify-center items-center space-x-2 text-[10px] text-slate-600 font-bold uppercase tracking-wider">
          <Link2 className="h-3.5 w-3.5" />
          <span>Trimly Secure Gateway</span>
        </div>
      </div>
    </div>
  );
}
