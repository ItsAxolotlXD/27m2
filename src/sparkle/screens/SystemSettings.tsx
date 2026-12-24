import React, { useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { getTabSlideMotionProps } from "../utils/tabSlideTransition";
import {
  Accessibility,
  AppWindow,
  Apps,
  Battery8,
  Bluetooth,
  Calendar,
  CalendarClock,
  Camera,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Clock,
  Code,
  Copy,
  Droplets,
  ExternalLink,
  Eye,
  FlaskConical,
  Gauge,
  Globe,
  HardDrive,
  History,
  Image,
  ImagePlus,
  Info,
  KeyRound,
  Keyboard,
  Laptop,
  Layers,
  Lock,
  Mail,
  Maximize,
  Monitor,
  Moon,
  MoreHorizontal,
  MousePointer2,
  Paintbrush,
  Palette,
  PanelBottom,
  PanelLeft,
  PanelTop,
  PanelsTopLeft,
  Pause,
  Plane,
  Play,
  Pointer,
  Printer,
  Radio,
  RefreshCw,
  RotateCcw,
  Search,
  SearchSparkle,
  Share2,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Sliders,
  Smartphone,
  Sparkles,
  Sun,
  Tag,
  Target,
  Timer,
  Trash2,
  Type,
  Unlock,
  User,
  Video,
  Volume2,
  VolumeX,
  Wifi,
  WifiOff,
  X,
} from "@/sparkle/components/FluentRegularIcons";
import { supabase } from "@/integrations/supabase/client";
import {
  DEFAULT_SETTINGS,
  resolveDesktopWallpaper,
  type TaskbarLocation,
  useSettings,
} from "../hooks/useSettings";
import { useRubberBandBounce } from "../hooks/useRubberBandBounce";
import { WindowTitleBarPortalContext } from "../components/WindowFrame";
import { getWindowFrameSurfaceStyle } from "../components/WindowAppSidebar";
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
import { showAppToast } from "../utils/toast";
import { getViveFeatures } from "../utils/viveFeatures";
import {
  DEFAULT_LOCK_SECURITY,
  DEFAULT_ODION_BLUETOOTH_CATEGORIES,
  ODION_TIME_ZONE_OPTIONS,
  type LockPinLength,
  type LockSecuritySettings,
  type OdionBluetoothCategory,
  type OdionBluetoothCategoryId,
  type OdionDateFormat,
  type OdionSettingsState,
  computeManualOffsetMs,
  formatCustomOsDateTime,
  formatOsClockParts,
  getResolvedSystemTimeZone,
  loadOdionSettings,
  readLockBackgroundId,
  readLockSecuritySettings,
  readPrimaryLockPassword,
  resolveAccountProfile,
  saveOdionSettings,
  writeLockBackgroundId,
  writeLockSecuritySettings,
  writePrimaryLockPassword,
} from "../services/odionStorage";

export type SystemSettingsSection =
  | "liquid-glass"
  | "appearance"
  | "displays"
  | "wallpaper"
  | "sound"
  | "network"
  | "lock-screen"
  | "datetime"
  | "apps"
  | "accounts"
  | "accessibility"
  | "insider"
  | "about";

interface SystemSettingsRouteState {
  appSection?: string;
  section?: string;
  sectionNonce?: number;
}

interface SystemSettingsProps {
  navigate: (path: string, state?: unknown) => void;
  routeState?: SystemSettingsRouteState | null;
}

interface NavItemDef {
  id: SystemSettingsSection;
  label: string;
  keywords: string;
  badgeBg: string;
  group: "look" | "system" | "prefs" | "more";
  icon: React.ComponentType<{ className?: string }>;
}

const ACCENT_STORAGE_KEY = "macos_system_settings_accent_v1";

interface AccentColorOption {
  id: string;
  label: string;
  hex: string;
  isMulti?: boolean;
}

const ACCENT_COLORS: readonly AccentColorOption[] = [
  { id: "multicolour", label: "Multicolour", hex: "#007aff", isMulti: true },
  { id: "blue", label: "Blue", hex: "#1b74e4" },
  { id: "purple", label: "Purple", hex: "#8e2d88" },
  { id: "pink", label: "Pink", hex: "#df488a" },
  { id: "red", label: "Red", hex: "#d64541" },
  { id: "orange", label: "Orange", hex: "#eb8934" },
  { id: "yellow", label: "Yellow", hex: "#f3c74f" },
  { id: "green", label: "Green", hex: "#6ab34f" },
  { id: "graphite", label: "Graphite", hex: "#8e8e93" },
];

const NAV_ITEMS: readonly NavItemDef[] = [
  {
    id: "liquid-glass",
    label: "Liquid Glass",
    keywords: "liquid glass blur opacity buttons dock menu bar sidebar popup widgets transparency",
    badgeBg: "linear-gradient(180deg, #5ac8fa 0%, #007aff 100%)",
    group: "look",
    icon: Droplets,
  },
  {
    id: "appearance",
    label: "Appearance",
    keywords:
      "appearance light day dark night auto theme mode colour accent dock location top bottom left right size magnification auto hide smart overlay menubar menu bar search widgets window titles tray icons date time profile",
    badgeBg: "linear-gradient(180deg, #2c2c2e 0%, #141416 100%)",
    group: "look",
    icon: Sparkles,
  },
  {
    id: "displays",
    label: "Displays",
    keywords: "display brightness night light energy saver power",
    badgeBg: "linear-gradient(180deg, #35a0ff 0%, #007aff 100%)",
    group: "look",
    icon: Sun,
  },
  {
    id: "wallpaper",
    label: "Wallpaper",
    keywords: "wallpaper background custom image dreamscene video spotlight collection theme",
    badgeBg: "linear-gradient(180deg, #64d2ff 0%, #2aa3e8 100%)",
    group: "look",
    icon: Layers,
  },
  {
    id: "sound",
    label: "Sound",
    keywords: "sound volume audio mute speaker keyboard sound",
    badgeBg: "linear-gradient(180deg, #ff5f7a 0%, #ff2d55 100%)",
    group: "system",
    icon: Volume2,
  },
  {
    id: "network",
    label: "Network & Bluetooth",
    keywords:
      "network wifi airplane mode hotspot metered bluetooth printer mouse keyboard camera mobile",
    badgeBg: "linear-gradient(180deg, #3692ff 0%, #0066eb 100%)",
    group: "system",
    icon: Wifi,
  },
  {
    id: "lock-screen",
    label: "Lock Screen",
    keywords:
      "lock screen wallpaper background security password pin hint disable sign in paired desktop clock",
    badgeBg: "linear-gradient(180deg, #3a3a3c 0%, #171719 100%)",
    group: "system",
    icon: Lock,
  },
  {
    id: "datetime",
    label: "Date & Time",
    keywords: "date time clock timezone 24 hour seconds format sync manual",
    badgeBg: "linear-gradient(180deg, #ffad33 0%, #ff8800 100%)",
    group: "prefs",
    icon: Clock,
  },
  {
    id: "apps",
    label: "Apps",
    keywords: "apps installed uninstall reinstall catalog software",
    badgeBg: "linear-gradient(180deg, #7472f0 0%, #5856d6 100%)",
    group: "prefs",
    icon: Apps,
  },
  {
    id: "accounts",
    label: "Accounts",
    keywords: "account profile user name email sign in out login auth",
    badgeBg: "linear-gradient(180deg, #38a0ff 0%, #0072e5 100%)",
    group: "prefs",
    icon: User,
  },
  {
    id: "accessibility",
    label: "Accessibility",
    keywords: "accessibility motion animations pointer keyboard search history natural language",
    badgeBg: "linear-gradient(180deg, #3395ff 0%, #007aff 100%)",
    group: "prefs",
    icon: Accessibility,
  },
  {
    id: "insider",
    label: "Insider Program",
    keywords: "insider program canary vive features flags experimental beta",
    badgeBg: "linear-gradient(180deg, #c672f2 0%, #9b3fd1 100%)",
    group: "more",
    icon: FlaskConical,
  },
  {
    id: "about",
    label: "About",
    keywords: "about device name rename sodium version build model specs copy",
    badgeBg: "linear-gradient(180deg, #98989f 0%, #6d6d74 100%)",
    group: "more",
    icon: Info,
  },
];

const BLUETOOTH_ICONS: Record<
  OdionBluetoothCategoryId,
  React.ComponentType<{ className?: string }>
> = {
  printers: Printer,
  mouse: MousePointer2,
  keyboard: Keyboard,
  cameras: Camera,
  mobile: Smartphone,
};

function normalizeSection(raw?: string): SystemSettingsSection | null {
  if (!raw) return null;
  const s = raw.toLowerCase().trim();
  if (s === "liquid-glass" || s === "liquidglass" || s === "glass") return "liquid-glass";
  if (
    s === "appearance" ||
    s === "personalization" ||
    s === "home" ||
    s === "desktop-dock" ||
    s === "personalization-dockbar" ||
    s === "dock" ||
    s === "menu-bar" ||
    s === "personalization-menubar"
  )
    return "appearance";
  if (s === "displays" || s === "system") return "displays";
  if (s === "wallpaper" || s === "personalization-desktop") return "wallpaper";
  if (s === "sound" || s === "audio") return "sound";
  if (s === "network" || s === "bluetooth" || s === "network-and-connection") return "network";
  if (s === "lock-screen" || s === "personalization-lock-screen") return "lock-screen";
  if (s === "datetime" || s === "date-and-time" || s === "time") return "datetime";
  if (s === "apps" || s === "apps-and-features") return "apps";
  if (s === "accounts" || s === "account") return "accounts";
  if (s === "accessibility") return "accessibility";
  if (s === "insider" || s === "insider-program" || s === "vive") return "insider";
  if (s === "about" || s === "about-sodium") return "about";
  return null;
}

const MacToggle: React.FC<{
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  accentHex?: string;
  disabled?: boolean;
}> = ({ checked, onChange, label, accentHex = "#34c759", disabled = false }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={label}
    disabled={disabled}
    onClick={() => {
      if (!disabled) onChange(!checked);
    }}
    style={
      {
        "--settings-toggle-accent": accentHex,
      } as React.CSSProperties
    }
    className={`mac-oval-toggle relative inline-flex h-[22px] w-[44px] shrink-0 items-center rounded-full p-[2px] border-0 outline-none ${
      disabled ? "opacity-45 cursor-not-allowed" : "cursor-pointer"
    }`}
  >
    <span
      aria-hidden="true"
      className="pointer-events-none block h-[18px] w-[26px] rounded-full bg-white"
    />
  </button>
);

const MacSlider: React.FC<{
  value: number;
  min: number;
  max: number;
  step?: number;
  label: string;
  accentHex?: string;
  onChange: (next: number) => void;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}> = ({
  value,
  min,
  max,
  step = 1,
  label,
  accentHex = "#007aff",
  onChange,
  leftIcon,
  rightIcon,
}) => {
  const pct = max > min ? Math.max(0, Math.min(100, ((value - min) / (max - min)) * 100)) : 0;
  return (
    <div className="flex items-center gap-2.5 w-full">
      {leftIcon && <span className="text-black/50 dark:text-white/55 shrink-0">{leftIcon}</span>}
      <div className="relative flex items-center flex-1 h-6">
        <div className="w-full h-[4px] rounded-full bg-black/[0.12] dark:bg-white/[0.18] overflow-hidden pointer-events-none">
          <div
            className="h-full rounded-full transition-[width] duration-75"
            style={{ width: `${pct}%`, backgroundColor: accentHex }}
          />
        </div>
        <div
          aria-hidden="true"
          className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-[28px] h-[17px] rounded-full bg-white shadow-[0_1px_4px_rgba(0,0,0,0.28),0_0_0_0.5px_rgba(0,0,0,0.1)] pointer-events-none transition-[left,transform] duration-75"
          style={{ left: `${pct}%` }}
        />
        <input
          type="range"
          aria-label={label}
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => onChange(Number(e.target.value))}
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
        />
      </div>
      {rightIcon && <span className="text-black/50 dark:text-white/55 shrink-0">{rightIcon}</span>}
    </div>
  );
};

const SettingsCard: React.FC<{ children: React.ReactNode; className?: string }> = ({
  children,
  className = "",
}) => (
  <div
    className={`macos-settings-card rounded-[12px] overflow-hidden divide-y divide-black/[0.06] dark:divide-white/[0.07] ${className}`}
  >
    {children}
  </div>
);

const SettingsRow: React.FC<{
  title: string;
  description?: string;
  icon?: React.ReactNode;
  children: React.ReactNode;
  align?: "center" | "start";
}> = ({ title, description, icon, children, align = "center" }) => (
  <div
    className={`px-4 py-3 flex ${
      align === "start" ? "items-start" : "items-center"
    } justify-between gap-4`}
  >
    <div
      className={`min-w-0 flex-1 flex ${align === "start" ? "items-start" : "items-center"} gap-2.5`}
    >
      {icon && (
        <span
          aria-hidden="true"
          className={`w-[20px] h-[20px] flex items-center justify-center shrink-0 text-black/65 dark:text-white/70 [&>svg]:w-[17px] [&>svg]:h-[17px] ${
            align === "start" ? "mt-0.5" : ""
          }`}
        >
          {icon}
        </span>
      )}
      <div className="min-w-0 flex-1">
        <div className="text-[13.5px] font-medium leading-[1.35] text-[#1d1d1f] dark:text-white">
          {title}
        </div>
        {description && (
          <div className="text-[12px] leading-[1.4] text-black/55 dark:text-white/55 mt-0.5">
            {description}
          </div>
        )}
      </div>
    </div>
    <div className="shrink-0 flex items-center gap-2">{children}</div>
  </div>
);

const SegmentedControl = <T extends string>({
  value,
  options,
  onChange,
  ariaLabel,
}: {
  value: T;
  options: readonly { value: T; label: string }[];
  onChange: (next: T) => void;
  ariaLabel: string;
}) => (
  <div
    role="group"
    aria-label={ariaLabel}
    className="inline-flex items-center p-[2px] rounded-[7px] bg-black/[0.06] dark:bg-white/[0.1]"
  >
    {options.map((opt) => {
      const active = opt.value === value;
      return (
        <button
          key={opt.value}
          type="button"
          onClick={() => onChange(opt.value)}
          className={`px-2.5 h-[24px] rounded-[5.5px] text-[12px] font-medium transition-all cursor-pointer border-0 ${
            active
              ? "bg-white dark:bg-[#3a3b42] text-[#1d1d1f] dark:text-white shadow-[0_1px_2px_rgba(0,0,0,0.14)]"
              : "bg-transparent text-black/65 dark:text-white/65 hover:text-black dark:hover:text-white"
          }`}
        >
          {opt.label}
        </button>
      );
    })}
  </div>
);

