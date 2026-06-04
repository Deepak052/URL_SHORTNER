import React, { useState } from "react";
import { useSelector } from "react-redux";
import { useNotification } from "../../../context/NotificationContext.jsx";
import Modal from "../../../components/common/Modal.jsx";
import Button from "../../../components/common/Button.jsx";
import { X, Lock, Download, Share2, Palette } from "lucide-react";

export default function QRStudioModal({ isOpen, onClose, urlItem, onLoginPrompt }) {
  if (!urlItem) return null;

  const { showNotification } = useNotification();
  const { user } = useSelector((state) => state.auth);
  const [qrColor, setQrColor] = useState("6366f1");

  const handlePremiumClick = (featureName) => {
    showNotification(
      `⭐ Premium Feature: Please sign in to configure ${featureName}.`,
      "premium",
      "Sign In Now",
      onLoginPrompt
    );
    onLoginPrompt();
  };

  const handleDownloadQR = () => {
    if (!user) {
      showNotification(
        "⭐ Premium feature: Please sign in to download your QR code.",
        "premium",
        "Sign In Now",
        onLoginPrompt
      );
      onLoginPrompt();
      return;
    }
    window.open(
      `https://api.qrserver.com/v1/create-qr-code/?size=500x500&color=${qrColor}&bgcolor=ffffff&data=${encodeURIComponent(urlItem.shortUrl)}`,
      "_blank"
    );
  };

  const handleShareQR = async () => {
    if (!user) {
      showNotification(
        "⭐ Premium feature: Please sign in to share your QR code.",
        "premium",
        "Sign In Now",
        onLoginPrompt
      );
      onLoginPrompt();
      return;
    }
    const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&color=${qrColor}&bgcolor=ffffff&data=${encodeURIComponent(urlItem.shortUrl)}`;
    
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
          navigator.clipboard.writeText(qrUrl);
          showNotification("QR Code image URL copied to clipboard!", "success");
        }
      }
    } else {
      navigator.clipboard.writeText(qrUrl);
      showNotification("QR Code image URL copied to clipboard!", "success");
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="QR Code Studio">
      <div className="flex flex-col items-center space-y-6">
        {/* QR Image Display */}
        <div className="p-4 bg-white rounded-3xl shadow-xl shadow-indigo-500/5 flex items-center justify-center border border-slate-200 relative overflow-hidden group">
          <div className="relative h-[220px] w-[220px]">
            <img
              src={`https://api.qrserver.com/v1/create-qr-code/?size=220x220&color=${qrColor}&bgcolor=ffffff&data=${encodeURIComponent(urlItem.shortUrl)}`}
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
                <span className="text-[10px] font-bold text-slate-800 bg-white/95 px-2.5 py-1 rounded-full shadow-md mt-3 border border-slate-200/50">
                  Sign In to Scan
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Color Customization */}
        <div className="w-full space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-300">Choose QR Color</span>
            {!user && (
              <span className="inline-flex items-center text-[8px] font-bold text-indigo-400 bg-indigo-500/10 px-1.5 py-0.5 rounded uppercase tracking-wider">
                <Lock className="h-2 w-2 mr-1" /> Premium
              </span>
            )}
          </div>
          
          <div className="flex items-center space-x-3.5">
            {[
              { hex: "6366f1", label: "Indigo", bg: "bg-[#6366f1]" },
              { hex: "10b981", label: "Emerald", bg: "bg-[#10b981]" },
              { hex: "f43f5e", label: "Rose", bg: "bg-[#f43f5e]" },
              { hex: "f59e0b", label: "Amber", bg: "bg-[#f59e0b]" },
              { hex: "0ea5e9", label: "Sky", bg: "bg-[#0ea5e9]" },
            ].map((color) => {
              const isActive = qrColor === color.hex;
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
                  className={`h-7 w-7 rounded-full ${color.bg} transition-all relative cursor-pointer focus:outline-none flex items-center justify-center ${
                    isActive 
                      ? "ring-2 ring-white ring-offset-2 ring-offset-slate-900 scale-110 shadow-lg" 
                      : "hover:scale-105 opacity-80 hover:opacity-100"
                  }`}
                  title={color.label}
                >
                  {!user && color.hex !== "6366f1" && (
                    <div className="absolute inset-0 bg-slate-950/40 rounded-full flex items-center justify-center">
                      <Lock className="h-2 w-2 text-white/90" />
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Info text */}
        <p className="text-[10px] text-slate-500 leading-normal text-center">
          {user 
            ? "Select a color scheme to match your brand or campaign theme. Any color will automatically download correctly."
            : "Sign in to customize QR colors. Guest downloads default to standard Indigo."
          }
        </p>

        {/* Action buttons inside Modal */}
        <div className="grid grid-cols-2 gap-3 w-full pt-2">
          <Button
            onClick={handleDownloadQR}
            variant="outline"
            className="h-10 text-xs font-bold uppercase tracking-wider"
          >
            <Download className="h-3.5 w-3.5 mr-1.5" />
            <span>Download</span>
          </Button>
          <Button
            onClick={handleShareQR}
            variant="primary"
            className="h-10 text-xs font-bold uppercase tracking-wider"
          >
            <Share2 className="h-3.5 w-3.5 mr-1.5" />
            <span>Share</span>
          </Button>
        </div>
      </div>
    </Modal>
  );
}
