// @ts-nocheck -- ported as-is from the original Sparkle project, which was not written for this strict TypeScript setup.
import React, { useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { useSettings } from "../hooks/useSettings";
import { modalDialogVariants, modalBackdropVariants } from "../utils/animations";

interface UnsavedNoteModalProps {
  isOpen: boolean;
  noteTitle: string;
  onSave: () => void;
  onDiscard: () => void;
  onCancel: () => void;
}

export const UnsavedNoteModal: React.FC<UnsavedNoteModalProps> = ({
  isOpen,
  noteTitle,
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

  const displayTitle = noteTitle?.trim() || "Untitled note";

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          key="unsaved-note-modal-container"
          id="unsaved-note-modal-container"
          className="fixed inset-0 z-[9999] flex items-center justify-center p-4 sm:p-6 select-none"
        >
          {/* Backdrop */}
          <motion.div
            key="unsaved-note-modal-backdrop"
            id="unsaved-note-modal-backdrop"
            variants={modalBackdropVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            onClick={onCancel}
            className="fixed inset-0 bg-black/50 backdrop-blur-xs"
          />

          {/* Dialog Modal Box - WinUI 3 Fluent ContentDialog */}
          <motion.div
            key="unsaved-note-modal-dialog"
            id="unsaved-note-modal-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="unsaved-note-modal-title"
            variants={modalDialogVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            className="fluent-modal-dialog relative z-10 w-full max-w-[360px] text-[#1d1d1f] dark:text-[#f5f5f7]"
          >
            {/* Header & Body Content */}
            <div className="p-6 pb-4">
              <div className="w-[54px] h-[54px] rounded-[14px] bg-gradient-to-b from-[#ffd45c] to-[#f4b400] shadow-[0_6px_16px_rgba(244,180,0,0.28),inset_0_1px_0_rgba(255,255,255,0.55)] flex items-center justify-center mb-4">
                <svg
                  className="w-7 h-7 text-white"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.1"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                  <polyline points="14 2 14 8 20 8" />
                  <line x1="8" y1="13" x2="16" y2="13" />
                  <line x1="8" y1="17" x2="13" y2="17" />
                </svg>
              </div>

              <h2
                id="unsaved-note-modal-title"
                className="text-[18px] font-bold text-[#1d1d1f] dark:text-white tracking-tight leading-snug"
              >
                Save your changes?
              </h2>

              <p
                id="unsaved-note-modal-description"
                className="text-[13.5px] text-[#3a3a3c] dark:text-white/75 leading-relaxed mt-2 font-normal"
              >
                &ldquo;{displayTitle}&rdquo; is not saved yet. Any unsaved edits will be lost if you
                leave without saving.
              </p>
            </div>

            {/* Footer Actions */}
            <div className="fluent-modal-footer">
              <button
                type="button"
                id="unsaved-note-discard-btn"
                onClick={onDiscard}
                className="fluent-btn-secondary cursor-pointer"
              >
                Discard
              </button>

              <button
                type="button"
                id="unsaved-note-save-btn"
                onClick={onSave}
                className="fluent-btn-primary cursor-pointer"
              >
                Save
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
