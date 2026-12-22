// @ts-nocheck -- ported as-is from the original Sparkle project, which was not written for this strict TypeScript setup.
import React, { useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { useSettings } from "../hooks/useSettings";
import { modalDialogVariants, modalBackdropVariants } from "../utils/animations";

interface UnsavedSettingsModalProps {
  isOpen: boolean;
  onSave: () => void;
  onDiscard: () => void;
  onCancel: () => void;
}

export const UnsavedSettingsModal: React.FC<UnsavedSettingsModalProps> = ({
  isOpen,
  onSave,
  onDiscard,
  onCancel,
}) => {
  const { settings } = useSettings();

  // Listen for Escape key to cancel
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        onCancel();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onCancel]);

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          key="unsaved-settings-modal-container"
          id="unsaved-settings-modal-container"
          className="fixed inset-0 z-9999 flex items-center justify-center p-4 sm:p-6 select-none"
        >
          {/* Backdrop */}
          <motion.div
            key="unsaved-settings-modal-backdrop"
            id="unsaved-settings-modal-backdrop"
            variants={modalBackdropVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            onClick={onCancel}
            className="fixed inset-0 bg-black/50 backdrop-blur-xs"
          />

          {/* Dialog Modal Box - Fluent Design ContentDialog */}
          <motion.div
            key="unsaved-settings-modal-dialog"
            id="unsaved-settings-modal-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="unsaved-settings-modal-title"
            variants={modalDialogVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            className="fluent-modal-dialog relative z-10 w-full max-w-[360px] text-[#1d1d1f] dark:text-[#f5f5f7]"
          >
            {/* Header & Body Content */}
            <div className="p-6 pb-4">
              <div className="w-[54px] h-[54px] rounded-[14px] bg-gradient-to-b from-[#989aa2] to-[#6e7078] shadow-[0_6px_16px_rgba(0,0,0,0.22),inset_0_1px_0_rgba(255,255,255,0.4)] flex items-center justify-center mb-4">
                <svg
                  className="w-7 h-7 text-white"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <circle cx="12" cy="12" r="3" />
                  <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c0 .66.39 1.26 1 1.51.16.07.33.1.51.1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
                </svg>
              </div>

              <h2
                id="unsaved-settings-modal-title"
                className="text-[18px] font-bold text-[#1d1d1f] dark:text-white tracking-tight leading-snug"
              >
                Save your changes?
              </h2>

              <p
                id="unsaved-settings-modal-description"
                className="text-[13.5px] text-[#3a3a3c] dark:text-white/75 leading-relaxed mt-2 font-normal"
              >
                If you leave now, your recent preference changes will be discarded. Do you want to
                save them first?
              </p>
            </div>

            {/* Actions Footer */}
            <div className="fluent-modal-footer">
              <button
                type="button"
                id="btn-unsaved-settings-keep-current"
                onClick={onDiscard}
                className="fluent-btn-secondary cursor-pointer"
              >
                Don&apos;t Save
              </button>

              <button
                type="button"
                id="btn-unsaved-settings-save-changes"
                onClick={onSave}
                className="fluent-btn-primary cursor-pointer"
              >
                Save Changes
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
