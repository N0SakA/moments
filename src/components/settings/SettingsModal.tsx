import React, { useState } from "react";
import { X, Monitor, Sun, Moon, LogOut, Trash2 } from "lucide-react";
import { useTheme } from "../../contexts/ThemeContext";
import { useAuth } from "../../contexts/AuthContext";
import { signOut, GoogleAuthProvider, reauthenticateWithPopup } from "firebase/auth";
import { auth } from "../../lib/firebase";
import { ConfirmDialog } from "../ui/ConfirmDialog";

export default function SettingsModal({
  onClose,
  onOpenProfile,
}: {
  onClose: () => void;
  onOpenProfile: () => void;
}) {
  const { theme, setTheme } = useTheme();
  const { user } = useAuth();
  
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleteInput, setDeleteInput] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  const handleSignOut = () => {
    signOut(auth);
    onClose();
  };


  const handleDeleteAccount = async () => {
    if (!user) return;
    setDeleting(true);
    setDeleteError("");
    
    try {
      // Safely force re-authentication without passwords
      const provider = new GoogleAuthProvider();
      await reauthenticateWithPopup(user, provider);
      
      const token = await user.getIdToken(true);
      const res = await fetch("/api/account/delete", {

        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        }
      });
      
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to delete account");
      }
      
      // Account deleted securely on backend. Client should automatically be signed out.
      setShowDeleteConfirm(false);
      onClose();
      // Force reload to clear all states just in case
      window.location.href = "/";
      
    } catch (err: any) {
      console.error("Account deletion failed:", err);
      setDeleteError(err.message || "An error occurred during account deletion. Please try again or contact support.");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/40 p-4">
        <div className="bg-white dark:bg-stone-950 rounded-2xl shadow-xl w-full max-w-md overflow-hidden relative">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-2 text-stone-400 hover:bg-stone-100 dark:hover:bg-stone-800 hover:text-stone-900 dark:hover:text-stone-100 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
          
          <div className="p-6 sm:p-8">
            <h2 className="text-2xl font-serif text-stone-900 dark:text-stone-100 mb-6">
              Settings
            </h2>

            <div className="space-y-8">
              {/* Appearance Section */}
              <section>
                <h3 className="text-xs font-bold text-stone-800 dark:text-stone-200 uppercase tracking-wider mb-3">
                  Appearance
                </h3>
                <div className="pt-1">
                  <label className="block text-sm font-medium text-stone-700 dark:text-stone-300 mb-2">
                    Theme
                  </label>
                  <div className="flex bg-stone-100 dark:bg-stone-900 p-1 rounded-xl border border-stone-200 dark:border-stone-800">
                    <button
                      type="button"
                      onClick={() => setTheme("system")}
                      className={`flex-1 flex items-center justify-center gap-2 px-3 py-2 text-sm font-medium rounded-lg transition-colors ${theme === "system" ? "bg-white dark:bg-stone-800 text-stone-900 dark:text-stone-100 shadow-sm" : "text-stone-500 dark:text-stone-400 hover:text-stone-700 dark:hover:text-stone-300"}`}
                    >
                      <Monitor className="w-4 h-4" /> System
                    </button>
                    <button
                      type="button"
                      onClick={() => setTheme("light")}
                      className={`flex-1 flex items-center justify-center gap-2 px-3 py-2 text-sm font-medium rounded-lg transition-colors ${theme === "light" ? "bg-white dark:bg-stone-800 text-stone-900 dark:text-stone-100 shadow-sm" : "text-stone-500 dark:text-stone-400 hover:text-stone-700 dark:hover:text-stone-300"}`}
                    >
                      <Sun className="w-4 h-4" /> Light
                    </button>
                    <button
                      type="button"
                      onClick={() => setTheme("dark")}
                      className={`flex-1 flex items-center justify-center gap-2 px-3 py-2 text-sm font-medium rounded-lg transition-colors ${theme === "dark" ? "bg-white dark:bg-stone-800 text-stone-900 dark:text-stone-100 shadow-sm" : "text-stone-500 dark:text-stone-400 hover:text-stone-700 dark:hover:text-stone-300"}`}
                    >
                      <Moon className="w-4 h-4" /> Dark
                    </button>
                  </div>
                </div>
              </section>

              {/* Profile Section */}
              <section>
                <h3 className="text-xs font-bold text-stone-800 dark:text-stone-200 uppercase tracking-wider mb-3">
                  Profile
                </h3>
                <button
                  onClick={() => {
                    onClose();
                    onOpenProfile();
                  }}
                  className="w-full bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-800 hover:bg-stone-100 dark:hover:bg-stone-800 text-stone-900 dark:text-stone-100 rounded-lg py-2.5 px-4 font-medium transition-colors text-left text-sm"
                >
                  View / Edit Profile
                </button>
              </section>

              {/* Account Section */}
              <section>
                <h3 className="text-xs font-bold text-stone-800 dark:text-stone-200 uppercase tracking-wider mb-3">
                  Account
                </h3>
                <div className="space-y-3">
                  <button
                    onClick={handleSignOut}
                    className="w-full bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-800 hover:bg-stone-100 dark:hover:bg-stone-800 text-stone-900 dark:text-stone-100 rounded-lg py-2.5 px-4 font-medium flex items-center justify-center gap-2 transition-colors text-sm"
                  >
                    <LogOut className="w-4 h-4" /> Log Out
                  </button>
                  <button
                    onClick={() => {
                      setDeleteInput("");
                      setDeleteError("");
                      setShowDeleteConfirm(true);
                    }}
                    className="w-full bg-white dark:bg-stone-950 border border-red-200 dark:border-red-900/50 hover:bg-red-50 dark:hover:bg-red-900/20 text-red-600 dark:text-red-400 rounded-lg py-2.5 px-4 font-medium flex items-center justify-center gap-2 transition-colors text-sm"
                  >
                    <Trash2 className="w-4 h-4" /> Delete Account
                  </button>
                </div>
              </section>
            </div>
          </div>
        </div>
      </div>

      {showDeleteConfirm && (
        <ConfirmDialog
          isOpen={showDeleteConfirm}
          title="Delete your account?"
          message="This permanently removes your account and associated personal journal data. This action cannot be undone."
          confirmText={deleting ? "Deleting..." : "Delete Account"}
          onConfirm={handleDeleteAccount}
          onCancel={() => setShowDeleteConfirm(false)}
          isDestructive={true}
          disabled={deleteInput !== "DELETE" || deleting}
        >
          <div className="mt-4 mb-2">
            <label className="block text-sm font-medium text-stone-700 dark:text-stone-300 mb-2">
              Type DELETE to confirm
            </label>
            <input
              type="text"
              value={deleteInput}
              onChange={(e) => setDeleteInput(e.target.value)}
              placeholder="DELETE"
              className="w-full bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-lg px-3 py-2 text-stone-900 dark:text-stone-100 placeholder:text-stone-400 dark:placeholder:text-stone-500 focus:outline-none focus:ring-2 focus:ring-red-500/50"
            />
          </div>
          {deleteError && (
            <p className="mt-2 text-sm text-red-600 dark:text-red-400 p-2 bg-red-50 dark:bg-red-900/20 rounded-md border border-red-100 dark:border-red-900/50">
              {deleteError}
            </p>
          )}
        </ConfirmDialog>
      )}
    </>
  );
}
