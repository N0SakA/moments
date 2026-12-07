import React from "react";
import { motion, AnimatePresence } from "motion/react";
import { X, AlertCircle } from "lucide-react";

export interface ToastProps {
  message: string | null;
  onClose: () => void;
}

export function ErrorToast({ message, onClose }: ToastProps) {
  return (
    <AnimatePresence>
      {message && (
        <motion.div
          initial={{ opacity: 0, y: 50, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 flex items-center gap-3 bg-red-50 dark:bg-red-900/50 text-red-900 dark:text-red-100 px-4 py-3 rounded-xl shadow-lg border border-red-100 dark:border-red-900/50"
        >
          <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400 dark:text-red-400 flex-shrink-0" />
          <p className="text-sm font-medium">{message}</p>
          <button
            onClick={onClose}
            className="p-1 hover:bg-red-100 dark:hover:bg-red-900/50 rounded-lg transition-colors ml-2"
          >
            <X className="w-4 h-4 text-red-600 dark:text-red-400" />
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
