import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import { SearchSparkle24Regular, SlideTextCursor24Regular } from "@fluentui/react-icons";
import {
  ArrowLeft,
  Check,
  ClipboardList,
  ClipboardPaste,
  Pin,
  PinOff,
  Settings,
  Trash2,
  X,
} from "./FluentRegularIcons";
import { REIMAGINED_TOP_BAR_HEIGHT_PX } from "../hooks/useSettings";
import {
  addClipboardItem,
  clearClipboardHistory,
  getClipboardHistory,
  removeClipboardItem,
  togglePinClipboardItem,
  type ClipboardItem,
} from "../utils/clipboardHistory";
import { showAppToast } from "../utils/toast";

interface CharmsBarProps {
  isEnabled: boolean;
  isDesktopRevealed: boolean;
  isLightMode: boolean;
  spatialGlass: boolean;
  animateDockFlyouts: boolean;
  isReimaginedDockbar: boolean;
  autoHideMenuBar?: boolean;
  onOpenMissionControls: () => void;
  onOpenBegin: () => void;
  onOpenSearch: () => void;
  onOpenSettings: () => void;
}

const WINUI_EASE = [0.16, 1, 0.3, 1] as const;

function formatClipboardTimestamp(timestamp: number): string {
  try {
    return new Intl.DateTimeFormat(undefined, {
      hour: "numeric",
      minute: "2-digit",
    }).format(new Date(timestamp));
  } catch {
    return "";
  }
}

