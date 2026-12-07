import React, { useState } from "react";
import Sidebar from "./Sidebar";
import ProfileModal from "../profile/ProfileModal";
import SettingsModal from "../settings/SettingsModal";
import { useAuth } from "../../contexts/AuthContext";
import { PanelLeftClose, PanelLeftOpen } from "lucide-react";

export default function AppLayout({
  children,
  onCreateEntry,
}: {
  children: React.ReactNode;
  onCreateEntry?: () => void;
}) {
  const { profile } = useAuth();
  const [isSidebarPinned, setIsSidebarPinned] = useState(true);
  const [isSidebarHovered, setIsSidebarHovered] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [showSettings, setShowSettings] = useState(false);

  // If profile is loaded but not onboarded, force show the modal
  const needsOnboarding = profile !== null && !profile.onboarded;

  return (
    <div className="min-h-screen bg-white dark:bg-stone-950 flex">
      <Sidebar
        onCreateEntry={onCreateEntry}
        onOpenProfile={() => setShowProfile(true)}
        onOpenSettings={() => setShowSettings(true)}
        isPinned={isSidebarPinned}
        isHovered={isSidebarHovered}
        setHovered={setIsSidebarHovered}
      />

      <div
        className={`flex-1 flex flex-col w-full max-w-[100vw] transition-all duration-300 ease-in-out ${
          isSidebarPinned ? "md:ml-64" : "ml-0"
        }`}
      >
        {/* Simple top bar for un-pinning/pinning sidebar when it's closed */}
        <div className="hidden md:flex absolute top-4 left-4 z-20">
          <button
            onClick={() => setIsSidebarPinned(!isSidebarPinned)}
            className={`p-2 bg-white dark:bg-stone-950/80 backdrop-blur-sm border border-stone-200 dark:border-stone-800 rounded-lg shadow-sm text-stone-400 hover:text-stone-900 dark:hover:text-stone-100 transition-opacity ${
              isSidebarPinned ? "opacity-0 pointer-events-none" : "opacity-100"
            }`}
          >
            <PanelLeftOpen className="w-4 h-4" />
          </button>
        </div>

        {/* The toggle to collapse sidebar, injected inside the header space if needed. Actually it's cleaner to let the layout provide an absolute button, but we want it to be part of the header if possible. We can just overlay it. */}
        {isSidebarPinned && (
          <div className="hidden md:flex absolute top-5 left-6 z-20">
            <button
              onClick={() => setIsSidebarPinned(false)}
              className="p-1 text-stone-400 hover:text-stone-900 dark:hover:text-stone-100 transition-colors"
              title="Hide Sidebar"
            >
              <PanelLeftClose className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* To prevent content from jumping behind the pin button, we add a padding wrapper or let child headers handle it. The child headers in Dashboard and JournalEntry have enough left padding. */}
        {children}
      </div>

      {showSettings && (
        <SettingsModal
          onClose={() => setShowSettings(false)}
          onOpenProfile={() => {
            setShowSettings(false);
            setShowProfile(true);
          }}
        />
      )}
      {(showProfile || needsOnboarding) && (
        <ProfileModal
          onClose={() => setShowProfile(false)}
          isOnboarding={needsOnboarding}
        />
      )}
    </div>
  );
}
