// @ts-nocheck -- ported as-is from the original Sparkle project, which was not written for this strict TypeScript setup.
import React, { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence } from "motion/react";
import { cascadeFrom, getAppGroup, isSingleInstanceApp } from "./utils/windowInstances";
import { getFreshLaunchOrigin, installLaunchOriginTracker } from "./utils/launchOrigin";
import { Sidebar } from "./components/Sidebar";
import { WindowAppSidebar } from "./components/WindowAppSidebar";
import { TopBar } from "./components/TopBar";
import { BottomDock } from "./components/BottomDock";
import { SpotlightModal } from "./components/SpotlightModal";
import { CustomStreamModal } from "./components/CustomStreamModal";
import { WelcomeModal } from "./components/WelcomeModal";
import { UnderConstructionModal } from "./components/UnderConstructionModal";
import { UnsavedSettingsModal } from "./components/UnsavedSettingsModal";
import { UnsavedNoteModal } from "./components/UnsavedNoteModal";
import { HelpModal } from "./components/HelpModal";
import { FindWordsBar } from "./components/FindWordsBar";
import { AddStreamModal } from "./components/AddStreamModal";
import { SplashScreen } from "./components/SplashScreen";
import { SparkleOOBE } from "./components/SparkleOOBE";
import { WindowsBootScreen } from "./components/WindowsBootScreen";
import { WindowsPowerTransitionScreen } from "./components/WindowsPowerTransitionScreen";
import { AnimatedBootScreen } from "./components/AnimatedBootScreen";
import { NativeKeyboard } from "./components/NativeKeyboard";
import { NativeKeyboardProvider } from "./context/NativeKeyboardContext";
import { NotesProvider } from "./context/NotesContext";
import { StickyNoteWidget } from "./components/StickyNoteWidget";
import { AppScrollbar } from "./components/AppScrollbar";
import { GlobalToast } from "./components/GlobalToast";
import { EvaluationWatermark } from "./components/EvaluationWatermark";
import { showAppToast } from "./utils/toast";

interface UnsavedNoteHandler {
  isDirty: boolean;
  noteTitle: string;
  save: () => void;
  discard: () => void;
}

import { ScreenErrorBoundary, lazyWithRetry } from "./utils/lazyWithRetry";

const About = lazyWithRetry(() => import("./screens/About").then((m) => ({ default: m.About })));
const LiveTV = lazyWithRetry(() => import("./screens/LiveTV").then((m) => ({ default: m.LiveTV })));
const TestChannels = lazyWithRetry(() =>
  import("./screens/TestChannels").then((m) => ({ default: m.TestChannels })),
);
const Channels = lazyWithRetry(() =>
  import("./screens/Channels").then((m) => ({ default: m.Channels })),
);
const Favorites = lazyWithRetry(() =>
  import("./screens/Favorites").then((m) => ({ default: m.Favorites })),
);
const ImmersiveSearch = lazyWithRetry(() =>
  import("./screens/ImmersiveSearch").then((m) => ({ default: m.ImmersiveSearch })),
);
const Craftmine = lazyWithRetry(() =>
  import("./screens/Craftmine").then((m) => ({ default: m.Craftmine })),
);
const Photopea = lazyWithRetry(() =>
  import("./screens/Photopea").then((m) => ({ default: m.Photopea })),
);
const VTVgo = lazyWithRetry(() => import("./screens/VTVgo").then((m) => ({ default: m.VTVgo })));
const Wikipedia = lazyWithRetry(() =>
  import("./screens/Wikipedia").then((m) => ({ default: m.Wikipedia })),
);
const Photos = lazyWithRetry(() => import("./screens/Photos").then((m) => ({ default: m.Photos })));
const Gallery = lazyWithRetry(() =>
  import("./screens/Gallery").then((m) => ({ default: m.Gallery })),
);
const Draws = lazyWithRetry(() => import("./screens/Draws").then((m) => ({ default: m.Draws })));
const VLC = lazyWithRetry(() => import("./screens/VLC").then((m) => ({ default: m.VLC })));
const Camera = lazyWithRetry(() => import("./screens/Camera").then((m) => ({ default: m.Camera })));
const Auth = lazyWithRetry(() => import("./screens/Auth").then((m) => ({ default: m.Auth })));
const ResetPassword = lazyWithRetry(() =>
  import("./screens/ResetPassword").then((m) => ({ default: m.ResetPassword })),
);
const Feedback = lazyWithRetry(() =>
  import("./screens/Feedback").then((m) => ({ default: m.Feedback })),
);
const WinUI3 = lazyWithRetry(() => import("./screens/WinUI3").then((m) => ({ default: m.WinUI3 })));
const MacNotes = lazyWithRetry(() =>
  import("./screens/MacNotes").then((m) => ({ default: m.MacNotes })),
);
const HtmlWriter = lazyWithRetry(() =>
  import("./screens/HtmlWriter").then((m) => ({ default: m.HtmlWriter })),
);
const FlowerExplorer = lazyWithRetry(() =>
  import("./screens/FlowerExplorer").then((m) => ({ default: m.FlowerExplorer })),
);
const SystemSettings = lazyWithRetry(() =>
  import("./screens/SystemSettings").then((m) => ({ default: m.SystemSettings })),
);
const Calculator = lazyWithRetry(() =>
  import("./screens/Calculator").then((m) => ({ default: m.Calculator })),
);
const Weather = lazyWithRetry(() =>
  import("./screens/Weather").then((m) => ({ default: m.Weather })),
);
const Clock = lazyWithRetry(() => import("./screens/Clock").then((m) => ({ default: m.Clock })));
const SoundMemos = lazyWithRetry(() =>
  import("./screens/SoundMemos").then((m) => ({ default: m.SoundMemos })),
);
const ActivityMonitor = lazyWithRetry(() =>
  import("./screens/ActivityMonitor").then((m) => ({ default: m.ActivityMonitor })),
);
const ConsoleDirect = lazyWithRetry(() =>
  import("./screens/ConsoleDirect").then((m) => ({ default: m.ConsoleDirect })),
);
const Sodver = lazyWithRetry(() => import("./screens/Sodver").then((m) => ({ default: m.Sodver })));
const AddWidgets = lazyWithRetry(() =>
  import("./screens/AddWidgets").then((m) => ({ default: m.AddWidgets })),
);
import { taskManagerStore } from "./services/taskManagerStore";
import { CHANNELS_DATA } from "./data/channels";
import { Channel } from "./types";
import {
  useSettings,
  getTaskbarThicknessPx,
  resolveDesktopWallpaper,
  FLOAT_BAR_BOTTOM_GAP_PX,
  MOBILE_TOP_BAR_HEIGHT_PX,
  MOBILE_TASKBAR_HEIGHT_PX,
  REIMAGINED_TOP_BAR_HEIGHT_PX,
} from "./hooks/useSettings";
import { DREAMSCENE_WALLPAPER_ID, SPOTLIGHT_COLLECTION_THEME_ID } from "./constants/wallpapers";
import { useDreamSceneVideo } from "./services/dreamSceneStorage";
import { useSpotlightCollection, useSpotlightScheduler } from "./services/spotlightService";
import { useKeyboardShortcuts } from "./hooks/useKeyboardShortcuts";
import { type AppTab } from "./components/SparkleTabBar";
import { WindowFrame, type AppWindowState } from "./components/WindowFrame";
import { WindowsStartMenu } from "./components/WindowsStartMenu";
import { WindowsTaskbar } from "./components/WindowsTaskbar";
import { type VirtualDesktop } from "./components/TaskViewSwitcher";
import { WindowsContextMenu } from "./components/WindowsContextMenu";
import { WindowsLockScreen } from "./components/WindowsLockScreen";
import { ScreensightOverlay } from "./components/ScreensightOverlay";
import { DesktopIconsLayer } from "./components/DesktopIconsLayer";
import { DesktopWidgetsLayer } from "./components/DesktopWidgetsLayer";
import {
  createDesktopFolder,
  loadAutoArrange,
  saveAutoArrange,
  loadSnapToGrid,
  saveSnapToGrid,
} from "./services/desktopStore";
import {
  Plus,
  RefreshCw,
  Paintbrush,
  LayoutGrid,
  ArrowUpDown,
  Terminal,
  Image,
  FileText,
  FolderPlus,
  Brush,
  Code2,
  AppWindow,
  Play,
  Pause,
} from "@/sparkle/components/FluentRegularIcons";

