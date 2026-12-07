import React from "react";
import { motion, AnimatePresence } from "motion/react";
import { AlertTriangle } from "lucide-react";

export interface ConfirmDialogProps {
  isOpen: boolean;
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  onConfirm: () => void;
  onCancel: () => void;
  isDestructive?: boolean;
  disabled?: boolean;
  children?: React.ReactNode;
}

export function ConfirmDialog({
  isOpen,
  title,
  message,
  confirmText = "Confirm",
  cancelText = "Cancel",
  onConfirm,
  onCancel,
  isDestructive = false,
  disabled = false,
  children,
}: ConfirmDialogProps) {
  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 bg-stone-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="bg-white dark:bg-[#262626] rounded-2xl p-6 max-w-sm w-full shadow-2xl relative"
          >
            <div className="flex items-start gap-4 mb-4">
              <div
                className={`p-2 rounded-full ${isDestructive ? "bg-red-100 text-red-600" : "bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-300 "}`}
              >
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-serif text-stone-900 dark:text-stone-100 mb-1">
                  {title}
                </h3>
                <p className="text-sm text-stone-600 dark:text-stone-300 leading-relaxed">
                  {message}
                </p>
                {children}
              </div>
            </div>

            <div className="flex justify-end gap-3 mt-6">
              <button
                onClick={onCancel}
                className="px-4 py-2 text-sm font-medium text-stone-600 dark:text-stone-300 hover:text-stone-900 dark:hover:text-stone-100 hover:bg-stone-100 dark:hover:bg-stone-800 rounded-lg transition-colors"
              >
                {cancelText}
              </button>
              <button
                onClick={onConfirm}
                disabled={disabled}
                className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors ${
                  disabled ? "opacity-50 cursor-not-allowed bg-stone-300 dark:bg-stone-700 text-stone-500" : (isDestructive ? "bg-red-600 dark:bg-red-600 text-white hover:bg-red-700 dark:hover:bg-red-500" : "bg-stone-900 text-white hover:bg-stone-800")
                }`}
              >
                {confirmText}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
