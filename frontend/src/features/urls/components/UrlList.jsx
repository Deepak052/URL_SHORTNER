import { useState, useMemo } from "react";
import { useDispatch, useSelector } from "react-redux";
import { fetchMyLinks, fetchBatchUrls } from "../urlSlice.js";
import UrlItem from "./UrlItem.jsx";
import UrlEditModal from "./UrlEditModal.jsx";
import QRStudioModal from "./QRStudioModal.jsx";
import { downloadCsv } from "../../../utils/api.js";
import { Link2, Cloud, HardDrive, Search, Download, RefreshCw, X } from "lucide-react";

export default function UrlList({ onLoginPrompt }) {
  const dispatch = useDispatch();
  const { items: savedLinks, syncing } = useSelector((state) => state.urls);
  const { user } = useSelector((state) => state.auth);

  const [activeTab, setActiveTab] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedTag, setSelectedTag] = useState("");
  const [sortBy, setSortBy] = useState("newest");

  const [selectedItem, setSelectedItem] = useState(null);
  const [isEditOpen, setIsEditOpen] = useState(false);

  const [selectedQRItem, setSelectedQRItem] = useState(null);
  const [isQRModalOpen, setIsQRModalOpen] = useState(false);

  const allTags = useMemo(() => {
    const tagSet = new Set();
    savedLinks.forEach((item) => {
      (item.tags || []).forEach((t) => tagSet.add(t));
    });
    return Array.from(tagSet).sort();
  }, [savedLinks]);

  const counts = useMemo(() => {
    const now = new Date();
    let active = 0;
    let inactive = 0;
    let expired = 0;
    let locked = 0;

    savedLinks.forEach((item) => {
      const exp =
        (item.expirationDate && new Date(item.expirationDate) < now) ||
        (item.maxClicks && (item.hitCount || 0) >= item.maxClicks);
      if (exp) expired++;
      else if (item.isActive) active++;
      else inactive++;
      if (item.hasPassword) locked++;
    });

    return { all: savedLinks.length, active, inactive, expired, locked };
  }, [savedLinks]);

  const filteredLinks = useMemo(() => {
    const now = new Date();
    const q = searchQuery.trim().toLowerCase();

    const filtered = savedLinks.filter((item) => {
      const isExpired =
        (item.expirationDate && new Date(item.expirationDate) < now) ||
        (item.maxClicks && (item.hitCount || 0) >= item.maxClicks);

      if (activeTab === "active" && (!item.isActive || isExpired)) return false;
      if (activeTab === "inactive" && (item.isActive || isExpired)) return false;
      if (activeTab === "expired" && !isExpired) return false;
      if (activeTab === "locked" && !item.hasPassword) return false;

      if (selectedTag && !(item.tags || []).includes(selectedTag)) return false;

      if (q) {
        const hay = [
          item.title || "",
          item.shortCode || "",
          item.originalUrl || "",
          item.notes || "",
          ...(item.tags || []),
        ]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }

      return true;
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === "clicks") return (b.hitCount || 0) - (a.hitCount || 0);
      if (sortBy === "oldest") return new Date(a.createdAt) - new Date(b.createdAt);
      if (sortBy === "title") {
        return (a.title || a.shortCode).localeCompare(b.title || b.shortCode);
      }
      return new Date(b.createdAt) - new Date(a.createdAt);
    });
  }, [savedLinks, activeTab, searchQuery, selectedTag, sortBy]);

  const handleRefresh = () => {
    if (user) {
      dispatch(fetchMyLinks());
    } else if (savedLinks.length > 0) {
      dispatch(fetchBatchUrls(savedLinks.map((i) => i.shortCode)));
    }
  };

  const handleExportCsv = () => {
    downloadCsv(
      "trimly-links.csv",
      [
        "Title",
        "Short Code",
        "Short URL",
        "Original URL",
        "Clicks",
        "Max Clicks",
        "Status",
        "Redirect Type",
        "Password Protected",
        "Tags",
        "Created At",
        "Expiration Date",
      ],
      filteredLinks.map((item) => [
        item.title || "",
        item.shortCode,
        item.shortUrl,
        item.originalUrl,
        item.hitCount || 0,
        item.maxClicks || "",
        item.isActive ? "Active" : "Inactive",
        item.redirectType || 302,
        item.hasPassword ? "Yes" : "No",
        (item.tags || []).join(" "),
        item.createdAt ? new Date(item.createdAt).toISOString() : "",
        item.expirationDate ? new Date(item.expirationDate).toISOString() : "",
      ])
    );
  };

  const handleEditClick = (item) => {
    setSelectedItem(item);
    setIsEditOpen(true);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h2 className="text-lg font-semibold text-slate-200 flex items-center space-x-2.5">
          <span>My Link Directory</span>
          {user ? (
            <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-indigo-500/10 text-indigo-400 border border-indigo-500/25">
              <Cloud className="h-3 w-3" />
              <span>Cloud Sync</span>
            </span>
          ) : (
            <span className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-slate-900 text-slate-400 border border-slate-800">
              <HardDrive className="h-3 w-3" />
              <span>Local Storage</span>
            </span>
          )}
        </h2>

        <div className="flex items-center space-x-2">
          <button
            type="button"
            onClick={handleRefresh}
            disabled={syncing}
            className="p-2 rounded-xl bg-slate-900/60 border border-slate-800 text-slate-400 hover:text-indigo-300 transition-colors cursor-pointer disabled:opacity-50"
            title="Refresh links"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${syncing ? "animate-spin" : ""}`} />
          </button>

          {filteredLinks.length > 0 && (
            <button
              type="button"
              onClick={handleExportCsv}
              className="px-3 py-1.5 rounded-xl bg-slate-900/60 border border-slate-800 text-xs font-semibold text-slate-300 hover:text-white inline-flex items-center space-x-1.5 cursor-pointer transition-colors"
              title="Export filtered links as CSV"
            >
              <Download className="h-3.5 w-3.5" />
              <span>CSV</span>
            </button>
          )}
        </div>
      </div>

      {/* Search, Filter Tabs, Sort */}
      {savedLinks.length > 0 && (
        <div className="space-y-3 bg-slate-900/25 border border-slate-900 rounded-2xl p-3.5">
          <div className="flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1">
              <Search className="h-3.5 w-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by title, alias, URL, or tag..."
                className="w-full h-9 bg-slate-950/70 border border-slate-800 rounded-xl pl-9 pr-8 text-xs text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-indigo-500"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-200 cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="h-9 bg-slate-950/70 border border-slate-800 rounded-xl px-3 text-xs font-semibold text-slate-300 focus:outline-none focus:border-indigo-500"
            >
              <option value="newest">Newest First</option>
              <option value="clicks">Most Clicked</option>
              <option value="oldest">Oldest First</option>
              <option value="title">Title (A–Z)</option>
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold">
            {[
              { id: "all", label: `All (${counts.all})` },
              { id: "active", label: `Active (${counts.active})` },
              { id: "inactive", label: `Inactive (${counts.inactive})` },
              { id: "expired", label: `Expired (${counts.expired})` },
              { id: "locked", label: `Locked (${counts.locked})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
                  activeTab === tab.id
                    ? "bg-indigo-500 text-white shadow-sm shadow-indigo-500/20"
                    : "bg-slate-950/60 text-slate-400 hover:text-slate-200 border border-slate-800/60"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {allTags.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-slate-800/60">
              <span className="text-[10px] font-bold uppercase text-slate-500 mr-1">Tags:</span>
              <button
                type="button"
                onClick={() => setSelectedTag("")}
                className={`text-[10px] font-bold px-2 py-0.5 rounded-full cursor-pointer transition-colors ${
                  !selectedTag
                    ? "bg-indigo-500 text-white"
                    : "bg-slate-900 text-slate-400 hover:text-slate-200"
                }`}
              >
                All
              </button>
              {allTags.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => setSelectedTag(selectedTag === tag ? "" : tag)}
                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full cursor-pointer transition-colors ${
                    selectedTag === tag
                      ? "bg-indigo-500 text-white"
                      : "bg-indigo-500/10 text-indigo-300 border border-indigo-500/20 hover:bg-indigo-500/20"
                  }`}
                >
                  #{tag}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {syncing && savedLinks.length === 0 ? (
        <div className="bg-slate-900/20 border border-slate-900 rounded-3xl p-12 text-center space-y-3">
          <div className="animate-spin rounded-full h-7 w-7 border-b-2 border-indigo-500 mx-auto" />
          <p className="text-xs text-slate-500">Syncing your links...</p>
        </div>
      ) : filteredLinks.length === 0 ? (
        <div className="bg-slate-900/10 border border-slate-900 border-dashed rounded-3xl p-12 text-center">
          <div className="inline-flex p-3 bg-slate-900/80 rounded-2xl border border-slate-900/50 mb-3 text-slate-500">
            <Link2 className="h-6 w-6" />
          </div>
          <h3 className="text-sm font-semibold text-slate-300">
            {savedLinks.length === 0 ? "No links shortened yet" : "No matching links"}
          </h3>
          <p className="text-xs text-slate-500 max-w-xs mx-auto mt-1">
            {savedLinks.length === 0
              ? "Enter a long URL above to shorten it and track its clicks."
              : "Try adjusting your search query, status tab, or tag filter."}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredLinks.map((item) => (
            <UrlItem
              key={item.shortCode}
              item={item}
              onEditClick={handleEditClick}
              onQRClick={(clickedItem) => {
                setSelectedQRItem(clickedItem);
                setIsQRModalOpen(true);
              }}
            />
          ))}
        </div>
      )}

      <UrlEditModal
        isOpen={isEditOpen}
        onClose={() => {
          setIsEditOpen(false);
          setSelectedItem(null);
        }}
        urlItem={selectedItem}
      />

      <QRStudioModal
        isOpen={isQRModalOpen}
        onClose={() => {
          setIsQRModalOpen(false);
          setSelectedQRItem(null);
        }}
        urlItem={selectedQRItem}
        onLoginPrompt={onLoginPrompt}
      />
    </div>
  );
}
