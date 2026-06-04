import React, { useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { fetchBatchUrls, fetchMyLinks } from "../features/urls/urlSlice.js";
import { checkSession, logoutUser } from "../features/auth/authSlice.js";
import UrlForm from "../features/urls/components/UrlForm.jsx";
import UrlList from "../features/urls/components/UrlList.jsx";
import AnalyticsPanel from "../features/analytics/components/AnalyticsPanel.jsx";
import LoginModal from "../features/auth/components/LoginModal.jsx";
import SignupModal from "../features/auth/components/SignupModal.jsx";
import { Link2, LogOut, ChevronDown, User, Sparkles } from "lucide-react";
import Button from "../components/common/Button.jsx";

export default function DashboardPage() {
  const dispatch = useDispatch();
  const { items: savedLinks } = useSelector((state) => state.urls);
  const { user, loading: authLoading } = useSelector((state) => state.auth);
  
  const hasSynced = useRef(false);
  const [isLoginOpen, setIsLoginOpen] = useState(false);
  const [isSignupOpen, setIsSignupOpen] = useState(false);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

  const hasCheckedSession = useRef(false);
  const hasFetchedMyLinks = useRef(false);
  const hasSyncedUserLinks = useRef(false);

  // 1. Restore authentication session on startup
  useEffect(() => {
    if (!hasCheckedSession.current) {
      hasCheckedSession.current = true;
      dispatch(checkSession());
    }
  }, [dispatch]);

  // 2. Load links based on auth state
  useEffect(() => {
    if (authLoading) return; // Wait until session check completes

    if (user) {
      // Fetch links stored in database profile exactly once
      if (!hasFetchedMyLinks.current) {
        hasFetchedMyLinks.current = true;
        dispatch(fetchMyLinks());
      }
      
      // Sync local storage links exactly once (adopts them into profile)
      if (savedLinks && savedLinks.length > 0 && !hasSyncedUserLinks.current) {
        hasSyncedUserLinks.current = true;
        const shortCodes = savedLinks.map((item) => item.shortCode);
        dispatch(fetchBatchUrls(shortCodes));
      }
    } else {
      // User is anonymous - sync local links anonymously exactly once
      if (savedLinks && savedLinks.length > 0 && !hasSynced.current) {
        hasSynced.current = true;
        const shortCodes = savedLinks.map((item) => item.shortCode);
        dispatch(fetchBatchUrls(shortCodes));
      }
    }
  }, [dispatch, user, authLoading, savedLinks]);

  const handleLogout = () => {
    dispatch(logoutUser()).then(() => {
      setIsDropdownOpen(false);
      // Reload links directory to reset to local storage links
      window.location.reload();
    });
  };

  const totalHits = savedLinks.reduce((acc, curr) => acc + (curr.hitCount || 0), 0);

  // Helper to get initials
  const getInitials = (name) => {
    if (!name) return "U";
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .slice(0, 2)
      .toUpperCase();
  };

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
                URL Shortening Suite
              </span>
            </div>
          </div>
          
          <div className="flex items-center space-x-5">
            {/* Stats Summary */}
            <div className="hidden sm:flex items-center space-x-4 text-xs text-slate-400 font-medium">
              <div className="bg-slate-900/40 border border-slate-800/40 px-3 py-1 rounded-lg">
                <span className="font-bold text-indigo-400">{savedLinks.length}</span> links
              </div>
              <div className="bg-slate-900/40 border border-slate-800/40 px-3 py-1 rounded-lg">
                <span className="font-bold text-pink-400">{totalHits}</span> clicks
              </div>
            </div>

            {/* Auth section */}
            {!authLoading && (
              <div className="relative">
                {user ? (
                  // Logged-in profile chip
                  <div>
                    <button
                      onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                      className="flex items-center space-x-2 bg-slate-900/60 border border-slate-800/80 p-1.5 pr-3 rounded-xl hover:bg-slate-800/80 transition-all cursor-pointer focus:outline-none"
                    >
                      {user.avatar ? (
                        <img
                          src={user.avatar}
                          alt={user.name}
                          className="h-7 w-7 rounded-lg object-cover"
                        />
                      ) : (
                        <div className="h-7 w-7 rounded-lg bg-indigo-500 flex items-center justify-center text-xs font-bold text-white uppercase">
                          {getInitials(user.name)}
                        </div>
                      )}
                      <span className="text-xs font-semibold text-slate-300 hidden md:block max-w-[100px] truncate">
                        {user.name.split(" ")[0]}
                      </span>
                      <ChevronDown className="h-3.5 w-3.5 text-slate-500" />
                    </button>

                    {/* Profile Dropdown */}
                    {isDropdownOpen && (
                      <div className="absolute right-0 mt-2.5 w-56 bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl p-2.5 z-50 animate-fadeIn">
                        <div className="px-3 py-2 border-b border-slate-800 mb-2">
                          <div className="text-xs font-bold text-slate-200 truncate">{user.name}</div>
                          <div className="text-[10px] text-slate-500 truncate mt-0.5">{user.email}</div>
                          <span className="inline-flex items-center text-[8px] font-bold text-indigo-400 bg-indigo-500/10 px-1.5 py-0.5 rounded mt-1.5 uppercase tracking-wider">
                            <Sparkles className="h-2 w-2 mr-1" /> Premium Account
                          </span>
                        </div>
                        <button
                          onClick={handleLogout}
                          className="w-full flex items-center space-x-2.5 px-3 py-2 text-rose-400 hover:bg-rose-500/5 hover:text-rose-300 rounded-xl transition-all cursor-pointer text-left text-xs font-semibold"
                        >
                          <LogOut className="h-4 w-4" />
                          <span>Sign Out</span>
                        </button>
                      </div>
                    )}
                  </div>
                ) : (
                  // Anonymous Sign In / Sign Up triggers
                  <div className="flex items-center space-x-2">
                    <Button
                      variant="outline"
                      className="px-3.5 py-1.5 h-9"
                      onClick={() => setIsLoginOpen(true)}
                    >
                      Sign In
                    </Button>
                    <Button
                      variant="primary"
                      className="px-3.5 py-1.5 h-9"
                      onClick={() => setIsSignupOpen(true)}
                    >
                      Sign Up
                    </Button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Main Dashboard Layout */}
      <main className="max-w-6xl mx-auto px-4 mt-8 grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left/Middle Columns: URL shortener and List directory */}
        <div className="lg:col-span-2 space-y-8">
          {!user && (
            <div className="bg-gradient-to-r from-indigo-950/30 via-purple-950/20 to-pink-950/15 border border-indigo-900/40 rounded-3xl p-6 relative overflow-hidden shadow-xl animate-fadeIn">
              <div className="absolute -top-12 -right-12 h-36 w-36 bg-indigo-500/10 rounded-full blur-2xl"></div>
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-5 relative z-10">
                <div className="space-y-2">
                  <h3 className="text-base font-extrabold text-indigo-300 flex items-center space-x-2">
                    <Sparkles className="h-4.5 w-4.5 text-indigo-400 animate-pulse" />
                    <span>Upgrade to Premium (Unlock Free Features)</span>
                  </h3>
                  <p className="text-xs text-slate-400 max-w-lg">
                    Sign in to customize redirects and synchronize your links. Note: Guest history is limited to your last 10 links.
                  </p>
                  
                  {/* Grid of features */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-1.5 pt-2 text-[10px] font-bold text-slate-300">
                    <div className="flex items-center space-x-1.5">
                      <span className="text-indigo-400">✦</span>
                      <span>Custom Short Aliases</span>
                    </div>
                    <div className="flex items-center space-x-1.5">
                      <span className="text-pink-400">✦</span>
                      <span>Password Lock Redirects</span>
                    </div>
                    <div className="flex items-center space-x-1.5">
                      <span className="text-purple-400">✦</span>
                      <span>Link Expiration Dates</span>
                    </div>
                    <div className="flex items-center space-x-1.5">
                      <span className="text-indigo-400">✦</span>
                      <span>Custom QR Code Colors</span>
                    </div>
                    <div className="flex items-center space-x-1.5">
                      <span className="text-pink-400">✦</span>
                      <span>Cloud Dashboard Sync</span>
                    </div>
                    <div className="flex items-center space-x-1.5">
                      <span className="text-purple-400">✦</span>
                      <span>One-Click QR Sharing</span>
                    </div>
                  </div>
                </div>
                
                <Button 
                  onClick={() => setIsLoginOpen(true)} 
                  variant="primary" 
                  className="shrink-0 h-10 self-start md:self-center"
                >
                  Unlock Now
                </Button>
              </div>
            </div>
          )}
          <UrlForm onLoginPrompt={() => setIsLoginOpen(true)} />
          <UrlList onLoginPrompt={() => setIsLoginOpen(true)} />
        </div>

        {/* Right Column: Detailed Analytics */}
        <div className="space-y-6 lg:col-span-1">
          <AnalyticsPanel />
        </div>
      </main>

      {/* Auth Modals */}
      <LoginModal
        isOpen={isLoginOpen}
        onClose={() => setIsLoginOpen(false)}
        onSwitchToSignup={() => {
          setIsLoginOpen(false);
          setIsSignupOpen(true);
        }}
      />
      <SignupModal
        isOpen={isSignupOpen}
        onClose={() => setIsSignupOpen(false)}
        onSwitchToLogin={() => {
          setIsSignupOpen(false);
          setIsLoginOpen(true);
        }}
      />
    </div>
  );
}