const MacAppearanceThumbnail: React.FC<{ mode: "light" | "dark" | "auto" }> = ({ mode }) => {
  const renderHalf = (isDarkHalf: boolean) => (
    <div
      className={`w-full h-full relative overflow-hidden ${
        isDarkHalf
          ? "bg-gradient-to-br from-[#0f172a] via-[#1e1b4b] to-[#312e81]"
          : "bg-gradient-to-br from-[#93c5fd] via-[#c4b5fd] to-[#fbcfe8]"
      }`}
    >
      {/* Top menu bar */}
      <div className={`h-[7px] w-full ${isDarkHalf ? "bg-black/45" : "bg-white/55"}`} />
      {/* Simulated window */}
      <div
        className={`absolute left-1.5 right-1.5 top-[10px] bottom-[7px] rounded-[4px] border overflow-hidden ${
          isDarkHalf ? "bg-[#1c1d22]/90 border-white/15" : "bg-white/90 border-black/10"
        }`}
      >
        <div
          className={`h-[7px] px-1 flex items-center gap-[2px] ${
            isDarkHalf ? "bg-white/5" : "bg-black/[0.04]"
          }`}
        >
          <span className="w-[3px] h-[3px] rounded-full bg-[#ff5f57]" />
          <span className="w-[3px] h-[3px] rounded-full bg-[#febc2e]" />
          <span className="w-[3px] h-[3px] rounded-full bg-[#28c840]" />
        </div>
        <div className="p-1.5 space-y-[3px]">
          <div className="h-[5px] w-3/4 rounded-[2px] bg-[#007aff]/80" />
          <div
            className={`h-[3px] w-1/2 rounded-full ${isDarkHalf ? "bg-white/20" : "bg-black/15"}`}
          />
          <div
            className={`h-[3px] w-2/3 rounded-full ${isDarkHalf ? "bg-white/15" : "bg-black/10"}`}
          />
        </div>
      </div>
      {/* Mini dock */}
      <div className="absolute bottom-[2px] left-1/2 -translate-x-1/2 h-[3.5px] w-7 rounded-full bg-white/45" />
    </div>
  );

  if (mode === "auto") {
    return (
      <div className="w-[68px] h-[44px] rounded-[6px] overflow-hidden flex">
        <div className="w-1/2 h-full overflow-hidden">{renderHalf(false)}</div>
        <div className="w-1/2 h-full overflow-hidden">{renderHalf(true)}</div>
      </div>
    );
  }
  return (
    <div className="w-[68px] h-[44px] rounded-[6px] overflow-hidden">
      {renderHalf(mode === "dark")}
    </div>
  );
};

const DOCK_PREVIEW_DOTS = ["#3b82f6", "#34c759", "#ff9500", "#ff3b30"] as const;

const MacDockPositionThumbnail: React.FC<{ position: TaskbarLocation; isDark: boolean }> = ({
  position,
  isDark,
}) => {
  const isVertical = position === "left" || position === "right";
  const dockPositionClass =
    position === "top"
      ? "top-[3px] left-1/2 -translate-x-1/2 flex-row px-[3px] py-[2px] gap-[2px]"
      : position === "left"
        ? "left-[3px] top-1/2 -translate-y-1/2 flex-col py-[3px] px-[2px] gap-[2px]"
        : position === "right"
          ? "right-[3px] top-1/2 -translate-y-1/2 flex-col py-[3px] px-[2px] gap-[2px]"
          : "bottom-[3px] left-1/2 -translate-x-1/2 flex-row px-[3px] py-[2px] gap-[2px]";

  const windowInsetClass =
    position === "top"
      ? "left-2.5 right-2.5 top-[15px] bottom-[5px]"
      : position === "left"
        ? "left-[16px] right-2 top-[11px] bottom-[6px]"
        : position === "right"
          ? "left-2 right-[16px] top-[11px] bottom-[6px]"
          : "left-2.5 right-2.5 top-[11px] bottom-[15px]";

  return (
    <div
      className={`w-[68px] h-[44px] rounded-[6px] overflow-hidden relative ${
        isDark
          ? "bg-gradient-to-br from-[#0f172a] via-[#1e1b4b] to-[#312e81]"
          : "bg-gradient-to-br from-[#93c5fd] via-[#c4b5fd] to-[#fbcfe8]"
      }`}
    >
      {/* Top menu bar when dock isn't occupying top */}
      {position !== "top" && (
        <div className={`h-[6px] w-full ${isDark ? "bg-black/45" : "bg-white/55"}`} />
      )}
      {/* Simulated window */}
      <div
        className={`absolute rounded-[4px] border overflow-hidden ${windowInsetClass} ${
          isDark ? "bg-[#1c1d22]/85 border-white/15" : "bg-white/85 border-black/10"
        }`}
      >
        <div
          className={`h-[6px] px-1 flex items-center gap-[2px] ${
            isDark ? "bg-white/5" : "bg-black/[0.04]"
          }`}
        >
          <span className="w-[2.5px] h-[2.5px] rounded-full bg-[#ff5f57]" />
          <span className="w-[2.5px] h-[2.5px] rounded-full bg-[#febc2e]" />
          <span className="w-[2.5px] h-[2.5px] rounded-full bg-[#28c840]" />
        </div>
        <div className="p-1 space-y-[2.5px]">
          <div className="h-[3px] w-2/3 rounded-full bg-[#007aff]/75" />
          <div
            className={`h-[2.5px] w-1/2 rounded-full ${isDark ? "bg-white/20" : "bg-black/15"}`}
          />
        </div>
      </div>
      {/* Dock preview pill */}
      <div
        className={`absolute flex items-center rounded-[4px] border shadow-sm ${dockPositionClass} ${
          isDark ? "bg-black/55 border-white/25" : "bg-white/75 border-black/10"
        }`}
      >
        {DOCK_PREVIEW_DOTS.map((color) => (
          <span
            key={color}
            style={{ backgroundColor: color }}
            className={`rounded-[1.5px] ${isVertical ? "w-[4.5px] h-[4.5px]" : "w-[5px] h-[5px]"}`}
          />
        ))}
      </div>
    </div>
  );
};