export function getRouteTitle(route: string, channel?: Channel): string {
  if (route === "/" || route === "/home" || route === "/home-preview") return "Home";
  if (route.startsWith("/live-tv") || route.startsWith("/watch")) {
    return channel?.name ? channel.name : "TV";
  }
  if (route.startsWith("/photos")) return "Photos";
  if (route.startsWith("/gallery")) return "Photos (Legacy)";
  if (route.startsWith("/notes") || route.startsWith("/write")) return "Notes";
  if (route.startsWith("/craftmine")) return "Craftmine";
  if (route.startsWith("/photopea")) return "Photopea";
  if (route.startsWith("/vtvgo")) return "VTVgo";
  if (route.startsWith("/wikipedia")) return "Wikipedia";
  if (route.startsWith("/draws")) return "Ink Canvas";
  if (route.startsWith("/vlc")) return "Screenbox";
  if (route.startsWith("/camera")) return "Camera";
  if (route.startsWith("/settings")) return "System Preferences";
  if (route.startsWith("/winui-3") || route.startsWith("/winui")) return "WinUI 3";
  if (route.startsWith("/notepad") || route.startsWith("/slateboard")) return "Notes";
  if (route.startsWith("/html-writer")) return "HTML Playground";
  if (route.startsWith("/pc-settings")) return "System Preferences";
  if (
    route.startsWith("/file-explorer") ||
    route.startsWith("/flower") ||
    route.startsWith("/searcher")
  )
    return "Searcher";
  if (route.startsWith("/calculator")) return "Calculator";
  if (route.startsWith("/weather")) return "Weather";
  if (route.startsWith("/clock")) return "Calendar and Clock";
  if (route.startsWith("/sound-memos")) return "Sound Memos";
  if (route.startsWith("/screensight")) return "Screensight";
  if (route.startsWith("/task-manager") || route.startsWith("/activity-monitor"))
    return "Activity Monitor";
  if (
    route.startsWith("/console-direct") ||
    route.startsWith("/direct-command") ||
    route.startsWith("/terminal") ||
    route.startsWith("/cmd")
  )
    return "Console Direct";
  if (route.startsWith("/system-settings")) return "System Preferences";
  if (route.startsWith("/system-preferences")) return "System Preferences";
  if (route.startsWith("/project-odion")) return "System Preferences";
  if (route.startsWith("/feedback")) return "Feedback";
  if (route.startsWith("/channels")) return "Channels";
  if (route.startsWith("/favorites")) return "Favorites";
  if (route.startsWith("/test")) return "Test Channels";
  if (route.startsWith("/search")) return "Search";
  if (route.startsWith("/about")) return "About";
  if (route.startsWith("/sodver")) return "About Sodium";
  if (route.startsWith("/add-widgets")) return "Widgets picker";
  if (route.startsWith("/auth") || route.startsWith("/reset-password")) return "Account";
  const clean = route.replace(/^\//, "").split(/[/?#]/)[0];
  return clean ? clean.charAt(0).toUpperCase() + clean.slice(1) : "Home";
}

export default function App() {
  const {
    settings,
    draftSettings,
    hasChanges,
    applyDraftSettings,
    discardDraftSettings,
    updateSetting,
  } = useSettings();

  useSpotlightCollection();
  useSpotlightScheduler(
    settings.windowsWallpaper === SPOTLIGHT_COLLECTION_THEME_ID,
    settings.spotlightInterval,
  );
  const dreamScene = useDreamSceneVideo();
  const dreamSceneVideoRef = useRef<HTMLVideoElement | null>(null);
  const isDreamSceneActive = Boolean(
    settings.dreamScene &&
    settings.windowsWallpaper === DREAMSCENE_WALLPAPER_ID &&
    dreamScene.record?.objectUrl,
  );

  useEffect(() => {
    const videoEl = dreamSceneVideoRef.current;
    if (!videoEl || !isDreamSceneActive) return;
    if (settings.dreamScenePaused) {
      videoEl.pause();
    } else {
      const playPromise = videoEl.play();
      if (playPromise && typeof playPromise.catch === "function") {
        playPromise.catch(() => {
          // ignore autoplay rejections in headless browsers
        });
      }
    }
  }, [isDreamSceneActive, settings.dreamScenePaused, dreamScene.record?.objectUrl]);

  // Tooltip & navigation block for unsaved settings
  const [showUnsavedTooltip, setShowUnsavedTooltip] = useState(false);
  const unsavedTooltipTimerRef = useRef<NodeJS.Timeout | null>(null);

  const triggerUnsavedTooltip = useCallback(() => {
    setShowUnsavedTooltip(true);
    if (unsavedTooltipTimerRef.current) clearTimeout(unsavedTooltipTimerRef.current);
    unsavedTooltipTimerRef.current = setTimeout(() => {
      setShowUnsavedTooltip(false);
    }, 4500);
  }, []);

  // When changes are saved or cleared, hide tooltip
  useEffect(() => {
    if (!hasChanges) {
      setShowUnsavedTooltip(false);
    }
  }, [hasChanges]);

  useEffect(() => {
    return () => {
      if (unsavedTooltipTimerRef.current) clearTimeout(unsavedTooltipTimerRef.current);
    };
  }, []);

  // Navigation Route State (supports browser pathname or internal state)
  const [currentRoute, setCurrentRoute] = useState<string>(() => {
    return window.location.pathname === "/" ? "/" : window.location.pathname;
  });
  const [routeState, setRouteState] = useState<any>(null);
  const previousRouteRef = useRef<string>("/");

  // Tab-specific search state for Floating Search Bar
  const [tabSearchQueries, setTabSearchQueries] = useState<Record<string, string>>({});
  const currentTabSearchQuery = tabSearchQueries[currentRoute] || "";
  const handleTabSearchChange = (query: string) => {
    setTabSearchQueries((prev) => ({
      ...prev,
      [currentRoute]: query,
    }));
  };

  // Tabbed Sparkle multi-tasking tabs state
  const [tabs, setTabs] = useState<AppTab[]>(() => {
    const rawInit = window.location.pathname === "/" ? "/" : window.location.pathname;
    const normalizedInit = rawInit.toLowerCase();
    const isDesktopBootRoute =
      normalizedInit === "/" ||
      normalizedInit === "/home" ||
      normalizedInit === "/home-preview" ||
      normalizedInit === "/screensight" ||
      normalizedInit.startsWith("/screensight/");
    if (settings.windowsMode && isDesktopBootRoute) {
      return [];
    }
    const initRoute = isDesktopBootRoute ? "/live-tv" : rawInit;
    return [
      {
        id: "tab-1",
        title: getRouteTitle(initRoute),
        route: initRoute,
        history: [initRoute],
        desktopId: "desktop-1",
      },
    ];
  });
  const [activeTabId, setActiveTabId] = useState<string>(() => {
    const rawInit = window.location.pathname === "/" ? "/" : window.location.pathname;
    const normalizedInit = rawInit.toLowerCase();
    const isDesktopBootRoute =
      normalizedInit === "/" ||
      normalizedInit === "/home" ||
      normalizedInit === "/home-preview" ||
      normalizedInit === "/screensight" ||
      normalizedInit.startsWith("/screensight/");
    return settings.windowsMode && isDesktopBootRoute ? "" : "tab-1";
  });
  const tabsRef = useRef<AppTab[]>(tabs);
  tabsRef.current = tabs;
  const activeTabIdRef = useRef<string>(activeTabId);
  activeTabIdRef.current = activeTabId;

  // Virtual Desktops (Windows 11 style)
  const [virtualDesktops, setVirtualDesktops] = useState<VirtualDesktop[]>([
    { id: "desktop-1", name: "Desktop 1" },
  ]);
  const [activeDesktopId, setActiveDesktopId] = useState<string>("desktop-1");
  const virtualDesktopsRef = useRef<VirtualDesktop[]>(virtualDesktops);
  virtualDesktopsRef.current = virtualDesktops;
  const activeDesktopIdRef = useRef<string>(activeDesktopId);
  activeDesktopIdRef.current = activeDesktopId;
  const [isTaskViewOpen, setIsTaskViewOpen] = useState(false);

  // Windows Mode state & floating window geometry
  const isWindowsMode = Boolean(settings.windowsMode);
  const isMobileMode = Boolean(settings.mobileMode);
  const isReimaginedDockbar = isWindowsMode && !isMobileMode && Boolean(settings.reimaginedDockbar);
  const rawTaskbarLocation = settings.taskbarLocation || "bottom";
  const taskbarLocation = isMobileMode ? "bottom" : rawTaskbarLocation;
  const isVerticalTaskbar =
    !isMobileMode && (taskbarLocation === "left" || taskbarLocation === "right");
  const effectiveMenuBarHeight =
    isReimaginedDockbar && !settings.autoHideMenuBar ? REIMAGINED_TOP_BAR_HEIGHT_PX : 0;
  const [isStartMenuOpen, setIsStartMenuOpen] = useState(false);
  const [isLockScreenOpen, setIsLockScreenOpen] = useState(false);
  const [isSleepMode, setIsSleepMode] = useState(false);
  const openConsoleDirectRef = useRef<(() => void) | null>(null);
  const toggleConsoleDirectRef = useRef<(() => void) | null>(null);
  const [isScreensightOpen, setIsScreensightOpen] = useState<boolean>(() => {
    const p = window.location.pathname;
    return p === "/screensight" || p.startsWith("/screensight/");
  });
  const [desktopContextMenu, setDesktopContextMenu] = useState<{ x: number; y: number } | null>(
    null,
  );
  const [desktopViewSize, setDesktopViewSize] = useState<"large" | "medium" | "small">(() => {
    try {
      const saved = localStorage.getItem("sparkle_desktop_view_size");
      if (saved === "large" || saved === "small" || saved === "medium") return saved;
    } catch {}
    return "medium";
  });
  const [desktopSortBy, setDesktopSortBy] = useState<"name" | "size" | "type" | "modified">(() => {
    try {
      const saved = localStorage.getItem("sparkle_desktop_sort_by");
      if (saved === "name" || saved === "size" || saved === "type" || saved === "modified")
        return saved;
    } catch {}
    return "name";
  });
  const [desktopAutoArrange, setDesktopAutoArrange] = useState<boolean>(() => loadAutoArrange());
  const [desktopSnapToGrid, setDesktopSnapToGrid] = useState<boolean>(() => loadSnapToGrid());
  const [isDesktopRefreshing, setIsDesktopRefreshing] = useState(false);
  const [windowStates, setWindowStates] = useState<Record<string, AppWindowState>>({});
  const windowStatesRef = useRef<Record<string, AppWindowState>>(windowStates);
  windowStatesRef.current = windowStates;
  const fallbackDesktopId = virtualDesktops[0]?.id || "desktop-1";
  const hasMaximizedWindow =
    isWindowsMode &&
    tabs.some((t) => {
      if ((t.desktopId || fallbackDesktopId) !== activeDesktopId) return false;
      const ws = windowStates[t.id];
      return Boolean(ws && ws.isMaximized && !ws.isMinimized);
    });
  const isTaskbarFloating =
    isWindowsMode &&
    !isMobileMode &&
    (isReimaginedDockbar || (Boolean(settings.floatBar) && !hasMaximizedWindow));
  const isTaskDockAutoHidden = isWindowsMode && !isMobileMode && Boolean(settings.autoHideTaskDock);
  const taskbarThickness = isMobileMode
    ? MOBILE_TASKBAR_HEIGHT_PX
    : getTaskbarThicknessPx(settings.taskbarScale, isTaskbarFloating, taskbarLocation);
  const hasWindowOverDockbar =
    hasMaximizedWindow ||
    tabs.some((tab) => {
      if ((tab.desktopId || fallbackDesktopId) !== activeDesktopId) return false;
      const state = windowStates[tab.id];
      if (!state || state.isMinimized) return false;
      if (taskbarLocation === "bottom") {
        return (
          state.x < window.innerWidth &&
          state.x + state.width > 0 &&
          state.y + state.height > window.innerHeight - taskbarThickness
        );
      }
      if (taskbarLocation === "top") {
        return (
          state.x < window.innerWidth && state.x + state.width > 0 && state.y < taskbarThickness
        );
      }
      if (taskbarLocation === "left") {
        return (
          state.y < window.innerHeight && state.y + state.height > 0 && state.x < taskbarThickness
        );
      }
      return (
        state.y < window.innerHeight &&
        state.y + state.height > 0 &&
        state.x + state.width > window.innerWidth - taskbarThickness
      );
    });
  const isSmartAutoHideActive =
    Boolean(settings.autoHideTaskDock) && (!settings.smartAutoHideTaskDock || hasWindowOverDockbar);
  const shouldOverlayDockbar = !isMobileMode && settings.dockbarOverlayWindow && hasMaximizedWindow;
  const effectiveTaskbarThickness =
    (isTaskDockAutoHidden && isSmartAutoHideActive) || shouldOverlayDockbar
      ? 0
      : taskbarThickness + (isTaskbarFloating && isReimaginedDockbar ? FLOAT_BAR_BOTTOM_GAP_PX : 0);
  const [displayOverlayState, setDisplayOverlayState] = useState<{
    brightness: number;
    nightLight: boolean;
  }>(() => {
    try {
      const raw = localStorage.getItem("sparkle_pc_settings_v1");
      if (raw) {
        const parsed = JSON.parse(raw) as { brightness?: number; nightLight?: boolean };
        return {
          brightness: typeof parsed.brightness === "number" ? parsed.brightness : 82,
          nightLight: Boolean(parsed.nightLight),
        };
      }
    } catch {}
    return { brightness: 82, nightLight: false };
  });

  useEffect(() => {
    const syncOverlay = () => {
      try {
        const raw = localStorage.getItem("sparkle_pc_settings_v1");
        if (raw) {
          const parsed = JSON.parse(raw) as { brightness?: number; nightLight?: boolean };
          setDisplayOverlayState({
            brightness: typeof parsed.brightness === "number" ? parsed.brightness : 82,
            nightLight: Boolean(parsed.nightLight),
          });
        }
      } catch {}
    };
    window.addEventListener("sparkle:pc-settings-updated", syncOverlay);
    window.addEventListener("storage", syncOverlay);
    return () => {
      window.removeEventListener("sparkle:pc-settings-updated", syncOverlay);
      window.removeEventListener("storage", syncOverlay);
    };
  }, []);

  useEffect(() => {
    const handleOpenDirectCommand = () => {
      setIsStartMenuOpen(false);
      openConsoleDirectRef.current?.();
    };
    const handleToggleDirectCommand = () => {
      setIsStartMenuOpen(false);
      toggleConsoleDirectRef.current?.();
    };
    window.addEventListener("vplay:open-direct-command", handleOpenDirectCommand);
    window.addEventListener("vplay:toggle-direct-command", handleToggleDirectCommand);
    return () => {
      window.removeEventListener("vplay:open-direct-command", handleOpenDirectCommand);
      window.removeEventListener("vplay:toggle-direct-command", handleToggleDirectCommand);
    };
  }, []);

  useEffect(() => {
    return installLaunchOriginTracker();
  }, []);

  const createDefaultWindowState = useCallback(
    (index: number, zIndex: number, routePath?: string): AppWindowState => {
      const vw = typeof window !== "undefined" ? window.innerWidth : 1280;
      const vh = typeof window !== "undefined" ? window.innerHeight : 800;
      if (isMobileMode) {
        return {
          x: 0,
          y: MOBILE_TOP_BAR_HEIGHT_PX,
          width: Math.max(320, vw),
          height: Math.max(240, vh - MOBILE_TOP_BAR_HEIGHT_PX - MOBILE_TASKBAR_HEIGHT_PX),
          isMinimized: false,
          isMaximized: true,
          snappedSide: null,
          zIndex,
        };
      }
      const isMobileVw = vw < 768;
      const minX = taskbarLocation === "left" ? effectiveTaskbarThickness : 0;
      const minY =
        effectiveMenuBarHeight + (taskbarLocation === "top" ? effectiveTaskbarThickness : 0);
      const availW = Math.max(320, vw - (isVerticalTaskbar ? effectiveTaskbarThickness : 0));
      const availH = Math.max(
        240,
        vh - effectiveMenuBarHeight - (!isVerticalTaskbar ? effectiveTaskbarThickness : 0),
      );
      const isSodverRoute = Boolean(
        routePath && (routePath === "/sodver" || routePath.startsWith("/sodver/")),
      );
      if (isSodverRoute) {
        const sodW = Math.min(480, availW);
        const sodH = Math.min(510, availH);
        const sodX = Math.max(minX, Math.round(minX + (availW - sodW) / 2));
        const sodY = Math.max(minY, Math.round(minY + (availH - sodH) / 2));
        return {
          x: sodX,
          y: sodY,
          width: sodW,
          height: sodH,
          isMinimized: false,
          isMaximized: false,
          zIndex,
        };
      }
      if (isMobileVw) {
        return {
          x: minX,
          y: minY,
          width: availW,
          height: availH,
          isMinimized: false,
          isMaximized: true,
          zIndex,
        };
      }
      const isCalculatorRoute = Boolean(
        routePath && (routePath === "/calculator" || routePath.startsWith("/calculator/")),
      );
      if (isCalculatorRoute) {
        const calcW = Math.min(360, availW);
        const calcH = Math.min(540, availH);
        const calcX = Math.max(minX, Math.round(minX + (availW - calcW) / 2));
        const calcY = Math.max(minY, Math.round(minY + (availH - calcH) / 2));
        return {
          x: calcX,
          y: calcY,
          width: calcW,
          height: calcH,
          isMinimized: false,
          isMaximized: false,
          zIndex,
        };
      }
      const isConsoleDirectRoute = Boolean(
        routePath &&
        (routePath === "/console-direct" ||
          routePath.startsWith("/console-direct/") ||
          routePath === "/direct-command" ||
          routePath.startsWith("/direct-command/") ||
          routePath === "/terminal" ||
          routePath.startsWith("/terminal/") ||
          routePath === "/cmd" ||
          routePath.startsWith("/cmd/")),
      );
      if (isConsoleDirectRoute) {
        const termW = Math.min(780, availW);
        const termH = Math.min(500, availH);
        const termX = Math.max(minX, Math.round(minX + (availW - termW) / 2));
        const termY = Math.max(minY, Math.round(minY + (availH - termH) / 2));
        return {
          x: termX,
          y: termY,
          width: termW,
          height: termH,
          isMinimized: false,
          isMaximized: false,
          zIndex,
        };
      }
      const isSoundMemosRoute = Boolean(
        routePath && (routePath === "/sound-memos" || routePath.startsWith("/sound-memos/")),
      );
      if (isSoundMemosRoute) {
        const smW = Math.min(860, Math.max(540, availW - 64));
        const smH = Math.min(540, Math.max(380, availH - 64));
        const smX = Math.max(minX, Math.round(minX + (availW - smW) / 2));
        const smY = Math.max(minY, Math.round(minY + (availH - smH) / 2));
        return {
          x: smX,
          y: smY,
          width: smW,
          height: smH,
          isMinimized: false,
          isMaximized: false,
          zIndex,
        };
      }
      const isAddWidgetsRoute = Boolean(
        routePath && (routePath === "/add-widgets" || routePath.startsWith("/add-widgets/")),
      );
      if (isAddWidgetsRoute) {
        const awW = Math.min(980, Math.max(580, availW - 48));
        const awH = Math.min(640, Math.max(440, availH - 48));
        const awX = Math.max(minX, Math.round(minX + (availW - awW) / 2));
        const awY = Math.max(minY, Math.round(minY + (availH - awH) / 2));
        return {
          x: awX,
          y: awY,
          width: awW,
          height: awH,
          isMinimized: false,
          isMaximized: false,
          zIndex,
        };
      }
      const width = Math.min(1040, Math.max(460, availW - 96));
      const height = Math.min(660, Math.max(340, availH - 72));
      const offsetIdx = index % 6;
      const baseLeft = minX + 36;
      const baseTop = minY + 20;
      const x = Math.min(baseLeft + offsetIdx * 28, Math.max(baseLeft, minX + availW - width - 16));
      const y = Math.min(
        baseTop + offsetIdx * 24,
        Math.max(minY + 12, minY + availH - height - 16),
      );
      return {
        x,
        y,
        width,
        height,
        isMinimized: false,
        isMaximized: false,
        zIndex,
      };
    },
    [
      isMobileMode,
      effectiveMenuBarHeight,
      effectiveTaskbarThickness,
      taskbarLocation,
      isVerticalTaskbar,
    ],
  );

  // Helper to load channels with custom channels, overrides and exclusions
  const loadInitialChannels = (): Channel[] => {
    let list = CHANNELS_DATA;
    try {
      const saved = localStorage.getItem("waves_custom_channels");
      if (saved) {
        const parsed = JSON.parse(saved);
        list = [...list, ...parsed];
      }
    } catch {}

    try {
      const deletedSaved = localStorage.getItem("waves_deleted_channels");
      if (deletedSaved) {
        const deletedIds = new Set<string>(JSON.parse(deletedSaved));
        list = list.filter((c) => !deletedIds.has(c.id));
      }
    } catch {}

    try {
      const overridesSaved = localStorage.getItem("waves_channel_overrides");
      if (overridesSaved) {
        const overrides: Record<string, Partial<Channel>> = JSON.parse(overridesSaved);
        list = list.map((c) => {
          if (overrides[c.id]) {
            return {
              ...c,
              ...(overrides[c.id].name ? { name: overrides[c.id].name } : {}),
              ...(overrides[c.id].streamUrl ? { streamUrl: overrides[c.id].streamUrl } : {}),
              ...(overrides[c.id].logo ? { logo: overrides[c.id].logo } : {}),
            };
          }
          return c;
        });
      }
    } catch {}

    return list;
  };

  // Channels State (base channels + imported channels from localStorage)
  const [channels, setChannels] = useState<Channel[]>(loadInitialChannels);

  // Channel update & deletion handlers
  const handleUpdateChannel = useCallback(
    (channelId: string, updates: { name: string; streamUrl: string; logo?: string }) => {
      setChannels((prev) => {
        const updated = prev.map((ch) => (ch.id === channelId ? { ...ch, ...updates } : ch));
        try {
          const existing = JSON.parse(localStorage.getItem("waves_channel_overrides") || "{}");
          existing[channelId] = { ...(existing[channelId] || {}), ...updates };
          localStorage.setItem("waves_channel_overrides", JSON.stringify(existing));
        } catch {}
        return updated;
      });
      setCurrentChannel((prev) => (prev?.id === channelId ? { ...prev, ...updates } : prev));
    },
    [],
  );

  const handleRemoveChannel = useCallback(
    (channelId: string) => {
      setChannels((prev) => {
        const updated = prev.filter((ch) => ch.id !== channelId);
        try {
          const existing: string[] = JSON.parse(
            localStorage.getItem("waves_deleted_channels") || "[]",
          );
          if (!existing.includes(channelId)) {
            existing.push(channelId);
            localStorage.setItem("waves_deleted_channels", JSON.stringify(existing));
          }
        } catch {}
        return updated;
      });
      setCurrentChannel((prev) => {
        if (prev?.id === channelId) {
          const remaining = channels.filter((ch) => ch.id !== channelId);
          return remaining.length > 0 ? remaining[0] : prev;
        }
        return prev;
      });
    },
    [channels],
  );

  // Current Active Channel for Live TV Player
  const [currentChannel, setCurrentChannel] = useState<Channel>(() => {
    const list = loadInitialChannels();
    // Check if URL has ?channel=slug
    const urlParams = new URLSearchParams(window.location.search);
    const channelSlug = urlParams.get("channel");
    if (channelSlug) {
      const matched = list.find((c) => c.slug === channelSlug);
      if (matched) return matched;
    }
    try {
      const savedRecentId = localStorage.getItem("vplay_recent_channel_id");
      if (savedRecentId) {
        const found = list.find((c) => c.id === savedRecentId);
        if (found) return found;
      }
    } catch {}
    return list[0] || CHANNELS_DATA[0];
  });

  // Track recent channel in localStorage
  useEffect(() => {
    if (currentChannel?.id) {
      try {
        localStorage.setItem("vplay_recent_channel_id", currentChannel.id);
      } catch {}
    }
  }, [currentChannel]);

  // Modals state
  const [oobeKey, setOobeKey] = useState(0);
  const [isOobeOpen, setIsOobeOpen] = useState<boolean>(() => {
    try {
      return !localStorage.getItem("sparkle_oobe_completed");
    } catch {
      return false;
    }
  });

  // Ensure every tab has a windowState when Windows Mode is active and OOBE has finished, and close Start Menu on exit
  useEffect(() => {
    if (!isWindowsMode || isOobeOpen) {
      setIsStartMenuOpen(false);
      return;
    }
    setWindowStates((prev) => {
      let changed = false;
      const next: Record<string, AppWindowState> = { ...prev };
      const existingValues = Object.values(prev) as AppWindowState[];
      let maxZ: number = existingValues.reduce(
        (m: number, s: AppWindowState) => Math.max(m, s.zIndex),
        20,
      );
      tabs.forEach((tab, idx) => {
        if (!next[tab.id]) {
          maxZ += 1;
          next[tab.id] = createDefaultWindowState(idx, Math.min(180, maxZ), tab.route);
          changed = true;
        }
      });
      return changed ? next : prev;
    });
  }, [isWindowsMode, isOobeOpen, tabs, createDefaultWindowState]);

  useEffect(() => {
    if (!isWindowsMode || !isMobileMode) return;
    setDesktopContextMenu(null);
    const currentTabs = tabsRef.current;
    if (currentTabs.length === 0) return;
    const deskId = activeDesktopIdRef.current;
    const defaultDeskId = virtualDesktopsRef.current[0]?.id || "desktop-1";
    const deskTabs = currentTabs.filter((t) => (t.desktopId || defaultDeskId) === deskId);
    const validActive = deskTabs.some((t) => t.id === activeTabId)
      ? activeTabId
      : deskTabs[0]?.id || "";
    if (validActive !== activeTabId) {
      setActiveTabId(validActive);
    }
    setWindowStates((prev) => {
      let changed = false;
      const next: Record<string, AppWindowState> = { ...prev };
      currentTabs.forEach((tab, idx) => {
        const ws = next[tab.id];
        if (!ws) {
          next[tab.id] = createDefaultWindowState(idx, 20 + idx, tab.route);
          changed = true;
        } else if (ws.isMinimized || !ws.isMaximized || ws.snappedSide) {
          next[tab.id] = {
            ...ws,
            isMinimized: false,
            isMaximized: true,
            snappedSide: null,
          };
          changed = true;
        }
      });
      return changed ? next : prev;
    });
  }, [isWindowsMode, isMobileMode, activeTabId, activeDesktopId, createDefaultWindowState]);

  useEffect(() => {
    if (!isWindowsMode) return;

    const LONG_HOLD_MS = 480;
    const MOVE_THRESHOLD_PX = 8;
    const EXCLUDED_SELECTOR =
      "[data-windows-context-menu], input, textarea, select, [contenteditable='true'], [role='slider'], [data-resize-dir], [data-no-longpress='true']";

    const syntheticEvents = new WeakSet<Event>();
    let timerId: number | null = null;
    let suppressClearTimerId: number | null = null;
    let suppressNextClick = false;
    let activeHold: {
      pointerId: number;
      target: Element;
      startX: number;
      startY: number;
      startScreenX: number;
      startScreenY: number;
    } | null = null;

    const clearTimer = () => {
      if (timerId !== null) {
        window.clearTimeout(timerId);
        timerId = null;
      }
      activeHold = null;
    };

    const armClickSuppression = () => {
      suppressNextClick = true;
      if (suppressClearTimerId !== null) {
        window.clearTimeout(suppressClearTimerId);
      }
      suppressClearTimerId = window.setTimeout(() => {
        suppressNextClick = false;
        suppressClearTimerId = null;
      }, 750);
    };

    const onPointerDown = (e: PointerEvent) => {
      if (!e.isPrimary) {
        clearTimer();
        return;
      }
      const allowPointerType =
        e.pointerType === "touch" ||
        e.pointerType === "pen" ||
        (isMobileMode && e.pointerType === "mouse" && e.button === 0);
      if (!allowPointerType) return;
      if (e.pointerType === "mouse" && e.button !== 0) return;

      const rawTarget = e.target;
      const target =
        rawTarget instanceof Element
          ? rawTarget
          : rawTarget instanceof Node
            ? rawTarget.parentElement
            : null;
      if (!target || target.closest(EXCLUDED_SELECTOR)) return;

      clearTimer();
      activeHold = {
        pointerId: e.pointerId,
        target,
        startX: e.clientX,
        startY: e.clientY,
        startScreenX: e.screenX,
        startScreenY: e.screenY,
      };

      timerId = window.setTimeout(() => {
        const hold = activeHold;
        clearTimer();
        if (!hold) return;

        armClickSuppression();
        try {
          navigator.vibrate?.(14);
        } catch {}

        const dispatchTarget = hold.target.isConnected
          ? hold.target
          : document.elementFromPoint(hold.startX, hold.startY);
        if (!dispatchTarget) return;

        const syntheticMenuEvent = new MouseEvent("contextmenu", {
          bubbles: true,
          cancelable: true,
          view: window,
          clientX: hold.startX,
          clientY: hold.startY,
          screenX: hold.startScreenX,
          screenY: hold.startScreenY,
          button: 2,
          buttons: 2,
        });
        syntheticEvents.add(syntheticMenuEvent);
        dispatchTarget.dispatchEvent(syntheticMenuEvent);
      }, LONG_HOLD_MS);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!activeHold || e.pointerId !== activeHold.pointerId) return;
      if (
        Math.hypot(e.clientX - activeHold.startX, e.clientY - activeHold.startY) > MOVE_THRESHOLD_PX
      ) {
        clearTimer();
      }
    };

    const onPointerEnd = (e: PointerEvent) => {
      if (activeHold && e.pointerId === activeHold.pointerId) {
        clearTimer();
      }
    };

    const onCancelActivity = () => {
      clearTimer();
    };

    const onNativeContextMenu = (e: MouseEvent) => {
      if (syntheticEvents.has(e)) return;
      clearTimer();
    };

    const onCaptureClick = (e: MouseEvent) => {
      if (!suppressNextClick) return;
      suppressNextClick = false;
      if (suppressClearTimerId !== null) {
        window.clearTimeout(suppressClearTimerId);
        suppressClearTimerId = null;
      }
      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation?.();
    };

    window.addEventListener("pointerdown", onPointerDown, true);
    window.addEventListener("pointermove", onPointerMove, true);
    window.addEventListener("pointerup", onPointerEnd, true);
    window.addEventListener("pointercancel", onPointerEnd, true);
    window.addEventListener("dragstart", onCancelActivity, true);
    window.addEventListener("wheel", onCancelActivity, true);
    window.addEventListener("scroll", onCancelActivity, true);
    window.addEventListener("contextmenu", onNativeContextMenu, true);
    window.addEventListener("click", onCaptureClick, true);

    return () => {
      clearTimer();
      if (suppressClearTimerId !== null) {
        window.clearTimeout(suppressClearTimerId);
        suppressClearTimerId = null;
      }
      window.removeEventListener("pointerdown", onPointerDown, true);
      window.removeEventListener("pointermove", onPointerMove, true);
      window.removeEventListener("pointerup", onPointerEnd, true);
      window.removeEventListener("pointercancel", onPointerEnd, true);
      window.removeEventListener("dragstart", onCancelActivity, true);
      window.removeEventListener("wheel", onCancelActivity, true);
      window.removeEventListener("scroll", onCancelActivity, true);
      window.removeEventListener("contextmenu", onNativeContextMenu, true);
      window.removeEventListener("click", onCaptureClick, true);
    };
  }, [isWindowsMode, isMobileMode]);

  const handleRestartOobe = useCallback(() => {
    try {
      localStorage.removeItem("sparkle_oobe_completed");
    } catch {}
    updateSetting("theme", "light");
    setOobeKey((prev) => prev + 1);
    setIsOobeOpen(true);
    setIsSplashFinished(true);
  }, [updateSetting]);
  const [isWelcomeModalOpen, setIsWelcomeModalOpen] = useState(false);
  const [isBootVideoFinished, setIsBootVideoFinished] = useState(
    () => !settings.animatedBootScreen,
  );
  const [isSplashFinished, setIsSplashFinished] = useState(false);
  const [bootRunId, setBootRunId] = useState(0);
  const [powerTransition, setPowerTransition] = useState<"restarting" | "shutting-down" | null>(
    null,
  );
  const [isPoweredOff, setIsPoweredOff] = useState(false);
  const powerBusyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (powerBusyTimerRef.current) {
        clearTimeout(powerBusyTimerRef.current);
        powerBusyTimerRef.current = null;
      }
      if (typeof document !== "undefined") {
        document.documentElement.classList.remove("sparkle-busy-cursor");
      }
    };
  }, []);

  useEffect(() => {
    if (!isPoweredOff || typeof document === "undefined") return;
    document.documentElement.style.backgroundColor = "#000000";
    document.body.style.backgroundColor = "#000000";
  }, [isPoweredOff]);

  const handleBootFinish = useCallback(() => {
    setIsSplashFinished(true);
    if (!isOobeOpen) {
      setIsLockScreenOpen(true);
    }
  }, [isOobeOpen]);

  const startPowerTransitionWithBusyCursor = useCallback(
    (mode: "restarting" | "shutting-down") => {
      setIsStartMenuOpen(false);
      if (powerBusyTimerRef.current || powerTransition || isPoweredOff) return;

      if (typeof document !== "undefined") {
        document.documentElement.classList.add("sparkle-busy-cursor");
      }

      powerBusyTimerRef.current = setTimeout(() => {
        powerBusyTimerRef.current = null;
        if (typeof document !== "undefined") {
          document.documentElement.classList.remove("sparkle-busy-cursor");
        }
        setPowerTransition(mode);
      }, 2000);
    },
    [powerTransition, isPoweredOff],
  );

  const handleRestartSystem = useCallback(() => {
    startPowerTransitionWithBusyCursor("restarting");
  }, [startPowerTransitionWithBusyCursor]);

  const handleShutdownSystem = useCallback(() => {
    startPowerTransitionWithBusyCursor("shutting-down");
  }, [startPowerTransitionWithBusyCursor]);

  const handlePowerTransitionFinish = useCallback(() => {
    if (powerTransition === "restarting") {
      setIsBootVideoFinished(!settings.animatedBootScreen);
      setBootRunId((prev) => prev + 1);
      setIsSplashFinished(false);
      setIsLockScreenOpen(false);
      setPowerTransition(null);
    } else if (powerTransition === "shutting-down") {
      setIsLockScreenOpen(false);
      setIsPoweredOff(true);
      setPowerTransition(null);
    }
  }, [powerTransition, settings.animatedBootScreen]);
  const [isUnderConstructionOpen, setIsUnderConstructionOpen] = useState(false);
  const [isSpotlightOpen, setIsSpotlightOpen] = useState(false);
  const [isCustomStreamModalOpen, setIsCustomStreamModalOpen] = useState(false);
  const [isHelpModalOpen, setIsHelpModalOpen] = useState(false);
  const [isFindWordsOpen, setIsFindWordsOpen] = useState(false);
  const [isAddStreamOpen, setIsAddStreamOpen] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const handleOpenOfficeTool = (tool: string) => {
    if (tool === "notes" || tool === "write" || tool === "present" || tool === "table") {
      navigate("/notepad");
    } else {
      navigate(`/${tool}`);
    }
  };
  const [articleFontSize, setArticleFontSize] = useState<number>(() => {
    try {
      const saved = localStorage.getItem("vplay_font_size");
      return saved ? parseInt(saved, 10) : 16;
    } catch {
      return 16;
    }
  });

  const handleFontSizeChange = (size: number) => {
    setArticleFontSize(size);
    try {
      localStorage.setItem("vplay_font_size", String(size));
    } catch {}
  };

  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [isInkCanvasChromeVisible, setIsInkCanvasChromeVisible] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem("waves_sidebar_collapsed") === "true";
    } catch {
      return false;
    }
  });

  const toggleSidebarCollapse = () => {
    if (settings.windowsMode) return;
    setIsSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("waves_sidebar_collapsed", String(next));
      } catch {}
      return next;
    });
  };

  const [mobileDragOffset, setMobileDragOffset] = useState<number | null>(null);

  // Edge swipe gesture: vuốt từ cạnh trái sang để mở sidebar - follow finger trong thời gian thực
  useEffect(() => {
    let startX = 0;
    let startY = 0;
    let isTrackingEdgeSwipe = false;
    let isSwipingHorizontally = false;
    let lastX = 0;
    let lastTime = 0;
    let velocityX = 0;

    const getDrawerWidth = () => {
      return typeof window !== "undefined" ? Math.min(285, window.innerWidth * 0.85) : 285;
    };

    const handleTouchStart = (e: TouchEvent) => {
      if (e.touches.length !== 1) return;
      const touch = e.touches[0];
      // Swipe originates from within 45px of the left screen edge on mobile/tablet
      if (touch.clientX <= 45 && window.innerWidth < 768) {
        startX = touch.clientX;
        startY = touch.clientY;
        lastX = touch.clientX;
        lastTime = Date.now();
        velocityX = 0;
        isTrackingEdgeSwipe = true;
        isSwipingHorizontally = false;
      }
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (!isTrackingEdgeSwipe) return;
      const touch = e.touches[0];
      const deltaX = touch.clientX - startX;
      const deltaY = touch.clientY - startY;

      const now = Date.now();
      const dt = Math.max(1, now - lastTime);
      velocityX = (touch.clientX - lastX) / dt;
      lastX = touch.clientX;
      lastTime = now;

      // Determine intent: if moving horizontally to the right
      if (!isSwipingHorizontally) {
        if (deltaX > 8) {
          if (Math.abs(deltaX) > Math.abs(deltaY) * 0.8) {
            isSwipingHorizontally = true;
          } else {
            isTrackingEdgeSwipe = false;
            return;
          }
        } else if (deltaX < -5 || Math.abs(deltaY) > 20) {
          isTrackingEdgeSwipe = false;
          return;
        }
      }

      if (isSwipingHorizontally) {
        if (e.cancelable) e.preventDefault();
        const drawerWidth = getDrawerWidth();
        const currentX = Math.min(drawerWidth, Math.max(0, touch.clientX));
        setMobileDragOffset(currentX);
      }
    };

    const handleTouchEnd = (e: TouchEvent) => {
      if (!isTrackingEdgeSwipe) return;
      isTrackingEdgeSwipe = false;

      if (isSwipingHorizontally) {
        isSwipingHorizontally = false;
        const drawerWidth = getDrawerWidth();
        const touch = e.changedTouches[0];
        const finalX = touch.clientX;

        // Open if dragged past 28% of width or flicked to right with positive velocity
        if (finalX > drawerWidth * 0.28 || velocityX > 0.3) {
          setIsMobileSidebarOpen(true);
          if (isSidebarCollapsed) {
            setIsSidebarCollapsed(false);
            try {
              localStorage.setItem("waves_sidebar_collapsed", "false");
            } catch {}
          }
        } else {
          setIsMobileSidebarOpen(false);
        }
        setMobileDragOffset(null);
      }
    };

    const handleTouchCancel = () => {
      if (isTrackingEdgeSwipe) {
        isTrackingEdgeSwipe = false;
        isSwipingHorizontally = false;
        setMobileDragOffset(null);
      }
    };

    window.addEventListener("touchstart", handleTouchStart, { passive: true });
    window.addEventListener("touchmove", handleTouchMove, { passive: false });
    window.addEventListener("touchend", handleTouchEnd, { passive: true });
    window.addEventListener("touchcancel", handleTouchCancel, { passive: true });

    return () => {
      window.removeEventListener("touchstart", handleTouchStart);
      window.removeEventListener("touchmove", handleTouchMove);
      window.removeEventListener("touchend", handleTouchEnd);
      window.removeEventListener("touchcancel", handleTouchCancel);
    };
  }, [isSidebarCollapsed]);

  // Determine effective sidebar width for page adaptation
  const isEffectiveCollapsed =
    Boolean(settings.windowsMode) || settings.autoHideSidebar || isSidebarCollapsed;
  const isInkCanvasEditor = currentRoute.startsWith("/draws/");

  useEffect(() => {
    if (!isInkCanvasEditor) return;
    let hideTimer: ReturnType<typeof setTimeout> | undefined;
    const handlePointerMove = (event: MouseEvent) => {
      const nearEdge =
        event.clientY <= 48 || event.clientY >= window.innerHeight - 48 || event.clientX <= 48;
      if (nearEdge) {
        setIsInkCanvasChromeVisible(true);
        if (hideTimer) clearTimeout(hideTimer);
        hideTimer = setTimeout(() => setIsInkCanvasChromeVisible(false), 900);
      }
    };
    window.addEventListener("mousemove", handlePointerMove);
    return () => {
      window.removeEventListener("mousemove", handlePointerMove);
      if (hideTimer) clearTimeout(hideTimer);
    };
  }, [isInkCanvasEditor]);

  useEffect(() => {
    setIsInkCanvasChromeVisible(false);
  }, [isInkCanvasEditor, currentRoute]);

  // Gallery Fullscreen Viewer: auto-hide Sidebar & TopBar when viewing photos/videos/files
  const [isGalleryViewerOpen, setIsGalleryViewerOpen] = useState(false);

  useEffect(() => {
    const handleGalleryLightbox = (e: any) => {
      setIsGalleryViewerOpen(Boolean(e.detail?.isOpen));
    };
    window.addEventListener("vplay:gallery:lightbox_toggle", handleGalleryLightbox);
    return () => {
      window.removeEventListener("vplay:gallery:lightbox_toggle", handleGalleryLightbox);
    };
  }, []);

  useEffect(() => {
    if (currentRoute !== "/gallery") {
      setIsGalleryViewerOpen(false);
    }
  }, [currentRoute]);

  const [isUnsavedSettingsModalOpen, setIsUnsavedSettingsModalOpen] = useState(false);
  const [unsavedNoteState, setUnsavedNoteState] = useState<UnsavedNoteHandler | null>(null);
  const [isUnsavedNoteModalOpen, setIsUnsavedNoteModalOpen] = useState(false);
  const [pendingNavigation, setPendingNavigation] = useState<{ path: string; state?: any } | null>(
    null,
  );

  // Auto-collapse sidebar when entering note editor
  useEffect(() => {
    if (currentRoute.startsWith("/notes/")) {
      setIsSidebarCollapsed(true);
    }
  }, [currentRoute]);

  // Perform actual navigation
  const executeNavigation = useCallback(
    (path: string, state?: any) => {
      const targetRoute = path.includes("?") ? path.split("?")[0] : path;
      const isDifferentTab = targetRoute !== currentRoute;

      if (currentRoute !== "/search") {
        previousRouteRef.current = currentRoute;
      }
      setRouteState(state);

      let matchedChannel: Channel | undefined;
      // Parse query params if any
      if (path.includes("?")) {
        const [parsedBaseRoute, query] = path.split("?");
        const params = new URLSearchParams(query);
        const chSlug = params.get("channel");
        if (chSlug) {
          matchedChannel = channels.find((c) => c.slug === chSlug);
          if (matchedChannel) setCurrentChannel(matchedChannel);
        }
        window.history.pushState(null, "", path);
        setCurrentRoute(parsedBaseRoute);
      } else {
        window.history.pushState(null, "", path);
        setCurrentRoute(path);
      }

      // Update active tab in multi-tasking tabs state
      const title = getRouteTitle(targetRoute, matchedChannel || currentChannel);
      setTabs((prev) =>
        prev.map((t) =>
          t.id === activeTabId
            ? {
                ...t,
                route: path,
                title: title,
                routeState: state,
                channelId: matchedChannel ? matchedChannel.id : t.channelId,
              }
            : t,
        ),
      );

      // Scroll to top on navigation
      window.scrollTo({ top: 0, behavior: "smooth" });
    },
    [channels, currentChannel, currentRoute, activeTabId],
  );

  // Tab management handlers for Tabbed Sparkle & Windows Mode
  const handleReorderTabs = useCallback((reorderedTabs: AppTab[]) => {
    setTabs(reorderedTabs);
  }, []);

  const bringWindowToFront = useCallback(
    (
      prev: Record<string, AppWindowState>,
      tabId: string,
      tabList: AppTab[],
      unminimize = true,
    ): Record<string, AppWindowState> => {
      const next: Record<string, AppWindowState> = { ...prev };
      if (!next[tabId]) {
        next[tabId] = createDefaultWindowState(tabList.length, 40);
      }
      const orderedIds = tabList
        .map((t) => t.id)
        .filter((id) => id !== tabId && Boolean(next[id]))
        .sort((a, b) => (next[a]?.zIndex || 20) - (next[b]?.zIndex || 20));
      let z = 20;
      orderedIds.forEach((id) => {
        next[id] = { ...next[id], zIndex: z++ };
      });
      next[tabId] = {
        ...next[tabId],
        ...(unminimize ? { isMinimized: false } : {}),
        ...(isMobileMode ? { isMinimized: false, isMaximized: true, snappedSide: null } : {}),
        zIndex: Math.min(180, z),
      };
      return next;
    },
    [createDefaultWindowState, isMobileMode],
  );

  const focusWindow = useCallback(
    (tabId: string) => {
      const currentTabs = tabsRef.current;
      const targetTab = currentTabs.find((t) => t.id === tabId);
      const defaultDeskId = virtualDesktopsRef.current[0]?.id || "desktop-1";
      const targetDesk = targetTab?.desktopId || defaultDeskId;
      const wsMap = windowStatesRef.current;
      const targetWs = wsMap[tabId];
      const maxZ = (Object.values(wsMap) as AppWindowState[]).reduce(
        (m, s) => Math.max(m, s?.zIndex || 20),
        20,
      );
      if (
        tabId === activeTabIdRef.current &&
        targetDesk === activeDesktopIdRef.current &&
        targetWs &&
        !targetWs.isMinimized &&
        targetWs.zIndex >= maxZ
      ) {
        return;
      }
      if (targetTab) {
        if (targetDesk !== activeDesktopIdRef.current) {
          setActiveDesktopId(targetDesk);
        }
        if (targetTab.channelId) {
          const ch = channels.find((c) => c.id === targetTab.channelId);
          if (ch) setCurrentChannel(ch);
        }
        setRouteState(targetTab.routeState || null);
        const base = targetTab.route.includes("?")
          ? targetTab.route.split("?")[0]
          : targetTab.route;
        setCurrentRoute(base);
        window.history.pushState(null, "", targetTab.route);
      }
      setActiveTabId(tabId);
      setWindowStates((prevWs) => bringWindowToFront(prevWs, tabId, currentTabs, true));
    },
    [channels, bringWindowToFront],
  );

  const handleMinimizeWindow = useCallback(
    (tabId: string) => {
      if (isMobileMode) return;
      const defaultDeskId = virtualDesktopsRef.current[0]?.id || "desktop-1";
      const deskId = activeDesktopIdRef.current;
      const sameDesktopIds = new Set(
        tabsRef.current.filter((t) => (t.desktopId || defaultDeskId) === deskId).map((t) => t.id),
      );
      let nextFocusId: string | null = null;
      setWindowStates((prev) => {
        const current = prev[tabId];
        if (!current) return prev;
        const next = { ...prev, [tabId]: { ...current, isMinimized: true } };
        if (activeTabId === tabId) {
          const remainingVisible = (Object.entries(next) as [string, AppWindowState][])
            .filter(([id, ws]) => id !== tabId && sameDesktopIds.has(id) && !ws.isMinimized)
            .sort((a, b) => b[1].zIndex - a[1].zIndex);
          if (remainingVisible.length > 0) {
            nextFocusId = remainingVisible[0][0];
          }
        }
        return next;
      });
      if (nextFocusId) {
        setActiveTabId(nextFocusId);
      }
    },
    [activeTabId, isMobileMode],
  );

  const handleToggleMaximizeWindow = useCallback(
    (tabId: string) => {
      const currentTabs = tabsRef.current;
      const targetTab = currentTabs.find((t) => t.id === tabId);
      const isSodverTab = Boolean(
        targetTab && (targetTab.route === "/sodver" || targetTab.route.startsWith("/sodver/")),
      );
      setActiveTabId(tabId);
      setWindowStates((prevWs) => {
        const updated = bringWindowToFront(prevWs, tabId, currentTabs, true);
        if (isMobileMode) {
          const target = updated[tabId];
          if (!target) return updated;
          return {
            ...updated,
            [tabId]: { ...target, isMinimized: false, isMaximized: true, snappedSide: null },
          };
        }
        if (isSodverTab) return updated;
        const target = updated[tabId];
        if (!target) return updated;
        const nextMaximized = !target.isMaximized;
        const restored = nextMaximized && target.restoreBounds ? target.restoreBounds : null;
        return {
          ...updated,
          [tabId]: {
            ...target,
            ...(restored
              ? {
                  x: restored.x,
                  y: restored.y,
                  width: restored.width,
                  height: restored.height,
                }
              : {}),
            isMaximized: nextMaximized,
            snappedSide: null,
            restoreBounds: null,
          },
        };
      });
    },
    [bringWindowToFront, isMobileMode],
  );

  const handleUpdateWindowBounds = useCallback((tabId: string, bounds: Partial<AppWindowState>) => {
    setWindowStates((prev) => {
      const existing = prev[tabId];
      if (!existing) return prev;
      return {
        ...prev,
        [tabId]: { ...existing, ...bounds },
      };
    });
  }, []);

  const handleTaskbarWindowClick = useCallback(
    (tabId: string) => {
      if (isMobileMode) {
        focusWindow(tabId);
        return;
      }
      const ws = windowStates[tabId];
      if (tabId === activeTabId && ws && !ws.isMinimized) {
        handleMinimizeWindow(tabId);
      } else {
        focusWindow(tabId);
      }
    },
    [isMobileMode, windowStates, activeTabId, handleMinimizeWindow, focusWindow],
  );

  const handleShowDesktop = useCallback(() => {
    if (isMobileMode) {
      setIsStartMenuOpen(false);
      return;
    }
    const defaultDeskId = virtualDesktopsRef.current[0]?.id || "desktop-1";
    const deskId = activeDesktopIdRef.current;
    const activeDeskTabIds = new Set(
      tabs.filter((t) => (t.desktopId || defaultDeskId) === deskId).map((t) => t.id),
    );
    setWindowStates((prev) => {
      const hasAnyVisible = tabs.some(
        (t) => activeDeskTabIds.has(t.id) && prev[t.id] && !prev[t.id].isMinimized,
      );
      const next: Record<string, AppWindowState> = { ...prev };
      activeDeskTabIds.forEach((id) => {
        if (next[id]) {
          next[id] = { ...next[id], isMinimized: hasAnyVisible };
        }
      });
      return next;
    });
    setIsStartMenuOpen(false);
  }, [tabs, isMobileMode]);

  const handleSelectTab = useCallback(
    (tabId: string) => {
      if (isWindowsMode) {
        focusWindow(tabId);
        return;
      }
      setActiveTabId(tabId);
      setTabs((prev) => {
        const targetTab = prev.find((t) => t.id === tabId);
        if (targetTab) {
          if (targetTab.channelId) {
            const ch = channels.find((c) => c.id === targetTab.channelId);
            if (ch) setCurrentChannel(ch);
          }
          setRouteState(targetTab.routeState || null);
          const targetPath = targetTab.route;
          const base = targetPath.includes("?") ? targetPath.split("?")[0] : targetPath;
          window.history.pushState(null, "", targetPath);
          setCurrentRoute(base);
          window.scrollTo({ top: 0, behavior: "smooth" });
        }
        return prev;
      });
    },
    [channels, isWindowsMode, focusWindow],
  );

  const handleCreateTab = useCallback(
    (initialRoute = "/") => {
      const newId = `tab-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const base = initialRoute.includes("?") ? initialRoute.split("?")[0] : initialRoute;
      let matchedChannel: Channel | undefined;
      if (initialRoute.includes("?")) {
        const params = new URLSearchParams(initialRoute.split("?")[1]);
        const chSlug = params.get("channel");
        if (chSlug) matchedChannel = channels.find((c) => c.slug === chSlug);
      }
      const newTab: AppTab = {
        id: newId,
        title: getRouteTitle(base, matchedChannel),
        route: initialRoute,
        history: [initialRoute],
        channelId: matchedChannel?.id,
        desktopId: activeDesktopIdRef.current,
      };
      const currentTabs = tabsRef.current;
      const nextTabs = [...currentTabs, newTab];
      setTabs(nextTabs);
      if (isWindowsMode) {
        const launchOrigin = getFreshLaunchOrigin();
        setWindowStates((prevWs) => {
          const ws = {
            ...createDefaultWindowState(currentTabs.length, 40),
            ...(launchOrigin ? { launchOrigin } : {}),
          };
          return bringWindowToFront({ ...prevWs, [newId]: ws }, newId, nextTabs, true);
        });
      }
      setActiveTabId(newId);
      if (matchedChannel) setCurrentChannel(matchedChannel);
      setCurrentRoute(base);
      setRouteState(null);
      window.history.pushState(null, "", initialRoute);
      if (!isWindowsMode) {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    },
    [channels, isWindowsMode, createDefaultWindowState, bringWindowToFront],
  );

  const navigateInWindow = useCallback(
    (tabId: string, path: string, state?: any) => {
      const base = path.includes("?") ? path.split("?")[0] : path;
      let matchedChannel: Channel | undefined;
      if (path.includes("?")) {
        const params = new URLSearchParams(path.split("?")[1]);
        const chSlug = params.get("channel");
        if (chSlug) {
          matchedChannel = channels.find((c) => c.slug === chSlug);
          if (matchedChannel) setCurrentChannel(matchedChannel);
        }
      }
      const nextTitle = getRouteTitle(base, matchedChannel || currentChannel);
      const nextTabs = tabsRef.current.map((t) => {
        if (t.id !== tabId) return t;
        const prevHist = t.history && t.history.length > 0 ? t.history : [t.route];
        const nextHist = prevHist[prevHist.length - 1] === path ? prevHist : [...prevHist, path];
        return {
          ...t,
          route: path,
          title: nextTitle,
          routeState: state,
          history: nextHist,
          channelId: matchedChannel ? matchedChannel.id : t.channelId,
        };
      });
      setTabs(nextTabs);
      setActiveTabId(tabId);
      setCurrentRoute(base);
      setRouteState(state || null);
      window.history.pushState(null, "", path);
      setWindowStates((prevWs) => bringWindowToFront(prevWs, tabId, nextTabs, true));
    },
    [channels, currentChannel, bringWindowToFront],
  );

  const handleWindowGoBack = useCallback(
    (tabId: string) => {
      setTabs((prev) =>
        prev.map((t) => {
          if (t.id !== tabId || !t.history || t.history.length <= 1) return t;
          const nextHistory = t.history.slice(0, -1);
          const prevPath = nextHistory[nextHistory.length - 1];
          const base = prevPath.includes("?") ? prevPath.split("?")[0] : prevPath;
          let matchedChannel: Channel | undefined;
          if (prevPath.includes("?")) {
            const chSlug = new URLSearchParams(prevPath.split("?")[1]).get("channel");
            if (chSlug) matchedChannel = channels.find((c) => c.slug === chSlug);
          }
          if (matchedChannel) setCurrentChannel(matchedChannel);
          setCurrentRoute(base);
          window.history.pushState(null, "", prevPath);
          return {
            ...t,
            route: prevPath,
            title: getRouteTitle(base, matchedChannel),
            history: nextHistory,
            channelId: matchedChannel ? matchedChannel.id : t.channelId,
          };
        }),
      );
    },
    [channels],
  );

  const openOrFocusAppWindow = useCallback(
    (path: string, state?: any) => {
      const base = path.includes("?") ? path.split("?")[0] : path;
      const lowerBase = base.toLowerCase();
      if (lowerBase === "/" || lowerBase === "/home" || lowerBase === "/home-preview") {
        return;
      }
      if (base === "/screensight" || base.startsWith("/screensight/")) {
        setIsStartMenuOpen(false);
        setIsScreensightOpen(true);
        return;
      }
      const targetGroup = getAppGroup(base);
      let matchedChannel: Channel | undefined;
      if (path.includes("?")) {
        const chSlug = new URLSearchParams(path.split("?")[1]).get("channel");
        if (chSlug) {
          matchedChannel = channels.find((c) => c.slug === chSlug);
          if (matchedChannel) setCurrentChannel(matchedChannel);
        }
      }

      const currentTabs = tabsRef.current;
      const defaultDeskId = virtualDesktopsRef.current[0]?.id || "desktop-1";
      const deskId = activeDesktopIdRef.current;
      const existingOnCurrentDesk = currentTabs.find(
        (t) => (t.desktopId || defaultDeskId) === deskId && getAppGroup(t.route) === targetGroup,
      );
      const existing =
        existingOnCurrentDesk || currentTabs.find((t) => getAppGroup(t.route) === targetGroup);
      if (existing) {
        if (path !== existing.route || state !== undefined) {
          navigateInWindow(existing.id, path, state);
        } else {
          focusWindow(existing.id);
        }
        return;
      }

      const newId = `tab-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const newTab: AppTab = {
        id: newId,
        title: getRouteTitle(base, matchedChannel || currentChannel),
        route: path,
        routeState: state,
        history: [path],
        channelId: matchedChannel?.id,
        desktopId: activeDesktopIdRef.current,
      };
      const launchOrigin = getFreshLaunchOrigin();
      const nextTabs = [...currentTabs, newTab];
      setTabs(nextTabs);
      setWindowStates((prevWs) => {
        const ws = {
          ...createDefaultWindowState(currentTabs.length, 40, base),
          ...(launchOrigin ? { launchOrigin } : {}),
        };
        return bringWindowToFront({ ...prevWs, [newId]: ws }, newId, nextTabs, true);
      });
      setActiveTabId(newId);
      setCurrentRoute(base);
      setRouteState(state || null);
      window.history.pushState(null, "", path);
    },
    [
      channels,
      currentChannel,
      navigateInWindow,
      focusWindow,
      createDefaultWindowState,
      bringWindowToFront,
    ],
  );

  // Opens another window of an app even when one is already open (like Windows).
  // Single-instance apps (Settings) focus their existing window instead.
  const openNewAppWindow = useCallback(
    (path: string, state?: any) => {
      const preBase = path.includes("?") ? path.split("?")[0] : path;
      const lowerPreBase = preBase.toLowerCase();
      if (lowerPreBase === "/" || lowerPreBase === "/home" || lowerPreBase === "/home-preview") {
        return;
      }
      if (preBase === "/screensight" || preBase.startsWith("/screensight/")) {
        setIsStartMenuOpen(false);
        setIsScreensightOpen(true);
        return;
      }
      if (isSingleInstanceApp(path)) {
        openOrFocusAppWindow(path, state);
        return;
      }
      const base = path.includes("?") ? path.split("?")[0] : path;
      let matchedChannel: Channel | undefined;
      if (path.includes("?")) {
        const chSlug = new URLSearchParams(path.split("?")[1]).get("channel");
        if (chSlug) {
          matchedChannel = channels.find((c) => c.slug === chSlug);
          if (matchedChannel) setCurrentChannel(matchedChannel);
        }
      }
      const currentTabs = tabsRef.current;
      const defaultDeskId = virtualDesktopsRef.current[0]?.id || "desktop-1";
      const deskId = activeDesktopIdRef.current;
      const group = getAppGroup(base);
      const newId = `tab-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const newTab: AppTab = {
        id: newId,
        title: getRouteTitle(base, matchedChannel || currentChannel),
        route: path,
        routeState: state,
        history: [path],
        channelId: matchedChannel?.id,
        desktopId: deskId,
      };
      const launchOrigin = getFreshLaunchOrigin();
      const nextTabs = [...currentTabs, newTab];
      setTabs(nextTabs);
      setWindowStates((prevWs) => {
        let ws = {
          ...createDefaultWindowState(currentTabs.length, 40, base),
          ...(launchOrigin ? { launchOrigin } : {}),
        };
        if (!ws.isMaximized) {
          // Cascade from the front-most window of the same app on current desktop.
          const sameApp = currentTabs
            .filter(
              (t) =>
                (t.desktopId || defaultDeskId) === deskId &&
                getAppGroup(t.route) === group &&
                prevWs[t.id],
            )
            .map((t) => prevWs[t.id])
            .filter((w) => !w.isMaximized)
            .sort((a, b) => (b.zIndex || 0) - (a.zIndex || 0));
          if (sameApp.length > 0) {
            const vw = window.innerWidth;
            const vh = window.innerHeight;
            const pos = cascadeFrom(sameApp[0], ws, {
              minX: taskbarLocation === "left" ? effectiveTaskbarThickness : 0,
              minY:
                effectiveMenuBarHeight +
                (taskbarLocation === "top" ? effectiveTaskbarThickness : 0),
              maxX: vw - (taskbarLocation === "right" ? effectiveTaskbarThickness : 0),
              maxY: vh - (taskbarLocation === "bottom" ? effectiveTaskbarThickness : 0),
            });
            ws = { ...ws, ...pos };
          }
        }
        return bringWindowToFront({ ...prevWs, [newId]: ws }, newId, nextTabs, true);
      });
      setActiveTabId(newId);
      setCurrentRoute(base);
      setRouteState(state || null);
      window.history.pushState(null, "", path);
    },
    [
      channels,
      currentChannel,
      openOrFocusAppWindow,
      createDefaultWindowState,
      bringWindowToFront,
      taskbarLocation,
      effectiveMenuBarHeight,
      effectiveTaskbarThickness,
    ],
  );

  const handleCloseTab = useCallback(
    (tabId: string) => {
      const prev = tabsRef.current;
      const closingTab = prev.find((t) => t.id === tabId);
      const defaultDeskId = virtualDesktopsRef.current[0]?.id || "desktop-1";
      const closedDeskId = closingTab?.desktopId || defaultDeskId;

      if (prev.length <= 1) {
        if (isWindowsMode) {
          setTabs([]);
          setActiveTabId("");
          setWindowStates((prevWs) => {
            const nextWs = { ...prevWs };
            delete nextWs[tabId];
            return nextWs;
          });
          return;
        }
        // Reset single tab to Watch
        setTabs([
          {
            id: prev[0]?.id || "tab-1",
            title: "Watch",
            route: "/live-tv",
            history: ["/live-tv"],
          },
        ]);
        setCurrentRoute("/live-tv");
        setRouteState(null);
        window.history.pushState(null, "", "/live-tv");
        return;
      }
      const remaining = prev.filter((t) => t.id !== tabId);
      setTabs(remaining);
      setWindowStates((prevWs) => {
        const nextWs = { ...prevWs };
        delete nextWs[tabId];
        return nextWs;
      });
      if (activeTabId === tabId) {
        const sameDeskRemaining = remaining.filter(
          (t) => (t.desktopId || defaultDeskId) === closedDeskId,
        );
        if (sameDeskRemaining.length === 0) {
          setActiveTabId("");
          return;
        }
        const nextTab = sameDeskRemaining[sameDeskRemaining.length - 1];
        setActiveTabId(nextTab.id);
        const base = nextTab.route.includes("?") ? nextTab.route.split("?")[0] : nextTab.route;
        setCurrentRoute(base);
        setRouteState(nextTab.routeState || null);
        if (nextTab.channelId) {
          const ch = channels.find((c) => c.id === nextTab.channelId);
          if (ch) setCurrentChannel(ch);
        }
        window.history.pushState(null, "", nextTab.route);
      }
    },
    [activeTabId, channels, isWindowsMode],
  );

  useEffect(() => {
    taskManagerStore.syncOsState({
      tabs,
      activeTabId,
      windowStates,
      onCloseWindow: handleCloseTab,
      onFocusWindow: focusWindow,
      onLaunchRoute: openOrFocusAppWindow,
    });
  }, [tabs, activeTabId, windowStates, handleCloseTab, focusWindow, openOrFocusAppWindow]);

  const handleCloseAllWindows = useCallback(() => {
    const defaultDeskId = virtualDesktopsRef.current[0]?.id || "desktop-1";
    const deskId = activeDesktopIdRef.current;
    const prev = tabsRef.current;
    const remaining = prev.filter((t) => (t.desktopId || defaultDeskId) !== deskId);
    const removedIds = new Set(
      prev.filter((t) => (t.desktopId || defaultDeskId) === deskId).map((t) => t.id),
    );
    setTabs(remaining);
    setActiveTabId("");
    setWindowStates((prevWs) => {
      const nextWs: Record<string, AppWindowState> = {};
      (Object.entries(prevWs) as [string, AppWindowState][]).forEach(([id, ws]) => {
        if (!removedIds.has(id)) nextWs[id] = ws;
      });
      return nextWs;
    });
  }, []);

  const handleSwitchDesktop = useCallback(
    (desktopId: string) => {
      setActiveDesktopId(desktopId);
      const currentTabs = tabsRef.current;
      const defaultDeskId = virtualDesktopsRef.current[0]?.id || "desktop-1";
      const deskTabs = currentTabs.filter((t) => (t.desktopId || defaultDeskId) === desktopId);
      if (deskTabs.length === 0) {
        setActiveTabId("");
        return;
      }
      const sorted = [...deskTabs].sort(
        (a, b) => (windowStates[b.id]?.zIndex ?? 0) - (windowStates[a.id]?.zIndex ?? 0),
      );
      const topTab = sorted.find((t) => !windowStates[t.id]?.isMinimized) || sorted[0];
      if (topTab) {
        setActiveTabId(topTab.id);
        const base = topTab.route.includes("?") ? topTab.route.split("?")[0] : topTab.route;
        setCurrentRoute(base);
        setRouteState(topTab.routeState || null);
        if (topTab.channelId) {
          const ch = channels.find((c) => c.id === topTab.channelId);
          if (ch) setCurrentChannel(ch);
        }
        window.history.pushState(null, "", topTab.route);
      }
    },
    [channels, windowStates],
  );

  const handleCreateDesktop = useCallback((): string => {
    const current = virtualDesktopsRef.current;
    const usedNums = new Set(
      current
        .map((d) => {
          const m = /^Desktop\s+(\d+)$/i.exec(d.name.trim());
          return m ? Number(m[1]) : 0;
        })
        .filter((n) => n > 0),
    );
    let num = 1;
    while (usedNums.has(num)) num += 1;
    const newId = `desktop-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
    const nextDesktop: VirtualDesktop = { id: newId, name: `Desktop ${num}` };
    setVirtualDesktops([...current, nextDesktop]);
    return newId;
  }, []);

  const handleCloseDesktop = useCallback((desktopId: string) => {
    const current = virtualDesktopsRef.current;
    if (current.length <= 1) return;
    const idx = current.findIndex((d) => d.id === desktopId);
    if (idx === -1) return;
    const remaining = current.filter((d) => d.id !== desktopId);
    const fallbackTarget = remaining[Math.max(0, idx - 1)] || remaining[0];
    setVirtualDesktops(remaining);
    // Move windows from closed desktop to fallback desktop (Windows 11 behavior)
    setTabs((prev) =>
      prev.map((t) =>
        (t.desktopId || current[0]?.id || "desktop-1") === desktopId
          ? { ...t, desktopId: fallbackTarget.id }
          : t,
      ),
    );
    if (activeDesktopIdRef.current === desktopId) {
      setActiveDesktopId(fallbackTarget.id);
    }
  }, []);

  const handleRenameDesktop = useCallback((desktopId: string, name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    setVirtualDesktops((prev) =>
      prev.map((d) => (d.id === desktopId ? { ...d, name: trimmed } : d)),
    );
  }, []);

  const handleMoveWindowToDesktop = useCallback(
    (tabId: string, targetDesktopId: string) => {
      const currentTabs = tabsRef.current;
      const defaultDeskId = virtualDesktopsRef.current[0]?.id || "desktop-1";
      const movingTab = currentTabs.find((t) => t.id === tabId);
      if (!movingTab || (movingTab.desktopId || defaultDeskId) === targetDesktopId) return;

      const updatedTabs = currentTabs.map((t) =>
        t.id === tabId ? { ...t, desktopId: targetDesktopId } : t,
      );
      setTabs(updatedTabs);

      if (activeTabId === tabId) {
        const remainingOnCurrent = updatedTabs.filter(
          (t) => (t.desktopId || defaultDeskId) === activeDesktopIdRef.current,
        );
        setActiveTabId(remainingOnCurrent[remainingOnCurrent.length - 1]?.id || "");
      }
    },
    [activeTabId],
  );

  const handleDuplicateTab = useCallback(
    (tabId: string) => {
      const prev = tabsRef.current;
      const sourceTab = prev.find((t) => t.id === tabId);
      if (!sourceTab) return;
      const newId = `tab-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const newTab: AppTab = {
        ...sourceTab,
        id: newId,
        history: sourceTab.history ? [...sourceTab.history] : [sourceTab.route],
        desktopId: sourceTab.desktopId || activeDesktopIdRef.current,
      };
      const idx = prev.findIndex((t) => t.id === tabId);
      const next = [...prev];
      next.splice(idx + 1, 0, newTab);
      setTabs(next);
      if (isWindowsMode) {
        const launchOrigin = getFreshLaunchOrigin();
        setWindowStates((prevWs) => {
          const ws = {
            ...createDefaultWindowState(next.length, 40),
            ...(launchOrigin ? { launchOrigin } : {}),
          };
          return bringWindowToFront({ ...prevWs, [newId]: ws }, newId, next, true);
        });
      }
      setActiveTabId(newId);
    },
    [isWindowsMode, createDefaultWindowState, bringWindowToFront],
  );

  const handleCloseOtherTabs = useCallback((tabId: string) => {
    setTabs((prev) => {
      const target = prev.find((t) => t.id === tabId);
      return target ? [target] : prev;
    });
    setActiveTabId(tabId);
  }, []);

  // Keyboard shortcuts for Tabbed Sparkle & Windows Mode (Ctrl+T, Ctrl+W, Ctrl+Tab)
  useEffect(() => {
    if (!settings.tabbedSparkle && !settings.windowsMode) return;
    const handleTabKeys = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      const isInput =
        target &&
        (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable);

      // Ctrl+T or Cmd+T: New tab
      if ((e.ctrlKey || e.metaKey) && (e.key === "t" || e.key === "T") && !e.shiftKey) {
        e.preventDefault();
        handleCreateTab(settings.windowsMode ? "/flower" : "/live-tv");
      }
      // Ctrl+W or Cmd+W: Close current tab (only when not typing in text field)
      if ((e.ctrlKey || e.metaKey) && (e.key === "w" || e.key === "W") && !e.shiftKey && !isInput) {
        e.preventDefault();
        handleCloseTab(activeTabId);
      }
      // Ctrl+Tab: Switch tab
      if ((e.ctrlKey || e.metaKey) && e.key === "Tab") {
        e.preventDefault();
        const currentIndex = tabs.findIndex((t) => t.id === activeTabId);
        if (currentIndex !== -1) {
          const nextIndex = e.shiftKey
            ? (currentIndex - 1 + tabs.length) % tabs.length
            : (currentIndex + 1) % tabs.length;
          handleSelectTab(tabs[nextIndex].id);
        }
      }
    };
    window.addEventListener("keydown", handleTabKeys);
    return () => window.removeEventListener("keydown", handleTabKeys);
  }, [
    settings.tabbedSparkle,
    settings.windowsMode,
    activeTabId,
    tabs,
    handleCreateTab,
    handleCloseTab,
    handleSelectTab,
  ]);

  // Navigation handler
  const navigate = useCallback(
    (path: string, state?: any) => {
      const basePath = path.includes("?") ? path.split("?")[0] : path;
      if (basePath === "/screensight" || basePath.startsWith("/screensight/")) {
        setIsStartMenuOpen(false);
        setIsScreensightOpen(true);
        return;
      }
      if (isWindowsMode) {
        openOrFocusAppWindow(path, state);
        return;
      }
      // If "Open System Preferences in new tab" is enabled, switch to or open System Preferences in a tab
      const isSettingsRoutePath = (r: string) =>
        r === "/system-settings" ||
        r.startsWith("/system-settings?") ||
        r.startsWith("/system-settings#") ||
        r.startsWith("/system-settings/") ||
        r === "/system-preferences" ||
        r.startsWith("/system-preferences/") ||
        r === "/project-odion" ||
        r.startsWith("/project-odion?") ||
        r.startsWith("/project-odion#") ||
        r.startsWith("/project-odion/") ||
        r === "/settings" ||
        r.startsWith("/settings/") ||
        r === "/pc-settings" ||
        r.startsWith("/pc-settings/");
      const isSettingsTarget = isSettingsRoutePath(path);
      if (settings.openSettingsInNewTab && isSettingsTarget) {
        if (isSettingsRoutePath(currentRoute)) {
          return;
        }
        if (!settings.tabbedSparkle) {
          updateSetting("tabbedSparkle", true);
        }
        const existingSettingsTab = tabs.find((t) => isSettingsRoutePath(t.route));
        if (existingSettingsTab) {
          handleSelectTab(existingSettingsTab.id);
        } else {
          handleCreateTab("/system-settings");
        }
        return;
      }

      // If currently on System Preferences and there are unsaved changes, prompt before leaving
      if (isSettingsRoutePath(currentRoute) && hasChanges) {
        if (!isSettingsTarget) {
          setPendingNavigation({ path, state });
          setIsUnsavedSettingsModalOpen(true);
          return;
        }
      }

      // If currently editing a note with unsaved edits and attempting to switch to another tab/route, prompt before leaving
      if (unsavedNoteState?.isDirty && path !== currentRoute) {
        setPendingNavigation({ path, state });
        setIsUnsavedNoteModalOpen(true);
        return;
      }

      executeNavigation(path, state);
    },
    [
      isWindowsMode,
      openOrFocusAppWindow,
      currentRoute,
      hasChanges,
      unsavedNoteState,
      executeNavigation,
      settings.openSettingsInNewTab,
      settings.tabbedSparkle,
      tabs,
      handleSelectTab,
      handleCreateTab,
      updateSetting,
    ],
  );

  useEffect(() => {
    const handleOpenSodver = () => {
      setIsStartMenuOpen(false);
      navigate("/sodver");
    };
    const handleOpenScreensight = () => {
      setIsStartMenuOpen(false);
      setIsScreensightOpen(true);
    };
    const handlePowerActionEvent = (e: Event) => {
      const action = (e as CustomEvent<{ action?: "shutdown" | "restart" | "sleep" | "lock" }>)
        .detail?.action;
      if (action === "shutdown") {
        setIsSleepMode(false);
        handleShutdownSystem();
      } else if (action === "restart") {
        setIsSleepMode(false);
        handleRestartSystem();
      } else if (action === "sleep") {
        setIsStartMenuOpen(false);
        setIsSleepMode(true);
      } else if (action === "lock") {
        setIsSleepMode(false);
        setIsStartMenuOpen(false);
        setIsLockScreenOpen(true);
      }
    };
    window.addEventListener("vplay:open-sodver", handleOpenSodver);
    window.addEventListener("sodium:open-screensight", handleOpenScreensight);
    window.addEventListener("vplay:power-action", handlePowerActionEvent);
    return () => {
      window.removeEventListener("vplay:open-sodver", handleOpenSodver);
      window.removeEventListener("sodium:open-screensight", handleOpenScreensight);
      window.removeEventListener("vplay:power-action", handlePowerActionEvent);
    };
  }, [navigate, handleShutdownSystem, handleRestartSystem]);

  useEffect(() => {
    if (!isSleepMode) return;
    const wake = () => setIsSleepMode(false);
    const timer = window.setTimeout(() => {
      window.addEventListener("keydown", wake, { once: true });
    }, 180);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("keydown", wake);
    };
  }, [isSleepMode]);

  const handleSaveAndNavigate = () => {
    applyDraftSettings();
    setIsUnsavedSettingsModalOpen(false);
    if (pendingNavigation) {
      executeNavigation(pendingNavigation.path, pendingNavigation.state);
      setPendingNavigation(null);
    }
  };

  const handleDiscardAndNavigate = () => {
    discardDraftSettings();
    setIsUnsavedSettingsModalOpen(false);
    if (pendingNavigation) {
      executeNavigation(pendingNavigation.path, pendingNavigation.state);
      setPendingNavigation(null);
    }
  };

  const handleCancelNavigate = () => {
    setIsUnsavedSettingsModalOpen(false);
    setPendingNavigation(null);
  };

  const handleSaveNoteAndNavigate = () => {
    if (unsavedNoteState) {
      unsavedNoteState.save();
    }
    setIsUnsavedNoteModalOpen(false);
    if (pendingNavigation) {
      executeNavigation(pendingNavigation.path, pendingNavigation.state);
      setPendingNavigation(null);
    }
  };

  const handleDiscardNoteAndNavigate = () => {
    if (unsavedNoteState) {
      unsavedNoteState.discard();
    }
    setIsUnsavedNoteModalOpen(false);
    if (pendingNavigation) {
      executeNavigation(pendingNavigation.path, pendingNavigation.state);
      setPendingNavigation(null);
    }
  };

  const handleCancelNoteNavigate = () => {
    setIsUnsavedNoteModalOpen(false);
    setPendingNavigation(null);
  };

  // Open search handler - opens search UI menu (Spotlight search modal / TopBar search)
  const handleOpenSearch = useCallback(() => {
    setIsSpotlightOpen(true);
    window.dispatchEvent(new CustomEvent("vplay:focus-topbar-search"));
  }, []);

  // Keep global event refs pointing to Console Direct app launcher
  useEffect(() => {
    openConsoleDirectRef.current = () => {
      if (isWindowsMode) {
        openOrFocusAppWindow("/console-direct");
      } else {
        navigate("/console-direct");
      }
    };
    toggleConsoleDirectRef.current = () => {
      if (isWindowsMode) {
        openOrFocusAppWindow("/console-direct");
      } else {
        navigate("/console-direct");
      }
    };
  }, [isWindowsMode, openOrFocusAppWindow, navigate]);

  // Global search shortcut: Ctrl+K / Cmd+K vẫn mở page spotlight search (/search)
  // Global '/' shortcut opens Console Direct when not typing in an input
  useEffect(() => {
    const handleGlobalKeys = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        navigate("/search");
        return;
      }
      if (e.key === "/" && !e.ctrlKey && !e.metaKey && !e.altKey && !e.isComposing) {
        const target = e.target as HTMLElement | null;
        if (target) {
          const tag = target.tagName;
          if (
            tag === "INPUT" ||
            tag === "TEXTAREA" ||
            tag === "SELECT" ||
            target.isContentEditable ||
            target.closest("[data-keybind-recording='true']") ||
            target.closest("[contenteditable='true']")
          ) {
            return;
          }
        }
        e.preventDefault();
        setIsStartMenuOpen(false);
        setIsSpotlightOpen(false);
        navigate("/console-direct");
      }
    };
    const handleLegacyLaunchEvent = (ev: Event) => {
      const route = (ev as CustomEvent<{ route?: string }>).detail?.route;
      if (typeof route === "string" && route.startsWith("/")) {
        navigate(route);
      }
    };
    window.addEventListener("keydown", handleGlobalKeys);
    window.addEventListener("vplay:launch-legacy-route", handleLegacyLaunchEvent);
    return () => {
      window.removeEventListener("keydown", handleGlobalKeys);
      window.removeEventListener("vplay:launch-legacy-route", handleLegacyLaunchEvent);
    };
  }, [navigate]);

  // Global Customizable Keybinds (Alt+1: Home, Alt+2: Search box mới, Alt+3: Tools menu, Alt+4: Settings, Alt+5: Recent Channel)
  useKeyboardShortcuts({
    onHome: useCallback(() => {
      navigate("/");
    }, [navigate]),
    onSearch: useCallback(() => {
      window.dispatchEvent(new CustomEvent("vplay:focus-topbar-search"));
    }, []),
    onTools: useCallback(() => {
      window.dispatchEvent(new CustomEvent("vone:toggle-tools"));
      window.dispatchEvent(new CustomEvent("vplay:toggle-tools"));
    }, []),
    onSettings: useCallback(() => {
      navigate("/system-settings");
    }, [navigate]),
    onRecentChannel: useCallback(() => {
      let targetChannel = currentChannel;
      try {
        const savedId = localStorage.getItem("vplay_recent_channel_id");
        if (savedId) {
          const found = channels.find((c) => c.id === savedId);
          if (found) targetChannel = found;
        }
      } catch {}
      if (targetChannel) {
        setCurrentChannel(targetChannel);
        navigate(`/live-tv?channel=${targetChannel.slug}`);
      }
    }, [currentChannel, channels, navigate]),
  });

  // Handle browser back / forward navigation
  useEffect(() => {
    const handlePopState = () => {
      if (
        (currentRoute.startsWith("/system-settings") ||
          currentRoute.startsWith("/system-preferences") ||
          currentRoute.startsWith("/project-odion")) &&
        hasChanges
      ) {
        window.history.pushState(null, "", currentRoute);
        setPendingNavigation({ path: window.location.pathname });
        setIsUnsavedSettingsModalOpen(true);
        return;
      }
      if (unsavedNoteState?.isDirty) {
        window.history.pushState(null, "", currentRoute);
        setPendingNavigation({ path: window.location.pathname });
        setIsUnsavedNoteModalOpen(true);
        return;
      }
      const path = window.location.pathname;
      const isTabSwitch = path !== currentRoute;
      const params = new URLSearchParams(window.location.search);
      const chSlug = params.get("channel");
      if (chSlug) {
        const matched = channels.find((c) => c.slug === chSlug);
        if (matched) setCurrentChannel(matched);
      }
      setCurrentRoute(path);
    };

    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, [channels, currentRoute, hasChanges, unsavedNoteState, triggerUnsavedTooltip]);

  // Handle page reload / unload when settings or note edits are unsaved
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (
        ((currentRoute.startsWith("/system-settings") ||
          currentRoute.startsWith("/system-preferences") ||
          currentRoute.startsWith("/project-odion")) &&
          hasChanges) ||
        unsavedNoteState?.isDirty
      ) {
        e.preventDefault();
        e.returnValue = "";
        return "";
      }
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [currentRoute, hasChanges, unsavedNoteState]);

  // Handle playing a custom single channel
  const handlePlayCustomChannel = (newChannel: Channel) => {
    setChannels((prev) => {
      const exists = prev.some((c) => c.id === newChannel.id);
      if (exists) return prev;
      const updated = [newChannel, ...prev];
      return updated;
    });
    setCurrentChannel(newChannel);
    navigate(`/live-tv?channel=${newChannel.slug}`);
  };

  // Handle adding a custom channel from Add Custom channel modal
  const handleAddCustomChannel = useCallback(
    (newChannel: Channel) => {
      setChannels((prev) => {
        const exists = prev.some((c) => c.id === newChannel.id);
        if (exists) return prev;
        return [newChannel, ...prev];
      });
      try {
        const saved = localStorage.getItem("waves_custom_channels");
        const existing: Channel[] = saved ? JSON.parse(saved) : [];
        const updated = [newChannel, ...existing.filter((c) => c.id !== newChannel.id)];
        localStorage.setItem("waves_custom_channels", JSON.stringify(updated));
      } catch {}
      setCurrentChannel(newChannel);
      navigate(`/live-tv?channel=${newChannel.slug}`);
    },
    [navigate],
  );

  // Handle importing a list of M3U channels
  const handleImportPlaylist = (importedList: Channel[]) => {
    setChannels((prev) => {
      const updated = [...importedList, ...prev];
      try {
        localStorage.setItem("waves_custom_channels", JSON.stringify(importedList));
      } catch {}
      return updated;
    });
    if (importedList.length > 0) {
      setCurrentChannel(importedList[0]);
      navigate(`/live-tv?channel=${importedList[0].slug}`);
    }
  };

  // Render Page Content based on route (supports both single-page mode and multi-window mode)
  const renderContent = (
    routeOverride?: string,
    stateOverride?: any,
    navigateOverride?: (path: string, state?: any) => void,
    channelOverride?: Channel,
    onCloseWindow?: () => void,
  ) => {
    const activeRoute = routeOverride ?? currentRoute;
    const activeState = stateOverride !== undefined ? stateOverride : routeState;
    const activeNav = navigateOverride ?? navigate;
    const activeChannel = channelOverride ?? currentChannel;
    const activeSearchQuery = tabSearchQueries[activeRoute] || "";
    const onActiveSearchChange = (query: string) => {
      setTabSearchQueries((prev) => ({
        ...prev,
        [activeRoute]: query,
      }));
    };

    if (activeRoute.startsWith("/draws/")) return <Draws navigate={activeNav} />;
    if (activeRoute.startsWith("/notes/")) {
      return <MacNotes navigate={activeNav} routeState={activeState} />;
    }
    if (
      activeRoute === "/system-settings" ||
      activeRoute.startsWith("/system-settings/") ||
      activeRoute === "/system-preferences" ||
      activeRoute.startsWith("/system-preferences/") ||
      activeRoute === "/project-odion" ||
      activeRoute.startsWith("/project-odion/") ||
      activeRoute === "/pc-settings" ||
      activeRoute.startsWith("/pc-settings/") ||
      activeRoute === "/settings" ||
      activeRoute.startsWith("/settings/")
    ) {
      return <SystemSettings navigate={activeNav} routeState={activeState} />;
    }

    switch (activeRoute) {
      case "/":
      case "/home":
      case "/home-preview":
      case "/live-tv":
      case "/watch-preview":
        return (
          <LiveTV
            currentChannel={activeChannel}
            onSelectChannel={(ch) => {
              setCurrentChannel(ch);
            }}
            channels={channels}
            onOpenCustomStreamModal={() => setIsCustomStreamModalOpen(true)}
            searchQuery={activeSearchQuery}
            onSearchChange={onActiveSearchChange}
            navigate={activeNav}
            onUpdateChannel={handleUpdateChannel}
            onRemoveChannel={handleRemoveChannel}
            onAddChannel={handleAddCustomChannel}
            routeState={activeState}
          />
        );

      case "/test":
        return (
          <TestChannels
            currentChannel={activeChannel}
            onSelectChannel={setCurrentChannel}
            channels={channels}
            onOpenCustomStreamModal={() => setIsCustomStreamModalOpen(true)}
            searchQuery={activeSearchQuery}
            onSearchChange={onActiveSearchChange}
            navigate={activeNav}
            routeState={activeState}
          />
        );

      case "/channels":
        return (
          <Channels
            channels={channels}
            onSelectChannel={setCurrentChannel}
            navigate={activeNav}
            onOpenCustomStreamModal={() => setIsCustomStreamModalOpen(true)}
            searchQuery={activeSearchQuery}
            onSearchChange={onActiveSearchChange}
            routeState={activeState}
          />
        );

      case "/favorites":
        return (
          <Favorites
            channels={channels}
            onSelectChannel={setCurrentChannel}
            navigate={activeNav}
            searchQuery={activeSearchQuery}
            onSearchChange={onActiveSearchChange}
            routeState={activeState}
          />
        );

      case "/about":
        return <About navigate={activeNav} routeState={activeState} />;

      case "/auth":
        return <Auth navigate={activeNav} />;

      case "/reset-password":
        return <ResetPassword navigate={activeNav} />;

      case "/feedback":
        return <Feedback navigate={activeNav} routeState={activeState} />;

      case "/winui-3":
        return <WinUI3 navigate={activeNav} routeState={activeState} />;

      case "/settings":
        return <SystemSettings navigate={activeNav} routeState={activeState} />;

      case "/search":
        return (
          <ImmersiveSearch
            navigate={activeNav}
            onSelectChannel={setCurrentChannel}
            onClose={() => {
              const target =
                previousRouteRef.current && previousRouteRef.current !== "/search"
                  ? previousRouteRef.current
                  : "/";
              activeNav(target);
            }}
          />
        );

      case "/notes":
      case "/write":
      case "/present":
      case "/table":
        return <MacNotes navigate={activeNav} routeState={activeState} />;

      case "/photos":
        return (
          <Photos navigate={activeNav} searchQuery={activeSearchQuery} routeState={activeState} />
        );

      case "/gallery":
        return (
          <Gallery navigate={activeNav} searchQuery={activeSearchQuery} routeState={activeState} />
        );

      case "/draws":
        return <Draws navigate={activeNav} />;

      case "/screenbug":
      case "/screenbox":
      case "/vlc":
        return <VLC navigate={activeNav} routeState={activeState} />;

      case "/camera":
        return <Camera navigate={activeNav} />;

      case "/craftmine":
        return <Craftmine />;

      case "/photopea":
        return <Photopea />;

      case "/vtvgo":
        return <VTVgo />;

      case "/wikipedia":
        return <Wikipedia />;

      case "/notepad":
      case "/slateboard":
        return <MacNotes navigate={activeNav} routeState={activeState} />;

      case "/html-writer":
        return <HtmlWriter navigate={activeNav} routeState={activeState} />;

      case "/pc-settings":
        return <SystemSettings navigate={activeNav} routeState={activeState} />;

      case "/file-explorer":
      case "/flower":
      case "/searcher":
        return <FlowerExplorer navigate={activeNav} routeState={activeState} />;

      case "/calculator":
        return <Calculator navigate={activeNav} />;

      case "/weather":
        return <Weather navigate={activeNav} />;

      case "/clock":
        return <Clock navigate={activeNav} routeState={activeState} />;

      case "/sound-memos":
        return <SoundMemos navigate={activeNav} routeState={activeState} />;

      case "/project-odion":
      case "/system-preferences":
      case "/system-settings":
        return <SystemSettings navigate={activeNav} routeState={activeState} />;

      case "/task-manager":
      case "/activity-monitor":
        return <ActivityMonitor navigate={activeNav} routeState={activeState} />;

      case "/console-direct":
      case "/direct-command":
      case "/terminal":
      case "/cmd":
        return <ConsoleDirect navigate={activeNav} onClose={onCloseWindow} />;

      case "/sodver":
        return <Sodver navigate={activeNav} onClose={onCloseWindow || (() => activeNav("/"))} />;

      case "/add-widgets":
        return <AddWidgets navigate={activeNav} onClose={onCloseWindow} />;

      default:
        return (
          <LiveTV
            currentChannel={activeChannel}
            onSelectChannel={(ch) => {
              setCurrentChannel(ch);
            }}
            channels={channels}
            onOpenCustomStreamModal={() => setIsCustomStreamModalOpen(true)}
            searchQuery={activeSearchQuery}
            onSearchChange={onActiveSearchChange}
            navigate={activeNav}
            onUpdateChannel={handleUpdateChannel}
            onRemoveChannel={handleRemoveChannel}
            onAddChannel={handleAddCustomChannel}
            routeState={activeState}
          />
        );
    }
  };

  const isOfficeRoute = currentRoute.startsWith("/notes") || currentRoute === "/write";

  if (isPoweredOff) {
    return (
      <div
        id="windows-powered-off-screen"
        data-testid="windows-powered-off-screen"
        className="fixed inset-0 z-[100002] bg-black text-black select-none cursor-none"
        style={{ backgroundColor: "#000000" }}
        aria-label="System powered off"
      />
    );
  }

  if (!isSplashFinished) {
    return (
      <>
        {!isBootVideoFinished && settings.animatedBootScreen ? (
          <AnimatedBootScreen onFinish={() => setIsBootVideoFinished(true)} />
        ) : (
          <WindowsBootScreen
            key={bootRunId}
            bootDurationMs={5000}
            blankDurationMs={3000}
            ringSize={28}
            onFinish={handleBootFinish}
          />
        )}
      </>
    );
  }

  if (isOobeOpen) {
    return (
      <NativeKeyboardProvider>
        <SparkleOOBE
          key={`sparkle-oobe-${oobeKey}`}
          isOpen={isOobeOpen}
          onComplete={() => {
            setIsOobeOpen(false);
            setIsSplashFinished(true);
          }}
          navigate={navigate}
        />
        <NativeKeyboard />
        <GlobalToast />
      </NativeKeyboardProvider>
    );
  }

  return (
    <NativeKeyboardProvider>
      <NotesProvider>
        <div
          data-immersive-sidebar={settings.immersiveSidebar}
          data-sidebar-position={settings.sidebarPosition}
          className={`min-h-screen ${
            isWindowsMode
              ? "bg-transparent"
              : settings.superDarkMode
                ? "bg-black"
                : "bg-[#f9f9f9] dark:bg-[#1b1f24]"
          } text-[#111827] dark:text-[#E0E0E6] flex font-sans selection:bg-[#d946ef] selection:text-white dark:selection:bg-[#ff2d92] dark:selection:text-white relative`}
        >
          {/* Fixed atmospheric cosmic / Windows Mode OOBE wallpaper background */}
          <div
            id="fixed-app-background-solid"
            className={`fixed inset-0 pointer-events-none ${
              isWindowsMode ? "z-0" : "-z-50"
            } ${settings.superDarkMode && !isWindowsMode ? "!bg-black" : ""}`}
            style={
              isWindowsMode
                ? {
                    backgroundImage: `url('${resolveDesktopWallpaper(settings).image}')`,
                    backgroundSize: "cover",
                    backgroundPosition: "center",
                    backgroundRepeat: "no-repeat",
                    backgroundColor: "#16161a",
                    transition: "background-image 0.5s ease",
                  }
                : undefined
            }
            aria-hidden="true"
          >
            {isWindowsMode && isDreamSceneActive && dreamScene.record?.objectUrl && (
              <video
                ref={dreamSceneVideoRef}
                id="dreamscene-desktop-video"
                src={dreamScene.record.objectUrl}
                autoPlay={!settings.dreamScenePaused}
                loop
                muted
                playsInline
                className="w-full h-full object-cover"
              />
            )}
          </div>

          {!isWindowsMode && isInkCanvasEditor && !isInkCanvasChromeVisible && (
            <>
              <div
                onMouseEnter={() => setIsInkCanvasChromeVisible(true)}
                className="fixed left-0 top-0 bottom-0 w-3 z-[200]"
              />
              <div
                onMouseEnter={() => setIsInkCanvasChromeVisible(true)}
                className="fixed left-0 top-0 right-0 h-3 z-[200]"
              />
              <div
                onMouseEnter={() => setIsInkCanvasChromeVisible(true)}
                className="fixed left-0 bottom-0 right-0 h-3 z-[200]"
              />
            </>
          )}

          {/* Sidebar Navigation (Desktop + Mobile Drawer) - completely hidden in Windows Mode */}
          {!isWindowsMode &&
            (settings.navigationMode === "sidebar" ||
              isMobileSidebarOpen ||
              mobileDragOffset !== null) &&
            (!isInkCanvasEditor || isInkCanvasChromeVisible) &&
            !isGalleryViewerOpen && (
              <Sidebar
                currentRoute={currentRoute}
                navigate={isWindowsMode ? openOrFocusAppWindow : navigate}
                onOpenSearch={handleOpenSearch}
                onSelectChannel={setCurrentChannel}
                isCollapsed={isSidebarCollapsed}
                onToggleCollapse={toggleSidebarCollapse}
                isMobileOpen={isMobileSidebarOpen}
                mobileDragOffset={mobileDragOffset}
                onCloseMobile={() => setIsMobileSidebarOpen(false)}
                channels={channels}
                currentChannel={currentChannel}
                onOpenHelp={() => setIsHelpModalOpen(true)}
                onOpenDiscord={() => setIsWelcomeModalOpen(true)}
                onOpenFindWords={() => setIsFindWordsOpen(true)}
                onOpenAddStream={() => setIsAddStreamOpen(true)}
                onImportChannels={handleImportPlaylist}
                onOpenNotifications={() => setIsUnderConstructionOpen(true)}
                fontSize={articleFontSize}
                onChangeFontSize={handleFontSizeChange}
                onOpenUpdate={() => setIsUpdating(true)}
                onOpenOfficeTool={handleOpenOfficeTool}
                isSplashFinished={isSplashFinished}
                tabSearchQuery={currentTabSearchQuery}
                onTabSearchChange={handleTabSearchChange}
              />
            )}

          {/* Main App Container */}
          <div
            style={
              isWindowsMode
                ? isMobileMode
                  ? {
                      paddingTop: `${MOBILE_TOP_BAR_HEIGHT_PX}px`,
                      paddingBottom: `${MOBILE_TASKBAR_HEIGHT_PX}px`,
                    }
                  : {
                      paddingBottom:
                        taskbarLocation === "bottom" ? `${effectiveTaskbarThickness}px` : undefined,
                      paddingTop:
                        effectiveMenuBarHeight +
                          (taskbarLocation === "top" ? effectiveTaskbarThickness : 0) >
                        0
                          ? `${effectiveMenuBarHeight + (taskbarLocation === "top" ? effectiveTaskbarThickness : 0)}px`
                          : undefined,
                      paddingLeft:
                        taskbarLocation === "left" ? `${effectiveTaskbarThickness}px` : undefined,
                      paddingRight:
                        taskbarLocation === "right" ? `${effectiveTaskbarThickness}px` : undefined,
                    }
                : undefined
            }
            className={`flex-1 flex flex-col min-w-0 ${
              !isWindowsMode &&
              (currentRoute === "/file-explorer" ||
                currentRoute.startsWith("/file-explorer/") ||
                currentRoute === "/flower" ||
                currentRoute.startsWith("/flower/") ||
                currentRoute === "/photos" ||
                currentRoute.startsWith("/photos/") ||
                currentRoute === "/feedback" ||
                currentRoute.startsWith("/feedback/") ||
                currentRoute === "/clock" ||
                currentRoute.startsWith("/clock/") ||
                currentRoute === "/sound-memos" ||
                currentRoute.startsWith("/sound-memos/") ||
                currentRoute === "/project-odion" ||
                currentRoute.startsWith("/project-odion/") ||
                currentRoute === "/pc-settings" ||
                currentRoute.startsWith("/pc-settings/") ||
                currentRoute === "/settings" ||
                currentRoute.startsWith("/settings/") ||
                currentRoute === "/system-preferences" ||
                currentRoute.startsWith("/system-preferences/") ||
                currentRoute === "/system-settings" ||
                currentRoute.startsWith("/system-settings/") ||
                currentRoute === "/task-manager" ||
                currentRoute.startsWith("/task-manager/") ||
                currentRoute === "/activity-monitor" ||
                currentRoute.startsWith("/activity-monitor/") ||
                currentRoute === "/console-direct" ||
                currentRoute.startsWith("/console-direct/") ||
                currentRoute === "/direct-command" ||
                currentRoute.startsWith("/direct-command/") ||
                currentRoute === "/terminal" ||
                currentRoute.startsWith("/terminal/") ||
                currentRoute === "/cmd" ||
                currentRoute.startsWith("/cmd/"))
                ? "h-screen overflow-hidden"
                : "min-h-screen"
            } transition-[padding] duration-[160ms] ease-[cubic-bezier(0.34,1.45,0.64,1)] ${
              isWindowsMode ? "relative z-[1] !bg-transparent" : "bg-[#f3f3f3] dark:bg-[#1b1f24]"
            } ${
              isWindowsMode
                ? "md:pl-0 md:pr-0"
                : isInkCanvasEditor || isGalleryViewerOpen
                  ? "md:pl-0 md:pr-0 pb-0"
                  : settings.navigationMode === "topbar"
                    ? "md:pl-0 md:pr-0 pb-10"
                    : !settings.dockToSidebar || settings.navigationMode !== "sidebar"
                      ? "md:pl-0 md:pr-0 pb-20"
                      : settings.sidebarPosition === "right"
                        ? isEffectiveCollapsed
                          ? "md:pr-[48px]"
                          : "md:pr-[260px]"
                        : isEffectiveCollapsed
                          ? "md:pl-[48px]"
                          : "md:pl-[260px]"
            }`}
          >
            {isWindowsMode ? (
              /* Windows Mode Desktop Workspace with Floating / Resizable Windows */
              <main
                onMouseDown={() => {
                  setIsStartMenuOpen(false);
                  setDesktopContextMenu(null);
                }}
                onContextMenu={(e) => {
                  if ((e.target as HTMLElement).closest("[data-window-frame]")) return;
                  e.preventDefault();
                  e.stopPropagation();
                  setIsStartMenuOpen(false);
                  setDesktopContextMenu({ x: e.clientX, y: e.clientY });
                }}
                style={{
                  height: isMobileMode
                    ? `calc(100vh - ${MOBILE_TOP_BAR_HEIGHT_PX + MOBILE_TASKBAR_HEIGHT_PX}px)`
                    : `calc(100vh - ${effectiveMenuBarHeight + (isVerticalTaskbar ? 0 : effectiveTaskbarThickness)}px)`,
                }}
                className={`windows-desktop-workspace relative z-[1] flex-1 w-full overflow-hidden !bg-transparent transition-opacity duration-150 ${
                  isDesktopRefreshing ? "opacity-70" : "opacity-100"
                }`}
              >
                {/* Desktop-only Insider Evaluation Watermark (always visible in SodiumOS Mode, behind all windows & UIs) */}
                {isSplashFinished && <EvaluationWatermark isTaskbarFloating={isTaskbarFloating} />}
                {isSplashFinished && (
                  <DesktopIconsLayer
                    viewSize={desktopViewSize}
                    sortBy={desktopSortBy}
                    autoArrange={desktopAutoArrange}
                    snapToGrid={desktopSnapToGrid}
                    taskbarLocation={taskbarLocation}
                    taskbarThickness={effectiveTaskbarThickness}
                    isTaskbarFloating={isTaskbarFloating}
                    onLaunchRoute={(r, st) => openNewAppWindow(r, st)}
                    onSelectChannel={setCurrentChannel}
                    channels={channels}
                    onClearMenus={() => {
                      setIsStartMenuOpen(false);
                      setDesktopContextMenu(null);
                    }}
                  />
                )}
                {isSplashFinished && !isMobileMode && (
                  <DesktopWidgetsLayer
                    onLaunchRoute={(r, st) => openNewAppWindow(r, st)}
                    onClearMenus={() => {
                      setIsStartMenuOpen(false);
                      setDesktopContextMenu(null);
                    }}
                  />
                )}
                <AnimatePresence>
                  {tabs.map((tab) => {
                    const ws = windowStates[tab.id];
                    if (!ws) return null;
                    const tabDesktopId = tab.desktopId || fallbackDesktopId;
                    const isOnActiveDesktop = tabDesktopId === activeDesktopId;
                    const activeDeskTabs = tabs.filter(
                      (t) => (t.desktopId || fallbackDesktopId) === activeDesktopId,
                    );
                    const effectiveMobileId = activeDeskTabs.some((t) => t.id === activeTabId)
                      ? activeTabId
                      : activeDeskTabs[0]?.id || "";
                    const isHiddenOnDesktop =
                      !isOnActiveDesktop || (isMobileMode && tab.id !== effectiveMobileId);
                    const winBaseRoute = tab.route.includes("?")
                      ? tab.route.split("?")[0]
                      : tab.route;
                    const winChannel = tab.channelId
                      ? channels.find((c) => c.id === tab.channelId) || currentChannel
                      : currentChannel;
                    const winLowerRoute = winBaseRoute.toLowerCase();
                    const isSubAppSettings =
                      (tab.routeState as { appSection?: string } | undefined)?.appSection ===
                        "settings" &&
                      !winLowerRoute.startsWith("/project-odion") &&
                      !winLowerRoute.startsWith("/system-settings") &&
                      !winLowerRoute.startsWith("/system-preferences");
                    const winSearchPlaceholder = isSubAppSettings
                      ? undefined
                      : winLowerRoute === "/live-tv" || winLowerRoute === "/watch-preview"
                        ? "Search Watch"
                        : winLowerRoute === "/channels"
                          ? "Search Channels"
                          : winLowerRoute === "/favorites"
                            ? "Search Favorites"
                            : winLowerRoute === "/test"
                              ? "Search Insider Flags"
                              : winLowerRoute === "/gallery" ||
                                  winLowerRoute.startsWith("/gallery/")
                                ? "Search for photos or files"
                                : winLowerRoute === "/" ||
                                    winLowerRoute === "/home" ||
                                    winLowerRoute === "/home-preview"
                                  ? "Search Sodium guide"
                                  : undefined;
                    return (
                      <WindowFrame
                        key={tab.id}
                        tab={tab}
                        windowState={ws}
                        isActive={!isHiddenOnDesktop && tab.id === activeTabId && !ws.isMinimized}
                        sidebarOffset={0}
                        isRightSidebar={false}
                        isTaskbarFloating={isTaskbarFloating}
                        isHiddenOnDesktop={isHiddenOnDesktop}
                        isTaskViewOpen={isTaskViewOpen}
                        canGoBack={(tab.history?.length || 0) > 1}
                        onGoBack={() => handleWindowGoBack(tab.id)}
                        onFocus={() => focusWindow(tab.id)}
                        onClose={() => handleCloseTab(tab.id)}
                        onMinimize={() => handleMinimizeWindow(tab.id)}
                        onToggleMaximize={() => handleToggleMaximizeWindow(tab.id)}
                        onUpdateBounds={(bounds) => handleUpdateWindowBounds(tab.id, bounds)}
                        renderWindowSidebar={({
                          isCompactWindow,
                          isDrawerOpen,
                          onCloseDrawer,
                          isCollapsed,
                          onToggleCollapse,
                        }) => (
                          <WindowAppSidebar
                            currentRoute={winBaseRoute}
                            routeState={tab.routeState}
                            appTitle={tab.title}
                            navigate={(p, s) => navigateInWindow(tab.id, p, s)}
                            canGoBack={(tab.history?.length || 0) > 1}
                            onGoBack={() => handleWindowGoBack(tab.id)}
                            isCompactWindow={isCompactWindow}
                            isCollapsed={isCollapsed}
                            onToggleCollapse={onToggleCollapse}
                            isMobileOpen={isDrawerOpen}
                            onCloseMobile={onCloseDrawer}
                            channels={channels}
                            searchQuery={tabSearchQueries[winBaseRoute] || ""}
                            searchPlaceholder={winSearchPlaceholder}
                            onSearchChange={(q) =>
                              setTabSearchQueries((prev) => ({
                                ...prev,
                                [winBaseRoute]: q,
                              }))
                            }
                          />
                        )}
                        renderBody={() => (
                          <ScreenErrorBoundary resetKey={winBaseRoute}>
                            <React.Suspense fallback={null}>
                              {renderContent(
                                winBaseRoute,
                                tab.routeState,
                                (p, s) => navigateInWindow(tab.id, p, s),
                                winChannel,
                                () => handleCloseTab(tab.id),
                              )}
                            </React.Suspense>
                          </ScreenErrorBoundary>
                        )}
                      />
                    );
                  })}
                </AnimatePresence>
              </main>
            ) : (
              <>
                {/* TopBar Header - hidden on an Ink Canvas sheet until the top edge is hovered or when Gallery media viewer is open */}
                {(!isInkCanvasEditor || isInkCanvasChromeVisible) && !isGalleryViewerOpen && (
                  <TopBar
                    currentRoute={currentRoute}
                    navigate={navigate}
                    tabSearchQuery={currentTabSearchQuery}
                    onTabSearchChange={handleTabSearchChange}
                    onOpenSearch={handleOpenSearch}
                    onOpenMobileMenu={() => setIsMobileSidebarOpen(true)}
                    currentChannel={currentChannel}
                    channels={channels}
                    onSelectChannel={setCurrentChannel}
                    onOpenHelp={() => setIsHelpModalOpen(true)}
                    onOpenDiscord={() => setIsWelcomeModalOpen(true)}
                    onOpenFindWords={() => {
                      setIsFindWordsOpen(true);
                    }}
                    onOpenAddStream={() => setIsAddStreamOpen(true)}
                    onImportChannels={handleImportPlaylist}
                    onOpenNotifications={() => setIsUnderConstructionOpen(true)}
                    fontSize={articleFontSize}
                    onChangeFontSize={handleFontSizeChange}
                    showUnsavedTooltip={showUnsavedTooltip}
                    onDismissUnsavedTooltip={() => setShowUnsavedTooltip(false)}
                    tabs={tabs}
                    activeTabId={activeTabId}
                    onSelectTab={handleSelectTab}
                    onCreateTab={() => handleCreateTab("/")}
                    onCloseTab={handleCloseTab}
                    onDuplicateTab={handleDuplicateTab}
                    onCloseOtherTabs={handleCloseOtherTabs}
                    onReorderTabs={handleReorderTabs}
                  />
                )}

                {/* Dynamic Page Content with slide transition between tab pages like touch keyboard (no splash screen) */}
                <main
                  className={`main-tab-page relative flex-1 w-full mx-auto rounded-tl-none md:rounded-tl-[10px] rounded-tr-none rounded-br-none rounded-bl-none overflow-hidden bg-[#f9f9f9] dark:bg-[#282c31] ${
                    currentRoute === "/" ||
                    currentRoute === "/home" ||
                    isOfficeRoute ||
                    currentRoute === "/craftmine" ||
                    currentRoute === "/photopea" ||
                    currentRoute === "/vtvgo" ||
                    currentRoute === "/wikipedia" ||
                    currentRoute === "/vlc" ||
                    currentRoute === "/screenbox" ||
                    currentRoute === "/screenbug" ||
                    currentRoute === "/photos" ||
                    currentRoute.startsWith("/photos/") ||
                    currentRoute === "/feedback" ||
                    currentRoute.startsWith("/feedback/") ||
                    currentRoute === "/gallery" ||
                    currentRoute === "/draws" ||
                    currentRoute.startsWith("/draws/") ||
                    currentRoute === "/camera" ||
                    currentRoute === "/calculator" ||
                    currentRoute.startsWith("/calculator/") ||
                    currentRoute === "/sodver" ||
                    currentRoute.startsWith("/sodver/") ||
                    currentRoute === "/weather" ||
                    currentRoute.startsWith("/weather/") ||
                    currentRoute === "/clock" ||
                    currentRoute.startsWith("/clock/") ||
                    currentRoute === "/sound-memos" ||
                    currentRoute.startsWith("/sound-memos/") ||
                    currentRoute === "/project-odion" ||
                    currentRoute.startsWith("/project-odion/") ||
                    currentRoute === "/pc-settings" ||
                    currentRoute.startsWith("/pc-settings/") ||
                    currentRoute === "/settings" ||
                    currentRoute.startsWith("/settings/") ||
                    currentRoute === "/system-preferences" ||
                    currentRoute.startsWith("/system-preferences/") ||
                    currentRoute === "/system-settings" ||
                    currentRoute.startsWith("/system-settings/") ||
                    currentRoute === "/task-manager" ||
                    currentRoute.startsWith("/task-manager/") ||
                    currentRoute === "/activity-monitor" ||
                    currentRoute.startsWith("/activity-monitor/") ||
                    currentRoute === "/console-direct" ||
                    currentRoute.startsWith("/console-direct/") ||
                    currentRoute === "/direct-command" ||
                    currentRoute.startsWith("/direct-command/") ||
                    currentRoute === "/terminal" ||
                    currentRoute.startsWith("/terminal/") ||
                    currentRoute === "/cmd" ||
                    currentRoute.startsWith("/cmd/") ||
                    currentRoute === "/notepad" ||
                    currentRoute.startsWith("/notepad/") ||
                    currentRoute === "/html-writer" ||
                    currentRoute.startsWith("/html-writer/") ||
                    currentRoute === "/file-explorer" ||
                    currentRoute.startsWith("/file-explorer/") ||
                    currentRoute === "/flower" ||
                    currentRoute.startsWith("/flower/") ||
                    currentRoute === "/add-widgets" ||
                    currentRoute.startsWith("/add-widgets/")
                      ? "p-0 max-w-none pt-0"
                      : "px-4 sm:px-6 md:px-8 py-5 max-w-7xl"
                  } ${
                    settings.navigationMode === "floaty" && !isOfficeRoute ? "pb-28 sm:pb-32" : ""
                  }`}
                >
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.div
                      key={currentRoute}
                      initial={{ opacity: 0, x: 40 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -40 }}
                      transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                      className="tab-page-slide-wrapper w-full h-full rounded-tl-none md:rounded-tl-[10px] rounded-tr-none rounded-br-none rounded-bl-none overflow-hidden"
                    >
                      <ScreenErrorBoundary resetKey={currentRoute}>
                        <React.Suspense fallback={null}>{renderContent()}</React.Suspense>
                      </ScreenErrorBoundary>
                    </motion.div>
                  </AnimatePresence>
                </main>
              </>
            )}
          </div>

          {/* Windows 11 Start Menu & Bottom Taskbar when Windows Mode is active */}
          {isWindowsMode && (
            <>
              <WindowsStartMenu
                isOpen={isStartMenuOpen}
                onClose={() => setIsStartMenuOpen(false)}
                onLaunchRoute={(r, st) => openNewAppWindow(r, st)}
                channels={channels}
                onSelectChannel={setCurrentChannel}
                onRestartOobe={handleRestartOobe}
                onShutdownSystem={handleShutdownSystem}
                onRestartSystem={handleRestartSystem}
                onLockScreen={() => {
                  setIsStartMenuOpen(false);
                  setIsLockScreenOpen(true);
                }}
                onOpenDirectCommand={() => {
                  setIsStartMenuOpen(false);
                  openOrFocusAppWindow("/console-direct");
                }}
                isTaskbarFloating={isTaskbarFloating}
              />
              <WindowsTaskbar
                tabs={tabs}
                activeTabId={activeTabId}
                windowStates={windowStates}
                isDesktopRevealed={!isLockScreenOpen && !isOobeOpen && isSplashFinished}
                isStartMenuOpen={isStartMenuOpen}
                onToggleStartMenu={() => {
                  setIsStartMenuOpen((prev) => !prev);
                }}
                onCloseStartMenu={() => setIsStartMenuOpen(false)}
                isDirectCommandOpen={tabs.some(
                  (t) =>
                    getAppGroup(t.route) === "console-direct" && !windowStates[t.id]?.isMinimized,
                )}
                onToggleDirectCommand={() => {
                  setIsStartMenuOpen(false);
                  openOrFocusAppWindow("/console-direct");
                }}
                onCloseDirectCommand={() => {}}
                onTaskbarWindowClick={handleTaskbarWindowClick}
                onFocusWindow={focusWindow}
                onLaunchRoute={(r, st) => openOrFocusAppWindow(r, st)}
                onLaunchNewWindow={(r) => openNewAppWindow(r)}
                onCreateNewWindow={(r) => handleCreateTab(r || "/")}
                onCloseWindow={handleCloseTab}
                onCloseAllWindows={handleCloseAllWindows}
                onMinimizeWindow={handleMinimizeWindow}
                onToggleMaximizeWindow={handleToggleMaximizeWindow}
                onDuplicateWindow={handleDuplicateTab}
                onShowDesktop={handleShowDesktop}
                onShutdownSystem={handleShutdownSystem}
                onRestartSystem={handleRestartSystem}
                onSleepSystem={() => {
                  setIsStartMenuOpen(false);
                  setIsSleepMode(true);
                }}
                onLockScreen={() => {
                  setIsStartMenuOpen(false);
                  setIsLockScreenOpen(true);
                }}
                virtualDesktops={virtualDesktops}
                activeDesktopId={activeDesktopId}
                onSwitchDesktop={handleSwitchDesktop}
                onCreateDesktop={handleCreateDesktop}
                onCloseDesktop={handleCloseDesktop}
                onRenameDesktop={handleRenameDesktop}
                onMoveWindowToDesktop={handleMoveWindowToDesktop}
                onTaskViewOpenChange={setIsTaskViewOpen}
                channels={channels}
                onSelectChannel={setCurrentChannel}
              />
              <AnimatePresence>
                {desktopContextMenu && (
                  <WindowsContextMenu
                    key={`desktop-ctx-${desktopContextMenu.x}-${desktopContextMenu.y}`}
                    x={desktopContextMenu.x}
                    y={desktopContextMenu.y}
                    ariaLabel="Desktop actions"
                    onClose={() => setDesktopContextMenu(null)}
                    items={[
                      ...(!isMobileMode
                        ? [
                            {
                              id: "desk-view",
                              label: "View",
                              icon: <LayoutGrid className="w-4 h-4" />,
                              submenu: [
                                {
                                  id: "desk-view-large",
                                  label: "Large icons",
                                  checked: desktopViewSize === "large",
                                  onSelect: () => {
                                    setDesktopViewSize("large");
                                    try {
                                      localStorage.setItem("sparkle_desktop_view_size", "large");
                                    } catch {}
                                  },
                                },
                                {
                                  id: "desk-view-medium",
                                  label: "Medium icons",
                                  checked: desktopViewSize === "medium",
                                  onSelect: () => {
                                    setDesktopViewSize("medium");
                                    try {
                                      localStorage.setItem("sparkle_desktop_view_size", "medium");
                                    } catch {}
                                  },
                                },
                                {
                                  id: "desk-view-small",
                                  label: "Small icons",
                                  checked: desktopViewSize === "small",
                                  onSelect: () => {
                                    setDesktopViewSize("small");
                                    try {
                                      localStorage.setItem("sparkle_desktop_view_size", "small");
                                    } catch {}
                                  },
                                },
                                { id: "desk-view-div-1", divider: true },
                                {
                                  id: "desk-view-auto-arrange",
                                  label: "Auto-arrange icons",
                                  checked: desktopAutoArrange,
                                  onSelect: () => {
                                    setDesktopAutoArrange((prev) => {
                                      const next = !prev;
                                      saveAutoArrange(next);
                                      return next;
                                    });
                                  },
                                },
                                {
                                  id: "desk-view-snap-grid",
                                  label: "Arrange icons to grid",
                                  checked: desktopSnapToGrid,
                                  onSelect: () => {
                                    setDesktopSnapToGrid((prev) => {
                                      const next = !prev;
                                      saveSnapToGrid(next);
                                      return next;
                                    });
                                  },
                                },
                              ],
                            },
                            {
                              id: "desk-sort-by",
                              label: "Sort by",
                              icon: <ArrowUpDown className="w-4 h-4" />,
                              submenu: [
                                {
                                  id: "desk-sort-name",
                                  label: "Name",
                                  checked: desktopSortBy === "name",
                                  onSelect: () => {
                                    setDesktopSortBy("name");
                                    try {
                                      localStorage.setItem("sparkle_desktop_sort_by", "name");
                                    } catch {}
                                  },
                                },
                                {
                                  id: "desk-sort-size",
                                  label: "Size",
                                  checked: desktopSortBy === "size",
                                  onSelect: () => {
                                    setDesktopSortBy("size");
                                    try {
                                      localStorage.setItem("sparkle_desktop_sort_by", "size");
                                    } catch {}
                                  },
                                },
                                {
                                  id: "desk-sort-type",
                                  label: "Item type",
                                  checked: desktopSortBy === "type",
                                  onSelect: () => {
                                    setDesktopSortBy("type");
                                    try {
                                      localStorage.setItem("sparkle_desktop_sort_by", "type");
                                    } catch {}
                                  },
                                },
                                {
                                  id: "desk-sort-modified",
                                  label: "Date modified",
                                  checked: desktopSortBy === "modified",
                                  onSelect: () => {
                                    setDesktopSortBy("modified");
                                    try {
                                      localStorage.setItem("sparkle_desktop_sort_by", "modified");
                                    } catch {}
                                  },
                                },
                              ],
                            },
                          ]
                        : []),
                      {
                        id: "desk-refresh",
                        label: "Refresh",
                        icon: <RefreshCw className="w-4 h-4" />,
                        onSelect: () => {
                          setIsDesktopRefreshing(true);
                          window.dispatchEvent(new CustomEvent("sparkle:desktop-refresh"));
                          setTimeout(() => setIsDesktopRefreshing(false), 140);
                        },
                      },
                      { id: "desk-div-1", divider: true },
                      {
                        id: "desk-new",
                        label: "New",
                        icon: <Plus className="w-4 h-4" />,
                        submenu: [
                          {
                            id: "desk-new-folder",
                            label: "New folder",
                            icon: <FolderPlus className="w-4 h-4" />,
                            onSelect: () => {
                              const rect = document
                                .querySelector(".windows-desktop-workspace")
                                ?.getBoundingClientRect();
                              const dropX = rect
                                ? desktopContextMenu.x - rect.left
                                : desktopContextMenu.x;
                              const dropY = rect
                                ? desktopContextMenu.y - rect.top
                                : desktopContextMenu.y;
                              const { created } = createDesktopFolder(
                                "New folder",
                                {
                                  workspaceWidth:
                                    rect?.width ||
                                    (typeof window !== "undefined" ? window.innerWidth : 1280),
                                  workspaceHeight:
                                    rect?.height ||
                                    (typeof window !== "undefined"
                                      ? Math.max(400, window.innerHeight - 64)
                                      : 720),
                                  viewSize: desktopViewSize,
                                  sortBy: desktopSortBy,
                                  autoArrange: desktopAutoArrange,
                                  snapToGrid: desktopSnapToGrid,
                                },
                                dropX,
                                dropY,
                              );
                              setTimeout(() => {
                                window.dispatchEvent(
                                  new CustomEvent("sodium:rename-desktop-icon", {
                                    detail: { id: created.id },
                                  }),
                                );
                              }, 25);
                              showAppToast(`Created "${created.name}" on Desktop`, {
                                appName: "Desktop",
                              });
                            },
                          },
                          { id: "desk-new-div-1", divider: true },
                          {
                            id: "desk-new-window",
                            label: "New window",
                            icon: <AppWindow className="w-4 h-4" />,
                            onSelect: () => openNewAppWindow("/flower"),
                          },
                          {
                            id: "desk-new-canvas",
                            label: "Ink Canvas",
                            icon: <Brush className="w-4 h-4" />,
                            onSelect: () => openNewAppWindow("/draws"),
                          },
                          {
                            id: "desk-new-notepad",
                            label: "New Note",
                            icon: <FileText className="w-4 h-4" />,
                            onSelect: () => openNewAppWindow("/notepad"),
                          },
                          {
                            id: "desk-new-html",
                            label: "HTML Document",
                            icon: <Code2 className="w-4 h-4" />,
                            onSelect: () => openNewAppWindow("/html-writer"),
                          },
                        ],
                      },
                      {
                        id: "desk-direct-command",
                        label: "Console Direct",
                        icon: <Terminal className="w-4 h-4" />,
                        onSelect: () => {
                          setIsStartMenuOpen(false);
                          openNewAppWindow("/console-direct");
                        },
                      },
                      { id: "desk-div-2", divider: true },
                      {
                        id: "desk-background",
                        label: "Desktop background",
                        icon: <Image className="w-4 h-4" />,
                        onSelect: () => {
                          openOrFocusAppWindow("/system-settings", { appSection: "appearance" });
                        },
                      },
                      ...(isDreamSceneActive
                        ? [
                            {
                              id: "desk-dreamscene-toggle",
                              label: settings.dreamScenePaused
                                ? "Play DreamScene"
                                : "Pause DreamScene",
                              icon: settings.dreamScenePaused ? (
                                <Play className="w-4 h-4" />
                              ) : (
                                <Pause className="w-4 h-4" />
                              ),
                              onSelect: () =>
                                updateSetting("dreamScenePaused", !settings.dreamScenePaused),
                            },
                          ]
                        : []),
                      {
                        id: "desk-personalize",
                        label: "Personalize",
                        icon: <Paintbrush className="w-4 h-4" />,
                        onSelect: () => {
                          openOrFocusAppWindow("/system-settings", { appSection: "appearance" });
                        },
                      },
                      ...(isMobileMode
                        ? [
                            { id: "desk-div-mobile-exit", divider: true },
                            {
                              id: "desk-exit-mobile-mode",
                              label: "Exit Mobile mode",
                              icon: <Monitor className="w-4 h-4" />,
                              onSelect: () => updateSetting("mobileMode", false),
                            },
                          ]
                        : []),
                    ]}
                  />
                )}
              </AnimatePresence>
            </>
          )}

          {/* Floaty bar navigation (Tab View) */}
          {!isWindowsMode && settings.navigationMode === "floaty" && !isGalleryViewerOpen && (
            <BottomDock
              currentRoute={currentRoute}
              navigate={navigate}
              currentChannel={currentChannel}
              channels={channels}
              onOpenSearch={handleOpenSearch}
              onOpenHelp={() => setIsHelpModalOpen(true)}
              onOpenDiscord={() => setIsWelcomeModalOpen(true)}
              onOpenFindWords={() => {
                setIsFindWordsOpen(true);
              }}
              onOpenAddStream={() => setIsAddStreamOpen(true)}
              onImportChannels={handleImportPlaylist}
              fontSize={articleFontSize}
              onChangeFontSize={handleFontSizeChange}
              searchQuery={currentTabSearchQuery}
              onSearchChange={handleTabSearchChange}
              onOpenSpotlight={() => setIsSpotlightOpen(true)}
              onOpenOfficeTool={handleOpenOfficeTool}
            />
          )}

          {/* Global Modals */}
          <SpotlightModal
            isOpen={isSpotlightOpen}
            onClose={() => setIsSpotlightOpen(false)}
            navigate={navigate}
            onSelectChannel={setCurrentChannel}
          />

          {/* Console Direct is now a standalone macOS-framed window app (/console-direct) */}

          {/* Unsaved Settings Confirmation Modal */}
          <UnsavedSettingsModal
            isOpen={isUnsavedSettingsModalOpen}
            onSave={handleSaveAndNavigate}
            onDiscard={handleDiscardAndNavigate}
            onCancel={handleCancelNavigate}
          />

          {/* Unsaved Note Confirmation Modal */}
          <UnsavedNoteModal
            isOpen={isUnsavedNoteModalOpen}
            noteTitle={unsavedNoteState?.noteTitle || "Untitled Note"}
            onSave={handleSaveNoteAndNavigate}
            onDiscard={handleDiscardNoteAndNavigate}
            onCancel={handleCancelNoteNavigate}
          />

          <CustomStreamModal
            isOpen={isCustomStreamModalOpen}
            onClose={() => setIsCustomStreamModalOpen(false)}
            onPlayCustomChannel={handlePlayCustomChannel}
            onImportPlaylist={handleImportPlaylist}
          />

          {/* Help Modal */}
          <HelpModal isOpen={isHelpModalOpen} onClose={() => setIsHelpModalOpen(false)} />

          {/* In-Article / Word Finder */}
          <FindWordsBar isOpen={isFindWordsOpen} onClose={() => setIsFindWordsOpen(false)} />

          {/* Quick Add Stream Modal Dialog (Tên luồng, Địa chỉ luồng) */}
          <AddStreamModal
            isOpen={isAddStreamOpen}
            onClose={() => setIsAddStreamOpen(false)}
            onAddStream={handlePlayCustomChannel}
          />

          {/* Startup / Refresh Welcome Modal */}
          <WelcomeModal isOpen={isWelcomeModalOpen} onClose={() => setIsWelcomeModalOpen(false)} />

          {/* Notifications / Under Construction Modal */}
          <UnderConstructionModal
            isOpen={isUnderConstructionOpen}
            onClose={() => setIsUnderConstructionOpen(false)}
          />

          {/* Floating Movable Sticky Note Widget */}
          {!isGalleryViewerOpen && (
            <StickyNoteWidget onNavigateNotes={() => navigate("/notepad")} />
          )}

          {/* Windows 11 Fluent In-App Custom Scroller Bar (only needed outside Windows Mode) */}
          {!isWindowsMode && (
            <AppScrollbar
              currentRoute={currentRoute}
              isGalleryViewerOpen={isGalleryViewerOpen}
              isTopBarVisible={
                (!isInkCanvasEditor || isInkCanvasChromeVisible) && !isGalleryViewerOpen
              }
            />
          )}

          {/* App Native Virtual Keyboard for Touch Devices */}
          <NativeKeyboard />

          {/* Screensight Floating Screen Text Detector */}
          <ScreensightOverlay
            isOpen={isScreensightOpen}
            onClose={() => setIsScreensightOpen(false)}
          />

          {/* Global Application Toast Notifications */}
          <GlobalToast />

          {/* Update Sodium Splash Screen (1 minute: 60s) */}
          {isUpdating && (
            <SplashScreen
              duration={60000}
              subtitle="Sodium needs an update - Working on it"
              onFinish={() => setIsUpdating(false)}
            />
          )}

          {/* Windows 11 Lock Screen & Sign-in Overlay */}
          <WindowsLockScreen
            isOpen={isLockScreenOpen}
            onUnlock={() => setIsLockScreenOpen(false)}
            onRestartSystem={handleRestartSystem}
            onNavigate={(route) => {
              setIsLockScreenOpen(false);
              if (isWindowsMode) {
                openOrFocusAppWindow(route);
              } else {
                navigate(route);
              }
            }}
            channels={channels}
          />

          {/* Night light & brightness screen overlays */}
          {displayOverlayState.nightLight && (
            <div
              aria-hidden="true"
              className="fixed inset-0 pointer-events-none z-[2147483645] transition-opacity duration-300"
              style={{ backgroundColor: "rgba(255, 148, 48, 0.16)", mixBlendMode: "multiply" }}
            />
          )}
          {displayOverlayState.brightness < 100 && (
            <div
              aria-hidden="true"
              className="fixed inset-0 pointer-events-none z-[2147483646] transition-opacity duration-150"
              style={{
                backgroundColor: `rgba(0, 0, 0, ${Math.min(0.65, Math.max(0, (100 - displayOverlayState.brightness) * 0.0068)).toFixed(3)})`,
              }}
            />
          )}

          <AnimatePresence>
            {isSleepMode && (
              <motion.div
                id="sodium-sleep-overlay"
                role="button"
                tabIndex={0}
                aria-label="Sleep mode — click or press any key to wake"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                onClick={() => setIsSleepMode(false)}
                onKeyDown={() => setIsSleepMode(false)}
                className="fixed inset-0 z-[2147483647] bg-black/82 backdrop-brightness-[0.35] cursor-pointer flex items-end justify-center pb-10 select-none"
              >
                <span className="text-[12px] font-medium tracking-wide text-white/35">
                  Click or press any key to wake
                </span>
              </motion.div>
            )}
          </AnimatePresence>

          {powerTransition && (
            <WindowsPowerTransitionScreen
              key={powerTransition}
              mode={powerTransition}
              statusDurationMs={5000}
              blankDurationMs={3000}
              onFinish={handlePowerTransitionFinish}
            />
          )}
        </div>
      </NotesProvider>
    </NativeKeyboardProvider>
  );
}
