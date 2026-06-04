import React, { useEffect, useRef } from "react";
import { useDispatch, useSelector } from "react-redux";
import { fetchBatchUrls } from "../features/urls/urlSlice.js";
import UrlForm from "../features/urls/components/UrlForm.jsx";
import UrlList from "../features/urls/components/UrlList.jsx";
import AnalyticsPanel from "../features/analytics/components/AnalyticsPanel.jsx";
import { Link2 } from "lucide-react";

export default function DashboardPage() {
  const dispatch = useDispatch();
  const { items: savedLinks } = useSelector((state) => state.urls);
  const hasSynced = useRef(false);

  useEffect(() => {
    if (!hasSynced.current && savedLinks && savedLinks.length > 0) {
      hasSynced.current = true;
      const shortCodes = savedLinks.map((item) => item.shortCode);
      dispatch(fetchBatchUrls(shortCodes));
    }
  }, [dispatch]);

  const totalHits = savedLinks.reduce((acc, curr) => acc + (curr.hitCount || 0), 0);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans antialiased selection:bg-indigo-500 selection:text-white pb-16">
      {/* Sticky Header */}
      <header className="border-b border-slate-900 bg-slate-950/80 backdrop-blur-md sticky top-0 z-40">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 bg-gradient-to-tr from-indigo-500 via-purple-500 to-pink-500 rounded-xl shadow-lg shadow-indigo-500/20">
              <Link2 className="h-6 w-6 text-white" />
            </div>
            <div>
              <span className="text-xl font-extrabold bg-gradient-to-r from-white via-indigo-100 to-indigo-300 bg-clip-text text-transparent">
                Trimly
              </span>
              <span className="text-[9px] uppercase font-bold text-indigo-400 block tracking-widest mt-[-2px]">
                Production Ready URL Shortener
              </span>
            </div>
          </div>
          
          <div className="flex items-center space-x-6 text-xs text-slate-400 font-medium">
            <div className="bg-slate-900/60 border border-slate-800/80 px-3.5 py-1.5 rounded-xl">
              <span className="font-bold text-indigo-400">{savedLinks.length}</span> links
            </div>
            <div className="bg-slate-900/60 border border-slate-800/80 px-3.5 py-1.5 rounded-xl">
              <span className="font-bold text-pink-400">{totalHits}</span> total clicks
            </div>
          </div>
        </div>
      </header>

      {/* Main Dashboard Layout */}
      <main className="max-w-6xl mx-auto px-4 mt-8 grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left/Middle Columns: URL shortener and List directory */}
        <div className="lg:col-span-2 space-y-8">
          <UrlForm />
          <UrlList />
        </div>

        {/* Right Column: Detailed Analytics */}
        <div className="space-y-6 lg:col-span-1">
          <AnalyticsPanel />
        </div>
      </main>
    </div>
  );
}