export const SystemSettings: React.FC<SystemSettingsProps> = ({ navigate, routeState }) => {
  const { settings, updateSetting, updateMultipleSettings } = useSettings();
  const isLightMode = settings.theme === "light";
  const { isInsideWindowFrame } = useContext(WindowTitleBarPortalContext);
  const session = useAuthSession();
  const spotlight = useSpotlightCollection();
  const dreamScene = useDreamSceneVideo();
  const uninstalledAppIds = useUninstalledAppIds();

  const initialSection =
    normalizeSection(routeState?.appSection ?? routeState?.section) ?? "appearance";

  const [history, setHistory] = useState<SystemSettingsSection[]>([initialSection]);
  const [historyIndex, setHistoryIndex] = useState(0);
  const activeSection = history[historyIndex] ?? "appearance";

  const [searchQuery, setSearchQuery] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(() => !settings.mobileMode);

  useEffect(() => {
    if (settings.mobileMode) {
      setSidebarOpen(false);
    }
  }, [settings.mobileMode]);
  const [odionState, setOdionState] = useState<OdionSettingsState>(() => loadOdionSettings());
  const [lockBgId, setLockBgId] = useState<string | null>(() => readLockBackgroundId());
  const [lockSecurity, setLockSecurity] = useState<LockSecuritySettings>(() =>
    readLockSecuritySettings(),
  );
  const [hasPrimaryPassword, setHasPrimaryPassword] = useState<boolean>(() =>
    Boolean(readPrimaryLockPassword()),
  );
  const [lockPasswordDraft, setLockPasswordDraft] = useState("");
  const [lockPasswordHintDraft, setLockPasswordHintDraft] = useState(
    () => readLockSecuritySettings().passwordHint,
  );
  const [lockPinDraft, setLockPinDraft] = useState("");
  const [lockPinHintDraft, setLockPinHintDraft] = useState(
    () => readLockSecuritySettings().pinHint,
  );
  const [isResetConfirmOpen, setIsResetConfirmOpen] = useState(false);
  const [customWallpaper, setCustomWallpaper] = useState<CustomWallpaperRecord | null>(() =>
    readCustomWallpaper(),
  );
  const [btCategories, setBtCategories] = useState<OdionBluetoothCategory[]>(
    () => DEFAULT_ODION_BLUETOOTH_CATEGORIES,
  );
  const [expandedBtCategory, setExpandedBtCategory] = useState<OdionBluetoothCategoryId | null>(
    "mouse",
  );
  const [accentId, setAccentId] = useState<string>(() => {
    if (typeof window === "undefined") return "multicolour";
    try {
      return localStorage.getItem(ACCENT_STORAGE_KEY) || "multicolour";
    } catch {
      return "multicolour";
    }
  });

  const activeAccent = ACCENT_COLORS.find((c) => c.id === accentId) ??
    ACCENT_COLORS[0] ?? {
      id: "multicolour",
      label: "Multicolour",
      hex: "#007aff",
    };

  // Apps filter
  const [appsSearchQuery, setAppsSearchQuery] = useState("");
  const [appsFilter, setAppsFilter] = useState<"all" | "installed" | "uninstalled">("all");

  // Rename PC modal
  const [isRenamePcOpen, setIsRenamePcOpen] = useState(false);
  const [renamePcDraft, setRenamePcDraft] = useState("");
  const [copiedKey, setCopiedKey] = useState<"device" | "sodium" | null>(null);

  // Date & Time state
  const [nowClock, setNowClock] = useState<Date>(() => new Date());
  const [manualDateDraft, setManualDateDraft] = useState<string>(
    () => formatOsClockParts(loadOdionSettings()).isoDateInput,
  );
  const [manualTimeDraft, setManualTimeDraft] = useState<string>(
    () => formatOsClockParts(loadOdionSettings()).isoTimeInput,
  );

  // Account drafts
  const resolvedProfile = useMemo(
    () => resolveAccountProfile(session, odionState),
    [session, odionState],
  );
  const [accountNameDraft, setAccountNameDraft] = useState(() => resolvedProfile.displayName);
  const [accountEmailDraft, setAccountEmailDraft] = useState(() => odionState.userEmail);

  const wallpaperInputRef = useRef<HTMLInputElement | null>(null);
  const dreamVideoInputRef = useRef<HTMLInputElement | null>(null);
  const contentScrollRef = useRef<HTMLDivElement | null>(null);
  const { innerRef: contentBounceRef } = useRubberBandBounce(contentScrollRef, {
    maxOffset: 38,
    disabled: settings.reduceAllMotion,
  });
  const { scrollRef: sidebarScrollRef, innerRef: sidebarBounceRef } = useRubberBandBounce<
    HTMLElement,
    HTMLDivElement
  >(undefined, {
    maxOffset: 30,
    disabled: settings.reduceAllMotion,
  });

  const historyIndexRef = useRef(historyIndex);
  historyIndexRef.current = historyIndex;

  const navigateToSection = useCallback((next: SystemSettingsSection) => {
    setHistory((prev) => {
      const sliced = prev.slice(0, historyIndexRef.current + 1);
      if (sliced[sliced.length - 1] === next) return sliced;
      const updated = [...sliced, next];
      historyIndexRef.current = updated.length - 1;
      setHistoryIndex(updated.length - 1);
      return updated;
    });
    contentScrollRef.current?.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
  }, []);

  const goBack = useCallback(() => {
    setHistoryIndex((idx) => Math.max(0, idx - 1));
    contentScrollRef.current?.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
  }, []);

  const goForward = useCallback(() => {
    setHistoryIndex((idx) => Math.min(history.length - 1, idx + 1));
    contentScrollRef.current?.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
  }, [history.length]);

  useEffect(() => {
    const incoming = normalizeSection(routeState?.appSection ?? routeState?.section);
    if (incoming) {
      navigateToSection(incoming);
    }
  }, [routeState?.appSection, routeState?.section, routeState?.sectionNonce, navigateToSection]);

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
      setLockBgId(readLockBackgroundId());
      const nextSec = readLockSecuritySettings();
      setLockSecurity(nextSec);
      setLockPasswordHintDraft(nextSec.passwordHint);
      setLockPinHintDraft(nextSec.pinHint);
      setHasPrimaryPassword(Boolean(readPrimaryLockPassword()));
    };
    window.addEventListener("sparkle:pc-settings-updated", syncExternal);
    window.addEventListener("storage", syncExternal);
    return () => {
      window.removeEventListener("sparkle:pc-settings-updated", syncExternal);
      window.removeEventListener("storage", syncExternal);
    };
  }, []);

  useEffect(() => {
    if (activeSection !== "datetime") return;
    setNowClock(new Date());
    const id = window.setInterval(() => setNowClock(new Date()), 1000);
    return () => window.clearInterval(id);
  }, [activeSection]);

  const updateOdionState = useCallback((patch: Partial<OdionSettingsState>) => {
    setOdionState((prev) => {
      const next = { ...prev, ...patch };
      saveOdionSettings(next);
      return next;
    });
  }, []);

  const handleSelectAccent = useCallback((id: string) => {
    setAccentId(id);
    try {
      localStorage.setItem(ACCENT_STORAGE_KEY, id);
    } catch {
      // ignore storage errors
    }
    const found = ACCENT_COLORS.find((c) => c.id === id);
    if (found) {
      showAppToast(`Accent colour set to ${found.label}`, { appName: "System Preferences" });
    }
  }, []);

  const handleResetAllOptions = useCallback(() => {
    updateMultipleSettings({
      ...DEFAULT_SETTINGS,
      windowsMode: true,
    });
    setAccentId("multicolour");
    try {
      localStorage.setItem(ACCENT_STORAGE_KEY, "multicolour");
    } catch {
      // ignore storage errors
    }
    writeLockBackgroundId(null);
    setLockBgId(null);
    writePrimaryLockPassword("");
    setHasPrimaryPassword(false);
    setLockPasswordDraft("");
    setLockPinDraft("");
    const resetSec = writeLockSecuritySettings({ ...DEFAULT_LOCK_SECURITY });
    setLockSecurity(resetSec);
    setLockPasswordHintDraft("");
    setLockPinHintDraft("");
    setIsResetConfirmOpen(false);
    showAppToast("All options have been reset to defaults", { appName: "System Preferences" });
  }, [updateMultipleSettings]);

  const filteredNavItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return NAV_ITEMS;
    return NAV_ITEMS.filter(
      (item) => item.label.toLowerCase().includes(q) || item.keywords.toLowerCase().includes(q),
    );
  }, [searchQuery]);

  const activeNavMeta = NAV_ITEMS.find((i) => i.id === activeSection) ?? NAV_ITEMS[0]!;

  const activeWallpaper = useMemo(
    () =>
      resolveDesktopWallpaper(settings.windowsWallpaper, settings.theme, {
        followTheme: settings.desktopWallpaperFollowsTheme !== false,
        customWallpaper,
        spotlightPhoto: spotlight.currentPhoto,
      }),
    [
      settings.windowsWallpaper,
      settings.theme,
      settings.desktopWallpaperFollowsTheme,
      customWallpaper,
      spotlight.currentPhoto,
    ],
  );

  const wallpaperOptions = useMemo<WallpaperOption[]>(() => {
    const list: WallpaperOption[] = [...WINDOWS_WALLPAPERS];
    if (customWallpaper) {
      list.unshift(buildCustomWallpaperOption(customWallpaper));
    }
    return list;
  }, [customWallpaper]);

  const handleImportWallpaper = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      const dataUrl = await importImageFileAsDataUrl(file);
      const record: CustomWallpaperRecord = {
        id: CUSTOM_WALLPAPER_ID,
        name: file.name.replace(/\.[^.]+$/, "") || "Custom Wallpaper",
        dataUrl,
        updatedAt: Date.now(),
      };
      saveCustomWallpaper(record);
      setCustomWallpaper(record);
      updateMultipleSettings({
        windowsWallpaper: CUSTOM_WALLPAPER_ID,
        desktopWallpaperFollowsTheme: false,
      });
      showAppToast("Custom wallpaper applied", { appName: "System Preferences" });
    } catch {
      showAppToast("Could not import image", { appName: "System Preferences" });
    }
  };

  const handleImportDreamScene = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      await importDreamSceneVideoFile(file);
      updateMultipleSettings({
        dreamScene: true,
        dreamScenePaused: false,
        windowsWallpaper: DREAMSCENE_WALLPAPER_ID,
      });
      showAppToast("DreamScene video applied", { appName: "System Preferences" });
    } catch (err) {
      showAppToast(err instanceof Error ? err.message : "Could not import video", {
        appName: "System Preferences",
      });
    }
  };

  const handleSaveAccount = () => {
    const cleanName = accountNameDraft.trim();
    if (!cleanName) {
      showAppToast("Display name cannot be empty", { appName: "System Preferences" });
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
    showAppToast(`Account updated to ${cleanName}`, { appName: "System Preferences" });
  };

  const handleCopyInfo = (kind: "device" | "sodium") => {
    const text =
      kind === "device"
        ? `Device name: ${odionState.deviceName}\nModel: ${odionState.deviceModel}\nProcessor: Virtual x64 CPU\nInstalled RAM: 16.0 GB`
        : `OS: Sodium 27 (Milestone 2)\nBuild: 27004.1000\nExperience: Liquid Glass Feature Pack`;
    void navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedKey(kind);
    window.setTimeout(() => setCopiedKey(null), 1600);
    showAppToast(
      kind === "device" ? "Device specifications copied" : "Sodium specifications copied",
      {
        appName: "System Preferences",
      },
    );
  };

  const renderSidebarGroup = (group: NavItemDef["group"]) => {
    const items = filteredNavItems.filter((item) => item.group === group);
    if (items.length === 0) return null;
    return (
      <div key={group} className="space-y-0.5">
        {items.map((item) => {
          const Icon = item.icon;
          const active = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              data-active={active ? "true" : "false"}
              onClick={() => navigateToSection(item.id)}
              className={`macos-sidebar-item w-full h-[30px] px-2.5 rounded-[9px] flex items-center gap-2 text-[13px] font-medium transition-colors cursor-pointer border-0 text-left ${
                active
                  ? "bg-black/[0.08] dark:bg-white/[0.16] text-[#111827] dark:text-white"
                  : "bg-transparent text-[#1f2937] dark:text-white/85 hover:bg-black/[0.045] dark:hover:bg-white/[0.08]"
              }`}
            >
              <span className="w-[21px] h-[21px] flex items-center justify-center shrink-0">
                <Icon
                  className={`macos-sidebar-icon w-[18px] h-[18px] shrink-0 ${
                    isLightMode ? "text-black" : "text-white"
                  }`}
                />
              </span>
              <span className="truncate flex-1">{item.label}</span>
            </button>
          );
        })}
      </div>
    );
  };

  const renderLiquidGlass = () => {
    const clampPct = (v: unknown, fallback: number) =>
      typeof v === "number" && Number.isFinite(v) ? Math.max(0, Math.min(100, v)) : fallback;

    const btnBlur = clampPct(settings.liquidGlassButtonsBlur, 20);
    const btnOpacity = clampPct(settings.liquidGlassButtonsOpacity, 15);
    const dockBlur = clampPct(settings.liquidGlassDockBlur, 20);
    const dockOpacity = clampPct(settings.liquidGlassDockOpacity, 30);
    const menuBarBlur = clampPct(settings.liquidGlassMenuBarBlur, 20);
    const menuBarOpacity = clampPct(settings.liquidGlassMenuBarOpacity, 10);
    const sidebarBlur = clampPct(settings.liquidGlassSidebarBlur, 20);
    const sidebarOpacity = clampPct(settings.liquidGlassSidebarOpacity, 50);
    const popupBlur = clampPct(settings.liquidGlassPopupBlur, 20);
    const popupOpacity = clampPct(settings.liquidGlassPopupOpacity, 50);
    const widgetsBlur = clampPct(settings.liquidGlassWidgetsBlur, 20);
    const widgetsOpacity = clampPct(settings.liquidGlassWidgetsOpacity, 50);

    const glassElements = [
      {
        id: "buttons",
        label: "Buttons",
        blurKey: "liquidGlassButtonsBlur" as const,
        opacityKey: "liquidGlassButtonsOpacity" as const,
        blur: btnBlur,
        opacity: btnOpacity,
        defaultBlur: 20,
        defaultOpacity: 15,
      },
      {
        id: "dock",
        label: "Dock",
        blurKey: "liquidGlassDockBlur" as const,
        opacityKey: "liquidGlassDockOpacity" as const,
        blur: dockBlur,
        opacity: dockOpacity,
        defaultBlur: 20,
        defaultOpacity: 30,
      },
      {
        id: "menubar",
        label: "Menu Bar",
        blurKey: "liquidGlassMenuBarBlur" as const,
        opacityKey: "liquidGlassMenuBarOpacity" as const,
        blur: menuBarBlur,
        opacity: menuBarOpacity,
        defaultBlur: 20,
        defaultOpacity: 10,
      },
      {
        id: "sidebar",
        label: "App Sidebar",
        blurKey: "liquidGlassSidebarBlur" as const,
        opacityKey: "liquidGlassSidebarOpacity" as const,
        blur: sidebarBlur,
        opacity: sidebarOpacity,
        defaultBlur: 20,
        defaultOpacity: 50,
      },
      {
        id: "popup",
        label: "Popup Menu",
        blurKey: "liquidGlassPopupBlur" as const,
        opacityKey: "liquidGlassPopupOpacity" as const,
        blur: popupBlur,
        opacity: popupOpacity,
        defaultBlur: 20,
        defaultOpacity: 50,
      },
      {
        id: "widgets",
        label: "Widgets",
        blurKey: "liquidGlassWidgetsBlur" as const,
        opacityKey: "liquidGlassWidgetsOpacity" as const,
        blur: widgetsBlur,
        opacity: widgetsOpacity,
        defaultBlur: 20,
        defaultOpacity: 50,
      },
    ];

    const resetLiquidGlassDefaults = () => {
      glassElements.forEach((el) => {
        updateSetting(el.blurKey, el.defaultBlur);
        updateSetting(el.opacityKey, el.defaultOpacity);
      });
    };

    const previewBtnBlurPx = Number((btnBlur * 0.5).toFixed(1));
    const previewBtnAlpha = btnOpacity / 100;
    const previewPopupBlurPx = Number((popupBlur * 0.5).toFixed(1));
    const previewPopupAlpha = popupOpacity / 100;
    const previewMenuBlurPx = Number((menuBarBlur * 0.5).toFixed(1));
    const previewMenuAlpha = menuBarOpacity / 100;

    return (
      <div className="space-y-6">
        <div className="space-y-2">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-[13px] font-bold text-[#1d1d1f] dark:text-white">Liquid Glass</h2>
            <button
              type="button"
              onClick={resetLiquidGlassDefaults}
              className="text-[11.5px] font-medium px-2.5 py-1 rounded-full text-black/65 dark:text-white/70 hover:text-black dark:hover:text-white bg-black/[0.05] dark:bg-white/[0.08] hover:bg-black/[0.1] dark:hover:bg-white/[0.14] border-0 cursor-pointer transition-colors"
            >
              Reset defaults
            </button>
          </div>
          <SettingsCard>
            <div className="px-4 py-4 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
              <div className="space-y-1.5 sm:w-[150px] shrink-0 pt-0.5">
                <div className="text-[13.5px] font-medium text-[#1d1d1f] dark:text-white">
                  Preview
                </div>
                <p className="text-[11.5px] leading-snug text-black/50 dark:text-white/50">
                  Window backgrounds stay solid while glass elements adjust independently.
                </p>
              </div>
              <div className="flex-1 min-w-0 max-w-[390px]">
                <div className="relative h-[156px] rounded-[12px] overflow-hidden border border-black/[0.08] dark:border-white/[0.12] bg-[#1e293b]">
                  <img
                    src={activeWallpaper.image}
                    alt="Liquid Glass preview"
                    className="w-full h-full object-cover"
                  />
                  {/* Preview Menu Bar */}
                  <div
                    style={{
                      backgroundColor: isLightMode
                        ? `rgba(255, 255, 255, ${previewMenuAlpha})`
                        : `rgba(28, 30, 36, ${previewMenuAlpha})`,
                      backdropFilter: `blur(${previewMenuBlurPx}px) saturate(165%)`,
                      WebkitBackdropFilter: `blur(${previewMenuBlurPx}px) saturate(165%)`,
                    }}
                    className="absolute top-0 inset-x-0 h-5 px-2.5 flex items-center justify-between text-[9.5px] font-semibold text-[#1d1d1f] dark:text-white border-b border-black/5 dark:border-white/10"
                  >
                    <span>Sodium</span>
                    <span>9:41</span>
                  </div>
                  <div className="absolute top-8 inset-x-3 flex items-center gap-2">
                    <div
                      style={{
                        backgroundColor: isLightMode
                          ? `rgba(255, 255, 255, ${previewBtnAlpha})`
                          : `rgba(30, 32, 40, ${previewBtnAlpha})`,
                        backdropFilter: `blur(${previewBtnBlurPx}px) saturate(160%)`,
                        WebkitBackdropFilter: `blur(${previewBtnBlurPx}px) saturate(160%)`,
                      }}
                      className="h-9 px-3 rounded-full border border-white/45 dark:border-white/25 shadow-[0_2px_10px_rgba(0,0,0,0.16)] flex items-center gap-2.5 text-[#1d1d1f] dark:text-white"
                    >
                      <Share2 className="w-3.5 h-3.5" />
                      <MoreHorizontal className="w-3.5 h-3.5" />
                    </div>
                    <div
                      style={{
                        backgroundColor: isLightMode
                          ? `rgba(255, 255, 255, ${previewBtnAlpha})`
                          : `rgba(30, 32, 40, ${previewBtnAlpha})`,
                        backdropFilter: `blur(${previewBtnBlurPx}px) saturate(160%)`,
                        WebkitBackdropFilter: `blur(${previewBtnBlurPx}px) saturate(160%)`,
                      }}
                      className="h-9 w-9 rounded-full border border-white/45 dark:border-white/25 shadow-[0_2px_10px_rgba(0,0,0,0.16)] flex items-center justify-center text-[#1d1d1f] dark:text-white shrink-0"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </div>
                    <div
                      style={{
                        backgroundColor: isLightMode
                          ? `rgba(255, 255, 255, ${previewPopupAlpha})`
                          : `rgba(30, 32, 40, ${previewPopupAlpha})`,
                        backdropFilter: `blur(${previewPopupBlurPx}px) saturate(160%)`,
                        WebkitBackdropFilter: `blur(${previewPopupBlurPx}px) saturate(160%)`,
                      }}
                      className="h-9 px-3 rounded-full border border-white/45 dark:border-white/25 shadow-[0_2px_10px_rgba(0,0,0,0.16)] flex items-center gap-2 text-[#1d1d1f]/80 dark:text-white/85 flex-1 min-w-0"
                    >
                      <Search className="w-3.5 h-3.5 shrink-0" />
                      <span className="text-[12.5px] font-medium truncate">Search</span>
                    </div>
                  </div>
                  {/* Solid Window Surface Preview */}
                  <div className="absolute inset-x-0 bottom-0 px-4 py-2 bg-[#f5f5f7] dark:bg-[#1e1f24] border-t border-black/10 dark:border-white/10">
                    <div className="text-[12.5px] font-semibold tracking-tight text-[#1d1d1f] dark:text-white truncate">
                      Solid Window Surface
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {glassElements.map((el) => (
              <div
                key={el.id}
                className="px-4 py-3 border-t border-black/[0.06] dark:border-white/[0.07] space-y-2.5"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[13.5px] font-medium text-[#1d1d1f] dark:text-white">
                    {el.label}
                  </span>
                  <span className="text-[11px] tabular-nums text-black/45 dark:text-white/45">
                    Blur {el.blur}% · Opacity {el.opacity}%
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-5">
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[11.5px] text-black/60 dark:text-white/60">
                      <span>Blur</span>
                      <span className="tabular-nums">{el.blur}%</span>
                    </div>
                    <MacSlider
                      value={el.blur}
                      min={0}
                      max={100}
                      label={`${el.label} blur`}
                      accentHex={activeAccent.hex}
                      onChange={(val) => updateSetting(el.blurKey, val)}
                    />
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[11.5px] text-black/60 dark:text-white/60">
                      <span>Opacity</span>
                      <span className="tabular-nums">{el.opacity}%</span>
                    </div>
                    <MacSlider
                      value={el.opacity}
                      min={0}
                      max={100}
                      label={`${el.label} opacity`}
                      accentHex={activeAccent.hex}
                      onChange={(val) => updateSetting(el.opacityKey, val)}
                    />
                  </div>
                </div>
              </div>
            ))}
          </SettingsCard>
        </div>
      </div>
    );
  };

  const renderAppearance = () => {
    const appearanceMode: "light" | "dark" | "auto" = settings.dynamicThemesEnabled
      ? "auto"
      : settings.theme === "dark"
        ? "dark"
        : "light";

    const selectAppearanceMode = (mode: "light" | "dark" | "auto") => {
      if (mode === "auto") {
        updateMultipleSettings({ dynamicThemesEnabled: true });
      } else {
        updateMultipleSettings({
          dynamicThemesEnabled: false,
          theme: mode,
        });
      }
    };

    const dockScaleOptions = ["small", "default", "large"] as const;
    const dockScaleIndex = Math.max(
      0,
      dockScaleOptions.indexOf(
        (settings.taskbarScale ?? "default") as "small" | "default" | "large",
      ),
    );
    const dockScaleLabel =
      dockScaleIndex === 0 ? "Small" : dockScaleIndex === 2 ? "Large" : "Default";

    return (
      <div className="space-y-6">
        {/* Theme Mode (Day / Night / Auto) */}
        <div className="space-y-2">
          <h2 className="text-[13px] font-bold text-[#1d1d1f] dark:text-white px-1">Theme Mode</h2>
          <SettingsCard>
            <div className="px-4 py-4 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
              <div className="text-[13.5px] font-medium text-[#1d1d1f] dark:text-white pt-1 flex items-center gap-2.5">
                <span className="w-[20px] h-[20px] flex items-center justify-center shrink-0 text-black/65 dark:text-white/70">
                  <Sun className="w-[17px] h-[17px]" />
                </span>
                Mode
              </div>
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  {(
                    [
                      { mode: "light", label: "Day" },
                      { mode: "dark", label: "Night" },
                      { mode: "auto", label: "Auto" },
                    ] as const
                  ).map(({ mode, label }) => {
                    const selected = appearanceMode === mode;
                    return (
                      <button
                        key={mode}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => selectAppearanceMode(mode)}
                        className="flex flex-col items-center gap-1.5 cursor-pointer bg-transparent border-0 p-0 group"
                      >
                        <div
                          style={
                            selected
                              ? {
                                  borderColor: activeAccent.hex,
                                  boxShadow: `0 0 0 1.5px ${activeAccent.hex}`,
                                }
                              : undefined
                          }
                          className={`p-[2px] rounded-[8px] border-2 transition-all ${
                            selected
                              ? ""
                              : "border-black/[0.08] dark:border-white/[0.12] group-hover:border-black/25 dark:group-hover:border-white/30"
                          }`}
                        >
                          <MacAppearanceThumbnail mode={mode} />
                        </div>
                        <span
                          className={`text-[12px] ${
                            selected
                              ? "font-semibold text-[#1d1d1f] dark:text-white"
                              : "font-medium text-black/60 dark:text-white/60"
                          }`}
                        >
                          {label}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {appearanceMode === "auto" && (
                  <div className="flex flex-wrap items-center gap-3 pt-1 text-[12px] text-black/65 dark:text-white/65">
                    <label className="flex items-center gap-1.5">
                      <span>Day</span>
                      <input
                        type="time"
                        value={settings.dynamicThemesLightTime}
                        onChange={(e) => updateSetting("dynamicThemesLightTime", e.target.value)}
                        className="h-7 px-2 rounded-[6px] border border-black/10 dark:border-white/15 bg-black/[0.03] dark:bg-white/[0.06] text-[12px] text-current outline-none"
                      />
                    </label>
                    <label className="flex items-center gap-1.5">
                      <span>Night</span>
                      <input
                        type="time"
                        value={settings.dynamicThemesDarkTime}
                        onChange={(e) => updateSetting("dynamicThemesDarkTime", e.target.value)}
                        className="h-7 px-2 rounded-[6px] border border-black/10 dark:border-white/15 bg-black/[0.03] dark:bg-white/[0.06] text-[12px] text-current outline-none"
                      />
                    </label>
                  </div>
                )}
              </div>
            </div>

            <div className="px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="text-[13.5px] font-medium text-[#1d1d1f] dark:text-white flex items-center gap-2.5">
                <span className="w-[20px] h-[20px] flex items-center justify-center shrink-0 text-black/65 dark:text-white/70">
                  <Palette className="w-[17px] h-[17px]" />
                </span>
                Colour
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                {ACCENT_COLORS.map((swatch) => {
                  const selected = accentId === swatch.id;
                  return (
                    <button
                      key={swatch.id}
                      type="button"
                      title={swatch.label}
                      aria-label={swatch.label}
                      onClick={() => handleSelectAccent(swatch.id)}
                      className="flex flex-col items-center gap-1 cursor-pointer bg-transparent border-0 p-0"
                    >
                      <span
                        className="w-[22px] h-[22px] rounded-full flex items-center justify-center transition-transform hover:scale-105"
                        style={{
                          background: swatch.isMulti
                            ? "conic-gradient(from 0deg, #ff3b30, #ff9500, #ffcc00, #34c759, #007aff, #af52de, #ff2d55, #ff3b30)"
                            : swatch.hex,
                          ...(selected
                            ? {
                                boxShadow: `0 0 0 2px ${isLightMode ? "#ffffff" : "#2a2b30"}, 0 0 0 4px ${swatch.hex}`,
                              }
                            : {}),
                        }}
                      >
                        {swatch.isMulti && (
                          <span className="w-[10px] h-[10px] rounded-full bg-white/80 dark:bg-[#1e1f24]/80" />
                        )}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </SettingsCard>
        </div>

        {/* Block 3: Dock */}
        <div className="space-y-3">
          <h2 className="text-[13px] font-bold text-[#1d1d1f] dark:text-white px-1">Dock</h2>

          {/* Small block 3.1: Looks */}
          <div className="space-y-1.5">
            <h3 className="text-[12px] font-semibold text-black/55 dark:text-white/55 px-1">
              Looks
            </h3>
            <SettingsCard>
              <div className="px-4 py-4 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div className="text-[13.5px] font-medium text-[#1d1d1f] dark:text-white pt-1 flex items-center gap-2.5">
                  <span className="w-[20px] h-[20px] flex items-center justify-center shrink-0 text-black/65 dark:text-white/70">
                    <PanelBottom className="w-[17px] h-[17px]" />
                  </span>
                  Location
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                  {(["top", "bottom", "left", "right"] as TaskbarLocation[]).map((pos) => {
                    const selected = (settings.taskbarLocation ?? "bottom") === pos;
                    return (
                      <button
                        key={pos}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => updateSetting("taskbarLocation", pos)}
                        className="flex flex-col items-center gap-1.5 cursor-pointer bg-transparent border-0 p-0 group"
                      >
                        <div
                          style={
                            selected
                              ? {
                                  borderColor: activeAccent.hex,
                                  boxShadow: `0 0 0 1.5px ${activeAccent.hex}`,
                                }
                              : undefined
                          }
                          className={`p-[2px] rounded-[8px] border-2 transition-all ${
                            selected
                              ? ""
                              : "border-black/[0.08] dark:border-white/[0.12] group-hover:border-black/25 dark:group-hover:border-white/30"
                          }`}
                        >
                          <MacDockPositionThumbnail position={pos} isDark={!isLightMode} />
                        </div>
                        <span
                          className={`text-[12px] capitalize ${
                            selected
                              ? "font-semibold text-[#1d1d1f] dark:text-white"
                              : "font-medium text-black/60 dark:text-white/60"
                          }`}
                        >
                          {pos}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <SettingsRow
                title="Size"
                description={dockScaleLabel}
                icon={<Maximize className="w-3.5 h-3.5" />}
              >
                <div className="w-[180px] flex flex-col gap-1">
                  <MacSlider
                    value={dockScaleIndex}
                    min={0}
                    max={2}
                    step={1}
                    label="Dock size"
                    accentHex={activeAccent.hex}
                    onChange={(val) => {
                      const next = dockScaleOptions[Math.round(val)] ?? "default";
                      updateSetting("taskbarScale", next);
                    }}
                  />
                  <div className="flex items-center justify-between text-[10.5px] text-black/45 dark:text-white/45 px-0.5">
                    <span>Small</span>
                    <span>Default</span>
                    <span>Large</span>
                  </div>
                </div>
              </SettingsRow>

              <div>
                <SettingsRow
                  title="Magnification"
                  description="Smoothly enlarge icons when hovering across the dock"
                  icon={<Sparkles className="w-3.5 h-3.5" />}
                >
                  <MacToggle
                    checked={Boolean(settings.dockbarMagnification)}
                    onChange={(val) => updateSetting("dockbarMagnification", val)}
                    label="Magnification"
                    accentHex={activeAccent.hex}
                  />
                </SettingsRow>

                {settings.dockbarMagnification && (
                  <div className="pl-6 pr-4 py-3 border-t border-black/[0.05] dark:border-white/[0.06] bg-black/[0.02] dark:bg-white/[0.025] flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <div className="text-[13px] font-medium text-[#1d1d1f] dark:text-white">
                        Magnification scale
                      </div>
                      <div className="text-[11.5px] text-black/50 dark:text-white/50 tabular-nums">
                        {Math.round((settings.dockbarMagnificationScale ?? 1.45) * 100)}%
                      </div>
                    </div>
                    <div className="w-[170px] shrink-0">
                      <MacSlider
                        value={Math.round((settings.dockbarMagnificationScale ?? 1.45) * 100)}
                        min={110}
                        max={200}
                        label="Magnification scale"
                        accentHex={activeAccent.hex}
                        onChange={(val) => updateSetting("dockbarMagnificationScale", val / 100)}
                      />
                    </div>
                  </div>
                )}
              </div>
            </SettingsCard>
          </div>

          {/* Small block 3.2: Behavior */}
          <div className="space-y-1.5">
            <h3 className="text-[12px] font-semibold text-black/55 dark:text-white/55 px-1">
              Behavior
            </h3>
            <SettingsCard>
              <SettingsRow title="Overlay over windows" icon={<Layers className="w-3.5 h-3.5" />}>
                <MacToggle
                  checked={Boolean(settings.dockbarOverlayWindow)}
                  onChange={(val) => updateSetting("dockbarOverlayWindow", val)}
                  label="Overlay over windows"
                  accentHex={activeAccent.hex}
                />
              </SettingsRow>

              <div>
                <SettingsRow
                  title="Auto-hide Dock"
                  description="Hide the dock to maximize workspace area"
                  icon={<Eye className="w-3.5 h-3.5" />}
                >
                  <MacToggle
                    checked={Boolean(settings.autoHideTaskDock)}
                    onChange={(val) => updateSetting("autoHideTaskDock", val)}
                    label="Auto-hide Dock"
                    accentHex={activeAccent.hex}
                  />
                </SettingsRow>

                {settings.autoHideTaskDock && (
                  <div className="pl-6 pr-4 py-3 border-t border-black/[0.05] dark:border-white/[0.06] bg-black/[0.02] dark:bg-white/[0.025] flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <div className="text-[13px] font-medium text-[#1d1d1f] dark:text-white">
                        Smart Auto-hide
                      </div>
                      <div className="text-[11.5px] text-black/50 dark:text-white/50">
                        Hide the dock only when windows overlap it
                      </div>
                    </div>
                    <MacToggle
                      checked={Boolean(settings.smartAutoHideTaskDock)}
                      onChange={(val) => updateSetting("smartAutoHideTaskDock", val)}
                      label="Smart Auto-hide"
                      accentHex={activeAccent.hex}
                    />
                  </div>
                )}
              </div>
            </SettingsCard>
          </div>
        </div>

        {/* Block 4: Menubar */}
        <div className="space-y-3">
          <h2 className="text-[13px] font-bold text-[#1d1d1f] dark:text-white px-1">Menubar</h2>

          {/* Small block 4.1: Looks */}
          <div className="space-y-1.5">
            <h3 className="text-[12px] font-semibold text-black/55 dark:text-white/55 px-1">
              Looks
            </h3>
            <SettingsCard>
              <SettingsRow title="Search" icon={<Search className="w-3.5 h-3.5" />}>
                <SegmentedControl
                  ariaLabel="Search"
                  value={settings.menuBarSearch !== false ? "show" : "hide"}
                  onChange={(val) => updateSetting("menuBarSearch", val === "show")}
                  options={[
                    { value: "show", label: "Show" },
                    { value: "hide", label: "Hide" },
                  ]}
                />
              </SettingsRow>

              <SettingsRow title="Widgets" icon={<Apps className="w-3.5 h-3.5" />}>
                <SegmentedControl
                  ariaLabel="Widgets"
                  value={settings.menuBarWidgetsStyle ?? "details"}
                  onChange={(val) =>
                    updateSetting("menuBarWidgetsStyle", val as "details" | "icon" | "hide")
                  }
                  options={[
                    { value: "details", label: "Detailed" },
                    { value: "icon", label: "Icon" },
                    { value: "hide", label: "Hide" },
                  ]}
                />
              </SettingsRow>

              <SettingsRow title="Window titles" icon={<AppWindow className="w-3.5 h-3.5" />}>
                <SegmentedControl
                  ariaLabel="Window titles"
                  value={settings.menuBarAppTitle !== false ? "show" : "hide"}
                  onChange={(val) => updateSetting("menuBarAppTitle", val === "show")}
                  options={[
                    { value: "show", label: "Show" },
                    { value: "hide", label: "Hide" },
                  ]}
                />
              </SettingsRow>

              <SettingsRow title="Tray icons" icon={<MoreHorizontal className="w-3.5 h-3.5" />}>
                <SegmentedControl
                  ariaLabel="Tray icons"
                  value={settings.menuBarTrayIcons !== false ? "show" : "hide"}
                  onChange={(val) => updateSetting("menuBarTrayIcons", val === "show")}
                  options={[
                    { value: "show", label: "Show" },
                    { value: "hide", label: "Hide" },
                  ]}
                />
              </SettingsRow>

              <SettingsRow title="Date and time" icon={<Clock className="w-3.5 h-3.5" />}>
                <SegmentedControl
                  ariaLabel="Date and time"
                  value={settings.menuBarDateTime !== false ? "show" : "hide"}
                  onChange={(val) => updateSetting("menuBarDateTime", val === "show")}
                  options={[
                    { value: "show", label: "Show" },
                    { value: "hide", label: "Hide" },
                  ]}
                />
              </SettingsRow>

              <SettingsRow title="User profile" icon={<User className="w-3.5 h-3.5" />}>
                <SegmentedControl
                  ariaLabel="User profile"
                  value={settings.menuBarUserProfile !== false ? "show" : "hide"}
                  onChange={(val) => updateSetting("menuBarUserProfile", val === "show")}
                  options={[
                    { value: "show", label: "Show" },
                    { value: "hide", label: "Hide" },
                  ]}
                />
              </SettingsRow>
            </SettingsCard>
          </div>

          {/* Small block 4.2: Behavior */}
          <div className="space-y-1.5">
            <h3 className="text-[12px] font-semibold text-black/55 dark:text-white/55 px-1">
              Behavior
            </h3>
            <SettingsCard>
              <SettingsRow title="Auto-hide Menubar" icon={<PanelTop className="w-3.5 h-3.5" />}>
                <MacToggle
                  checked={Boolean(settings.autoHideMenuBar)}
                  onChange={(val) => updateSetting("autoHideMenuBar", val)}
                  label="Auto-hide Menubar"
                  accentHex={activeAccent.hex}
                />
              </SettingsRow>
            </SettingsCard>
          </div>
        </div>
      </div>
    );
  };

  const renderDisplays = () => (
    <div className="space-y-5">
      <SettingsCard>
        <div className="px-4 py-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[13.5px] font-medium">Brightness</span>
            <span className="text-[12.5px] font-semibold tabular-nums text-black/60 dark:text-white/60">
              {odionState.brightness}%
            </span>
          </div>
          <MacSlider
            value={odionState.brightness}
            min={20}
            max={100}
            label="Display brightness"
            accentHex={activeAccent.hex}
            onChange={(val) => updateOdionState({ brightness: val })}
            leftIcon={<Sun className="w-3.5 h-3.5 opacity-55" />}
            rightIcon={<Sun className="w-4 h-4 opacity-95" />}
          />
        </div>

        <SettingsRow
          title="Night light"
          description="Use warmer colors to help reduce blue light at night"
          icon={<Moon className="w-3.5 h-3.5" />}
        >
          <MacToggle
            checked={odionState.nightLight}
            onChange={(val) => updateOdionState({ nightLight: val })}
            label="Night light"
            accentHex={activeAccent.hex}
          />
        </SettingsRow>

        <SettingsRow
          title="Energy saver"
          description="Extend battery life by limiting background activity"
          icon={<Battery8 className="w-3.5 h-3.5" />}
        >
          <MacToggle
            checked={odionState.energySaver}
            onChange={(val) => updateOdionState({ energySaver: val })}
            label="Energy saver"
            accentHex={activeAccent.hex}
          />
        </SettingsRow>
      </SettingsCard>
    </div>
  );

  const renderWallpaper = () => (
    <div className="space-y-5">
      <input
        ref={wallpaperInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          void handleImportWallpaper(e);
        }}
      />
      <input
        ref={dreamVideoInputRef}
        type="file"
        accept="video/*"
        className="hidden"
        onChange={(e) => {
          void handleImportDreamScene(e);
        }}
      />

      {/* Active wallpaper hero */}
      <SettingsCard>
        <div className="p-4 flex flex-col sm:flex-row items-start sm:items-center gap-4">
          <div className="w-[152px] h-[94px] rounded-[9px] overflow-hidden border border-black/10 dark:border-white/15 shrink-0 bg-[#111827] shadow-sm">
            <img
              src={activeWallpaper.image}
              alt={activeWallpaper.name}
              className="w-full h-full object-cover"
            />
          </div>
          <div className="flex-1 min-w-0 space-y-2">
            <div>
              <div className="text-[14.5px] font-semibold truncate">{activeWallpaper.name}</div>
              <div className="text-[12px] text-black/55 dark:text-white/55">
                Current desktop wallpaper
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => wallpaperInputRef.current?.click()}
                className="h-7 px-3 rounded-[6px] text-[12px] font-medium bg-black/[0.06] dark:bg-white/[0.1] hover:bg-black/[0.1] dark:hover:bg-white/[0.16] flex items-center gap-1.5 cursor-pointer border-0"
              >
                <ImagePlus className="w-3.5 h-3.5" />
                Add Photo…
              </button>
              {customWallpaper && (
                <button
                  type="button"
                  onClick={() => {
                    clearCustomWallpaper();
                    setCustomWallpaper(null);
                    updateSetting(
                      "windowsWallpaper",
                      settings.theme === "dark" ? DEFAULT_DARK_WALLPAPER_ID : DEFAULT_WALLPAPER_ID,
                    );
                    showAppToast("Custom wallpaper removed", { appName: "System Preferences" });
                  }}
                  className="h-7 px-3 rounded-[6px] text-[12px] font-medium text-[#c42b1c] dark:text-[#ff99a4] bg-black/[0.04] dark:bg-white/[0.06] hover:bg-black/[0.08] cursor-pointer border-0"
                >
                  Remove Custom
                </button>
              )}
            </div>
          </div>
        </div>

        <SettingsRow
          title="Match wallpaper to theme"
          description="Automatically switch between light and dark paired wallpapers"
          icon={<Paintbrush className="w-3.5 h-3.5" />}
        >
          <MacToggle
            checked={settings.desktopWallpaperFollowsTheme !== false}
            onChange={(val) => updateSetting("desktopWallpaperFollowsTheme", val)}
            label="Match wallpaper to theme"
            accentHex={activeAccent.hex}
          />
        </SettingsRow>
      </SettingsCard>

      {/* Gallery Grid */}
      <div className="space-y-2">
        <h2 className="text-[13px] font-bold text-[#1d1d1f] dark:text-white px-1">Pictures</h2>
        <SettingsCard className="p-3">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {wallpaperOptions.map((wp) => {
              const selected = settings.windowsWallpaper === wp.id;
              return (
                <button
                  key={wp.id}
                  type="button"
                  onClick={() =>
                    updateMultipleSettings({
                      windowsWallpaper: wp.id,
                      desktopWallpaperFollowsTheme: false,
                    })
                  }
                  className="group flex flex-col gap-1 text-left cursor-pointer bg-transparent border-0 p-0"
                >
                  <div
                    style={
                      selected
                        ? {
                            borderColor: activeAccent.hex,
                            boxShadow: `0 0 0 1.5px ${activeAccent.hex}`,
                          }
                        : undefined
                    }
                    className={`aspect-[16/10] w-full rounded-[7px] overflow-hidden border-2 transition-all bg-[#111827] ${
                      selected
                        ? ""
                        : "border-transparent group-hover:border-black/25 dark:group-hover:border-white/30"
                    }`}
                  >
                    <img
                      src={wp.thumbnail ?? wp.image}
                      alt={wp.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <span className="text-[11px] font-medium truncate text-black/70 dark:text-white/75">
                    {wp.name}
                  </span>
                </button>
              );
            })}
          </div>
        </SettingsCard>
      </div>

      {/* Spotlight & DreamScene */}
      <div className="space-y-2">
        <h2 className="text-[13px] font-bold text-[#1d1d1f] dark:text-white px-1">
          Dynamic & Video
        </h2>
        <SettingsCard>
          <SettingsRow
            title="Spotlight Collection"
            description={
              spotlight.currentPhoto
                ? `Current: ${spotlight.currentPhoto.title}`
                : "Rotate fresh photography automatically"
            }
            icon={<Sparkles className="w-3.5 h-3.5" />}
          >
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  void spotlight.refresh(true);
                  showAppToast("Refreshing Spotlight photos…", { appName: "System Preferences" });
                }}
                className="h-7 px-2.5 rounded-[6px] text-[12px] font-medium bg-black/[0.06] dark:bg-white/[0.1] hover:bg-black/[0.1] flex items-center gap-1 cursor-pointer border-0"
              >
                <RefreshCw className="w-3 h-3" />
                Next
              </button>
              <MacToggle
                checked={settings.windowsWallpaper === SPOTLIGHT_COLLECTION_THEME_ID}
                onChange={(val) =>
                  updateSetting(
                    "windowsWallpaper",
                    val
                      ? SPOTLIGHT_COLLECTION_THEME_ID
                      : settings.theme === "dark"
                        ? DEFAULT_DARK_WALLPAPER_ID
                        : DEFAULT_WALLPAPER_ID,
                  )
                }
                label="Spotlight Collection"
                accentHex={activeAccent.hex}
              />
            </div>
          </SettingsRow>

          {settings.windowsWallpaper === SPOTLIGHT_COLLECTION_THEME_ID && (
            <>
              <SettingsRow title="Rotation interval" icon={<Timer className="w-3.5 h-3.5" />}>
                <SegmentedControl
                  ariaLabel="Spotlight interval"
                  value={settings.spotlightInterval}
                  onChange={(val) => updateSetting("spotlightInterval", val as SpotlightInterval)}
                  options={SPOTLIGHT_INTERVAL_OPTIONS.map((o) => ({
                    value: o.value,
                    label: o.label,
                  }))}
                />
              </SettingsRow>
              <SettingsRow title="Apply to" icon={<Target className="w-3.5 h-3.5" />}>
                <SegmentedControl
                  ariaLabel="Spotlight target"
                  value={settings.spotlightTarget}
                  onChange={(val) => updateSetting("spotlightTarget", val as SpotlightTarget)}
                  options={SPOTLIGHT_TARGET_OPTIONS.map((o) => ({
                    value: o.value,
                    label: o.label,
                  }))}
                />
              </SettingsRow>
            </>
          )}

          <SettingsRow
            title="DreamScene Video Wallpaper"
            description={
              dreamScene.metadata
                ? `${dreamScene.metadata.name} (${formatDreamSceneDuration(dreamScene.metadata.durationSec)})`
                : "Play a looping video file as your desktop background"
            }
            icon={<Video className="w-3.5 h-3.5" />}
          >
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => dreamVideoInputRef.current?.click()}
                className="h-7 px-2.5 rounded-[6px] text-[12px] font-medium bg-black/[0.06] dark:bg-white/[0.1] hover:bg-black/[0.1] flex items-center gap-1 cursor-pointer border-0"
              >
                <Video className="w-3.5 h-3.5" />
                Choose Video
              </button>
              {dreamScene.hasVideo && (
                <>
                  <button
                    type="button"
                    aria-label={settings.dreamScenePaused ? "Resume video" : "Pause video"}
                    onClick={() => updateSetting("dreamScenePaused", !settings.dreamScenePaused)}
                    className="h-7 w-7 rounded-[6px] bg-black/[0.06] dark:bg-white/[0.1] flex items-center justify-center cursor-pointer border-0"
                  >
                    {settings.dreamScenePaused ? (
                      <Play className="w-3.5 h-3.5" />
                    ) : (
                      <Pause className="w-3.5 h-3.5" />
                    )}
                  </button>
                  <button
                    type="button"
                    aria-label="Clear video"
                    onClick={() => {
                      void clearDreamSceneVideo();
                      updateMultipleSettings({
                        dreamScenePaused: false,
                        windowsWallpaper:
                          settings.theme === "dark"
                            ? DEFAULT_DARK_WALLPAPER_ID
                            : DEFAULT_WALLPAPER_ID,
                      });
                    }}
                    className="h-7 w-7 rounded-[6px] bg-black/[0.06] dark:bg-white/[0.1] text-[#c42b1c] dark:text-[#ff99a4] flex items-center justify-center cursor-pointer border-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </>
              )}
            </div>
          </SettingsRow>
        </SettingsCard>
      </div>
    </div>
  );

  const renderSound = () => (
    <div className="space-y-5">
      <SettingsCard>
        <div className="px-4 py-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[13.5px] font-medium">Output volume</span>
            <span className="text-[12.5px] font-semibold tabular-nums text-black/60 dark:text-white/60">
              {odionState.soundMuted ? "Muted" : `${odionState.soundVolume}%`}
            </span>
          </div>
          <MacSlider
            value={odionState.soundMuted ? 0 : odionState.soundVolume}
            min={0}
            max={100}
            label="Output volume"
            accentHex={activeAccent.hex}
            onChange={(val) => updateOdionState({ soundVolume: val, soundMuted: val === 0 })}
            leftIcon={<VolumeX className="w-3.5 h-3.5 opacity-60" />}
            rightIcon={<Volume2 className="w-4 h-4 opacity-95" />}
          />
        </div>

        <SettingsRow
          title="Mute output"
          description="Speakers (Realtek High Definition Audio)"
          icon={<VolumeX className="w-3.5 h-3.5" />}
        >
          <MacToggle
            checked={odionState.soundMuted}
            onChange={(val) => updateOdionState({ soundMuted: val })}
            label="Mute output"
            accentHex={activeAccent.hex}
          />
        </SettingsRow>

        <SettingsRow
          title="Keyboard sound feedback"
          description="Play subtle click sounds when typing on the touch keyboard"
          icon={<Keyboard className="w-3.5 h-3.5" />}
        >
          <MacToggle
            checked={Boolean(settings.keyboardSoundEnabled)}
            onChange={(val) => updateSetting("keyboardSoundEnabled", val)}
            label="Keyboard sound feedback"
            accentHex={activeAccent.hex}
          />
        </SettingsRow>
      </SettingsCard>
    </div>
  );

  const renderNetwork = () => (
    <div className="space-y-5">
      <div className="space-y-2">
        <h2 className="text-[13px] font-bold text-[#1d1d1f] dark:text-white px-1">Network</h2>
        <SettingsCard>
          <SettingsRow
            title="Airplane mode"
            description="Disable wireless communications across the system"
            icon={<Plane className="w-3.5 h-3.5" />}
          >
            <MacToggle
              checked={odionState.airplaneMode}
              onChange={(val) => updateOdionState({ airplaneMode: val })}
              label="Airplane mode"
              accentHex={activeAccent.hex}
            />
          </SettingsRow>

          <SettingsRow
            title="Wi-Fi Status"
            description={odionState.airplaneMode ? "Disconnected (Airplane mode)" : "Connected"}
            icon={
              odionState.airplaneMode ? (
                <WifiOff className="w-3.5 h-3.5" />
              ) : (
                <Wifi className="w-3.5 h-3.5 text-[#34c759]" />
              )
            }
          >
            <span className="text-[12.5px] font-medium flex items-center gap-1.5 text-black/65 dark:text-white/65">
              {odionState.airplaneMode ? "Off" : "On"}
            </span>
          </SettingsRow>

          <SettingsRow
            title="Mobile hotspot"
            description="Share your internet connection with nearby devices"
            icon={<Radio className="w-3.5 h-3.5" />}
          >
            <MacToggle
              checked={odionState.mobileHotspot}
              onChange={(val) => updateOdionState({ mobileHotspot: val })}
              label="Mobile hotspot"
              accentHex={activeAccent.hex}
            />
          </SettingsRow>

          <SettingsRow
            title="Metered connection"
            description="Limit background downloads when on data-capped networks"
            icon={<Gauge className="w-3.5 h-3.5" />}
          >
            <MacToggle
              checked={odionState.meteredConnection}
              onChange={(val) => updateOdionState({ meteredConnection: val })}
              label="Metered connection"
              accentHex={activeAccent.hex}
            />
          </SettingsRow>
        </SettingsCard>
      </div>

      <div className="space-y-2">
        <h2 className="text-[13px] font-bold text-[#1d1d1f] dark:text-white px-1">Bluetooth</h2>
        <SettingsCard>
          <SettingsRow
            title="Bluetooth"
            description={
              odionState.bluetoothEnabled ? "Discoverable as Sodium Device" : "Turned off"
            }
            icon={<Bluetooth className="w-3.5 h-3.5 text-[#007aff]" />}
          >
            <MacToggle
              checked={odionState.bluetoothEnabled}
              onChange={(val) => updateOdionState({ bluetoothEnabled: val })}
              label="Bluetooth"
              accentHex={activeAccent.hex}
            />
          </SettingsRow>

          {odionState.bluetoothEnabled &&
            btCategories.map((cat) => {
              const Icon = BLUETOOTH_ICONS[cat.id];
              const expanded = expandedBtCategory === cat.id;
              return (
                <div key={cat.id}>
                  <button
                    type="button"
                    onClick={() => setExpandedBtCategory(expanded ? null : cat.id)}
                    className="w-full px-4 py-3 flex items-center gap-3 text-left hover:bg-black/[0.025] dark:hover:bg-white/[0.04] cursor-pointer bg-transparent border-0"
                  >
                    <Icon className="w-4 h-4 text-black/60 dark:text-white/65 shrink-0" />
                    <div className="flex-1 min-w-0">
                      <div className="text-[13px] font-medium">{cat.label}</div>
                      <div className="text-[11.5px] text-black/50 dark:text-white/50 truncate">
                        {cat.subtitle}
                      </div>
                    </div>
                    <ChevronDown
                      className={`w-4 h-4 opacity-50 transition-transform ${
                        expanded ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                  {expanded && (
                    <div className="px-4 pb-3 pl-11 space-y-1.5">
                      {cat.items.map((item) => (
                        <div
                          key={item.id}
                          className="flex items-center justify-between gap-3 py-1.5 px-2.5 rounded-[8px] bg-black/[0.03] dark:bg-white/[0.05]"
                        >
                          <div className="min-w-0">
                            <div className="text-[12.5px] font-medium truncate">{item.name}</div>
                            <div className="text-[11px] text-black/50 dark:text-white/50">
                              {item.connected ? "Connected" : "Not connected"} · {item.detail}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              setBtCategories((prev) =>
                                prev.map((c) =>
                                  c.id === cat.id
                                    ? {
                                        ...c,
                                        items: c.items.map((it) =>
                                          it.id === item.id
                                            ? { ...it, connected: !it.connected }
                                            : it,
                                        ),
                                      }
                                    : c,
                                ),
                              )
                            }
                            className="h-6 px-2.5 rounded-[5px] text-[11.5px] font-medium bg-black/[0.07] dark:bg-white/[0.12] hover:bg-black/[0.12] cursor-pointer border-0"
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
        </SettingsCard>
      </div>
    </div>
  );

  const renderLockScreen = () => {
    const securityDisabled = lockSecurity.disableSignInScreen;
    const handleSetPassword = () => {
      const trimmed = lockPasswordDraft;
      if (!trimmed) {
        showAppToast("Please enter a password first", { appName: "System Preferences" });
        return;
      }
      writePrimaryLockPassword(trimmed);
      setHasPrimaryPassword(true);
      const next = writeLockSecuritySettings({ passwordHint: lockPasswordHintDraft.trim() });
      setLockSecurity(next);
      setLockPasswordDraft("");
      showAppToast("Lock screen password updated", { appName: "System Preferences" });
    };

    const handleSetPin = () => {
      const digitsOnly = lockPinDraft.replace(/\D/g, "");
      if (digitsOnly.length !== lockSecurity.pinLength) {
        showAppToast(`Please enter exactly ${lockSecurity.pinLength} digits for your PIN`, {
          appName: "System Preferences",
        });
        return;
      }
      const next = writeLockSecuritySettings({
        pin: digitsOnly,
        pinHint: lockPinHintDraft.trim(),
      });
      setLockSecurity(next);
      setLockPinDraft("");
      showAppToast(`Secured ${lockSecurity.pinLength}-digit PIN updated`, {
        appName: "System Preferences",
      });
    };

    return (
      <div className="space-y-6">
        {/* Block 1: Security methods */}
        <div className="space-y-3">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-[13px] font-bold text-[#1d1d1f] dark:text-white flex items-center gap-2">
              <Shield className="w-3.5 h-3.5 opacity-75" />
              Security methods
            </h2>
            {securityDisabled && (
              <span className="text-[11.5px] font-medium text-amber-600 dark:text-amber-400">
                Disabled while sign-in screen is off
              </span>
            )}
          </div>

          <div
            className={`space-y-3 transition-opacity ${
              securityDisabled ? "opacity-50 pointer-events-none select-none" : ""
            }`}
          >
            {/* Small block 1: Password */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between px-1">
                <h3 className="text-[12px] font-semibold text-black/55 dark:text-white/55 flex items-center gap-1.5">
                  <KeyRound className="w-3.5 h-3.5" />
                  Password
                </h3>
                {hasPrimaryPassword && (
                  <button
                    type="button"
                    disabled={securityDisabled}
                    onClick={() => {
                      writePrimaryLockPassword("");
                      setHasPrimaryPassword(false);
                      setLockSecurity(writeLockSecuritySettings({ passwordHint: "" }));
                      setLockPasswordHintDraft("");
                      showAppToast("Lock screen password removed", {
                        appName: "System Preferences",
                      });
                    }}
                    className="text-[11.5px] font-medium text-[#ff3b30] hover:underline bg-transparent border-0 p-0 cursor-pointer"
                  >
                    Remove
                  </button>
                )}
              </div>
              <SettingsCard>
                <div className="p-4 space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <input
                      type="password"
                      disabled={securityDisabled}
                      value={lockPasswordDraft}
                      onChange={(e) => setLockPasswordDraft(e.target.value)}
                      placeholder="Enter your password"
                      aria-label="Enter your password"
                      className="h-9 px-3.5 rounded-full text-[13px] outline-none w-full"
                    />
                    <input
                      type="text"
                      disabled={securityDisabled}
                      value={lockPasswordHintDraft}
                      onChange={(e) => setLockPasswordHintDraft(e.target.value)}
                      placeholder="Memorable hint"
                      aria-label="Password memorable hint"
                      className="h-9 px-3.5 rounded-full text-[13px] outline-none w-full"
                    />
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-[12px] text-black/50 dark:text-white/50">
                      {hasPrimaryPassword ? "A password is currently set." : "No password set yet."}
                    </span>
                    <button
                      type="button"
                      disabled={securityDisabled}
                      onClick={handleSetPassword}
                      style={{ backgroundColor: activeAccent.hex }}
                      className="h-8 px-4 rounded-full text-[12.5px] font-semibold text-white cursor-pointer border-0 shrink-0 hover:brightness-105 transition"
                    >
                      Set
                    </button>
                  </div>
                </div>
              </SettingsCard>
            </div>

            {/* Small block 2: Secured PIN */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between px-1">
                <h3 className="text-[12px] font-semibold text-black/55 dark:text-white/55 flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Secured PIN
                </h3>
                {lockSecurity.pin && (
                  <button
                    type="button"
                    disabled={securityDisabled}
                    onClick={() => {
                      setLockSecurity(writeLockSecuritySettings({ pin: "", pinHint: "" }));
                      setLockPinHintDraft("");
                      showAppToast("Secured PIN removed", { appName: "System Preferences" });
                    }}
                    className="text-[11.5px] font-medium text-[#ff3b30] hover:underline bg-transparent border-0 p-0 cursor-pointer"
                  >
                    Remove
                  </button>
                )}
              </div>
              <SettingsCard>
                <div className="p-4 space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <input
                      type="password"
                      inputMode="numeric"
                      disabled={securityDisabled}
                      maxLength={lockSecurity.pinLength}
                      value={lockPinDraft}
                      onChange={(e) =>
                        setLockPinDraft(
                          e.target.value.replace(/\D/g, "").slice(0, lockSecurity.pinLength),
                        )
                      }
                      placeholder="Enter your PIN"
                      aria-label="Enter your PIN"
                      className="h-9 px-3.5 rounded-full text-[13px] outline-none w-full"
                    />
                    <input
                      type="text"
                      disabled={securityDisabled}
                      value={lockPinHintDraft}
                      onChange={(e) => setLockPinHintDraft(e.target.value)}
                      placeholder="Memorable hint"
                      aria-label="PIN memorable hint"
                      className="h-9 px-3.5 rounded-full text-[13px] outline-none w-full"
                    />
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div
                      role="radiogroup"
                      aria-label="PIN length"
                      className="flex flex-wrap items-center gap-4"
                    >
                      {([4, 6, 8] as LockPinLength[]).map((len) => {
                        const checked = lockSecurity.pinLength === len;
                        return (
                          <label
                            key={len}
                            className="inline-flex items-center gap-2 text-[12.5px] font-medium text-[#1d1d1f] dark:text-white/90 cursor-pointer"
                          >
                            <input
                              type="radio"
                              name="lock-pin-length"
                              disabled={securityDisabled}
                              checked={checked}
                              onChange={() => {
                                const next = writeLockSecuritySettings({ pinLength: len });
                                setLockSecurity(next);
                                setLockPinDraft((prev) => prev.slice(0, len));
                              }}
                              style={{ accentColor: activeAccent.hex }}
                              className="w-4 h-4 cursor-pointer"
                            />
                            <span>{len} digits</span>
                          </label>
                        );
                      })}
                    </div>
                    <button
                      type="button"
                      disabled={securityDisabled}
                      onClick={handleSetPin}
                      style={{ backgroundColor: activeAccent.hex }}
                      className="h-8 px-4 rounded-full text-[12.5px] font-semibold text-white cursor-pointer border-0 shrink-0 hover:brightness-105 transition"
                    >
                      Set
                    </button>
                  </div>
                </div>
              </SettingsCard>
            </div>
          </div>
        </div>

        {/* Block 2: Sign-in & Background options */}
        <SettingsCard>
          <SettingsRow
            title="Disable sign-in screen"
            description="Turning this on also disables security methods, putting your device at greater risk."
            icon={<Unlock className="w-3.5 h-3.5" />}
          >
            <MacToggle
              checked={lockSecurity.disableSignInScreen}
              onChange={(val) => {
                setLockSecurity(writeLockSecuritySettings({ disableSignInScreen: val }));
              }}
              label="Disable sign-in screen"
              accentHex={activeAccent.hex}
            />
          </SettingsRow>
          <SettingsRow
            title="Paired desktop background"
            description="Keep your lock screen background in sync with your desktop wallpaper."
            icon={<Image className="w-3.5 h-3.5" />}
          >
            <MacToggle
              checked={lockSecurity.pairedDesktopBackground}
              onChange={(val) => {
                if (val) {
                  writeLockBackgroundId(null);
                  setLockBgId(null);
                }
                setLockSecurity(writeLockSecuritySettings({ pairedDesktopBackground: val }));
              }}
              label="Paired desktop background"
              accentHex={activeAccent.hex}
            />
          </SettingsRow>
        </SettingsCard>

        <SettingsCard className="p-3">
          <div className="px-1 pb-2.5 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <span className="w-[20px] h-[20px] flex items-center justify-center shrink-0 text-black/65 dark:text-white/70">
                <Layers className="w-[17px] h-[17px]" />
              </span>
              <div>
                <div className="text-[13.5px] font-medium">Lock Screen wallpaper</div>
                <div className="text-[12px] text-black/55 dark:text-white/55">
                  {lockSecurity.pairedDesktopBackground
                    ? "Synced with your desktop wallpaper. Pick one below to override."
                    : "Choose the backdrop shown when your device is locked"}
                </div>
              </div>
            </div>
            {lockBgId && !lockSecurity.pairedDesktopBackground && (
              <button
                type="button"
                onClick={() => {
                  writeLockBackgroundId(null);
                  setLockBgId(null);
                  setLockSecurity(writeLockSecuritySettings({ pairedDesktopBackground: true }));
                  showAppToast("Lock screen now follows desktop wallpaper", {
                    appName: "System Preferences",
                  });
                }}
                className="h-7 px-2.5 rounded-[6px] text-[12px] font-medium bg-black/[0.06] dark:bg-white/[0.1] hover:bg-black/[0.1] cursor-pointer border-0"
              >
                Follow Desktop
              </button>
            )}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 px-1 pb-1">
            {wallpaperOptions.map((wp) => {
              const selected =
                (lockSecurity.pairedDesktopBackground
                  ? settings.windowsWallpaper
                  : (lockBgId ?? settings.windowsWallpaper)) === wp.id;
              return (
                <button
                  key={wp.id}
                  type="button"
                  onClick={() => {
                    writeLockBackgroundId(wp.id);
                    setLockBgId(wp.id);
                    if (lockSecurity.pairedDesktopBackground) {
                      setLockSecurity(
                        writeLockSecuritySettings({ pairedDesktopBackground: false }),
                      );
                    }
                    showAppToast(`Lock screen set to ${wp.name}`, {
                      appName: "System Preferences",
                    });
                  }}
                  className="group flex flex-col gap-1 text-left cursor-pointer bg-transparent border-0 p-0"
                >
                  <div
                    style={
                      selected
                        ? {
                            borderColor: activeAccent.hex,
                            boxShadow: `0 0 0 1.5px ${activeAccent.hex}`,
                          }
                        : undefined
                    }
                    className={`aspect-[16/10] w-full rounded-[7px] overflow-hidden border-2 bg-[#111827] ${
                      selected
                        ? ""
                        : "border-transparent group-hover:border-black/25 dark:group-hover:border-white/30"
                    }`}
                  >
                    <img
                      src={wp.thumbnail ?? wp.image}
                      alt={wp.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <span className="text-[11px] font-medium truncate text-black/70 dark:text-white/75">
                    {wp.name}
                  </span>
                </button>
              );
            })}
          </div>
        </SettingsCard>
      </div>
    );
  };

  const renderDateTime = () => {
    const parts = formatOsClockParts(odionState, nowClock);
    const customPreview = formatCustomOsDateTime(odionState, undefined, nowClock);
    const systemTz = getResolvedSystemTimeZone();
    return (
      <div className="space-y-5">
        <SettingsCard>
          <div className="px-4 py-4 flex items-center justify-between gap-4">
            <div>
              <div className="text-[28px] font-semibold tracking-tight tabular-nums leading-tight">
                {parts.time}
              </div>
              <div className="text-[12.5px] text-black/55 dark:text-white/55 mt-0.5">
                {parts.longDate} · {parts.timeZone}
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                updateOdionState({
                  autoTime: true,
                  manualTimeOffsetMs: 0,
                  lastTimeSyncAt: new Date().toLocaleTimeString(),
                });
                showAppToast("Clock synchronized", { appName: "System Preferences" });
              }}
              className="h-8 px-3 rounded-[7px] text-[12.5px] font-medium bg-black/[0.06] dark:bg-white/[0.1] hover:bg-black/[0.1] flex items-center gap-1.5 cursor-pointer border-0"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Sync now
            </button>
          </div>

          <SettingsRow title="Set time automatically" icon={<Clock className="w-3.5 h-3.5" />}>
            <MacToggle
              checked={odionState.autoTime}
              onChange={(val) => updateOdionState({ autoTime: val })}
              label="Set time automatically"
              accentHex={activeAccent.hex}
            />
          </SettingsRow>

          {!odionState.autoTime && (
            <SettingsRow
              title="Manual date & time"
              icon={<CalendarClock className="w-3.5 h-3.5" />}
            >
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="date"
                  value={manualDateDraft}
                  onChange={(e) => setManualDateDraft(e.target.value)}
                  className="h-8 px-3 rounded-full text-[12px] text-current outline-none"
                />
                <input
                  type="time"
                  value={manualTimeDraft}
                  onChange={(e) => setManualTimeDraft(e.target.value)}
                  className="h-8 px-3 rounded-full text-[12px] text-current outline-none"
                />
                <button
                  type="button"
                  onClick={() => {
                    const offset = computeManualOffsetMs(
                      manualDateDraft,
                      manualTimeDraft,
                      odionState.autoTimeZone ? systemTz : odionState.timeZone,
                    );
                    if (offset !== null) {
                      updateOdionState({ manualTimeOffsetMs: offset });
                      showAppToast("Manual time applied", { appName: "System Preferences" });
                    }
                  }}
                  style={{ backgroundColor: activeAccent.hex }}
                  className="h-7 px-3 rounded-full text-[12px] font-medium text-white cursor-pointer border-0"
                >
                  Apply
                </button>
              </div>
            </SettingsRow>
          )}

          <SettingsRow title="Set time zone automatically" icon={<Globe className="w-3.5 h-3.5" />}>
            <MacToggle
              checked={odionState.autoTimeZone}
              onChange={(val) => updateOdionState({ autoTimeZone: val })}
              label="Set time zone automatically"
              accentHex={activeAccent.hex}
            />
          </SettingsRow>

          {!odionState.autoTimeZone && (
            <SettingsRow title="Time zone" icon={<Globe className="w-3.5 h-3.5" />}>
              <select
                value={odionState.timeZone}
                onChange={(e) => updateOdionState({ timeZone: e.target.value })}
                className="h-8 px-2.5 rounded-full border border-black/10 dark:border-white/15 bg-white dark:bg-[#2f3037] text-[12.5px] text-current outline-none max-w-[260px]"
              >
                <option value="auto">System ({systemTz})</option>
                {ODION_TIME_ZONE_OPTIONS.map((tz) => (
                  <option key={tz.id} value={tz.id}>
                    {tz.label}
                  </option>
                ))}
              </select>
            </SettingsRow>
          )}
        </SettingsCard>

        <SettingsCard>
          <SettingsRow title="24-hour time" icon={<Timer className="w-3.5 h-3.5" />}>
            <MacToggle
              checked={odionState.use24HourClock}
              onChange={(val) => updateOdionState({ use24HourClock: val })}
              label="24-hour time"
              accentHex={activeAccent.hex}
            />
          </SettingsRow>

          <SettingsRow title="Show seconds in clock" icon={<Clock className="w-3.5 h-3.5" />}>
            <MacToggle
              checked={odionState.showSecondsInClock}
              onChange={(val) => updateOdionState({ showSecondsInClock: val })}
              label="Show seconds"
              accentHex={activeAccent.hex}
            />
          </SettingsRow>

          <SettingsRow title="Date format" icon={<Calendar className="w-3.5 h-3.5" />}>
            <SegmentedControl<OdionDateFormat>
              ariaLabel="Date format"
              value={odionState.dateFormat}
              onChange={(val) => updateOdionState({ dateFormat: val })}
              options={[
                { value: "mdy", label: "M/D/Y" },
                { value: "dmy", label: "D/M/Y" },
                { value: "ymd", label: "Y-M-D" },
              ]}
            />
          </SettingsRow>

          <SettingsRow
            title="Top Bar clock pattern"
            description={`Preview: ${customPreview}`}
            icon={<Type className="w-3.5 h-3.5" />}
          >
            <input
              type="text"
              value={odionState.topBarDateTimeFormat}
              onChange={(e) => updateOdionState({ topBarDateTimeFormat: e.target.value })}
              placeholder="h:mm AM/PM - MMM d"
              className="h-8 w-[190px] px-3 rounded-full text-[12px] text-current outline-none"
            />
          </SettingsRow>
        </SettingsCard>
      </div>
    );
  };

  const renderApps = () => {
    const catalog = getOsAppCatalog().filter((app) => {
      if (appsSearchQuery.trim()) {
        const q = appsSearchQuery.trim().toLowerCase();
        if (!app.label.toLowerCase().includes(q) && !app.keywords.toLowerCase().includes(q)) {
          return false;
        }
      }
      const uninstalled = isAppUninstalled(app.id, uninstalledAppIds);
      if (appsFilter === "installed") return !uninstalled;
      if (appsFilter === "uninstalled") return uninstalled;
      return true;
    });

    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="menubar-search-capsule relative flex-1 min-w-[180px] h-[30px] pl-3 pr-2.5 rounded-full flex items-center gap-2">
            <SearchSparkle
              className={`w-[15px] h-[15px] shrink-0 opacity-90 ${
                isLightMode ? "text-[#111827]/75" : "text-white/85"
              }`}
            />
            <input
              value={appsSearchQuery}
              onChange={(e) => setAppsSearchQuery(e.target.value)}
              placeholder="Filter apps…"
              className={`w-full bg-transparent border-0 outline-none text-[12px] ${
                isLightMode
                  ? "text-[#111827] placeholder:text-[#111827]/60"
                  : "text-white placeholder:text-white/65"
              }`}
            />
          </div>
          <SegmentedControl
            ariaLabel="Filter apps"
            value={appsFilter}
            onChange={(val) => setAppsFilter(val as "all" | "installed" | "uninstalled")}
            options={[
              { value: "all", label: "All" },
              { value: "installed", label: "Installed" },
              { value: "uninstalled", label: "Removed" },
            ]}
          />
          {uninstalledAppIds.length > 0 && (
            <button
              type="button"
              onClick={() => {
                resetInstalledApps();
                showAppToast("All apps restored", { appName: "System Preferences" });
              }}
              className="h-8 px-3 rounded-[7px] text-[12px] font-medium bg-black/[0.06] dark:bg-white/[0.1] hover:bg-black/[0.1] cursor-pointer border-0 flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Restore all
            </button>
          )}
        </div>

        <SettingsCard>
          {catalog.map((app) => {
            const uninstalled = isAppUninstalled(app.id, uninstalledAppIds);
            const removable = isAppUninstallable(app.id);
            const iconFn = START_APP_ICONS[app.id];
            return (
              <div key={app.id} className="px-4 py-2.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-8 h-8 shrink-0 flex items-center justify-center">
                    {iconFn ? iconFn("w-7 h-7") : <Apps className="w-5 h-5" />}
                  </div>
                  <div className="min-w-0">
                    <div className="text-[13px] font-medium truncate">{app.label}</div>
                    <div className="text-[11px] text-black/50 dark:text-white/50">
                      {app.category}
                      {uninstalled ? " · Uninstalled" : ""}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {!uninstalled && app.route && (
                    <button
                      type="button"
                      onClick={() => navigate(app.route!)}
                      className="h-7 px-2.5 rounded-[6px] text-[11.5px] font-medium bg-black/[0.05] dark:bg-white/[0.08] hover:bg-black/[0.1] cursor-pointer border-0"
                    >
                      Open
                    </button>
                  )}
                  {removable &&
                    (uninstalled ? (
                      <button
                        type="button"
                        onClick={() => {
                          reinstallApp(app.id);
                          showAppToast(`${app.label} reinstalled`, {
                            appName: "System Preferences",
                          });
                        }}
                        style={{ backgroundColor: activeAccent.hex }}
                        className="h-7 px-2.5 rounded-[6px] text-[11.5px] font-medium text-white cursor-pointer border-0"
                      >
                        Reinstall
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          uninstallApp(app.id);
                          pinActions.unpin(app.id);
                          showAppToast(`${app.label} removed`, { appName: "System Preferences" });
                        }}
                        className="h-7 px-2.5 rounded-[6px] text-[11.5px] font-medium text-[#c42b1c] dark:text-[#ff99a4] bg-black/[0.04] dark:bg-white/[0.06] hover:bg-black/[0.08] cursor-pointer border-0"
                      >
                        Uninstall
                      </button>
                    ))}
                </div>
              </div>
            );
          })}
          {catalog.length === 0 && (
            <div className="px-4 py-8 text-center text-[13px] text-black/50 dark:text-white/50">
              No matching apps found.
            </div>
          )}
        </SettingsCard>
      </div>
    );
  };

  const renderAccounts = () => (
    <div className="space-y-5">
      <SettingsCard>
        <div className="px-4 py-4 flex items-center gap-4">
          {resolvedProfile.avatarUrl ? (
            <img
              src={resolvedProfile.avatarUrl}
              alt={resolvedProfile.displayName}
              className="w-14 h-14 rounded-full object-cover border border-black/10 dark:border-white/15"
            />
          ) : (
            <div
              style={{ backgroundColor: activeAccent.hex }}
              className="w-14 h-14 rounded-full flex items-center justify-center text-white text-[22px] font-semibold shrink-0"
            >
              {resolvedProfile.displayName.charAt(0).toUpperCase()}
            </div>
          )}
          <div className="flex-1 min-w-0">
            <div className="text-[16px] font-semibold truncate">{resolvedProfile.displayName}</div>
            <div className="text-[12.5px] text-black/55 dark:text-white/55 truncate">
              {resolvedProfile.email}
            </div>
          </div>
          <button
            type="button"
            onClick={() => navigate("/auth")}
            className="h-8 px-3 rounded-[7px] text-[12.5px] font-medium bg-black/[0.06] dark:bg-white/[0.1] hover:bg-black/[0.1] cursor-pointer border-0"
          >
            {session ? "Manage account" : "Sign in"}
          </button>
        </div>

        <SettingsRow title="Display name" icon={<User className="w-3.5 h-3.5" />}>
          <input
            type="text"
            value={accountNameDraft}
            onChange={(e) => setAccountNameDraft(e.target.value)}
            className="h-8 w-[200px] px-3 rounded-full text-[12.5px] text-current outline-none"
          />
        </SettingsRow>

        <SettingsRow
          title="Email address"
          description={session ? "Managed by your signed-in account" : "Local profile label"}
          icon={<Mail className="w-3.5 h-3.5" />}
        >
          <input
            type="email"
            disabled={Boolean(session)}
            value={session?.user?.email ?? accountEmailDraft}
            onChange={(e) => setAccountEmailDraft(e.target.value)}
            className="h-8 w-[200px] px-3 rounded-full text-[12.5px] text-current outline-none disabled:opacity-55"
          />
        </SettingsRow>

        <div className="px-4 py-3 flex justify-end">
          <button
            type="button"
            onClick={handleSaveAccount}
            style={{ backgroundColor: activeAccent.hex }}
            className="h-8 px-4 rounded-[7px] text-[12.5px] font-medium text-white cursor-pointer border-0"
          >
            Save changes
          </button>
        </div>
      </SettingsCard>
    </div>
  );

  const renderAccessibility = () => (
    <div className="space-y-5">
      <div className="space-y-2">
        <h2 className="text-[13px] font-bold text-[#1d1d1f] dark:text-white px-1">Motion</h2>
        <SettingsCard>
          <SettingsRow
            title="Reduce motion"
            description="Turn off animations across windows, flyouts, and controls"
            icon={<Accessibility className="w-3.5 h-3.5" />}
          >
            <MacToggle
              checked={Boolean(settings.reduceAllMotion)}
              onChange={(val) => updateSetting("reduceAllMotion", val)}
              label="Reduce motion"
              accentHex={activeAccent.hex}
            />
          </SettingsRow>
          <SettingsRow title="Animate windows" icon={<AppWindow className="w-3.5 h-3.5" />}>
            <MacToggle
              checked={!settings.reduceAllMotion && settings.animateWindows !== false}
              disabled={Boolean(settings.reduceAllMotion)}
              onChange={(val) => updateSetting("animateWindows", val)}
              label="Animate windows"
              accentHex={activeAccent.hex}
            />
          </SettingsRow>
          <SettingsRow
            title="Animate dock & flyouts"
            icon={<PanelBottom className="w-3.5 h-3.5" />}
          >
            <MacToggle
              checked={!settings.reduceAllMotion && settings.animateDock !== false}
              disabled={Boolean(settings.reduceAllMotion)}
              onChange={(val) =>
                updateMultipleSettings({ animateDock: val, animateDockFlyouts: val })
              }
              label="Animate dock"
              accentHex={activeAccent.hex}
            />
          </SettingsRow>
          <SettingsRow
            title="Animate context menus"
            icon={<PanelsTopLeft className="w-3.5 h-3.5" />}
          >
            <MacToggle
              checked={!settings.reduceAllMotion && settings.animateContextualMenus !== false}
              disabled={Boolean(settings.reduceAllMotion)}
              onChange={(val) => updateSetting("animateContextualMenus", val)}
              label="Animate context menus"
              accentHex={activeAccent.hex}
            />
          </SettingsRow>
          <SettingsRow title="Animate page transitions" icon={<Sparkles className="w-3.5 h-3.5" />}>
            <MacToggle
              checked={!settings.reduceAllMotion && settings.animatePageTransitions !== false}
              disabled={Boolean(settings.reduceAllMotion)}
              onChange={(val) => updateSetting("animatePageTransitions", val)}
              label="Animate page transitions"
              accentHex={activeAccent.hex}
            />
          </SettingsRow>
        </SettingsCard>
      </div>

      <div className="space-y-2">
        <h2 className="text-[13px] font-bold text-[#1d1d1f] dark:text-white px-1">
          Pointer & Keyboard
        </h2>
        <SettingsCard>
          <SettingsRow title="Pointer size" icon={<Pointer className="w-3.5 h-3.5" />}>
            <div className="w-[170px]">
              <MacSlider
                value={settings.mousePointerSize ?? 1}
                min={1}
                max={3}
                label="Pointer size"
                accentHex={activeAccent.hex}
                onChange={(val) => updateSetting("mousePointerSize", val)}
              />
            </div>
          </SettingsRow>
          <SettingsRow title="On-screen touch keyboard" icon={<Keyboard className="w-3.5 h-3.5" />}>
            <MacToggle
              checked={Boolean(settings.nativeKeyboard)}
              onChange={(val) => updateSetting("nativeKeyboard", val)}
              label="Touch keyboard"
              accentHex={activeAccent.hex}
            />
          </SettingsRow>
          <SettingsRow title="Keyboard number row" icon={<Sliders className="w-3.5 h-3.5" />}>
            <MacToggle
              checked={Boolean(settings.keyboardNumberRow)}
              onChange={(val) => updateSetting("keyboardNumberRow", val)}
              label="Keyboard number row"
              accentHex={activeAccent.hex}
            />
          </SettingsRow>
          <SettingsRow
            title="Keyboard clipboard strip"
            icon={<ClipboardList className="w-3.5 h-3.5" />}
          >
            <MacToggle
              checked={settings.keyboardClipboard !== false}
              onChange={(val) => updateSetting("keyboardClipboard", val)}
              label="Keyboard clipboard"
              accentHex={activeAccent.hex}
            />
          </SettingsRow>
        </SettingsCard>
      </div>

      <div className="space-y-2">
        <h2 className="text-[13px] font-bold text-[#1d1d1f] dark:text-white px-1">
          Search & Results
        </h2>
        <SettingsCard>
          <SettingsRow
            title="Natural language search"
            icon={<SearchSparkle className="w-3.5 h-3.5" />}
          >
            <MacToggle
              checked={settings.naturalLanguageSearchIndex !== false}
              onChange={(val) => updateSetting("naturalLanguageSearchIndex", val)}
              label="Natural language search"
              accentHex={activeAccent.hex}
            />
          </SettingsRow>
          <SettingsRow title="Dynamic search previews" icon={<Search className="w-3.5 h-3.5" />}>
            <MacToggle
              checked={settings.dynamicSearchPreviews !== false}
              onChange={(val) => updateSetting("dynamicSearchPreviews", val)}
              label="Dynamic search previews"
              accentHex={activeAccent.hex}
            />
          </SettingsRow>
          <SettingsRow title="Search history" icon={<History className="w-3.5 h-3.5" />}>
            <MacToggle
              checked={settings.searchHistoryEnabled !== false}
              onChange={(val) => updateSetting("searchHistoryEnabled", val)}
              label="Search history"
              accentHex={activeAccent.hex}
            />
          </SettingsRow>
        </SettingsCard>
      </div>
    </div>
  );

  const renderInsider = () => {
    const viveFeatures = getViveFeatures().filter((f) => f.key !== "floatBar");
    return (
      <div className="space-y-5">
        <SettingsCard>
          <div className="px-4 py-4 space-y-1.5">
            <div className="flex items-center gap-2 text-[14px] font-semibold">
              <FlaskConical className="w-4 h-4 text-[#af52de]" />
              Sodium Insider Program
            </div>
            <p className="text-[12.5px] leading-relaxed text-black/60 dark:text-white/60">
              Early access to experimental Vive features and preview interfaces. Changes apply
              immediately across Sodium.
            </p>
          </div>
          <SettingsRow
            title="Developer mode"
            description="Unlock Insider Flags and advanced debugging tools"
            icon={<Code className="w-3.5 h-3.5" />}
          >
            <MacToggle
              checked={Boolean(settings.developerMode)}
              onChange={(val) => updateSetting("developerMode", val)}
              label="Developer mode"
              accentHex={activeAccent.hex}
            />
          </SettingsRow>
        </SettingsCard>

        <div className="space-y-2">
          <h2 className="text-[13px] font-bold text-[#1d1d1f] dark:text-white px-1">
            Vive Features
          </h2>
          <SettingsCard>
            {viveFeatures.map((feature) => (
              <SettingsRow
                key={feature.id}
                title={feature.name}
                description={`${feature.description} (ID: ${feature.id})`}
                icon={<FlaskConical className="w-3.5 h-3.5" />}
                align="start"
              >
                <MacToggle
                  checked={Boolean(settings[feature.key])}
                  onChange={(val) => updateSetting(feature.key, val as never)}
                  label={feature.name}
                  accentHex={activeAccent.hex}
                />
              </SettingsRow>
            ))}
          </SettingsCard>
        </div>
      </div>
    );
  };

  const renderAbout = () => (
    <div className="space-y-5">
      <SettingsCard>
        <div className="px-4 py-5 flex flex-col items-center text-center gap-2.5">
          <div className="w-[104px] h-[64px] rounded-[8px] overflow-hidden border border-black/15 dark:border-white/20 shadow-sm bg-[#111827]">
            <img
              src={activeWallpaper.image}
              alt={odionState.deviceName}
              className="w-full h-full object-cover"
            />
          </div>
          <div>
            <div className="text-[19px] font-bold tracking-tight">{odionState.deviceName}</div>
            <div className="text-[12.5px] text-black/55 dark:text-white/55">
              {odionState.deviceModel}
            </div>
          </div>
          <div className="flex items-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => {
                setRenamePcDraft(odionState.deviceName);
                setIsRenamePcOpen(true);
              }}
              className="h-7 px-3 rounded-[6px] text-[12px] font-medium bg-black/[0.06] dark:bg-white/[0.1] hover:bg-black/[0.1] cursor-pointer border-0"
            >
              Rename this PC
            </button>
            <button
              type="button"
              onClick={() => navigate("/sodver")}
              className="h-7 px-3 rounded-[6px] text-[12px] font-medium bg-black/[0.06] dark:bg-white/[0.1] hover:bg-black/[0.1] cursor-pointer border-0 flex items-center gap-1"
            >
              <ExternalLink className="w-3 h-3" />
              About Sodium
            </button>
          </div>
        </div>
      </SettingsCard>

      <SettingsCard>
        <SettingsRow title="Model" icon={<Laptop className="w-3.5 h-3.5" />}>
          <span className="text-[12.5px] text-black/65 dark:text-white/65">
            {odionState.deviceModel}
          </span>
        </SettingsRow>
        <SettingsRow title="Build" icon={<Tag className="w-3.5 h-3.5" />}>
          <span className="text-[12.5px] tabular-nums text-black/65 dark:text-white/65">
            27004.1000
          </span>
        </SettingsRow>
        <SettingsRow title="Memory" icon={<HardDrive className="w-3.5 h-3.5" />}>
          <span className="text-[12.5px] text-black/65 dark:text-white/65">16.0 GB</span>
        </SettingsRow>
        <SettingsRow title="Device specifications" icon={<Info className="w-3.5 h-3.5" />}>
          <button
            type="button"
            onClick={() => handleCopyInfo("device")}
            className="h-7 px-2.5 rounded-[6px] text-[12px] font-medium bg-black/[0.06] dark:bg-white/[0.1] hover:bg-black/[0.1] cursor-pointer border-0 flex items-center gap-1"
          >
            {copiedKey === "device" ? (
              <Check className="w-3.5 h-3.5" />
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}
            {copiedKey === "device" ? "Copied" : "Copy"}
          </button>
        </SettingsRow>
      </SettingsCard>
    </div>
  );

  const renderContent = () => {
    switch (activeSection) {
      case "liquid-glass":
        return renderLiquidGlass();
      case "appearance":
        return renderAppearance();
      case "displays":
        return renderDisplays();
      case "wallpaper":
        return renderWallpaper();
      case "sound":
        return renderSound();
      case "network":
        return renderNetwork();
      case "lock-screen":
        return renderLockScreen();
      case "datetime":
        return renderDateTime();
      case "apps":
        return renderApps();
      case "accounts":
        return renderAccounts();
      case "accessibility":
        return renderAccessibility();
      case "insider":
        return renderInsider();
      case "about":
        return renderAbout();
    }
  };

  return (
    <div
      id="system-settings-app"
      data-settings-theme={isLightMode ? "light" : "dark"}
      tabIndex={0}
      onKeyDown={(e) => {
        if ((e.metaKey || e.ctrlKey) && e.key === "\\") {
          e.preventDefault();
          setSidebarOpen((prev) => !prev);
        }
      }}
      style={isInsideWindowFrame ? undefined : getWindowFrameSurfaceStyle(settings.theme)}
      className="relative w-full h-full min-h-[420px] flex overflow-hidden select-none outline-none text-[#1d1d1f] dark:text-white"
    >
      {/* Translucent macOS Left Sidebar (matching Flower: 60% opacity, 10px blur) */}
      <AnimatePresence initial={false}>
        {sidebarOpen && (
          <motion.aside
            key="macos-settings-sidebar"
            initial={{ width: 0, opacity: 0 }}
            animate={{ width: 248, opacity: 1 }}
            exit={{ width: 0, opacity: 0 }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            className="macos-settings-sidebar shrink-0 h-full overflow-hidden z-10 flex flex-col"
          >
            {/* Sidebar top header aligned with toolbar */}
            <div
              data-window-drag-region="true"
              className={`h-[54px] shrink-0 flex items-center justify-end pr-3 ${
                isInsideWindowFrame ? "pl-[78px]" : "pl-3.5"
              }`}
            >
              <button
                type="button"
                data-window-no-drag="true"
                onClick={() => setSidebarOpen(false)}
                aria-label="Hide sidebar"
                title="Hide sidebar (Ctrl+\\)"
                className="macos-settings-nav-pill relative w-8 h-8 rounded-full flex items-center justify-center cursor-pointer shrink-0"
              >
                <PanelLeft className="w-4 h-4" />
              </button>
            </div>

            {/* Menubar-style Search capsule */}
            <div className="px-3 pb-2.5 shrink-0">
              <div className="macos-settings-search menubar-search-capsule h-[30px] pl-3 pr-2.5 rounded-full flex items-center gap-2">
                <SearchSparkle
                  className={`w-[15px] h-[15px] shrink-0 opacity-90 ${
                    isLightMode ? "text-[#111827]/75" : "text-white/85"
                  }`}
                />
                <input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search settings"
                  aria-label="Search settings"
                  className={`w-full bg-transparent border-0 outline-none text-[12px] ${
                    isLightMode
                      ? "text-[#111827] placeholder:text-[#111827]/65"
                      : "text-white placeholder:text-white/70"
                  }`}
                />
                {searchQuery && (
                  <button
                    type="button"
                    aria-label="Clear search"
                    onClick={() => setSearchQuery("")}
                    className="w-4 h-4 rounded-full bg-black/15 dark:bg-white/20 flex items-center justify-center cursor-pointer border-0 shrink-0"
                  >
                    <X className="w-2.5 h-2.5" />
                  </button>
                )}
              </div>
            </div>

            {/* Sidebar sections */}
            <nav
              ref={sidebarScrollRef}
              aria-label="System Preferences categories"
              className="flex-1 min-h-0 overflow-y-auto overscroll-y-contain px-2.5 pb-3"
            >
              <div ref={sidebarBounceRef} className="space-y-4">
                {/* Account Profile Card */}
                {!searchQuery.trim() && (
                  <button
                    type="button"
                    onClick={() => navigateToSection("accounts")}
                    className={`macos-sidebar-item w-full px-2 py-2 rounded-[9px] flex items-center gap-2 text-left cursor-pointer border-0 transition-colors ${
                      activeSection === "accounts"
                        ? "bg-black/[0.08] dark:bg-white/[0.16] text-[#111827] dark:text-white"
                        : "bg-transparent hover:bg-black/[0.045] dark:hover:bg-white/[0.08]"
                    }`}
                  >
                    {resolvedProfile.avatarUrl ? (
                      <img
                        src={resolvedProfile.avatarUrl}
                        alt=""
                        className="w-8 h-8 rounded-full object-cover shrink-0 border border-black/10"
                      />
                    ) : (
                      <span
                        style={{ backgroundColor: activeAccent.hex }}
                        className="w-8 h-8 rounded-full shrink-0 flex items-center justify-center text-white text-[13px] font-semibold"
                      >
                        {resolvedProfile.displayName.charAt(0).toUpperCase()}
                      </span>
                    )}
                    <span className="min-w-0 flex-1">
                      <span className="block text-[13px] font-semibold leading-tight truncate">
                        {resolvedProfile.displayName}
                      </span>
                      <span className="block text-[11px] text-black/50 dark:text-white/50 truncate">
                        Sodium Account
                      </span>
                    </span>
                  </button>
                )}

                {renderSidebarGroup("look")}
                {renderSidebarGroup("system")}
                {renderSidebarGroup("prefs")}
                {renderSidebarGroup("more")}

                {filteredNavItems.length === 0 && (
                  <div className="px-2.5 py-6 text-center text-[12px] text-black/45 dark:text-white/45">
                    No results for “{searchQuery}”
                  </div>
                )}
              </div>
            </nav>
          </motion.aside>
        )}
      </AnimatePresence>

      {/* Right Content Canvas */}
      <div className="macos-settings-canvas flex-1 min-w-0 h-full flex flex-col">
        {/* Top macOS Title / History Header */}
        <header
          data-window-drag-region="true"
          className={`h-[54px] pr-5 ${
            isInsideWindowFrame && !sidebarOpen ? "pl-[78px]" : "pl-4"
          } flex items-center gap-3 shrink-0 z-10`}
        >
          {!sidebarOpen && (
            <button
              type="button"
              data-window-no-drag="true"
              aria-label="Show sidebar"
              title="Show sidebar (Ctrl+\\)"
              onClick={() => setSidebarOpen(true)}
              className="macos-settings-nav-pill relative w-8 h-8 rounded-full flex items-center justify-center cursor-pointer shrink-0"
            >
              <PanelLeft className="w-4 h-4" />
            </button>
          )}

          {/* Back / Forward Pill matching screenshot */}
          <div className="macos-settings-nav-pill h-[32px] rounded-full flex items-center shrink-0">
            <button
              type="button"
              aria-label="Back"
              disabled={historyIndex <= 0}
              onClick={goBack}
              className="w-[32px] h-full rounded-l-full flex items-center justify-center cursor-pointer border-0 bg-transparent disabled:opacity-30 hover:bg-black/[0.04] dark:hover:bg-white/[0.08]"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="w-px h-4 bg-black/10 dark:bg-white/15" />
            <button
              type="button"
              aria-label="Forward"
              disabled={historyIndex >= history.length - 1}
              onClick={goForward}
              className="w-[32px] h-full rounded-r-full flex items-center justify-center cursor-pointer border-0 bg-transparent disabled:opacity-30 hover:bg-black/[0.04] dark:hover:bg-white/[0.08]"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <button
            type="button"
            data-window-no-drag="true"
            aria-label="Reset options"
            title="Reset options"
            onClick={() => setIsResetConfirmOpen(true)}
            className="macos-settings-nav-pill macos-settings-reset-pill relative h-[32px] px-3.5 rounded-full flex items-center gap-1.5 text-[12.5px] font-medium cursor-pointer shrink-0 border-0 text-[#1d1d1f] dark:text-white hover:brightness-95 transition"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>

          <button
            type="button"
            onClick={() => setSidebarOpen((p) => !p)}
            title="Toggle sidebar"
            className="text-[15.5px] font-bold tracking-[-0.01em] text-[#1d1d1f] dark:text-white truncate bg-transparent border-0 p-0 cursor-pointer"
          >
            {activeNavMeta.label}
          </button>
        </header>

        {/* Scrollable Content */}
        <div
          ref={contentScrollRef}
          className="flex-1 min-h-0 overflow-y-auto overscroll-y-contain px-8 sm:px-12 pb-10 pt-1"
        >
          <div ref={contentBounceRef} className="max-w-[650px] mx-auto">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={activeSection}
                {...getTabSlideMotionProps(
                  settings.reduceAllMotion || settings.animateControls === false,
                )}
              >
                {renderContent()}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>

      {/* Rename PC Modal */}
      <AnimatePresence>
        {isRenamePcOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsRenamePcOpen(false)}
            className="absolute inset-0 bg-black/35 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.14 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[340px] rounded-[14px] bg-white dark:bg-[#2a2b30] border border-black/10 dark:border-white/15 shadow-2xl p-5 space-y-4"
            >
              <div>
                <h3 className="text-[15px] font-semibold">Rename this PC</h3>
                <p className="text-[12px] text-black/55 dark:text-white/55 mt-0.5">
                  Enter a new name for this Sodium device.
                </p>
              </div>
              <input
                autoFocus
                value={renamePcDraft}
                onChange={(e) => setRenamePcDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && renamePcDraft.trim()) {
                    updateOdionState({ deviceName: renamePcDraft.trim() });
                    setIsRenamePcOpen(false);
                    showAppToast(`Device renamed to ${renamePcDraft.trim()}`, {
                      appName: "System Preferences",
                    });
                  }
                }}
                className="w-full h-9 px-3 rounded-[7px] border border-black/15 dark:border-white/20 bg-black/[0.03] dark:bg-white/[0.06] text-[13px] outline-none"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsRenamePcOpen(false)}
                  className="h-8 px-3 rounded-[7px] text-[12.5px] font-medium bg-black/[0.06] dark:bg-white/[0.1] cursor-pointer border-0"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (!renamePcDraft.trim()) return;
                    updateOdionState({ deviceName: renamePcDraft.trim() });
                    setIsRenamePcOpen(false);
                    showAppToast(`Device renamed to ${renamePcDraft.trim()}`, {
                      appName: "System Preferences",
                    });
                  }}
                  style={{ backgroundColor: activeAccent.hex }}
                  className="h-8 px-3.5 rounded-[7px] text-[12.5px] font-medium text-white cursor-pointer border-0"
                >
                  Save
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Reset Options Confirmation Modal */}
      <AnimatePresence>
        {isResetConfirmOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsResetConfirmOpen(false)}
            className="absolute inset-0 bg-black/35 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="Reset options"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.14 }}
              onClick={(e) => e.stopPropagation()}
              className="fluent-modal-dialog w-full max-w-[340px]"
            >
              <div className="px-6 pt-6 pb-3 space-y-2.5 text-center">
                <div className="mx-auto w-12 h-12 rounded-[14px] bg-[#ff3b30]/15 text-[#ff3b30] flex items-center justify-center">
                  <ShieldAlert className="w-6 h-6" />
                </div>
                <div className="text-[16px] font-bold tracking-[-0.015em]">Reset all options?</div>
                <p className="text-[13px] leading-snug opacity-75">
                  This restores Liquid Glass, Appearance, Dock, Menubar, and Lock Screen security
                  settings back to their defaults.
                </p>
              </div>
              <div className="fluent-modal-footer">
                <button
                  type="button"
                  onClick={() => setIsResetConfirmOpen(false)}
                  className="fluent-btn-secondary cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleResetAllOptions}
                  className="fluent-btn-primary cursor-pointer"
                >
                  Reset
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
