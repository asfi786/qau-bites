import React, { useState, useEffect } from 'react';
import { Smartphone, Download, X, Check, Share } from 'lucide-react';

export default function InstallAppBanner() {
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [showBanner, setShowBanner] = useState(true);
  const [isInstalled, setIsInstalled] = useState(false);
  const [showInstructions, setShowInstructions] = useState(false);

  useEffect(() => {
    // Check if already running as installed PWA app
    if (window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true) {
      setIsInstalled(true);
      setShowBanner(false);
    }

    const handleBeforeInstallPrompt = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setShowBanner(true);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);

    window.addEventListener('appinstalled', () => {
      setIsInstalled(true);
      setShowBanner(false);
      setDeferredPrompt(null);
    });

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    };
  }, []);

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        setIsInstalled(true);
        setShowBanner(false);
      }
      setDeferredPrompt(null);
    } else {
      // Show manual install guidance for iOS / browsers without beforeinstallprompt
      setShowInstructions(true);
    }
  };

  if (!showBanner || isInstalled) return null;

  return (
    <div className="relative z-50 bg-gradient-to-r from-emerald-950 via-teal-900 to-slate-950 border-b border-emerald-500/40 px-4 py-3 shadow-2xl glow-emerald-sm animate-fade-in">
      <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
        {/* Left App Badge */}
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-emerald-500 to-teal-300 p-0.5 shadow-lg shadow-emerald-500/30 flex items-center justify-center shrink-0">
            <div className="w-full h-full bg-slate-950 rounded-[14px] flex items-center justify-center">
              <Smartphone className="w-5 h-5 text-emerald-400 animate-pulse" />
            </div>
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <span className="font-bold text-white text-sm">Download QAU Bites App</span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-400 text-slate-950 uppercase tracking-wider">
                Official App
              </span>
            </div>
            <p className="text-xs text-emerald-200/80">Fast food delivery right on your phone home screen!</p>
          </div>
        </div>

        {/* Action Button & Dismiss */}
        <div className="flex items-center space-x-3 w-full sm:w-auto justify-end">
          <button
            onClick={handleInstallClick}
            className="w-full sm:w-auto px-5 py-2.5 bg-gradient-to-r from-emerald-500 to-teal-400 hover:from-emerald-400 hover:to-teal-300 text-slate-950 font-extrabold text-xs rounded-xl shadow-lg shadow-emerald-500/30 flex items-center justify-center space-x-2 transition-all hover:scale-105"
          >
            <Download className="w-4 h-4 text-slate-950" />
            <span>DOWNLOAD APP TO PHONE 📲</span>
          </button>

          <button
            onClick={() => setShowBanner(false)}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800/80 transition-colors shrink-0"
            title="Close banner"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Manual Install Instructions Popup */}
      {showInstructions && (
        <div className="fixed inset-0 z-[9999] bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-sm p-6 shadow-2xl space-y-4 relative">
            <button
              onClick={() => setShowInstructions(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="text-center space-y-2">
              <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 text-emerald-400 mx-auto flex items-center justify-center border border-emerald-500/30">
                <Smartphone className="w-6 h-6" />
              </div>
              <h3 className="font-bold text-white text-base">How to Download on Your Phone</h3>
              <p className="text-xs text-slate-400">Add QAU Bites as an app on your phone home screen:</p>
            </div>

            <div className="space-y-3 text-xs text-slate-200">
              <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 space-y-1">
                <div className="font-bold text-emerald-400 flex items-center space-x-1.5">
                  <Share className="w-4 h-4" />
                  <span>On iPhone (Safari):</span>
                </div>
                <p className="text-slate-300">Tap the <strong>Share</strong> button at bottom of Safari → Tap <strong>"Add to Home Screen"</strong>.</p>
              </div>

              <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 space-y-1">
                <div className="font-bold text-emerald-400 flex items-center space-x-1.5">
                  <Download className="w-4 h-4" />
                  <span>On Android (Chrome / Browser):</span>
                </div>
                <p className="text-slate-300">Tap the <strong>3 dots (Menu)</strong> top right → Tap <strong>"Install app"</strong> or <strong>"Add to Home Screen"</strong>.</p>
              </div>
            </div>

            <button
              onClick={() => setShowInstructions(false)}
              className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl transition-colors shadow-lg"
            >
              Got it!
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
