import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence, useIsPresent, type Variants } from "motion/react";
import {
  ArrowRightLeft,
  ExternalLink,
  Layers,
  Pencil,
  Plus,
  Trash2,
  X,
} from "@/sparkle/components/FluentRegularIcons";
import { type AppTab } from "./SparkleTabBar";
import { type AppWindowState } from "./WindowFrame";
import { StartMenuRouteIcon } from "./StartAppIcons";
import { RealWindowThumbnail } from "./RealWindowThumbnail";
import { WindowsContextMenu, type WindowsContextMenuItem } from "./WindowsContextMenu";

export interface VirtualDesktop {
  id: string;
  name: string;
}

const WIN11_ENTER_EASE = [0.16, 1, 0.3, 1] as const;
const WIN11_EXIT_EASE = [0.22, 1, 0.36, 1] as const;

const cardExitVariants: Variants = {
  hidden: { opacity: 1, scale: 1, y: 0 },
  visible: { opacity: 1, scale: 1, y: 0 },
  exit: (isOverlayClosing: boolean) =>
    isOverlayClosing
      ? {
          opacity: 0,
          scale: 1.06,
          y: 12,
          transition: { duration: 0.19, ease: WIN11_EXIT_EASE },
        }
      : {
          opacity: 0,
          scale: 0.88,
          y: -14,
          transition: { duration: 0.16, ease: WIN11_EXIT_EASE },
        },
};

const mobileCardExitVariants: Variants = {
  hidden: { opacity: 1, scale: 1, y: 0 },
  visible: { opacity: 1, scale: 1, y: 0 },
  exit: (isOverlayClosing: boolean) =>
    isOverlayClosing
      ? {
          opacity: 0,
          scale: 1.07,
          y: 14,
          transition: { duration: 0.19, ease: WIN11_EXIT_EASE },
        }
      : {
          opacity: 0,
          scale: 0.86,
          y: -60,
          transition: { duration: 0.17, ease: WIN11_EXIT_EASE },
        },
};

interface TaskViewSwitcherProps {
  isOpen: boolean;
  tabs: AppTab[];
  activeTabId: string;
  windowStates: Record<string, AppWindowState>;
  virtualDesktops: VirtualDesktop[];
  activeDesktopId: string;
  wallpaperUrl: string;
  isMobileMode: boolean;
  isLightMode: boolean;
  reduceMotion: boolean;
  topInsetPx: number;
  bottomInsetPx: number;
  leftInsetPx?: number;
  rightInsetPx?: number;
  onSelectWindow: (tabId: string) => void;
  onCloseWindow: (tabId: string) => void;
  onCloseAllWindows: () => void;
  onCreateNewWindow: (route?: string) => void;
  onSwitchDesktop: (desktopId: string) => void;
  onCreateDesktop: () => string;
  onCloseDesktop: (desktopId: string) => void;
  onRenameDesktop: (desktopId: string, name: string) => void;
  onMoveWindowToDesktop: (tabId: string, desktopId: string) => void;
  onClose: () => void;
}

interface MobileTaskCardProps {
  tab: AppTab;
  isActiveWindow: boolean;
  isMinimized: boolean;
  isLightMode: boolean;
  reduceMotion: boolean;
  scrollerRef: React.RefObject<HTMLDivElement | null>;
  onSelect: () => void;
  onClose: () => void;
  onContextMenu: (x: number, y: number) => void;
}

