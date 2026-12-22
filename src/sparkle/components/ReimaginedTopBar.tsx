import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "motion/react";
import { SearchSparkle24Regular } from "@fluentui/react-icons";
import {
  Activity,
  Battery8,
  Brush,
  Calculator,
  Check,
  EyeOff,
  FileText,
  FolderOpen,
  Info,
  Keyboard,
  Layers,
  Lock,
  Minus,
  Monitor,
  Moon,
  Paintbrush,
  Plane,
  Plus,
  Power,
  RefreshCw,
  Settings,
  Sparkles,
  Square,
  StickyNote,
  Sun,
  Terminal,
  User,
  Volume2,
  VolumeX,
  Wifi,
  X,
} from "@/sparkle/components/FluentRegularIcons";
import { REIMAGINED_TOP_BAR_HEIGHT_PX, type SystemSettings } from "../hooks/useSettings";
import { type AppTab } from "./SparkleTabBar";
import { type AppWindowState } from "./WindowFrame";
import { TaskbarWeatherIcon } from "./TaskbarWeatherIcons";
import { StartMenuRouteIcon } from "./StartAppIcons";
import { useAuthSession } from "../services/authSession";
import {
  formatCustomOsDateTime,
  loadOdionSettings,
  resolveAccountProfile,
  type OdionSettingsState,
} from "../services/odionStorage";
import {
  flyoutPanelClassName,
  flyoutPanelStyle,
  getContextMenuMotionProps,
} from "./FlyoutDropdown";
import { showAppToast } from "../utils/toast";

interface ReimaginedTopBarWeather {
  temp: number;
  condition: string;
  conditionLabel: string;
  weatherCode?: number;
  isDay?: boolean;
}

interface TopMenuItem {
  id: string;
  label?: string;
  shortcut?: string;
  icon?: React.ReactNode;
  checked?: boolean;
  disabled?: boolean;
  danger?: boolean;
  divider?: boolean;
  onSelect?: () => void;
}

type TopMenuKey = "file" | "edit" | "view" | "tools" | "window";

export interface ReimaginedTopBarProps {
  isDesktopRevealed: boolean;
  isLightMode: boolean;
  animateDock: boolean;
  animateDockFlyouts: boolean;
  settings: SystemSettings;
  updateSetting: <K extends keyof SystemSettings>(key: K, value: SystemSettings[K]) => void;
  desktopTabs: AppTab[];
  activeTabId: string;
  windowStates: Record<string, AppWindowState>;
  activeCityWeather: ReimaginedTopBarWeather;
  showTaskbarWidgets: boolean;
  showWidgetsDetails: boolean;
  isWidgetsOpen: boolean;
  isSearchOpen: boolean;
  isQuickSettingsOpen: boolean;
  isNotificationCenterOpen: boolean;
  isStickyVisible: boolean;
  pcQuickState: {
    airplaneMode: boolean;
    soundMuted: boolean;
  };
  pinnedTrayNode: React.ReactNode;
  onToggleWidgets: () => void;
  onWeatherMouseEnter: () => void;
  onWeatherMouseLeave: () => void;
  onToggleSearch: () => void;
  onToggleDirectCommand: () => void;
  onToggleQuickSettings: () => void;
  onToggleNotificationCenter: () => void;
  onOpenTaskView: () => void;
  onToggleSticky: () => void;
  onLaunchRoute: (route: string, state?: unknown) => void;
  onLaunchNewWindow: (route: string) => void;
  onFocusWindow: (tabId: string) => void;
  onMinimizeWindow: (tabId: string) => void;
  onToggleMaximizeWindow: (tabId: string) => void;
  onCloseWindow: (tabId: string) => void;
  onCloseAllWindows: () => void;
  onShowDesktop: () => void;
  onLockScreen?: () => void;
  onSleepSystem?: () => void;
  onRestartSystem?: () => void;
  onShutdownSystem?: () => void;
  onContextMenu: (e: React.MouseEvent) => void;
}

const ReimaginedMenuBarClock: React.FC<{
  ariaExpanded: boolean;
  onClick: () => void;
}> = React.memo(({ ariaExpanded, onClick }) => {
  const [clockPrefs, setClockPrefs] = useState<OdionSettingsState>(() => loadOdionSettings());
  const [clockLabel, setClockLabel] = useState(() => {
    const initial = loadOdionSettings();
    return formatCustomOsDateTime(initial, initial.topBarDateTimeFormat, new Date());
  });

  useEffect(() => {
    const syncPrefs = () => setClockPrefs(loadOdionSettings());
    window.addEventListener("sparkle:pc-settings-updated", syncPrefs);
    window.addEventListener("storage", syncPrefs);
    return () => {
      window.removeEventListener("sparkle:pc-settings-updated", syncPrefs);
      window.removeEventListener("storage", syncPrefs);
    };
  }, []);

  useEffect(() => {
    const updateClock = () => {
      setClockLabel(
        formatCustomOsDateTime(clockPrefs, clockPrefs.topBarDateTimeFormat, new Date()),
      );
    };
    updateClock();
    const timer = window.setInterval(updateClock, clockPrefs.showSecondsInClock ? 1000 : 5000);
    return () => window.clearInterval(timer);
  }, [clockPrefs]);

  return (
    <button
      id="btn-taskbar-clock-tray"
      type="button"
      aria-expanded={ariaExpanded}
      onClick={onClick}
      className="taskbar-press-btn h-[28px] px-2 rounded-[5px] flex items-center hover:bg-black/[0.06] dark:hover:bg-white/[0.10] transition-colors cursor-pointer border-none bg-transparent shrink-0"
    >
      <span className="text-[12px] font-medium tabular-nums whitespace-nowrap leading-none">
        {clockLabel}
      </span>
    </button>
  );
});

