// @ts-nocheck -- ported as-is from the original Sparkle project, which was not written for this strict TypeScript setup.
import React, {
  useRef,
  useState,
  useEffect,
  useLayoutEffect,
  useMemo,
  useCallback,
  createContext,
} from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "motion/react";
import { ArrowLeft, Menu } from "@/sparkle/components/FluentRegularIcons";
import { type AppTab } from "./SparkleTabBar";
import { StartMenuRouteIcon } from "./StartAppIcons";
import {
  useSettings,
  getTaskbarThicknessPx,
  getWindowsUiScaleMultiplier,
  FLOAT_BAR_BOTTOM_GAP_PX,
  MOBILE_TOP_BAR_HEIGHT_PX,
  MOBILE_TASKBAR_HEIGHT_PX,
  REIMAGINED_TOP_BAR_HEIGHT_PX,
} from "../hooks/useSettings";
import { getWindowMainContentSurfaceStyle, getWindowSidebarSurfaceStyle } from "./WindowAppSidebar";

export function isWindowSidebarExcludedRoute(route: string): boolean {
  const base = (route || "/").split(/[?#]/)[0].toLowerCase();
  if (base === "/file-explorer" || base.startsWith("/file-explorer/")) return true;
  if (base === "/flower" || base.startsWith("/flower/")) return true;
  if (base === "/vtvgo" || base.startsWith("/vtvgo/")) return true;
  if (base === "/wikipedia" || base.startsWith("/wikipedia/")) return true;
  if (base === "/photopea" || base.startsWith("/photopea/")) return true;
  if (base === "/activity-monitor" || base.startsWith("/activity-monitor/")) return true;
  if (
    base === "/console-direct" ||
    base.startsWith("/console-direct/") ||
    base === "/direct-command" ||
    base.startsWith("/direct-command/") ||
    base === "/terminal" ||
    base.startsWith("/terminal/") ||
    base === "/cmd" ||
    base.startsWith("/cmd/")
  )
    return true;
  if (
    base === "/system-settings" ||
    base.startsWith("/system-settings/") ||
    base === "/system-preferences" ||
    base.startsWith("/system-preferences/") ||
    base === "/project-odion" ||
    base.startsWith("/project-odion/") ||
    base === "/pc-settings" ||
    base.startsWith("/pc-settings/") ||
    base === "/settings" ||
    base.startsWith("/settings/")
  )
    return true;
  if (base === "/notepad" || base.startsWith("/notepad/")) return true;
  if (base === "/slateboard" || base.startsWith("/slateboard/")) return true;
  if (
    base === "/notes" ||
    base.startsWith("/notes/") ||
    base === "/write" ||
    base === "/present" ||
    base === "/table"
  ) {
    return true;
  }
  if (base === "/draws" || base.startsWith("/draws/")) return true;
  if (
    base === "/screenbox" ||
    base.startsWith("/screenbox/") ||
    base === "/vlc" ||
    base.startsWith("/vlc/") ||
    base === "/screenbug" ||
    base.startsWith("/screenbug/")
  ) {
    return true;
  }
  if (base === "/calculator" || base.startsWith("/calculator/")) return true;
  if (base === "/weather" || base.startsWith("/weather/")) return true;
  if (base === "/clock" || base.startsWith("/clock/")) return true;
  if (base === "/sound-memos" || base.startsWith("/sound-memos/")) return true;
  if (base === "/camera" || base.startsWith("/camera/")) return true;
  if (base === "/craftmine" || base === "/photopea") return true;
  if (base === "/sodver" || base === "/sodver/") return true;
  if (base.startsWith("/sodver/")) return true;
  if (base === "/photos" || base.startsWith("/photos/")) return true;
  if (base === "/feedback" || base.startsWith("/feedback/")) return true;
  if (base === "/add-widgets" || base.startsWith("/add-widgets/")) return true;
  if (
    base === "/live-tv" ||
    base.startsWith("/live-tv/") ||
    base === "/watch" ||
    base.startsWith("/watch/") ||
    base === "/watch-preview" ||
    base.startsWith("/watch-preview/") ||
    base === "/channels" ||
    base.startsWith("/channels/") ||
    base === "/favorites" ||
    base.startsWith("/favorites/")
  )
    return true;
  if (base === "/auth" || base === "/reset-password" || base === "/search") return true;
  return false;
}

export const WindowTitleBarPortalContext = createContext<{
  titleBarSlotEl: HTMLDivElement | null;
  isInsideWindowFrame: boolean;
  isMaximized?: boolean;
  isCompactWindow?: boolean;
  isWindowSidebarCollapsed?: boolean;
  isWindowSidebarDrawerOpen?: boolean;
  onToggleWindowSidebar?: () => void;
  onCloseWindowSidebarDrawer?: () => void;
}>({
  titleBarSlotEl: null,
  isInsideWindowFrame: false,
});

export interface AppWindowState {
  x: number;
  y: number;
  width: number;
  height: number;
  isMinimized: boolean;
  isMaximized: boolean;
  zIndex: number;
  snappedSide?: "left" | "right" | null;
  restoreBounds?: { x: number; y: number; width: number; height: number } | null;
  launchOrigin?: { x: number; y: number };
}

type AeroSnapZone = "left" | "right" | "top" | null;
type ResizeDirection = "n" | "s" | "e" | "w" | "ne" | "nw" | "se" | "sw";

interface WindowFrameProps {
  tab: AppTab;
  windowState: AppWindowState;
  isActive: boolean;
  sidebarOffset: number;
  isRightSidebar: boolean;
  canGoBack?: boolean;
  onGoBack?: () => void;
  onFocus: () => void;
  onClose: () => void;
  onMinimize: () => void;
  onToggleMaximize: () => void;
  onUpdateBounds: (bounds: Partial<AppWindowState>) => void;
  isTaskbarFloating?: boolean;
  isHiddenOnDesktop?: boolean;
  isTaskViewOpen?: boolean;
  renderWindowSidebar?: (opts: {
    isCompactWindow: boolean;
    isDrawerOpen: boolean;
    onCloseDrawer: () => void;
    isCollapsed: boolean;
    onToggleCollapse: () => void;
  }) => React.ReactNode;
  renderBody?: () => React.ReactNode;
  children?: React.ReactNode;
}

const MIN_WIDTH = 360;
const MIN_HEIGHT = 260;

interface AeroSnapPreviewOverlayProps {
  animateWindows: boolean;
  isMobileMode: boolean;
  desktopMinX: number;
  desktopMaxX: number;
  desktopMinY: number;
  desktopMaxY: number;
  zIndex: number;
  listenerRef: React.MutableRefObject<((zone: AeroSnapZone) => void) | null>;
}

const AeroSnapPreviewOverlay: React.FC<AeroSnapPreviewOverlayProps> = React.memo(
  ({
    animateWindows,
    isMobileMode,
    desktopMinX,
    desktopMaxX,
    desktopMinY,
    desktopMaxY,
    zIndex,
    listenerRef,
  }) => {
    const [zone, setZone] = useState<AeroSnapZone>(null);

    useEffect(() => {
      listenerRef.current = setZone;
      return () => {
        if (listenerRef.current === setZone) {
          listenerRef.current = null;
        }
      };
    }, [listenerRef]);

    const snapPreviewRect = useMemo(() => {
      if (!zone || isMobileMode) return null;
      const pad = 6;
      const availW = Math.max(320, desktopMaxX - desktopMinX);
      const availH = Math.max(240, desktopMaxY - desktopMinY);
      if (zone === "top") {
        return {
          left: desktopMinX + pad,
          top: desktopMinY + pad,
          width: Math.max(120, availW - pad * 2),
          height: Math.max(120, availH - pad * 2),
        };
      }
      const leftW = Math.floor(availW / 2);
      if (zone === "left") {
        return {
          left: desktopMinX + pad,
          top: desktopMinY + pad,
          width: Math.max(120, leftW - Math.round(pad * 1.5)),
          height: Math.max(120, availH - pad * 2),
        };
      }
      return {
        left: desktopMinX + leftW + Math.round(pad * 0.5),
        top: desktopMinY + pad,
        width: Math.max(120, availW - leftW - Math.round(pad * 1.5)),
        height: Math.max(120, availH - pad * 2),
      };
    }, [zone, isMobileMode, desktopMinX, desktopMaxX, desktopMinY, desktopMaxY]);

    if (typeof document === "undefined") return null;

    return createPortal(
      <AnimatePresence>
        {snapPreviewRect && (
          <motion.div
            key="aero-snap-preview"
            data-aero-snap-preview={zone}
            aria-hidden="true"
            initial={
              !animateWindows
                ? {
                    opacity: 1,
                    left: snapPreviewRect.left,
                    top: snapPreviewRect.top,
                    width: snapPreviewRect.width,
                    height: snapPreviewRect.height,
                  }
                : {
                    opacity: 0,
                    scale: 0.96,
                    left: snapPreviewRect.left,
                    top: snapPreviewRect.top,
                    width: snapPreviewRect.width,
                    height: snapPreviewRect.height,
                  }
            }
            animate={{
              opacity: 1,
              scale: 1,
              left: snapPreviewRect.left,
              top: snapPreviewRect.top,
              width: snapPreviewRect.width,
              height: snapPreviewRect.height,
            }}
            exit={!animateWindows ? { opacity: 0 } : { opacity: 0, scale: 0.97 }}
            transition={
              !animateWindows ? { duration: 0 } : { duration: 0.12, ease: [0.16, 1, 0.3, 1] }
            }
            style={{
              position: "fixed",
              zIndex: Math.max(20, zIndex - 1),
              pointerEvents: "none",
            }}
            className="rounded-[10px] border border-black/15 dark:border-white/25 bg-white/45 dark:bg-white/[0.12] backdrop-blur-xl shadow-[0_12px_36px_rgba(0,0,0,0.22)] ring-1 ring-white/30 dark:ring-white/10"
          />
        )}
      </AnimatePresence>,
      document.body,
    );
  },
);

const WindowFrameInner: React.FC<WindowFrameProps> = ({
  tab,
  windowState,
  isActive,
  sidebarOffset,
  isRightSidebar,
  canGoBack = false,
  onGoBack,
  onFocus,
  onClose,
  onMinimize,
  onToggleMaximize,
  onUpdateBounds,
  isTaskbarFloating = false,
  isHiddenOnDesktop = false,
  isTaskViewOpen = false,
  renderWindowSidebar,
  renderBody,
  children,
}) => {
  const { settings } = useSettings();
  const isFeedbackRoute = tab.route === "/feedback" || tab.route.startsWith("/feedback/");
  const reduceMotion = Boolean(settings.reduceAllMotion);
  const animateWindows = !reduceMotion && settings.animateWindows !== false;
  const animateControls = !reduceMotion && settings.animateControls !== false;
  const isMobileMode = Boolean(settings.mobileMode);
  const isReimaginedDockbar = !isMobileMode && Boolean(settings.reimaginedDockbar);
  const isSodverRoute = tab.route === "/sodver" || tab.route.startsWith("/sodver/");
  const canMaximize = !isSodverRoute && !isMobileMode;
  const effectiveIsMaximized = isMobileMode ? true : canMaximize ? windowState.isMaximized : false;
  const effectiveIsMinimized = isMobileMode ? false : windowState.isMinimized;
  const isDockWindowOverlappingEdge = (() => {
    if (typeof window === "undefined" || effectiveIsMinimized) return false;
    if (effectiveIsMaximized) return true;
    const dockEdge = getTaskbarThicknessPx(
      settings.taskbarScale,
      false,
      settings.taskbarLocation || "bottom",
    );
    const location = settings.taskbarLocation || "bottom";
    if (location === "bottom") {
      return (
        windowState.x < window.innerWidth &&
        windowState.x + windowState.width > 0 &&
        windowState.y + windowState.height > window.innerHeight - dockEdge
      );
    }
    if (location === "top") {
      return (
        windowState.x < window.innerWidth &&
        windowState.x + windowState.width > 0 &&
        windowState.y < dockEdge
      );
    }
    if (location === "left") {
      return (
        windowState.y < window.innerHeight &&
        windowState.y + windowState.height > 0 &&
        windowState.x < dockEdge
      );
    }
    return (
      windowState.y < window.innerHeight &&
      windowState.y + windowState.height > 0 &&
      windowState.x + windowState.width > window.innerWidth - dockEdge
    );
  })();
  const isTaskDockAutoHidden =
    !isMobileMode &&
    Boolean(settings.autoHideTaskDock) &&
    (!settings.smartAutoHideTaskDock || isDockWindowOverlappingEdge);
  const effectiveMenuBarHeight =
    settings.windowsMode && isReimaginedDockbar && !settings.autoHideMenuBar
      ? REIMAGINED_TOP_BAR_HEIGHT_PX
      : 0;
  const taskbarLocation = isMobileMode ? "bottom" : settings.taskbarLocation || "bottom";
  const taskbarThickness = isMobileMode
    ? MOBILE_TASKBAR_HEIGHT_PX
    : isTaskDockAutoHidden || (settings.dockbarOverlayWindow && effectiveIsMaximized)
      ? 0
      : getTaskbarThicknessPx(
          settings.taskbarScale,
          !effectiveIsMaximized && isTaskbarFloating,
          taskbarLocation,
        );
  const uiScaleMult = getWindowsUiScaleMultiplier(settings.windowsUiScale);
  const titleBarHeight =
    settings.windowsUiScale === "small" ? 38 : settings.windowsUiScale === "large" ? 48 : 42;

  const [viewport, setViewport] = useState(() => ({
    width: typeof window !== "undefined" ? window.innerWidth : 1280,
    height: typeof window !== "undefined" ? window.innerHeight : 800,
  }));

  const [showLaunchSplash, setShowLaunchSplash] = useState(true);
  const [isSplashMounted, setIsSplashMounted] = useState(true);
  const [isOpeningMotion, setIsOpeningMotion] = useState(animateWindows);
  const [isWinSidebarCollapsed, setIsWinSidebarCollapsed] = useState<boolean>(() => {
    if (isMobileMode) return true;
    try {
      return localStorage.getItem("waves_sidebar_collapsed") === "true";
    } catch {
      return false;
    }
  });
  const [isWinSidebarDrawerOpen, setIsWinSidebarDrawerOpen] = useState(false);

  useEffect(() => {
    if (isMobileMode) {
      setIsWinSidebarCollapsed(true);
    }
  }, [isMobileMode]);

  const toggleWinSidebarCollapse = useCallback(() => {
    setIsWinSidebarCollapsed((prev) => {
      const next = !prev;
      if (!isMobileMode) {
        try {
          localStorage.setItem("waves_sidebar_collapsed", String(next));
        } catch {}
      }
      return next;
    });
  }, [isMobileMode]);

  useEffect(() => {
    setIsWinSidebarDrawerOpen(false);
  }, [tab.route]);

  useLayoutEffect(() => {
    setShowLaunchSplash(true);
    setIsSplashMounted(true);
    const dissolveDelayMs = 340;
    const dissolveDurationMs = reduceMotion ? 0 : 200;
    const startDissolveTimer = window.setTimeout(() => {
      setShowLaunchSplash(false);
    }, dissolveDelayMs);
    const unmountTimer = window.setTimeout(() => {
      setIsSplashMounted(false);
    }, dissolveDelayMs + dissolveDurationMs);
    return () => {
      window.clearTimeout(startDissolveTimer);
      window.clearTimeout(unmountTimer);
    };
  }, [tab.id, reduceMotion]);

  useEffect(() => {
    if (!animateWindows) {
      setIsOpeningMotion(false);
      return;
    }
    const timer = window.setTimeout(() => setIsOpeningMotion(false), 260);
    return () => window.clearTimeout(timer);
  }, [animateWindows]);

  useEffect(() => {
    const onResize = () => {
      setViewport({ width: window.innerWidth, height: window.innerHeight });
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  const isDesktop = viewport.width >= 768;
  const floatingGap =
    !isMobileMode && !effectiveIsMaximized && isTaskbarFloating && !isTaskDockAutoHidden
      ? FLOAT_BAR_BOTTOM_GAP_PX
      : 0;
  const taskbarOffset = settings.windowsMode ? taskbarThickness + floatingGap : 0;
  const baseDesktopMinX = isDesktop && !isRightSidebar ? sidebarOffset : 0;
  const baseDesktopMaxX =
    isDesktop && isRightSidebar ? viewport.width - sidebarOffset : viewport.width;
  const desktopMinX = isMobileMode
    ? 0
    : settings.windowsMode && taskbarLocation === "left"
      ? Math.max(baseDesktopMinX, taskbarOffset)
      : baseDesktopMinX;
  const desktopMaxX = isMobileMode
    ? viewport.width
    : settings.windowsMode && taskbarLocation === "right"
      ? Math.min(baseDesktopMaxX, viewport.width - taskbarOffset)
      : baseDesktopMaxX;
  const desktopMinY = isMobileMode
    ? MOBILE_TOP_BAR_HEIGHT_PX
    : effectiveMenuBarHeight +
      (settings.windowsMode && taskbarLocation === "top" ? taskbarOffset : 0);
  const desktopMaxY = isMobileMode
    ? Math.max(MOBILE_TOP_BAR_HEIGHT_PX + 240, viewport.height - MOBILE_TASKBAR_HEIGHT_PX)
    : settings.windowsMode && taskbarLocation === "bottom"
      ? viewport.height - taskbarOffset
      : settings.windowsMode
        ? viewport.height
        : viewport.height - taskbarThickness - floatingGap;

  // Dragging state
  const dragRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    liveX: number;
    liveY: number;
    hasMoved: boolean;
    wasMaximized: boolean;
    wasSnapped: "left" | "right" | null;
    restoredWidth: number;
    restoredHeight: number;
    hasUnmaximized: boolean;
    unmaximizedWidth?: number;
    unmaximizedHeight?: number;
  } | null>(null);

  const snapPreviewZoneRef = useRef<AeroSnapZone>(null);
  const snapPreviewListenerRef = useRef<((zone: AeroSnapZone) => void) | null>(null);
  const updateSnapPreviewZone = useCallback((zone: AeroSnapZone) => {
    if (snapPreviewZoneRef.current !== zone) {
      snapPreviewZoneRef.current = zone;
      snapPreviewListenerRef.current?.(zone);
    }
  }, []);

  // Resizing state
  const resizeRef = useRef<{
    dir: ResizeDirection;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    origW: number;
    origH: number;
    liveX: number;
    liveY: number;
    liveW: number;
    liveH: number;
    hasResized: boolean;
  } | null>(null);

  const [isInteracting, setIsInteracting] = useState(false);
  const [isCommitSnap, setIsCommitSnap] = useState(false);
  const [titleBarSlotEl, setTitleBarSlotEl] = useState<HTMLDivElement | null>(null);
  const frameRef = useRef<HTMLElement | null>(null);
  const titleBarRef = useRef<HTMLDivElement | null>(null);
  const liveDragTransformRef = useRef<{ tx: number; ty: number } | null>(null);

  useEffect(() => {
    if (!isCommitSnap) return;
    let raf2 = 0;
    const raf1 = window.requestAnimationFrame(() => {
      raf2 = window.requestAnimationFrame(() => setIsCommitSnap(false));
    });
    return () => {
      window.cancelAnimationFrame(raf1);
      if (raf2) window.cancelAnimationFrame(raf2);
    };
  }, [isCommitSnap]);

  useLayoutEffect(() => {
    const frameEl = frameRef.current;
    if (!frameEl) return;
    if (dragRef.current?.active && liveDragTransformRef.current) {
      const { tx, ty } = liveDragTransformRef.current;
      frameEl.style.transform = `translate3d(${tx}px, ${ty}px, 0)`;
    }
  });
  const hasMergedTabBar =
    tab.route === "/file-explorer" ||
    tab.route.startsWith("/file-explorer/") ||
    tab.route === "/notepad" ||
    tab.route.startsWith("/notepad/");
  const isPhotosRoute = tab.route === "/photos" || tab.route.startsWith("/photos/");
  const effectiveTitleBarHeight = isMobileMode
    ? Math.max(titleBarHeight, 44)
    : hasMergedTabBar
      ? Math.max(titleBarHeight, 44)
      : titleBarHeight;

  // Compute displayed geometry
  const maxWidth = Math.max(320, desktopMaxX - desktopMinX);
  const maxHeight = Math.max(240, desktopMaxY - desktopMinY);
  const effectiveSnappedSide =
    canMaximize && !effectiveIsMaximized ? windowState.snappedSide : null;
  const leftHalfWidth = Math.floor(maxWidth / 2);
  const rightHalfWidth = maxWidth - leftHalfWidth;

  const computedLeft = Math.round(
    effectiveIsMaximized
      ? desktopMinX
      : effectiveSnappedSide === "left"
        ? desktopMinX
        : effectiveSnappedSide === "right"
          ? desktopMinX + leftHalfWidth
          : Math.max(
              desktopMinX - windowState.width + 120,
              Math.min(windowState.x, desktopMaxX - 120),
            ),
  );
  const computedTop = Math.round(
    effectiveIsMaximized || effectiveSnappedSide
      ? desktopMinY
      : Math.max(desktopMinY, Math.min(windowState.y, Math.max(desktopMinY, desktopMaxY - 36))),
  );
  const computedWidth = Math.round(
    effectiveIsMaximized
      ? maxWidth
      : effectiveSnappedSide === "left"
        ? leftHalfWidth
        : effectiveSnappedSide === "right"
          ? rightHalfWidth
          : Math.min(windowState.width, maxWidth),
  );
  const computedHeight = Math.round(
    effectiveIsMaximized || effectiveSnappedSide
      ? maxHeight
      : Math.min(windowState.height, maxHeight),
  );

  const latestRef = useRef({
    windowState,
    isActive,
    isMobileMode,
    canMaximize,
    effectiveIsMaximized,
    effectiveTitleBarHeight,
    desktopMinX,
    desktopMaxX,
    desktopMinY,
    desktopMaxY,
    computedLeft,
    computedTop,
    computedWidth,
    computedHeight,
    onFocus,
    onUpdateBounds,
    onToggleMaximize,
    updateSnapPreviewZone,
  });
  latestRef.current = {
    windowState,
    isActive,
    isMobileMode,
    canMaximize,
    effectiveIsMaximized,
    effectiveTitleBarHeight,
    desktopMinX,
    desktopMaxX,
    desktopMinY,
    desktopMaxY,
    computedLeft,
    computedTop,
    computedWidth,
    computedHeight,
    onFocus,
    onUpdateBounds,
    onToggleMaximize,
    updateSnapPreviewZone,
  };

  // Native DOM listeners on titleBarRef (and [data-window-drag-region] for titlebarless apps like Flower)
  // ensure merged React Portal tab bars and integrated headers still drag and double-click-maximize cleanly.
  useEffect(() => {
    const frameEl = frameRef.current;
    const titleEl = titleBarRef.current;
    const dragTarget = titleEl || frameEl;
    if (!dragTarget) return;

    const NO_DRAG_SELECTOR =
      'button, [role="button"], input, textarea, select, a, [role="tab"], [data-window-no-drag]';

    const canStartDrag = (target: HTMLElement | null) => {
      if (!target || target.closest(NO_DRAG_SELECTOR)) return false;
      if (titleEl && titleEl.contains(target)) return true;
      return Boolean(target.closest('[data-window-drag-region="true"]'));
    };

    const onNativePointerDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      const target = e.target as HTMLElement | null;
      if (!canStartDrag(target)) return;

      const {
        windowState: ws,
        isActive: activeNow,
        isMobileMode: mobileLocked,
        effectiveIsMaximized: wasMax,
        canMaximize: canMax,
        computedLeft: curLeft,
        computedTop: curTop,
        onFocus: focusWin,
        updateSnapPreviewZone: setSnapZone,
      } = latestRef.current;
      if (!activeNow) focusWin();
      if (mobileLocked) return;
      liveDragTransformRef.current = { tx: 0, ty: 0 };
      setIsInteracting(true);
      setSnapZone(null);

      try {
        dragTarget.setPointerCapture(e.pointerId);
      } catch {
        // Ignore if pointer capture is unavailable
      }

      const wasSnapped = canMax && !wasMax ? ws.snappedSide || null : null;
      const restoreSource = ws.restoreBounds;

      dragRef.current = {
        active: true,
        startX: e.clientX,
        startY: e.clientY,
        origX: curLeft,
        origY: curTop,
        liveX: curLeft,
        liveY: curTop,
        hasMoved: false,
        wasMaximized: wasMax,
        wasSnapped,
        restoredWidth: restoreSource?.width ?? ws.width,
        restoredHeight: restoreSource?.height ?? ws.height,
        hasUnmaximized: false,
      };
    };

    const onNativeDblClick = (e: MouseEvent) => {
      if (latestRef.current.isMobileMode || !latestRef.current.canMaximize) return;
      const target = e.target as HTMLElement | null;
      if (!canStartDrag(target)) return;
      latestRef.current.onToggleMaximize();
    };

    dragTarget.addEventListener("pointerdown", onNativePointerDown);
    dragTarget.addEventListener("dblclick", onNativeDblClick);
    return () => {
      dragTarget.removeEventListener("pointerdown", onNativePointerDown);
      dragTarget.removeEventListener("dblclick", onNativeDblClick);
    };
  }, [tab.route]);

  // Global pointermove / pointerup listeners for zero-lag GPU dragging & direct DOM resizing
  useEffect(() => {
    if (!isInteracting) return;

    const detectSnapZone = (
      clientX: number,
      clientY: number,
      minX: number,
      maxX: number,
      minY: number,
      canMax: boolean,
    ): AeroSnapZone => {
      if (!canMax) return null;
      if (clientX <= minX + 18) return "left";
      if (clientX >= maxX - 18) return "right";
      if (clientY <= minY + 14) return "top";
      return null;
    };

    const onWindowPointerMove = (e: PointerEvent) => {
      const {
        windowState: ws,
        canMaximize: canMax,
        effectiveTitleBarHeight: barH,
        desktopMinX: minX,
        desktopMaxX: maxX,
        desktopMinY: minY,
        desktopMaxY: maxY,
        onUpdateBounds: updateBounds,
        updateSnapPreviewZone: setSnapZone,
      } = latestRef.current;

      const frameEl = frameRef.current;
      const drag = dragRef.current;
      if (drag && drag.active) {
        const dx = e.clientX - drag.startX;
        const dy = e.clientY - drag.startY;

        if ((drag.wasMaximized || drag.wasSnapped) && !drag.hasUnmaximized) {
          if (Math.hypot(dx, dy) < 6) return;
          const availableW = maxX - minX;
          const availableH = maxY - minY;
          const targetW = Math.round(Math.min(drag.restoredWidth, availableW - 16));
          const targetH = Math.round(Math.min(drag.restoredHeight, availableH - 16));
          const newX = Math.round(
            Math.max(minX, Math.min(e.clientX - targetW / 2, maxX - targetW)),
          );
          const newY = Math.round(
            Math.max(minY, Math.min(e.clientY - Math.round(barH / 2), maxY - 40)),
          );
          drag.origX = newX;
          drag.origY = newY;
          drag.liveX = newX;
          drag.liveY = newY;
          drag.startX = e.clientX;
          drag.startY = e.clientY;
          drag.hasUnmaximized = true;
          drag.hasMoved = true;
          drag.unmaximizedWidth = targetW;
          drag.unmaximizedHeight = targetH;
          liveDragTransformRef.current = { tx: 0, ty: 0 };
          if (frameEl) {
            frameEl.style.left = `${newX}px`;
            frameEl.style.top = `${newY}px`;
            frameEl.style.width = `${targetW}px`;
            frameEl.style.height = `${targetH}px`;
            frameEl.style.transform = "";
          }
          setIsCommitSnap(true);
          updateBounds({
            isMaximized: false,
            snappedSide: null,
            restoreBounds: null,
            x: newX,
            y: newY,
            width: targetW,
            height: targetH,
          });
          setSnapZone(detectSnapZone(e.clientX, e.clientY, minX, maxX, minY, canMax));
          return;
        }

        const activeW =
          drag.hasUnmaximized && drag.unmaximizedWidth ? drag.unmaximizedWidth : ws.width;
        const nextX = Math.round(
          Math.max(minX - activeW + 120, Math.min(drag.origX + dx, maxX - 120)),
        );
        const nextY = Math.round(Math.max(minY, Math.min(drag.origY + dy, maxY - 36)));
        drag.liveX = nextX;
        drag.liveY = nextY;
        if (nextX !== drag.origX || nextY !== drag.origY) {
          drag.hasMoved = true;
        }
        const tx = nextX - drag.origX;
        const ty = nextY - drag.origY;
        liveDragTransformRef.current = { tx, ty };
        if (frameEl) {
          frameEl.style.transform = `translate3d(${tx}px, ${ty}px, 0)`;
        }
        setSnapZone(detectSnapZone(e.clientX, e.clientY, minX, maxX, minY, canMax));
      }

      const r = resizeRef.current;
      if (r) {
        const dx = e.clientX - r.startX;
        const dy = e.clientY - r.startY;

        let nextX = r.origX;
        let nextY = r.origY;
        let nextW = r.origW;
        let nextH = r.origH;

        const minW = Math.min(MIN_WIDTH, maxX - minX);
        const minH = Math.min(MIN_HEIGHT, maxY - minY);

        if (r.dir.includes("e")) {
          nextW = Math.round(Math.max(minW, Math.min(r.origW + dx, maxX - r.origX)));
        }
        if (r.dir.includes("s")) {
          nextH = Math.round(Math.max(minH, Math.min(r.origH + dy, maxY - r.origY)));
        }
        if (r.dir.includes("w")) {
          const rawW = r.origW - dx;
          const clampedW = Math.round(Math.max(minW, Math.min(rawW, r.origX + r.origW - minX)));
          nextX = Math.round(r.origX + (r.origW - clampedW));
          nextW = clampedW;
        }
        if (r.dir.includes("n")) {
          const rawH = r.origH - dy;
          const clampedH = Math.round(Math.max(minH, Math.min(rawH, r.origY + r.origH - minY)));
          nextY = Math.round(r.origY + (r.origH - clampedH));
          nextH = clampedH;
        }

        r.liveX = nextX;
        r.liveY = nextY;
        r.liveW = nextW;
        r.liveH = nextH;
        r.hasResized =
          nextX !== r.origX || nextY !== r.origY || nextW !== r.origW || nextH !== r.origH;

        if (frameEl) {
          frameEl.style.left = `${nextX}px`;
          frameEl.style.top = `${nextY}px`;
          frameEl.style.width = `${nextW}px`;
          frameEl.style.height = `${nextH}px`;
        }
      }
    };

    const onWindowPointerEnd = () => {
      const drag = dragRef.current;
      const resize = resizeRef.current;
      const frameEl = frameRef.current;
      if (drag?.active || resize) {
        liveDragTransformRef.current = null;

        if (drag?.active) {
          const zone = snapPreviewZoneRef.current;
          latestRef.current.updateSnapPreviewZone(null);
          const {
            desktopMinX: minX,
            desktopMaxX: maxX,
            desktopMinY: minY,
            desktopMaxY: maxY,
            windowState: ws,
            onUpdateBounds: updateBounds,
          } = latestRef.current;

          if (zone && latestRef.current.canMaximize) {
            if (frameEl) {
              frameEl.style.transform = "";
            }
            const availW = Math.max(320, maxX - minX);
            const availH = Math.max(240, maxY - minY);
            const restoreBounds = ws.restoreBounds ?? {
              x: Math.max(minX, Math.min(drag.liveX, maxX - 160)),
              y: Math.max(minY, Math.min(drag.liveY, maxY - 80)),
              width: drag.restoredWidth,
              height: drag.restoredHeight,
            };

            if (zone === "top") {
              updateBounds({
                isMaximized: true,
                snappedSide: null,
                restoreBounds: null,
                x: restoreBounds.x,
                y: restoreBounds.y,
                width: restoreBounds.width,
                height: restoreBounds.height,
              });
            } else if (zone === "left") {
              const halfW = Math.floor(availW / 2);
              updateBounds({
                isMaximized: false,
                snappedSide: "left",
                restoreBounds,
                x: minX,
                y: minY,
                width: halfW,
                height: availH,
              });
            } else if (zone === "right") {
              const leftHalfW = Math.floor(availW / 2);
              const rightHalfW = availW - leftHalfW;
              updateBounds({
                isMaximized: false,
                snappedSide: "right",
                restoreBounds,
                x: minX + leftHalfW,
                y: minY,
                width: rightHalfW,
                height: availH,
              });
            }
          } else if (drag.hasMoved) {
            // Apply final left/top synchronously before clearing translate3d so there is zero snap-back frame
            if (frameEl) {
              frameEl.style.left = `${drag.liveX}px`;
              frameEl.style.top = `${drag.liveY}px`;
              frameEl.style.transform = "";
            }
            setIsCommitSnap(true);
            updateBounds({ x: drag.liveX, y: drag.liveY });
          } else if (frameEl) {
            frameEl.style.transform = "";
          }
          drag.active = false;
        } else if (frameEl) {
          frameEl.style.transform = "";
        }

        if (resize?.hasResized) {
          setIsCommitSnap(true);
          latestRef.current.onUpdateBounds({
            x: resize.liveX,
            y: resize.liveY,
            width: resize.liveW,
            height: resize.liveH,
            snappedSide: null,
            restoreBounds: null,
          });
        }
        resizeRef.current = null;
        document.documentElement.classList.remove(
          "window-resizing-ns",
          "window-resizing-ew",
          "window-resizing-nwse",
          "window-resizing-nesw",
        );
        setIsInteracting(false);
      }
    };

    window.addEventListener("pointermove", onWindowPointerMove);
    window.addEventListener("pointerup", onWindowPointerEnd);
    window.addEventListener("pointercancel", onWindowPointerEnd);
    window.addEventListener("blur", onWindowPointerEnd);
    const frameNode = frameRef.current;
    return () => {
      liveDragTransformRef.current = null;
      if (frameNode) {
        frameNode.style.transform = "";
      }
      document.documentElement.classList.remove(
        "window-resizing-ns",
        "window-resizing-ew",
        "window-resizing-nwse",
        "window-resizing-nesw",
      );
      latestRef.current.updateSnapPreviewZone(null);
      window.removeEventListener("pointermove", onWindowPointerMove);
      window.removeEventListener("pointerup", onWindowPointerEnd);
      window.removeEventListener("pointercancel", onWindowPointerEnd);
      window.removeEventListener("blur", onWindowPointerEnd);
    };
  }, [isInteracting]);

  const handleResizePointerDown = useCallback(
    (dir: ResizeDirection, e: React.PointerEvent<HTMLDivElement>) => {
      if (e.button !== 0 || effectiveIsMaximized || isMobileMode) return;
      e.preventDefault();
      e.stopPropagation();
      if (!isActive) onFocus();
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Ignore if pointer capture is unavailable
      }
      const cursorClass =
        dir === "n" || dir === "s"
          ? "window-resizing-ns"
          : dir === "e" || dir === "w"
            ? "window-resizing-ew"
            : dir === "nw" || dir === "se"
              ? "window-resizing-nwse"
              : "window-resizing-nesw";
      document.documentElement.classList.add(cursorClass);
      setIsInteracting(true);

      resizeRef.current = {
        dir,
        startX: e.clientX,
        startY: e.clientY,
        origX: computedLeft,
        origY: computedTop,
        origW: computedWidth,
        origH: computedHeight,
        liveX: computedLeft,
        liveY: computedTop,
        liveW: computedWidth,
        liveH: computedHeight,
        hasResized: false,
      };
    },
    [
      effectiveIsMaximized,
      isMobileMode,
      isActive,
      computedLeft,
      computedTop,
      computedWidth,
      computedHeight,
      onFocus,
    ],
  );

  const resizeHandles: Array<{ dir: ResizeDirection; className: string; cursor: string }> = [
    { dir: "n", className: "-top-[5px] left-3 right-3 h-[9px] z-[120]", cursor: "ns-resize" },
    { dir: "s", className: "-bottom-[5px] left-3 right-3 h-[10px] z-[120]", cursor: "ns-resize" },
    { dir: "w", className: "-left-[5px] top-3 bottom-3 w-[10px] z-[120]", cursor: "ew-resize" },
    { dir: "e", className: "-right-[5px] top-3 bottom-3 w-[10px] z-[120]", cursor: "ew-resize" },
    { dir: "nw", className: "-top-[6px] -left-[6px] w-4 h-4 z-[121]", cursor: "nwse-resize" },
    { dir: "ne", className: "-top-[6px] -right-[6px] w-4 h-4 z-[121]", cursor: "nesw-resize" },
    { dir: "sw", className: "-bottom-[6px] -left-[6px] w-4 h-4 z-[121]", cursor: "nesw-resize" },
    { dir: "se", className: "-bottom-[6px] -right-[6px] w-4 h-4 z-[121]", cursor: "nwse-resize" },
  ];

  const isWeatherRoute = tab.route === "/weather" || tab.route.startsWith("/weather/");
  const isVtvgoRoute = tab.route === "/vtvgo" || tab.route.startsWith("/vtvgo/");
  const isWikipediaRoute = tab.route === "/wikipedia" || tab.route.startsWith("/wikipedia/");
  const isPhotopeaRoute = tab.route === "/photopea" || tab.route.startsWith("/photopea/");
  const isClockRoute = tab.route === "/clock" || tab.route.startsWith("/clock/");
  const isSoundMemosRoute = tab.route === "/sound-memos" || tab.route.startsWith("/sound-memos/");
  const isProjectOdionRoute =
    tab.route === "/project-odion" || tab.route.startsWith("/project-odion/");
  const isAddWidgetsRoute = tab.route === "/add-widgets" || tab.route.startsWith("/add-widgets/");
  const isFlowerRoute =
    tab.route === "/flower" ||
    tab.route.startsWith("/flower/") ||
    tab.route === "/file-explorer" ||
    tab.route.startsWith("/file-explorer/") ||
    tab.route === "/searcher" ||
    tab.route.startsWith("/searcher/");
  const isSystemSettingsRoute =
    tab.route === "/system-settings" ||
    tab.route.startsWith("/system-settings/") ||
    tab.route === "/system-preferences" ||
    tab.route.startsWith("/system-preferences/") ||
    tab.route === "/project-odion" ||
    tab.route.startsWith("/project-odion/") ||
    tab.route === "/pc-settings" ||
    tab.route.startsWith("/pc-settings/") ||
    tab.route === "/settings" ||
    tab.route.startsWith("/settings/");
  const isActivityMonitorRoute =
    tab.route === "/activity-monitor" ||
    tab.route.startsWith("/activity-monitor/") ||
    tab.route === "/task-manager" ||
    tab.route.startsWith("/task-manager/");
  const isConsoleDirectRoute =
    tab.route === "/console-direct" ||
    tab.route.startsWith("/console-direct/") ||
    tab.route === "/direct-command" ||
    tab.route.startsWith("/direct-command/") ||
    tab.route === "/terminal" ||
    tab.route.startsWith("/terminal/") ||
    tab.route === "/cmd" ||
    tab.route.startsWith("/cmd/");
  const isMacNotesRoute =
    tab.route === "/notepad" ||
    tab.route.startsWith("/notepad/") ||
    tab.route === "/slateboard" ||
    tab.route.startsWith("/slateboard/") ||
    tab.route === "/notes" ||
    tab.route.startsWith("/notes/") ||
    tab.route === "/write" ||
    tab.route === "/present" ||
    tab.route === "/table";
  const isMacWatchRoute =
    tab.route === "/live-tv" ||
    tab.route.startsWith("/live-tv/") ||
    tab.route.startsWith("/live-tv?") ||
    tab.route === "/watch" ||
    tab.route.startsWith("/watch/") ||
    tab.route.startsWith("/watch?") ||
    tab.route === "/watch-preview" ||
    tab.route.startsWith("/watch-preview/") ||
    tab.route.startsWith("/watch-preview?") ||
    tab.route === "/channels" ||
    tab.route.startsWith("/channels/") ||
    tab.route.startsWith("/channels?") ||
    tab.route === "/favorites" ||
    tab.route.startsWith("/favorites/") ||
    tab.route.startsWith("/favorites?");
  const isMacTitlebarlessRoute =
    isFlowerRoute ||
    isSystemSettingsRoute ||
    isWeatherRoute ||
    isActivityMonitorRoute ||
    isConsoleDirectRoute ||
    isMacNotesRoute ||
    isMacWatchRoute ||
    isClockRoute ||
    isPhotosRoute ||
    isFeedbackRoute ||
    isVtvgoRoute ||
    isWikipediaRoute ||
    isPhotopeaRoute;

  const isCustomRouteFull =
    tab.route === "/craftmine" ||
    tab.route === "/photopea" ||
    tab.route === "/vtvgo" ||
    tab.route === "/wikipedia" ||
    tab.route === "/calculator" ||
    tab.route.startsWith("/calculator/") ||
    tab.route.startsWith("/draws/") ||
    tab.route === "/html-writer" ||
    tab.route.startsWith("/html-writer/") ||
    isMacNotesRoute ||
    isMacWatchRoute ||
    tab.route === "/file-explorer" ||
    tab.route.startsWith("/file-explorer/") ||
    tab.route === "/flower" ||
    tab.route.startsWith("/flower/") ||
    isSystemSettingsRoute ||
    isActivityMonitorRoute ||
    isConsoleDirectRoute ||
    isPhotosRoute ||
    isFeedbackRoute ||
    isWeatherRoute ||
    isClockRoute ||
    isSoundMemosRoute ||
    isProjectOdionRoute ||
    isAddWidgetsRoute;

  const baseWinRoute = (tab.route || "/").split(/[?#]/)[0].toLowerCase();
  const isDiscoverRoute =
    baseWinRoute === "/" || baseWinRoute === "/home" || baseWinRoute === "/home-preview";
  const showEmbeddedSidebar = Boolean(
    settings.windowsMode &&
    renderWindowSidebar &&
    !isWindowSidebarExcludedRoute(tab.route) &&
    !(isDiscoverRoute && !settings.discoverFunctional),
  );
  const showTitleBarHamburger = showEmbeddedSidebar;
  const isCompactWindow = isMobileMode || computedWidth < 680;
  const embeddedSidebarNode = showEmbeddedSidebar
    ? renderWindowSidebar?.({
        isCompactWindow,
        isDrawerOpen: isWinSidebarDrawerOpen,
        onCloseDrawer: () => setIsWinSidebarDrawerOpen(false),
        isCollapsed: isWinSidebarCollapsed,
        onToggleCollapse: toggleWinSidebarCollapse,
      })
    : null;

  const launchOrigin = windowState.launchOrigin;
  const targetCenterX = computedLeft + computedWidth / 2;
  const targetCenterY = computedTop + computedHeight / 2;
  const initialOffsetX = launchOrigin ? launchOrigin.x - targetCenterX : 0;
  const initialOffsetY = launchOrigin ? launchOrigin.y - targetCenterY : 0;
  const initialScale = launchOrigin ? (isMobileMode ? 0.16 : 0.14) : isMobileMode ? 0.78 : 0.68;

  return (
    <motion.section
      ref={frameRef}
      role="dialog"
      aria-label={tab.title}
      aria-hidden={effectiveIsMinimized || isHiddenOnDesktop}
      data-window-id={tab.id}
      data-window-frame="true"
      data-window-hidden={isHiddenOnDesktop ? "true" : "false"}
      data-window-active={isActive && !isHiddenOnDesktop ? "true" : "false"}
      onPointerDownCapture={() => {
        if (!isHiddenOnDesktop && !isActive) onFocus();
      }}
      initial={
        !animateWindows
          ? false
          : {
              opacity: 0,
              scale: initialScale,
              x: initialOffsetX,
              y: initialOffsetY,
              left: computedLeft,
              top: computedTop,
              width: computedWidth,
              height: computedHeight,
            }
      }
      animate={
        !animateWindows
          ? isHiddenOnDesktop || effectiveIsMinimized
            ? { opacity: 0 }
            : { opacity: 1 }
          : isInteracting
            ? { opacity: 1 }
            : isHiddenOnDesktop
              ? {
                  opacity: 0,
                  scale: 1,
                  x: 0,
                  y: 0,
                  ...(!isCommitSnap
                    ? {
                        left: computedLeft,
                        top: computedTop,
                        width: computedWidth,
                        height: computedHeight,
                      }
                    : {}),
                }
              : effectiveIsMinimized
                ? {
                    opacity: 0,
                    scale: 0.72,
                    x: 0,
                    y: 110,
                    ...(!isCommitSnap
                      ? {
                          left: computedLeft,
                          top: computedTop,
                          width: computedWidth,
                          height: computedHeight,
                        }
                      : {}),
                  }
                : {
                    opacity: 1,
                    scale: 1,
                    x: 0,
                    y: 0,
                    ...(!isCommitSnap
                      ? {
                          left: computedLeft,
                          top: computedTop,
                          width: computedWidth,
                          height: computedHeight,
                        }
                      : {}),
                  }
      }
      exit={
        !animateWindows || isHiddenOnDesktop
          ? { opacity: 0, transition: { duration: 0 } }
          : {
              opacity: 0,
              scale: 0.9,
              y: 10,
              transition: { duration: 0.14, ease: [0.4, 0, 1, 1] },
            }
      }
      transition={
        !animateWindows || isInteracting || isCommitSnap || isHiddenOnDesktop
          ? { duration: 0 }
          : isOpeningMotion
            ? {
                duration: 0.22,
                ease: [0.22, 1, 0.36, 1],
                opacity: { duration: 0.12, ease: "easeOut" },
              }
            : {
                duration: 0.18,
                ease: [0.22, 1, 0.36, 1],
                opacity: { duration: 0.12, ease: "easeOut" },
              }
      }
      onAnimationComplete={() => {
        if (isOpeningMotion) setIsOpeningMotion(false);
      }}
      style={{
        position: "fixed",
        zIndex: isHiddenOnDesktop ? 1 : windowState.zIndex,
        transformOrigin: "center center",
        ...(isInteracting
          ? {
              left: resizeRef.current
                ? `${resizeRef.current.liveX}px`
                : dragRef.current?.active
                  ? `${dragRef.current.origX}px`
                  : `${computedLeft}px`,
              top: resizeRef.current
                ? `${resizeRef.current.liveY}px`
                : dragRef.current?.active
                  ? `${dragRef.current.origY}px`
                  : `${computedTop}px`,
              width: resizeRef.current
                ? `${resizeRef.current.liveW}px`
                : dragRef.current?.active && dragRef.current.unmaximizedWidth
                  ? `${dragRef.current.unmaximizedWidth}px`
                  : `${computedWidth}px`,
              height: resizeRef.current
                ? `${resizeRef.current.liveH}px`
                : dragRef.current?.active && dragRef.current.unmaximizedHeight
                  ? `${dragRef.current.unmaximizedHeight}px`
                  : `${computedHeight}px`,
              willChange: resizeRef.current ? "left, top, width, height" : "transform",
              ...(liveDragTransformRef.current
                ? {
                    transform: `translate3d(${liveDragTransformRef.current.tx}px, ${liveDragTransformRef.current.ty}px, 0)`,
                  }
                : {}),
            }
          : !animateWindows || isCommitSnap
            ? {
                left: `${computedLeft}px`,
                top: `${computedTop}px`,
                width: `${computedWidth}px`,
                height: `${computedHeight}px`,
                ...(animateWindows && !isOpeningMotion && !effectiveIsMinimized
                  ? { transform: "none" }
                  : {}),
              }
            : isOpeningMotion || effectiveIsMinimized
              ? {}
              : { transform: "none" }),
      }}
      className={`overflow-visible select-text ${
        effectiveIsMinimized || isHiddenOnDesktop ? "pointer-events-none" : "pointer-events-auto"
      } ${isInteracting ? "select-none" : ""}`}
    >
      {/* 8-Direction Resize Handles when restored (straddle perimeter outside clipped frame) */}
      {!effectiveIsMaximized &&
        !isMobileMode &&
        resizeHandles.map((handle) => (
          <div
            key={handle.dir}
            data-window-resize={handle.dir}
            data-window-no-drag="true"
            onPointerDown={(e) => handleResizePointerDown(handle.dir, e)}
            style={{ cursor: handle.cursor, backgroundColor: "rgba(0, 0, 0, 0.001)" }}
            className={`absolute ${handle.className} pointer-events-auto select-none touch-none`}
          />
        ))}

      <div
        data-window-active={isActive ? "true" : "false"}
        data-window-interacting={isInteracting ? "true" : "false"}
        data-window-minimized={effectiveIsMinimized ? "true" : "false"}
        data-window-snapped={effectiveSnappedSide || "none"}
        data-flower-window={isFlowerRoute ? "true" : undefined}
        data-system-settings-window={isSystemSettingsRoute ? "true" : undefined}
        data-weather-window={isWeatherRoute ? "true" : undefined}
        data-activity-monitor-window={isActivityMonitorRoute ? "true" : undefined}
        data-console-direct-window={isConsoleDirectRoute ? "true" : undefined}
        data-mac-notes-window={isMacNotesRoute ? "true" : undefined}
        data-mac-watch-window={isMacWatchRoute ? "true" : undefined}
        data-clock-window={isClockRoute ? "true" : undefined}
        data-photos-window={isPhotosRoute ? "true" : undefined}
        data-feedback-window={isFeedbackRoute ? "true" : undefined}
        data-vtvgo-window={isVtvgoRoute ? "true" : undefined}
        data-wikipedia-window={isWikipediaRoute ? "true" : undefined}
        data-photopea-window={isPhotopeaRoute ? "true" : undefined}
        className={`windows-mica-frame relative w-full h-full flex flex-col overflow-hidden ${
          effectiveIsMaximized || isMobileMode
            ? "rounded-none border-0"
            : effectiveSnappedSide
              ? "rounded-none border border-black/15 dark:border-white/[0.14]"
              : "rounded-[10px] border border-black/15 dark:border-white/[0.14]"
        } ${
          isActive
            ? "shadow-[0_24px_64px_rgba(0,0,0,0.48),0_4px_16px_rgba(0,0,0,0.22)] ring-1 ring-black/5 dark:ring-white/[0.08]"
            : "shadow-[0_12px_36px_rgba(0,0,0,0.28)]"
        } ${isInteracting ? "select-none" : "transition-[border-radius,box-shadow] duration-200"}`}
      >
        {/* Titlebarless floating macOS traffic lights for Flower & System Settings */}
        {isMacTitlebarlessRoute ? (
          <div
            className={
              isPhotopeaRoute
                ? "group/photopea-traffic absolute top-0 left-0 z-[120] w-[88px] h-[42px] flex items-start pl-[10px] pt-[10px] select-none"
                : "contents"
            }
          >
            <div
              className={`group/traffic flex items-center gap-[8px] select-none ${
                isPhotopeaRoute
                  ? "px-2 py-1.5 rounded-full bg-black/45 backdrop-blur-md shadow-md opacity-0 pointer-events-none transition-opacity duration-150 group-hover/photopea-traffic:opacity-100 group-hover/photopea-traffic:pointer-events-auto"
                  : isVtvgoRoute || isWikipediaRoute
                    ? "absolute z-[120] top-[12px] left-[12px] px-2 py-1.5 rounded-full bg-black/35 backdrop-blur-md shadow-md"
                    : "absolute z-[120] top-[18px] left-[16px]"
              }`}
            >
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onClose();
                }}
                aria-label={`Close ${tab.title}`}
                title="Close"
                className={`${
                  isMobileMode ? "w-[14px] h-[14px]" : "w-[12px] h-[12px]"
                } rounded-full flex items-center justify-center p-0 cursor-pointer transition-all duration-150 active:brightness-90 ${
                  isActive
                    ? "bg-[#FF5F57] border border-[#E0443E]/80"
                    : "bg-black/15 dark:bg-white/20 border border-black/10 dark:border-white/15 group-hover/traffic:bg-[#FF5F57] group-hover/traffic:border-[#E0443E]/80"
                }`}
              >
                <svg
                  className="w-[8px] h-[8px] opacity-0 group-hover/traffic:opacity-100 transition-opacity duration-100 pointer-events-none"
                  viewBox="0 0 8 8"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M2 2l4 4M6 2L2 6"
                    stroke="#4D0000"
                    strokeWidth="1.25"
                    strokeLinecap="round"
                  />
                </svg>
              </button>
              {!isMobileMode && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onMinimize();
                  }}
                  aria-label={`Minimize ${tab.title}`}
                  title="Minimize"
                  className={`w-[12px] h-[12px] rounded-full flex items-center justify-center p-0 cursor-pointer transition-all duration-150 active:brightness-90 ${
                    isActive
                      ? "bg-[#FEBC2E] border border-[#D89E24]/80"
                      : "bg-black/15 dark:bg-white/20 border border-black/10 dark:border-white/15 group-hover/traffic:bg-[#FEBC2E] group-hover/traffic:border-[#D89E24]/80"
                  }`}
                >
                  <svg
                    className="w-[8px] h-[8px] opacity-0 group-hover/traffic:opacity-100 transition-opacity duration-100 pointer-events-none"
                    viewBox="0 0 8 8"
                    fill="none"
                    aria-hidden="true"
                  >
                    <path d="M1.5 4h5" stroke="#995700" strokeWidth="1.25" strokeLinecap="round" />
                  </svg>
                </button>
              )}
              {canMaximize && !isMobileMode && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleMaximize();
                  }}
                  aria-label={
                    effectiveIsMaximized ? `Restore ${tab.title}` : `Maximize ${tab.title}`
                  }
                  title={effectiveIsMaximized ? "Restore" : "Maximize"}
                  className={`w-[12px] h-[12px] rounded-full flex items-center justify-center p-0 cursor-pointer transition-all duration-150 active:brightness-90 ${
                    isActive
                      ? "bg-[#28C840] border border-[#1AAB29]/80"
                      : "bg-black/15 dark:bg-white/20 border border-black/10 dark:border-white/15 group-hover/traffic:bg-[#28C840] group-hover/traffic:border-[#1AAB29]/80"
                  }`}
                >
                  {effectiveIsMaximized ? (
                    <svg
                      className="w-[8px] h-[8px] opacity-0 group-hover/traffic:opacity-100 transition-opacity duration-100 pointer-events-none"
                      viewBox="0 0 8 8"
                      fill="none"
                      aria-hidden="true"
                    >
                      <path d="M4.2 3.8H6.5V1.5L4.2 3.8ZM3.8 4.2H1.5V6.5L3.8 4.2Z" fill="#006500" />
                    </svg>
                  ) : (
                    <svg
                      className="w-[8px] h-[8px] opacity-0 group-hover/traffic:opacity-100 transition-opacity duration-100 pointer-events-none"
                      viewBox="0 0 8 8"
                      fill="none"
                      aria-hidden="true"
                    >
                      <path d="M1.8 1.8H4.6L1.8 4.6V1.8ZM6.2 6.2H3.4L6.2 3.4V6.2Z" fill="#006500" />
                    </svg>
                  )}
                </button>
              )}
            </div>
          </div>
        ) : (
          /* Windows 11 Title Bar (stays above launch splash so users can drag or close immediately) */
          <div
            ref={titleBarRef}
            style={{
              height: `${effectiveTitleBarHeight}px`,
              ...getWindowSidebarSurfaceStyle(settings.theme),
            }}
            className={`relative z-[110] shrink-0 flex items-center justify-between pl-2.5 pr-0 select-none touch-none cursor-default ${
              isActive ? "text-[#111827] dark:text-white" : "text-[#6b7280] dark:text-[#9ca3af]"
            }`}
          >
            {/* Left: Hamburger (left edge) + optional Back + Merged Tab Bar OR App Icon + Title */}
            <div className="flex items-center gap-1.5 min-w-0 flex-1 h-full pr-2">
              {showTitleBarHamburger && (
                <motion.button
                  type="button"
                  whileTap={animateControls ? { scale: 0.92 } : undefined}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (isCompactWindow) {
                      setIsWinSidebarDrawerOpen((prev) => !prev);
                    } else {
                      toggleWinSidebarCollapse();
                    }
                  }}
                  aria-label={
                    isCompactWindow
                      ? isWinSidebarDrawerOpen
                        ? "Close navigation"
                        : "Open navigation"
                      : isWinSidebarCollapsed
                        ? "Expand navigation"
                        : "Collapse navigation"
                  }
                  className="w-8 h-8 rounded-[5px] flex items-center justify-center hover:bg-black/[0.07] dark:hover:bg-white/[0.09] active:bg-black/10 dark:active:bg-white/15 text-current transition-colors cursor-pointer shrink-0 border-none"
                >
                  <Menu className="w-4 h-4 stroke-[1.75]" />
                </motion.button>
              )}
              {canGoBack && onGoBack && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onGoBack();
                  }}
                  aria-label="Back in window"
                  className="w-6 h-6 rounded-[5px] flex items-center justify-center hover:bg-black/[0.07] dark:hover:bg-white/[0.09] text-current transition-colors cursor-pointer shrink-0 border-none"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                </button>
              )}
              {hasMergedTabBar ? (
                <div
                  ref={setTitleBarSlotEl}
                  className="flex-1 min-w-0 h-full flex items-end pt-1"
                />
              ) : (
                <>
                  <div className="w-4 h-4 flex items-center justify-center shrink-0 ml-0.5">
                    <StartMenuRouteIcon route={tab.route} className="w-4 h-4 shrink-0" />
                  </div>
                  <span className="text-[12px] font-medium truncate leading-none">{tab.title}</span>
                </>
              )}
            </div>

            {/* Right: macOS-style Traffic Light Window Controls */}
            <div className="group/traffic flex items-center justify-end gap-2 px-3 h-full shrink-0">
              {!isMobileMode && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onMinimize();
                  }}
                  aria-label={`Minimize ${tab.title}`}
                  title="Minimize"
                  className={`w-[12px] h-[12px] rounded-full flex items-center justify-center p-0 cursor-pointer transition-all duration-150 active:brightness-90 ${
                    isActive
                      ? "bg-[#FEBC2E] border border-[#D89E24]/80"
                      : "bg-black/15 dark:bg-white/20 border border-black/10 dark:border-white/15 group-hover/traffic:bg-[#FEBC2E] group-hover/traffic:border-[#D89E24]/80"
                  }`}
                >
                  <svg
                    className="w-[8px] h-[8px] opacity-0 group-hover/traffic:opacity-100 transition-opacity duration-100 pointer-events-none"
                    viewBox="0 0 8 8"
                    fill="none"
                    aria-hidden="true"
                  >
                    <path d="M1.5 4h5" stroke="#995700" strokeWidth="1.25" strokeLinecap="round" />
                  </svg>
                </button>
              )}

              {canMaximize && !isMobileMode && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleMaximize();
                  }}
                  aria-label={
                    effectiveIsMaximized ? `Restore ${tab.title}` : `Maximize ${tab.title}`
                  }
                  title={effectiveIsMaximized ? "Restore" : "Maximize"}
                  className={`w-[12px] h-[12px] rounded-full flex items-center justify-center p-0 cursor-pointer transition-all duration-150 active:brightness-90 ${
                    isActive
                      ? "bg-[#28C840] border border-[#1AAB29]/80"
                      : "bg-black/15 dark:bg-white/20 border border-black/10 dark:border-white/15 group-hover/traffic:bg-[#28C840] group-hover/traffic:border-[#1AAB29]/80"
                  }`}
                >
                  {effectiveIsMaximized ? (
                    <svg
                      className="w-[8px] h-[8px] opacity-0 group-hover/traffic:opacity-100 transition-opacity duration-100 pointer-events-none"
                      viewBox="0 0 8 8"
                      fill="none"
                      aria-hidden="true"
                    >
                      <path d="M4.2 3.8H6.5V1.5L4.2 3.8ZM3.8 4.2H1.5V6.5L3.8 4.2Z" fill="#006500" />
                    </svg>
                  ) : (
                    <svg
                      className="w-[8px] h-[8px] opacity-0 group-hover/traffic:opacity-100 transition-opacity duration-100 pointer-events-none"
                      viewBox="0 0 8 8"
                      fill="none"
                      aria-hidden="true"
                    >
                      <path d="M1.8 1.8H4.6L1.8 4.6V1.8ZM6.2 6.2H3.4L6.2 3.4V6.2Z" fill="#006500" />
                    </svg>
                  )}
                </button>
              )}

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onClose();
                }}
                aria-label={`Close ${tab.title}`}
                title="Close"
                className={`${
                  isMobileMode ? "w-[14px] h-[14px]" : "w-[12px] h-[12px]"
                } rounded-full flex items-center justify-center p-0 cursor-pointer transition-all duration-150 active:brightness-90 ${
                  isActive
                    ? "bg-[#FF5F57] border border-[#E0443E]/80"
                    : "bg-black/15 dark:bg-white/20 border border-black/10 dark:border-white/15 group-hover/traffic:bg-[#FF5F57] group-hover/traffic:border-[#E0443E]/80"
                }`}
              >
                <svg
                  className="w-[8px] h-[8px] opacity-0 group-hover/traffic:opacity-100 transition-opacity duration-100 pointer-events-none"
                  viewBox="0 0 8 8"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M2 2l4 4M6 2L2 6"
                    stroke="#4D0000"
                    strokeWidth="1.25"
                    strokeLinecap="round"
                  />
                </svg>
              </button>
            </div>
          </div>
        )}

        {/* Window Workspace: Optional Embedded Sidebar + Scrollable Window Body */}
        <div
          style={{
            contentVisibility:
              (effectiveIsMinimized || isHiddenOnDesktop) && !isTaskViewOpen ? "hidden" : "visible",
          }}
          className={`relative flex-1 min-h-0 flex overflow-hidden bg-transparent ${
            isInteracting ? "pointer-events-none" : ""
          }`}
        >
          {showEmbeddedSidebar &&
            (isCompactWindow || settings.sidebarPosition !== "right") &&
            embeddedSidebarNode}

          <div className="relative flex-1 min-w-0 min-h-0 overflow-hidden">
            <div
              data-has-embedded-sidebar={showEmbeddedSidebar ? "true" : "false"}
              style={
                showEmbeddedSidebar ? getWindowMainContentSurfaceStyle(settings.theme) : undefined
              }
              className={`window-content-area w-full h-full ${
                hasMergedTabBar ||
                isPhotosRoute ||
                isFeedbackRoute ||
                tab.route === "/calculator" ||
                tab.route.startsWith("/calculator/") ||
                tab.route === "/sodver" ||
                tab.route.startsWith("/sodver/") ||
                isWeatherRoute ||
                isClockRoute ||
                isSoundMemosRoute ||
                tab.route === "/task-manager" ||
                tab.route.startsWith("/task-manager/") ||
                isAddWidgetsRoute ||
                isFlowerRoute ||
                isMacNotesRoute ||
                isMacWatchRoute ||
                isConsoleDirectRoute ||
                isVtvgoRoute ||
                isWikipediaRoute ||
                isPhotopeaRoute
                  ? "overflow-hidden flex flex-col"
                  : "overflow-y-auto overflow-x-hidden"
              } relative ${
                showEmbeddedSidebar ? "rounded-tl-[8px]" : "bg-transparent"
              } ${isCustomRouteFull ? "p-0" : ""}`}
            >
              <div
                style={{
                  ...(uiScaleMult !== 1 ? { zoom: uiScaleMult } : {}),
                }}
                className={`w-full ${showLaunchSplash ? "pointer-events-none" : ""} ${
                  hasMergedTabBar ||
                  isPhotosRoute ||
                  isFeedbackRoute ||
                  tab.route === "/calculator" ||
                  tab.route.startsWith("/calculator/") ||
                  tab.route === "/sodver" ||
                  tab.route.startsWith("/sodver/") ||
                  isWeatherRoute ||
                  isClockRoute ||
                  isSoundMemosRoute ||
                  isFlowerRoute ||
                  tab.route === "/task-manager" ||
                  tab.route.startsWith("/task-manager/") ||
                  isAddWidgetsRoute ||
                  isMacNotesRoute ||
                  isMacWatchRoute ||
                  isConsoleDirectRoute ||
                  isVtvgoRoute ||
                  isWikipediaRoute ||
                  isPhotopeaRoute
                    ? "h-full overflow-hidden"
                    : "min-h-full"
                } ${
                  tab.route === "/" ||
                  tab.route === "/home" ||
                  tab.route.startsWith("/notes") ||
                  tab.route === "/write" ||
                  tab.route === "/craftmine" ||
                  tab.route === "/photopea" ||
                  tab.route === "/vtvgo" ||
                  tab.route === "/wikipedia" ||
                  tab.route === "/vlc" ||
                  tab.route === "/screenbox" ||
                  tab.route === "/screenbug" ||
                  isPhotosRoute ||
                  tab.route === "/gallery" ||
                  tab.route === "/draws" ||
                  tab.route.startsWith("/draws/") ||
                  tab.route === "/camera" ||
                  tab.route === "/calculator" ||
                  tab.route.startsWith("/calculator/") ||
                  tab.route === "/sodver" ||
                  tab.route.startsWith("/sodver/") ||
                  tab.route === "/weather" ||
                  tab.route.startsWith("/weather/") ||
                  isClockRoute ||
                  isSoundMemosRoute ||
                  tab.route === "/html-writer" ||
                  tab.route.startsWith("/html-writer/") ||
                  isMacNotesRoute ||
                  isMacWatchRoute ||
                  tab.route === "/file-explorer" ||
                  tab.route.startsWith("/file-explorer/") ||
                  tab.route === "/flower" ||
                  tab.route.startsWith("/flower/") ||
                  isSystemSettingsRoute ||
                  isActivityMonitorRoute ||
                  isConsoleDirectRoute ||
                  tab.route === "/task-manager" ||
                  tab.route.startsWith("/task-manager/") ||
                  isFeedbackRoute ||
                  isProjectOdionRoute ||
                  isAddWidgetsRoute
                    ? "p-0 h-full"
                    : "px-4 sm:px-6 py-5 max-w-7xl mx-auto"
                }`}
              >
                <WindowTitleBarPortalContext.Provider
                  value={{
                    titleBarSlotEl,
                    isInsideWindowFrame: true,
                    isMaximized: effectiveIsMaximized,
                    isCompactWindow,
                    isWindowSidebarCollapsed: isWinSidebarCollapsed,
                    isWindowSidebarDrawerOpen: isWinSidebarDrawerOpen,
                    onToggleWindowSidebar: isCompactWindow
                      ? () => setIsWinSidebarDrawerOpen((prev) => !prev)
                      : toggleWinSidebarCollapse,
                    onCloseWindowSidebarDrawer: () => setIsWinSidebarDrawerOpen(false),
                  }}
                >
                  {showEmbeddedSidebar ? (
                    <AnimatePresence mode="wait" initial={false}>
                      <motion.div
                        key={tab.route}
                        initial={!animateControls ? false : { opacity: 0, x: 40 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={!animateControls ? undefined : { opacity: 0, x: -40 }}
                        transition={
                          !animateControls
                            ? { duration: 0 }
                            : { duration: 0.25, ease: [0.16, 1, 0.3, 1] }
                        }
                        className="w-full h-full"
                      >
                        {renderBody ? renderBody() : children}
                      </motion.div>
                    </AnimatePresence>
                  ) : renderBody ? (
                    renderBody()
                  ) : (
                    children
                  )}
                </WindowTitleBarPortalContext.Provider>
              </div>
            </div>
          </div>

          {showEmbeddedSidebar &&
            !isCompactWindow &&
            settings.sidebarPosition === "right" &&
            embeddedSidebarNode}
        </div>
        {isSplashMounted && (
          <div
            role="status"
            aria-label={`Loading ${tab.title}`}
            className={`absolute inset-0 z-[100] flex flex-col items-center justify-center ${
              showLaunchSplash ? "pointer-events-auto" : "pointer-events-none"
            }`}
            style={{
              backgroundColor: settings.theme === "light" ? "#ffffff" : "#202020",
              backgroundImage: "none",
              isolation: "isolate",
              opacity: showLaunchSplash ? 1 : 0,
              transition: reduceMotion ? "none" : "opacity 200ms cubic-bezier(0.16, 1, 0.3, 1)",
            }}
          >
            <StartMenuRouteIcon route={tab.route} className="w-16 h-16 shrink-0 drop-shadow-sm" />
          </div>
        )}
      </div>
      <AeroSnapPreviewOverlay
        animateWindows={animateWindows}
        isMobileMode={isMobileMode}
        desktopMinX={desktopMinX}
        desktopMaxX={desktopMaxX}
        desktopMinY={desktopMinY}
        desktopMaxY={desktopMaxY}
        zIndex={windowState.zIndex}
        listenerRef={snapPreviewListenerRef}
      />
    </motion.section>
  );
};

export const WindowFrame = React.memo(WindowFrameInner);
