import React, { useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import {
  AppWindow,
  Bluetooth,
  Camera,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Cloud,
  Copy,
  ExternalLink,
  EyeOff,
  FileText,
  Film,
  FlaskConical,
  FolderOpen,
  Gauge,
  Globe,
  HardDrive,
  History,
  ImagePlus,
  Info,
  Keyboard,
  Laptop,
  Layers,
  LayoutGrid,
  Lock,
  Menu,
  Monitor,
  Moon,
  MousePointer2,
  MousePointerClick,
  Paintbrush,
  PanelBottom,
  PanelRight,
  Pause,
  Plane,
  Play,
  Printer,
  Radio,
  RefreshCw,
  RotateCcw,
  Search,
  Settings,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Sun,
  Trash2,
  User,
  Video,
  Volume2,
  VolumeX,
  WifiOff,
  X,
} from "@/sparkle/components/FluentRegularIcons";
import { supabase } from "@/integrations/supabase/client";
import {
  DEFAULT_SETTINGS,
  resolveDesktopWallpaper,
  resolveDynamicThemeForDate,
  type TaskbarLocation,
  useSettings,
} from "../hooks/useSettings";
import { WindowTitleBarPortalContext } from "../components/WindowFrame";
import {
  WindowAppSidebar,
  getWindowFrameSurfaceStyle,
  getWindowMainContentSurfaceStyle,
  getWindowStandaloneSidebarSurfaceStyle,
} from "../components/WindowAppSidebar";
import { WinUISelect } from "../components/WinUISelect";
import { TaskbarWeatherIcon } from "../components/TaskbarWeatherIcons";
import { Fluent3DProjectOdionIcon } from "../components/Fluent3DIcons";
import {
  FluentAppsIcon,
  FluentInfoIcon,
  FluentSearchIcon,
  FluentSystemMonitorIcon,
  FluentUserIcon,
  FluentWifiIcon,
} from "../components/FluentIcons";
import { START_APP_ICONS } from "../components/StartAppIcons";
import {
  CUSTOM_WALLPAPER_ID,
  DEFAULT_DARK_WALLPAPER_ID,
  DEFAULT_WALLPAPER_ID,
  DREAMSCENE_WALLPAPER_ID,
  SPOTLIGHT_COLLECTION_THEME_ID,
  WINDOWS_WALLPAPERS,
  buildCustomWallpaperOption,
  clearCustomWallpaper,
  importImageFileAsDataUrl,
  readCustomWallpaper,
  saveCustomWallpaper,
  type CustomWallpaperRecord,
  type WallpaperOption,
} from "../constants/wallpapers";
import {
  clearDreamSceneVideo,
  formatDreamSceneDuration,
  importDreamSceneVideoFile,
  useDreamSceneVideo,
} from "../services/dreamSceneStorage";
import {
  SPOTLIGHT_INTERVAL_OPTIONS,
  SPOTLIGHT_TARGET_OPTIONS,
  useSpotlightCollection,
  type SpotlightInterval,
  type SpotlightTarget,
} from "../services/spotlightService";
import { useAuthSession } from "../services/authSession";
import {
  getOsAppCatalog,
  isAppUninstallable,
  isAppUninstalled,
  reinstallApp,
  resetInstalledApps,
  uninstallApp,
  useUninstalledAppIds,
} from "../services/appInstallStore";
import { pinActions } from "../services/pinStore";
import { modalBackdropVariants, modalDialogVariants } from "../utils/animations";
import { showAppToast } from "../utils/toast";
import { getViveFeatures } from "../utils/viveFeatures";
import {
  DEFAULT_ODION_BLUETOOTH_CATEGORIES,
  ODION_TIME_ZONE_OPTIONS,
  PC_SETTINGS_STORAGE_KEY,
  type OdionBluetoothCategory,
  type OdionBluetoothCategoryId,
  type OdionDateFormat,
  type OdionNavSection,
  type OdionSettingsState,
  computeManualOffsetMs,
  formatCustomOsDateTime,
  formatOsClockParts,
  getResolvedSystemTimeZone,
  loadOdionSettings,
  normalizeOdionSection,
  resolveAccountProfile,
  saveOdionSettings,
  writeLockBackgroundId,
} from "../services/odionStorage";

interface OdionRouteState {
  appSection?: string;
  sectionNonce?: number;
  focusKey?: string;
  bluetoothCategoryId?: OdionBluetoothCategoryId;
  odionAction?: "rename-pc";
}

interface ProjectOdionProps {
  navigate: (path: string, state?: unknown) => void;
  routeState?: OdionRouteState | null;
}

const BLUETOOTH_CATEGORY_ICONS: Record<
  OdionBluetoothCategoryId,
  React.ComponentType<{ className?: string }>
> = {
  printers: Printer,
  mouse: MousePointer2,
  keyboard: Keyboard,
  cameras: Camera,
  mobile: Smartphone,
};

const WinUIToggleSwitch: React.FC<{
  checked: boolean;
  onToggle: () => void;
  label: string;
  showStateText?: boolean;
  disabled?: boolean;
}> = ({ checked, onToggle, label, showStateText = true, disabled = false }) => (
  <div className="flex items-center gap-2.5 shrink-0">
    {showStateText && (
      <span
        className={`text-[12.5px] font-medium text-[#4b5563] dark:text-[#e5e7eb] min-w-[24px] text-right ${
          disabled ? "opacity-60" : ""
        }`}
      >
        {checked ? "On" : "Off"}
      </span>
    )}
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      aria-disabled={disabled || undefined}
      disabled={disabled}
      data-odion-switch="true"
      onClick={() => {
        if (disabled) return;
        onToggle();
      }}
      className={`odion-winui-switch shrink-0 ${
        disabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer"
      }`}
    >
      <span aria-hidden="true" className="odion-winui-switch-thumb" />
    </button>
  </div>
);

const WinUICheckbox: React.FC<{
  checked: boolean;
  onChange: (nextChecked: boolean) => void;
  label: string;
  description?: string;
  descriptionColor?: string;
  className?: string;
}> = ({ checked, onChange, label, description, descriptionColor, className = "" }) => (
  <label
    data-winui-checkbox="true"
    data-checked={checked ? "true" : "false"}
    className={`group/winui-cb inline-flex items-start gap-2.5 cursor-pointer select-none ${className}`}
  >
    <span className="relative mt-[1px] flex items-center justify-center shrink-0">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="peer sr-only"
      />
      <span
        aria-hidden="true"
        data-winui-checkbox-box="true"
        className={`w-[18px] h-[18px] rounded-[4px] border flex items-center justify-center transition-[background-color,border-color,transform] duration-100 ease-out peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[#18181b] dark:peer-focus-visible:outline-white group-active/winui-cb:scale-[0.94] ${
          checked
            ? "bg-[#005fb8] border-[#005fb8] group-hover/winui-cb:bg-[#196ebf] group-hover/winui-cb:border-[#196ebf] group-active/winui-cb:bg-[#327ec6] dark:bg-[#60cdff] dark:border-[#60cdff] dark:group-hover/winui-cb:bg-[#72d3ff] dark:group-hover/winui-cb:border-[#72d3ff] dark:group-active/winui-cb:bg-[#4ec2f7]"
            : "bg-transparent border-[rgba(0,0,0,0.54)] group-hover/winui-cb:bg-black/[0.04] group-hover/winui-cb:border-[rgba(0,0,0,0.68)] group-active/winui-cb:bg-black/[0.08] dark:border-[rgba(255,255,255,0.54)] dark:group-hover/winui-cb:bg-white/[0.06] dark:group-hover/winui-cb:border-[rgba(255,255,255,0.72)] dark:group-active/winui-cb:bg-white/[0.1]"
        }`}
      >
        <svg
          viewBox="0 0 12 12"
          fill="none"
          className={`w-[12px] h-[12px] transition-[opacity,transform] duration-100 ease-out ${
            checked
              ? "opacity-100 scale-100 text-white dark:text-[#000000]"
              : "opacity-0 scale-75 text-transparent"
          }`}
        >
          <path
            d="M2.25 6.25L4.75 8.75L9.75 3.5"
            stroke="currentColor"
            strokeWidth="1.65"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
    </span>
    <span className="min-w-0">
      <span className="block text-[13px] font-medium leading-[1.35]">{label}</span>
      {description && (
        <span
          style={{ color: descriptionColor }}
          className="block text-[11.5px] mt-0.5 leading-snug"
        >
          {description}
        </span>
      )}
    </span>
  </label>
);

const WinUISlider: React.FC<{
  value: number;
  min: number;
  max: number;
  label: string;
  onChange: (nextValue: number) => void;
}> = ({ value, min, max, label, onChange }) => {
  const pct = max > min ? Math.max(0, Math.min(100, ((value - min) / (max - min)) * 100)) : 0;
  return (
    <div className="relative flex items-center w-full h-6">
      <div className="w-full h-[4px] rounded-full bg-black/15 dark:bg-white/25 overflow-hidden pointer-events-none">
        <div
          className="h-full rounded-full bg-[#0067b8] dark:bg-[#4cc2ff] transition-[width] duration-75"
          style={{ width: `${pct}%` }}
        />
      </div>
      <div
        aria-hidden="true"
        className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-[18px] h-[18px] rounded-full bg-white dark:bg-[#2b2f37] border border-black/20 dark:border-white/30 shadow-sm flex items-center justify-center pointer-events-none transition-[left] duration-75"
        style={{ left: `${pct}%` }}
      >
        <span className="w-[10px] h-[10px] rounded-full bg-[#0067b8] dark:bg-[#4cc2ff]" />
      </div>
      <input
        type="range"
        aria-label={label}
        min={min}
        max={max}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
      />
    </div>
  );
};

export const ProjectOdion: React.FC<ProjectOdionProps> = ({ navigate, routeState }) => {
  const { settings, updateSetting, updateMultipleSettings } = useSettings();
  const animateControls = !settings.reduceAllMotion && settings.animateControls !== false;
  const isDark = settings.theme !== "light";
  const { isInsideWindowFrame } = useContext(WindowTitleBarPortalContext);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const session = useAuthSession();
  const spotlight = useSpotlightCollection();
  const uninstalledAppIds = useUninstalledAppIds();

  const [activePage, setActivePage] = useState<OdionNavSection>(
    () => normalizeOdionSection(routeState?.appSection) || "home",
  );

  const [odionState, setOdionState] = useState<OdionSettingsState>(() => loadOdionSettings());
  const deviceNameRef = useRef(odionState.deviceName);
  deviceNameRef.current = odionState.deviceName;
  const [btCategories, setBtCategories] = useState<OdionBluetoothCategory[]>(
    () => DEFAULT_ODION_BLUETOOTH_CATEGORIES,
  );
  const [expandedBtCategory, setExpandedBtCategory] = useState<OdionBluetoothCategoryId | null>(
    null,
  );
  const [isStandaloneSidebarCollapsed, setIsStandaloneSidebarCollapsed] = useState(false);

  // Home & About Sodium rename PC modal / copy state
  const [isRenamePcOpen, setIsRenamePcOpen] = useState(false);
  const [renamePcDraft, setRenamePcDraft] = useState("");
  const [aboutCopiedSection, setAboutCopiedSection] = useState<"device" | "sodium" | null>(null);

  // Apps tab filter state
  const [appsSearchQuery, setAppsSearchQuery] = useState("");
  const [appsFilter, setAppsFilter] = useState<"all" | "installed" | "uninstalled">("all");

  // Settings highlight key (triggered from sidebar search results)
  const [highlightedSettingKey, setHighlightedSettingKey] = useState<string | null>(null);
  const [isMenuBarIconsExpanded, setIsMenuBarIconsExpanded] = useState(true);

  useEffect(() => {
    const mapped = normalizeOdionSection(routeState?.appSection);
    if (mapped) setActivePage(mapped);
    if (routeState?.bluetoothCategoryId) {
      setExpandedBtCategory(routeState.bluetoothCategoryId);
    }
    if (routeState?.odionAction === "rename-pc") {
      setRenamePcDraft(deviceNameRef.current);
      setIsRenamePcOpen(true);
    }
    if (routeState?.focusKey) {
      setHighlightedSettingKey(routeState.focusKey);
      if (routeState.focusKey === "menubar-icons") {
        setIsMenuBarIconsExpanded(true);
      }
    }
  }, [
    routeState?.appSection,
    routeState?.sectionNonce,
    routeState?.focusKey,
    routeState?.bluetoothCategoryId,
    routeState?.odionAction,
  ]);

  // Personalization last non-hidden taskbar search style memory
  const lastVisibleSearchStyleRef = useRef<"box" | "button">(
    settings.taskbarSearchStyle === "button" ? "button" : "box",
  );
  useEffect(() => {
    if (settings.taskbarSearchStyle === "box" || settings.taskbarSearchStyle === "button") {
      lastVisibleSearchStyleRef.current = settings.taskbarSearchStyle;
    }
  }, [settings.taskbarSearchStyle]);

  // Date & time live clock + manual draft state
  const [nowClock, setNowClock] = useState<Date>(() => new Date());
  const [manualDateDraft, setManualDateDraft] = useState<string>(
    () => formatOsClockParts(loadOdionSettings()).isoDateInput,
  );
  const [manualTimeDraft, setManualTimeDraft] = useState<string>(
    () => formatOsClockParts(loadOdionSettings()).isoTimeInput,
  );

  // Accounts tab form drafts
  const resolvedProfile = useMemo(
    () => resolveAccountProfile(session, odionState),
    [session, odionState],
  );
  const [accountNameDraft, setAccountNameDraft] = useState(() => resolvedProfile.displayName);
  const [accountEmailDraft, setAccountEmailDraft] = useState(() => odionState.userEmail);

  useEffect(() => {
    setAccountNameDraft(resolvedProfile.displayName);
  }, [resolvedProfile.displayName]);

  useEffect(() => {
    setAccountEmailDraft(odionState.userEmail);
  }, [odionState.userEmail]);

  useEffect(() => {
    const syncExternal = (e: Event) => {
      const detail = (e as CustomEvent<{ source?: string }>).detail;
      if (detail?.source === "project-odion") return;
      setOdionState(loadOdionSettings());
    };
    window.addEventListener("sparkle:pc-settings-updated", syncExternal);
    window.addEventListener("storage", syncExternal);
    return () => {
      window.removeEventListener("sparkle:pc-settings-updated", syncExternal);
      window.removeEventListener("storage", syncExternal);
    };
  }, []);

  useEffect(() => {
    if (activePage !== "datetime") return;
    setNowClock(new Date());
    const timer = window.setInterval(() => setNowClock(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, [activePage]);

  useEffect(() => {
    if (activePage !== "datetime") return;
    const parts = formatOsClockParts(odionState, new Date());
    setManualDateDraft(parts.isoDateInput);
    setManualTimeDraft(parts.isoTimeInput);
  }, [activePage, odionState.autoTime, odionState.autoTimeZone, odionState.timeZone]);

  const updateOdionState = useCallback((patch: Partial<OdionSettingsState>) => {
    setOdionState((prev) => {
      const next = { ...prev, ...patch };
      saveOdionSettings(next);
      return next;
    });
  }, []);

  const scrollContainerToTop = useCallback(() => {
    const scrollParent = rootRef.current?.closest(".window-content-area");
    if (scrollParent) {
      scrollParent.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
    }
  }, []);

  const selectPage = useCallback(
    (page: OdionNavSection) => {
      setActivePage(page);
      navigate("/project-odion", { appSection: page, sectionNonce: Date.now() });
    },
    [navigate],
  );

  useEffect(() => {
    if (!highlightedSettingKey) return;
    const scrollTimer = window.setTimeout(() => {
      const target = rootRef.current?.querySelector(
        `[data-odion-setting="${highlightedSettingKey}"]`,
      ) as HTMLElement | null;
      if (target && typeof target.scrollIntoView === "function") {
        target.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    }, 180);
    const clearTimer = window.setTimeout(() => setHighlightedSettingKey(null), 1900);
    return () => {
      window.clearTimeout(scrollTimer);
      window.clearTimeout(clearTimer);
    };
  }, [highlightedSettingKey, activePage]);

  const handleStandaloneSidebarNavigate = useCallback(
    (path: string, state?: unknown) => {
      const st = state as OdionRouteState | undefined;
      const mapped = normalizeOdionSection(st?.appSection);
      if (mapped) setActivePage(mapped);
      if (st?.bluetoothCategoryId) {
        setExpandedBtCategory(st.bluetoothCategoryId);
      }
      if (st?.odionAction === "rename-pc") {
        setRenamePcDraft(deviceNameRef.current);
        setIsRenamePcOpen(true);
      }
      if (st?.focusKey) {
        setHighlightedSettingKey(st.focusKey);
      }
      navigate(path, state);
    },
    [navigate],
  );

  const palette = useMemo(
    () =>
      isDark
        ? {
            card: "rgba(255, 255, 255, 0.1)",
            divider: "#1D1D1D",
            text: "#ffffff",
            textMuted: "#cbd5e1",
            accent: "#4cc2ff",
            buttonBg: "rgba(255, 255, 255, 0.1)",
            inputBg: "rgba(255, 255, 255, 0.08)",
          }
        : {
            card: "rgba(255, 255, 255, 0.72)",
            divider: "#e6e8ec",
            text: "#18181b",
            textMuted: "#52525b",
            accent: "#0067b8",
            buttonBg: "rgba(0, 0, 0, 0.06)",
            inputBg: "rgba(0, 0, 0, 0.04)",
          },
    [isDark],
  );

  const borderlessBlockStyle: React.CSSProperties = {
    backgroundColor: palette.card,
    borderStyle: "none",
    borderWidth: 0,
    outlineStyle: "none",
    outlineWidth: 0,
  };

  const toggleBtItemConnection = (catId: OdionBluetoothCategoryId, itemId: string) => {
    setBtCategories((prev) =>
      prev.map((cat) => {
        if (cat.id !== catId) return cat;
        return {
          ...cat,
          items: cat.items.map((item) => {
            if (item.id !== itemId) return item;
            const nextConnected = !item.connected;
            showAppToast(
              nextConnected ? `Connected to ${item.name}` : `Disconnected ${item.name}`,
              { appName: "Preferences" },
            );
            return { ...item, connected: nextConnected };
          }),
        };
      }),
    );
  };

  const currentWallpaperId = settings.windowsWallpaper || DEFAULT_WALLPAPER_ID;
  const activeWallpaper = resolveDesktopWallpaper(settings);
  const wallpaperFileInputRef = useRef<HTMLInputElement | null>(null);
  const dreamSceneFileInputRef = useRef<HTMLInputElement | null>(null);
  const dreamScene = useDreamSceneVideo();
  const [isImportingDreamScene, setIsImportingDreamScene] = useState(false);
  const [customWallpaper, setCustomWallpaper] = useState<CustomWallpaperRecord | null>(() =>
    readCustomWallpaper(),
  );

  useEffect(() => {
    const syncCustom = () => {
      setCustomWallpaper(readCustomWallpaper());
    };
    window.addEventListener("sparkle:custom-wallpaper-updated", syncCustom);
    window.addEventListener("storage", syncCustom);
    return () => {
      window.removeEventListener("sparkle:custom-wallpaper-updated", syncCustom);
      window.removeEventListener("storage", syncCustom);
    };
  }, []);

  const displayedWallpapers = useMemo<WallpaperOption[]>(() => {
    if (!customWallpaper) return WINDOWS_WALLPAPERS;
    return [...WINDOWS_WALLPAPERS, buildCustomWallpaperOption(customWallpaper, settings.theme)];
  }, [customWallpaper, settings.theme]);

  const handleSelectWallpaper = (theme: WallpaperOption) => {
    updateSetting("windowsWallpaper", theme.id);
    try {
      const rawPc = localStorage.getItem(PC_SETTINGS_STORAGE_KEY);
      const parsed = rawPc ? (JSON.parse(rawPc) as Record<string, unknown>) : {};
      localStorage.setItem(
        PC_SETTINGS_STORAGE_KEY,
        JSON.stringify({ ...parsed, selectedThemeId: theme.id }),
      );
      window.dispatchEvent(
        new CustomEvent("sparkle:pc-settings-updated", {
          detail: { source: "project-odion" },
        }),
      );
    } catch {
      // ignore storage errors
    }
    if (theme.id === SPOTLIGHT_COLLECTION_THEME_ID) {
      void spotlight.ensureLoaded(false);
    } else if (theme.id !== CUSTOM_WALLPAPER_ID && theme.mode !== settings.theme) {
      updateSetting("theme", theme.mode);
    }
    showAppToast(`Applied wallpaper ${theme.label}`, { appName: "Preferences" });
  };

  const handleImportWallpaperFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (file.type && !file.type.startsWith("image/")) {
      showAppToast("Please select a valid image file", { appName: "Preferences" });
      return;
    }
    try {
      const dataUrl = await importImageFileAsDataUrl(file);
      const saved = saveCustomWallpaper(dataUrl, file.name);
      if (!saved) {
        showAppToast("Unable to save imported wallpaper (image may be too large)", {
          appName: "Preferences",
        });
        return;
      }
      setCustomWallpaper(saved);
      handleSelectWallpaper(buildCustomWallpaperOption(saved, settings.theme));
    } catch {
      showAppToast("Failed to import image from device", { appName: "Preferences" });
    }
  };

  const handleRemoveCustomWallpaper = (e: React.MouseEvent) => {
    e.stopPropagation();
    clearCustomWallpaper();
    setCustomWallpaper(null);
    if (currentWallpaperId === CUSTOM_WALLPAPER_ID) {
      const fallbackId =
        settings.theme === "dark" ? DEFAULT_DARK_WALLPAPER_ID : DEFAULT_WALLPAPER_ID;
      updateSetting("windowsWallpaper", fallbackId);
    }
    showAppToast("Removed imported wallpaper", { appName: "Preferences" });
  };

  const handleImportDreamSceneFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setIsImportingDreamScene(true);
    try {
      const result = await importDreamSceneVideoFile(file);
      if (!result.ok) {
        showAppToast(result.error, { appName: "DreamScene" });
        return;
      }
      if (!settings.dreamScene) {
        updateSetting("dreamScene", true);
      }
      updateSetting("dreamScenePaused", false);
      updateSetting("windowsWallpaper", DREAMSCENE_WALLPAPER_ID);
      showAppToast(
        `Applied DreamScene video "${result.record.name}" (${formatDreamSceneDuration(result.record.durationSec)})`,
        { appName: "DreamScene" },
      );
    } finally {
      setIsImportingDreamScene(false);
    }
  };

  const handleSelectDreamSceneWallpaper = () => {
    if (!dreamScene.record) {
      dreamSceneFileInputRef.current?.click();
      return;
    }
    if (!settings.dreamScene) {
      updateSetting("dreamScene", true);
    }
    updateSetting("dreamScenePaused", false);
    updateSetting("windowsWallpaper", DREAMSCENE_WALLPAPER_ID);
    showAppToast(`Applied DreamScene video "${dreamScene.record.name}"`, {
      appName: "DreamScene",
    });
  };

  const handleClearDreamScene = async (e?: React.MouseEvent) => {
    e?.stopPropagation();
    await clearDreamSceneVideo();
    if (currentWallpaperId === DREAMSCENE_WALLPAPER_ID) {
      const fallbackId =
        settings.theme === "dark" ? DEFAULT_DARK_WALLPAPER_ID : DEFAULT_WALLPAPER_ID;
      updateSetting("windowsWallpaper", fallbackId);
    }
    showAppToast("Removed DreamScene video wallpaper", { appName: "DreamScene" });
  };

  const handleRenamePcSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    const clean = renamePcDraft.trim();
    if (!clean) return;
    updateOdionState({ deviceName: clean });
    setIsRenamePcOpen(false);
    showAppToast(`Renamed device to ${clean}`, { appName: "Preferences" });
  };

  const totalBtDevices = useMemo(
    () => btCategories.reduce((sum, cat) => sum + cat.items.length, 0),
    [btCategories],
  );

  const osAppCatalog = useMemo(
    () => getOsAppCatalog({ includeDevOnly: Boolean(settings.developerMode) }),
    [settings.developerMode],
  );

  const installedWorkspaceQuickApps = useMemo(
    () =>
      [
        { id: "app-notepad", label: "Notes", route: "/notepad" },
        { id: "app-html-writer", label: "HTML Writer", route: "/html-writer" },
        { id: "app-notes", label: "Notes", route: "/notes" },
        { id: "app-draws", label: "Ink Canvas", route: "/draws" },
        { id: "app-photos", label: "Photos", route: "/photos" },
      ].filter((item) => !isAppUninstalled(item.id, uninstalledAppIds)),
    [uninstalledAppIds],
  );

  const filteredOsApps = useMemo(() => {
    const q = appsSearchQuery.trim().toLowerCase();
    return osAppCatalog
      .filter((app) => {
        const uninstalled = isAppUninstalled(app.id, uninstalledAppIds);
        if (appsFilter === "installed" && uninstalled) return false;
        if (appsFilter === "uninstalled" && !uninstalled) return false;
        if (!q) return true;
        return (
          app.label.toLowerCase().includes(q) ||
          app.keywords.toLowerCase().includes(q) ||
          (app.route || "").toLowerCase().includes(q)
        );
      })
      .sort((a, b) => a.label.localeCompare(b.label, "en", { sensitivity: "base" }));
  }, [osAppCatalog, uninstalledAppIds, appsSearchQuery, appsFilter]);

  const installedAppCount = useMemo(
    () => osAppCatalog.filter((app) => !isAppUninstalled(app.id, uninstalledAppIds)).length,
    [osAppCatalog, uninstalledAppIds],
  );

  const handleUninstallApp = (appId: string, appLabel: string, route?: string) => {
    uninstallApp(appId);
    if (route) {
      pinActions.unpinFromTaskbar(route);
    }
    showAppToast(`Uninstalled ${appLabel}`, { appName: "Preferences" });
  };

  const handleReinstallApp = (appId: string, appLabel: string) => {
    reinstallApp(appId);
    showAppToast(`Reinstalled ${appLabel}`, { appName: "Preferences" });
  };

  const handleAvatarFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      if (!result) return;
      // Save immediately so both browser & non-canvas test environments reflect the avatar cleanly
      updateOdionState({ userAvatar: result });
      showAppToast("Profile picture updated", { appName: "Preferences" });

      if (typeof Image !== "undefined" && typeof document !== "undefined") {
        const img = new Image();
        img.onload = () => {
          try {
            const size = 256;
            const canvas = document.createElement("canvas");
            canvas.width = size;
            canvas.height = size;
            const ctx = canvas.getContext("2d");
            if (!ctx || img.width <= 0 || img.height <= 0) return;
            const minSide = Math.min(img.width, img.height);
            const sx = (img.width - minSide) / 2;
            const sy = (img.height - minSide) / 2;
            ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
            const cropped = canvas.toDataURL("image/jpeg", 0.88);
            if (cropped && cropped.startsWith("data:image/")) {
              updateOdionState({ userAvatar: cropped });
            }
          } catch {
            // Keep original data URL when canvas cropping is unavailable
          }
        };
        img.src = result;
      }
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const handleSaveAccountProfile = (e?: React.FormEvent) => {
    e?.preventDefault();
    const cleanName = accountNameDraft.trim();
    if (!cleanName) {
      showAppToast("Display name cannot be empty", { appName: "Preferences" });
      return;
    }
    const cleanEmail = session?.user?.email
      ? odionState.userEmail
      : accountEmailDraft.trim() || "Unregistered Account";

    updateOdionState({
      userName: cleanName,
      userNameCustomized: true,
      userEmail: cleanEmail,
    });

    if (session?.user) {
      void supabase.auth
        .updateUser({
          data: {
            display_name: cleanName,
            full_name: cleanName,
            name: cleanName,
          },
        })
        .catch(() => {});
    }

    showAppToast(`Account renamed to ${cleanName}`, { appName: "Preferences" });
  };

  const renderHome = () => (
    <div className="max-w-[940px] space-y-5">
      <div>
        <h1 className="text-[26px] font-semibold tracking-[-0.015em] leading-tight">Home</h1>
      </div>

      {/* Top Device & Status Bar matching Settings (Legacy 2) */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-1">
        <div className="flex items-center gap-3.5">
          <div className="w-[82px] h-[52px] rounded-[6px] overflow-hidden border border-black/15 dark:border-white/20 shadow-sm shrink-0 bg-[#111827]">
            <img
              src={activeWallpaper.image}
              alt={odionState.deviceName}
              className="w-full h-full object-cover"
            />
          </div>
          <div>
            <div className="text-[16px] font-semibold leading-tight">{odionState.deviceName}</div>
            <div style={{ color: palette.textMuted }} className="text-[12px]">
              {odionState.deviceModel}
            </div>
            <button
              type="button"
              onClick={() => {
                setRenamePcDraft(odionState.deviceName);
                setIsRenamePcOpen(true);
              }}
              className="text-[12px] font-medium hover:underline cursor-pointer mt-0.5 border-none bg-transparent p-0 text-black dark:text-white"
            >
              Rename
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-5">
          <button
            type="button"
            onClick={() => selectPage("network")}
            className="flex items-center gap-2.5 text-left hover:opacity-80 transition-opacity cursor-pointer border-none bg-transparent p-0"
          >
            <div className="w-8 h-8 rounded-[6px] bg-black/[0.06] dark:bg-white/[0.1] flex items-center justify-center text-black dark:text-white shrink-0">
              {odionState.airplaneMode ? (
                <Plane className="w-4 h-4 text-black dark:text-white" />
              ) : (
                <FluentWifiIcon className="w-4 h-4 text-black dark:text-white" />
              )}
            </div>
            <div>
              <div className="text-[13px] font-medium leading-tight">
                {odionState.airplaneMode ? "Airplane mode" : "Ethernet 10Gb"}
              </div>
              <div style={{ color: palette.textMuted }} className="text-[11.5px]">
                {odionState.airplaneMode ? "Offline" : "Connected"}
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => selectPage("accounts")}
            className="flex items-center gap-2.5 text-left hover:opacity-80 transition-opacity cursor-pointer border-none bg-transparent p-0"
          >
            <div className="w-8 h-8 rounded-full bg-black/[0.06] dark:bg-white/[0.1] flex items-center justify-center text-black dark:text-white overflow-hidden shrink-0">
              {resolvedProfile.avatarUrl ? (
                <img
                  src={resolvedProfile.avatarUrl}
                  alt={resolvedProfile.displayName}
                  className="w-full h-full object-cover"
                />
              ) : (
                <FluentUserIcon className="w-4 h-4 text-black dark:text-white" />
              )}
            </div>
            <div>
              <div className="text-[13px] font-medium leading-tight">
                {resolvedProfile.displayName}
              </div>
              <div style={{ color: palette.textMuted }} className="text-[11.5px]">
                {resolvedProfile.email}
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => selectPage("system")}
            className="flex items-center gap-2.5 text-left hover:opacity-80 transition-opacity cursor-pointer border-none bg-transparent p-0"
          >
            <div className="w-8 h-8 rounded-[6px] bg-black/[0.06] dark:bg-white/[0.1] flex items-center justify-center text-black dark:text-white shrink-0">
              <Gauge className="w-4 h-4 text-black dark:text-white" />
            </div>
            <div>
              <div className="text-[13px] font-medium leading-tight tabular-nums">
                Display {odionState.brightness}%
              </div>
              <div style={{ color: palette.textMuted }} className="text-[11.5px]">
                System settings
              </div>
            </div>
          </button>
        </div>
      </div>

      {/* Two-Column Card Grid matching Settings (Legacy 2) Home */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
        {/* Left Column */}
        <div className="space-y-4">
          {/* Recommended settings Card */}
          <section
            data-odion-block="true"
            style={borderlessBlockStyle}
            className="rounded-[8px] overflow-hidden border-0 outline-none"
          >
            <div className="px-4 pt-4 pb-2.5">
              <h2 className="text-[15.5px] font-semibold">Recommended settings</h2>
              <p style={{ color: palette.textMuted }} className="text-[12px] mt-0.5">
                Recent and commonly used settings
              </p>
            </div>
            <div style={{ borderTop: `0.5px solid ${palette.divider}` }}>
              {[
                {
                  label: "Display & sound",
                  Icon: FluentSystemMonitorIcon,
                  target: "system" as OdionNavSection,
                },
                {
                  label: "Network & Bluetooth",
                  Icon: FluentWifiIcon,
                  target: "network" as OdionNavSection,
                },
                {
                  label: "Installed apps",
                  Icon: FluentAppsIcon,
                  target: "apps" as OdionNavSection,
                },
                {
                  label: "Your account",
                  Icon: FluentUserIcon,
                  target: "accounts" as OdionNavSection,
                },
              ].map((item, idx) => {
                const RowIcon = item.Icon;
                return (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => selectPage(item.target)}
                    style={idx > 0 ? { borderTop: `0.5px solid ${palette.divider}` } : undefined}
                    className="w-full px-4 py-3 flex items-center justify-between hover:bg-black/[0.03] dark:hover:bg-white/[0.06] transition-colors cursor-pointer border-none bg-transparent text-left"
                  >
                    <div className="flex items-center gap-3">
                      <RowIcon className="w-4 h-4 text-black dark:text-white shrink-0" />
                      <span className="text-[13px] font-medium">{item.label}</span>
                    </div>
                    <ChevronRight className="w-4 h-4 text-black/65 dark:text-white/65" />
                  </button>
                );
              })}
            </div>
          </section>

          {/* Personalize your device Card */}
          <section
            data-odion-block="true"
            style={borderlessBlockStyle}
            className="rounded-[8px] p-4 space-y-3.5 border-0 outline-none"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-[15.5px] font-semibold">Personalize your device</h2>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => wallpaperFileInputRef.current?.click()}
                  style={{
                    backgroundColor: palette.buttonBg,
                    border: "none",
                    color: palette.text,
                  }}
                  className="h-[30px] px-3 rounded-[6px] text-[12px] font-medium inline-flex items-center gap-1.5 cursor-pointer hover:opacity-90 transition-opacity shrink-0"
                >
                  <ImagePlus className="w-3.5 h-3.5 text-black dark:text-white" />
                  <span>Import image</span>
                </button>
                {settings.dreamScene && (
                  <button
                    type="button"
                    disabled={isImportingDreamScene}
                    onClick={() => dreamSceneFileInputRef.current?.click()}
                    style={{
                      backgroundColor: palette.buttonBg,
                      border: "none",
                      color: palette.text,
                    }}
                    className="h-[30px] px-3 rounded-[6px] text-[12px] font-medium inline-flex items-center gap-1.5 cursor-pointer hover:opacity-90 disabled:opacity-50 transition-opacity shrink-0"
                  >
                    <Film className="w-3.5 h-3.5 text-black dark:text-white" />
                    <span>{isImportingDreamScene ? "Checking..." : "Import video"}</span>
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {displayedWallpapers.map((theme) => {
                const selected = currentWallpaperId === theme.id;
                const previewSrc = theme.isSpotlight
                  ? spotlight.currentPhoto.thumbnailUrl || spotlight.currentPhoto.imageUrl
                  : theme.image;
                return (
                  <button
                    key={theme.id}
                    type="button"
                    onClick={() => handleSelectWallpaper(theme)}
                    title={theme.label}
                    className={`relative aspect-[16/10] rounded-[6px] overflow-hidden border-2 transition-all cursor-pointer group ${
                      selected
                        ? "border-[#0067b8] dark:border-[#4cc2ff] ring-2 ring-[#0067b8]/25 dark:ring-[#4cc2ff]/25"
                        : "border-black/10 dark:border-white/10 hover:border-black/30 dark:hover:border-white/30"
                    }`}
                  >
                    <img
                      src={previewSrc}
                      alt={theme.label}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    {theme.isSpotlight && (
                      <span className="absolute left-1.5 top-1.5 px-1.5 py-0.5 rounded-[4px] bg-black/60 text-white text-[9.5px] font-semibold flex items-center gap-1 backdrop-blur-sm">
                        <Sparkles className="w-2.5 h-2.5 text-white" />
                        Spotlight
                      </span>
                    )}
                    {theme.isCustom && (
                      <span className="absolute left-1.5 top-1.5 px-1.5 py-0.5 rounded-[4px] bg-black/60 text-white text-[9.5px] font-semibold backdrop-blur-sm">
                        Custom
                      </span>
                    )}
                    <div
                      className={`absolute right-1.5 bottom-1.5 w-[38%] h-[42%] rounded-[3px] ${theme.taskbarBg} border border-black/15 dark:border-white/20 shadow-xs flex items-end p-1`}
                    >
                      <span
                        className="w-full h-[3px] rounded-full"
                        style={{ backgroundColor: theme.accent }}
                      />
                    </div>
                  </button>
                );
              })}

              {settings.dreamScene && dreamScene.record && (
                <button
                  type="button"
                  onClick={handleSelectDreamSceneWallpaper}
                  title={`DreamScene: ${dreamScene.record.name}`}
                  className={`relative aspect-[16/10] rounded-[6px] overflow-hidden border-2 transition-all cursor-pointer group bg-black ${
                    currentWallpaperId === DREAMSCENE_WALLPAPER_ID
                      ? "border-[#0067b8] dark:border-[#4cc2ff] ring-2 ring-[#0067b8]/25 dark:ring-[#4cc2ff]/25"
                      : "border-black/10 dark:border-white/10 hover:border-black/30 dark:hover:border-white/30"
                  }`}
                >
                  <video
                    src={dreamScene.record.objectUrl}
                    autoPlay={!settings.dreamScenePaused}
                    loop
                    muted
                    playsInline
                    className="w-full h-full object-cover"
                  />
                  <span className="absolute left-1.5 top-1.5 px-1.5 py-0.5 rounded-[4px] bg-black/65 text-white text-[9.5px] font-semibold flex items-center gap-1 backdrop-blur-sm">
                    <Film className="w-2.5 h-2.5 text-white" />
                    DreamScene
                  </span>
                </button>
              )}
            </div>

            <div
              style={{ borderTop: `0.5px solid ${palette.divider}` }}
              className="pt-2.5 flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-2.5">
                <Paintbrush className="w-4 h-4 text-black dark:text-white" />
                <span className="text-[13px] font-medium">Color mode</span>
              </div>
              <WinUISelect
                value={settings.theme}
                onChange={(e) => {
                  const mode = e.target.value as "light" | "dark";
                  if (settings.dynamicThemesEnabled) {
                    updateSetting("dynamicThemesEnabled", false);
                  }
                  updateSetting("theme", mode);
                  showAppToast(`Switched color mode to ${mode === "light" ? "Day" : "Night"}`, {
                    appName: "Preferences",
                  });
                }}
                aria-label="Color mode"
                className="h-8 text-[13px] cursor-pointer"
              >
                <option value="light">Day</option>
                <option value="dark">Night</option>
              </WinUISelect>
            </div>
          </section>
        </div>

        {/* Right Column */}
        <div className="space-y-4">
          {/* Bluetooth devices Card */}
          <section
            data-odion-block="true"
            style={borderlessBlockStyle}
            className="rounded-[8px] overflow-hidden border-0 outline-none"
          >
            <div className="px-4 pt-4 pb-2.5">
              <h2 className="text-[15.5px] font-semibold">Bluetooth devices</h2>
              <p style={{ color: palette.textMuted }} className="text-[12px] mt-0.5">
                Manage, add, and remove devices
              </p>
            </div>

            <div
              style={{ borderTop: `0.5px solid ${palette.divider}` }}
              className="px-4 py-3 flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                <Bluetooth className="w-4 h-4 text-black dark:text-white shrink-0" />
                <div className="min-w-0">
                  <div className="text-[13px] font-medium">Bluetooth</div>
                  <div style={{ color: palette.textMuted }} className="text-[11.5px] truncate">
                    {odionState.bluetoothEnabled
                      ? `Discoverable as "${odionState.deviceName.toUpperCase()}"`
                      : "Bluetooth is turned off"}
                  </div>
                </div>
              </div>
              <WinUIToggleSwitch
                checked={odionState.bluetoothEnabled}
                label="Bluetooth"
                onToggle={() =>
                  updateOdionState({ bluetoothEnabled: !odionState.bluetoothEnabled })
                }
              />
            </div>

            <div
              style={{ borderTop: `0.5px solid ${palette.divider}` }}
              className="px-4 py-3 flex items-center justify-between gap-3"
            >
              <button
                type="button"
                onClick={() => selectPage("network")}
                className="text-[13px] font-medium hover:underline cursor-pointer border-none bg-transparent p-0"
              >
                View all devices ({totalBtDevices})
              </button>
              <button
                type="button"
                onClick={() => selectPage("network")}
                className="p-1 rounded hover:bg-black/[0.05] dark:hover:bg-white/[0.08] cursor-pointer border-none bg-transparent"
                aria-label="Open Bluetooth and devices"
              >
                <ChevronRight className="w-4 h-4 text-black/65 dark:text-white/65" />
              </button>
            </div>
          </section>

          {/* Cloud storage Card */}
          <section
            data-odion-block="true"
            style={borderlessBlockStyle}
            className="rounded-[8px] p-4 space-y-2.5 border-0 outline-none"
          >
            <div className="w-8 h-8 rounded-[6px] bg-black/[0.06] dark:bg-white/[0.1] flex items-center justify-center text-black dark:text-white">
              <Cloud className="w-4 h-4 text-black dark:text-white" />
            </div>
            <div>
              <h2 className="text-[15.5px] font-semibold">Cloud storage</h2>
              <p
                style={{ color: palette.textMuted }}
                className="text-[12.5px] mt-1 leading-relaxed"
              >
                Make sure Cloud Drive is synced and running on your PC so you can see your storage
                details here.
              </p>
            </div>
            <div className="pt-1 flex items-center gap-2">
              <button
                type="button"
                onClick={() => selectPage("system")}
                style={{
                  backgroundColor: palette.buttonBg,
                  border: "none",
                  color: palette.text,
                }}
                className="h-[30px] px-3 rounded-[5px] text-[12.5px] font-medium cursor-pointer hover:opacity-90 transition-opacity"
              >
                Open System
              </button>
            </div>
          </section>

          {/* Sodium Workspace Apps Card */}
          <section
            data-odion-block="true"
            style={borderlessBlockStyle}
            className="rounded-[8px] p-4 space-y-2.5 border-0 outline-none"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-[15.5px] font-semibold">Sodium Workspace Apps</h2>
              <button
                type="button"
                onClick={() => selectPage("apps")}
                className="text-[12px] font-medium hover:underline cursor-pointer border-none bg-transparent p-0 text-black dark:text-white"
              >
                All apps
              </button>
            </div>
            <p style={{ color: palette.textMuted }} className="text-[12.5px] leading-relaxed">
              Create documents, edit HTML & CSS, draw on Ink Canvas, and manage media right inside
              your workstation.
            </p>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              {installedWorkspaceQuickApps.length > 0 ? (
                installedWorkspaceQuickApps.map((app) => (
                  <button
                    key={app.route}
                    type="button"
                    onClick={() => navigate(app.route)}
                    style={{
                      backgroundColor: palette.buttonBg,
                      border: "none",
                      color: palette.text,
                    }}
                    className="h-[28px] px-2.5 rounded-[5px] text-[12px] font-medium transition-opacity hover:opacity-85 cursor-pointer"
                  >
                    {app.label}
                  </button>
                ))
              ) : (
                <span style={{ color: palette.textMuted }} className="text-[12px]">
                  All quick workspace apps are uninstalled. Reinstall them from Apps and Features.
                </span>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );

  const renderSystem = () => (
    <div className="max-w-[780px] space-y-5">
      <div>
        <h1 className="text-[26px] font-semibold tracking-[-0.015em] leading-tight">System</h1>
        <p style={{ color: palette.textMuted }} className="text-[13px] mt-1">
          Display, audio output, and power controls
        </p>
      </div>

      {/* Block 1: Sliders */}
      <section
        data-odion-block="true"
        data-odion-setting="display-brightness"
        aria-label="Display and sound sliders"
        style={borderlessBlockStyle}
        className={`rounded-[8px] overflow-hidden border-0 outline-none transition-shadow ${
          highlightedSettingKey === "display-brightness" || highlightedSettingKey === "sound-volume"
            ? "ring-2 ring-[#0067b8] dark:ring-[#4cc2ff]"
            : ""
        }`}
      >
        <div className="px-4 py-4 space-y-2.5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <Sun className="w-[18px] h-[18px] text-black dark:text-white shrink-0" />
              <div className="min-w-0">
                <div className="text-[13.5px] font-medium">Display brightness</div>
                <div style={{ color: palette.textMuted }} className="text-[12px]">
                  Adjust brightness of the built-in display
                </div>
              </div>
            </div>
            <span className="text-[13px] font-semibold tabular-nums shrink-0">
              {odionState.brightness}%
            </span>
          </div>
          <div className="pl-7 pr-1">
            <WinUISlider
              label="Display brightness"
              min={20}
              max={100}
              value={odionState.brightness}
              onChange={(val) => updateOdionState({ brightness: val })}
            />
          </div>
        </div>

        <div
          style={{ borderTop: `0.5px solid ${palette.divider}` }}
          className="px-4 py-4 space-y-2.5"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => updateOdionState({ soundMuted: !odionState.soundMuted })}
                aria-label={odionState.soundMuted ? "Unmute sound" : "Mute sound"}
                className="w-7 h-7 -ml-1.5 rounded-[5px] flex items-center justify-center hover:bg-black/[0.06] dark:hover:bg-white/[0.1] text-black dark:text-white transition-colors cursor-pointer border-none bg-transparent shrink-0"
              >
                {odionState.soundMuted || odionState.soundVolume === 0 ? (
                  <VolumeX className="w-[18px] h-[18px] text-black dark:text-white" />
                ) : (
                  <Volume2 className="w-[18px] h-[18px] text-black dark:text-white" />
                )}
              </button>
              <div className="min-w-0">
                <div className="text-[13.5px] font-medium">Sound output volume</div>
                <div style={{ color: palette.textMuted }} className="text-[12px]">
                  Speakers (Realtek High Definition Audio)
                </div>
              </div>
            </div>
            <span className="text-[13px] font-semibold tabular-nums shrink-0">
              {odionState.soundMuted ? "Muted" : `${odionState.soundVolume}%`}
            </span>
          </div>
          <div className="pl-7 pr-1">
            <WinUISlider
              label="Sound output volume"
              min={0}
              max={100}
              value={odionState.soundMuted ? 0 : odionState.soundVolume}
              onChange={(val) =>
                updateOdionState({
                  soundVolume: val,
                  soundMuted: val === 0,
                })
              }
            />
          </div>
        </div>
      </section>

      {/* Block 2 & 3: Individual Power and display toggles */}
      <section className="space-y-2.5" aria-label="Power and display toggles">
        <div
          data-odion-block="true"
          data-odion-setting="energy-saver"
          style={borderlessBlockStyle}
          className={`rounded-[8px] px-4 py-3.5 flex items-center justify-between gap-4 border-0 outline-none transition-shadow ${
            highlightedSettingKey === "energy-saver"
              ? "ring-2 ring-[#0067b8] dark:ring-[#4cc2ff]"
              : ""
          }`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <Gauge className="w-[18px] h-[18px] text-black dark:text-white shrink-0" />
            <div className="min-w-0">
              <div className="text-[13.5px] font-medium">Energy saver</div>
              <div style={{ color: palette.textMuted }} className="text-[12px]">
                Extend battery life by limiting background activity and notifications
              </div>
            </div>
          </div>
          <WinUIToggleSwitch
            checked={odionState.energySaver}
            label="Energy saver"
            onToggle={() => updateOdionState({ energySaver: !odionState.energySaver })}
          />
        </div>

        <div
          data-odion-block="true"
          data-odion-setting="night-light"
          style={borderlessBlockStyle}
          className={`rounded-[8px] px-4 py-3.5 flex items-center justify-between gap-4 border-0 outline-none transition-shadow ${
            highlightedSettingKey === "night-light"
              ? "ring-2 ring-[#0067b8] dark:ring-[#4cc2ff]"
              : ""
          }`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <Moon className="w-[18px] h-[18px] text-black dark:text-white shrink-0" />
            <div className="min-w-0">
              <div className="text-[13.5px] font-medium">Night light</div>
              <div style={{ color: palette.textMuted }} className="text-[12px]">
                Use warmer colors to help block blue light
              </div>
            </div>
          </div>
          <WinUIToggleSwitch
            checked={odionState.nightLight}
            label="Night light"
            onToggle={() => updateOdionState({ nightLight: !odionState.nightLight })}
          />
        </div>
      </section>
    </div>
  );

  const renderNetwork = () => (
    <div className="max-w-[780px] space-y-6">
      <div>
        <h1 className="text-[26px] font-semibold tracking-[-0.015em] leading-tight">
          Network and connection
        </h1>
      </div>

      {/* Section 1: Network connection */}
      <section className="space-y-3">
        <h2 className="text-[15px] font-semibold">Network connection</h2>

        {/* Block 1: Banner */}
        <div
          data-odion-block="true"
          style={borderlessBlockStyle}
          className="rounded-[8px] p-4 flex flex-wrap items-center justify-between gap-4 border-0 outline-none"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-10 h-10 rounded-[8px] bg-black/[0.06] dark:bg-white/[0.1] text-black dark:text-white flex items-center justify-center shrink-0">
              {odionState.airplaneMode ? (
                <WifiOff className="w-5 h-5 text-black dark:text-white" />
              ) : (
                <CheckCircle2 className="w-5 h-5 text-black dark:text-white" />
              )}
            </div>
            <div className="min-w-0">
              <div className="text-[15px] font-semibold leading-snug">
                {odionState.airplaneMode ? "Airplane mode is on" : "You are all connected!"}
              </div>
              <div style={{ color: palette.textMuted }} className="text-[12.5px] mt-0.5">
                {odionState.airplaneMode
                  ? "Wireless radios are turned off · Turn off Airplane mode to reconnect"
                  : odionState.meteredConnection
                    ? "Ethernet 10Gb · Internet access · Metered connection"
                    : "Ethernet 10Gb · Internet access available"}
              </div>
            </div>
          </div>

          {odionState.airplaneMode && (
            <button
              type="button"
              onClick={() => updateOdionState({ airplaneMode: false })}
              className="fluent-btn-primary h-[32px] px-3.5 rounded-[6px] text-[12.5px] font-semibold cursor-pointer shrink-0 border-none"
            >
              Turn off
            </button>
          )}
        </div>

        {/* Block 2: Mobile hotspot */}
        <div
          data-odion-block="true"
          data-odion-setting="mobile-hotspot"
          style={borderlessBlockStyle}
          className={`rounded-[8px] px-4 py-3.5 flex items-center justify-between gap-4 border-0 outline-none transition-shadow ${
            highlightedSettingKey === "mobile-hotspot"
              ? "ring-2 ring-[#0067b8] dark:ring-[#4cc2ff]"
              : ""
          }`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <Radio className="w-[18px] h-[18px] text-black dark:text-white shrink-0" />
            <div className="min-w-0">
              <div className="text-[13.5px] font-medium">Mobile hotspot</div>
              <div style={{ color: palette.textMuted }} className="text-[12px]">
                Share your internet connection over Wi-Fi with nearby devices
              </div>
            </div>
          </div>
          <WinUIToggleSwitch
            checked={odionState.mobileHotspot}
            label="Mobile hotspot"
            onToggle={() =>
              updateOdionState({
                mobileHotspot: !odionState.mobileHotspot,
                airplaneMode: !odionState.mobileHotspot ? false : odionState.airplaneMode,
              })
            }
          />
        </div>

        {/* Block 3: Airplane mode */}
        <div
          data-odion-block="true"
          data-odion-setting="airplane-mode"
          style={borderlessBlockStyle}
          className={`rounded-[8px] px-4 py-3.5 flex items-center justify-between gap-4 border-0 outline-none transition-shadow ${
            highlightedSettingKey === "airplane-mode"
              ? "ring-2 ring-[#0067b8] dark:ring-[#4cc2ff]"
              : ""
          }`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <Plane className="w-[18px] h-[18px] text-black dark:text-white shrink-0" />
            <div className="min-w-0">
              <div className="text-[13.5px] font-medium">Airplane mode</div>
              <div style={{ color: palette.textMuted }} className="text-[12px]">
                Stop all wireless communication
              </div>
            </div>
          </div>
          <WinUIToggleSwitch
            checked={odionState.airplaneMode}
            label="Airplane mode"
            onToggle={() =>
              updateOdionState({
                airplaneMode: !odionState.airplaneMode,
                mobileHotspot: !odionState.airplaneMode ? false : odionState.mobileHotspot,
              })
            }
          />
        </div>

        {/* Block 4: Metered connection */}
        <div
          data-odion-block="true"
          data-odion-setting="metered-connection"
          style={borderlessBlockStyle}
          className={`rounded-[8px] px-4 py-3.5 flex items-center justify-between gap-4 border-0 outline-none transition-shadow ${
            highlightedSettingKey === "metered-connection"
              ? "ring-2 ring-[#0067b8] dark:ring-[#4cc2ff]"
              : ""
          }`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <FluentWifiIcon className="w-[18px] h-[18px] text-black dark:text-white shrink-0" />
            <div className="min-w-0">
              <div className="text-[13.5px] font-medium">Metered connection</div>
              <div style={{ color: palette.textMuted }} className="text-[12px]">
                Some apps might work differently to reduce data usage
              </div>
            </div>
          </div>
          <WinUIToggleSwitch
            checked={odionState.meteredConnection}
            label="Metered connection"
            onToggle={() => updateOdionState({ meteredConnection: !odionState.meteredConnection })}
          />
        </div>
      </section>

      {/* Section 2: Bluetooth devices */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-[15px] font-semibold">Bluetooth devices</h2>
          <div className="flex items-center gap-2 text-[12px]">
            <Bluetooth className="w-3.5 h-3.5 text-black dark:text-white" />
            <WinUIToggleSwitch
              checked={odionState.bluetoothEnabled}
              label="Bluetooth"
              onToggle={() => updateOdionState({ bluetoothEnabled: !odionState.bluetoothEnabled })}
            />
          </div>
        </div>

        {/* Block 3: Bluetooth device categories */}
        <div
          data-odion-block="true"
          data-odion-setting="bluetooth-devices"
          style={borderlessBlockStyle}
          className={`rounded-[8px] overflow-hidden border-0 outline-none transition-shadow ${
            highlightedSettingKey === "bluetooth-devices"
              ? "ring-2 ring-[#0067b8] dark:ring-[#4cc2ff]"
              : ""
          }`}
        >
          {btCategories.map((cat, idx) => {
            const CatIcon = BLUETOOTH_CATEGORY_ICONS[cat.id];
            const isExpanded = expandedBtCategory === cat.id;
            const connectedCount = cat.items.filter((i) => i.connected).length;

            return (
              <div
                key={cat.id}
                style={idx > 0 ? { borderTop: `0.5px solid ${palette.divider}` } : undefined}
              >
                <button
                  type="button"
                  aria-expanded={isExpanded}
                  onClick={() => setExpandedBtCategory(isExpanded ? null : cat.id)}
                  className="w-full px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-black/[0.03] dark:hover:bg-white/[0.06] transition-colors cursor-pointer border-none bg-transparent text-left"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <CatIcon className="w-[18px] h-[18px] text-black dark:text-white shrink-0" />
                    <div className="min-w-0">
                      <div className="text-[13.5px] font-medium truncate">{cat.label}</div>
                      <div style={{ color: palette.textMuted }} className="text-[12px] truncate">
                        {cat.subtitle} · {connectedCount} connected
                      </div>
                    </div>
                  </div>
                  {isExpanded ? (
                    <ChevronDown className="w-4 h-4 shrink-0 text-black/70 dark:text-white/70" />
                  ) : (
                    <ChevronRight className="w-4 h-4 shrink-0 text-black/70 dark:text-white/70" />
                  )}
                </button>

                {isExpanded && (
                  <div
                    style={{ borderTop: `0.5px solid ${palette.divider}` }}
                    className="px-4 py-2.5 pl-11 space-y-2 bg-black/[0.02] dark:bg-white/[0.05]"
                  >
                    {cat.items.map((item) => (
                      <div key={item.id} className="py-1.5 flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <div className="text-[13px] font-medium truncate">{item.name}</div>
                          <div style={{ color: palette.textMuted }} className="text-[11.5px]">
                            {item.detail} · {item.connected ? "Connected" : "Paired"}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => toggleBtItemConnection(cat.id, item.id)}
                          style={{
                            backgroundColor: palette.buttonBg,
                            border: "none",
                            color: palette.text,
                          }}
                          className="h-[28px] px-3 rounded-[5px] text-[12px] font-medium cursor-pointer shrink-0 hover:opacity-90 transition-opacity"
                        >
                          {item.connected ? "Disconnect" : "Connect"}
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );

  const renderApps = () => (
    <div className="max-w-[820px] space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[26px] font-semibold tracking-[-0.015em] leading-tight">
            Apps and Features
          </h1>
          <p style={{ color: palette.textMuted }} className="text-[13px] mt-1">
            {installedAppCount} of {osAppCatalog.length} OS apps installed · Manage or uninstall
            apps
          </p>
        </div>

        {uninstalledAppIds.length > 0 && (
          <button
            type="button"
            onClick={() => {
              resetInstalledApps();
              showAppToast("Restored all OS apps", { appName: "Preferences" });
            }}
            style={{
              backgroundColor: palette.buttonBg,
              border: "none",
              color: palette.text,
            }}
            className="h-[32px] px-3 rounded-[6px] text-[12.5px] font-medium inline-flex items-center gap-1.5 cursor-pointer hover:opacity-90 transition-opacity"
          >
            <RotateCcw className="w-3.5 h-3.5 text-black dark:text-white" />
            <span>Restore all</span>
          </button>
        )}
      </div>

      {/* Search & Filter block */}
      <section
        data-odion-block="true"
        style={borderlessBlockStyle}
        className="rounded-[8px] p-3.5 flex flex-wrap items-center justify-between gap-3 border-0 outline-none"
      >
        <div className="app-search-box flex-1 min-w-[200px] h-[34px] px-3 rounded-[6px] flex items-center gap-2 transition-colors">
          <FluentSearchIcon className="w-[15px] h-[15px] text-[#111827] dark:text-white shrink-0 pointer-events-none" />
          <input
            type="text"
            aria-label="Search apps"
            value={appsSearchQuery}
            onChange={(e) => setAppsSearchQuery(e.target.value)}
            placeholder="Search apps in Sodium OS"
            className="flex-1 min-w-0 !bg-transparent text-[13px] !outline-none !border-none !shadow-none text-black dark:text-white placeholder:text-black/55 dark:placeholder:text-white/75"
          />
          {appsSearchQuery && (
            <button
              type="button"
              aria-label="Clear app search"
              onClick={() => setAppsSearchQuery("")}
              className="p-0.5 rounded hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer border-none bg-transparent"
            >
              <X className="w-3.5 h-3.5 text-black dark:text-white" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          {(
            [
              { id: "all", label: `All (${osAppCatalog.length})` },
              { id: "installed", label: `Installed (${installedAppCount})` },
              {
                id: "uninstalled",
                label: `Uninstalled (${osAppCatalog.length - installedAppCount})`,
              },
            ] as const
          ).map((tab) => {
            const active = appsFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setAppsFilter(tab.id)}
                style={{
                  backgroundColor: active
                    ? isDark
                      ? "rgba(255, 255, 255, 0.2)"
                      : "rgba(0, 0, 0, 0.11)"
                    : "transparent",
                  border: "none",
                  color: palette.text,
                }}
                className="h-[30px] px-3 rounded-[5px] text-[12px] font-medium cursor-pointer transition-colors hover:bg-black/[0.06] dark:hover:bg-white/[0.08]"
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* Apps catalog list */}
      <section
        data-odion-block="true"
        style={borderlessBlockStyle}
        className="rounded-[8px] overflow-hidden border-0 outline-none"
      >
        {filteredOsApps.length === 0 ? (
          <div className="p-8 text-center space-y-1.5">
            <FluentAppsIcon className="w-6 h-6 mx-auto text-black dark:text-white opacity-75" />
            <div className="text-[14px] font-medium">No matching apps found</div>
            <p style={{ color: palette.textMuted }} className="text-[12.5px]">
              Try adjusting your search or filter.
            </p>
          </div>
        ) : (
          filteredOsApps.map((app, idx) => {
            const uninstalled = isAppUninstalled(app.id, uninstalledAppIds);
            const uninstallable = isAppUninstallable(app);
            const iconRenderer = START_APP_ICONS[app.id];

            return (
              <div
                key={app.id}
                style={idx > 0 ? { borderTop: `0.5px solid ${palette.divider}` } : undefined}
                className="px-4 py-3 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`w-9 h-9 rounded-[7px] bg-black/[0.04] dark:bg-white/[0.06] flex items-center justify-center shrink-0 ${
                      uninstalled ? "opacity-45 grayscale" : ""
                    }`}
                  >
                    {iconRenderer ? (
                      iconRenderer("w-6 h-6")
                    ) : (
                      <FluentAppsIcon className="w-5 h-5 text-black dark:text-white" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-[13.5px] font-medium truncate">{app.label}</span>
                      {!uninstallable && (
                        <span
                          style={{
                            backgroundColor: palette.buttonBg,
                            color: palette.textMuted,
                          }}
                          className="px-1.5 py-0.5 rounded-[4px] text-[10.5px] font-medium shrink-0"
                        >
                          System app
                        </span>
                      )}
                      {uninstalled && (
                        <span
                          style={{
                            backgroundColor: palette.buttonBg,
                            color: palette.textMuted,
                          }}
                          className="px-1.5 py-0.5 rounded-[4px] text-[10.5px] font-medium shrink-0"
                        >
                          Uninstalled
                        </span>
                      )}
                    </div>
                    <div style={{ color: palette.textMuted }} className="text-[11.5px] truncate">
                      {app.route || app.externalUrl || "Sodium OS Application"}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {!uninstalled && (app.route || app.externalUrl) && (
                    <button
                      type="button"
                      onClick={() => {
                        if (app.externalUrl) {
                          showAppToast(`External link: ${app.externalUrl}`, { appName: app.label });
                          return;
                        }
                        if (app.route) navigate(app.route);
                      }}
                      style={{
                        backgroundColor: palette.buttonBg,
                        border: "none",
                        color: palette.text,
                      }}
                      className="h-[30px] px-3 rounded-[5px] text-[12px] font-medium inline-flex items-center gap-1.5 cursor-pointer hover:opacity-90 transition-opacity"
                    >
                      <span>Open</span>
                      <ExternalLink className="w-3 h-3 text-black dark:text-white" />
                    </button>
                  )}

                  {uninstalled ? (
                    <button
                      type="button"
                      onClick={() => handleReinstallApp(app.id, app.label)}
                      style={{
                        backgroundColor: palette.buttonBg,
                        border: "none",
                        color: palette.text,
                      }}
                      className="h-[30px] px-3 rounded-[5px] text-[12px] font-medium inline-flex items-center gap-1.5 cursor-pointer hover:opacity-90 transition-opacity"
                    >
                      <RotateCcw className="w-3.5 h-3.5 text-black dark:text-white" />
                      <span>Reinstall</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={!uninstallable}
                      aria-label={`Uninstall ${app.label}${app.id === "app-notepad" ? " (text editor)" : ""}`}
                      onClick={() => handleUninstallApp(app.id, app.label, app.route)}
                      style={{
                        backgroundColor: palette.buttonBg,
                        border: "none",
                        color: palette.text,
                      }}
                      className={`h-[30px] px-3 rounded-[5px] text-[12px] font-medium inline-flex items-center gap-1.5 transition-opacity ${
                        uninstallable
                          ? "cursor-pointer hover:opacity-90"
                          : "opacity-40 cursor-not-allowed"
                      }`}
                    >
                      <Trash2 className="w-3.5 h-3.5 text-black dark:text-white" />
                      <span>Uninstall</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </section>
    </div>
  );

  const renderAccounts = () => (
    <div className="max-w-[780px] space-y-5">
      <div>
        <h1 className="text-[26px] font-semibold tracking-[-0.015em] leading-tight">Accounts</h1>
        <p style={{ color: palette.textMuted }} className="text-[13px] mt-1">
          Manage display name and profile picture for your running Sodium account
        </p>
      </div>

      {/* Block 1: Running account & avatar */}
      <section
        data-odion-block="true"
        style={borderlessBlockStyle}
        className="rounded-[8px] p-5 space-y-4 border-0 outline-none"
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <div className="w-16 h-16 rounded-full bg-black/[0.08] dark:bg-white/[0.12] flex items-center justify-center overflow-hidden shrink-0">
              {resolvedProfile.avatarUrl ? (
                <img
                  src={resolvedProfile.avatarUrl}
                  alt={resolvedProfile.displayName}
                  className="w-full h-full object-cover"
                />
              ) : (
                <User className="w-7 h-7 text-black dark:text-white" />
              )}
            </div>
            <div className="min-w-0">
              <div className="text-[17px] font-semibold truncate">
                {resolvedProfile.displayName}
              </div>
              <div style={{ color: palette.textMuted }} className="text-[12.5px] truncate">
                {resolvedProfile.email}
              </div>
              <div style={{ color: palette.textMuted }} className="text-[11.5px] mt-0.5">
                {session?.user
                  ? "Signed-in account · Local profile synced"
                  : "Local administrator account"}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label
              style={{
                backgroundColor: palette.buttonBg,
                border: "none",
                color: palette.text,
              }}
              className="h-[32px] px-3.5 rounded-[6px] text-[12.5px] font-medium inline-flex items-center gap-1.5 cursor-pointer hover:opacity-90 transition-opacity"
            >
              <Camera className="w-3.5 h-3.5 text-black dark:text-white" />
              <span>Change picture</span>
              <input
                type="file"
                accept="image/*"
                aria-label="Change profile picture"
                onChange={handleAvatarFileChange}
                className="sr-only"
              />
            </label>

            {(odionState.userAvatar || resolvedProfile.avatarUrl) && (
              <button
                type="button"
                onClick={() => {
                  updateOdionState({ userAvatar: "" });
                  showAppToast("Profile picture removed", { appName: "Preferences" });
                }}
                style={{
                  backgroundColor: palette.buttonBg,
                  border: "none",
                  color: palette.text,
                }}
                className="h-[32px] px-3 rounded-[6px] text-[12.5px] font-medium inline-flex items-center gap-1.5 cursor-pointer hover:opacity-90 transition-opacity"
              >
                <Trash2 className="w-3.5 h-3.5 text-black dark:text-white" />
                <span>Remove</span>
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Block 2: Rename running account */}
      <form
        onSubmit={handleSaveAccountProfile}
        data-odion-block="true"
        style={borderlessBlockStyle}
        className="rounded-[8px] p-5 space-y-4 border-0 outline-none"
      >
        <div>
          <h2 className="text-[15px] font-semibold">Profile details</h2>
          <p style={{ color: palette.textMuted }} className="text-[12px] mt-0.5">
            Changes update across Begin menu, Lock screen, and About Sodium immediately
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="odion-account-display-name"
              style={{ color: palette.textMuted }}
              className="block text-[12px] font-medium mb-1.5"
            >
              Display name
            </label>
            <input
              id="odion-account-display-name"
              type="text"
              aria-label="Display name"
              value={accountNameDraft}
              onChange={(e) => setAccountNameDraft(e.target.value)}
              style={{ backgroundColor: palette.inputBg }}
              className="w-full h-[36px] px-3 rounded-[6px] text-[13.5px] outline-none border-none text-black dark:text-white"
              placeholder="Enter display name"
            />
          </div>

          <div>
            <label
              htmlFor="odion-account-email"
              style={{ color: palette.textMuted }}
              className="block text-[12px] font-medium mb-1.5"
            >
              Account email
            </label>
            <input
              id="odion-account-email"
              type="text"
              aria-label="Account email"
              disabled={Boolean(session?.user?.email)}
              value={session?.user?.email || accountEmailDraft}
              onChange={(e) => setAccountEmailDraft(e.target.value)}
              style={{ backgroundColor: palette.inputBg }}
              className={`w-full h-[36px] px-3 rounded-[6px] text-[13.5px] outline-none border-none text-black dark:text-white ${
                session?.user?.email ? "opacity-65 cursor-not-allowed" : ""
              }`}
              placeholder="Unregistered Account"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <button
            type="button"
            onClick={() => navigate("/auth")}
            style={{
              backgroundColor: palette.buttonBg,
              border: "none",
              color: palette.text,
            }}
            className="h-[32px] px-3.5 rounded-[6px] text-[12.5px] font-medium inline-flex items-center gap-1.5 cursor-pointer hover:opacity-90 transition-opacity"
          >
            <FluentUserIcon className="w-3.5 h-3.5 text-black dark:text-white" />
            <span>{session?.user ? "Manage sign-in" : "Sign in with account"}</span>
          </button>

          <button
            type="submit"
            className="fluent-btn-primary h-[32px] px-4 rounded-[6px] text-[12.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer border-none"
          >
            <Check className="w-3.5 h-3.5" />
            <span>Save changes</span>
          </button>
        </div>
      </form>
    </div>
  );

  const renderTaskbarPreviewCard = (
    label: string,
    selected: boolean,
    onSelect: () => void,
    previewLocation: TaskbarLocation,
    previewAlignment: "center" | "left",
  ) => {
    const isVert = previewLocation === "left" || previewLocation === "right";
    const isFloat = Boolean(settings.floatBar);
    const barSurface = isDark
      ? "bg-[#202328]/90 border-white/15"
      : "bg-[#f4f5f7]/92 border-black/10";

    const barPosClass = isVert
      ? `${previewLocation === "left" ? (isFloat ? "left-1" : "left-0") : isFloat ? "right-1" : "right-0"} ${
          isFloat ? "top-1 bottom-1 rounded-[3px] border" : "top-0 bottom-0"
        } w-[15%] flex-col py-1.5 px-0.5`
      : `${previewLocation === "top" ? (isFloat ? "top-1" : "top-0") : isFloat ? "bottom-1" : "bottom-0"} ${
          isFloat ? "left-1 right-1 rounded-[3px] border" : "left-0 right-0"
        } h-[18%] flex-row px-1.5 py-0.5`;

    const alignClass = previewAlignment === "left" ? "justify-start" : "justify-center";
    const dotEdgeBorder = isFloat
      ? ""
      : previewLocation === "bottom"
        ? "border-t"
        : previewLocation === "top"
          ? "border-b"
          : previewLocation === "left"
            ? "border-r"
            : "border-l";

    return (
      <button
        key={label}
        type="button"
        aria-label={label}
        aria-pressed={selected}
        onClick={onSelect}
        className="group text-left cursor-pointer border-none bg-transparent p-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0067b8] dark:focus-visible:outline-[#4cc2ff]"
      >
        <div
          className={`relative aspect-[16/10] w-full rounded-[6px] overflow-hidden bg-[#0f172a] transition-all ${
            selected
              ? "border-2 border-[#0067b8] dark:border-[#4cc2ff] ring-2 ring-[#0067b8]/20 dark:ring-[#4cc2ff]/20"
              : "border border-black/20 dark:border-white/15 group-hover:border-black/40 dark:group-hover:border-white/35"
          }`}
        >
          <img
            src={activeWallpaper.image}
            alt=""
            aria-hidden="true"
            className="w-full h-full object-cover"
          />
          <div
            className={`absolute flex items-center gap-[3px] backdrop-blur-xs ${barSurface} ${dotEdgeBorder} ${barPosClass} ${alignClass}`}
          >
            {[0, 1, 2, 3, 4].map((dotIdx) => (
              <span
                key={dotIdx}
                className="w-[4.5px] h-[4.5px] rounded-full bg-black/45 dark:bg-white/65 shrink-0"
              />
            ))}
          </div>
        </div>
        <div className="text-[12.5px] font-medium mt-1.5">{label}</div>
      </button>
    );
  };

  const handleResetPersonalizationDefaults = () => {
    updateSetting("dynamicThemesEnabled", DEFAULT_SETTINGS.dynamicThemesEnabled);
    updateSetting("dynamicThemesLightTime", DEFAULT_SETTINGS.dynamicThemesLightTime);
    updateSetting("dynamicThemesDarkTime", DEFAULT_SETTINGS.dynamicThemesDarkTime);
    updateSetting("desktopWallpaperFollowsTheme", DEFAULT_SETTINGS.desktopWallpaperFollowsTheme);
    updateSetting("theme", DEFAULT_SETTINGS.theme);
    updateSetting("windowsWallpaper", DEFAULT_SETTINGS.windowsWallpaper);
    updateSetting("spotlightInterval", DEFAULT_SETTINGS.spotlightInterval);
    updateSetting("spotlightTarget", DEFAULT_SETTINGS.spotlightTarget);
    updateSetting("floatBar", DEFAULT_SETTINGS.floatBar);
    updateSetting("autoHideTaskDock", DEFAULT_SETTINGS.autoHideTaskDock);
    updateSetting("smartAutoHideTaskDock", DEFAULT_SETTINGS.smartAutoHideTaskDock);
    updateSetting("dockbarOverlayWindow", DEFAULT_SETTINGS.dockbarOverlayWindow);
    updateSetting("taskbarLocation", DEFAULT_SETTINGS.taskbarLocation);
    updateSetting("taskbarAlignment", DEFAULT_SETTINGS.taskbarAlignment);
    updateSetting("taskbarSearchStyle", DEFAULT_SETTINGS.taskbarSearchStyle);
    updateSetting("taskbarTaskView", DEFAULT_SETTINGS.taskbarTaskView);
    updateSetting("taskbarWidgetsStyle", DEFAULT_SETTINGS.taskbarWidgetsStyle);
    updateSetting("taskbarDirectCommand", DEFAULT_SETTINGS.taskbarDirectCommand);
    updateSetting("dockbarMagnification", DEFAULT_SETTINGS.dockbarMagnification);
    updateSetting("dockbarMagnificationScale", DEFAULT_SETTINGS.dockbarMagnificationScale);
    updateSetting("autoHideMenuBar", DEFAULT_SETTINGS.autoHideMenuBar);
    updateSetting("menuBarSearch", DEFAULT_SETTINGS.menuBarSearch);
    updateSetting("menuBarAppTitle", DEFAULT_SETTINGS.menuBarAppTitle);
    updateSetting("menuBarWidgetsStyle", DEFAULT_SETTINGS.menuBarWidgetsStyle);
    updateSetting("menuBarTrayIcons", DEFAULT_SETTINGS.menuBarTrayIcons);
    updateSetting("menuBarDateTime", DEFAULT_SETTINGS.menuBarDateTime);
    updateSetting("menuBarUserProfile", DEFAULT_SETTINGS.menuBarUserProfile);
    writeLockBackgroundId(null);

    try {
      const rawPc = localStorage.getItem(PC_SETTINGS_STORAGE_KEY);
      const parsed = rawPc ? (JSON.parse(rawPc) as Record<string, unknown>) : {};
      localStorage.setItem(
        PC_SETTINGS_STORAGE_KEY,
        JSON.stringify({ ...parsed, selectedThemeId: DEFAULT_SETTINGS.windowsWallpaper }),
      );
      window.dispatchEvent(
        new CustomEvent("sparkle:pc-settings-updated", {
          detail: { source: "project-odion" },
        }),
      );
    } catch {
      // ignore storage errors
    }

    showAppToast("Reset personalization settings to defaults", { appName: "Preferences" });
  };

  const renderPersonalization = () => {
    const isSpotlightActive = currentWallpaperId === SPOTLIGHT_COLLECTION_THEME_ID;
    const taskbarLocation: TaskbarLocation = settings.taskbarLocation || "bottom";
    const searchStyle = settings.taskbarSearchStyle || "box";
    const isSearchVisible = searchStyle !== "hide";
    const magnificationPct = Math.round(
      (settings.dockbarMagnificationScale ?? DEFAULT_SETTINGS.dockbarMagnificationScale) * 100,
    );
    const searchIconSrc = isDark
      ? "https://hebbkx1anhila5yf.public.blob.vercel-storage.com/Dark.png-5e1aw6TgUECnUtZ4mPQmegFRSvNg6x.x-icon"
      : "https://hebbkx1anhila5yf.public.blob.vercel-storage.com/Light.png-HoVpbl8N1AMI4rRIqBouhKXe4NoTxd.x-icon";

    const categories = [
      {
        id: "personalization-desktop",
        label: "Desktop",
        description: "Themes and desktop backgrounds",
        icon: Monitor,
      },
      {
        id: "personalization-lock-screen",
        label: "Lock screen",
        description: "Clock, widgets, and lock screen appearance",
        icon: Lock,
      },
      {
        id: "personalization-dockbar",
        label: "Dockbar",
        description: "Position, size, and dock icons",
        icon: PanelBottom,
      },
      {
        id: "personalization-menubar",
        label: "Menubar",
        description: "Taskbar and menu bar options",
        icon: AppWindow,
      },
    ] as const;
    const currentCategory = categories.find(({ id }) => id === activePage);
    const isOverview = activePage === "personalization";
    const showDesktop = activePage === "personalization-desktop";
    const showLockScreen = activePage === "personalization-lock-screen";
    const showDockbar = activePage === "personalization-dockbar";
    const showMenubar = activePage === "personalization-menubar";

    return (
      <div className="max-w-[820px] space-y-6">
        <div>
          <button
            type="button"
            aria-label="Back to Personalization"
            onClick={() => selectPage("personalization")}
            className="mb-3 inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-[12.5px] font-medium text-black/65 hover:bg-black/[0.05] dark:text-white/65 dark:hover:bg-white/[0.08]"
          >
            <ChevronRight className="h-4 w-4 rotate-180" aria-hidden="true" /> Personalization
          </button>
          <h1 className="text-[26px] font-semibold tracking-[-0.015em] leading-tight">
            {currentCategory?.label ?? "Personalization"}
          </h1>
          <p style={{ color: palette.textMuted }} className="text-[13px] mt-1">
            {currentCategory?.description ??
              "Choose a category to customize your desktop experience"}
          </p>
        </div>

        {isOverview && (
          <nav aria-label="Personalization settings" className="grid grid-cols-1 gap-3">
            {categories.map(({ id, label, description, icon: Icon }) => (
              <button
                key={id}
                type="button"
                data-odion-block="true"
                style={borderlessBlockStyle}
                onClick={() => selectPage(id)}
                className="flex items-center gap-4 rounded-[8px] border-0 outline-none focus:outline-none focus-visible:outline-none pl-4 pr-3 py-2.5 text-left transition-all hover:brightness-[0.97] dark:hover:brightness-[1.08] cursor-pointer"
              >
                <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
                <span className="min-w-0 flex-1">
                  <span className="block text-[13.5px] font-medium">{label}</span>
                  <span style={{ color: palette.textMuted }} className="mt-0.5 block text-[12px]">
                    {description}
                  </span>
                </span>
                <ChevronRight className="h-4 w-4 shrink-0 opacity-60" aria-hidden="true" />
              </button>
            ))}
          </nav>
        )}

        {showDesktop && (
          <>
            {/* <block 1> Themes */}
            <section id="personalization-desktop" className="space-y-2.5 scroll-mt-4">
              <h2 className="text-[15px] font-semibold">Themes</h2>
              <div
                data-odion-block="true"
                style={borderlessBlockStyle}
                className="rounded-[8px] overflow-hidden border-0 outline-none"
              >
                <div className="p-4 space-y-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="text-[13.5px] font-medium">Select a theme to apply</div>
                      <div style={{ color: palette.textMuted }} className="text-[12px] mt-0.5">
                        Synchronizes desktop background and matching light or dark color mode
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => wallpaperFileInputRef.current?.click()}
                        style={{
                          backgroundColor: palette.buttonBg,
                          border: "none",
                          color: palette.text,
                        }}
                        className="h-[32px] px-3.5 rounded-[6px] text-[12.5px] font-medium inline-flex items-center gap-1.5 cursor-pointer hover:opacity-90 transition-opacity shrink-0"
                      >
                        <ImagePlus className="w-4 h-4 text-black dark:text-white" />
                        <span>Import image from device</span>
                      </button>
                      {settings.dreamScene && (
                        <button
                          type="button"
                          disabled={isImportingDreamScene}
                          onClick={() => dreamSceneFileInputRef.current?.click()}
                          style={{
                            backgroundColor: palette.buttonBg,
                            border: "none",
                            color: palette.text,
                          }}
                          className="h-[32px] px-3.5 rounded-[6px] text-[12.5px] font-medium inline-flex items-center gap-1.5 cursor-pointer hover:opacity-90 disabled:opacity-50 transition-opacity shrink-0"
                        >
                          <Film className="w-4 h-4 text-black dark:text-white" />
                          <span>
                            {isImportingDreamScene
                              ? "Checking video..."
                              : "Import video (DreamScene)"}
                          </span>
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                    {displayedWallpapers.map((theme) => {
                      const selected = currentWallpaperId === theme.id;
                      const previewSrc = theme.isSpotlight
                        ? spotlight.currentPhoto.thumbnailUrl || spotlight.currentPhoto.imageUrl
                        : theme.image;
                      return (
                        <div key={theme.id} className="relative group">
                          <button
                            type="button"
                            aria-pressed={selected}
                            onClick={() => handleSelectWallpaper(theme)}
                            className={`w-full rounded-[7px] overflow-hidden text-left transition-all cursor-pointer border-2 bg-black/[0.04] dark:bg-white/[0.05] ${
                              selected
                                ? "border-[#0067b8] dark:border-[#4cc2ff] ring-2 ring-[#0067b8]/20 dark:ring-[#4cc2ff]/20"
                                : "border-transparent hover:border-black/25 dark:hover:border-white/25"
                            }`}
                          >
                            <div className="relative aspect-[16/10] w-full overflow-hidden">
                              <img
                                src={previewSrc}
                                alt=""
                                aria-hidden="true"
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                              />
                            </div>
                            <div className="px-2.5 py-2 flex items-center justify-between gap-2">
                              <span className="text-[12px] font-medium truncate">
                                {theme.label}
                              </span>
                              {selected && (
                                <Check className="w-3.5 h-3.5 text-[#0067b8] dark:text-[#4cc2ff] shrink-0" />
                              )}
                            </div>
                          </button>
                          {theme.isCustom && (
                            <button
                              type="button"
                              onClick={handleRemoveCustomWallpaper}
                              aria-label="Remove imported wallpaper"
                              title="Remove imported wallpaper"
                              className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-black/65 hover:bg-black/85 text-white flex items-center justify-center cursor-pointer transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5 text-white" />
                            </button>
                          )}
                        </div>
                      );
                    })}

                    {settings.dreamScene && dreamScene.record && (
                      <div className="relative group">
                        <button
                          type="button"
                          aria-pressed={currentWallpaperId === DREAMSCENE_WALLPAPER_ID}
                          onClick={handleSelectDreamSceneWallpaper}
                          className={`w-full rounded-[7px] overflow-hidden text-left transition-all cursor-pointer border-2 bg-black/[0.04] dark:bg-white/[0.05] ${
                            currentWallpaperId === DREAMSCENE_WALLPAPER_ID
                              ? "border-[#0067b8] dark:border-[#4cc2ff] ring-2 ring-[#0067b8]/20 dark:ring-[#4cc2ff]/20"
                              : "border-transparent hover:border-black/25 dark:hover:border-white/25"
                          }`}
                        >
                          <div className="relative aspect-[16/10] w-full overflow-hidden bg-black">
                            <video
                              src={dreamScene.record.objectUrl}
                              autoPlay={!settings.dreamScenePaused}
                              loop
                              muted
                              playsInline
                              className="w-full h-full object-cover"
                            />
                            <span className="absolute left-1.5 top-1.5 px-1.5 py-0.5 rounded-[4px] bg-black/70 text-white text-[10px] font-medium flex items-center gap-1 backdrop-blur-sm">
                              <Video className="w-3 h-3 text-white" />
                              <span>
                                DreamScene ·{" "}
                                {formatDreamSceneDuration(dreamScene.record.durationSec)}
                              </span>
                            </span>
                          </div>
                          <div className="px-2.5 py-2 flex items-center justify-between gap-2">
                            <span className="text-[12px] font-medium truncate">
                              {dreamScene.record.name}
                            </span>
                            {currentWallpaperId === DREAMSCENE_WALLPAPER_ID && (
                              <Check className="w-3.5 h-3.5 text-[#0067b8] dark:text-[#4cc2ff] shrink-0" />
                            )}
                          </div>
                        </button>
                        <div className="absolute top-1.5 right-1.5 flex items-center gap-1">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              updateSetting("dreamScenePaused", !settings.dreamScenePaused);
                            }}
                            aria-label={
                              settings.dreamScenePaused
                                ? "Play DreamScene video"
                                : "Pause DreamScene video"
                            }
                            title={
                              settings.dreamScenePaused ? "Play DreamScene" : "Pause DreamScene"
                            }
                            className="w-6 h-6 rounded-full bg-black/65 hover:bg-black/85 text-white flex items-center justify-center cursor-pointer transition-colors"
                          >
                            {settings.dreamScenePaused ? (
                              <Play className="w-3 h-3 text-white" />
                            ) : (
                              <Pause className="w-3 h-3 text-white" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={(e) => void handleClearDreamScene(e)}
                            aria-label="Remove DreamScene video"
                            title="Remove DreamScene video"
                            className="w-6 h-6 rounded-full bg-black/65 hover:bg-black/85 text-white flex items-center justify-center cursor-pointer transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5 text-white" />
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                <div
                  data-odion-setting="color-mode"
                  style={{ borderTop: `0.5px solid ${palette.divider}` }}
                  className="px-4 py-3.5 space-y-3"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <Paintbrush className="w-[18px] h-[18px] text-black dark:text-white shrink-0" />
                      <div className="min-w-0">
                        <div className="text-[13.5px] font-medium">Choose your mode</div>
                        <div style={{ color: palette.textMuted }} className="text-[12px]">
                          Change the colors that appear in Sodium OS and system apps
                        </div>
                      </div>
                    </div>
                    <WinUISelect
                      aria-label="Choose your mode"
                      value={settings.theme}
                      onChange={(e) => {
                        const mode = e.target.value as "light" | "dark";
                        if (settings.dynamicThemesEnabled) {
                          updateSetting("dynamicThemesEnabled", false);
                        }
                        updateSetting("theme", mode);
                        showAppToast(
                          `Switched color mode to ${mode === "light" ? "Day" : "Night"}`,
                          {
                            appName: "Preferences",
                          },
                        );
                      }}
                      className="h-8 text-[13px] cursor-pointer"
                    >
                      <option value="light">Day</option>
                      <option value="dark">Night</option>
                    </WinUISelect>
                  </div>

                  <div className="pl-[30px] pt-0.5">
                    <WinUICheckbox
                      checked={settings.desktopWallpaperFollowsTheme !== false}
                      label="Desktop background follows theme mode"
                      description="When disabled, switching between Day and Night mode keeps your current desktop background"
                      descriptionColor={palette.textMuted}
                      onChange={(next) => {
                        updateSetting("desktopWallpaperFollowsTheme", next);
                        showAppToast(
                          next
                            ? "Desktop background will follow theme mode"
                            : "Desktop background will stay fixed when switching theme mode",
                          { appName: "Preferences" },
                        );
                      }}
                    />
                  </div>
                </div>

                {/* Dynamic Themes scheduled Light/Dark mode */}
                <div
                  data-odion-setting="dynamic-themes"
                  style={{ borderTop: `0.5px solid ${palette.divider}` }}
                  className={`px-4 py-3.5 space-y-3 transition-shadow ${
                    highlightedSettingKey === "dynamic-themes"
                      ? "ring-2 ring-inset ring-[#0067b8] dark:ring-[#4cc2ff]"
                      : ""
                  }`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <Clock className="w-[18px] h-[18px] text-black dark:text-white shrink-0" />
                      <div className="min-w-0">
                        <div className="text-[13.5px] font-medium">Dynamic Themes</div>
                        <div style={{ color: palette.textMuted }} className="text-[12px]">
                          Automatically switch between Day and Night mode on your schedule
                        </div>
                      </div>
                    </div>
                    <WinUIToggleSwitch
                      checked={Boolean(settings.dynamicThemesEnabled)}
                      label="Dynamic Themes"
                      onToggle={() => {
                        const nextEnabled = !settings.dynamicThemesEnabled;
                        updateSetting("dynamicThemesEnabled", nextEnabled);
                        showAppToast(
                          nextEnabled
                            ? `Dynamic Themes enabled (Day ${settings.dynamicThemesLightTime || "07:00"} · Night ${settings.dynamicThemesDarkTime || "19:00"})`
                            : "Dynamic Themes turned off",
                          { appName: "Preferences" },
                        );
                      }}
                    />
                  </div>

                  {settings.dynamicThemesEnabled && (
                    <div className="pl-[30px] pt-1 space-y-2.5">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <label className="flex items-center justify-between gap-2.5 rounded-[6px] px-3 py-2 bg-black/[0.03] dark:bg-white/[0.05]">
                          <span className="flex items-center gap-2 text-[12.5px] font-medium">
                            <Sun className="w-4 h-4 text-amber-500 shrink-0" />
                            <span>Day mode starts at</span>
                          </span>
                          <input
                            type="time"
                            aria-label="Day mode starts at"
                            value={settings.dynamicThemesLightTime || "07:00"}
                            onChange={(e) => {
                              if (!e.target.value) return;
                              updateSetting("dynamicThemesLightTime", e.target.value);
                            }}
                            style={{
                              backgroundColor: palette.inputBg,
                              border: `1px solid ${palette.inputBorder}`,
                              color: palette.text,
                            }}
                            className="h-8 px-2 rounded-[5px] text-[12.5px] font-medium cursor-pointer"
                          />
                        </label>
                        <label className="flex items-center justify-between gap-2.5 rounded-[6px] px-3 py-2 bg-black/[0.03] dark:bg-white/[0.05]">
                          <span className="flex items-center gap-2 text-[12.5px] font-medium">
                            <Moon className="w-4 h-4 text-[#0067b8] dark:text-[#4cc2ff] shrink-0" />
                            <span>Night mode starts at</span>
                          </span>
                          <input
                            type="time"
                            aria-label="Night mode starts at"
                            value={settings.dynamicThemesDarkTime || "19:00"}
                            onChange={(e) => {
                              if (!e.target.value) return;
                              updateSetting("dynamicThemesDarkTime", e.target.value);
                            }}
                            style={{
                              backgroundColor: palette.inputBg,
                              border: `1px solid ${palette.inputBorder}`,
                              color: palette.text,
                            }}
                            className="h-8 px-2 rounded-[5px] text-[12.5px] font-medium cursor-pointer"
                          />
                        </label>
                      </div>
                      <div style={{ color: palette.textMuted }} className="text-[11.5px]">
                        Currently scheduled:{" "}
                        <span className="font-medium text-inherit">
                          {resolveDynamicThemeForDate(
                            settings.dynamicThemesLightTime || "07:00",
                            settings.dynamicThemesDarkTime || "19:00",
                          ) === "light"
                            ? "Day mode"
                            : "Night mode"}
                        </span>
                        {" · "}Pairs automatically with Sodium Day &amp; Night wallpapers
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </section>
          </>
        )}

        {showDesktop && (
          <>
            {/* <block 2> Spotlight collection (only when Spotlight collection is active) */}
            {isSpotlightActive && (
              <section className="space-y-2.5">
                <h2 className="text-[15px] font-semibold">Spotlight collection</h2>
                <div
                  data-odion-block="true"
                  style={borderlessBlockStyle}
                  className="rounded-[8px] overflow-hidden border-0 outline-none"
                >
                  <div className="p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <Sparkles className="w-[18px] h-[18px] text-black dark:text-white shrink-0" />
                        <div className="min-w-0">
                          <div className="text-[13.5px] font-medium">
                            Choose spotlight background
                          </div>
                          <div
                            style={{ color: palette.textMuted }}
                            className="text-[12px] truncate"
                          >
                            {spotlight.currentPhoto.title} · Photo {spotlight.currentIndex + 1} of{" "}
                            {spotlight.photos.length}
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={spotlight.isFetching}
                        onClick={() => void spotlight.ensureLoaded(true)}
                        aria-label="Refresh Spotlight collection"
                        style={{
                          backgroundColor: palette.buttonBg,
                          border: "none",
                          color: palette.text,
                        }}
                        className="h-[30px] px-2.5 rounded-[5px] text-[12px] font-medium inline-flex items-center gap-1.5 cursor-pointer hover:opacity-90 disabled:opacity-50 shrink-0"
                      >
                        <RefreshCw
                          className={`w-3.5 h-3.5 text-black dark:text-white ${
                            spotlight.isFetching ? "animate-spin" : ""
                          }`}
                        />
                        <span>Refresh</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-2.5">
                      {spotlight.photos.map((photo) => {
                        const isSelectedPhoto = spotlight.currentPhoto.id === photo.id;
                        return (
                          <button
                            key={photo.id}
                            type="button"
                            aria-label={photo.title}
                            aria-pressed={isSelectedPhoto}
                            title={photo.title}
                            onClick={() => {
                              spotlight.selectPhoto(photo.id);
                              showAppToast(`Applied Spotlight photo: ${photo.title}`, {
                                appName: "Preferences",
                              });
                            }}
                            className={`relative aspect-[16/10] rounded-[6px] overflow-hidden border-2 transition-all cursor-pointer ${
                              isSelectedPhoto
                                ? "border-[#0067b8] dark:border-[#4cc2ff] ring-2 ring-[#0067b8]/20 dark:ring-[#4cc2ff]/20"
                                : "border-transparent hover:border-black/30 dark:hover:border-white/30"
                            }`}
                          >
                            <img
                              src={photo.thumbnailUrl || photo.imageUrl}
                              alt=""
                              aria-hidden="true"
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                            {isSelectedPhoto && (
                              <span className="absolute right-1.5 bottom-1.5 w-4 h-4 rounded-full bg-[#0067b8] dark:bg-[#4cc2ff] text-white dark:text-[#0f172a] flex items-center justify-center shadow-xs">
                                <Check className="w-2.5 h-2.5 stroke-[2.5]" />
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div
                    style={{ borderTop: `0.5px solid ${palette.divider}` }}
                    className="px-4 py-3.5 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="text-[13.5px] font-medium">Change picture every</div>
                      <div style={{ color: palette.textMuted }} className="text-[12px]">
                        Spotlight rotation interval
                      </div>
                    </div>
                    <WinUISelect
                      aria-label="Change picture every"
                      value={settings.spotlightInterval || "1m"}
                      onChange={(e) => {
                        updateSetting("spotlightInterval", e.target.value as SpotlightInterval);
                      }}
                      className="h-8 text-[13px] cursor-pointer"
                    >
                      {SPOTLIGHT_INTERVAL_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </WinUISelect>
                  </div>

                  <div
                    style={{ borderTop: `0.5px solid ${palette.divider}` }}
                    className="px-4 py-3.5 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="text-[13.5px] font-medium">Apply spotlight to</div>
                      <div style={{ color: palette.textMuted }} className="text-[12px]">
                        Desktop, Lock screen, or Both
                      </div>
                    </div>
                    <WinUISelect
                      aria-label="Apply spotlight to"
                      value={settings.spotlightTarget || "both"}
                      onChange={(e) => {
                        updateSetting("spotlightTarget", e.target.value as SpotlightTarget);
                      }}
                      className="h-8 text-[13px] cursor-pointer"
                    >
                      {SPOTLIGHT_TARGET_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </WinUISelect>
                  </div>
                </div>
              </section>
            )}
          </>
        )}

        {showLockScreen && (
          <>
            <section id="personalization-lock-screen" className="space-y-2.5 scroll-mt-4">
              <h2 className="text-[15px] font-semibold">Lock screen</h2>
              <div
                data-odion-block="true"
                style={borderlessBlockStyle}
                className="rounded-[8px] overflow-hidden border-0 outline-none"
              >
                <div className="px-4 py-3.5 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <div className="text-[13.5px] font-medium">Clock font style</div>
                    <div style={{ color: palette.textMuted }} className="text-[12px]">
                      Choose how the lock-screen clock is displayed
                    </div>
                  </div>
                  <WinUISelect
                    aria-label="Lock screen clock font style"
                    value={settings.lockScreenClockFontStyle || "default"}
                    onChange={(event) =>
                      updateSetting("lockScreenClockFontStyle", event.target.value)
                    }
                    className="h-8 text-[13px] cursor-pointer"
                  >
                    {[
                      ["default", "Default"],
                      ["integer", "Integer"],
                      ["digital", "Digital"],
                      ["creative", "Creative"],
                      ["rounded", "Rounded"],
                      ["modern", "Modern"],
                      ["classic", "Classic"],
                      ["mono", "Monospaced"],
                      ["thin", "Thin"],
                      ["bold", "Bold"],
                    ].map(([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </WinUISelect>
                </div>
                <div
                  style={{ borderTop: `0.5px solid ${palette.divider}` }}
                  className="px-4 py-3.5 flex items-center justify-between gap-4"
                >
                  <div className="min-w-0">
                    <div className="text-[13.5px] font-medium">Lock screen widgets</div>
                    <div style={{ color: palette.textMuted }} className="text-[12px]">
                      Show or hide widgets on the lock screen
                    </div>
                  </div>
                  <WinUIToggleSwitch
                    checked={settings.lockScreenWidgetsEnabled !== false}
                    label="Lock screen widgets"
                    onToggle={() =>
                      updateSetting(
                        "lockScreenWidgetsEnabled",
                        settings.lockScreenWidgetsEnabled === false,
                      )
                    }
                  />
                </div>
                {settings.lockScreenWidgetsEnabled !== false && (
                  <div
                    style={{ borderTop: `0.5px solid ${palette.divider}` }}
                    className="px-4 py-3.5 flex flex-wrap items-center justify-between gap-3"
                  >
                    <span className="text-[13.5px] font-medium">Widget content</span>
                    <div className="flex flex-wrap gap-4">
                      <WinUIToggleSwitch
                        checked={settings.lockScreenWeatherEnabled !== false}
                        label="Weather widget"
                        onToggle={() =>
                          updateSetting(
                            "lockScreenWeatherEnabled",
                            settings.lockScreenWeatherEnabled === false,
                          )
                        }
                      />
                      <WinUIToggleSwitch
                        checked={settings.lockScreenTrendingEnabled !== false}
                        label="Trending widget"
                        onToggle={() =>
                          updateSetting(
                            "lockScreenTrendingEnabled",
                            settings.lockScreenTrendingEnabled === false,
                          )
                        }
                      />
                    </div>
                  </div>
                )}
              </div>
            </section>

            {/* <block 3> Dockbar (aligned with Accessibility layout) */}
          </>
        )}

        {showDockbar && (
          <>
            <section id="personalization-dockbar" className="space-y-2.5 scroll-mt-4">
              <h2 className="text-[15px] font-semibold">Dockbar</h2>

              {/* <small block 1> Dockbar appearance */}
              <div
                data-odion-block="true"
                data-odion-setting="floating-taskbar"
                style={borderlessBlockStyle}
                className={`rounded-[8px] overflow-hidden border-0 outline-none transition-shadow ${
                  highlightedSettingKey === "floating-taskbar" ||
                  highlightedSettingKey === "auto-hide-taskbar" ||
                  highlightedSettingKey === "taskbar-location"
                    ? "ring-2 ring-[#0067b8] dark:ring-[#4cc2ff]"
                    : ""
                }`}
              >
                <div className="px-4 py-3.5 flex items-center gap-3">
                  <PanelBottom className="w-[18px] h-[18px] text-black dark:text-white shrink-0" />
                  <div className="min-w-0">
                    <h3 className="text-[13.5px] font-medium">Dockbar appearance</h3>
                    <div style={{ color: palette.textMuted }} className="text-[12px]">
                      Customize Dockbar floating style, auto-hide, and screen position
                    </div>
                  </div>
                </div>

                <div
                  style={{ borderTop: `0.5px solid ${palette.divider}` }}
                  className="pl-11 pr-4 py-3 flex items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Layers className="w-[17px] h-[17px] text-black dark:text-white shrink-0" />
                    <div className="min-w-0">
                      <div className="text-[13.5px] font-medium">Floating Dockbar</div>
                      <div style={{ color: palette.textMuted }} className="text-[12px]">
                        Lift the Dockbar off the edge of the screen with rounded corners
                      </div>
                    </div>
                  </div>
                  <WinUIToggleSwitch
                    checked={Boolean(settings.floatBar)}
                    label="Floating Dockbar"
                    onToggle={() => updateSetting("floatBar", !settings.floatBar)}
                  />
                </div>

                <div
                  data-odion-setting="auto-hide-taskbar"
                  style={{ borderTop: `0.5px solid ${palette.divider}` }}
                  className="pl-11 pr-4 py-3"
                >
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3 min-w-0">
                      <EyeOff className="w-[17px] h-[17px] text-black dark:text-white shrink-0" />
                      <div className="min-w-0">
                        <div className="text-[13.5px] font-medium">Auto-hide Dockbar</div>
                        <div style={{ color: palette.textMuted }} className="text-[12px]">
                          Automatically hide the Dockbar when not in use and reveal it on edge hover
                        </div>
                      </div>
                    </div>
                    <WinUIToggleSwitch
                      checked={Boolean(settings.autoHideTaskDock)}
                      label="Auto-hide Dockbar"
                      onToggle={() => updateSetting("autoHideTaskDock", !settings.autoHideTaskDock)}
                    />
                  </div>
                  <div className="pl-[29px] pt-3">
                    <WinUICheckbox
                      checked={Boolean(settings.smartAutoHideTaskDock)}
                      onChange={(checked) => updateSetting("smartAutoHideTaskDock", checked)}
                      label="Smart Auto-hide"
                      description="Only hide when a window is maximized or overlaps the Dockbar"
                    />
                  </div>
                </div>

                <div
                  data-odion-setting="dockbar-overlay-window"
                  style={{ borderTop: `0.5px solid ${palette.divider}` }}
                  className="pl-11 pr-4 py-3 flex items-center justify-between gap-4"
                >
                  <div className="min-w-0">
                    <div className="text-[13.5px] font-medium">Overlay window</div>
                    <div style={{ color: palette.textMuted }} className="text-[12px]">
                      Let the Dockbar sit above maximized windows instead of reserving space
                    </div>
                  </div>
                  <WinUIToggleSwitch
                    checked={Boolean(settings.dockbarOverlayWindow)}
                    onToggle={() =>
                      updateSetting("dockbarOverlayWindow", !settings.dockbarOverlayWindow)
                    }
                    label="Overlay window"
                  />
                </div>

                <div
                  style={{ borderTop: `0.5px solid ${palette.divider}` }}
                  className="pl-11 pr-4 py-3 space-y-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Monitor className="w-[17px] h-[17px] text-black dark:text-white shrink-0" />
                    <div className="min-w-0">
                      <div className="text-[13.5px] font-medium">Dockbar location</div>
                      <div style={{ color: palette.textMuted }} className="text-[12px]">
                        Choose where the Dockbar is positioned on your screen
                      </div>
                    </div>
                  </div>
                  <div
                    role="group"
                    aria-label="Dockbar location"
                    className="pl-[29px] grid grid-cols-2 sm:grid-cols-4 gap-3.5"
                  >
                    {(
                      [
                        { value: "bottom", label: "Bottom" },
                        { value: "top", label: "Top" },
                        { value: "left", label: "Left" },
                        { value: "right", label: "Right" },
                      ] as const
                    ).map((loc) =>
                      renderTaskbarPreviewCard(
                        loc.label,
                        taskbarLocation === loc.value,
                        () => updateSetting("taskbarLocation", loc.value),
                        loc.value,
                        "center",
                      ),
                    )}
                  </div>
                </div>

                <div
                  style={{ borderTop: `0.5px solid ${palette.divider}` }}
                  className="pl-11 pr-4 py-3 flex items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {settings.refreshedSearchIcon !== false ? (
                      <img
                        src={searchIconSrc}
                        alt=""
                        aria-hidden="true"
                        className="w-[17px] h-[17px] object-contain shrink-0"
                      />
                    ) : (
                      <FluentSearchIcon className="w-[17px] h-[17px] text-black dark:text-white shrink-0" />
                    )}
                    <div className="min-w-0">
                      <div className="text-[13.5px] font-medium">Search</div>
                      <div style={{ color: palette.textMuted }} className="text-[12px]">
                        Show or hide Search on the Dockbar
                      </div>
                    </div>
                  </div>
                  <WinUIToggleSwitch
                    checked={isSearchVisible}
                    label="Search"
                    onToggle={() => {
                      if (isSearchVisible) {
                        lastVisibleSearchStyleRef.current =
                          searchStyle === "button" ? "button" : "box";
                        updateSetting("taskbarSearchStyle", "hide");
                      } else {
                        updateSetting(
                          "taskbarSearchStyle",
                          lastVisibleSearchStyleRef.current || "box",
                        );
                      }
                    }}
                  />
                </div>
              </div>

              {/* <small block 2> Dockbar icons */}
              <div
                data-odion-block="true"
                style={borderlessBlockStyle}
                className="rounded-[8px] overflow-hidden border-0 outline-none"
              >
                <div className="px-4 py-3.5 flex items-center gap-3">
                  <LayoutGrid className="w-[18px] h-[18px] text-black dark:text-white shrink-0" />
                  <div className="min-w-0">
                    <h3 className="text-[13.5px] font-medium">Dockbar icons</h3>
                    <div style={{ color: palette.textMuted }} className="text-[12px]">
                      Choose which items appear on the Dockbar
                    </div>
                  </div>
                </div>

                <div
                  style={{ borderTop: `0.5px solid ${palette.divider}` }}
                  className="pl-11 pr-4 py-3 flex items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {settings.refreshedSearchIcon !== false ? (
                      <img
                        src={searchIconSrc}
                        alt=""
                        aria-hidden="true"
                        className="w-[17px] h-[17px] object-contain shrink-0"
                      />
                    ) : (
                      <FluentSearchIcon className="w-[17px] h-[17px] text-black dark:text-white shrink-0" />
                    )}
                    <span className="text-[13.5px] font-medium truncate">Search</span>
                  </div>
                  <WinUISelect
                    aria-label="Search"
                    value={searchStyle}
                    onChange={(e) =>
                      updateSetting(
                        "taskbarSearchStyle",
                        e.target.value as "hide" | "button" | "box",
                      )
                    }
                    className="h-8 text-[13px] cursor-pointer"
                  >
                    <option value="hide">Hide</option>
                    <option value="button">Search icon</option>
                    <option value="box">Search box</option>
                  </WinUISelect>
                </div>

                <div
                  style={{ borderTop: `0.5px solid ${palette.divider}` }}
                  className="pl-11 pr-4 py-3 flex items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src="/assets/aistudio/new_taskview_b01f63c9.png"
                      alt=""
                      aria-hidden="true"
                      className="w-[17px] h-[17px] object-contain shrink-0"
                    />
                    <span className="text-[13.5px] font-medium truncate">Mission controls</span>
                  </div>
                  <WinUISelect
                    aria-label="Mission controls"
                    value={settings.taskbarTaskView === false ? "hide" : "show"}
                    onChange={(e) => updateSetting("taskbarTaskView", e.target.value === "show")}
                    className="h-8 text-[13px] cursor-pointer"
                  >
                    <option value="hide">Hide</option>
                    <option value="show">Show</option>
                  </WinUISelect>
                </div>

                <div
                  style={{ borderTop: `0.5px solid ${palette.divider}` }}
                  className="pl-11 pr-4 py-3 flex items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      aria-hidden="true"
                      className="w-[17px] h-[17px] inline-flex items-center justify-center shrink-0"
                    >
                      <TaskbarWeatherIcon
                        temp={25}
                        condition="partly"
                        isDay
                        className="w-[17px] h-[17px]"
                      />
                    </span>
                    <span className="text-[13.5px] font-medium truncate">Widgets</span>
                  </div>
                  <WinUISelect
                    aria-label="Widgets"
                    value={settings.taskbarWidgetsStyle || "details"}
                    onChange={(e) =>
                      updateSetting(
                        "taskbarWidgetsStyle",
                        e.target.value as "hide" | "icon" | "details",
                      )
                    }
                    className="h-8 text-[13px] cursor-pointer"
                  >
                    <option value="hide">Hide</option>
                    <option value="icon">Icon only</option>
                    <option value="details">Icon and details</option>
                  </WinUISelect>
                </div>

                <div
                  style={{ borderTop: `0.5px solid ${palette.divider}` }}
                  className="pl-11 pr-4 py-3 flex items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src="/assets/aistudio/direct_command_6240d59d.png"
                      alt=""
                      aria-hidden="true"
                      className="w-[17px] h-[17px] object-contain shrink-0"
                    />
                    <span className="text-[13.5px] font-medium truncate">Direct Command</span>
                  </div>
                  <WinUISelect
                    aria-label="Direct Command"
                    value={settings.taskbarDirectCommand === false ? "hide" : "show"}
                    onChange={(e) =>
                      updateSetting("taskbarDirectCommand", e.target.value === "show")
                    }
                    className="h-8 text-[13px] cursor-pointer"
                  >
                    <option value="hide">Hide</option>
                    <option value="show">Show</option>
                  </WinUISelect>
                </div>
              </div>

              {/* <small block 3> Dockbar magnification */}
              <div
                data-odion-block="true"
                data-odion-setting="dockbar-magnification"
                style={borderlessBlockStyle}
                className={`rounded-[8px] overflow-hidden border-0 outline-none transition-shadow ${
                  highlightedSettingKey === "dockbar-magnification"
                    ? "ring-2 ring-[#0067b8] dark:ring-[#4cc2ff]"
                    : ""
                }`}
              >
                <div className="px-4 py-3.5 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3 min-w-0">
                    <Search className="w-[18px] h-[18px] text-black dark:text-white shrink-0" />
                    <div className="min-w-0">
                      <h3 className="text-[13.5px] font-medium">Dockbar magnification</h3>
                      <div style={{ color: palette.textMuted }} className="text-[12px]">
                        Smoothly enlarge Dockbar icons as you move the pointer across them
                      </div>
                    </div>
                  </div>
                  <WinUIToggleSwitch
                    checked={Boolean(settings.dockbarMagnification)}
                    label="Dockbar magnification"
                    onToggle={() =>
                      updateSetting("dockbarMagnification", !settings.dockbarMagnification)
                    }
                  />
                </div>

                <div
                  style={{ borderTop: `0.5px solid ${palette.divider}` }}
                  className={`pl-11 pr-4 py-3 space-y-1.5 transition-opacity ${
                    settings.dockbarMagnification ? "opacity-100" : "opacity-60"
                  }`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-[13px] font-medium">Magnification size</span>
                    <span
                      style={{ color: palette.textMuted }}
                      className="text-[12px] font-medium tabular-nums"
                    >
                      {magnificationPct}% ({(magnificationPct / 100).toFixed(2)}×)
                    </span>
                  </div>
                  <WinUISlider
                    label="Magnification size"
                    min={115}
                    max={200}
                    value={magnificationPct}
                    onChange={(nextPct) => {
                      updateSetting(
                        "dockbarMagnificationScale",
                        Number((nextPct / 100).toFixed(2)),
                      );
                    }}
                  />
                  <div
                    style={{ color: palette.textMuted }}
                    className="flex items-center justify-between text-[11px]"
                  >
                    <span>Subtle (1.15×)</span>
                    <span>Large (2.00×)</span>
                  </div>
                </div>
              </div>
            </section>

            {/* <block 3.5> Menubar */}
          </>
        )}

        {showMenubar && (
          <>
            <section
              id="personalization-menubar"
              className="space-y-2.5 scroll-mt-4"
              aria-label="Menubar"
            >
              <h2 className="text-[15px] font-semibold">Menubar</h2>

              <div
                data-odion-block="true"
                data-odion-setting="auto-hide-menubar"
                style={borderlessBlockStyle}
                className={`rounded-[8px] px-4 py-3.5 flex items-center justify-between gap-4 border-0 outline-none transition-shadow ${
                  highlightedSettingKey === "auto-hide-menubar"
                    ? "ring-2 ring-[#0067b8] dark:ring-[#4cc2ff]"
                    : ""
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <EyeOff className="w-[18px] h-[18px] text-black dark:text-white shrink-0" />
                  <div className="min-w-0">
                    <div className="text-[13.5px] font-medium">Auto-hide Menubar</div>
                    <div style={{ color: palette.textMuted }} className="text-[12px]">
                      Automatically hide the Menubar when not in use and reveal it on top-edge hover
                    </div>
                  </div>
                </div>
                <WinUIToggleSwitch
                  checked={Boolean(settings.autoHideMenuBar)}
                  label="Auto-hide Menubar"
                  onToggle={() => updateSetting("autoHideMenuBar", !settings.autoHideMenuBar)}
                />
              </div>

              <div
                data-odion-block="true"
                data-odion-setting="menubar-icons"
                style={borderlessBlockStyle}
                className={`rounded-[8px] overflow-hidden border-0 outline-none transition-shadow ${
                  highlightedSettingKey === "menubar-icons"
                    ? "ring-2 ring-[#0067b8] dark:ring-[#4cc2ff]"
                    : ""
                }`}
              >
                <button
                  type="button"
                  aria-expanded={isMenuBarIconsExpanded}
                  onClick={() => setIsMenuBarIconsExpanded((prev) => !prev)}
                  className="w-full px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-black/[0.03] dark:hover:bg-white/[0.05] transition-colors cursor-pointer border-none bg-transparent text-left"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Menu className="w-[18px] h-[18px] text-black dark:text-white shrink-0" />
                    <div className="min-w-0">
                      <h3 className="text-[13.5px] font-medium">Menubar icons</h3>
                      <div style={{ color: palette.textMuted }} className="text-[12px]">
                        Choose which items appear on the Menubar
                      </div>
                    </div>
                  </div>
                  {isMenuBarIconsExpanded ? (
                    <ChevronDown className="w-4 h-4 shrink-0 text-black/70 dark:text-white/70" />
                  ) : (
                    <ChevronRight className="w-4 h-4 shrink-0 text-black/70 dark:text-white/70" />
                  )}
                </button>

                {isMenuBarIconsExpanded && (
                  <div>
                    <div
                      style={{ borderTop: `0.5px solid ${palette.divider}` }}
                      className="pl-11 pr-4 py-3 flex items-center justify-between gap-4"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        {settings.refreshedSearchIcon !== false ? (
                          <img
                            src={searchIconSrc}
                            alt=""
                            aria-hidden="true"
                            className="w-[17px] h-[17px] object-contain shrink-0"
                          />
                        ) : (
                          <FluentSearchIcon className="w-[17px] h-[17px] text-black dark:text-white shrink-0" />
                        )}
                        <span className="text-[13.5px] font-medium truncate">Search</span>
                      </div>
                      <WinUISelect
                        aria-label="Menubar Search"
                        value={settings.menuBarSearch === false ? "hide" : "show"}
                        onChange={(e) => updateSetting("menuBarSearch", e.target.value === "show")}
                        className="h-8 text-[13px] cursor-pointer"
                      >
                        <option value="hide">Hide</option>
                        <option value="show">Show</option>
                      </WinUISelect>
                    </div>

                    <div
                      style={{ borderTop: `0.5px solid ${palette.divider}` }}
                      className="pl-11 pr-4 py-3 flex items-center justify-between gap-4"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <AppWindow className="w-[17px] h-[17px] text-black dark:text-white shrink-0" />
                        <span className="text-[13.5px] font-medium truncate">App title</span>
                      </div>
                      <WinUISelect
                        aria-label="App title"
                        value={settings.menuBarAppTitle === false ? "hide" : "show"}
                        onChange={(e) =>
                          updateSetting("menuBarAppTitle", e.target.value === "show")
                        }
                        className="h-8 text-[13px] cursor-pointer"
                      >
                        <option value="hide">Hide</option>
                        <option value="show">Show</option>
                      </WinUISelect>
                    </div>

                    <div
                      style={{ borderTop: `0.5px solid ${palette.divider}` }}
                      className="pl-11 pr-4 py-3 flex items-center justify-between gap-4"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          aria-hidden="true"
                          className="w-[17px] h-[17px] inline-flex items-center justify-center shrink-0"
                        >
                          <TaskbarWeatherIcon
                            temp={25}
                            condition="partly"
                            isDay
                            className="w-[17px] h-[17px]"
                          />
                        </span>
                        <span className="text-[13.5px] font-medium truncate">Widgets</span>
                      </div>
                      <WinUISelect
                        aria-label="Menubar Widgets"
                        value={settings.menuBarWidgetsStyle || "details"}
                        onChange={(e) =>
                          updateSetting(
                            "menuBarWidgetsStyle",
                            e.target.value as "hide" | "icon" | "details",
                          )
                        }
                        className="h-8 text-[13px] cursor-pointer"
                      >
                        <option value="hide">Hide</option>
                        <option value="icon">Icon only</option>
                        <option value="details">Icon and details</option>
                      </WinUISelect>
                    </div>

                    <div
                      style={{ borderTop: `0.5px solid ${palette.divider}` }}
                      className="pl-11 pr-4 py-3 flex items-center justify-between gap-4"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <Volume2 className="w-[17px] h-[17px] text-black dark:text-white shrink-0" />
                        <span className="text-[13.5px] font-medium truncate">Tray icons</span>
                      </div>
                      <WinUISelect
                        aria-label="Tray icons"
                        value={settings.menuBarTrayIcons === false ? "hide" : "show"}
                        onChange={(e) =>
                          updateSetting("menuBarTrayIcons", e.target.value === "show")
                        }
                        className="h-8 text-[13px] cursor-pointer"
                      >
                        <option value="hide">Hide</option>
                        <option value="show">Show</option>
                      </WinUISelect>
                    </div>

                    <div
                      style={{ borderTop: `0.5px solid ${palette.divider}` }}
                      className="pl-11 pr-4 py-3 flex items-center justify-between gap-4"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <Clock className="w-[17px] h-[17px] text-black dark:text-white shrink-0" />
                        <span className="text-[13.5px] font-medium truncate">Date and time</span>
                      </div>
                      <WinUISelect
                        aria-label="Date and time"
                        value={settings.menuBarDateTime === false ? "hide" : "show"}
                        onChange={(e) =>
                          updateSetting("menuBarDateTime", e.target.value === "show")
                        }
                        className="h-8 text-[13px] cursor-pointer"
                      >
                        <option value="hide">Hide</option>
                        <option value="show">Show</option>
                      </WinUISelect>
                    </div>

                    <div
                      style={{ borderTop: `0.5px solid ${palette.divider}` }}
                      className="pl-11 pr-4 py-3 flex items-center justify-between gap-4"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <User className="w-[17px] h-[17px] text-black dark:text-white shrink-0" />
                        <span className="text-[13.5px] font-medium truncate">User profile</span>
                      </div>
                      <WinUISelect
                        aria-label="User profile"
                        value={settings.menuBarUserProfile === false ? "hide" : "show"}
                        onChange={(e) =>
                          updateSetting("menuBarUserProfile", e.target.value === "show")
                        }
                        className="h-8 text-[13px] cursor-pointer"
                      >
                        <option value="hide">Hide</option>
                        <option value="show">Show</option>
                      </WinUISelect>
                    </div>
                  </div>
                )}
              </div>
            </section>
          </>
        )}

        {isOverview && (
          <section
            data-odion-block="true"
            style={borderlessBlockStyle}
            className="rounded-[8px] px-4 py-3.5 flex flex-wrap items-center justify-between gap-3 border-0 outline-none"
          >
            <div className="min-w-0">
              <div className="text-[13.5px] font-medium">Personalization defaults</div>
              <div style={{ color: palette.textMuted }} className="text-[12px]">
                Restore default theme, Spotlight preferences, and Dockbar layout
              </div>
            </div>
            <button
              type="button"
              onClick={handleResetPersonalizationDefaults}
              style={{
                backgroundColor: palette.buttonBg,
                border: "none",
                color: palette.text,
              }}
              className="h-[32px] px-3.5 rounded-[6px] text-[12.5px] font-medium inline-flex items-center gap-1.5 cursor-pointer hover:opacity-90 transition-opacity shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5 text-black dark:text-white" />
              <span>Reset to defaults</span>
            </button>
          </section>
        )}
      </div>
    );
  };

  const renderDateTime = () => {
    const clockParts = formatOsClockParts(odionState, nowClock);
    const systemTz = getResolvedSystemTimeZone();
    const tzOptions = ODION_TIME_ZONE_OPTIONS.some((o) => o.id === systemTz)
      ? ODION_TIME_ZONE_OPTIONS
      : [{ id: systemTz, label: `System local (${systemTz})` }, ...ODION_TIME_ZONE_OPTIONS];
    const selectedTzValue =
      odionState.autoTimeZone || !odionState.timeZone || odionState.timeZone === "auto"
        ? systemTz
        : odionState.timeZone;

    const handleApplyManualClock = () => {
      const nextOffset = computeManualOffsetMs(
        manualDateDraft,
        manualTimeDraft,
        clockParts.timeZone,
        new Date(),
      );
      if (nextOffset === null) {
        showAppToast("Please enter a valid date and time", { appName: "Preferences" });
        return;
      }
      updateOdionState({
        autoTime: false,
        manualTimeOffsetMs: nextOffset,
      });
      setNowClock(new Date());
      showAppToast(`System clock set to ${manualDateDraft} ${manualTimeDraft}`, {
        appName: "Preferences",
      });
    };

    const handleSyncClockNow = () => {
      const syncedLabel = formatOsClockParts(
        {
          ...odionState,
          autoTime: true,
          manualTimeOffsetMs: 0,
        },
        new Date(),
      ).timeWithSeconds;
      updateOdionState({
        autoTime: true,
        manualTimeOffsetMs: 0,
        lastTimeSyncAt: `Today at ${syncedLabel}`,
      });
      setNowClock(new Date());
      showAppToast("Synchronized clock with system time", { appName: "Preferences" });
    };

    return (
      <div className="max-w-[780px] space-y-5">
        <div>
          <h1 className="text-[26px] font-semibold tracking-[-0.015em] leading-tight">
            Date and time
          </h1>
          <p style={{ color: palette.textMuted }} className="text-[13px] mt-1">
            Current date and time, time zone selection, synchronization, and Dockbar clock format
          </p>
        </div>

        {/* Live Clock Hero Block */}
        <section
          data-odion-block="true"
          style={borderlessBlockStyle}
          className="rounded-[8px] p-5 flex flex-wrap items-center justify-between gap-4 border-0 outline-none"
        >
          <div className="flex items-center gap-4 min-w-0">
            <div className="w-11 h-11 rounded-[8px] bg-black/[0.06] dark:bg-white/[0.1] flex items-center justify-center shrink-0">
              <Clock className="w-5 h-5 text-black dark:text-white" />
            </div>
            <div className="min-w-0">
              <div
                data-testid="odion-datetime-live-clock"
                className="text-[24px] font-semibold tabular-nums leading-tight"
              >
                {clockParts.timeWithSeconds}
              </div>
              <div className="text-[13.5px] font-medium mt-0.5">{clockParts.longDate}</div>
              <div
                style={{ color: palette.textMuted }}
                className="text-[12px] mt-0.5 flex flex-wrap items-center gap-x-2"
              >
                <span>{clockParts.timeZone}</span>
                <span aria-hidden="true">·</span>
                <span>{odionState.autoTime ? "Automatic time" : "Manual time offset active"}</span>
                <span aria-hidden="true">·</span>
                <span>{clockParts.shortDate}</span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => navigate("/clock")}
            style={{
              backgroundColor: palette.buttonBg,
              border: "none",
              color: palette.text,
            }}
            className="h-[32px] px-3.5 rounded-[6px] text-[12.5px] font-medium inline-flex items-center gap-1.5 cursor-pointer hover:opacity-90 transition-opacity shrink-0"
          >
            <span>Open Calendar and Clock app</span>
            <ExternalLink className="w-3.5 h-3.5 text-black dark:text-white" />
          </button>
        </section>

        {/* Time & Time Zone Block */}
        <section
          data-odion-block="true"
          style={borderlessBlockStyle}
          className="rounded-[8px] overflow-hidden border-0 outline-none"
        >
          <div className="px-4 py-3.5 flex items-center justify-between gap-4">
            <div className="min-w-0">
              <div className="text-[13.5px] font-medium">Set time automatically</div>
              <div style={{ color: palette.textMuted }} className="text-[12px]">
                Keep system clock synchronized automatically
              </div>
            </div>
            <WinUIToggleSwitch
              checked={odionState.autoTime}
              label="Set time automatically"
              onToggle={() => {
                const nextAuto = !odionState.autoTime;
                updateOdionState({
                  autoTime: nextAuto,
                  manualTimeOffsetMs: nextAuto ? 0 : odionState.manualTimeOffsetMs,
                });
                if (nextAuto) {
                  showAppToast("Automatic time enabled", { appName: "Preferences" });
                }
              }}
            />
          </div>

          <div
            style={{ borderTop: `0.5px solid ${palette.divider}` }}
            className="px-4 py-3.5 flex flex-wrap items-center justify-between gap-3"
          >
            <div className="min-w-0">
              <div className="text-[13.5px] font-medium">Set the date and time manually</div>
              <div style={{ color: palette.textMuted }} className="text-[12px]">
                {odionState.autoTime
                  ? "Turn off Set time automatically to adjust date and time"
                  : "Apply a custom date and time to Desktop, Dockbar, and Lock screen"}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <input
                type="date"
                aria-label="Manual date"
                disabled={odionState.autoTime}
                value={manualDateDraft}
                onChange={(e) => setManualDateDraft(e.target.value)}
                style={{ backgroundColor: palette.inputBg }}
                className={`h-[32px] px-2.5 rounded-[5px] text-[12.5px] tabular-nums outline-none border-none text-black dark:text-white ${
                  odionState.autoTime ? "opacity-45 cursor-not-allowed" : ""
                }`}
              />
              <input
                type="time"
                aria-label="Manual time"
                disabled={odionState.autoTime}
                value={manualTimeDraft}
                onChange={(e) => setManualTimeDraft(e.target.value)}
                style={{ backgroundColor: palette.inputBg }}
                className={`h-[32px] px-2.5 rounded-[5px] text-[12.5px] tabular-nums outline-none border-none text-black dark:text-white ${
                  odionState.autoTime ? "opacity-45 cursor-not-allowed" : ""
                }`}
              />
              <button
                type="button"
                disabled={odionState.autoTime}
                onClick={handleApplyManualClock}
                className={`fluent-btn-primary h-[32px] px-3 rounded-[5px] text-[12px] font-semibold border-none transition-opacity ${
                  odionState.autoTime ? "opacity-45 cursor-not-allowed" : "cursor-pointer"
                }`}
              >
                Change
              </button>
            </div>
          </div>

          <div
            style={{ borderTop: `0.5px solid ${palette.divider}` }}
            className="px-4 py-3.5 flex items-center justify-between gap-4"
          >
            <div className="min-w-0">
              <div className="text-[13.5px] font-medium">Set time zone automatically</div>
              <div style={{ color: palette.textMuted }} className="text-[12px]">
                Detect time zone based on current device location
              </div>
            </div>
            <WinUIToggleSwitch
              checked={odionState.autoTimeZone}
              label="Set time zone automatically"
              onToggle={() => {
                const nextAutoTz = !odionState.autoTimeZone;
                updateOdionState({
                  autoTimeZone: nextAutoTz,
                  timeZone: nextAutoTz
                    ? "auto"
                    : odionState.timeZone === "auto"
                      ? systemTz
                      : odionState.timeZone,
                });
              }}
            />
          </div>

          <div
            style={{ borderTop: `0.5px solid ${palette.divider}` }}
            className="px-4 py-3.5 flex flex-wrap items-center justify-between gap-3"
          >
            <div className="flex items-center gap-3 min-w-0">
              <Globe className="w-[18px] h-[18px] text-black dark:text-white shrink-0" />
              <div className="min-w-0">
                <div className="text-[13.5px] font-medium">Time zone</div>
                <div style={{ color: palette.textMuted }} className="text-[12px]">
                  {odionState.autoTimeZone
                    ? `Automatically set to ${systemTz}`
                    : "Manual time zone override active"}
                </div>
              </div>
            </div>
            <WinUISelect
              aria-label="Time zone"
              disabled={odionState.autoTimeZone}
              value={selectedTzValue}
              onChange={(e) => {
                const nextTz = e.target.value;
                updateOdionState({ autoTimeZone: false, timeZone: nextTz });
                showAppToast(`Time zone changed to ${nextTz}`, { appName: "Preferences" });
              }}
              className={`h-8 max-w-[300px] text-[13px] ${
                odionState.autoTimeZone ? "opacity-55 cursor-not-allowed" : "cursor-pointer"
              }`}
            >
              {tzOptions.map((tz) => (
                <option key={tz.id} value={tz.id}>
                  {tz.label}
                </option>
              ))}
            </WinUISelect>
          </div>

          <div
            style={{ borderTop: `0.5px solid ${palette.divider}` }}
            className="px-4 py-3.5 flex flex-wrap items-center justify-between gap-3"
          >
            <div className="min-w-0">
              <div className="text-[13.5px] font-medium">Synchronize your clock</div>
              <div style={{ color: palette.textMuted }} className="text-[12px] tabular-nums">
                {odionState.lastTimeSyncAt
                  ? `Last successful time synchronization: ${odionState.lastTimeSyncAt}`
                  : "Sync with system time server"}
              </div>
            </div>
            <button
              type="button"
              onClick={handleSyncClockNow}
              style={{
                backgroundColor: palette.buttonBg,
                border: "none",
                color: palette.text,
              }}
              className="h-[32px] px-3.5 rounded-[6px] text-[12.5px] font-medium inline-flex items-center gap-1.5 cursor-pointer hover:opacity-90 transition-opacity shrink-0"
            >
              <RefreshCw className="w-3.5 h-3.5 text-black dark:text-white" />
              <span>Sync now</span>
            </button>
          </div>
        </section>

        {/* Clock & Date Format Block */}
        <section
          data-odion-block="true"
          style={borderlessBlockStyle}
          className="rounded-[8px] overflow-hidden border-0 outline-none"
        >
          <div className="px-4 py-3.5 flex items-center justify-between gap-4">
            <div className="min-w-0">
              <div className="text-[13.5px] font-medium">Use 24-hour clock format</div>
              <div style={{ color: palette.textMuted }} className="text-[12px]">
                Display 24-hour time across Dockbar, Widgets, and Lock screen
              </div>
            </div>
            <WinUIToggleSwitch
              checked={odionState.use24HourClock}
              label="Use 24-hour clock format"
              onToggle={() => updateOdionState({ use24HourClock: !odionState.use24HourClock })}
            />
          </div>

          <div
            style={{ borderTop: `0.5px solid ${palette.divider}` }}
            className="px-4 py-3.5 flex items-center justify-between gap-4"
          >
            <div className="min-w-0">
              <div className="text-[13.5px] font-medium">Show seconds in Dockbar clock</div>
              <div style={{ color: palette.textMuted }} className="text-[12px]">
                Display live seconds in the Dockbar date and time tray
              </div>
            </div>
            <WinUIToggleSwitch
              checked={odionState.showSecondsInClock}
              label="Show seconds in Dockbar clock"
              onToggle={() =>
                updateOdionState({ showSecondsInClock: !odionState.showSecondsInClock })
              }
            />
          </div>

          <div
            style={{ borderTop: `0.5px solid ${palette.divider}` }}
            className="px-4 py-3.5 flex flex-wrap items-center justify-between gap-3"
          >
            <div className="min-w-0">
              <div className="text-[13.5px] font-medium">Short date format</div>
              <div style={{ color: palette.textMuted }} className="text-[12px] tabular-nums">
                Preview: {clockParts.shortDate}
              </div>
            </div>
            <WinUISelect
              aria-label="Short date format"
              value={odionState.dateFormat}
              onChange={(e) => updateOdionState({ dateFormat: e.target.value as OdionDateFormat })}
              className="h-8 text-[13px] cursor-pointer"
            >
              <option value="mdy">M/D/YYYY (12/4/2026)</option>
              <option value="dmy">D/M/YYYY (4/12/2026)</option>
              <option value="ymd">YYYY-MM-DD (2026-12-04)</option>
            </WinUISelect>
          </div>

          <div
            style={{ borderTop: `0.5px solid ${palette.divider}` }}
            className="px-4 py-3.5 space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-[13.5px] font-medium">Top Dockbar date & time format</div>
                <div
                  data-testid="odion-topbar-clock-preview"
                  style={{ color: palette.textMuted }}
                  className="text-[12px] tabular-nums"
                >
                  Preview:{" "}
                  {formatCustomOsDateTime(odionState, odionState.topBarDateTimeFormat, nowClock)}
                </div>
              </div>
              <WinUISelect
                aria-label="Top Dockbar clock preset"
                value={
                  [
                    "",
                    "h:mm AM/PM - mm d",
                    "HH:mm - mm d",
                    "ddd, h:mm A",
                    "h:mm A · M/d",
                    "HH:mm:ss - MMM d",
                  ].includes(odionState.topBarDateTimeFormat)
                    ? odionState.topBarDateTimeFormat
                    : "__custom__"
                }
                onChange={(e) => {
                  const val = e.target.value;
                  if (val !== "__custom__") {
                    updateOdionState({ topBarDateTimeFormat: val });
                  }
                }}
                className="h-8 max-w-[260px] text-[13px] cursor-pointer"
              >
                <option value="">Default (h:mm AM/PM - mm d)</option>
                <option value="h:mm AM/PM - mm d">12-hour short (6:02 PM - Dec 11)</option>
                <option value="HH:mm - mm d">24-hour short (18:02 - Dec 11)</option>
                <option value="ddd, h:mm A">Weekday &amp; time (Fri, 6:02 PM)</option>
                <option value="h:mm A · M/d">Numeric compact (6:02 PM · 12/11)</option>
                <option value="HH:mm:ss - MMM d">24-hour with seconds</option>
                <option value="__custom__">Custom format</option>
              </WinUISelect>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                aria-label="Custom date and time format"
                value={odionState.topBarDateTimeFormat}
                onChange={(e) => updateOdionState({ topBarDateTimeFormat: e.target.value })}
                placeholder="h:mm AM/PM - mm d"
                style={{ backgroundColor: palette.inputBg }}
                className="h-[32px] flex-1 min-w-[210px] px-2.5 rounded-[5px] text-[12.5px] font-mono outline-none border-none text-black dark:text-white placeholder:text-black/40 dark:placeholder:text-white/40"
              />
              {odionState.topBarDateTimeFormat.trim() && (
                <button
                  type="button"
                  onClick={() => updateOdionState({ topBarDateTimeFormat: "" })}
                  style={{
                    backgroundColor: palette.buttonBg,
                    border: "none",
                    color: palette.text,
                  }}
                  className="h-[32px] px-3 rounded-[5px] text-[12px] font-medium cursor-pointer hover:opacity-90 transition-opacity shrink-0"
                >
                  Reset default
                </button>
              )}
            </div>
            <div style={{ color: palette.textMuted }} className="text-[11.5px]">
              Tokens: h/hh (12h), H/HH (24h), mm (min or month), ss, AM/PM, MMM/MM/M, ddd/d, yyyy
            </div>
          </div>
        </section>
      </div>
    );
  };

  const renderAccessibility = () => {
    const searchCategoryOptions = [
      {
        key: "searchResultActions" as const,
        label: "Action",
        Icon: MousePointerClick,
      },
      {
        key: "searchResultApps" as const,
        label: "Apps",
        Icon: AppWindow,
      },
      {
        key: "searchResultFiles" as const,
        label: "Files",
        Icon: FileText,
      },
      {
        key: "searchResultFolders" as const,
        label: "Folders",
        Icon: FolderOpen,
      },
      {
        key: "searchResultSettings" as const,
        label: "Settings",
        Icon: Settings,
      },
      {
        key: "searchResultWeb" as const,
        label: "Web",
        Icon: Globe,
      },
    ];

    const handleClearSearchHistory = () => {
      try {
        localStorage.setItem("vone_search_history", JSON.stringify([]));
        window.dispatchEvent(new CustomEvent("sparkle:search-history-cleared"));
      } catch {
        // ignore storage errors
      }
      showAppToast("Search history cleared", { appName: "Preferences" });
    };

    return (
      <div className="max-w-[780px] space-y-6">
        <div>
          <h1 className="text-[26px] font-semibold tracking-[-0.015em] leading-tight">
            Accessibility
          </h1>
          <p style={{ color: palette.textMuted }} className="text-[13px] mt-1">
            Visual effects, motion preferences, and Search Menu indexing controls
          </p>
        </div>

        {/* Block Title 1: Visual */}
        <section className="space-y-2.5">
          <h2 className="text-[15px] font-semibold">Visual</h2>

          {(() => {
            const animWindows = !settings.reduceAllMotion && settings.animateWindows !== false;
            const animDock = !settings.reduceAllMotion && settings.animateDock !== false;
            const animDockFlyouts =
              !settings.reduceAllMotion && settings.animateDockFlyouts !== false;
            const animContextualMenus =
              !settings.reduceAllMotion && settings.animateContextualMenus !== false;
            const animControls = !settings.reduceAllMotion && settings.animateControls !== false;
            const isBestAppearance =
              animWindows && animDock && animDockFlyouts && animContextualMenus && animControls;
            const isBestPerformance =
              !animWindows &&
              !animDock &&
              !animDockFlyouts &&
              !animContextualMenus &&
              !animControls;

            const animationToggleRows = [
              {
                key: "animateWindows" as const,
                label: "Animate windows",
                description: "Open, close, minimize, and snap window transitions",
                checked: animWindows,
              },
              {
                key: "animateDock" as const,
                label: "Animate dockbar",
                description: "Dockbar slide, icon bounce, and layout transitions",
                checked: animDock,
              },
              {
                key: "animateDockFlyouts" as const,
                label: "Animate dockbar flyout menus",
                description:
                  "Widgets board, Begin menu, Search, Mission controls, Control center, Notifications, and Direct command",
                checked: animDockFlyouts,
              },
              {
                key: "animateContextualMenus" as const,
                label: "Animate contextual menu",
                description: "Right-click context menus and dropdown popups",
                checked: animContextualMenus,
              },
              {
                key: "animateControls" as const,
                label: "Animate controls elements inside windows",
                description: "In-window page transitions, dialogs, tabs, and Fluent controls",
                checked: animControls,
              },
            ];

            const presetOptions = [
              {
                id: "best-appearance",
                label: "Adjust for best appearance",
                checked: isBestAppearance,
                onSelect: () =>
                  updateMultipleSettings({
                    animateWindows: true,
                    animateDock: true,
                    animateDockFlyouts: true,
                    animateContextualMenus: true,
                    animateControls: true,
                  }),
              },
              {
                id: "best-performance",
                label: "Adjust for best performance",
                checked: isBestPerformance,
                onSelect: () =>
                  updateMultipleSettings({
                    animateWindows: false,
                    animateDock: false,
                    animateDockFlyouts: false,
                    animateContextualMenus: false,
                    animateControls: false,
                  }),
              },
            ];

            return (
              <div
                data-odion-block="true"
                data-odion-setting="accessibility-animation"
                style={borderlessBlockStyle}
                className={`rounded-[8px] overflow-hidden border-0 outline-none transition-shadow ${
                  highlightedSettingKey === "accessibility-animation"
                    ? "ring-2 ring-[#0067b8] dark:ring-[#4cc2ff]"
                    : ""
                }`}
              >
                <div className="px-4 py-3.5 flex items-center gap-3 min-w-0">
                  <Sparkles className="w-[18px] h-[18px] text-black dark:text-white shrink-0" />
                  <div className="min-w-0">
                    <div className="text-[13.5px] font-medium">Animation</div>
                    <div style={{ color: palette.textMuted }} className="text-[12px]">
                      Play animations across the operating system
                    </div>
                  </div>
                </div>

                <div
                  role="radiogroup"
                  aria-label="Animation"
                  style={{ borderTop: `0.5px solid ${palette.divider}` }}
                  className="pl-11 pr-4 py-2.5 flex flex-col gap-1"
                >
                  {presetOptions.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      role="radio"
                      aria-checked={preset.checked}
                      onClick={preset.onSelect}
                      className="w-full py-1.5 px-2 -mx-2 rounded-[6px] flex items-center gap-2.5 text-left hover:bg-black/[0.03] dark:hover:bg-white/[0.05] transition-colors cursor-pointer border-none bg-transparent"
                    >
                      <span
                        aria-hidden="true"
                        className={`w-[18px] h-[18px] rounded-full flex items-center justify-center shrink-0 transition-colors ${
                          preset.checked
                            ? "bg-[#0067b8] dark:bg-[#4cc2ff] border border-[#0067b8] dark:border-[#4cc2ff]"
                            : "bg-transparent border border-black/45 dark:border-white/50"
                        }`}
                      >
                        {preset.checked && (
                          <span className="w-[8px] h-[8px] rounded-full bg-white dark:bg-[#111827]" />
                        )}
                      </span>
                      <span className="text-[13px] font-medium">{preset.label}</span>
                    </button>
                  ))}
                </div>

                {animationToggleRows.map((item) => (
                  <div
                    key={item.key}
                    style={{ borderTop: `0.5px solid ${palette.divider}` }}
                    className="pl-11 pr-4 py-3 flex items-center justify-between gap-4"
                  >
                    <div className="min-w-0">
                      <div className="text-[13.5px] font-medium">{item.label}</div>
                      <div style={{ color: palette.textMuted }} className="text-[12px]">
                        {item.description}
                      </div>
                    </div>
                    <WinUIToggleSwitch
                      checked={item.checked}
                      label={item.label}
                      onToggle={() => updateSetting(item.key, !item.checked)}
                    />
                  </div>
                ))}
              </div>
            );
          })()}

          <div
            data-odion-block="true"
            data-odion-setting="accessibility-acrylic"
            style={borderlessBlockStyle}
            className={`rounded-[8px] px-4 py-3.5 flex items-center justify-between gap-4 border-0 outline-none transition-shadow ${
              highlightedSettingKey === "accessibility-acrylic"
                ? "ring-2 ring-[#0067b8] dark:ring-[#4cc2ff]"
                : ""
            }`}
          >
            <div className="flex items-center gap-3 min-w-0">
              <Layers className="w-[18px] h-[18px] text-black dark:text-white shrink-0" />
              <div className="min-w-0">
                <div className="text-[13.5px] font-medium">Acrylic</div>
                <div style={{ color: palette.textMuted }} className="text-[12px]">
                  Render acrylic blur effects in some user interface elements
                </div>
              </div>
            </div>
            <WinUIToggleSwitch
              checked={settings.spatialGlass !== false}
              label="Acrylic"
              onToggle={() => updateSetting("spatialGlass", settings.spatialGlass === false)}
            />
          </div>

          <div
            data-odion-block="true"
            data-odion-setting="accessibility-charms-bar"
            style={borderlessBlockStyle}
            className={`rounded-[8px] px-4 py-3.5 flex items-center justify-between gap-4 border-0 outline-none transition-shadow ${
              highlightedSettingKey === "accessibility-charms-bar"
                ? "ring-2 ring-[#0067b8] dark:ring-[#4cc2ff]"
                : ""
            }`}
          >
            <div className="flex items-center gap-3 min-w-0">
              <PanelRight className="w-[18px] h-[18px] text-black dark:text-white shrink-0" />
              <div className="min-w-0">
                <div className="text-[13.5px] font-medium">Charms bar</div>
                <div style={{ color: palette.textMuted }} className="text-[12px]">
                  Show the right-edge Charms bar when hovering the right edge or top/bottom-right
                  corners
                </div>
              </div>
            </div>
            <WinUIToggleSwitch
              checked={settings.charmsBar !== false}
              label="Charms bar"
              onToggle={() => updateSetting("charmsBar", settings.charmsBar === false)}
            />
          </div>
        </section>

        {/* Block Title 2: Search */}
        <section className="space-y-2.5">
          <h2 className="text-[15px] font-semibold">Search</h2>

          {/* Block 2a: Search results */}
          <div
            data-odion-block="true"
            data-odion-setting="accessibility-search-results"
            style={borderlessBlockStyle}
            className={`rounded-[8px] overflow-hidden border-0 outline-none transition-shadow ${
              highlightedSettingKey === "accessibility-search-results"
                ? "ring-2 ring-[#0067b8] dark:ring-[#4cc2ff]"
                : ""
            }`}
          >
            <div className="px-4 py-3.5 flex items-center gap-3">
              <Search className="w-[18px] h-[18px] text-black dark:text-white shrink-0" />
              <div className="min-w-0">
                <div className="text-[13.5px] font-medium">Search results</div>
                <div style={{ color: palette.textMuted }} className="text-[12px]">
                  Choose which type of items you can search for
                </div>
              </div>
            </div>

            {searchCategoryOptions.map((item) => {
              const CategoryIcon = item.Icon;
              const isEnabled = settings[item.key] !== false;
              return (
                <div
                  key={item.key}
                  style={{ borderTop: `0.5px solid ${palette.divider}` }}
                  className="pl-11 pr-4 py-3 flex items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <CategoryIcon className="w-[17px] h-[17px] text-black dark:text-white shrink-0" />
                    <span className="text-[13.5px] font-medium">{item.label}</span>
                  </div>
                  <WinUIToggleSwitch
                    checked={isEnabled}
                    label={item.label}
                    onToggle={() => updateSetting(item.key, !isEnabled)}
                  />
                </div>
              );
            })}
          </div>

          {/* Block 2b: Search history */}
          <div
            data-odion-block="true"
            data-odion-setting="accessibility-search-history"
            style={borderlessBlockStyle}
            className={`rounded-[8px] overflow-hidden border-0 outline-none transition-shadow ${
              highlightedSettingKey === "accessibility-search-history"
                ? "ring-2 ring-[#0067b8] dark:ring-[#4cc2ff]"
                : ""
            }`}
          >
            <div className="px-4 py-3.5 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3 min-w-0">
                <History className="w-[18px] h-[18px] text-black dark:text-white shrink-0" />
                <div className="min-w-0">
                  <div className="text-[13.5px] font-medium">Search history</div>
                  <div style={{ color: palette.textMuted }} className="text-[12px]">
                    Store your search history on this device to improve the indexing
                  </div>
                </div>
              </div>
              <WinUIToggleSwitch
                checked={settings.searchHistoryEnabled !== false}
                label="Search history"
                onToggle={() =>
                  updateSetting("searchHistoryEnabled", settings.searchHistoryEnabled === false)
                }
              />
            </div>

            <div
              style={{ borderTop: `0.5px solid ${palette.divider}` }}
              className="pl-11 pr-4 py-3 flex items-center justify-end sm:justify-start"
            >
              <button
                type="button"
                onClick={handleClearSearchHistory}
                style={{
                  backgroundColor: palette.buttonBg,
                  border: "none",
                  color: palette.text,
                }}
                className="h-[32px] px-3.5 rounded-[6px] text-[12.5px] font-medium inline-flex items-center gap-1.5 cursor-pointer hover:opacity-90 transition-opacity"
              >
                <Trash2 className="w-3.5 h-3.5 text-black dark:text-white" />
                <span>Clear search history</span>
              </button>
            </div>
          </div>
        </section>
      </div>
    );
  };

  const renderInsiderProgram = () => {
    const viveFeatures = getViveFeatures().filter((feature) => feature.key !== "floatBar");
    const enabledCount = viveFeatures.filter((feature) => Boolean(settings[feature.key])).length;

    return (
      <div className="max-w-[780px] space-y-6">
        <div>
          <h1 className="text-[26px] font-semibold tracking-[-0.015em] leading-tight">
            Insider Program
          </h1>
          <p style={{ color: palette.textMuted }} className="text-[13px] mt-1">
            Sodium Insider Program overview, Canary flighting status, and experimental Vive Features
          </p>
        </div>

        {/* Block Title 1: Introduction */}
        <section className="space-y-2.5" data-odion-setting="insider-introduction">
          <h2 className="text-[15px] font-semibold">Introduction</h2>

          {/* Block 1: What is Sodium Insider Program */}
          <div
            data-odion-block="true"
            style={borderlessBlockStyle}
            className={`rounded-[8px] p-4 space-y-2.5 border-0 outline-none transition-shadow ${
              highlightedSettingKey === "insider-introduction"
                ? "ring-2 ring-[#0067b8] dark:ring-[#4cc2ff]"
                : ""
            }`}
          >
            <div className="flex items-center gap-3">
              <FlaskConical className="w-[18px] h-[18px] text-black dark:text-white shrink-0" />
              <h3 className="text-[13.5px] font-semibold">What is Sodium Insider Program</h3>
            </div>
            <div
              style={{ color: palette.textMuted }}
              className="pl-[30px] space-y-2 text-[12.5px] leading-relaxed"
            >
              <p>
                The Sodium Insider Program is an open testing program that gives users early access
                to pre-release features and builds of Sodium before they become publicly available.
              </p>
              <p>
                By joining the program, users can explore upcoming changes, test experimental
                features, and get an exclusive opportunity to access additional, more experimental
                and occasionally unconventional Sodium builds through Sodium Canary.
              </p>
            </div>
          </div>

          {/* Block 2: Functional purpose */}
          <div
            data-odion-block="true"
            style={borderlessBlockStyle}
            className="rounded-[8px] p-4 space-y-2.5 border-0 outline-none"
          >
            <div className="flex items-center gap-3">
              <Sparkles className="w-[18px] h-[18px] text-black dark:text-white shrink-0" />
              <h3 className="text-[13.5px] font-semibold">Functional purpose</h3>
            </div>
            <div
              style={{ color: palette.textMuted }}
              className="pl-[30px] space-y-2 text-[12.5px] leading-relaxed"
            >
              <p>
                Early access to new stuff: Get an early look at new Sodium features, user interface
                updates, and performance improvements before their official release.
              </p>
              <p>
                Feedback are welcome: Share your thoughts and experiences with our early builds. You
                can also submit bug reports, suggest improvements, and vote on ideas to help shape
                the future of Sodium.
              </p>
            </div>
          </div>

          {/* Block 3: Have I joined Sodium Insider Program yet? */}
          <div
            data-odion-block="true"
            style={borderlessBlockStyle}
            className="rounded-[8px] p-4 space-y-2 border-0 outline-none"
          >
            <div className="flex items-center gap-3">
              <CheckCircle2 className="w-[18px] h-[18px] text-black dark:text-white shrink-0" />
              <h3 className="text-[13.5px] font-semibold">
                Have I joined Sodium Insider Program yet?
              </h3>
            </div>
            <p
              style={{ color: palette.textMuted }}
              className="pl-[30px] text-[12.5px] leading-relaxed"
            >
              Great, you have joined Sodium Insider Program and currently running the latest build
              of Sodium!
            </p>
          </div>
        </section>

        {/* Block Title 2: Vive Features */}
        <section className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[15px] font-semibold">Vive Features</h2>
            <span style={{ color: palette.textMuted }} className="text-[12px] tabular-nums">
              {enabledCount} of {viveFeatures.length} enabled
            </span>
          </div>

          <div
            role="status"
            data-odion-warning="vive-features"
            style={{
              backgroundColor: isDark ? "#433519" : "#fff4ce",
              border: isDark
                ? "1px solid rgba(255, 255, 255, 0.06)"
                : "1px solid rgba(0, 0, 0, 0.06)",
              color: isDark ? "#ffffff" : "#1a1a1a",
            }}
            className="rounded-[6px] px-3.5 py-2.5 flex items-center gap-3"
          >
            <svg aria-hidden="true" viewBox="0 0 16 16" className="w-4 h-4 shrink-0" fill="none">
              <circle cx="8" cy="8" r="8" fill={isDark ? "#fce100" : "#9d5d00"} />
              <rect
                x="7.3"
                y="4"
                width="1.4"
                height="5"
                rx="0.7"
                fill={isDark ? "#433519" : "#ffffff"}
              />
              <circle cx="8" cy="11.3" r="0.85" fill={isDark ? "#433519" : "#ffffff"} />
            </svg>
            <p className="text-[13px] leading-snug">
              These features are still in development and may change. Turning them on or off could
              affect performance or stability.
            </p>
          </div>

          <div
            data-odion-block="true"
            data-odion-setting="insider-vive-features"
            style={borderlessBlockStyle}
            className={`rounded-[8px] overflow-hidden border-0 outline-none transition-shadow ${
              highlightedSettingKey === "insider-vive-features"
                ? "ring-2 ring-[#0067b8] dark:ring-[#4cc2ff]"
                : ""
            }`}
          >
            {viveFeatures.map((feature, idx) => {
              const isEnabled = Boolean(settings[feature.key]);
              const isMagnificationFeature = feature.key === "dockbarMagnification";
              const isDreamSceneFeature = feature.key === "dreamScene";
              const isLiquidGlassFeature = feature.key === "liquidGlass";
              const isSwitchDisabled = isLiquidGlassFeature && isEnabled;
              const magnificationPct = Math.round(
                (settings.dockbarMagnificationScale ?? DEFAULT_SETTINGS.dockbarMagnificationScale) *
                  100,
              );
              return (
                <div
                  key={feature.id}
                  data-odion-setting={`vive-${String(feature.key)}`}
                  style={idx > 0 ? { borderTop: `0.5px solid ${palette.divider}` } : undefined}
                  className="px-4 py-3.5 space-y-3"
                >
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-start gap-3 min-w-0">
                      <FlaskConical className="w-[18px] h-[18px] text-black dark:text-white shrink-0 mt-0.5" />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[13.5px] font-medium">{feature.name}</span>
                          <span
                            style={{
                              backgroundColor: palette.buttonBg,
                              color: palette.textMuted,
                            }}
                            className="px-1.5 py-0.5 rounded-[4px] text-[10.5px] font-mono tabular-nums shrink-0"
                          >
                            ID: {feature.id}
                          </span>
                        </div>
                        <div
                          style={{ color: palette.textMuted }}
                          className="text-[12px] mt-0.5 leading-relaxed"
                        >
                          {feature.description}
                        </div>
                        {isLiquidGlassFeature && (
                          <p
                            style={{ color: palette.textMuted }}
                            className="text-[11.5px] mt-1.5 leading-relaxed opacity-85"
                          >
                            Liquid Glass is currently in massive work so bugs and quirks are
                            expected. You cannot turn it off directly but can be turned off through
                            Direct Command using &quot;force disable liquid-glass&quot;
                          </p>
                        )}
                      </div>
                    </div>

                    <WinUIToggleSwitch
                      checked={isEnabled}
                      disabled={isSwitchDisabled}
                      label={feature.name}
                      onToggle={() => {
                        if (isSwitchDisabled) return;
                        const next = !isEnabled;
                        updateSetting(feature.key, next);
                        showAppToast(
                          `${feature.name} (${feature.id}) ${next ? "enabled" : "disabled"}`,
                          { appName: "Preferences" },
                        );
                      }}
                    />
                  </div>

                  {isMagnificationFeature && (
                    <div
                      className={`pl-[30px] pt-1 space-y-1.5 transition-opacity ${
                        isEnabled ? "opacity-100" : "opacity-60"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-[12.5px] font-medium">Magnification size</span>
                        <span
                          style={{ color: palette.textMuted }}
                          className="text-[12px] font-medium tabular-nums"
                        >
                          {magnificationPct}% ({(magnificationPct / 100).toFixed(2)}×)
                        </span>
                      </div>
                      <WinUISlider
                        label="Dockbar Magnification size"
                        min={115}
                        max={200}
                        value={magnificationPct}
                        onChange={(nextPct) => {
                          updateSetting(
                            "dockbarMagnificationScale",
                            Number((nextPct / 100).toFixed(2)),
                          );
                        }}
                      />
                      <div
                        style={{ color: palette.textMuted }}
                        className="flex items-center justify-between text-[11px]"
                      >
                        <span>Subtle (1.15×)</span>
                        <span>Large (2.00×)</span>
                      </div>
                    </div>
                  )}

                  {isDreamSceneFeature && (
                    <div
                      className={`pl-[30px] pt-1 space-y-2 transition-opacity ${
                        isEnabled ? "opacity-100" : "opacity-60"
                      }`}
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          disabled={!isEnabled || isImportingDreamScene}
                          onClick={() => dreamSceneFileInputRef.current?.click()}
                          style={{
                            backgroundColor: palette.buttonBg,
                            border: "none",
                            color: palette.text,
                          }}
                          className="h-[30px] px-3 rounded-[6px] text-[12px] font-medium inline-flex items-center gap-1.5 cursor-pointer hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed transition-opacity"
                        >
                          <Film className="w-3.5 h-3.5 text-black dark:text-white" />
                          <span>
                            {isImportingDreamScene
                              ? "Validating video..."
                              : dreamScene.record
                                ? "Change video (max 1 min)"
                                : "Choose video (max 1 min)"}
                          </span>
                        </button>
                        {dreamScene.record && (
                          <>
                            <button
                              type="button"
                              disabled={!isEnabled}
                              onClick={() =>
                                updateSetting("dreamScenePaused", !settings.dreamScenePaused)
                              }
                              style={{
                                backgroundColor: palette.buttonBg,
                                border: "none",
                                color: palette.text,
                              }}
                              className="h-[30px] px-3 rounded-[6px] text-[12px] font-medium inline-flex items-center gap-1.5 cursor-pointer hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed transition-opacity"
                            >
                              {settings.dreamScenePaused ? (
                                <Play className="w-3.5 h-3.5 text-black dark:text-white" />
                              ) : (
                                <Pause className="w-3.5 h-3.5 text-black dark:text-white" />
                              )}
                              <span>{settings.dreamScenePaused ? "Play" : "Pause"}</span>
                            </button>
                            <button
                              type="button"
                              onClick={(e) => void handleClearDreamScene(e)}
                              style={{
                                backgroundColor: palette.buttonBg,
                                border: "none",
                                color: palette.text,
                              }}
                              className="h-[30px] px-2.5 rounded-[6px] text-[12px] font-medium inline-flex items-center gap-1 cursor-pointer hover:opacity-90 transition-opacity"
                            >
                              <Trash2 className="w-3.5 h-3.5 text-black dark:text-white" />
                              <span>Remove</span>
                            </button>
                          </>
                        )}
                      </div>
                      <div style={{ color: palette.textMuted }} className="text-[11.5px]">
                        {dreamScene.record
                          ? `Loaded: ${dreamScene.record.name} (${formatDreamSceneDuration(dreamScene.record.durationSec)})${
                              currentWallpaperId === DREAMSCENE_WALLPAPER_ID
                                ? settings.dreamScenePaused
                                  ? " · Paused on desktop"
                                  : " · Playing on desktop"
                                : ""
                            }`
                          : "Supports MP4, WebM, or MOV video files up to 1 minute (60 seconds). Also available in Personalization → Themes."}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </div>
    );
  };

  const renderAboutSodium = () => {
    const deviceSpecs = [
      { label: "Device name", value: odionState.deviceName },
      { label: "Device model", value: odionState.deviceModel },
      { label: "Processor", value: "Sodium Virtual Silicon x64 @ 3.80 GHz" },
      { label: "Installed RAM", value: "16.0 GB (15.8 GB usable)" },
      { label: "System type", value: "64-bit operating system, x64-based processor" },
      { label: "Licensed user", value: resolvedProfile.displayName },
    ];

    const sodiumSpecs = [
      { label: "Edition", value: "Sodium 27 (Milestone 2)" },
      { label: "Version", value: "27M2" },
      { label: "OS build", value: "27001.Milestone 2" },
      { label: "Build branch", value: "27001_sod27M2.rs_prerelease.2701c" },
      { label: "Experience", value: "WinUI 3 Desktop Experience Pack 27.27001.0" },
      { label: "Installed on", value: "2026-11-25" },
    ];

    const handleCopySpecs = async (
      section: "device" | "sodium",
      rows: { label: string; value: string }[],
      toastLabel: string,
    ) => {
      const formatted = rows.map((row) => `${row.label}\t${row.value}`).join("\n");
      try {
        await navigator.clipboard?.writeText(formatted);
      } catch {
        // ignore clipboard permission issues in restricted contexts
      }
      setAboutCopiedSection(section);
      showAppToast(toastLabel, { appName: "Preferences" });
      window.setTimeout(() => {
        setAboutCopiedSection((prev) => (prev === section ? null : prev));
      }, 1800);
    };

    return (
      <div className="max-w-[780px] space-y-5">
        <div>
          <h1 className="text-[26px] font-semibold tracking-[-0.015em] leading-tight">
            About Sodium
          </h1>
          <p style={{ color: palette.textMuted }} className="text-[13px] mt-1">
            Device specifications, Sodium OS build details, and system information
          </p>
        </div>

        {/* PC Summary Banner */}
        <section
          data-odion-block="true"
          data-odion-setting="device-name"
          style={borderlessBlockStyle}
          className={`rounded-[8px] p-4 flex flex-wrap items-center justify-between gap-4 border-0 outline-none transition-shadow ${
            highlightedSettingKey === "device-name"
              ? "ring-2 ring-[#0067b8] dark:ring-[#4cc2ff]"
              : ""
          }`}
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-[82px] h-[52px] rounded-[6px] overflow-hidden border border-black/15 dark:border-white/20 shadow-sm shrink-0 bg-[#111827]">
              <img
                src={activeWallpaper.image}
                alt={odionState.deviceName}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="min-w-0">
              <div className="text-[16px] font-semibold leading-tight truncate">
                {odionState.deviceName}
              </div>
              <div style={{ color: palette.textMuted }} className="text-[12px] mt-0.5 truncate">
                {odionState.deviceModel} · OS Build 27001.Milestone 2
              </div>
              <div style={{ color: palette.textMuted }} className="text-[11.5px] mt-0.5 truncate">
                {resolvedProfile.displayName} ({resolvedProfile.email})
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setRenamePcDraft(odionState.deviceName);
                setIsRenamePcOpen(true);
              }}
              style={{
                backgroundColor: palette.buttonBg,
                border: "none",
                color: palette.text,
              }}
              className="h-[32px] px-3.5 rounded-[6px] text-[12.5px] font-medium cursor-pointer hover:opacity-90 transition-opacity"
            >
              Rename this PC
            </button>
            <button
              type="button"
              onClick={() => navigate("/sodver")}
              className="fluent-btn-primary h-[32px] px-3.5 rounded-[6px] text-[12.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer border-none"
            >
              <FluentInfoIcon className="w-3.5 h-3.5" />
              <span>Open About Sodium</span>
            </button>
          </div>
        </section>

        {/* Device specifications */}
        <section
          data-odion-block="true"
          data-odion-setting="about-device-specs"
          style={borderlessBlockStyle}
          className={`rounded-[8px] overflow-hidden border-0 outline-none transition-shadow ${
            highlightedSettingKey === "about-device-specs"
              ? "ring-2 ring-[#0067b8] dark:ring-[#4cc2ff]"
              : ""
          }`}
        >
          <div className="px-4 py-3.5 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <Laptop className="w-[18px] h-[18px] text-black dark:text-white shrink-0" />
              <div className="min-w-0">
                <div className="text-[14px] font-semibold">Device specifications</div>
                <div style={{ color: palette.textMuted }} className="text-[12px]">
                  Hardware profile and workstation configuration
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() =>
                void handleCopySpecs("device", deviceSpecs, "Copied device specifications")
              }
              aria-label="Copy device specifications"
              style={{
                backgroundColor: palette.buttonBg,
                border: "none",
                color: palette.text,
              }}
              className="h-[30px] px-3 rounded-[6px] text-[12px] font-medium inline-flex items-center gap-1.5 cursor-pointer hover:opacity-90 transition-opacity shrink-0"
            >
              {aboutCopiedSection === "device" ? (
                <Check className="w-3.5 h-3.5 text-[#0f7b0f] dark:text-[#6ccb5f]" />
              ) : (
                <Copy className="w-3.5 h-3.5 text-black dark:text-white" />
              )}
              <span>{aboutCopiedSection === "device" ? "Copied" : "Copy"}</span>
            </button>
          </div>

          {deviceSpecs.map((row) => (
            <div
              key={row.label}
              style={{ borderTop: `0.5px solid ${palette.divider}` }}
              className="px-4 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1 sm:gap-4"
            >
              <span style={{ color: palette.textMuted }} className="text-[12.5px]">
                {row.label}
              </span>
              <span className="text-[13px] font-medium select-text sm:text-right">{row.value}</span>
            </div>
          ))}
        </section>

        {/* Sodium specifications */}
        <section
          data-odion-block="true"
          data-odion-setting="about-sodium-specs"
          style={borderlessBlockStyle}
          className={`rounded-[8px] overflow-hidden border-0 outline-none transition-shadow ${
            highlightedSettingKey === "about-sodium-specs"
              ? "ring-2 ring-[#0067b8] dark:ring-[#4cc2ff]"
              : ""
          }`}
        >
          <div className="px-4 py-3.5 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <ShieldCheck className="w-[18px] h-[18px] text-black dark:text-white shrink-0" />
              <div className="min-w-0">
                <div className="text-[14px] font-semibold">Sodium specifications</div>
                <div style={{ color: palette.textMuted }} className="text-[12px]">
                  Operating system edition, version, and Insider build metadata
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() =>
                void handleCopySpecs("sodium", sodiumSpecs, "Copied Sodium specifications")
              }
              aria-label="Copy Sodium specifications"
              style={{
                backgroundColor: palette.buttonBg,
                border: "none",
                color: palette.text,
              }}
              className="h-[30px] px-3 rounded-[6px] text-[12px] font-medium inline-flex items-center gap-1.5 cursor-pointer hover:opacity-90 transition-opacity shrink-0"
            >
              {aboutCopiedSection === "sodium" ? (
                <Check className="w-3.5 h-3.5 text-[#0f7b0f] dark:text-[#6ccb5f]" />
              ) : (
                <Copy className="w-3.5 h-3.5 text-black dark:text-white" />
              )}
              <span>{aboutCopiedSection === "sodium" ? "Copied" : "Copy"}</span>
            </button>
          </div>

          {sodiumSpecs.map((row) => (
            <div
              key={row.label}
              style={{ borderTop: `0.5px solid ${palette.divider}` }}
              className="px-4 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1 sm:gap-4"
            >
              <span style={{ color: palette.textMuted }} className="text-[12.5px]">
                {row.label}
              </span>
              <span className="text-[13px] font-medium select-text sm:text-right">{row.value}</span>
            </div>
          ))}
        </section>

        {/* Related actions */}
        <section
          data-odion-block="true"
          data-odion-setting="about-related"
          style={borderlessBlockStyle}
          className="rounded-[8px] overflow-hidden border-0 outline-none"
        >
          <button
            type="button"
            onClick={() => selectPage("system")}
            className="w-full px-4 py-3 flex items-center justify-between gap-3 hover:bg-black/[0.03] dark:hover:bg-white/[0.06] transition-colors cursor-pointer border-none bg-transparent text-left"
          >
            <div className="flex items-center gap-3 min-w-0">
              <HardDrive className="w-[18px] h-[18px] text-black dark:text-white shrink-0" />
              <div className="min-w-0">
                <div className="text-[13.5px] font-medium">Display, audio & power</div>
                <div style={{ color: palette.textMuted }} className="text-[12px]">
                  Adjust brightness, volume, Energy saver, and Night light in System
                </div>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-black/65 dark:text-white/65 shrink-0" />
          </button>
        </section>
      </div>
    );
  };

  const renderPageContent = () => (
    <div className="w-full max-w-[960px] mx-auto px-5 sm:px-10 py-6 sm:py-8">
      <input
        ref={wallpaperFileInputRef}
        type="file"
        accept="image/*"
        aria-label="Import wallpaper image from device"
        onChange={handleImportWallpaperFile}
        className="hidden"
      />
      <input
        ref={dreamSceneFileInputRef}
        type="file"
        accept="video/*"
        aria-label="Import DreamScene video from device"
        onChange={(e) => void handleImportDreamSceneFile(e)}
        className="hidden"
      />
      <AnimatePresence mode="wait" initial={false} onExitComplete={scrollContainerToTop}>
        <motion.div
          key={activePage}
          initial={!animateControls ? false : { opacity: 0, y: 44 }}
          animate={{ opacity: 1, y: 0 }}
          exit={
            !animateControls
              ? undefined
              : {
                  opacity: 0,
                  y: -10,
                  transition: { duration: 0.11, ease: [0.4, 0, 1, 1] },
                }
          }
          transition={
            !animateControls ? { duration: 0 } : { duration: 0.32, ease: [0.16, 1, 0.3, 1] }
          }
        >
          {activePage === "home" && renderHome()}
          {activePage === "system" && renderSystem()}
          {activePage === "network" && renderNetwork()}
          {[
            "personalization",
            "personalization-desktop",
            "personalization-lock-screen",
            "personalization-dockbar",
            "personalization-menubar",
          ].includes(activePage) && renderPersonalization()}
          {activePage === "apps" && renderApps()}
          {activePage === "accounts" && renderAccounts()}
          {activePage === "datetime" && renderDateTime()}
          {activePage === "accessibility" && renderAccessibility()}
          {activePage === "insider-program" && renderInsiderProgram()}
          {activePage === "about-sodium" && renderAboutSodium()}
        </motion.div>
      </AnimatePresence>
    </div>
  );

  const renamePcDialog =
    typeof document !== "undefined"
      ? createPortal(
          <AnimatePresence>
            {isRenamePcOpen && (
              <div className="fixed inset-0 z-[9995] flex items-center justify-center p-4">
                <motion.div
                  variants={animateControls ? modalBackdropVariants : undefined}
                  initial={animateControls ? "initial" : false}
                  animate={animateControls ? "animate" : { opacity: 1 }}
                  exit={animateControls ? "exit" : { opacity: 0, transition: { duration: 0 } }}
                  onClick={() => setIsRenamePcOpen(false)}
                  className="fixed inset-0 bg-black/45 backdrop-blur-xs"
                />
                <motion.form
                  onSubmit={handleRenamePcSubmit}
                  role="dialog"
                  aria-modal="true"
                  aria-label="Rename your PC"
                  variants={animateControls ? modalDialogVariants : undefined}
                  initial={animateControls ? "initial" : false}
                  animate={animateControls ? "animate" : { opacity: 1, scale: 1, y: 0 }}
                  exit={animateControls ? "exit" : { opacity: 0, transition: { duration: 0 } }}
                  className="fluent-modal-dialog relative w-full max-w-md rounded-[10px] bg-white dark:bg-[#2b2f36] border border-black/10 dark:border-white/12 shadow-2xl overflow-hidden text-[#18181b] dark:text-[#f3f3f3]"
                >
                  <div className="p-5">
                    <div className="flex items-center gap-2.5">
                      <Laptop className="w-5 h-5 text-black dark:text-white" />
                      <h3 className="text-[17px] font-semibold">Rename your PC</h3>
                    </div>
                    <p className="text-[12.5px] text-[#6b7280] dark:text-[#9ca3af] mt-1.5">
                      Current PC name: <strong>{odionState.deviceName}</strong>
                    </p>
                    <input
                      type="text"
                      autoFocus
                      aria-label="New PC name"
                      value={renamePcDraft}
                      onChange={(e) => setRenamePcDraft(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Escape") setIsRenamePcOpen(false);
                      }}
                      className="mt-3 w-full h-[36px] px-3 rounded-[6px] bg-black/[0.04] dark:bg-black/25 border border-black/15 dark:border-white/15 focus:border-[#0067b8] dark:focus:border-[#4cc2ff] outline-none text-[13.5px]"
                      placeholder="Enter a new PC name"
                    />
                  </div>
                  <div className="fluent-modal-footer px-5 py-3.5 bg-black/[0.03] dark:bg-black/20 border-t border-black/[0.08] dark:border-white/[0.08] flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setIsRenamePcOpen(false)}
                      className="h-[32px] px-4 rounded-[6px] border border-black/15 dark:border-white/15 text-[13px] font-medium cursor-pointer bg-transparent"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="fluent-btn-primary h-[32px] px-4 rounded-[6px] text-[13px] font-semibold cursor-pointer border-none"
                    >
                      Save
                    </button>
                  </div>
                </motion.form>
              </div>
            )}
          </AnimatePresence>,
          document.body,
        )
      : null;

  if (isInsideWindowFrame) {
    return (
      <div
        ref={rootRef}
        data-odion-theme={settings.theme}
        className={`${isDark ? "dark" : ""} w-full min-h-full bg-transparent text-[#18181b] dark:text-[#f3f3f3] select-none flex flex-col`}
        style={{
          fontFamily:
            "'Segoe UI Variable Display', 'Segoe UI Variable Text', 'Segoe UI', 'Be Vietnam Pro', system-ui, sans-serif",
        }}
      >
        {renderPageContent()}
        {renamePcDialog}
      </div>
    );
  }

  // Standalone / non-Windows mode fallback using the shared WindowAppSidebar
  return (
    <div
      ref={rootRef}
      data-odion-theme={settings.theme}
      className={`${isDark ? "dark" : ""} w-full h-full relative flex flex-col overflow-hidden text-[#18181b] dark:text-[#f3f3f3] select-none`}
      style={{
        ...getWindowFrameSurfaceStyle(settings.theme),
        fontFamily:
          "'Segoe UI Variable Display', 'Segoe UI Variable Text', 'Segoe UI', 'Be Vietnam Pro', system-ui, sans-serif",
      }}
    >
      <header
        style={getWindowStandaloneSidebarSurfaceStyle(settings.theme)}
        className="h-11 px-2.5 border-b border-black/[0.06] dark:border-white/[0.06] flex items-center gap-2 shrink-0 relative z-30"
      >
        <div className="flex-1 min-w-0 flex items-center gap-2">
          <button
            type="button"
            onClick={() => setIsStandaloneSidebarCollapsed((v) => !v)}
            aria-label={isStandaloneSidebarCollapsed ? "Expand navigation" : "Collapse navigation"}
            className="w-8 h-8 rounded-[5px] flex items-center justify-center hover:bg-black/[0.07] dark:hover:bg-white/[0.09] text-current transition-colors cursor-pointer border-none bg-transparent shrink-0"
          >
            <Menu className="w-4 h-4 stroke-[1.75]" />
          </button>
          <Fluent3DProjectOdionIcon className="w-4 h-4 shrink-0" />
          <span className="text-[13px] font-semibold truncate">Preferences</span>
        </div>
      </header>

      <div className="flex-1 min-h-0 flex relative overflow-hidden">
        <WindowAppSidebar
          currentRoute="/project-odion"
          routeState={{ appSection: activePage }}
          appTitle="Preferences"
          navigate={handleStandaloneSidebarNavigate}
          isCollapsed={isStandaloneSidebarCollapsed}
          onToggleCollapse={() => setIsStandaloneSidebarCollapsed((v) => !v)}
        />
        <div
          style={getWindowMainContentSurfaceStyle(settings.theme)}
          className="window-content-area flex-1 min-w-0 h-full overflow-y-auto overflow-x-hidden rounded-tl-[8px]"
        >
          {renderPageContent()}
        </div>
      </div>
      {renamePcDialog}
    </div>
  );
};
