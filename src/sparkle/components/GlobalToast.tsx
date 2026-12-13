// @ts-nocheck -- ported as-is from the original Sparkle project, which was not written for this strict TypeScript setup.
import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Bell,
  Camera,
  Images,
  MoreHorizontal,
  PanelLeft,
  Search,
  Settings,
  Tv,
  X,
} from "@/sparkle/components/FluentRegularIcons";
import { AppToastDetail, AppToastSource } from "../utils/toast";
import { TOAST_NOTIFICATION_SOUND_SRC } from "../constants/assets";
import {
  FLOAT_BAR_BOTTOM_GAP_PX,
  MOBILE_TASKBAR_HEIGHT_PX,
  REIMAGINED_TOP_BAR_HEIGHT_PX,
  getTaskbarThicknessPx,
  useSettings,
} from "../hooks/useSettings";
import { ensureNotificationListener } from "../services/notificationStore";

const TOAST_SOURCES: Record<AppToastSource, { label: string; Icon: typeof Settings }> = {
  settings: { label: "Preferences", Icon: Settings },
  search: { label: "Search", Icon: Search },
  sidebar: { label: "Sidebar", Icon: PanelLeft },
  "live-tv": { label: "Live TV", Icon: Tv },
  gallery: { label: "Photos (Legacy)", Icon: Images },
  camera: { label: "Camera", Icon: Camera },
};

const formatActionText = (text: string) => {
  const trimmedText = text.trim();
  const enableMatch = trimmedText.match(/^Enable\s+(.+)$/i);
  if (enableMatch) return `Enabled "${enableMatch[1].trim()}"`;

  const disableMatch = trimmedText.match(/^Disable\s+(.+)$/i);
  if (disableMatch) return `Disabled "${disableMatch[1].trim()}"`;

  const changeMatch = trimmedText.match(/^Changed\s+(.+?)\s+to\s+(.+)$/i);
  if (changeMatch) return `Changed "${changeMatch[1].trim()}" to "${changeMatch[2].trim()}"`;

  const switchMatch = trimmedText.match(/^Switched to\s+(.+)$/i);
  if (switchMatch) return `Switched to "${switchMatch[1].trim()}"`;

  return trimmedText;
};

