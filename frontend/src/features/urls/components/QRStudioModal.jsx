import { useState } from "react";
import { useSelector } from "react-redux";
import { useNotification } from "../../../context/useNotification.js";
import { displayShortUrl } from "../../../utils/api.js";
import Modal from "../../../components/common/Modal.jsx";
import Button from "../../../components/common/Button.jsx";
import { Lock, Download, Share2, Copy } from "lucide-react";

const FG_PRESETS = [
  { hex: "6366f1", label: "Indigo", bg: "bg-[#6366f1]" },
  { hex: "10b981", label: "Emerald", bg: "bg-[#10b981]" },
  { hex: "f43f5e", label: "Rose", bg: "bg-[#f43f5e]" },
  { hex: "f59e0b", label: "Amber", bg: "bg-[#f59e0b]" },
  { hex: "0ea5e9", label: "Sky", bg: "bg-[#0ea5e9]" },
  { hex: "0f172a", label: "Slate", bg: "bg-[#0f172a]" },
];

const BG_PRESETS = [
  { hex: "ffffff", label: "White" },
  { hex: "f1f5f9", label: "Light Slate" },
  { hex: "0f172a", label: "Dark" },
];

export default function QRStudioModal({ isOpen, onClose, urlItem, onLoginPrompt }) {
  // Always call hooks before conditional return
  const { showNotification } = useNotification();
  const { user } = useSelector((state) => state.auth);
  const [qrColor, setQrColor] = useState("6366f1");
  const [bgColor, setBgColor] = useState("ffffff");
  const [size, setSize] = useState("512");
  const [ecc, setEcc] = useState("M");
  const [downloading, setDownloading] = useState(false);

  if (!urlItem) return null;

  const cleanHex = (val, fallback) => {
    const cleaned = (val || "").replace("#", "").trim();
    return /^[0-9a-fA-F]{6}$/.test(cleaned) ? cleaned : fallback;
  };

  const fgHex = cleanHex(qrColor, "6366f1");
  const bgHex = cleanHex(bgColor, "ffffff");

  const buildQrUrl = (px = 240, format = "png") =>
    `https://api.qrserver.com/v1/create-qr-code/?size=${px}x${px}&color=${fgHex}&bgcolor=${bgHex}&ecc=${ecc}&format=${format}&data=${encodeURIComponent(
      urlItem.shortUrl
    )}`;

  const handlePremiumClick = (featureName) => {
    showNotification(
      `Premium Feature: Please sign in to configure ${featureName}.`,
      "premium",
      "Sign In Now",
      onLoginPrompt
    );
    onLoginPrompt();
  };

  const handleDownloadQR = async (format = "png") => {
    if (!user) {
      handlePremiumClick("QR Code Downloads");
      return;
    }

    const downloadUrl = buildQrUrl(Number(size), format);
    setDownloading(true);
    try {
      const res = await fetch(downloadUrl);
      if (!res.ok) throw new Error("QR download failed");
      const blob = await res.blob();
      const objectUrl = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = objectUrl;
      a.download = `trimly-qr-${urlItem.shortCode}.${format}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(objectUrl);
      showNotification(`Downloaded QR code as ${format.toUpperCase()}!`, "success");
    } catch {
      window.open(downloadUrl, "_blank", "noopener,noreferrer");
    } finally {
      setDownloading(false);
    }
  };

  const handleShareQR = async () => {
    if (!user) {
      handlePremiumClick("QR Code Sharing");
      return;
    }
    const shareUrl = buildQrUrl(512, "png");
    if (navigator.share) {
      try {
        await navigator.share({
          title: urlItem.title || "Shared Short URL QR Code",
          text: `Scan this QR code to visit: ${urlItem.shortUrl}`,
          url: urlItem.shortUrl,
        });
        showNotification("Link shared successfully!", "success");
      } catch (err) {
        if (err.name !== "AbortError") {
          navigator.clipboard.writeText(shareUrl);
          showNotification("QR Code image URL copied to clipboard!", "success");
        }
      }
    } else {
      navigator.clipboard.writeText(shareUrl);
      showNotification("QR Code image URL copied to clipboard!", "success");
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="QR Code Studio">
      <div className="flex flex-col items-center space-y-5">
        <div
          className="p-4 rounded-3xl shadow-xl shadow-indigo-500/5 flex items-center justify-center border border-slate-700/40 relative overflow-hidden"
          style={{ backgroundColor: `#${bgHex}` }}
        >
          <div className="relative h-[220px] w-[220px]">
            <img
              src={buildQrUrl(220, "png")}
              alt="QR Code Studio"
              className={`h-full w-full object-contain transition-all duration-300 ${
                !user ? "blur-[6px] select-none pointer-events-none" : ""
              }`}
            />
            {!user && (
              <div
                onClick={() => handlePremiumClick("QR Code Scanning")}
                className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/20 rounded-xl cursor-pointer"
              >
                <div className="p-3.5 bg-indigo-600 text-white rounded-2xl shadow-lg border border-indigo-500/30 animate-pulse">
                  <Lock className="h-6 w-6" />
                </div>
                <span className="text-[10px] font-bold text-slate-800 bg-white/95 px-2.5 py-1 rounded-full shadow-md mt-3">
                  Sign In to Scan
                </span>
              </div>
            )}
          </div>
        </div>

        <div className="w-full flex items-center justify-between bg-slate-950/60 border border-slate-800 rounded-xl px-3 py-2 text-xs">
          <span className="text-indigo-300 font-semibold truncate pr-2">{displayShortUrl(urlItem.shortUrl)}</span>
          <button
            type="button"
            onClick={() => {
              navigator.clipboard.writeText(urlItem.shortUrl);
              showNotification("Short URL copied!", "success");
            }}
            className="text-slate-400 hover:text-white cursor-pointer shrink-0"
            title="Copy short URL"
          >
            <Copy className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="w-full space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-300">Foreground Color</span>
            {!user && (
              <span className="inline-flex items-center text-[8px] font-bold text-indigo-400 bg-indigo-500/10 px-1.5 py-0.5 rounded uppercase tracking-wider">
                <Lock className="h-2 w-2 mr-1" /> Sign In
              </span>
            )}
          </div>

          <div className="flex items-center flex-wrap gap-3">
            {FG_PRESETS.map((color) => {
              const isActive = fgHex.toLowerCase() === color.hex;
              return (
                <button
                  key={color.hex}
                  type="button"
                  onClick={() => {
                    if (!user && color.hex !== "6366f1") {
                      handlePremiumClick("QR Color Customization");
                    } else {
                      setQrColor(color.hex);
                    }
                  }}
                  className={`h-7 w-7 rounded-full ${color.bg} border border-white/20 transition-all relative cursor-pointer focus:outline-none flex items-center justify-center ${
                    isActive
                      ? "ring-2 ring-white ring-offset-2 ring-offset-slate-900 scale-110 shadow-lg"
                      : "hover:scale-105 opacity-80 hover:opacity-100"
                  }`}
                  title={color.label}
                />
              );
            })}

            {user && (
              <input
                type="color"
                value={`#${fgHex}`}
                onChange={(e) => setQrColor(e.target.value.replace("#", ""))}
                className="h-7 w-10 rounded cursor-pointer bg-transparent border border-slate-700"
                title="Custom Foreground Color"
              />
            )}
          </div>
        </div>

        {user && (
          <div className="w-full grid grid-cols-3 gap-2.5">
            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase text-slate-500">Background</label>
              <select
                value={bgHex}
                onChange={(e) => setBgColor(e.target.value)}
                className="w-full h-9 bg-slate-950/70 border border-slate-800 rounded-xl px-2.5 text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
              >
                {BG_PRESETS.map((bg) => (
                  <option key={bg.hex} value={bg.hex}>
                    {bg.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase text-slate-500">Size</label>
              <select
                value={size}
                onChange={(e) => setSize(e.target.value)}
                className="w-full h-9 bg-slate-950/70 border border-slate-800 rounded-xl px-2.5 text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
              >
                <option value="256">256 px</option>
                <option value="512">512 px</option>
                <option value="1024">1024 px</option>
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase text-slate-500">Error Corr.</label>
              <select
                value={ecc}
                onChange={(e) => setEcc(e.target.value)}
                className="w-full h-9 bg-slate-950/70 border border-slate-800 rounded-xl px-2.5 text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
              >
                <option value="L">Low (L)</option>
                <option value="M">Medium (M)</option>
                <option value="Q">Quartile (Q)</option>
                <option value="H">High (H)</option>
              </select>
            </div>
          </div>
        )}

        <div className="grid grid-cols-3 gap-2.5 w-full pt-1">
          <Button
            onClick={() => handleDownloadQR("png")}
            loading={downloading}
            variant="outline"
            className="h-10 text-xs font-bold uppercase tracking-wider px-2"
          >
            <Download className="h-3.5 w-3.5" />
            <span>PNG</span>
          </Button>
          <Button
            onClick={() => handleDownloadQR("svg")}
            loading={downloading}
            variant="outline"
            className="h-10 text-xs font-bold uppercase tracking-wider px-2"
          >
            <Download className="h-3.5 w-3.5" />
            <span>SVG</span>
          </Button>
          <Button
            onClick={handleShareQR}
            variant="primary"
            className="h-10 text-xs font-bold uppercase tracking-wider px-2"
          >
            <Share2 className="h-3.5 w-3.5" />
            <span>Share</span>
          </Button>
        </div>
      </div>
    </Modal>
  );
}