export const ReimaginedTopBar: React.FC<ReimaginedTopBarProps> = ({
  isDesktopRevealed,
  isLightMode,
  animateDock,
  animateDockFlyouts,
  settings,
  updateSetting,
  desktopTabs,
  activeTabId,
  windowStates,
  activeCityWeather,
  showTaskbarWidgets,
  showWidgetsDetails,
  isWidgetsOpen,
  isSearchOpen,
  isQuickSettingsOpen,
  isNotificationCenterOpen,
  isStickyVisible,
  pcQuickState,
  pinnedTrayNode,
  onToggleWidgets,
  onWeatherMouseEnter,
  onWeatherMouseLeave,
  onToggleSearch,
  onToggleDirectCommand,
  onToggleQuickSettings,
  onToggleNotificationCenter,
  onOpenTaskView,
  onToggleSticky,
  onLaunchRoute,
  onLaunchNewWindow,
  onFocusWindow,
  onMinimizeWindow,
  onToggleMaximizeWindow,
  onCloseWindow,
  onCloseAllWindows,
  onShowDesktop,
  onLockScreen,
  onSleepSystem,
  onRestartSystem,
  onShutdownSystem,
  onContextMenu,
}) => {
  const [isCenterMenuOpen, setIsCenterMenuOpen] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [activeMenuCategory, setActiveMenuCategory] = useState<TopMenuKey>("file");
  const centerMenuRef = useRef<HTMLDivElement | null>(null);
  const userMenuRef = useRef<HTMLDivElement | null>(null);
  const userMenuPortalRef = useRef<HTMLDivElement | null>(null);
  const [userMenuAnchor, setUserMenuAnchor] = useState<{ top: number; right: number }>({
    top: REIMAGINED_TOP_BAR_HEIGHT_PX + 4,
    right: 8,
  });
  const authSession = useAuthSession();
  const [odionProfile, setOdionProfile] = useState<OdionSettingsState>(() => loadOdionSettings());

  useEffect(() => {
    const syncProfile = () => setOdionProfile(loadOdionSettings());
    window.addEventListener("sparkle:pc-settings-updated", syncProfile);
    window.addEventListener("storage", syncProfile);
    return () => {
      window.removeEventListener("sparkle:pc-settings-updated", syncProfile);
      window.removeEventListener("storage", syncProfile);
    };
  }, []);

  const userProfile = useMemo(
    () => resolveAccountProfile(authSession, odionProfile),
    [authSession, odionProfile],
  );
  const userInitials = useMemo(() => {
    const parts = (userProfile.displayName || "User").trim().split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
    }
    return (parts[0]?.slice(0, 2) || "SU").toUpperCase();
  }, [userProfile.displayName]);

  const winuiDropdowns = settings.winUIDropdownMenus !== false;
  const animateContextualMenus =
    !settings.reduceAllMotion && settings.animateContextualMenus !== false;
  const isAutoHideMenuBar = Boolean(settings.autoHideMenuBar);
  const [isAutoHideRevealed, setIsAutoHideRevealed] = useState(false);
  const menuHideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const cancelMenuHideTimer = useCallback(() => {
    if (menuHideTimerRef.current) {
      clearTimeout(menuHideTimerRef.current);
      menuHideTimerRef.current = null;
    }
  }, []);

  const revealAutoHideMenuBar = useCallback(() => {
    cancelMenuHideTimer();
    setIsAutoHideRevealed(true);
  }, [cancelMenuHideTimer]);

  const scheduleAutoHideCollapse = useCallback(() => {
    cancelMenuHideTimer();
    menuHideTimerRef.current = setTimeout(() => {
      menuHideTimerRef.current = null;
      setIsAutoHideRevealed(false);
    }, 220);
  }, [cancelMenuHideTimer]);

  useEffect(() => {
    return () => {
      if (menuHideTimerRef.current) clearTimeout(menuHideTimerRef.current);
    };
  }, []);

  useEffect(() => {
    cancelMenuHideTimer();
    setIsAutoHideRevealed(false);
  }, [isAutoHideMenuBar, cancelMenuHideTimer]);

  useEffect(() => {
    if (!isAutoHideMenuBar || !isAutoHideRevealed) return;
    const handleDocMouseLeave = () => {
      scheduleAutoHideCollapse();
    };
    const handleWindowBlur = () => {
      cancelMenuHideTimer();
      setIsAutoHideRevealed(false);
    };
    document.addEventListener("mouseleave", handleDocMouseLeave);
    window.addEventListener("blur", handleWindowBlur);
    return () => {
      document.removeEventListener("mouseleave", handleDocMouseLeave);
      window.removeEventListener("blur", handleWindowBlur);
    };
  }, [isAutoHideMenuBar, isAutoHideRevealed, scheduleAutoHideCollapse, cancelMenuHideTimer]);

  const isEffectiveMenuBarVisible =
    !isAutoHideMenuBar ||
    isAutoHideRevealed ||
    isCenterMenuOpen ||
    isUserMenuOpen ||
    isSearchOpen ||
    isQuickSettingsOpen ||
    isNotificationCenterOpen ||
    isWidgetsOpen;
  const isBarVisible = isDesktopRevealed && isEffectiveMenuBarVisible;

  const menuWidgetsStyle = settings.menuBarWidgetsStyle || "details";
  const showMenuWidgets = menuWidgetsStyle !== "hide";
  const showMenuWidgetsDetails = menuWidgetsStyle === "details";
  const showMenuSearch = settings.menuBarSearch !== false;
  const showMenuAppTitle = settings.menuBarAppTitle !== false;
  const showMenuTrayIcons = settings.menuBarTrayIcons !== false;
  const showMenuDateTime = settings.menuBarDateTime !== false;
  const showMenuUserProfile = settings.menuBarUserProfile !== false;

  const activeTab = useMemo(() => {
    if (!activeTabId) return null;
    const match = desktopTabs.find((t) => t.id === activeTabId);
    if (!match) return null;
    if (windowStates[match.id]?.isMinimized) return null;
    return match;
  }, [desktopTabs, activeTabId, windowStates]);

  const activeAppTitle = activeTab?.title || "Desktop";

  useEffect(() => {
    if (!isCenterMenuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      const target = e.target as Node | null;
      if (centerMenuRef.current && target && !centerMenuRef.current.contains(target)) {
        setIsCenterMenuOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsCenterMenuOpen(false);
    };
    document.addEventListener("mousedown", handleOutside);
    window.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      window.removeEventListener("keydown", handleKey);
    };
  }, [isCenterMenuOpen]);

  useEffect(() => {
    if (!isUserMenuOpen) return;
    const syncUserMenuAnchor = () => {
      const rect = userMenuRef.current?.getBoundingClientRect();
      if (rect && typeof window !== "undefined") {
        setUserMenuAnchor({
          top: Math.max(REIMAGINED_TOP_BAR_HEIGHT_PX + 2, Math.round(rect.bottom + 4)),
          right: Math.max(8, Math.round(window.innerWidth - rect.right)),
        });
      }
    };
    syncUserMenuAnchor();
    const handleOutside = (e: MouseEvent) => {
      const target = e.target as Node | null;
      if (
        target &&
        !userMenuRef.current?.contains(target) &&
        !userMenuPortalRef.current?.contains(target)
      ) {
        setIsUserMenuOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsUserMenuOpen(false);
    };
    document.addEventListener("mousedown", handleOutside);
    window.addEventListener("keydown", handleKey);
    window.addEventListener("resize", syncUserMenuAnchor);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      window.removeEventListener("keydown", handleKey);
      window.removeEventListener("resize", syncUserMenuAnchor);
    };
  }, [isUserMenuOpen]);

  const runMenuAction = (fn?: () => void) => {
    setIsCenterMenuOpen(false);
    setIsUserMenuOpen(false);
    fn?.();
  };

  const triggerPowerAction = (action: "shutdown" | "restart" | "sleep" | "lock") => {
    setIsUserMenuOpen(false);
    setIsCenterMenuOpen(false);
    if (action === "shutdown" && onShutdownSystem) {
      onShutdownSystem();
      return;
    }
    if (action === "restart" && onRestartSystem) {
      onRestartSystem();
      return;
    }
    if (action === "sleep" && onSleepSystem) {
      onSleepSystem();
      return;
    }
    if (action === "lock" && onLockScreen) {
      onLockScreen();
      return;
    }
    window.dispatchEvent(new CustomEvent("vplay:power-action", { detail: { action } }));
  };

  const menuDefs = useMemo<Record<TopMenuKey, TopMenuItem[]>>(
    () => ({
      file: [
        {
          id: "file-explorer",
          label: "New Searcher Window",
          shortcut: "Ctrl+N",
          icon: <FolderOpen className="w-4 h-4" />,
          onSelect: () => onLaunchNewWindow("/flower"),
        },
        {
          id: "file-slateboard",
          label: "New Note",
          icon: <FileText className="w-4 h-4" />,
          onSelect: () => onLaunchNewWindow("/notepad"),
        },
        {
          id: "file-ink",
          label: "New Ink Canvas",
          icon: <Brush className="w-4 h-4" />,
          onSelect: () => onLaunchNewWindow("/draws"),
        },
        ...(activeTab
          ? [
              { id: "div-file-app", divider: true },
              {
                id: "app-new-win",
                label: `New ${activeAppTitle} Window`,
                icon: <Plus className="w-4 h-4" />,
                onSelect: () => onLaunchNewWindow(activeTab.route),
              },
            ]
          : []),
        { id: "div-file-1", divider: true },
        {
          id: "file-close-active",
          label: activeTab ? `Close ${activeAppTitle}` : "Close Window",
          shortcut: "Ctrl+W",
          disabled: !activeTab,
          onSelect: () => {
            if (activeTab) onCloseWindow(activeTab.id);
          },
        },
        {
          id: "file-close-all",
          label: "Close All Windows",
          disabled: desktopTabs.length === 0,
          danger: desktopTabs.length > 0,
          onSelect: onCloseAllWindows,
        },
      ],
      edit: [
        {
          id: "edit-cut",
          label: "Cut",
          shortcut: "Ctrl+X",
          onSelect: () => {
            try {
              document.execCommand("cut");
            } catch {}
          },
        },
        {
          id: "edit-copy",
          label: "Copy",
          shortcut: "Ctrl+C",
          onSelect: () => {
            try {
              document.execCommand("copy");
            } catch {}
          },
        },
        {
          id: "edit-paste",
          label: "Paste",
          shortcut: "Ctrl+V",
          onSelect: () => {
            try {
              document.execCommand("paste");
            } catch {}
          },
        },
        { id: "div-edit-1", divider: true },
        {
          id: "edit-sticky",
          label: isStickyVisible ? "Hide Sticky Note" : "Show Sticky Note",
          icon: <StickyNote className="w-4 h-4" />,
          checked: isStickyVisible,
          onSelect: onToggleSticky,
        },
        {
          id: "edit-keyboard",
          label: "Touch Keyboard",
          icon: <Keyboard className="w-4 h-4" />,
          checked: Boolean(settings.nativeKeyboard),
          onSelect: () => updateSetting("nativeKeyboard", !settings.nativeKeyboard),
        },
      ],
      view: [
        {
          id: "view-taskview",
          label: "Mission Controls & Desktops",
          icon: <Layers className="w-4 h-4" />,
          onSelect: onOpenTaskView,
        },
        {
          id: "view-widgets",
          label: isWidgetsOpen ? "Hide Widgets Board" : "Show Widgets Board",
          icon: <Sparkles className="w-4 h-4" />,
          checked: isWidgetsOpen,
          onSelect: onToggleWidgets,
        },
        {
          id: "view-show-desktop",
          label: "Show Desktop",
          icon: <Monitor className="w-4 h-4" />,
          onSelect: onShowDesktop,
        },
        { id: "div-view-1", divider: true },
        {
          id: "view-light",
          label: "Day Mode",
          icon: <Sun className="w-4 h-4" />,
          checked: isLightMode,
          onSelect: () => updateSetting("theme", "light"),
        },
        {
          id: "view-dark",
          label: "Night Mode",
          icon: <Moon className="w-4 h-4" />,
          checked: !isLightMode,
          onSelect: () => updateSetting("theme", "dark"),
        },
        { id: "div-view-2", divider: true },
        {
          id: "view-autohide",
          label: "Auto-hide Bottom Dockbar",
          icon: <EyeOff className="w-4 h-4" />,
          checked: Boolean(settings.autoHideTaskDock),
          onSelect: () => updateSetting("autoHideTaskDock", !settings.autoHideTaskDock),
        },
        {
          id: "view-mag",
          label: "Dockbar Magnification",
          checked: Boolean(settings.dockbarMagnification),
          onSelect: () => updateSetting("dockbarMagnification", !settings.dockbarMagnification),
        },
      ],
      tools: [
        {
          id: "tools-search",
          label: "Search Sodium",
          shortcut: "Ctrl+K",
          icon: <SearchSparkle24Regular className="fluent-ui-regular w-4 h-4" />,
          onSelect: onToggleSearch,
        },
        {
          id: "tools-direct-cmd",
          label: "Console Direct",
          icon: <Terminal className="w-4 h-4" />,
          onSelect: onToggleDirectCommand,
        },
        {
          id: "tools-prefs",
          label: "System Preferences...",
          shortcut: "Ctrl+,",
          icon: <Settings className="w-4 h-4" />,
          onSelect: () => onLaunchRoute("/system-settings"),
        },
        {
          id: "tools-personalize",
          label: "Personalization",
          icon: <Paintbrush className="w-4 h-4" />,
          onSelect: () => onLaunchRoute("/system-settings", { appSection: "appearance" }),
        },
        { id: "div-tools-1", divider: true },
        {
          id: "tools-calc",
          label: "Calculator",
          icon: <Calculator className="w-4 h-4" />,
          onSelect: () => onLaunchRoute("/calculator"),
        },
        {
          id: "tools-taskmgr",
          label: "Activity Monitor",
          icon: <Activity className="w-4 h-4" />,
          onSelect: () => onLaunchRoute("/activity-monitor"),
        },
        {
          id: "tools-about",
          label: "About Sodium",
          icon: <Info className="w-4 h-4" />,
          onSelect: () => onLaunchRoute("/sodver"),
        },
        { id: "div-tools-2", divider: true },
        {
          id: "tools-classic-dock",
          label: "Disable Reimagined Dockbar",
          onSelect: () => {
            updateSetting("reimaginedDockbar", false);
            showAppToast("Switched back to classic unified Dockbar", { appName: "Dockbar" });
          },
        },
      ],
      window: [
        {
          id: "win-min",
          label: "Minimize",
          disabled: !activeTab,
          icon: <Minus className="w-4 h-4" />,
          onSelect: () => {
            if (activeTab) onMinimizeWindow(activeTab.id);
          },
        },
        {
          id: "win-max",
          label:
            activeTab && windowStates[activeTab.id]?.isMaximized ? "Restore" : "Zoom / Maximize",
          disabled: !activeTab,
          icon: <Square className="w-4 h-4" />,
          onSelect: () => {
            if (activeTab) onToggleMaximizeWindow(activeTab.id);
          },
        },
        { id: "div-win-1", divider: true },
        ...(desktopTabs.length > 0
          ? desktopTabs.map((tab) => ({
              id: `win-tab-${tab.id}`,
              label: tab.title,
              checked: tab.id === activeTabId && !windowStates[tab.id]?.isMinimized,
              onSelect: () => onFocusWindow(tab.id),
            }))
          : [
              {
                id: "win-none",
                label: "No open windows",
                disabled: true,
              },
            ]),
        { id: "div-win-2", divider: true },
        {
          id: "win-lock",
          label: "Lock Screen",
          icon: <Lock className="w-4 h-4" />,
          onSelect: () => {
            if (onLockScreen) onLockScreen();
            else
              window.dispatchEvent(
                new CustomEvent("vplay:power-action", { detail: { action: "lock" } }),
              );
          },
        },
        {
          id: "win-restart",
          label: "Restart...",
          icon: <RefreshCw className="w-4 h-4" />,
          onSelect: () => {
            if (onRestartSystem) onRestartSystem();
            else
              window.dispatchEvent(
                new CustomEvent("vplay:power-action", { detail: { action: "restart" } }),
              );
          },
        },
        {
          id: "win-shutdown",
          label: "Shut Down...",
          icon: <Power className="w-4 h-4" />,
          danger: true,
          onSelect: () => {
            if (onShutdownSystem) onShutdownSystem();
            else
              window.dispatchEvent(
                new CustomEvent("vplay:power-action", { detail: { action: "shutdown" } }),
              );
          },
        },
      ],
    }),
    [
      activeTab,
      activeAppTitle,
      desktopTabs,
      activeTabId,
      windowStates,
      isStickyVisible,
      isWidgetsOpen,
      isLightMode,
      settings.nativeKeyboard,
      settings.autoHideTaskDock,
      settings.dockbarMagnification,
      onLaunchRoute,
      onLaunchNewWindow,
      onFocusWindow,
      onMinimizeWindow,
      onToggleMaximizeWindow,
      onCloseWindow,
      onCloseAllWindows,
      onShowDesktop,
      onOpenTaskView,
      onToggleWidgets,
      onToggleSearch,
      onToggleDirectCommand,
      onToggleSticky,
      onLockScreen,
      onRestartSystem,
      onShutdownSystem,
      updateSetting,
    ],
  );

  const menuCategories: Array<{ key: TopMenuKey; label: string }> = [
    { key: "file", label: "File" },
    { key: "edit", label: "Edit" },
    { key: "view", label: "View" },
    { key: "tools", label: "Tools" },
    { key: "window", label: "Window" },
  ];

  const activeMenuEntries = menuDefs[activeMenuCategory];

  const maximizedTitlebarBg = useMemo(() => {
    if (!isDesktopRevealed || settings.mobileMode) return null;
    const candidates = desktopTabs
      .map((tab) => ({ tab, ws: windowStates[tab.id] }))
      .filter((entry) => entry.ws && !entry.ws.isMinimized && entry.ws.isMaximized);
    if (candidates.length === 0) return null;

    // Prefer the highest zIndex visible maximized window (only when it is the active top window)
    const topVisible = desktopTabs
      .map((tab) => ({ tab, ws: windowStates[tab.id] }))
      .filter((entry) => entry.ws && !entry.ws.isMinimized)
      .sort((a, b) => (b.ws?.zIndex ?? 0) - (a.ws?.zIndex ?? 0))[0];

    if (!topVisible?.ws?.isMaximized) return null;
    const route = (topVisible.tab.route || "/").split(/[?#]/)[0].toLowerCase();

    if (
      route === "/notes" ||
      route.startsWith("/notes/") ||
      route === "/write" ||
      route === "/slateboard"
    ) {
      return isLightMode ? "#ffffff" : "#1c1c1e";
    }
    if (
      route === "/clock" ||
      route.startsWith("/clock/") ||
      route === "/photos" ||
      route.startsWith("/photos/")
    ) {
      return isLightMode ? "#f5f5f7" : "#1c1d22";
    }
    if (
      route === "/flower" ||
      route.startsWith("/flower/") ||
      route === "/file-explorer" ||
      route.startsWith("/file-explorer/") ||
      route === "/settings" ||
      route.startsWith("/settings/") ||
      route === "/system-settings" ||
      route.startsWith("/system-settings/") ||
      route === "/system-preferences" ||
      route === "/preferences" ||
      route === "/activity-monitor" ||
      route.startsWith("/activity-monitor/") ||
      route === "/task-manager" ||
      route.startsWith("/task-manager/") ||
      route === "/live-tv" ||
      route.startsWith("/live-tv/") ||
      route === "/watch" ||
      route.startsWith("/watch/") ||
      route === "/watch-preview" ||
      route.startsWith("/watch-preview/") ||
      route === "/channels" ||
      route.startsWith("/channels/") ||
      route === "/favorites" ||
      route.startsWith("/favorites/")
    ) {
      return isLightMode ? "#f6f6f7" : "#1e1f24";
    }
    if (route === "/calculator" || route.startsWith("/calculator/")) {
      return isLightMode ? "#f2f4f8" : "#1c1d21";
    }
    if (route === "/console-direct" || route.startsWith("/console-direct/")) {
      return isLightMode ? "#f5f5f7" : "#1e2127";
    }
    if (route === "/weather" || route.startsWith("/weather/")) {
      return isLightMode ? "#1c3354" : "#0b1220";
    }
    return isLightMode ? "#f3f3f3" : "#202020";
  }, [desktopTabs, isDesktopRevealed, isLightMode, settings.mobileMode, windowStates]);

  return (
    <>
      {isDesktopRevealed && isAutoHideMenuBar && (
        <div
          data-testid="menubar-edge-hotspot"
          aria-hidden="true"
          onMouseEnter={revealAutoHideMenuBar}
          onPointerEnter={revealAutoHideMenuBar}
          onMouseLeave={scheduleAutoHideCollapse}
          onPointerLeave={scheduleAutoHideCollapse}
          style={{
            position: "fixed",
            zIndex: 9002,
            top: 0,
            left: 0,
            right: 0,
            height: isEffectiveMenuBarVisible ? "16px" : "6px",
            background: "transparent",
          }}
        />
      )}

      <motion.header
        id="sodium-reimagined-topbar"
        role="menubar"
        aria-label="Sodium Top Dockbar"
        data-auto-hidden={isAutoHideMenuBar && !isEffectiveMenuBarVisible ? "true" : "false"}
        data-maximized-match={maximizedTitlebarBg ? "true" : "false"}
        initial={!animateDock ? false : { x: 0, y: -(REIMAGINED_TOP_BAR_HEIGHT_PX + 8) }}
        animate={isBarVisible ? { x: 0, y: 0 } : { x: 0, y: -(REIMAGINED_TOP_BAR_HEIGHT_PX + 8) }}
        transition={
          !animateDock
            ? { duration: 0 }
            : {
                duration: isAutoHideMenuBar ? 0.28 : 0.42,
                delay: !isAutoHideMenuBar && isDesktopRevealed ? 0.08 : 0,
                ease: [0.22, 1, 0.36, 1],
              }
        }
        onMouseEnter={revealAutoHideMenuBar}
        onPointerEnter={revealAutoHideMenuBar}
        onMouseLeave={scheduleAutoHideCollapse}
        onPointerLeave={scheduleAutoHideCollapse}
        style={{
          height: `${REIMAGINED_TOP_BAR_HEIGHT_PX}px`,
          top: "0px",
          left: "0px",
          right: "0px",
          backgroundColor:
            maximizedTitlebarBg ??
            (isLightMode
              ? "rgba(255, 255, 255, var(--lg-menubar-opacity, 0.1))"
              : "rgba(28, 30, 36, var(--lg-menubar-opacity, 0.1))"),
          backdropFilter: maximizedTitlebarBg
            ? "none"
            : "blur(var(--lg-menubar-blur, 10px)) saturate(165%)",
          WebkitBackdropFilter: maximizedTitlebarBg
            ? "none"
            : "blur(var(--lg-menubar-blur, 10px)) saturate(165%)",
          transition: "background-color 220ms ease, backdrop-filter 220ms ease",
          border: "none",
          outline: "none",
          boxShadow: "none",
        }}
        onContextMenu={onContextMenu}
        className={`fixed z-[9001] px-2.5 sm:px-3 grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 border-0 outline-none select-none ${
          maximizedTitlebarBg === "#1c3354" ? "text-white" : "text-[#111827] dark:text-white"
        } ${isBarVisible ? "" : "pointer-events-none"}`}
      >
        {/* Left Zone: Weather / Widgets */}
        <div className="flex items-center justify-self-start min-w-0">
          {showMenuWidgets && (
            <button
              id="btn-taskbar-weather"
              type="button"
              onClick={() => {
                setIsCenterMenuOpen(false);
                setIsUserMenuOpen(false);
                onToggleWidgets();
              }}
              onMouseEnter={onWeatherMouseEnter}
              onMouseLeave={onWeatherMouseLeave}
              aria-expanded={isWidgetsOpen}
              aria-label="Widgets"
              className={`taskbar-press-btn h-[28px] px-2 rounded-[6px] flex items-center gap-2 transition-colors cursor-pointer border-none min-w-0 ${
                isWidgetsOpen
                  ? "bg-black/10 dark:bg-white/[0.16]"
                  : "bg-transparent hover:bg-black/[0.06] dark:hover:bg-white/[0.10]"
              }`}
            >
              <span
                id="windows-taskbar-weather-sun"
                className="w-[23px] h-[23px] shrink-0 flex items-center justify-center"
              >
                <TaskbarWeatherIcon
                  temp={activeCityWeather.temp}
                  condition={activeCityWeather.condition}
                  weatherCode={activeCityWeather.weatherCode}
                  isDay={activeCityWeather.isDay}
                  className="w-[23px] h-[23px]"
                />
              </span>
              {showMenuWidgetsDetails && (
                <span className="text-[12.5px] font-medium tabular-nums leading-none truncate hidden sm:inline">
                  {activeCityWeather.temp}°C · {activeCityWeather.conditionLabel}
                </span>
              )}
            </button>
          )}
        </div>

        {/* Center Zone: Joined "Search here" + Active App Capsule with WinUI 3 Menu */}
        <div ref={centerMenuRef} className="relative justify-self-center flex items-center">
          {(showMenuSearch || showMenuAppTitle) && (
            <div
              id="topbar-center-pill"
              style={{
                backgroundColor: isLightMode
                  ? "rgba(255, 255, 255, 0.6)"
                  : "rgba(255, 255, 255, 0.15)",
              }}
              className="h-[30px] rounded-full p-[2px] flex items-center border-0 outline-none transition-colors"
            >
              {showMenuSearch && (
                <button
                  id="btn-topbar-center-search"
                  type="button"
                  onClick={() => {
                    setIsCenterMenuOpen(false);
                    setIsUserMenuOpen(false);
                    onToggleSearch();
                  }}
                  aria-label="Search here"
                  aria-expanded={isSearchOpen}
                  className={`h-full pl-3 pr-3.5 sm:min-w-[138px] md:min-w-[156px] justify-start ${
                    showMenuAppTitle ? "rounded-l-full" : "rounded-full"
                  } flex items-center gap-2 text-[12px] transition-colors cursor-pointer border-0 outline-none focus:outline-none focus-visible:outline-none bg-transparent shrink-0 ${
                    isLightMode
                      ? isSearchOpen
                        ? "text-[#111827] font-medium"
                        : "text-[#111827]/75 hover:text-[#111827]"
                      : isSearchOpen
                        ? "text-white font-medium"
                        : "text-white/85 hover:text-white"
                  }`}
                >
                  <SearchSparkle24Regular
                    data-testid="topbar-search-icon"
                    className="fluent-ui-regular w-[15px] h-[15px] shrink-0 opacity-90"
                  />
                  <span className="whitespace-nowrap hidden sm:inline">Search here</span>
                </button>
              )}

              {showMenuAppTitle && (
                <button
                  id="btn-topbar-active-app"
                  type="button"
                  role="menuitem"
                  aria-haspopup="menu"
                  aria-expanded={isCenterMenuOpen}
                  aria-label={activeAppTitle}
                  onClick={() => {
                    setIsUserMenuOpen(false);
                    setIsCenterMenuOpen((prev) => !prev);
                  }}
                  className={`h-full pl-2.5 pr-3 rounded-full flex items-center gap-1.5 text-[12px] font-medium transition-all cursor-pointer border-0 outline-none focus:outline-none shadow-[0_1px_4px_rgba(0,0,0,0.14)] shrink-0 ${
                    isLightMode
                      ? isCenterMenuOpen
                        ? "bg-white text-[#111827]"
                        : "bg-white/95 hover:bg-white text-[#111827]"
                      : isCenterMenuOpen
                        ? "bg-[#383f4f] text-white"
                        : "bg-[#2b303c]/95 hover:bg-[#343a48] text-white"
                  }`}
                >
                  {activeTab ? (
                    <StartMenuRouteIcon
                      route={activeTab.route}
                      className="w-[15px] h-[15px] shrink-0"
                    />
                  ) : (
                    <img
                      src="/assets/aistudio/image_3602759f.png"
                      alt=""
                      draggable={false}
                      className="w-[15px] h-[15px] object-contain select-none pointer-events-none shrink-0"
                    />
                  )}
                  <span className="truncate max-w-[115px] sm:max-w-[165px] leading-none">
                    {activeAppTitle}
                  </span>
                </button>
              )}
            </div>
          )}

          <AnimatePresence>
            {showMenuAppTitle && isCenterMenuOpen && (
              <div
                style={{ top: `${REIMAGINED_TOP_BAR_HEIGHT_PX - 1}px` }}
                className="fluent-context-menu-wrapper absolute left-1/2 -translate-x-1/2 z-[9600] pointer-events-auto"
              >
                <motion.div
                  role="menu"
                  aria-label={`${activeAppTitle} WinUI 3 menu`}
                  data-winui-dropdown-popup="true"
                  {...getContextMenuMotionProps(
                    animateDockFlyouts && animateContextualMenus,
                    "down",
                  )}
                  style={flyoutPanelStyle}
                  className={`w-[272px] sm:w-[292px] ${flyoutPanelClassName} fluent-context-menu !rounded-[8px] !p-1 shadow-[0_8px_16px_rgba(0,0,0,0.14)] dark:shadow-[0_10px_24px_rgba(0,0,0,0.45)] text-[#1a1a1a] dark:text-[#f3f3f3] space-y-0.5`}
                >
                  {/* WinUI 3 MenuBar Category Tabs: File, Edit, View, Tools, Window */}
                  <div className="flex items-center gap-0.5 px-1 pt-0.5 pb-1 border-b border-black/[0.08] dark:border-white/[0.09]">
                    {menuCategories.map((cat) => {
                      const isCatActive = activeMenuCategory === cat.key;
                      return (
                        <button
                          key={cat.key}
                          type="button"
                          role="menuitem"
                          aria-pressed={isCatActive}
                          onClick={() => setActiveMenuCategory(cat.key)}
                          className={`relative flex-1 h-[26px] px-1.5 rounded-[5px] text-[12px] font-medium transition-colors cursor-pointer border-none ${
                            isCatActive
                              ? "bg-black/[0.06] dark:bg-white/[0.10] text-[#1a1a1a] dark:text-white"
                              : "bg-transparent text-[#1a1a1a]/70 dark:text-white/70 hover:bg-black/[0.037] dark:hover:bg-white/[0.06]"
                          }`}
                        >
                          <span>{cat.label}</span>
                          {isCatActive && (
                            <span
                              aria-hidden="true"
                              className="absolute bottom-[2px] left-1/2 -translate-x-1/2 w-3.5 h-[2px] rounded-full bg-[#005fb8] dark:bg-[#60cdff]"
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {activeMenuEntries.map((entry) => {
                    if (entry.divider) {
                      return (
                        <div
                          key={entry.id}
                          className="h-[1px] my-1 mx-1 bg-black/[0.08] dark:bg-white/[0.09]"
                        />
                      );
                    }
                    const isSelected = Boolean(entry.checked);
                    return (
                      <button
                        key={entry.id}
                        type="button"
                        role="menuitem"
                        data-winui-dropdown-item="true"
                        data-selected={isSelected ? "true" : undefined}
                        aria-checked={
                          typeof entry.checked === "boolean" ? entry.checked : undefined
                        }
                        disabled={entry.disabled}
                        onClick={() => runMenuAction(entry.onSelect)}
                        className={`relative w-full h-[32px] px-2.5 rounded-[5px] flex items-center justify-between gap-3 text-[13px] font-normal text-left border-none transition-colors ${
                          entry.disabled
                            ? "opacity-40 cursor-default bg-transparent"
                            : entry.danger
                              ? "cursor-pointer bg-transparent text-[#c42b1c] dark:text-[#ff99a4] hover:bg-black/[0.037] dark:hover:bg-white/[0.06] active:bg-black/[0.06] dark:active:bg-white/[0.09]"
                              : isSelected
                                ? "cursor-pointer bg-black/[0.04] dark:bg-white/[0.07] hover:bg-black/[0.055] dark:hover:bg-white/[0.09] text-[#1a1a1a] dark:text-white"
                                : "cursor-pointer bg-transparent hover:bg-black/[0.037] dark:hover:bg-white/[0.06] active:bg-black/[0.06] dark:active:bg-white/[0.09] text-[#1a1a1a] dark:text-[#f3f3f3]"
                        }`}
                      >
                        {winuiDropdowns && isSelected && (
                          <span
                            aria-hidden="true"
                            className="winui-dropdown-indicator absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-4 rounded-full bg-[#005fb8] dark:bg-[#60cdff]"
                          />
                        )}
                        <span className="flex items-center gap-2.5 min-w-0">
                          <span className="w-4 h-4 flex items-center justify-center shrink-0">
                            {entry.icon ? (
                              entry.icon
                            ) : isSelected && !winuiDropdowns ? (
                              <Check className="w-3.5 h-3.5 text-[#005fb8] dark:text-[#60cdff]" />
                            ) : null}
                          </span>
                          <span className="truncate">{entry.label}</span>
                        </span>
                        {entry.shortcut && (
                          <span className="text-[11.5px] opacity-55 shrink-0 tracking-normal">
                            {entry.shortcut}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </motion.div>
              </div>
            )}
          </AnimatePresence>
        </div>

        {/* Right Zone: Pinned Tray Controls, Quick Settings, Date & Time, Circular Profile Avatar */}
        <div className="flex items-center justify-self-end gap-1 sm:gap-1.5 shrink-0">
          {showMenuTrayIcons && (
            <>
              {pinnedTrayNode}

              <button
                id="btn-taskbar-quick-settings"
                type="button"
                onClick={() => {
                  setIsCenterMenuOpen(false);
                  setIsUserMenuOpen(false);
                  onToggleQuickSettings();
                }}
                aria-label="Quick settings"
                aria-expanded={isQuickSettingsOpen}
                className={`taskbar-press-btn h-[28px] px-2 rounded-[5px] flex items-center transition-colors cursor-pointer border-none shrink-0 ${
                  isQuickSettingsOpen
                    ? "bg-black/10 dark:bg-white/[0.16]"
                    : "bg-transparent hover:bg-black/[0.06] dark:hover:bg-white/[0.10]"
                }`}
              >
                <span className="inline-flex items-center gap-2">
                  {pcQuickState.airplaneMode ? (
                    <Plane className="w-3.5 h-3.5" />
                  ) : (
                    <Wifi className="w-3.5 h-3.5" />
                  )}
                  {pcQuickState.soundMuted ? (
                    <VolumeX className="w-3.5 h-3.5" />
                  ) : (
                    <Volume2 className="w-3.5 h-3.5" />
                  )}
                  <Battery8 className="w-3.5 h-3.5" />
                </span>
              </button>
            </>
          )}

          {showMenuDateTime && (
            <ReimaginedMenuBarClock
              ariaExpanded={isNotificationCenterOpen}
              onClick={() => {
                setIsCenterMenuOpen(false);
                setIsUserMenuOpen(false);
                onToggleNotificationCenter();
              }}
            />
          )}

          {showMenuUserProfile && (
            <div ref={userMenuRef} className="relative flex items-center shrink-0">
              <button
                id="btn-topbar-user-profile"
                type="button"
                aria-haspopup="menu"
                aria-expanded={isUserMenuOpen}
                onClick={() => {
                  setIsCenterMenuOpen(false);
                  setIsUserMenuOpen((prev) => !prev);
                }}
                aria-label={userProfile.displayName}
                title={userProfile.displayName}
                className={`w-[28px] h-[28px] rounded-full text-[10.5px] font-semibold flex items-center justify-center overflow-hidden cursor-pointer hover:opacity-90 active:scale-95 transition-all shrink-0 ${
                  isLightMode
                    ? "bg-black/[0.08] hover:bg-black/[0.13] text-[#111827] border border-black/[0.12]"
                    : "bg-white/20 text-white border border-white/[0.16]"
                }`}
              >
                {userProfile.avatarUrl ? (
                  <img
                    src={userProfile.avatarUrl}
                    alt={userProfile.displayName}
                    draggable={false}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span>{userInitials || <User className="w-3.5 h-3.5" />}</span>
                )}
              </button>

              {typeof document !== "undefined" &&
                createPortal(
                  <AnimatePresence>
                    {isUserMenuOpen && (
                      <div
                        ref={userMenuPortalRef}
                        data-windows-context-menu="true"
                        style={{
                          position: "fixed",
                          top: userMenuAnchor.top,
                          right: userMenuAnchor.right,
                          zIndex: 2147483647,
                        }}
                        className="fluent-context-menu-wrapper pointer-events-auto"
                      >
                        <motion.div
                          id="topbar-user-dropdown-menu"
                          role="menu"
                          aria-label="User menu"
                          data-winui-dropdown-popup="true"
                          {...getContextMenuMotionProps(
                            animateDockFlyouts && animateContextualMenus,
                            "down",
                          )}
                          style={flyoutPanelStyle}
                          className={`w-[232px] p-1.5 ${flyoutPanelClassName} fluent-context-menu shadow-none text-[#1a1a1a] dark:text-[#f3f3f3] space-y-0.5`}
                        >
                          {/* User Avatar + Username Header */}
                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => runMenuAction(() => onLaunchRoute("/auth"))}
                            className="w-full px-2.5 py-2 rounded-[6px] flex items-center gap-2.5 text-left border-none bg-transparent hover:bg-black/[0.045] dark:hover:bg-white/[0.07] active:bg-black/[0.07] dark:active:bg-white/[0.1] transition-colors cursor-pointer"
                          >
                            <span
                              className={`w-7 h-7 rounded-full text-[11px] font-semibold flex items-center justify-center overflow-hidden shrink-0 ${
                                isLightMode
                                  ? "bg-black/[0.08] text-[#111827] border border-black/[0.1]"
                                  : "bg-white/20 text-white border border-white/[0.16]"
                              }`}
                            >
                              {userProfile.avatarUrl ? (
                                <img
                                  src={userProfile.avatarUrl}
                                  alt={userProfile.displayName}
                                  draggable={false}
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <span>{userInitials || <User className="w-3.5 h-3.5" />}</span>
                              )}
                            </span>
                            <span className="text-[13px] font-semibold truncate leading-tight text-[#1a1a1a] dark:text-white">
                              {userProfile.displayName}
                            </span>
                          </button>

                          <div className="h-[1px] my-1 mx-1 bg-black/[0.08] dark:bg-white/[0.1]" />

                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => runMenuAction(() => onLaunchRoute("/sodver"))}
                            className="w-full h-[32px] px-2.5 rounded-[5px] flex items-center gap-2.5 text-[13px] font-normal text-left border-none bg-transparent hover:bg-black/[0.045] dark:hover:bg-white/[0.07] active:bg-black/[0.07] dark:active:bg-white/[0.1] text-[#1a1a1a] dark:text-[#f3f3f3] transition-colors cursor-pointer"
                          >
                            <Info className="w-4 h-4 shrink-0" />
                            <span className="truncate">About Sodium</span>
                          </button>

                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => runMenuAction(() => onLaunchRoute("/system-settings"))}
                            className="w-full h-[32px] px-2.5 rounded-[5px] flex items-center gap-2.5 text-[13px] font-normal text-left border-none bg-transparent hover:bg-black/[0.045] dark:hover:bg-white/[0.07] active:bg-black/[0.07] dark:active:bg-white/[0.1] text-[#1a1a1a] dark:text-[#f3f3f3] transition-colors cursor-pointer"
                          >
                            <Settings className="w-4 h-4 shrink-0" />
                            <span className="truncate">System Preferences</span>
                          </button>

                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => runMenuAction(() => onLaunchRoute("/activity-monitor"))}
                            className="w-full h-[32px] px-2.5 rounded-[5px] flex items-center gap-2.5 text-[13px] font-normal text-left border-none bg-transparent hover:bg-black/[0.045] dark:hover:bg-white/[0.07] active:bg-black/[0.07] dark:active:bg-white/[0.1] text-[#1a1a1a] dark:text-[#f3f3f3] transition-colors cursor-pointer"
                          >
                            <Activity className="w-4 h-4 shrink-0" />
                            <span className="truncate">Activity Monitor</span>
                          </button>

                          <div className="h-[1px] my-1 mx-1 bg-black/[0.08] dark:bg-white/[0.1]" />

                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => triggerPowerAction("shutdown")}
                            className="w-full h-[32px] px-2.5 rounded-[5px] flex items-center gap-2.5 text-[13px] font-normal text-left border-none bg-transparent hover:bg-black/[0.045] dark:hover:bg-white/[0.07] active:bg-black/[0.07] dark:active:bg-white/[0.1] text-[#1a1a1a] dark:text-[#f3f3f3] transition-colors cursor-pointer"
                          >
                            <Power className="w-4 h-4 shrink-0" />
                            <span className="truncate">Shut down</span>
                          </button>

                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => triggerPowerAction("restart")}
                            className="w-full h-[32px] px-2.5 rounded-[5px] flex items-center gap-2.5 text-[13px] font-normal text-left border-none bg-transparent hover:bg-black/[0.045] dark:hover:bg-white/[0.07] active:bg-black/[0.07] dark:active:bg-white/[0.1] text-[#1a1a1a] dark:text-[#f3f3f3] transition-colors cursor-pointer"
                          >
                            <RefreshCw className="w-4 h-4 shrink-0" />
                            <span className="truncate">Restart</span>
                          </button>

                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => triggerPowerAction("sleep")}
                            className="w-full h-[32px] px-2.5 rounded-[5px] flex items-center gap-2.5 text-[13px] font-normal text-left border-none bg-transparent hover:bg-black/[0.045] dark:hover:bg-white/[0.07] active:bg-black/[0.07] dark:active:bg-white/[0.1] text-[#1a1a1a] dark:text-[#f3f3f3] transition-colors cursor-pointer"
                          >
                            <Moon className="w-4 h-4 shrink-0" />
                            <span className="truncate">Sleep</span>
                          </button>

                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => triggerPowerAction("lock")}
                            className="w-full h-[32px] px-2.5 rounded-[5px] flex items-center gap-2.5 text-[13px] font-normal text-left border-none bg-transparent hover:bg-black/[0.045] dark:hover:bg-white/[0.07] active:bg-black/[0.07] dark:active:bg-white/[0.1] text-[#1a1a1a] dark:text-[#f3f3f3] transition-colors cursor-pointer"
                          >
                            <Lock className="w-4 h-4 shrink-0" />
                            <span className="truncate">Lock</span>
                          </button>
                        </motion.div>
                      </div>
                    )}
                  </AnimatePresence>,
                  document.body,
                )}
            </div>
          )}
        </div>
      </motion.header>
    </>
  );
};
