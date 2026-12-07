import { MomentsLogo } from "../ui/MomentsLogo";
import { NavLink } from "react-router";
import {
  BookOpen,
  Star,
  Archive,
  Trash2,
  Plus,
  Menu,
  Settings,
  Calendar,
  Mic,
  Sparkles,
  Image as ImageIcon,
  Brain,
} from "lucide-react";
import { useAuth } from "../../contexts/AuthContext";
import { auth } from "../../lib/firebase";
import { useState } from "react";

export default function Sidebar({
  onCreateEntry,
  onOpenProfile,
  onOpenSettings,
  isPinned,
  isHovered,
  setHovered,
}: {
  onCreateEntry?: () => void;
  onOpenProfile?: () => void;
  onOpenSettings?: () => void;
  isPinned: boolean;
  isHovered: boolean;
  setHovered: (v: boolean) => void;
}) {
  const { user, profile } = useAuth();
  const [isOpen, setIsOpen] = useState(false); // Mobile state

  
  const navGroups = [
    {
      items: [
        { icon: BookOpen, label: "All Notes", to: "/dashboard" },
        { icon: Star, label: "Priority", to: "/dashboard?filter=priority" },
        { icon: Calendar, label: "Planner", to: "/planner" },
      ],
    },
    {
      items: [
        { icon: Mic, label: "Magic Capture", to: "/magic-capture" },
        { icon: Sparkles, label: "Ask My Past Self", to: "/ask-past-self" },
        { icon: Brain, label: "Memory Lens", to: "/memory-lens" },
      ],
    },
    {
      items: [{ icon: ImageIcon, label: "Life Cards", to: "/life-cards" }],
    },
    {
      items: [
        { icon: Archive, label: "Archive", to: "/dashboard?filter=archive" },
        { icon: Trash2, label: "Trash", to: "/dashboard?filter=bin" },
      ],
    },
  ];

  // Determine if sidebar is visible on desktop
  const isDesktopVisible = isPinned || isHovered;

  return (
    <>
      {/* Mobile Toggle */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="md:hidden fixed top-4 left-4 z-50 p-2 bg-white dark:bg-[#262626] rounded-lg shadow-sm border border-stone-200 dark:border-stone-800 text-stone-600 dark:text-stone-300"
      >
        <Menu className="w-5 h-5" />
      </button>

      {/* Desktop Hover Edge */}
      {!isPinned && (
        <div
          className="hidden md:block fixed inset-y-0 left-0 w-4 z-30"
          onMouseEnter={() => setHovered(true)}
        />
      )}

      {/* Sidebar */}
      <div
        onMouseLeave={() => setHovered(false)}
        className={`
        fixed inset-y-0 left-0 z-40 w-64 bg-[#FAF9F7] dark:bg-[#1A1A1A] border-r border-stone-200 dark:border-stone-800 flex flex-col transition-transform duration-300 ease-in-out
        ${isOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"}
        md:${isDesktopVisible ? "translate-x-0" : "-translate-x-full"}
      `}
      >
        <div className="p-4 flex flex-col h-full">
          {/* Header */}
          <div className="px-2 mb-8 mt-2 md:mt-0">
            <MomentsLogo variant="standard" className="h-8" />
          </div>

          {/* New Entry Button */}
          <button
            onClick={onCreateEntry}
            className="w-full bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 rounded-xl py-2.5 px-4 flex items-center justify-center gap-2 hover:bg-stone-800 dark:hover:bg-stone-200 transition-colors mb-6 shadow-sm"
          >
            <Plus className="w-4 h-4" />
            <span className="text-sm font-medium">New Entry</span>
          </button>

          {/* Navigation */}
          <nav className="flex-1 overflow-y-auto pr-2 -mr-2">
            <div className="space-y-6">
              {navGroups.map((group, groupIdx) => (
                <div key={groupIdx} className="space-y-1">
                  {group.items.map((item) => (
                    <NavLink
                      key={item.label}
                      to={item.to}
                      end={item.to === "/dashboard"}
                      onClick={() => setIsOpen(false)}
                      className={({ isActive }) => `
                        flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors
                        ${
                          isActive
                            ? "bg-stone-200/60 dark:bg-stone-800 text-stone-900 dark:text-stone-100 font-medium"
                            : "text-stone-600 dark:text-stone-400 hover:bg-stone-200/40 dark:hover:bg-stone-800 hover:text-stone-900 dark:hover:text-stone-100"
                        }
                      `}
                    >
                      <item.icon className="w-4 h-4 opacity-70" />
                      {item.label}
                    </NavLink>
                  ))}
                </div>
              ))}
            </div>
          </nav>

          {/* User Footer */}
          <div className="pt-4 border-t border-stone-200 dark:border-stone-800 mt-4 space-y-2">
            <button
              onClick={onOpenProfile}
              className="w-full text-left px-3 py-2 flex flex-col gap-1 rounded-lg hover:bg-stone-200/50 dark:hover:bg-stone-800 transition-colors"
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-stone-200 dark:bg-stone-700 flex items-center justify-center text-stone-600 dark:text-stone-300 font-medium text-sm flex-shrink-0">
                  {(profile?.displayName || user?.displayName || "J")[0].toUpperCase()}
                </div>
                <div className="flex flex-col overflow-hidden">
                  <span className="text-sm font-medium text-stone-900 dark:text-stone-100 truncate">
                    {profile?.displayName || user?.displayName || "Journaler"}
                  </span>
                  <span
                    className="text-xs text-stone-500 dark:text-stone-400 truncate"
                    title={user?.email || ""}
                  >
                    {user?.email}
                  </span>
                </div>
              </div>
            </button>
            
            <button
              onClick={onOpenSettings}
              className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors text-stone-600 dark:text-stone-400 hover:bg-stone-200/40 dark:hover:bg-stone-800 hover:text-stone-900 dark:hover:text-stone-100"
            >
              <Settings className="w-4 h-4 opacity-70" />
              Settings
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-stone-900/20 backdrop-blur-sm z-30 md:hidden transition-opacity"
          onClick={() => setIsOpen(false)}
        />
      )}
    </>
  );
}
