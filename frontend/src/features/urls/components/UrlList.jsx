import React, { useState } from "react";
import { useSelector } from "react-redux";
import UrlItem from "./UrlItem.jsx";
import UrlEditModal from "./UrlEditModal.jsx";
import { Link2 } from "lucide-react";

export default function UrlList() {
  const { items: savedLinks } = useSelector((state) => state.urls);
  const [activeTab, setActiveTab] = useState("all");
  
  // Edit modal state
  const [selectedItem, setSelectedItem] = useState(null);
  const [isEditOpen, setIsEditOpen] = useState(false);

  const activeLinksCount = savedLinks.filter((item) => item.isActive && !(item.expirationDate && new Date(item.expirationDate) < new Date())).length;

  const handleEditClick = (item) => {
    setSelectedItem(item);
    setIsEditOpen(true);
  };

  const filteredLinks = savedLinks.filter((item) => {
    if (activeTab === "active") {
      const isExpired = item.expirationDate && new Date(item.expirationDate) < new Date();
      return item.isActive && !isExpired;
    }
    return true;
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <h2 className="text-lg font-semibold text-slate-200 flex items-center space-x-2">
          <span>My Link Directory</span>
        </h2>

        <div className="flex bg-slate-900/60 p-1 border border-slate-900 rounded-xl text-xs font-semibold self-start">
          <button
            onClick={() => setActiveTab("all")}
            className={`px-3 py-1.5 rounded-lg transition-all duration-300 cursor-pointer ${
              activeTab === "all"
                ? "bg-indigo-500 text-white shadow-md shadow-indigo-500/20"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            All ({savedLinks.length})
          </button>
          <button
            onClick={() => setActiveTab("active")}
            className={`px-3 py-1.5 rounded-lg transition-all duration-300 cursor-pointer ${
              activeTab === "active"
                ? "bg-indigo-500 text-white shadow-md shadow-indigo-500/20"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            Active ({activeLinksCount})
          </button>
        </div>
      </div>

      {filteredLinks.length === 0 ? (
        <div className="bg-slate-900/10 border border-slate-900 border-dashed rounded-3xl p-12 text-center">
          <div className="inline-flex p-3 bg-slate-900/80 rounded-2xl border border-slate-900/50 mb-3 text-slate-500">
            <Link2 className="h-6 w-6" />
          </div>
          <h3 className="text-sm font-semibold text-slate-300">
            {activeTab === "active" ? "No active links" : "No links shortened yet"}
          </h3>
          <p className="text-xs text-slate-500 max-w-xs mx-auto mt-1">
            {activeTab === "active"
              ? "All your links are currently inactive or expired."
              : "Enter a long URL above to shorten it and track its clicks."}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredLinks.map((item) => (
            <UrlItem key={item.shortCode} item={item} onEditClick={handleEditClick} />
          ))}
        </div>
      )}

      {/* Edit Link Modal */}
      <UrlEditModal
        isOpen={isEditOpen}
        onClose={() => {
          setIsEditOpen(false);
          setSelectedItem(null);
        }}
        urlItem={selectedItem}
      />
    </div>
  );
}