export const CharmsBar: React.FC<CharmsBarProps> = ({
  isEnabled,
  isDesktopRevealed,
  isLightMode,
  spatialGlass,
  animateDockFlyouts,
  isReimaginedDockbar,
  autoHideMenuBar = false,
  onOpenMissionControls,
  onOpenBegin,
  onOpenSearch,
  onOpenSettings,
}) => {
  const [isRailOpen, setIsRailOpen] = useState(false);
  const [isClipboardOpen, setIsClipboardOpen] = useState(false);
  const [clipboardItems, setClipboardItems] = useState<ClipboardItem[]>(() =>
    getClipboardHistory(),
  );
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const railRef = useRef<HTMLElement | null>(null);
  const clipboardRef = useRef<HTMLElement | null>(null);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const copiedTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const cancelCloseTimer = useCallback(() => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }, []);

  const openRail = useCallback(() => {
    if (!isEnabled || !isDesktopRevealed) return;
    cancelCloseTimer();
    setIsRailOpen(true);
  }, [isEnabled, isDesktopRevealed, cancelCloseTimer]);

  const scheduleCloseRail = useCallback(() => {
    cancelCloseTimer();
    closeTimerRef.current = setTimeout(() => {
      closeTimerRef.current = null;
      setIsRailOpen(false);
    }, 260);
  }, [cancelCloseTimer]);

  useEffect(() => {
    if (!isEnabled || !isDesktopRevealed) {
      cancelCloseTimer();
      setIsRailOpen(false);
      setIsClipboardOpen(false);
    }
  }, [isEnabled, isDesktopRevealed, cancelCloseTimer]);

  useEffect(() => {
    return () => {
      if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
      if (copiedTimerRef.current) clearTimeout(copiedTimerRef.current);
    };
  }, []);

  useEffect(() => {
    const syncClipboard = () => {
      setClipboardItems(getClipboardHistory());
    };
    syncClipboard();
    window.addEventListener("waves_clipboard_updated", syncClipboard);
    window.addEventListener("storage", syncClipboard);
    return () => {
      window.removeEventListener("waves_clipboard_updated", syncClipboard);
      window.removeEventListener("storage", syncClipboard);
    };
  }, []);

  // Reveal Charms Bar if pointer reaches the physical right screen edge or right corners
  useEffect(() => {
    if (!isEnabled || !isDesktopRevealed) return;
    const handleWindowMouseMove = (e: MouseEvent) => {
      const w = window.innerWidth;
      if (w <= 0) return;
      if (e.clientX >= w - 4 && !isClipboardOpen) {
        openRail();
      }
    };
    window.addEventListener("mousemove", handleWindowMouseMove, { passive: true });
    return () => window.removeEventListener("mousemove", handleWindowMouseMove);
  }, [isEnabled, isDesktopRevealed, isClipboardOpen, openRail]);

  // Dismiss on Escape or outside pointerdown
  useEffect(() => {
    if (!isRailOpen && !isClipboardOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsRailOpen(false);
        setIsClipboardOpen(false);
      }
    };
    const handlePointerDown = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      if (railRef.current?.contains(target) || clipboardRef.current?.contains(target)) {
        return;
      }
      if (target.closest("[data-charms-hotspot='true']")) return;
      setIsRailOpen(false);
      setIsClipboardOpen(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    document.addEventListener("mousedown", handlePointerDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("mousedown", handlePointerDown);
    };
  }, [isRailOpen, isClipboardOpen]);

  const dockGlassStyle: React.CSSProperties = useMemo(
    () => ({
      backgroundColor: isLightMode ? "rgba(226, 233, 243, 0.40)" : "rgba(28, 30, 36, 0.40)",
      backdropFilter: spatialGlass ? "blur(36px) saturate(165%)" : "none",
      WebkitBackdropFilter: spatialGlass ? "blur(36px) saturate(165%)" : "none",
      border: isLightMode
        ? "1px solid rgba(255, 255, 255, 0.58)"
        : "1px solid rgba(255, 255, 255, 0.14)",
      boxShadow: isLightMode
        ? "0 12px 36px rgba(15, 23, 42, 0.16)"
        : "0 16px 44px rgba(0, 0, 0, 0.45)",
    }),
    [isLightMode, spatialGlass],
  );

  const pinnedItems = useMemo(
    () => clipboardItems.filter((item) => Boolean(item.pinned)),
    [clipboardItems],
  );
  const unpinnedItems = useMemo(
    () => clipboardItems.filter((item) => !item.pinned),
    [clipboardItems],
  );

  const handleCopyClipboardItem = async (item: ClipboardItem) => {
    try {
      await navigator.clipboard?.writeText(item.text);
    } catch {}
    setCopiedId(item.id);
    if (copiedTimerRef.current) clearTimeout(copiedTimerRef.current);
    copiedTimerRef.current = setTimeout(() => setCopiedId(null), 1400);
    showAppToast("Copied to clipboard", { appName: "Clipboard" });
  };

  const handlePasteFromDevice = async () => {
    try {
      if (navigator.clipboard?.readText) {
        const text = await navigator.clipboard.readText();
        if (text && text.trim()) {
          addClipboardItem(text);
          showAppToast("Added item from clipboard", { appName: "Clipboard" });
        }
      }
    } catch {
      showAppToast("Clipboard read permission unavailable", { appName: "Clipboard" });
    }
  };

  if (!isEnabled || !isDesktopRevealed || typeof document === "undefined") {
    return null;
  }

  const charmActions = [
    {
      id: "charm-mission-controls",
      label: "Mission Controls",
      icon: (
        <SlideTextCursor24Regular
          data-testid="charms-mission-control-icon"
          className="fluent-ui-regular w-[21px] h-[21px]"
        />
      ),
      onSelect: () => {
        setIsRailOpen(false);
        setIsClipboardOpen(false);
        onOpenMissionControls();
      },
    },
    {
      id: "charm-clipboard",
      label: "Clipboard",
      icon: <ClipboardList className="w-[21px] h-[21px]" />,
      onSelect: () => {
        setIsRailOpen(false);
        setClipboardItems(getClipboardHistory());
        setIsClipboardOpen(true);
      },
    },
    {
      id: "charm-begin",
      label: "Begin",
      icon: (
        <img
          src="/assets/aistudio/image_3602759f.png"
          alt=""
          draggable={false}
          className="w-[22px] h-[22px] object-contain select-none pointer-events-none"
        />
      ),
      onSelect: () => {
        setIsRailOpen(false);
        setIsClipboardOpen(false);
        onOpenBegin();
      },
    },
    {
      id: "charm-search",
      label: "Search",
      icon: <SearchSparkle24Regular className="fluent-ui-regular w-[21px] h-[21px]" />,
      onSelect: () => {
        setIsRailOpen(false);
        setIsClipboardOpen(false);
        onOpenSearch();
      },
    },
    {
      id: "charm-settings",
      label: "Settings",
      icon: <Settings className="w-[21px] h-[21px]" />,
      onSelect: () => {
        setIsRailOpen(false);
        setIsClipboardOpen(false);
        onOpenSettings();
      },
    },
  ];

  const renderClipboardRow = (item: ClipboardItem) => {
    const isCopied = copiedId === item.id;
    const isPinned = Boolean(item.pinned);
    return (
      <div
        key={item.id}
        data-clipboard-item-id={item.id}
        data-pinned={isPinned ? "true" : "false"}
        className={`group rounded-[10px] p-3 transition-colors border ${
          isLightMode
            ? "bg-white/65 hover:bg-white/90 border-black/[0.06]"
            : "bg-white/[0.06] hover:bg-white/[0.11] border-white/[0.08]"
        }`}
      >
        <div className="flex items-start gap-2">
          <button
            type="button"
            onClick={() => void handleCopyClipboardItem(item)}
            className="flex-1 min-w-0 text-left bg-transparent border-0 p-0 cursor-pointer text-inherit"
          >
            <p className="text-[13px] leading-[1.4] line-clamp-3 break-words whitespace-pre-wrap">
              {item.text}
            </p>
            <div className="mt-1.5 flex items-center gap-1.5 text-[11px] opacity-60">
              <span className="tabular-nums">{formatClipboardTimestamp(item.timestamp)}</span>
              {isPinned && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>Pinned</span>
                </>
              )}
              {isCopied && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-0.5 text-[#0067b8] dark:text-[#4cc2ff] font-medium opacity-100">
                    <Check className="w-3 h-3" />
                    Copied
                  </span>
                </>
              )}
            </div>
          </button>

          <div className="flex items-center gap-0.5 shrink-0">
            <button
              type="button"
              onClick={() => togglePinClipboardItem(item.id)}
              aria-label={isPinned ? "Unpin clipboard item" : "Pin clipboard item"}
              aria-pressed={isPinned}
              className={`w-7 h-7 rounded-[6px] flex items-center justify-center transition-colors cursor-pointer border-0 ${
                isPinned
                  ? "bg-[#0067b8]/15 text-[#0067b8] dark:bg-[#4cc2ff]/20 dark:text-[#4cc2ff]"
                  : "bg-transparent opacity-65 hover:opacity-100 hover:bg-black/[0.06] dark:hover:bg-white/[0.10]"
              }`}
            >
              {isPinned ? <PinOff className="w-3.5 h-3.5" /> : <Pin className="w-3.5 h-3.5" />}
            </button>
            <button
              type="button"
              onClick={() => removeClipboardItem(item.id)}
              aria-label="Delete clipboard item"
              className="w-7 h-7 rounded-[6px] bg-transparent opacity-65 hover:opacity-100 hover:bg-[#c42b1c] hover:text-white flex items-center justify-center transition-colors cursor-pointer border-0"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    );
  };

  return createPortal(
    <>
      {/* Windows 8-style right edge & top/bottom-right corner hover hotspots */}
      <div
        data-testid="charms-corner-top-right"
        data-charms-hotspot="true"
        aria-hidden="true"
        onMouseEnter={openRail}
        onPointerEnter={openRail}
        onMouseLeave={scheduleCloseRail}
        className="fixed top-0 right-0 w-[14px] h-[14px] z-[9040] bg-transparent"
      />
      <div
        data-testid="charms-corner-bottom-right"
        data-charms-hotspot="true"
        aria-hidden="true"
        onMouseEnter={openRail}
        onPointerEnter={openRail}
        onMouseLeave={scheduleCloseRail}
        className="fixed bottom-0 right-0 w-[14px] h-[14px] z-[9040] bg-transparent"
      />
      <div
        data-testid="charms-edge-hotspot"
        data-charms-hotspot="true"
        aria-hidden="true"
        onMouseEnter={openRail}
        onPointerEnter={openRail}
        onMouseLeave={scheduleCloseRail}
        className="fixed top-[14px] bottom-[14px] right-0 w-[6px] z-[9040] bg-transparent"
      />

      {/* WinUI 3 Charms Bar Rail */}
      <AnimatePresence>
        {isRailOpen && !isClipboardOpen && (
          <motion.nav
            ref={railRef}
            id="sodium-charms-bar"
            aria-label="Charms bar"
            initial={!animateDockFlyouts ? false : { opacity: 0, x: 24, scale: 0.98 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={
              !animateDockFlyouts
                ? { opacity: 0, transition: { duration: 0 } }
                : { opacity: 0, x: 24, scale: 0.98 }
            }
            transition={
              !animateDockFlyouts ? { duration: 0 } : { duration: 0.18, ease: WINUI_EASE }
            }
            onMouseEnter={cancelCloseTimer}
            onMouseLeave={scheduleCloseRail}
            style={dockGlassStyle}
            className={`fixed right-[10px] top-1/2 -translate-y-1/2 z-[9550] w-[96px] rounded-[16px] p-2 flex flex-col gap-1 select-none ${
              isLightMode ? "text-[#111827]" : "text-white"
            }`}
          >
            {charmActions.map((charm) => (
              <button
                key={charm.id}
                id={charm.id}
                type="button"
                onClick={charm.onSelect}
                className="w-full py-2.5 px-1.5 rounded-[10px] flex flex-col items-center justify-center gap-1.5 bg-transparent hover:bg-black/[0.06] dark:hover:bg-white/[0.10] active:scale-95 transition-all cursor-pointer border-0 outline-none text-inherit"
              >
                <span className="w-7 h-7 flex items-center justify-center shrink-0">
                  {charm.icon}
                </span>
                <span className="text-[11px] font-medium leading-[1.2] text-center whitespace-normal">
                  {charm.label}
                </span>
              </button>
            ))}
          </motion.nav>
        )}
      </AnimatePresence>

      {/* Windows 8-style Clipboard Sidebar with WinUI 3 & Dockbar glass */}
      <AnimatePresence>
        {isClipboardOpen && (
          <motion.aside
            ref={clipboardRef}
            id="sodium-charms-clipboard-sidebar"
            role="complementary"
            aria-label="Clipboard"
            initial={!animateDockFlyouts ? false : { opacity: 0, x: 340 }}
            animate={{ opacity: 1, x: 0 }}
            exit={
              !animateDockFlyouts
                ? { opacity: 0, transition: { duration: 0 } }
                : { opacity: 0, x: 340 }
            }
            transition={
              !animateDockFlyouts ? { duration: 0 } : { duration: 0.22, ease: WINUI_EASE }
            }
            style={{
              ...dockGlassStyle,
              top:
                isReimaginedDockbar && !autoHideMenuBar
                  ? `${REIMAGINED_TOP_BAR_HEIGHT_PX}px`
                  : "0px",
              borderTop: "none",
              borderRight: "none",
              borderBottom: "none",
            }}
            className={`fixed right-0 bottom-0 z-[9560] w-[336px] max-w-[92vw] flex flex-col select-none ${
              isLightMode ? "text-[#111827]" : "text-white"
            }`}
          >
            {/* Sidebar Header */}
            <div className="px-4 pt-4 pb-3 flex items-center justify-between gap-2 border-b border-black/[0.07] dark:border-white/[0.09]">
              <div className="flex items-center gap-2 min-w-0">
                <button
                  type="button"
                  onClick={() => {
                    setIsClipboardOpen(false);
                    setIsRailOpen(true);
                  }}
                  aria-label="Back to Charms bar"
                  className="w-8 h-8 rounded-[8px] flex items-center justify-center bg-transparent hover:bg-black/[0.06] dark:hover:bg-white/[0.10] transition-colors cursor-pointer border-0 text-inherit shrink-0"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <div className="min-w-0">
                  <h2 className="text-[17px] font-semibold leading-tight truncate">Clipboard</h2>
                  <p className="text-[11.5px] opacity-65 tabular-nums">
                    {clipboardItems.length} {clipboardItems.length === 1 ? "item" : "items"}
                    {pinnedItems.length > 0 ? ` · ${pinnedItems.length} pinned` : ""}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsClipboardOpen(false)}
                aria-label="Close Clipboard"
                className="w-8 h-8 rounded-[8px] flex items-center justify-center bg-transparent hover:bg-black/[0.06] dark:hover:bg-white/[0.10] transition-colors cursor-pointer border-0 text-inherit shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Action Toolbar */}
            <div className="px-4 py-2.5 flex items-center justify-between gap-2 border-b border-black/[0.06] dark:border-white/[0.08]">
              <button
                type="button"
                onClick={() => void handlePasteFromDevice()}
                className={`h-8 px-2.5 rounded-[7px] text-[12px] font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer border-0 ${
                  isLightMode
                    ? "bg-white/75 hover:bg-white text-[#111827]"
                    : "bg-white/[0.08] hover:bg-white/[0.14] text-white"
                }`}
              >
                <ClipboardPaste className="w-3.5 h-3.5" />
                <span>Paste current</span>
              </button>

              <button
                type="button"
                disabled={unpinnedItems.length === 0}
                onClick={() => clearClipboardHistory(false)}
                className={`h-8 px-2.5 rounded-[7px] text-[12px] font-medium inline-flex items-center gap-1.5 transition-colors border-0 ${
                  unpinnedItems.length === 0
                    ? "opacity-40 cursor-default bg-transparent"
                    : isLightMode
                      ? "bg-white/75 hover:bg-[#c42b1c] hover:text-white text-[#111827] cursor-pointer"
                      : "bg-white/[0.08] hover:bg-[#c42b1c] hover:text-white text-white cursor-pointer"
                }`}
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Clear all</span>
              </button>
            </div>

            {/* Clipboard Items List */}
            <div className="flex-1 overflow-y-auto px-4 py-3 space-y-4">
              {clipboardItems.length === 0 ? (
                <div className="h-full min-h-[220px] flex flex-col items-center justify-center text-center px-4 gap-2.5">
                  <ClipboardList className="w-8 h-8 opacity-45" />
                  <div className="space-y-1">
                    <p className="text-[13.5px] font-semibold">Clipboard is empty</p>
                    <p className="text-[12px] opacity-65">
                      Copy text anywhere in Sodium OS to see it here, or pin items to keep them when
                      clearing.
                    </p>
                  </div>
                </div>
              ) : (
                <>
                  {pinnedItems.length > 0 && (
                    <section className="space-y-2">
                      <div className="flex items-center justify-between text-[11.5px] font-semibold opacity-65 px-0.5">
                        <span>Pinned</span>
                        <span>Kept on clear</span>
                      </div>
                      <div className="space-y-2">{pinnedItems.map(renderClipboardRow)}</div>
                    </section>
                  )}

                  {unpinnedItems.length > 0 && (
                    <section className="space-y-2">
                      {pinnedItems.length > 0 && (
                        <div className="text-[11.5px] font-semibold opacity-65 px-0.5">Recent</div>
                      )}
                      <div className="space-y-2">{unpinnedItems.map(renderClipboardRow)}</div>
                    </section>
                  )}
                </>
              )}
            </div>
          </motion.aside>
        )}
      </AnimatePresence>
    </>,
    document.body,
  );
};