const MobileTaskCard: React.FC<MobileTaskCardProps> = ({
  tab,
  isActiveWindow,
  isMinimized,
  isLightMode,
  reduceMotion,
  scrollerRef,
  onSelect,
  onClose,
  onContextMenu,
}) => {
  const [dragY, setDragY] = useState(0);
  const [isDraggingUp, setIsDraggingUp] = useState(false);
  const [isDismissing, setIsDismissing] = useState(false);

  const gestureRef = useRef<{
    pointerId: number;
    pointerType: string;
    startX: number;
    startY: number;
    lastY: number;
    lastTime: number;
    velocityY: number;
    startScrollLeft: number;
    mode: "pending" | "vertical" | "horizontal" | "native";
  } | null>(null);
  const suppressClickRef = useRef(false);
  const dismissTimeoutRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (dismissTimeoutRef.current !== null) {
        window.clearTimeout(dismissTimeoutRef.current);
      }
    };
  }, []);

  const triggerDismiss = useCallback(() => {
    if (isDismissing) return;
    setIsDismissing(true);
    setIsDraggingUp(false);
    if (reduceMotion) {
      onClose();
      return;
    }
    dismissTimeoutRef.current = window.setTimeout(() => {
      onClose();
    }, 180);
  }, [isDismissing, onClose, reduceMotion]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    if ((e.target as HTMLElement).closest("[data-task-card-close='true']")) return;
    const scroller = scrollerRef.current;
    gestureRef.current = {
      pointerId: e.pointerId,
      pointerType: e.pointerType,
      startX: e.clientX,
      startY: e.clientY,
      lastY: e.clientY,
      lastTime: performance.now(),
      velocityY: 0,
      startScrollLeft: scroller ? scroller.scrollLeft : 0,
      mode: "pending",
    };
  };

  useEffect(() => {
    const onPointerMove = (e: PointerEvent) => {
      const g = gestureRef.current;
      if (!g || e.pointerId !== g.pointerId) return;

      const dx = e.clientX - g.startX;
      const dy = e.clientY - g.startY;

      if (g.mode === "pending") {
        if (Math.hypot(dx, dy) < 8) return;
        if (dy < 0 && Math.abs(dy) > Math.abs(dx) * 1.15) {
          g.mode = "vertical";
          suppressClickRef.current = true;
          setIsDraggingUp(true);
        } else if (g.pointerType === "mouse") {
          g.mode = "horizontal";
          suppressClickRef.current = true;
          if (scrollerRef.current) {
            scrollerRef.current.style.scrollSnapType = "none";
          }
        } else {
          g.mode = "native";
          suppressClickRef.current = true;
          return;
        }
      }

      if (g.mode === "vertical") {
        const now = performance.now();
        const dt = Math.max(1, now - g.lastTime);
        g.velocityY = (e.clientY - g.lastY) / dt;
        g.lastY = e.clientY;
        g.lastTime = now;
        const clampedY = dy <= 0 ? dy : Math.min(24, dy * 0.22);
        setDragY(clampedY);
      } else if (g.mode === "horizontal") {
        const scroller = scrollerRef.current;
        if (scroller) {
          scroller.scrollLeft = g.startScrollLeft - dx;
        }
      }
    };

    const onPointerUpOrCancel = (e: PointerEvent) => {
      const g = gestureRef.current;
      if (!g || e.pointerId !== g.pointerId) return;
      const mode = g.mode;
      const dy = e.clientY - g.startY;
      const vy = g.velocityY;
      gestureRef.current = null;

      if (mode === "horizontal" && scrollerRef.current) {
        const scroller = scrollerRef.current;
        scroller.style.scrollSnapType = "";
        const cardEl = scroller.querySelector<HTMLElement>("[data-task-card='true']");
        const step = cardEl ? cardEl.offsetWidth + 16 : 300;
        const targetIndex = Math.round(scroller.scrollLeft / Math.max(1, step));
        scroller.scrollTo({
          left: targetIndex * step,
          behavior: "smooth",
        });
      }

      if (mode === "vertical") {
        setIsDraggingUp(false);
        if (dy < -100 || vy < -0.55) {
          triggerDismiss();
        } else {
          setDragY(0);
        }
      }

      if (mode !== "pending") {
        window.setTimeout(() => {
          suppressClickRef.current = false;
        }, 90);
      }
    };

    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUpOrCancel);
    window.addEventListener("pointercancel", onPointerUpOrCancel);
    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUpOrCancel);
      window.removeEventListener("pointercancel", onPointerUpOrCancel);
    };
  }, [scrollerRef, triggerDismiss]);

  const dragProgress = Math.min(1, Math.max(0, -dragY / 260));
  const computedY = isDismissing ? -540 : dragY;
  const computedScale = isDismissing ? 0.84 : 1 - dragProgress * 0.12;
  const computedOpacity = isDismissing ? 0 : 1 - dragProgress * 0.65;

  return (
    <motion.div
      data-task-card="true"
      data-task-tab-id={tab.id}
      initial={false}
      animate={{
        opacity: computedOpacity,
        scale: computedScale,
        y: computedY,
      }}
      transition={
        isDraggingUp
          ? { duration: 0 }
          : reduceMotion
            ? { duration: 0 }
            : { type: "spring", stiffness: 390, damping: 32, mass: 0.78 }
      }
      onPointerDown={handlePointerDown}
      onContextMenu={(e) => {
        e.preventDefault();
        e.stopPropagation();
        onContextMenu(e.clientX, e.clientY);
      }}
      onClick={(e) => {
        e.stopPropagation();
        if (suppressClickRef.current || isDismissing) return;
        onSelect();
      }}
      style={{
        touchAction: isDraggingUp ? "none" : "pan-x",
      }}
      className="w-full h-full flex flex-col select-none cursor-pointer"
    >
      {/* WinUI 3 Card Header Strip */}
      <div className="flex items-center justify-between gap-2 px-1 pb-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <div
            className={`w-6 h-6 rounded-[6px] flex items-center justify-center shrink-0 ${
              isLightMode
                ? "bg-white/75 border border-black/10"
                : "bg-white/12 border border-white/10"
            }`}
          >
            <StartMenuRouteIcon route={tab.route} className="w-4 h-4" />
          </div>
          <div
            className={`min-w-0 flex items-center gap-1.5 ${
              isLightMode ? "text-[#111827]" : "text-white"
            }`}
          >
            <span className="text-[13px] font-medium truncate">{tab.title}</span>
            {(isActiveWindow || isMinimized) && (
              <span
                className={`text-[11px] shrink-0 ${
                  isLightMode ? "text-black/55" : "text-white/60"
                }`}
              >
                · {isActiveWindow ? "Active" : "Minimized"}
              </span>
            )}
          </div>
        </div>

        <button
          type="button"
          data-task-card-close="true"
          onClick={(e) => {
            e.stopPropagation();
            triggerDismiss();
          }}
          aria-label={`Close ${tab.title}`}
          title={`Close ${tab.title}`}
          className={`w-8 h-8 rounded-[8px] flex items-center justify-center transition-colors cursor-pointer border-0 shrink-0 ${
            isLightMode
              ? "bg-black/[0.06] hover:bg-[#c42b1c] text-[#111827] hover:text-white"
              : "bg-white/[0.1] hover:bg-[#c42b1c] text-white"
          }`}
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Real Window Thumbnail Card */}
      <div
        className={`relative flex-1 min-h-0 p-1.5 rounded-[16px] flex items-center justify-center overflow-hidden transition-shadow duration-150 ${
          isLightMode
            ? "bg-white/65 border border-black/[0.09] shadow-[0_14px_34px_rgba(0,0,0,0.16)]"
            : "bg-[#24272f]/75 border border-white/[0.10] shadow-[0_18px_40px_rgba(0,0,0,0.42)]"
        } ${isActiveWindow ? "ring-2 ring-[#0078d4] dark:ring-[#60cdff]" : ""}`}
      >
        <RealWindowThumbnail
          windowId={tab.id}
          route={tab.route}
          title={tab.title}
          isLightMode={isLightMode}
          liveRefreshMs={700}
          roundedClass="rounded-[12px]"
        />
      </div>
    </motion.div>
  );
};

type TaskViewOverlayProps = Omit<TaskViewSwitcherProps, "isOpen">;