export const GlobalToast: React.FC = () => {
  const { settings } = useSettings();
  const [toast, setToast] = useState<AppToastDetail | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const isLightMode = settings.theme === "light";
  const isWindowsMode = settings.windowsMode !== false;
  const isMobileMode = Boolean(settings.mobileMode);
  const isReimaginedDockbar = isWindowsMode && !isMobileMode && Boolean(settings.reimaginedDockbar);
  const taskbarLocation = isMobileMode ? "bottom" : settings.taskbarLocation || "bottom";
  const effectiveMenuBarHeight =
    isReimaginedDockbar && !settings.autoHideMenuBar ? REIMAGINED_TOP_BAR_HEIGHT_PX : 0;
  const isFloating = !isMobileMode && !isReimaginedDockbar && Boolean(settings.floatBar);
  const isTaskDockAutoHidden = !isMobileMode && Boolean(settings.autoHideTaskDock);
  const taskbarThickness = isMobileMode
    ? MOBILE_TASKBAR_HEIGHT_PX
    : getTaskbarThicknessPx(settings.taskbarScale, isFloating, taskbarLocation);
  const taskbarClearance = isTaskDockAutoHidden
    ? 14
    : taskbarThickness + (isFloating ? FLOAT_BAR_BOTTOM_GAP_PX : 0) + 12;

  const toastPositionStyle: React.CSSProperties = !isWindowsMode
    ? { bottom: "20px", right: "20px" }
    : isMobileMode
      ? { bottom: `${MOBILE_TASKBAR_HEIGHT_PX + 12}px`, right: "12px" }
      : taskbarLocation === "top"
        ? { top: `${effectiveMenuBarHeight + taskbarClearance}px`, right: "14px" }
        : taskbarLocation === "right"
          ? { bottom: "14px", right: `${taskbarClearance}px` }
          : taskbarLocation === "bottom"
            ? { bottom: `${taskbarClearance}px`, right: "14px" }
            : { bottom: "14px", right: "14px" };

  useEffect(() => {
    ensureNotificationListener();
    try {
      const audio = new Audio(TOAST_NOTIFICATION_SOUND_SRC);
      audio.preload = "auto";
      audio.volume = 0.65;
      audioRef.current = audio;
    } catch (e) {
      console.warn("Init toast audio failed", e);
    }
  }, []);

  useEffect(() => {
    const handleShowToast = (e: Event) => {
      const customEvent = e as CustomEvent<AppToastDetail>;
      if (!customEvent.detail || (!customEvent.detail.message && !customEvent.detail.title)) return;

      if (timerRef.current) clearTimeout(timerRef.current);
      setToast(customEvent.detail);

      // Play Windows Notify System Generic sound
      try {
        if (audioRef.current) {
          audioRef.current.currentTime = 0;
          audioRef.current.play().catch(() => {
            try {
              const fallbackAudio = new Audio(TOAST_NOTIFICATION_SOUND_SRC);
              fallbackAudio.volume = 0.65;
              fallbackAudio.play().catch(() => {});
            } catch {}
          });
        } else {
          const freshAudio = new Audio(TOAST_NOTIFICATION_SOUND_SRC);
          freshAudio.volume = 0.65;
          freshAudio.play().catch(() => {});
        }
      } catch (err) {
        console.warn("Toast sound play error:", err);
      }

      const displayDuration = customEvent.detail.duration || 4500;
      timerRef.current = setTimeout(() => {
        setToast(null);
      }, displayDuration);
    };

    window.addEventListener("app:show-toast", handleShowToast);
    return () => {
      window.removeEventListener("app:show-toast", handleShowToast);
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const rawMessage =
    typeof toast?.message === "string"
      ? toast.message
      : toast?.message && typeof toast.message === "object"
        ? String((toast.message as { message?: unknown; title?: unknown }).message ?? "")
        : "";
  let titleText = typeof toast?.title === "string" ? toast.title : undefined;
  let descText = typeof toast?.description === "string" ? toast.description : undefined;

  if (toast && !titleText) {
    if (rawMessage.includes("\n")) {
      const parts = rawMessage.split("\n");
      titleText = parts[0];
      descText = descText || parts.slice(1).join("\n");
    } else {
      titleText = rawMessage;
    }
  } else if (toast && !descText && rawMessage && rawMessage !== titleText) {
    descText = rawMessage;
  }

  const sourceConfig = toast?.source ? TOAST_SOURCES[toast.source] : undefined;
  const SourceIcon = sourceConfig?.Icon ?? Bell;
  const sourceName = sourceConfig?.label ?? toast?.appName ?? "App";
  const actionText = formatActionText(
    [titleText, descText].filter(Boolean).join(" — ") || rawMessage || "",
  );

  const blurEnabled = settings.spatialGlass !== false;

  return (
    <AnimatePresence>
      {toast && (
        <motion.div
          id="windows-global-toast"
          key={toast.id || toast.message}
          role="status"
          aria-live="polite"
          initial={settings.reduceAllMotion ? false : { opacity: 0, x: 120, scale: 0.96 }}
          animate={{ opacity: 1, x: 0, scale: 1 }}
          exit={
            settings.reduceAllMotion
              ? { opacity: 0, transition: { duration: 0 } }
              : {
                  opacity: 0,
                  x: 140,
                  scale: 0.95,
                  transition: { duration: 0.24, ease: [0.4, 0, 0.2, 1] },
                }
          }
          transition={
            settings.reduceAllMotion ? { duration: 0 } : { duration: 0.34, ease: [0.16, 1, 0.3, 1] }
          }
          className="fixed z-[9999999] pointer-events-auto w-[360px] max-w-[calc(100vw-24px)] rounded-[12px] p-3.5 sm:p-4 border-0 outline-none text-[#111827] dark:text-white shadow-[0_12px_32px_rgba(0,0,0,0.22)] dark:shadow-[0_18px_44px_rgba(0,0,0,0.48)] select-none transition-colors duration-150"
          style={{
            ...toastPositionStyle,
            backgroundColor: isLightMode
              ? blurEnabled
                ? "rgba(226, 233, 243, 0.76)"
                : "rgba(235, 240, 248, 0.96)"
              : blurEnabled
                ? "rgba(28, 30, 36, 0.80)"
                : "rgba(28, 30, 36, 0.96)",
            backdropFilter: blurEnabled ? "blur(36px) saturate(165%)" : "none",
            WebkitBackdropFilter: blurEnabled ? "blur(36px) saturate(165%)" : "none",
            border: "none",
            outline: "none",
            fontFamily:
              "'Segoe UI Variable Text', 'Segoe UI', system-ui, -apple-system, sans-serif",
          }}
        >
          <div className="flex items-center justify-between mb-2 select-none">
            <div className="flex min-w-0 items-center gap-2 text-[12px] font-normal text-[#374151] dark:text-[#cbd5e1]">
              <SourceIcon
                className="h-4 w-4 shrink-0 text-[#374151] dark:text-[#cbd5e1]"
                aria-hidden="true"
              />
              <span className="truncate font-normal tracking-tight">Notification</span>
            </div>

            <div className="flex items-center gap-1 shrink-0 text-[#4b5563] dark:text-[#94a3b8]">
              <button
                type="button"
                title="Options"
                aria-label="Copy notification details"
                onClick={(e) => {
                  e.stopPropagation();
                  if (navigator.clipboard && actionText) {
                    navigator.clipboard.writeText(
                      [sourceName, actionText].filter(Boolean).join(" — "),
                    );
                  }
                }}
                className="w-6 h-6 rounded flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/10 text-[#4b5563] dark:text-[#94a3b8] hover:text-[#111827] dark:hover:text-white transition-colors cursor-pointer border-0 outline-none bg-transparent"
              >
                <MoreHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                title="Close"
                aria-label="Close notification"
                onClick={(e) => {
                  e.stopPropagation();
                  setToast(null);
                }}
                className="w-6 h-6 rounded flex items-center justify-center hover:bg-black/10 dark:hover:bg-white/15 text-[#4b5563] dark:text-[#94a3b8] hover:text-[#111827] dark:hover:text-white transition-colors cursor-pointer border-0 outline-none bg-transparent"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="space-y-0.5">
            <div className="text-[13.5px] font-medium text-[#111827] dark:text-[#f1f5f9] leading-snug break-words">
              {sourceName}
            </div>
            <div
              className="text-[12.5px] text-[#4b5563] dark:text-[#cbd5e1]/80 leading-normal break-words"
              style={{ fontWeight: 400 }}
            >
              {actionText}
            </div>
          </div>

          {/* Quick action button (if provided) */}
          {toast.actionLabel && toast.onAction && (
            <div className="mt-3 pt-2 flex justify-end border-t border-black/[0.06] dark:border-white/[0.08]">
              <button
                type="button"
                onClick={() => {
                  toast.onAction?.();
                  setToast(null);
                }}
                className="px-3 py-1 rounded-[6px] bg-[#005fb8] hover:bg-[#0067c0] dark:bg-[#4cc2ff] dark:hover:bg-[#6bd0ff] text-white dark:text-black font-semibold text-xs transition-colors cursor-pointer border-0 outline-none shadow-none"
              >
                {toast.actionLabel}
              </button>
            </div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default GlobalToast;