const TaskViewOverlay = React.forwardRef<HTMLDivElement, TaskViewOverlayProps>(
  (
    {
      tabs,
      activeTabId,
      windowStates,
      virtualDesktops,
      activeDesktopId,
      wallpaperUrl,
      isMobileMode,
      isLightMode,
      reduceMotion,
      topInsetPx,
      bottomInsetPx,
      leftInsetPx = 0,
      rightInsetPx = 0,
      onSelectWindow,
      onCloseWindow,
      onCloseAllWindows,
      onCreateNewWindow,
      onSwitchDesktop,
      onCreateDesktop,
      onCloseDesktop,
      onRenameDesktop,
      onMoveWindowToDesktop,
      onClose,
    },
    ref,
  ) => {
    const isOverlayPresent = useIsPresent();
    const isOverlayClosing = !isOverlayPresent;
    const scrollerRef = useRef<HTMLDivElement | null>(null);
    const [activeCardIndex, setActiveCardIndex] = useState(0);
    const [draggedTabId, setDraggedTabId] = useState<string | null>(null);
    const [dragOverDesktopId, setDragOverDesktopId] = useState<string | null>(null);
    const [editingDesktopId, setEditingDesktopId] = useState<string | null>(null);
    const [editingDesktopName, setEditingDesktopName] = useState("");
    const [windowContextMenu, setWindowContextMenu] = useState<{
      x: number;
      y: number;
      tab: AppTab;
    } | null>(null);
    const [desktopCardContextMenu, setDesktopCardContextMenu] = useState<{
      x: number;
      y: number;
      desktop: VirtualDesktop;
    } | null>(null);

    const fallbackDesktopId = virtualDesktops[0]?.id || "desktop-1";
    const activeDesktop =
      virtualDesktops.find((d) => d.id === activeDesktopId) || virtualDesktops[0];

    const getDesktopTabs = useCallback(
      (desktopId: string) => tabs.filter((t) => (t.desktopId || fallbackDesktopId) === desktopId),
      [tabs, fallbackDesktopId],
    );

    const orderedTabs = useMemo(() => {
      const scoped = getDesktopTabs(activeDesktopId);
      return [...scoped].sort((a, b) => {
        if (a.id === activeTabId && b.id !== activeTabId) return -1;
        if (b.id === activeTabId && a.id !== activeTabId) return 1;
        const za = windowStates[a.id]?.zIndex ?? 0;
        const zb = windowStates[b.id]?.zIndex ?? 0;
        return zb - za;
      });
    }, [getDesktopTabs, activeDesktopId, activeTabId, windowStates]);

    useEffect(() => {
      if (isOverlayClosing) {
        setWindowContextMenu(null);
        setDesktopCardContextMenu(null);
        setEditingDesktopId(null);
        setDraggedTabId(null);
        setDragOverDesktopId(null);
        return;
      }
      setActiveCardIndex(0);
      const id = window.requestAnimationFrame(() => {
        if (scrollerRef.current) {
          scrollerRef.current.scrollTo({ left: 0, behavior: "auto" });
        }
      });
      return () => window.cancelAnimationFrame(id);
    }, [isOverlayClosing, activeDesktopId]);

    const scrollByCards = useCallback((delta: number) => {
      const scroller = scrollerRef.current;
      if (!scroller) return;
      const cardEl = scroller.querySelector<HTMLElement>("[data-task-card='true']");
      const step = cardEl ? cardEl.offsetWidth + 16 : 300;
      scroller.scrollBy({
        left: delta * step,
        behavior: "smooth",
      });
    }, []);

    useEffect(() => {
      if (isOverlayClosing) return;
      const onKeyDown = (e: KeyboardEvent) => {
        if (editingDesktopId) return;
        if (e.key === "ArrowRight") {
          e.preventDefault();
          scrollByCards(1);
        } else if (e.key === "ArrowLeft") {
          e.preventDefault();
          scrollByCards(-1);
        }
      };
      window.addEventListener("keydown", onKeyDown);
      return () => window.removeEventListener("keydown", onKeyDown);
    }, [isOverlayClosing, editingDesktopId, scrollByCards]);

    const handleCarouselScroll = () => {
      const scroller = scrollerRef.current;
      if (!scroller) return;
      const cardEl = scroller.querySelector<HTMLElement>("[data-task-card='true']");
      const step = cardEl ? cardEl.offsetWidth + 16 : 300;
      const idx = Math.max(
        0,
        Math.min(orderedTabs.length - 1, Math.round(scroller.scrollLeft / Math.max(1, step))),
      );
      setActiveCardIndex(idx);
    };

    const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
      const scroller = scrollerRef.current;
      if (!scroller || orderedTabs.length <= 1) return;
      const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      if (Math.abs(delta) > 0) {
        scroller.scrollLeft += delta;
      }
    };

    const startRenameDesktop = (desktop: VirtualDesktop) => {
      setEditingDesktopId(desktop.id);
      setEditingDesktopName(desktop.name);
    };

    const commitRenameDesktop = (desktopId: string) => {
      const trimmed = editingDesktopName.trim();
      if (trimmed) {
        onRenameDesktop(desktopId, trimmed);
      }
      setEditingDesktopId(null);
    };

    const buildWindowMenuItems = (tab: AppTab): WindowsContextMenuItem[] => {
      const currentTabDesktopId = tab.desktopId || fallbackDesktopId;
      const otherDesktops = virtualDesktops.filter((d) => d.id !== currentTabDesktopId);
      const moveSubmenu: WindowsContextMenuItem[] = [
        ...otherDesktops.map((d) => ({
          id: `move-win-${tab.id}-to-${d.id}`,
          label: d.name,
          onSelect: () => onMoveWindowToDesktop(tab.id, d.id),
        })),
        ...(otherDesktops.length > 0 ? [{ id: `move-div-${tab.id}`, divider: true }] : []),
        {
          id: `move-win-${tab.id}-new-desktop`,
          label: "New desktop",
          icon: <Plus className="w-4 h-4" />,
          onSelect: () => {
            const newId = onCreateDesktop();
            onMoveWindowToDesktop(tab.id, newId);
          },
        },
      ];

      return [
        {
          id: `win-ctx-switch-${tab.id}`,
          label: "Switch to window",
          icon: <ExternalLink className="w-4 h-4" />,
          onSelect: () => {
            onSelectWindow(tab.id);
            onClose();
          },
        },
        {
          id: `win-ctx-move-${tab.id}`,
          label: "Move to",
          icon: <ArrowRightLeft className="w-4 h-4" />,
          submenu: moveSubmenu,
        },
        { id: `win-ctx-div-${tab.id}`, divider: true },
        {
          id: `win-ctx-close-${tab.id}`,
          label: "Close",
          icon: <X className="w-4 h-4" />,
          danger: true,
          onSelect: () => onCloseWindow(tab.id),
        },
      ];
    };

    const desktopGridColumnsClass =
      orderedTabs.length <= 1
        ? "grid-cols-1 max-w-[560px]"
        : orderedTabs.length === 2
          ? "grid-cols-1 sm:grid-cols-2 max-w-[960px] gap-8"
          : orderedTabs.length <= 4
            ? "grid-cols-1 sm:grid-cols-2 max-w-[1040px] gap-x-9 gap-y-8"
            : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 max-w-[1260px] gap-x-7 gap-y-8";

    return (
      <motion.div
        ref={ref}
        id="windows-taskbar-taskview-overlay"
        data-mission-control="true"
        role="dialog"
        aria-modal="true"
        aria-label="Mission Controls"
        initial={reduceMotion ? false : { opacity: 0 }}
        animate={{
          opacity: 1,
          transition: reduceMotion ? { duration: 0 } : { duration: 0.22, ease: WIN11_ENTER_EASE },
        }}
        exit={
          reduceMotion
            ? undefined
            : {
                opacity: 0,
                transition: { duration: 0.2, ease: WIN11_EXIT_EASE },
              }
        }
        onClick={() => {
          if (isOverlayClosing) return;
          setWindowContextMenu(null);
          setDesktopCardContextMenu(null);
          if (!editingDesktopId) {
            onClose();
          }
        }}
        style={{
          zIndex: 8988,
          paddingTop: `${topInsetPx}px`,
          paddingBottom: `${bottomInsetPx}px`,
          paddingLeft: `${leftInsetPx}px`,
          paddingRight: `${rightInsetPx}px`,
          backgroundColor: isLightMode ? "rgba(236, 241, 248, 0.44)" : "rgba(12, 15, 22, 0.56)",
          backdropFilter: "blur(44px) saturate(165%)",
          WebkitBackdropFilter: "blur(44px) saturate(165%)",
        }}
        className={`fixed inset-0 flex flex-col justify-between select-none overflow-hidden ${
          isLightMode ? "text-[#111827]" : "text-white"
        }`}
      >
        {/* Blurred Desktop Wallpaper Backdrop (macOS Mission Control ambiance) */}
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none overflow-hidden -z-10"
        >
          <div
            className="absolute inset-0 scale-110"
            style={{
              backgroundImage: `url('${wallpaperUrl}')`,
              backgroundSize: "cover",
              backgroundPosition: "center",
              filter: isLightMode
                ? "blur(36px) saturate(1.18) brightness(1.04)"
                : "blur(36px) saturate(1.15) brightness(0.76)",
            }}
          />
          <div className={`absolute inset-0 ${isLightMode ? "bg-white/25" : "bg-[#0c0f16]/35"}`} />
        </div>

        {isMobileMode ? (
          <>
            {/* Mobile Mode Top Bar: Virtual Desktops Strip */}
            <motion.div
              initial={reduceMotion ? false : { opacity: 0, y: -12 }}
              animate={{
                opacity: 1,
                y: 0,
                transition: reduceMotion
                  ? { duration: 0 }
                  : { duration: 0.22, ease: WIN11_ENTER_EASE },
              }}
              exit={
                reduceMotion
                  ? undefined
                  : {
                      opacity: 0,
                      y: -10,
                      transition: { duration: 0.16, ease: WIN11_EXIT_EASE },
                    }
              }
              onClick={(e) => e.stopPropagation()}
              className="px-3 pt-2.5 pb-1 flex items-center justify-between gap-2 shrink-0"
            >
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5 flex-1 min-w-0">
                {virtualDesktops.map((desktop) => {
                  const isActiveDesk = desktop.id === activeDesktopId;
                  const deskCount = getDesktopTabs(desktop.id).length;
                  return (
                    <div
                      key={desktop.id}
                      className={`shrink-0 h-9 rounded-[8px] flex items-center transition-colors border ${
                        isActiveDesk
                          ? "bg-[#0078d4] text-white border-[#0078d4]"
                          : isLightMode
                            ? "bg-white/75 text-[#111827] border-black/10 hover:bg-white"
                            : "bg-white/10 text-white border-white/12 hover:bg-white/16"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => onSwitchDesktop(desktop.id)}
                        className="h-full px-3 flex items-center gap-1.5 text-[12px] font-medium cursor-pointer border-0 bg-transparent text-inherit"
                      >
                        <span className="truncate max-w-[110px]">{desktop.name}</span>
                        {deskCount > 0 && (
                          <span className="text-[11px] opacity-75">· {deskCount}</span>
                        )}
                      </button>
                      {virtualDesktops.length > 1 && (
                        <button
                          type="button"
                          onClick={() => onCloseDesktop(desktop.id)}
                          aria-label={`Close ${desktop.name}`}
                          className="w-7 h-full flex items-center justify-center rounded-r-[7px] hover:bg-black/15 cursor-pointer border-0 bg-transparent text-inherit"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  );
                })}

                <button
                  type="button"
                  id="btn-taskview-new-desktop"
                  onClick={() => {
                    const newId = onCreateDesktop();
                    onSwitchDesktop(newId);
                  }}
                  aria-label="New desktop"
                  className={`shrink-0 h-9 px-3 rounded-[8px] flex items-center gap-1.5 text-[12px] font-medium border border-dashed cursor-pointer transition-colors ${
                    isLightMode
                      ? "bg-white/55 hover:bg-white/85 text-[#111827] border-black/20"
                      : "bg-white/[0.06] hover:bg-white/[0.14] text-white border-white/20"
                  }`}
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>New desktop</span>
                </button>
              </div>
            </motion.div>

            {/* Mobile Mode Center: Real Window Horizontal Carousel */}
            <div className="relative flex-1 min-h-0 flex items-center justify-center">
              {orderedTabs.length === 0 ? (
                <motion.div
                  initial={reduceMotion ? false : { opacity: 0, scale: 1.05, y: 12 }}
                  animate={{
                    opacity: 1,
                    scale: 1,
                    y: 0,
                    transition: reduceMotion
                      ? { duration: 0 }
                      : { duration: 0.24, ease: WIN11_ENTER_EASE },
                  }}
                  exit={
                    reduceMotion
                      ? undefined
                      : {
                          opacity: 0,
                          scale: 1.04,
                          y: 10,
                          transition: { duration: 0.16, ease: WIN11_EXIT_EASE },
                        }
                  }
                  onClick={(e) => e.stopPropagation()}
                  className={`px-6 py-7 rounded-[14px] border backdrop-blur-xl text-center max-w-[290px] flex flex-col items-center gap-3 ${
                    isLightMode
                      ? "bg-white/80 border-black/10 text-[#111827]"
                      : "bg-[#24272f]/80 border-white/12 text-white"
                  }`}
                >
                  <Layers className="w-7 h-7 opacity-70" />
                  <div className="space-y-1">
                    <p className="text-[14.5px] font-semibold">
                      No open windows on {activeDesktop?.name || "Desktop"}
                    </p>
                    <p className="text-[12px] opacity-65">
                      Open an app or switch to another virtual desktop.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onCreateNewWindow("/");
                      onClose();
                    }}
                    className="mt-1 h-10 px-4 rounded-[8px] bg-[#0078d4] hover:bg-[#106ebe] text-white text-[13px] font-medium flex items-center gap-2 transition-colors cursor-pointer border-0"
                  >
                    <Plus className="w-4 h-4" />
                    <span>New window</span>
                  </button>
                </motion.div>
              ) : (
                <div
                  ref={scrollerRef}
                  id="windows-taskbar-taskview-flyout"
                  onScroll={handleCarouselScroll}
                  onWheel={handleWheel}
                  className="w-full h-full flex items-center gap-4 overflow-x-auto overflow-y-hidden snap-x snap-mandatory no-scrollbar px-[calc(50%-min(35vw,150px))]"
                >
                  <AnimatePresence propagate custom={isOverlayClosing}>
                    {orderedTabs.map((tab, index) => {
                      const ws = windowStates[tab.id];
                      const isActiveWindow = tab.id === activeTabId;
                      return (
                        <motion.div
                          key={tab.id}
                          layout={!reduceMotion}
                          variants={mobileCardExitVariants}
                          initial={false}
                          animate="visible"
                          exit={reduceMotion ? undefined : "exit"}
                          className="snap-center shrink-0 flex flex-col w-[min(70vw,300px)] h-[min(52vh,440px)]"
                        >
                          <motion.div
                            initial={reduceMotion ? false : { opacity: 0, scale: 1.08, y: 20 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            transition={
                              reduceMotion
                                ? { duration: 0 }
                                : {
                                    duration: 0.28,
                                    delay: Math.min(index, 4) * 0.03,
                                    ease: WIN11_ENTER_EASE,
                                  }
                            }
                            className="w-full h-full flex flex-col"
                          >
                            <MobileTaskCard
                              tab={tab}
                              isActiveWindow={isActiveWindow}
                              isMinimized={Boolean(ws?.isMinimized)}
                              isLightMode={isLightMode}
                              reduceMotion={reduceMotion}
                              scrollerRef={scrollerRef}
                              onSelect={() => {
                                onSelectWindow(tab.id);
                                onClose();
                              }}
                              onClose={() => onCloseWindow(tab.id)}
                              onContextMenu={(x, y) => setWindowContextMenu({ x, y, tab })}
                            />
                          </motion.div>
                        </motion.div>
                      );
                    })}
                  </AnimatePresence>
                </div>
              )}
            </div>

            {/* Mobile Mode Thumb Zone Actions */}
            <motion.div
              initial={reduceMotion ? false : { opacity: 0, y: 18 }}
              animate={{
                opacity: 1,
                y: 0,
                transition: reduceMotion
                  ? { duration: 0 }
                  : { duration: 0.24, ease: WIN11_ENTER_EASE },
              }}
              exit={
                reduceMotion
                  ? undefined
                  : {
                      opacity: 0,
                      y: 14,
                      transition: { duration: 0.16, ease: WIN11_EXIT_EASE },
                    }
              }
              className="h-[60px] px-4 flex items-center justify-between gap-2 shrink-0"
            >
              <span className="text-[11.5px] opacity-65">
                {orderedTabs.length > 0
                  ? `${activeCardIndex + 1} / ${orderedTabs.length}`
                  : activeDesktop?.name}
              </span>
              <div className="flex items-center gap-2">
                {orderedTabs.length > 0 && (
                  <button
                    type="button"
                    id="btn-taskview-clear-all"
                    onClick={(e) => {
                      e.stopPropagation();
                      onCloseAllWindows();
                      onClose();
                    }}
                    className={`min-h-[40px] px-4 rounded-[8px] text-[12.5px] font-medium flex items-center gap-1.5 border transition-colors cursor-pointer ${
                      isLightMode
                        ? "bg-white/80 hover:bg-white text-[#111827] border-black/10"
                        : "bg-white/12 hover:bg-white/18 text-white border-white/12"
                    }`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Clear all</span>
                  </button>
                )}
                <button
                  type="button"
                  id="btn-taskview-new-window"
                  onClick={(e) => {
                    e.stopPropagation();
                    onCreateNewWindow("/");
                    onClose();
                  }}
                  className="min-h-[40px] px-4 rounded-[8px] bg-[#0078d4] hover:bg-[#106ebe] text-white text-[12.5px] font-medium flex items-center gap-1.5 transition-colors cursor-pointer border-0"
                >
                  <Plus className="w-4 h-4" />
                  <span>New window</span>
                </button>
              </div>
            </motion.div>
          </>
        ) : (
          <>
            {/* macOS Mission Control Top Strip: Spaces / Desktops Bar */}
            <motion.div
              id="windows-taskview-desktops-bar"
              initial={reduceMotion ? false : { opacity: 0, y: -26 }}
              animate={{
                opacity: 1,
                y: 0,
                transition: reduceMotion
                  ? { duration: 0 }
                  : { duration: 0.26, ease: WIN11_ENTER_EASE },
              }}
              exit={
                reduceMotion
                  ? undefined
                  : {
                      opacity: 0,
                      y: -22,
                      transition: { duration: 0.18, ease: WIN11_EXIT_EASE },
                    }
              }
              onClick={(e) => e.stopPropagation()}
              className={`shrink-0 px-4 sm:px-6 pt-3 pb-2.5 border-b backdrop-blur-2xl grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3 ${
                isLightMode ? "bg-white/30 border-black/[0.08]" : "bg-black/25 border-white/[0.12]"
              }`}
            >
              {/* Left Zone: Quiet Quick Actions */}
              <div className="flex items-center gap-2 justify-self-start min-w-0">
                <button
                  type="button"
                  id="btn-taskview-new-window"
                  onClick={(e) => {
                    e.stopPropagation();
                    onCreateNewWindow("/");
                    onClose();
                  }}
                  className={`h-7 px-3 rounded-full text-[11.5px] font-medium flex items-center gap-1.5 transition-colors cursor-pointer border backdrop-blur-md whitespace-nowrap ${
                    isLightMode
                      ? "bg-white/65 hover:bg-white/90 text-[#111827] border-black/10"
                      : "bg-white/[0.12] hover:bg-white/[0.2] text-white border-white/15"
                  }`}
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>New window</span>
                </button>
                {orderedTabs.length > 0 && (
                  <button
                    type="button"
                    id="btn-taskview-clear-all"
                    onClick={(e) => {
                      e.stopPropagation();
                      onCloseAllWindows();
                    }}
                    className={`h-7 px-3 rounded-full text-[11.5px] font-medium hidden sm:flex items-center gap-1.5 border transition-colors cursor-pointer backdrop-blur-md whitespace-nowrap ${
                      isLightMode
                        ? "bg-white/55 hover:bg-white/85 text-[#111827] border-black/10"
                        : "bg-white/[0.09] hover:bg-white/[0.16] text-white border-white/12"
                    }`}
                  >
                    <Trash2 className="w-3 h-3" />
                    <span>Close all</span>
                  </button>
                )}
              </div>

              {/* Center Zone: Spaces Thumbnails with Labels Underneath */}
              <div className="justify-self-center max-w-full flex items-start gap-4 overflow-x-auto no-scrollbar px-1">
                <AnimatePresence initial={false}>
                  {virtualDesktops.map((desktop) => {
                    const isActiveDesk = desktop.id === activeDesktopId;
                    const deskWindows = getDesktopTabs(desktop.id);
                    const isEditing = editingDesktopId === desktop.id;
                    const isDropHover = dragOverDesktopId === desktop.id;

                    return (
                      <motion.div
                        key={desktop.id}
                        layout={!reduceMotion}
                        initial={reduceMotion ? false : { opacity: 0, scale: 0.92, x: 10 }}
                        animate={{ opacity: 1, scale: 1, x: 0 }}
                        exit={reduceMotion ? undefined : { opacity: 0, scale: 0.9 }}
                        transition={
                          reduceMotion ? { duration: 0 } : { duration: 0.2, ease: WIN11_ENTER_EASE }
                        }
                        data-virtual-desktop-id={desktop.id}
                        onDragOver={(e) => {
                          if (!draggedTabId) return;
                          e.preventDefault();
                          setDragOverDesktopId(desktop.id);
                        }}
                        onDragLeave={() => {
                          if (dragOverDesktopId === desktop.id) {
                            setDragOverDesktopId(null);
                          }
                        }}
                        onDrop={(e) => {
                          e.preventDefault();
                          const droppedId =
                            e.dataTransfer?.getData("text/sodium-window-id") || draggedTabId;
                          setDraggedTabId(null);
                          setDragOverDesktopId(null);
                          if (droppedId) {
                            onMoveWindowToDesktop(droppedId, desktop.id);
                          }
                        }}
                        onContextMenu={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          setDesktopCardContextMenu({ x: e.clientX, y: e.clientY, desktop });
                        }}
                        className="group/desk shrink-0 w-[148px] sm:w-[164px] flex flex-col items-center gap-1.5"
                      >
                        {/* Space Thumbnail */}
                        <div className="relative w-full">
                          <button
                            type="button"
                            onClick={() => {
                              if (isActiveDesk) {
                                onClose();
                              } else {
                                onSwitchDesktop(desktop.id);
                              }
                            }}
                            onDoubleClick={() => {
                              onSwitchDesktop(desktop.id);
                              onClose();
                            }}
                            style={{
                              backgroundImage: `url('${wallpaperUrl}')`,
                              backgroundSize: "cover",
                              backgroundPosition: "center",
                            }}
                            className={`relative w-full h-[84px] sm:h-[92px] rounded-[7px] overflow-hidden cursor-pointer border transition-all duration-150 p-1.5 flex items-center justify-center gap-1 ${
                              isDropHover
                                ? "border-[#38bdf8] ring-2 ring-[#38bdf8] scale-[1.04]"
                                : isActiveDesk
                                  ? isLightMode
                                    ? "border-[#0078d4] ring-[2.5px] ring-[#0078d4] shadow-[0_8px_22px_rgba(0,120,212,0.32)]"
                                    : "border-[#38bdf8] ring-[2.5px] ring-[#38bdf8] shadow-[0_8px_22px_rgba(56,189,248,0.28)]"
                                  : isLightMode
                                    ? "border-black/20 opacity-85 hover:opacity-100 shadow-sm"
                                    : "border-white/25 opacity-80 hover:opacity-100 shadow-sm"
                            }`}
                          >
                            <div className="absolute inset-0 bg-black/12 pointer-events-none" />
                            {deskWindows.length > 0 && (
                              <div className="relative z-[1] w-full h-full flex items-center justify-center gap-1 px-1">
                                {deskWindows.slice(0, 3).map((winTab) => (
                                  <div
                                    key={winTab.id}
                                    className="flex-1 max-w-[54px] h-[52px] rounded-[3px] overflow-hidden shadow-md"
                                  >
                                    <RealWindowThumbnail
                                      windowId={winTab.id}
                                      route={winTab.route}
                                      title={winTab.title}
                                      isLightMode={isLightMode}
                                      liveRefreshMs={0}
                                      roundedClass="rounded-[3px]"
                                    />
                                  </div>
                                ))}
                                {deskWindows.length > 3 && (
                                  <span className="text-[10px] font-semibold text-white drop-shadow px-0.5">
                                    +{deskWindows.length - 3}
                                  </span>
                                )}
                              </div>
                            )}
                          </button>

                          {virtualDesktops.length > 1 && !isEditing && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onCloseDesktop(desktop.id);
                              }}
                              aria-label={`Close ${desktop.name}`}
                              title={`Close ${desktop.name}`}
                              className="absolute -top-1.5 -left-1.5 z-10 w-5 h-5 rounded-full opacity-0 group-hover/desk:opacity-100 focus:opacity-100 flex items-center justify-center bg-black/75 hover:bg-[#ff3b30] text-white shadow transition-all cursor-pointer border border-white/20"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          )}
                        </div>

                        {/* Space Name Label Underneath (macOS style) */}
                        <div className="h-5 px-1 flex items-center justify-center w-full">
                          {isEditing ? (
                            <input
                              type="text"
                              autoFocus
                              value={editingDesktopName}
                              onChange={(e) => setEditingDesktopName(e.target.value)}
                              onBlur={() => commitRenameDesktop(desktop.id)}
                              onKeyDown={(e) => {
                                if (e.key === "Enter") commitRenameDesktop(desktop.id);
                                if (e.key === "Escape") setEditingDesktopId(null);
                              }}
                              className={`w-full h-5 px-1.5 rounded-[4px] text-[11.5px] font-medium text-center outline-none border ${
                                isLightMode
                                  ? "bg-white text-[#111827] border-[#0078d4]"
                                  : "bg-[#181a20] text-white border-[#38bdf8]"
                              }`}
                            />
                          ) : (
                            <button
                              type="button"
                              onDoubleClick={() => startRenameDesktop(desktop)}
                              onClick={() => {
                                if (isActiveDesk) startRenameDesktop(desktop);
                                else onSwitchDesktop(desktop.id);
                              }}
                              title={
                                isActiveDesk
                                  ? "Click to rename desktop"
                                  : `Switch to ${desktop.name}`
                              }
                              className="flex items-center justify-center gap-1 max-w-full cursor-pointer border-0 bg-transparent p-0 text-inherit"
                            >
                              <span
                                className={`text-[12px] truncate ${
                                  isActiveDesk ? "font-semibold" : "font-medium opacity-85"
                                }`}
                              >
                                {desktop.name}
                              </span>
                              {isActiveDesk && (
                                <Pencil className="w-2.5 h-2.5 opacity-0 group-hover/desk:opacity-65 shrink-0" />
                              )}
                            </button>
                          )}
                        </div>
                      </motion.div>
                    );
                  })}
                </AnimatePresence>
              </div>

              {/* Right Zone: macOS "+" Add Desktop Space Tile */}
              <div className="justify-self-end flex items-start pb-6">
                <button
                  type="button"
                  id="btn-taskview-new-desktop"
                  onClick={() => {
                    const newId = onCreateDesktop();
                    onSwitchDesktop(newId);
                  }}
                  aria-label="New desktop"
                  title="New desktop"
                  style={{
                    backgroundImage: `url('${wallpaperUrl}')`,
                    backgroundSize: "cover",
                    backgroundPosition: "center",
                  }}
                  className={`group relative w-[64px] sm:w-[82px] h-[84px] sm:h-[92px] rounded-[7px] overflow-hidden border flex items-center justify-center transition-all cursor-pointer shadow-sm hover:scale-[1.03] ${
                    isLightMode ? "border-black/20" : "border-white/25"
                  }`}
                >
                  <div className="absolute inset-0 bg-black/20 group-hover:bg-black/10 transition-colors" />
                  <span className="relative z-[1] w-8 h-8 rounded-full bg-white/80 dark:bg-white/25 backdrop-blur-md text-[#111827] dark:text-white shadow-md flex items-center justify-center transition-transform group-hover:scale-105">
                    <Plus className="w-4 h-4" />
                  </span>
                </button>
              </div>
            </motion.div>

            {/* macOS Mission Control Center Stage: Exposé Window Spread */}
            <div
              id="windows-taskbar-taskview-flyout"
              className="flex-1 min-h-0 overflow-y-auto px-6 md:px-12 py-6 flex flex-col"
            >
              {orderedTabs.length === 0 ? (
                <div className="flex-1 flex items-center justify-center">
                  <motion.div
                    initial={reduceMotion ? false : { opacity: 0, scale: 1.05, y: 12 }}
                    animate={{
                      opacity: 1,
                      scale: 1,
                      y: 0,
                      transition: reduceMotion
                        ? { duration: 0 }
                        : { duration: 0.24, ease: WIN11_ENTER_EASE },
                    }}
                    exit={
                      reduceMotion
                        ? undefined
                        : {
                            opacity: 0,
                            scale: 1.04,
                            y: 10,
                            transition: { duration: 0.16, ease: WIN11_EXIT_EASE },
                          }
                    }
                    onClick={(e) => e.stopPropagation()}
                    className={`px-8 py-7 rounded-[14px] border backdrop-blur-xl text-center max-w-[340px] flex flex-col items-center gap-3 ${
                      isLightMode
                        ? "bg-white/75 border-black/10 shadow-[0_14px_36px_rgba(0,0,0,0.12)]"
                        : "bg-[#1f232c]/75 border-white/12 shadow-[0_18px_44px_rgba(0,0,0,0.42)]"
                    }`}
                  >
                    <Layers className="w-8 h-8 opacity-70" />
                    <div className="space-y-1">
                      <p className="text-[14px] font-semibold">
                        No open windows on {activeDesktop?.name || "this desktop"}
                      </p>
                      <p className="text-[12px] opacity-70">
                        Open an app or switch between Spaces above.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        onCreateNewWindow("/");
                        onClose();
                      }}
                      className="mt-1 h-9 px-4 rounded-full bg-[#0078d4] hover:bg-[#106ebe] text-white text-[12.5px] font-medium flex items-center gap-1.5 transition-colors cursor-pointer border-0"
                    >
                      <Plus className="w-4 h-4" />
                      <span>New window</span>
                    </button>
                  </motion.div>
                </div>
              ) : (
                <div
                  className={`relative w-full mx-auto grid ${desktopGridColumnsClass} my-auto py-3 items-center`}
                >
                  <AnimatePresence mode="popLayout" propagate custom={isOverlayClosing}>
                    {orderedTabs.map((tab, index) => {
                      const ws = windowStates[tab.id];
                      const isWinActive = tab.id === activeTabId && !ws?.isMinimized;
                      const staggerClass =
                        orderedTabs.length >= 3
                          ? index % 3 === 1
                            ? "lg:-translate-y-2.5"
                            : index % 3 === 2
                              ? "lg:translate-y-2"
                              : ""
                          : "";

                      return (
                        <motion.div
                          key={tab.id}
                          layout={!reduceMotion}
                          variants={cardExitVariants}
                          initial={false}
                          animate="visible"
                          exit={reduceMotion ? undefined : "exit"}
                          className={staggerClass}
                        >
                          <motion.div
                            initial={reduceMotion ? false : { opacity: 0, scale: 1.07, y: 14 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            transition={
                              reduceMotion
                                ? { duration: 0 }
                                : {
                                    duration: 0.28,
                                    delay: Math.min(index, 6) * 0.025,
                                    ease: WIN11_ENTER_EASE,
                                  }
                            }
                            whileHover={
                              reduceMotion
                                ? undefined
                                : {
                                    y: -4,
                                    scale: 1.022,
                                    transition: { duration: 0.16, ease: WIN11_ENTER_EASE },
                                  }
                            }
                          >
                            <div
                              data-task-card="true"
                              data-task-tab-id={tab.id}
                              draggable
                              onDragStart={(e: React.DragEvent<HTMLDivElement>) => {
                                setDraggedTabId(tab.id);
                                try {
                                  e.dataTransfer?.setData("text/sodium-window-id", tab.id);
                                  e.dataTransfer.effectAllowed = "move";
                                } catch {}
                              }}
                              onDragEnd={() => {
                                setDraggedTabId(null);
                                setDragOverDesktopId(null);
                              }}
                              onClick={(e) => {
                                e.stopPropagation();
                                onSelectWindow(tab.id);
                                onClose();
                              }}
                              onContextMenu={(e) => {
                                e.preventDefault();
                                e.stopPropagation();
                                setWindowContextMenu({ x: e.clientX, y: e.clientY, tab });
                              }}
                              className="group relative flex flex-col items-center cursor-pointer"
                            >
                              {/* Floating Exposé Window Thumbnail */}
                              <div
                                className={`relative w-full h-[205px] sm:h-[225px] xl:h-[248px] rounded-[10px] overflow-hidden transition-all duration-150 ${
                                  isWinActive
                                    ? isLightMode
                                      ? "ring-[2.5px] ring-[#0078d4] shadow-[0_24px_56px_rgba(0,120,212,0.28)]"
                                      : "ring-[2.5px] ring-[#38bdf8] shadow-[0_24px_56px_rgba(56,189,248,0.24)]"
                                    : isLightMode
                                      ? "ring-1 ring-black/15 group-hover:ring-black/30 shadow-[0_18px_44px_rgba(0,0,0,0.22)]"
                                      : "ring-1 ring-white/15 group-hover:ring-white/35 shadow-[0_20px_48px_rgba(0,0,0,0.45)]"
                                }`}
                              >
                                <RealWindowThumbnail
                                  windowId={tab.id}
                                  route={tab.route}
                                  title={tab.title}
                                  isLightMode={isLightMode}
                                  liveRefreshMs={650}
                                  roundedClass="rounded-[10px]"
                                />

                                {/* Hover Close Badge */}
                                <button
                                  type="button"
                                  data-task-card-close="true"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onCloseWindow(tab.id);
                                  }}
                                  aria-label={`Close ${tab.title}`}
                                  title={`Close ${tab.title}`}
                                  className="absolute top-2.5 right-2.5 z-10 w-6 h-6 rounded-full opacity-0 group-hover:opacity-100 focus:opacity-100 flex items-center justify-center bg-black/75 hover:bg-[#ff3b30] text-white shadow-md backdrop-blur-md transition-all cursor-pointer border border-white/20"
                                >
                                  <X className="w-3.5 h-3.5" />
                                </button>
                              </div>

                              {/* Centered Floating Window Label + App Icon (macOS Mission Control style) */}
                              <div
                                className={`-mt-3 relative z-10 max-w-[88%] px-3 py-1 rounded-full flex items-center gap-1.5 backdrop-blur-xl shadow-md border transition-colors ${
                                  isWinActive
                                    ? isLightMode
                                      ? "bg-white/95 border-[#0078d4]/40 text-[#111827]"
                                      : "bg-[#1d2432]/95 border-[#38bdf8]/45 text-white"
                                    : isLightMode
                                      ? "bg-white/85 border-black/10 text-[#111827]"
                                      : "bg-[#1f232c]/85 border-white/15 text-white"
                                }`}
                              >
                                <StartMenuRouteIcon
                                  route={tab.route}
                                  className="w-3.5 h-3.5 shrink-0"
                                />
                                <span className="text-[12px] font-medium truncate">
                                  {tab.title}
                                </span>
                                {ws?.isMinimized && (
                                  <span className="text-[10.5px] opacity-60 shrink-0">
                                    · Minimized
                                  </span>
                                )}
                                {ws?.snappedSide && !ws?.isMinimized && (
                                  <span className="text-[10.5px] opacity-60 shrink-0">
                                    · Snapped
                                  </span>
                                )}
                              </div>
                            </div>
                          </motion.div>
                        </motion.div>
                      );
                    })}
                  </AnimatePresence>
                </div>
              )}
            </div>
          </>
        )}

        {/* Window Card Context Menu (Move to Desktop / Close) */}
        <AnimatePresence>
          {windowContextMenu && (
            <WindowsContextMenu
              key={`taskview-win-ctx-${windowContextMenu.tab.id}`}
              x={windowContextMenu.x}
              y={windowContextMenu.y}
              ariaLabel={`${windowContextMenu.tab.title} actions`}
              onClose={() => setWindowContextMenu(null)}
              items={buildWindowMenuItems(windowContextMenu.tab)}
            />
          )}
        </AnimatePresence>

        {/* Virtual Desktop Context Menu */}
        <AnimatePresence>
          {desktopCardContextMenu && (
            <WindowsContextMenu
              key={`taskview-desk-ctx-${desktopCardContextMenu.desktop.id}`}
              x={desktopCardContextMenu.x}
              y={desktopCardContextMenu.y}
              ariaLabel={`${desktopCardContextMenu.desktop.name} actions`}
              onClose={() => setDesktopCardContextMenu(null)}
              items={[
                {
                  id: "desk-ctx-rename",
                  label: "Rename",
                  icon: <Pencil className="w-4 h-4" />,
                  onSelect: () => startRenameDesktop(desktopCardContextMenu.desktop),
                },
                {
                  id: "desk-ctx-new",
                  label: "New desktop",
                  icon: <Plus className="w-4 h-4" />,
                  onSelect: () => {
                    const newId = onCreateDesktop();
                    onSwitchDesktop(newId);
                  },
                },
                ...(virtualDesktops.length > 1
                  ? [
                      { id: "desk-ctx-div", divider: true } as WindowsContextMenuItem,
                      {
                        id: "desk-ctx-close",
                        label: "Close",
                        icon: <X className="w-4 h-4" />,
                        danger: true,
                        onSelect: () => onCloseDesktop(desktopCardContextMenu.desktop.id),
                      } as WindowsContextMenuItem,
                    ]
                  : []),
              ]}
            />
          )}
        </AnimatePresence>
      </motion.div>
    );
  },
);

TaskViewOverlay.displayName = "TaskViewOverlay";

export const TaskViewSwitcher = React.forwardRef<HTMLDivElement, TaskViewSwitcherProps>(
  ({ isOpen, ...props }, ref) => (
    <AnimatePresence>{isOpen && <TaskViewOverlay ref={ref} {...props} />}</AnimatePresence>
  ),
);

TaskViewSwitcher.displayName = "TaskViewSwitcher";
