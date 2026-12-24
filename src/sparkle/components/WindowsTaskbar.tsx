// @ts-nocheck -- ported as-is from the original Sparkle project, which was not written for this strict TypeScript setup.
import React, { useState, useEffect, useLayoutEffect, useRef, useMemo, useCallback } from "react";
import { createPortal } from "react-dom";
import { getAppLaunchRoute } from "../utils/windowInstances";
import { motion, AnimatePresence, LayoutGroup } from "motion/react";
import {
  ChevronUp,
  ChevronRight,
  Wifi,
  Volume2,
  VolumeX,
  Battery8,
  Plus,
  X,
  Minus,
  Square,
  Copy,
  Sun,
  Moon,
  Sparkles,
  Keyboard,
  Settings as SettingsIcon,
  Search,
  Globe,
  Layers,
  Monitor,
  Pin,
  PinOff,
  ExternalLink,
  EyeOff,
  PanelBottom,
  PanelTop,
  PanelLeft,
  PanelRight,
  Plane,
  Leaf,
  Share2,
  Sunset,
  Pencil,
  Paintbrush,
  FolderOpen,
  StickyNote,
  Camera,
  Terminal,
  Bluetooth,
  RotateCcw,
  Check,
  ChevronLeft,
  ChevronDown,
  Smartphone,
  Calculator as CalculatorIcon,
  FileText,
  FileSpreadsheet,
  Presentation,
  Code2,
  Image as ImageIcon,
  Tv,
  RefreshCw,
  History,
  Trash2,
  Activity,
  ScanText,
  Filter,
  Power,
  Lock,
  Bell,
  Images,
  User,
  Gauge as SpeedtestDefaultGauge,
} from "@/sparkle/components/FluentRegularIcons";
import { WindowsContextMenu } from "./WindowsContextMenu";
import { TaskViewSwitcher, type VirtualDesktop } from "./TaskViewSwitcher";
import { CharmsBar } from "./CharmsBar";
import {
  contextMenuMotionProps,
  contextMenuUpMotionProps,
  flyoutPanelClassName,
  flyoutPanelStyle,
} from "./FlyoutDropdown";
import {
  useSettings,
  SystemSettings,
  getTaskbarThicknessPx,
  resolveDesktopWallpaper,
  FLOAT_BAR_BOTTOM_GAP_PX,
  MOBILE_TOP_BAR_HEIGHT_PX,
  MOBILE_TASKBAR_HEIGHT_PX,
  REIMAGINED_TOP_BAR_HEIGHT_PX,
} from "../hooks/useSettings";
import { ReimaginedTopBar } from "./ReimaginedTopBar";
import { useNotes } from "../context/NotesContext";
import { type AppTab } from "./SparkleTabBar";
import { StartMenuRouteIcon, START_APP_ICONS } from "./StartAppIcons";
import { type AppWindowState } from "./WindowFrame";
import {
  Fluent3DWatchIcon,
  Fluent3DWatchPreviewIcon,
  Fluent3DGalleryIcon,
  Fluent3DNotesIcon,
  Fluent3DSettingsIcon,
  Fluent3DCraftmineIcon,
  Fluent3DPhotopeaIcon,
  Fluent3DScreenbugIcon,
  Fluent3DDrawsIcon,
  Fluent3DFolderSearchIcon,
  Fluent3DCalculatorIcon,
  Fluent3DMapsIcon,
  Fluent3DMailIcon,
  Fluent3DUpdatesIcon,
  Fluent3DDiscordIcon,
  Fluent3DFileExplorerIcon,
  Fluent3DClockIcon,
} from "./Fluent3DIcons";
import {
  MacOSDirectCommandIcon,
  MacOSRecycleTrashGraphic,
  MacOSTaskViewIcon,
} from "./MacOSFramedIcons";
import { FluentHomeIcon, FluentSearchIcon } from "./FluentIcons";
import { FluentEmojiText } from "./FluentEmoji";
import { Channel } from "../types";
import { DEFAULT_GALLERY_ITEMS, galleryDB, GalleryMediaItem } from "../services/galleryStorage";
import { showAppToast } from "../utils/toast";
import { useCityWeather } from "../hooks/useCityWeather";
import {
  formatOsClockParts,
  loadOdionSettings,
  saveOdionSettings,
  resolveAccountProfile,
  type OdionSettingsState,
} from "../services/odionStorage";
import { useAuthSession } from "../services/authSession";
import {
  useNotifications,
  notificationActions,
  type SystemNotificationItem,
} from "../services/notificationStore";
import {
  usePinState,
  pinActions,
  isRoutePinnedToTaskbar,
  findStartAppForRoute,
  canonicalPinRoute,
  taskbarPinId,
} from "../services/pinStore";
import { WindowsWidgetsBoard, CITY_WEATHER_DATA, loadWidgetsPrefs } from "./WindowsWidgetsBoard";
import {
  loadRecycleTrash,
  RECYCLE_TRASH_KEY,
  RECYCLE_TRASH_UPDATED_EVENT,
} from "../services/desktopStore";
import { setSodiumDragData, type SodiumDragPayload } from "../utils/sodiumDragData";
import {
  buildAllExplorerFileAndFolderItems,
  buildStartSearchSuggestions,
  type StartSearchSuggestionCategory,
} from "../utils/startSearchSuggestions";
import { ODION_SEARCH_OPTIONS } from "../data/odionSearchCatalog";
import { isAppUninstalled, useUninstalledAppIds } from "../services/appInstallStore";
import { TaskbarSearchPreviewCard } from "./TaskbarSearchPreviewCard";
import { useTaskManagerStore } from "../services/taskManagerStore";
import {
  matchNaturalLanguageIntents,
  resolveDynamicSearchPreview,
  type DynamicActionPreviewData,
  type DynamicSearchPreview,
} from "../utils/naturalLanguageSearch";

import {
  TaskbarWeatherIcon,
  type TaskbarWeatherIconProps,
  type TaskbarWeatherVariantId,
} from "./TaskbarWeatherIcons";

export { TaskbarWeatherIcon, type TaskbarWeatherIconProps, type TaskbarWeatherVariantId };

interface PcQuickState {
  brightness: number;
  nightLight: boolean;
  airplaneMode: boolean;
  energySaver: boolean;
  nearbySharing: boolean;
  wifiEnabled: boolean;
  bluetoothEnabled: boolean;
  soundVolume: number;
  soundMuted: boolean;
}

const PC_SETTINGS_KEY = "sparkle_pc_settings_v1";

function readPcQuickState(): PcQuickState {
  try {
    const raw = localStorage.getItem(PC_SETTINGS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PcQuickState & { powerMode?: string }>;
      return {
        brightness: typeof parsed.brightness === "number" ? parsed.brightness : 82,
        nightLight: Boolean(parsed.nightLight),
        airplaneMode: Boolean(parsed.airplaneMode),
        energySaver: typeof parsed.energySaver === "boolean" ? parsed.energySaver : true,
        nearbySharing: Boolean(parsed.nearbySharing),
        wifiEnabled: typeof parsed.wifiEnabled === "boolean" ? parsed.wifiEnabled : true,
        bluetoothEnabled:
          typeof parsed.bluetoothEnabled === "boolean" ? parsed.bluetoothEnabled : true,
        soundVolume: typeof parsed.soundVolume === "number" ? parsed.soundVolume : 72,
        soundMuted: Boolean(parsed.soundMuted),
      };
    }
  } catch {}
  return {
    brightness: 82,
    nightLight: false,
    airplaneMode: false,
    energySaver: true,
    nearbySharing: false,
    wifiEnabled: true,
    bluetoothEnabled: true,
    soundVolume: 72,
    soundMuted: false,
  };
}

type ControlCenterItemId =
  | "theme"
  | "night-light"
  | "airplane-mode"
  | "energy-saver"
  | "nearby-sharing"
  | "touch-keyboard"
  | "speedtest"
  | "pc-settings"
  | "wifi"
  | "bluetooth"
  | "personalization"
  | "file-explorer"
  | "notes"
  | "camera"
  | "direct-command"
  | "show-desktop"
  | "mute-audio"
  | "calculator"
  | "mobile-mode"
  | "screensight";

type ControlCenterItemSize = "small" | "wide" | "large";

const CONTROL_CENTER_LAYOUT_KEY = "sparkle_control_center_layout_v1";
const CONTROL_CENTER_SIZES_KEY = "sparkle_control_center_sizes_v1";
const CC_MOBILE_TILE_MIGRATED_KEY = "sparkle_cc_mobile_tile_migrated_v1";
const CC_SCREENSIGHT_TILE_MIGRATED_KEY = "sparkle_cc_screensight_tile_migrated_v1";
const CC_SIX_ROWS_MIGRATED_KEY = "sparkle_cc_6rows_migrated_v1";
const CC_SWAP_THEME_BT_MIGRATED_KEY = "sparkle_cc_swap_theme_bt_v1";
const CONTROL_CENTER_PINNED_TRAY_KEY = "sparkle_cc_pinned_tray_v1";

const DEFAULT_CONTROL_CENTER_IDS: ControlCenterItemId[] = [
  "bluetooth",
  "night-light",
  "airplane-mode",
  "energy-saver",
  "nearby-sharing",
  "touch-keyboard",
  "mobile-mode",
  "screensight",
  "speedtest",
  "personalization",
  "file-explorer",
  "notes",
  "camera",
  "calculator",
  "pc-settings",
  "direct-command",
];

const ALL_CONTROL_CENTER_ITEMS: ReadonlyArray<{
  id: ControlCenterItemId;
  label: string;
  removable: boolean;
}> = [
  { id: "theme", label: "Day / Night", removable: true },
  { id: "night-light", label: "Night light", removable: true },
  { id: "airplane-mode", label: "Airplane mode", removable: true },
  { id: "energy-saver", label: "Energy saver", removable: true },
  { id: "nearby-sharing", label: "Nearby sharing", removable: true },
  { id: "touch-keyboard", label: "Touch keyboard", removable: true },
  { id: "mobile-mode", label: "Mobile mode", removable: true },
  { id: "screensight", label: "Screensight", removable: true },
  { id: "speedtest", label: "Speedtest", removable: true },
  { id: "pc-settings", label: "System Preferences", removable: true },
  { id: "wifi", label: "Wi-Fi", removable: true },
  { id: "bluetooth", label: "Bluetooth", removable: true },
  { id: "personalization", label: "Personalization", removable: true },
  { id: "file-explorer", label: "Searcher", removable: true },
  { id: "notes", label: "Notes", removable: true },
  { id: "camera", label: "Camera", removable: true },
  { id: "calculator", label: "Calculator", removable: true },
  { id: "direct-command", label: "Console Direct", removable: true },
  { id: "show-desktop", label: "Show desktop", removable: true },
  { id: "mute-audio", label: "Mute audio", removable: true },
];

const VALID_CONTROL_CENTER_SET = new Set<string>(ALL_CONTROL_CENTER_ITEMS.map((item) => item.id));

function readControlCenterSizes(): Partial<Record<ControlCenterItemId, ControlCenterItemSize>> {
  try {
    const raw = localStorage.getItem(CONTROL_CENTER_SIZES_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        const cleaned: Partial<Record<ControlCenterItemId, ControlCenterItemSize>> = {};
        for (const [k, v] of Object.entries(parsed)) {
          if (VALID_CONTROL_CENTER_SET.has(k) && (v === "small" || v === "wide" || v === "large")) {
            cleaned[k as ControlCenterItemId] = v;
          }
        }
        return cleaned;
      }
    }
  } catch {}
  return {};
}

function readControlCenterLayout(): ControlCenterItemId[] {
  try {
    const raw = localStorage.getItem(CONTROL_CENTER_LAYOUT_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        let cleaned = parsed.filter(
          (id, idx): id is ControlCenterItemId =>
            typeof id === "string" &&
            VALID_CONTROL_CENTER_SET.has(id) &&
            parsed.indexOf(id) === idx,
        );
        let didMigrate = false;
        if (!localStorage.getItem(CC_MOBILE_TILE_MIGRATED_KEY)) {
          if (!cleaned.includes("mobile-mode")) {
            cleaned.push("mobile-mode");
          }
          localStorage.setItem(CC_MOBILE_TILE_MIGRATED_KEY, "1");
          didMigrate = true;
        }
        if (!localStorage.getItem(CC_SCREENSIGHT_TILE_MIGRATED_KEY)) {
          if (!cleaned.includes("screensight")) {
            cleaned.push("screensight");
          }
          localStorage.setItem(CC_SCREENSIGHT_TILE_MIGRATED_KEY, "1");
          didMigrate = true;
        }
        if (!localStorage.getItem(CC_SIX_ROWS_MIGRATED_KEY)) {
          for (const extraId of DEFAULT_CONTROL_CENTER_IDS) {
            if (cleaned.length >= 18) break;
            if (!cleaned.includes(extraId)) {
              cleaned.push(extraId);
            }
          }
          localStorage.setItem(CC_SIX_ROWS_MIGRATED_KEY, "1");
          didMigrate = true;
        }
        if (!localStorage.getItem(CC_SWAP_THEME_BT_MIGRATED_KEY)) {
          const themeIdx = cleaned.indexOf("theme");
          if (themeIdx >= 0) {
            if (!cleaned.includes("bluetooth")) {
              cleaned[themeIdx] = "bluetooth";
            } else {
              cleaned.splice(themeIdx, 1);
            }
          } else if (!cleaned.includes("bluetooth")) {
            cleaned.unshift("bluetooth");
          }
          // Remove Wi-Fi from grid since it lives in the top-left wide pill stack
          cleaned = cleaned.filter((item) => item !== "wifi");
          if (!cleaned.includes("nearby-sharing")) cleaned.splice(1, 0, "nearby-sharing");
          if (!cleaned.includes("night-light")) cleaned.splice(2, 0, "night-light");
          localStorage.setItem(CC_SWAP_THEME_BT_MIGRATED_KEY, "1");
          didMigrate = true;
        }
        if (didMigrate) {
          localStorage.setItem(CONTROL_CENTER_LAYOUT_KEY, JSON.stringify(cleaned));
        }
        if (cleaned.length > 0) return cleaned;
      }
    }
  } catch {}
  return [...DEFAULT_CONTROL_CENTER_IDS];
}

function readPinnedTrayControlIds(): ControlCenterItemId[] {
  try {
    const raw = localStorage.getItem(CONTROL_CENTER_PINNED_TRAY_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed.filter(
          (id, idx): id is ControlCenterItemId =>
            typeof id === "string" &&
            VALID_CONTROL_CENTER_SET.has(id) &&
            parsed.indexOf(id) === idx,
        );
      }
    }
  } catch {}
  return [];
}

function stripHtml(html: string): string {
  return (html || "")
    .replace(/<[^>]*>?/gm, " ")
    .replace(/\s+/g, " ")
    .trim();
}

interface SearchHistoryItem {
  query: string;
  type?: SearchAspectItem["type"];
  logo?: string;
  startAppId?: string;
  subtitle?: string;
  timestamp?: number;
}

type SearchMenuCategory = "Actions" | "Apps" | "Files" | "Folders" | "Settings" | "Search the web";

type SearchCategoryFilter = "All" | SearchMenuCategory;

const SEARCH_MENU_CATEGORIES: readonly SearchMenuCategory[] = [
  "Actions",
  "Apps",
  "Files",
  "Folders",
  "Settings",
  "Search the web",
];

interface SearchAspectItem {
  id: string;
  title: string;
  subtitle?: string;
  searchCategory?: SearchMenuCategory;
  type:
    | "history"
    | "page"
    | "channel"
    | "news"
    | "setting"
    | "tool"
    | "setting-toggle"
    | "setting-action"
    | "note"
    | "gallery"
    | "web-search";
  logo?: string;
  startAppId?: string;
  suggestionCategory?: StartSearchSuggestionCategory;
  fileExt?: string;
  dragPayload?: SodiumDragPayload;
  keywords?: string;
  timestamp?: number;
  settingKey?: keyof SystemSettings;
  customToggle?: {
    checked: boolean;
    onToggle: () => void;
  };
  customAction?: {
    label: string;
    onAction: () => void;
  };
  externalUrl?: string;
  onSelect: () => void;
}

function getSearchItemCategory(item: SearchAspectItem): SearchMenuCategory {
  if (item.searchCategory) return item.searchCategory;
  if (item.type === "web-search") return "Search the web";
  if (item.suggestionCategory === "folder") return "Folders";
  if (
    item.suggestionCategory === "file" ||
    item.suggestionCategory === "image" ||
    item.type === "note" ||
    item.type === "gallery" ||
    item.type === "news"
  ) {
    return "Files";
  }
  if (item.type === "setting-action" || item.id.startsWith("action-")) {
    return "Actions";
  }
  if (item.type === "setting" || item.type === "setting-toggle") {
    return "Settings";
  }
  if (item.type === "history") {
    const sub = (item.subtitle || "").toLowerCase();
    if (sub.startsWith("folder")) return "Folders";
    if (
      sub.startsWith("file") ||
      sub.startsWith("image") ||
      sub.startsWith("note") ||
      sub.startsWith("photos")
    ) {
      return "Files";
    }
    if (
      sub.includes("setting") ||
      sub.includes("vive") ||
      sub.includes("insider") ||
      sub.includes("control center")
    ) {
      return "Settings";
    }
    if (sub.startsWith("find on ") || sub.includes("web")) {
      return "Search the web";
    }
    if (sub.includes("direct action")) {
      return "Actions";
    }
  }
  return "Apps";
}

interface PinnedAppDef {
  id: string;
  title: string;
  route: string;
  matchPrefixes: string[];
}

interface WindowsTaskbarProps {
  tabs: AppTab[];
  activeTabId: string;
  windowStates: Record<string, AppWindowState>;
  isDesktopRevealed?: boolean;
  isStartMenuOpen: boolean;
  onToggleStartMenu: () => void;
  onCloseStartMenu: () => void;
  isDirectCommandOpen: boolean;
  onToggleDirectCommand: () => void;
  onCloseDirectCommand: () => void;
  onTaskbarWindowClick: (tabId: string) => void;
  onFocusWindow?: (tabId: string) => void;
  onLaunchRoute: (route: string, state?: any) => void;
  onLaunchNewWindow: (route: string) => void;
  onCreateNewWindow: (route?: string) => void;
  onCloseWindow: (tabId: string) => void;
  onCloseAllWindows?: () => void;
  onMinimizeWindow: (tabId: string) => void;
  onToggleMaximizeWindow: (tabId: string) => void;
  onDuplicateWindow: (tabId: string) => void;
  onShowDesktop: () => void;
  onShutdownSystem?: () => void;
  onRestartSystem?: () => void;
  onSleepSystem?: () => void;
  onLockScreen?: () => void;
  virtualDesktops?: VirtualDesktop[];
  activeDesktopId?: string;
  onSwitchDesktop?: (desktopId: string) => void;
  onCreateDesktop?: () => string;
  onCloseDesktop?: (desktopId: string) => void;
  onRenameDesktop?: (desktopId: string, name: string) => void;
  onMoveWindowToDesktop?: (tabId: string, desktopId: string) => void;
  onTaskViewOpenChange?: (isOpen: boolean) => void;
  channels: Channel[];
  onSelectChannel: (channel: Channel) => void;
}

interface TaskbarClockProps {
  clockTextSizeClass: string;
  heightClass: string;
  isVertical?: boolean;
  isMobileTopBar?: boolean;
  ariaExpanded?: boolean;
  onClick: () => void;
}

const TaskbarClock: React.FC<TaskbarClockProps> = React.memo(
  ({
    clockTextSizeClass,
    heightClass,
    isVertical = false,
    isMobileTopBar = false,
    ariaExpanded,
    onClick,
  }) => {
    const [clockPrefs, setClockPrefs] = useState(() => loadOdionSettings());
    const [clockText, setClockText] = useState(() => {
      const parts = formatOsClockParts(loadOdionSettings());
      return {
        time: parts.time,
        date: parts.shortDate,
        compactDate: parts.compactDate,
        weekday: parts.weekdayShort,
        timeWithoutPeriod: parts.timeWithoutPeriod,
      };
    });

    useEffect(() => {
      const syncPrefs = () => {
        const next = loadOdionSettings();
        setClockPrefs(next);
        const parts = formatOsClockParts(next);
        setClockText({
          time: parts.time,
          date: parts.shortDate,
          compactDate: parts.compactDate,
          weekday: parts.weekdayShort,
          timeWithoutPeriod: parts.timeWithoutPeriod,
        });
      };
      window.addEventListener("sparkle:pc-settings-updated", syncPrefs);
      window.addEventListener("storage", syncPrefs);
      return () => {
        window.removeEventListener("sparkle:pc-settings-updated", syncPrefs);
        window.removeEventListener("storage", syncPrefs);
      };
    }, []);

    useEffect(() => {
      const updateClock = () => {
        const parts = formatOsClockParts(clockPrefs);
        setClockText((prev) =>
          prev.time === parts.time &&
          prev.date === parts.shortDate &&
          prev.compactDate === parts.compactDate &&
          prev.weekday === parts.weekdayShort &&
          prev.timeWithoutPeriod === parts.timeWithoutPeriod
            ? prev
            : {
                time: parts.time,
                date: parts.shortDate,
                compactDate: parts.compactDate,
                weekday: parts.weekdayShort,
                timeWithoutPeriod: parts.timeWithoutPeriod,
              },
        );
      };
      updateClock();
      const timer = setInterval(updateClock, clockPrefs.showSecondsInClock ? 1000 : 5000);
      return () => clearInterval(timer);
    }, [clockPrefs]);

    if (isMobileTopBar) {
      return (
        <button
          id="btn-taskbar-clock-tray"
          type="button"
          aria-expanded={ariaExpanded}
          onClick={onClick}
          className="taskbar-press-btn h-[28px] px-2.5 rounded-[7px] flex items-center gap-2 hover:bg-black/[0.06] dark:hover:bg-white/[0.09] transition-colors cursor-pointer border-none text-left shrink-0"
        >
          <span className="taskbar-press-icon inline-flex items-center gap-2">
            <span className="text-[12.5px] font-semibold tabular-nums leading-none">
              {clockText.time}
            </span>
            <span className="text-[11px] opacity-70 font-medium leading-none">
              {clockText.weekday}
            </span>
          </span>
        </button>
      );
    }

    if (isVertical) {
      return (
        <button
          id="btn-taskbar-clock-tray"
          type="button"
          aria-expanded={ariaExpanded}
          onClick={onClick}
          className="taskbar-press-btn w-full py-1 px-0.5 rounded-[5px] flex items-center justify-center hover:bg-black/[0.06] dark:hover:bg-white/[0.08] transition-colors cursor-pointer border-none text-center shrink-0"
        >
          <span className="taskbar-press-icon flex flex-col items-center justify-center leading-[1.15]">
            <span className="text-[10px] font-normal tabular-nums">
              {clockText.timeWithoutPeriod}
            </span>
            <span className="text-[9px] opacity-75 tabular-nums">{clockText.compactDate}</span>
          </span>
        </button>
      );
    }

    return (
      <button
        id="btn-taskbar-clock-tray"
        type="button"
        aria-expanded={ariaExpanded}
        onClick={onClick}
        className={`taskbar-press-btn ${heightClass} pl-2 pr-1 rounded-[5px] flex items-center justify-center hover:bg-black/[0.06] dark:hover:bg-white/[0.08] transition-colors cursor-pointer border-none text-right shrink-0`}
      >
        <span className="taskbar-press-icon flex flex-col items-end justify-center leading-[1.15]">
          <span className={`${clockTextSizeClass} font-normal tabular-nums`}>{clockText.time}</span>
          <span className={`${clockTextSizeClass} font-normal tabular-nums`}>{clockText.date}</span>
        </span>
      </button>
    );
  },
);

const ControlCenterWinUISlider: React.FC<{
  value: number;
  min: number;
  max: number;
  label: string;
  onChange: (nextValue: number) => void;
}> = ({ value, min, max, label, onChange }) => {
  const pct = max > min ? Math.max(0, Math.min(100, ((value - min) / (max - min)) * 100)) : 0;
  return (
    <div className="relative flex items-center flex-1 h-6">
      <div className="w-full h-[4px] rounded-full bg-black/15 dark:bg-white/25 overflow-hidden pointer-events-none">
        <div
          className="h-full rounded-full bg-[#0067b8] dark:bg-[#4cc2ff] transition-[width] duration-75"
          style={{ width: `${pct}%` }}
        />
      </div>
      <div
        aria-hidden="true"
        className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-[28px] h-[17px] rounded-full bg-white dark:bg-[#2b2f37] border border-black/20 dark:border-white/30 shadow-sm flex items-center justify-center pointer-events-none transition-[left] duration-75"
        style={{ left: `${pct}%` }}
      >
        <span className="w-[16px] h-[9px] rounded-full bg-[#0067b8] dark:bg-[#4cc2ff]" />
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

export const WindowsTaskbar: React.FC<WindowsTaskbarProps> = ({
  tabs,
  activeTabId,
  windowStates,
  isDesktopRevealed = true,
  isStartMenuOpen,
  onToggleStartMenu,
  onCloseStartMenu,
  isDirectCommandOpen,
  onToggleDirectCommand,
  onCloseDirectCommand,
  onTaskbarWindowClick,
  onFocusWindow,
  onLaunchRoute,
  onLaunchNewWindow,
  onCreateNewWindow,
  onCloseWindow,
  onCloseAllWindows,
  onMinimizeWindow,
  onToggleMaximizeWindow,
  onDuplicateWindow,
  onShowDesktop,
  onShutdownSystem,
  onRestartSystem,
  onSleepSystem,
  onLockScreen,
  virtualDesktops = [{ id: "desktop-1", name: "Desktop 1" }],
  activeDesktopId = "desktop-1",
  onSwitchDesktop,
  onCreateDesktop,
  onCloseDesktop,
  onRenameDesktop,
  onMoveWindowToDesktop,
  onTaskViewOpenChange,
  channels,
  onSelectChannel,
}) => {
  const { settings, updateSetting } = useSettings();
  const animateDock = !settings.reduceAllMotion && settings.animateDock !== false;
  const animateDockFlyouts = !settings.reduceAllMotion && settings.animateDockFlyouts !== false;
  const animateContextualMenus =
    !settings.reduceAllMotion && settings.animateContextualMenus !== false;
  const { notes, setActiveNoteId, isStickyVisible, toggleSticky, createNote } = useNotes();
  const taskMgrSnapshot = useTaskManagerStore();
  const authSession = useAuthSession();
  const controlCenterNotifications = useNotifications();
  const controlCenterProfile = useMemo(() => resolveAccountProfile(authSession), [authSession]);
  const controlCenterInitials = useMemo(() => {
    const parts = (controlCenterProfile.displayName || "User").trim().split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
    }
    return (parts[0]?.slice(0, 2) || "US").toUpperCase();
  }, [controlCenterProfile.displayName]);
  const isLightMode = settings.theme === "light";
  const isMobileMode = Boolean(settings.mobileMode);
  const isReimaginedDockbar = !isMobileMode && Boolean(settings.reimaginedDockbar);
  const taskbarScale = settings.taskbarScale || "default";
  const rawTaskbarLocation = settings.taskbarLocation || "bottom";
  const taskbarLocation = isMobileMode ? "bottom" : rawTaskbarLocation;
  const isVertical = !isMobileMode && (taskbarLocation === "left" || taskbarLocation === "right");
  const effectiveMenuBarHeight =
    isReimaginedDockbar && !settings.autoHideMenuBar ? REIMAGINED_TOP_BAR_HEIGHT_PX : 0;
  const fallbackDesktopId = virtualDesktops[0]?.id || "desktop-1";
  const desktopTabs = useMemo(
    () => tabs.filter((t) => (t.desktopId || fallbackDesktopId) === activeDesktopId),
    [tabs, fallbackDesktopId, activeDesktopId],
  );
  const hasMaximizedWindow = desktopTabs.some((t) => {
    const ws = windowStates[t.id];
    return Boolean(ws && ws.isMaximized && !ws.isMinimized);
  });
  const isFloating =
    !isMobileMode && (isReimaginedDockbar || (Boolean(settings.floatBar) && !hasMaximizedWindow));
  const taskbarThickness = isMobileMode
    ? MOBILE_TASKBAR_HEIGHT_PX
    : getTaskbarThicknessPx(taskbarScale, isFloating, taskbarLocation);
  const effectiveTaskbarBottom = isFloating ? FLOAT_BAR_BOTTOM_GAP_PX : 0;
  const reimaginedTopOffset =
    isReimaginedDockbar && taskbarLocation === "top" ? effectiveMenuBarHeight : 0;
  const flyoutBottomOffset = taskbarThickness + effectiveTaskbarBottom + reimaginedTopOffset + 8;
  const isLeftAligned =
    !isMobileMode && !isReimaginedDockbar && settings.taskbarAlignment === "left";
  const taskbarSearchStyle = settings.taskbarSearchStyle || "box";
  const showTaskbarSearch = taskbarSearchStyle !== "hide";
  const isSearchButtonMode =
    isMobileMode || isReimaginedDockbar || taskbarSearchStyle === "button" || isVertical;
  const showTaskView = settings.taskbarTaskView !== false;
  const widgetsStyle = settings.taskbarWidgetsStyle || "details";
  const showTaskbarWidgets = widgetsStyle !== "hide";
  const showWidgetsDetails = widgetsStyle === "details";
  const showDirectCommand = settings.taskbarDirectCommand !== false;

  // Widgets Dashboard state & synced city weather
  const [isWidgetsOpen, setIsWidgetsOpen] = useState(false);
  const [widgetsPrefs, setWidgetsPrefs] = useState(() => loadWidgetsPrefs());
  const [isDockTrashEmpty, setIsDockTrashEmpty] = useState<boolean>(
    () => loadRecycleTrash().length === 0,
  );
  const { data: liveCityWeather } = useCityWeather(widgetsPrefs.selectedCityId);
  const weatherHoverTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const syncTrashState = () => setIsDockTrashEmpty(loadRecycleTrash().length === 0);
    const onTrashStorage = (e: StorageEvent) => {
      if (!e.key || e.key === RECYCLE_TRASH_KEY) syncTrashState();
    };
    window.addEventListener(RECYCLE_TRASH_UPDATED_EVENT, syncTrashState);
    window.addEventListener("storage", onTrashStorage);
    return () => {
      window.removeEventListener(RECYCLE_TRASH_UPDATED_EVENT, syncTrashState);
      window.removeEventListener("storage", onTrashStorage);
    };
  }, []);

  useEffect(() => {
    const onPrefsChanged = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      if (detail) setWidgetsPrefs(detail);
      else setWidgetsPrefs(loadWidgetsPrefs());
    };
    window.addEventListener("sparkle:widgets-prefs-changed", onPrefsChanged);
    return () => window.removeEventListener("sparkle:widgets-prefs-changed", onPrefsChanged);
  }, []);

  useEffect(() => {
    const onOpenWidgetsBoard = () => {
      onCloseStartMenu();
      onCloseDirectCommand();
      setIsSearchOpen(false);
      setIsQuickSettingsOpen(false);
      setIsNotificationCenterOpen(false);
      setIsTrayOverflowOpen(false);
      setIsTaskViewOpen(false);
      setHoverTooltip(null);
      setIsWidgetsOpen(true);
    };
    window.addEventListener("sodium:open-widgets-board", onOpenWidgetsBoard);
    return () => window.removeEventListener("sodium:open-widgets-board", onOpenWidgetsBoard);
  }, [onCloseDirectCommand, onCloseStartMenu]);

  useEffect(() => {
    return () => {
      if (weatherHoverTimerRef.current) clearTimeout(weatherHoverTimerRef.current);
    };
  }, []);

  const activeCityWeather = useMemo(() => {
    const selected =
      CITY_WEATHER_DATA.find((city) => city.id === widgetsPrefs.selectedCityId) ||
      CITY_WEATHER_DATA.find((city) => city.id === "hanoi")!;
    return liveCityWeather ? { ...selected, ...liveCityWeather } : selected;
  }, [widgetsPrefs.selectedCityId, liveCityWeather]);

  const handleToggleWidgets = () => {
    onCloseStartMenu();
    onCloseDirectCommand();
    setIsSearchOpen(false);
    setIsQuickSettingsOpen(false);
    setIsNotificationCenterOpen(false);
    setIsTrayOverflowOpen(false);
    setIsTaskViewOpen(false);
    setHoverTooltip(null);
    setIsWidgetsOpen((prev) => !prev);
  };

  const handleWeatherMouseEnter = (e: React.MouseEvent<HTMLElement>) => {
    showTooltip("Widgets", e);
    if (widgetsPrefs.openOnHover && !isWidgetsOpen) {
      if (weatherHoverTimerRef.current) clearTimeout(weatherHoverTimerRef.current);
      weatherHoverTimerRef.current = setTimeout(() => {
        onCloseStartMenu();
        onCloseDirectCommand();
        setIsSearchOpen(false);
        setIsQuickSettingsOpen(false);
        setIsNotificationCenterOpen(false);
        setIsTrayOverflowOpen(false);
        setIsTaskViewOpen(false);
        setHoverTooltip(null);
        setIsWidgetsOpen(true);
      }, 300);
    }
  };

  const handleWeatherMouseLeave = () => {
    setHoverTooltip(null);
    if (weatherHoverTimerRef.current) {
      clearTimeout(weatherHoverTimerRef.current);
      weatherHoverTimerRef.current = null;
    }
  };

  const btnSizeClass = isFloating
    ? taskbarScale === "small"
      ? "w-[32px] h-[32px]"
      : taskbarScale === "large"
        ? "w-[44px] h-[44px]"
        : "w-[38px] h-[38px]"
    : taskbarScale === "small"
      ? "w-[34px] h-[34px]"
      : taskbarScale === "large"
        ? "w-[46px] h-[46px]"
        : "w-[40px] h-[40px]";
  const directCmdBtnSizeClass = isFloating
    ? taskbarScale === "small"
      ? "w-[28px] h-[32px]"
      : taskbarScale === "large"
        ? "w-[38px] h-[44px]"
        : "w-[34px] h-[38px]"
    : taskbarScale === "small"
      ? "w-[30px] h-[32px]"
      : taskbarScale === "large"
        ? "w-[40px] h-[44px]"
        : "w-[34px] h-[38px]";
  const startIconSizeClass =
    taskbarScale === "small"
      ? "w-[20px] h-[20px]"
      : taskbarScale === "large"
        ? "w-[28px] h-[28px]"
        : "w-[24px] h-[24px]";
  const directCommandIconSizeClass =
    taskbarScale === "small"
      ? "w-[19px] h-[19px]"
      : taskbarScale === "large"
        ? "w-[27px] h-[27px]"
        : "w-[23px] h-[23px]";
  const appIconSizeClass =
    taskbarScale === "small"
      ? "w-[23px] h-[23px]"
      : taskbarScale === "large"
        ? "w-[32px] h-[32px]"
        : "w-[27px] h-[27px]";
  const searchBoxHeightClass = isFloating
    ? taskbarScale === "small"
      ? "h-[28px]"
      : taskbarScale === "large"
        ? "h-[36px]"
        : "h-[32px]"
    : taskbarScale === "small"
      ? "h-[28px]"
      : taskbarScale === "large"
        ? "h-[36px]"
        : "h-[32px]";
  const clockTextSizeClass =
    taskbarScale === "small"
      ? "text-[10.5px]"
      : taskbarScale === "large"
        ? "text-[12.5px]"
        : "text-[11.5px]";

  // Search box & Suggested Search UI state
  const [searchQuery, setSearchQuery] = useState("");
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [showAllResults, setShowAllResults] = useState(false);
  const [isClearingHistory, setIsClearingHistory] = useState(false);
  const [searchSuggestionSeed, setSearchSuggestionSeed] = useState(0);
  const [showRecentHistory, setShowRecentHistory] = useState(false);
  const [searchCategoryFilter, setSearchCategoryFilter] = useState<SearchCategoryFilter>("All");
  const [isSearchFilterOpen, setIsSearchFilterOpen] = useState(false);
  const [searchFilterAnchorRect, setSearchFilterAnchorRect] = useState<{
    right: number;
    top: number;
  } | null>(null);
  const [galleryItems, setGalleryItems] = useState<GalleryMediaItem[]>(DEFAULT_GALLERY_ITEMS);
  const galleryDirtyRef = useRef(true);
  const prevSearchOpenRef = useRef(false);
  const searchBoxRef = useRef<HTMLDivElement>(null);
  const searchFlyoutRef = useRef<HTMLDivElement>(null);
  const searchFlyoutInputRef = useRef<HTMLInputElement>(null);
  const searchResultsInnerRef = useRef<HTMLDivElement>(null);
  const searchBottomBarRef = useRef<HTMLDivElement>(null);
  const searchFilterBtnRef = useRef<HTMLButtonElement>(null);
  const searchFilterMenuRef = useRef<HTMLDivElement>(null);
  const [searchResultsHeight, setSearchResultsHeight] = useState<number | null>(null);
  const [searchFlyoutTargetHeight, setSearchFlyoutTargetHeight] = useState<number | null>(null);
  const [searchMorphOrigin, setSearchMorphOrigin] = useState<{
    sourceWidth: number;
    sourceHeight: number;
    targetWidth: number;
    ts: number;
  } | null>(null);
  const searchMorphOriginRef = useRef<{
    sourceWidth: number;
    sourceHeight: number;
    targetWidth: number;
    ts: number;
  } | null>(null);
  const [isSearchMorphAnimating, setIsSearchMorphAnimating] = useState(false);

  useEffect(() => {
    if (isSearchOpen && !prevSearchOpenRef.current) {
      setSearchSuggestionSeed((s) => s + 1);
      setShowRecentHistory(false);
      setSearchCategoryFilter("All");
      setIsSearchFilterOpen(false);
    }
    if (!isSearchOpen) {
      setIsSearchFilterOpen(false);
      setIsSearchMorphAnimating(false);
      setSearchFlyoutTargetHeight(null);
    }
    prevSearchOpenRef.current = isSearchOpen;
  }, [isSearchOpen]);

  useEffect(() => {
    if (!isSearchFilterOpen) return;
    const updateAnchor = () => {
      const btn = searchFilterBtnRef.current;
      if (!btn) return;
      const rect = btn.getBoundingClientRect();
      setSearchFilterAnchorRect({ right: rect.right, top: rect.top });
    };
    updateAnchor();
    window.addEventListener("resize", updateAnchor);
    return () => window.removeEventListener("resize", updateAnchor);
  }, [isSearchFilterOpen]);

  useEffect(() => {
    const onFsUpdated = () => setSearchSuggestionSeed((s) => s + 1);
    window.addEventListener("sparkle:file-explorer-fs-updated", onFsUpdated);
    return () => window.removeEventListener("sparkle:file-explorer-fs-updated", onFsUpdated);
  }, []);

  useEffect(() => {
    const unsubscribe = galleryDB.subscribe(() => {
      galleryDirtyRef.current = true;
      if (isSearchOpen) {
        galleryDB
          .getAll()
          .then((items) => {
            galleryDirtyRef.current = false;
            setGalleryItems(items);
          })
          .catch(() => {});
      }
    });
    return () => unsubscribe();
  }, [isSearchOpen]);

  useEffect(() => {
    if (!isSearchOpen || !galleryDirtyRef.current) return;
    galleryDB
      .getAll()
      .then((items) => {
        galleryDirtyRef.current = false;
        setGalleryItems(items);
      })
      .catch(() => {});
  }, [isSearchOpen]);

  const formatRelativeTime = (timestamp?: number): string => {
    if (!timestamp) return "Just now";
    const elapsed = Math.max(0, Date.now() - timestamp);
    const seconds = Math.floor(elapsed / 1000);
    if (seconds < 60) return "Just now";
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes} minute${minutes > 1 ? "s" : ""} ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours} hour${hours > 1 ? "s" : ""} ago`;
    const days = Math.floor(hours / 24);
    if (days < 30) return `${days} day${days > 1 ? "s" : ""} ago`;
    const months = Math.floor(days / 30);
    if (months < 12) return `${months} month${months > 1 ? "s" : ""} ago`;
    const years = Math.floor(days / 365);
    return `${years} year${years > 1 ? "s" : ""} ago`;
  };

  const [searchHistory, setSearchHistory] = useState<SearchHistoryItem[]>(() => {
    try {
      const saved = localStorage.getItem("vone_search_history");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const now = Date.now();
          return parsed
            .map((item: any, idx: number) => {
              if (typeof item === "string") {
                return { query: item, timestamp: now - (idx + 1) * 300000 };
              }
              const rawSubtitle =
                item.subtitle === "Do action" || item.subtitle === "Switch page"
                  ? "Open"
                  : item.subtitle;
              return {
                query: item.query || item.title || "",
                type: item.type,
                logo: item.logo,
                startAppId: item.startAppId,
                subtitle: rawSubtitle,
                timestamp: item.timestamp || now - (idx + 1) * 300000,
              };
            })
            .filter((item: SearchHistoryItem) => Boolean(item.query.trim()));
        }
      }
    } catch {}
    return [];
  });

  const saveToHistory = (
    query: string,
    meta?: {
      type?: SearchAspectItem["type"];
      logo?: string;
      startAppId?: string;
      subtitle?: string;
      timestamp?: number;
    },
  ) => {
    if (settings.searchHistoryEnabled === false) return;
    const trimmed = query.trim();
    if (!trimmed) return;
    const now = Date.now();
    const cleanSubtitle =
      meta?.subtitle === "Do action" || meta?.subtitle === "Switch page" ? "Open" : meta?.subtitle;
    setSearchHistory((prev) => {
      const next = [
        {
          query: trimmed,
          type: meta?.type,
          logo: meta?.logo,
          startAppId: meta?.startAppId,
          subtitle: cleanSubtitle,
          timestamp: meta?.timestamp || now,
        },
        ...prev.filter((item) => item.query.toLowerCase() !== trimmed.toLowerCase()),
      ].slice(0, 20);
      try {
        localStorage.setItem("vone_search_history", JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  const removeFromHistory = (queryToRemove: string) => {
    setSearchHistory((prev) => {
      const next = prev.filter((item) => item.query.toLowerCase() !== queryToRemove.toLowerCase());
      try {
        localStorage.setItem("vone_search_history", JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  const clearAllHistory = () => {
    setSearchHistory([]);
    try {
      localStorage.setItem("vone_search_history", JSON.stringify([]));
    } catch {}
  };

  useEffect(() => {
    const handleCleared = () => {
      setSearchHistory([]);
    };
    const handleStorage = (e: StorageEvent) => {
      if (e.key !== "vone_search_history") return;
      try {
        const parsed = e.newValue ? JSON.parse(e.newValue) : [];
        setSearchHistory(Array.isArray(parsed) ? parsed : []);
      } catch {
        setSearchHistory([]);
      }
    };
    window.addEventListener("sparkle:search-history-cleared", handleCleared);
    window.addEventListener("storage", handleStorage);
    return () => {
      window.removeEventListener("sparkle:search-history-cleared", handleCleared);
      window.removeEventListener("storage", handleStorage);
    };
  }, []);

  // Taskbar popovers & Control Center quick state
  const [isQuickSettingsOpen, setIsQuickSettingsOpen] = useState(false);
  const [isNotificationCenterOpen, setIsNotificationCenterOpen] = useState(false);
  const [isCalendarCollapsed, setIsCalendarCollapsed] = useState(false);
  const [calendarMonthDate, setCalendarMonthDate] = useState<Date>(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [selectedCalendarDateKey, setSelectedCalendarDateKey] = useState<string>(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  });
  const [isCustomizingControls, setIsCustomizingControls] = useState(false);
  const [isQuickSettingsCollapsed, setIsQuickSettingsCollapsed] = useState(false);
  const [controlCenterIds, setControlCenterIds] = useState<ControlCenterItemId[]>(() =>
    readControlCenterLayout(),
  );
  const [controlCenterSizes, setControlCenterSizes] = useState<
    Partial<Record<ControlCenterItemId, ControlCenterItemSize>>
  >(() => readControlCenterSizes());
  const [pinnedTrayControlIds, setPinnedTrayControlIds] = useState<ControlCenterItemId[]>(() =>
    readPinnedTrayControlIds(),
  );
  const [draggedControlId, setDraggedControlId] = useState<ControlCenterItemId | null>(null);
  const draggedControlIdRef = useRef<ControlCenterItemId | null>(null);
  const lastMovedTargetRef = useRef<ControlCenterItemId | null>(null);
  const justDraggedControlRef = useRef(false);
  const [isTrayOverflowOpen, setIsTrayOverflowOpen] = useState(false);
  const [isTaskViewOpen, setIsTaskViewOpen] = useState(false);

  useEffect(() => {
    onTaskViewOpenChange?.(isTaskViewOpen);
  }, [isTaskViewOpen, onTaskViewOpenChange]);
  const [pcQuickState, setPcQuickState] = useState<PcQuickState>(() => readPcQuickState());
  const [odionQuickState, setOdionQuickState] = useState<OdionSettingsState>(() =>
    loadOdionSettings(),
  );
  const isMuted = pcQuickState.soundMuted;
  const volume = pcQuickState.soundVolume;

  useEffect(() => {
    if (!isQuickSettingsOpen) {
      setIsCustomizingControls(false);
      setDraggedControlId(null);
      draggedControlIdRef.current = null;
      lastMovedTargetRef.current = null;
      justDraggedControlRef.current = false;
      setControlContextMenu((prev) => (prev?.source === "control-center" ? null : prev));
    }
  }, [isQuickSettingsOpen]);

  const [calendarClockNow, setCalendarClockNow] = useState<Date>(() => new Date());

  useEffect(() => {
    if (!isNotificationCenterOpen) return;
    const now = new Date();
    setCalendarClockNow(now);
    setCalendarMonthDate(new Date(now.getFullYear(), now.getMonth(), 1));
    setSelectedCalendarDateKey(
      `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`,
    );
    const timer = window.setInterval(() => {
      setCalendarClockNow(new Date());
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isNotificationCenterOpen]);

  const calendarClockParts = useMemo(
    () => formatOsClockParts(odionQuickState, calendarClockNow),
    [odionQuickState, calendarClockNow],
  );

  const calendarGridData = useMemo(() => {
    const now = new Date();
    const todayKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
    const year = calendarMonthDate.getFullYear();
    const month = calendarMonthDate.getMonth();
    const firstWeekday = new Date(year, month, 1).getDay();
    const cells: Array<{ date: Date; day: number; isCurrentMonth: boolean; key: string }> = [];
    for (let i = 0; i < 42; i++) {
      const d = new Date(year, month, 1 - firstWeekday + i);
      const cellKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
      cells.push({
        date: d,
        day: d.getDate(),
        isCurrentMonth: d.getMonth() === month && d.getFullYear() === year,
        key: cellKey,
      });
    }
    return {
      today: now,
      todayKey,
      headerDateLabel: now.toLocaleDateString("en-US", {
        weekday: "long",
        month: "long",
        day: "numeric",
      }),
      monthYearLabel: calendarMonthDate.toLocaleDateString("en-US", {
        month: "long",
        year: "numeric",
      }),
      cells,
    };
  }, [calendarMonthDate]);

  const persistControlCenterIds = useCallback((next: ControlCenterItemId[]) => {
    setControlCenterIds(next);
    try {
      localStorage.setItem(CONTROL_CENTER_LAYOUT_KEY, JSON.stringify(next));
    } catch {}
  }, []);

  const moveControlIndex = useCallback(
    (fromIndex: number, toIndex: number) => {
      if (toIndex < 0 || toIndex >= controlCenterIds.length || fromIndex === toIndex) return;
      const next = [...controlCenterIds];
      const [moved] = next.splice(fromIndex, 1);
      if (!moved) return;
      next.splice(toIndex, 0, moved);
      persistControlCenterIds(next);
    },
    [controlCenterIds, persistControlCenterIds],
  );

  const moveControlById = useCallback((fromId: ControlCenterItemId, toId: ControlCenterItemId) => {
    if (fromId === toId) return;
    setControlCenterIds((prev) => {
      const fromIndex = prev.indexOf(fromId);
      const toIndex = prev.indexOf(toId);
      if (fromIndex < 0 || toIndex < 0 || fromIndex === toIndex) return prev;
      const next = [...prev];
      const [moved] = next.splice(fromIndex, 1);
      if (!moved) return prev;
      next.splice(toIndex, 0, moved);
      try {
        localStorage.setItem(CONTROL_CENTER_LAYOUT_KEY, JSON.stringify(next));
      } catch {}
      return next;
    });
  }, []);

  const removeControlId = useCallback(
    (id: ControlCenterItemId) => {
      persistControlCenterIds(controlCenterIds.filter((item) => item !== id));
    },
    [controlCenterIds, persistControlCenterIds],
  );

  const addControlId = useCallback(
    (id: ControlCenterItemId) => {
      if (controlCenterIds.includes(id)) return;
      persistControlCenterIds([...controlCenterIds, id]);
    },
    [controlCenterIds, persistControlCenterIds],
  );

  const setControlSize = useCallback((id: ControlCenterItemId, size: ControlCenterItemSize) => {
    setControlCenterSizes((prev) => {
      const next = { ...prev };
      if (size === "small") {
        delete next[id];
      } else {
        next[id] = size;
      }
      try {
        localStorage.setItem(CONTROL_CENTER_SIZES_KEY, JSON.stringify(next));
      } catch {}
      return next;
    });
  }, []);

  const resetControlLayout = useCallback(() => {
    persistControlCenterIds([...DEFAULT_CONTROL_CENTER_IDS]);
    setControlCenterSizes({});
    try {
      localStorage.removeItem(CONTROL_CENTER_SIZES_KEY);
    } catch {}
  }, [persistControlCenterIds]);

  useEffect(() => {
    const syncQuick = (e: Event) => {
      const detail = (e as CustomEvent<{ source?: string }>).detail;
      setOdionQuickState(loadOdionSettings());
      if (detail?.source === "quick-settings") return;
      setPcQuickState(readPcQuickState());
    };
    window.addEventListener("sparkle:pc-settings-updated", syncQuick);
    window.addEventListener("storage", syncQuick);
    return () => {
      window.removeEventListener("sparkle:pc-settings-updated", syncQuick);
      window.removeEventListener("storage", syncQuick);
    };
  }, []);

  const updatePcQuickState = useCallback(
    (patch: Partial<PcQuickState> & { powerMode?: string }) => {
      setPcQuickState((prev) => {
        const next: PcQuickState = {
          brightness: patch.brightness ?? prev.brightness,
          nightLight: patch.nightLight ?? prev.nightLight,
          airplaneMode: patch.airplaneMode ?? prev.airplaneMode,
          energySaver: patch.energySaver ?? prev.energySaver,
          nearbySharing: patch.nearbySharing ?? prev.nearbySharing,
          wifiEnabled: patch.wifiEnabled ?? prev.wifiEnabled,
          bluetoothEnabled: patch.bluetoothEnabled ?? prev.bluetoothEnabled,
          soundVolume: patch.soundVolume ?? prev.soundVolume,
          soundMuted: patch.soundMuted ?? prev.soundMuted,
        };
        try {
          const raw = localStorage.getItem(PC_SETTINGS_KEY);
          const existing = raw ? (JSON.parse(raw) as Record<string, unknown>) : {};
          const merged = { ...existing, ...patch };
          localStorage.setItem(PC_SETTINGS_KEY, JSON.stringify(merged));
          window.dispatchEvent(
            new CustomEvent("sparkle:pc-settings-updated", {
              detail: { source: "quick-settings" },
            }),
          );
        } catch {}
        return next;
      });
    },
    [],
  );

  // Hover tooltip
  const [hoverTooltip, setHoverTooltip] = useState<{
    label: string;
    left: number;
    top: number;
    scale?: number;
  } | null>(null);
  const hoverTooltipTargetRef = useRef<HTMLElement | null>(null);
  const hoverTooltipElRef = useRef<HTMLDivElement | null>(null);

  // Taskbar icon right-click menu & empty taskbar context menu
  const [taskMenu, setTaskMenu] = useState<{
    tabId?: string;
    route: string;
    title: string;
    x: number;
    y: number;
  } | null>(null);
  const [taskbarContextMenu, setTaskbarContextMenu] = useState<{
    x: number;
    y: number;
    source: "dockbar" | "menubar";
  } | null>(null);
  const [controlContextMenu, setControlContextMenu] = useState<{
    id: ControlCenterItemId;
    source: "control-center" | "tray";
    x: number;
    y: number;
  } | null>(null);

  const smartAutoHideTriggered =
    hasMaximizedWindow ||
    desktopTabs.some((tab) => {
      const state = windowStates[tab.id];
      if (!state || state.isMinimized) return false;
      const dockEdge = taskbarThickness;
      const overlapsDockEdge =
        taskbarLocation === "bottom"
          ? state.x < window.innerWidth &&
            state.x + state.width > 0 &&
            state.y + state.height > window.innerHeight - dockEdge
          : taskbarLocation === "top"
            ? state.x < window.innerWidth && state.x + state.width > 0 && state.y < dockEdge
            : taskbarLocation === "left"
              ? state.y < window.innerHeight && state.y + state.height > 0 && state.x < dockEdge
              : state.y < window.innerHeight &&
                state.y + state.height > 0 &&
                state.x + state.width > window.innerWidth - dockEdge;
      return overlapsDockEdge;
    });
  const isAutoHideEnabled =
    !isMobileMode &&
    Boolean(settings.autoHideTaskDock) &&
    (!settings.smartAutoHideTaskDock || smartAutoHideTriggered);
  const [isAutoHideRevealed, setIsAutoHideRevealed] = useState(false);
  const dockHideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const dockFooterRef = useRef<HTMLElement | null>(null);

  const isDockMagnificationEnabled = !isMobileMode && Boolean(settings.dockbarMagnification);
  const dockMagnificationMaxScale = Math.max(
    1.15,
    Math.min(2, Number(settings.dockbarMagnificationScale ?? 1.5)),
  );
  const dockClusterRef = useRef<HTMLDivElement | null>(null);
  const dockMagRafRef = useRef<number | null>(null);
  const dockMagPointerAxisRef = useRef<number | null>(null);

  const cancelDockHideTimer = useCallback(() => {
    if (dockHideTimerRef.current) {
      clearTimeout(dockHideTimerRef.current);
      dockHideTimerRef.current = null;
    }
  }, []);

  const revealAutoHideDock = useCallback(() => {
    cancelDockHideTimer();
    setIsAutoHideRevealed(true);
  }, [cancelDockHideTimer]);

  const scheduleAutoHideCollapse = useCallback(() => {
    cancelDockHideTimer();
    dockHideTimerRef.current = setTimeout(() => {
      dockHideTimerRef.current = null;
      setIsAutoHideRevealed(false);
    }, 220);
  }, [cancelDockHideTimer]);

  const handleDockPointerEnter = useCallback(() => {
    revealAutoHideDock();
  }, [revealAutoHideDock]);

  const handleDockPointerLeave = useCallback(() => {
    scheduleAutoHideCollapse();
  }, [scheduleAutoHideCollapse]);

  const handleEdgeTriggerEnter = useCallback(() => {
    revealAutoHideDock();
  }, [revealAutoHideDock]);

  const handleEdgeTriggerLeave = useCallback(() => {
    scheduleAutoHideCollapse();
  }, [scheduleAutoHideCollapse]);

  useEffect(() => {
    return () => {
      if (dockHideTimerRef.current) clearTimeout(dockHideTimerRef.current);
      if (dockMagRafRef.current !== null) cancelAnimationFrame(dockMagRafRef.current);
    };
  }, []);

  useEffect(() => {
    cancelDockHideTimer();
    setIsAutoHideRevealed(false);
  }, [isAutoHideEnabled, cancelDockHideTimer]);

  useEffect(() => {
    if (!isAutoHideEnabled || !isAutoHideRevealed) return;
    const handleDocMouseLeave = () => {
      scheduleAutoHideCollapse();
    };
    const handleWindowBlur = () => {
      cancelDockHideTimer();
      setIsAutoHideRevealed(false);
    };
    document.addEventListener("mouseleave", handleDocMouseLeave);
    window.addEventListener("blur", handleWindowBlur);
    return () => {
      document.removeEventListener("mouseleave", handleDocMouseLeave);
      window.removeEventListener("blur", handleWindowBlur);
    };
  }, [isAutoHideEnabled, isAutoHideRevealed, scheduleAutoHideCollapse, cancelDockHideTimer]);

  const isDockVisible =
    !isAutoHideEnabled ||
    isAutoHideRevealed ||
    isStartMenuOpen ||
    isSearchOpen ||
    isQuickSettingsOpen ||
    isNotificationCenterOpen ||
    isTrayOverflowOpen ||
    isTaskViewOpen ||
    isDirectCommandOpen ||
    isWidgetsOpen ||
    Boolean(taskMenu) ||
    Boolean(taskbarContextMenu) ||
    Boolean(controlContextMenu);
  const isBarVisible = isDesktopRevealed && isDockVisible;

  const computeDockMagScaleForAxis = useCallback(
    (item: HTMLElement, pointerAxis: number | null) => {
      if (!isDockMagnificationEnabled) return 1;
      const rect = item.getBoundingClientRect();
      const center = isVertical ? rect.top + rect.height / 2 : rect.left + rect.width / 2;
      const axis = pointerAxis ?? center;
      const radius = 128;
      const dist = Math.abs(axis - center);
      const ratio = Math.max(0, 1 - dist / radius);
      const bell = ratio > 0 ? Math.pow(Math.cos(((1 - ratio) * Math.PI) / 2), 2) : 0;
      return 1 + (dockMagnificationMaxScale - 1) * bell;
    },
    [isDockMagnificationEnabled, isVertical, dockMagnificationMaxScale],
  );

  const getDockTooltipLayout = useCallback(
    (baseLeft: number, baseTop: number, rawScale = 1) => {
      const effectiveIconScale = isDockMagnificationEnabled && rawScale > 1.005 ? rawScale : 1;
      const effectiveScale = effectiveIconScale > 1.005 ? 1 + (effectiveIconScale - 1) * 0.15 : 1;
      const baseSize = taskbarScale === "small" ? 34 : taskbarScale === "large" ? 46 : 40;
      const extraOffset =
        effectiveIconScale > 1.005 ? (effectiveIconScale - 1) * baseSize * 1.22 : 0;
      const edgePad = Math.round(48 * effectiveScale);
      const winWidth = typeof window !== "undefined" ? window.innerWidth : 1200;
      const winHeight = typeof window !== "undefined" ? window.innerHeight : 800;

      const bottom =
        taskbarLocation === "bottom"
          ? `${(flyoutBottomOffset + extraOffset).toFixed(1)}px`
          : undefined;
      const top =
        taskbarLocation === "top"
          ? `${(flyoutBottomOffset + extraOffset).toFixed(1)}px`
          : isVertical
            ? `${Math.max(effectiveMenuBarHeight + 24, Math.min(baseTop, winHeight - 32))}px`
            : undefined;
      const left =
        taskbarLocation === "left"
          ? `${(flyoutBottomOffset + extraOffset).toFixed(1)}px`
          : !isVertical
            ? `${Math.max(edgePad, Math.min(baseLeft, winWidth - edgePad))}px`
            : undefined;
      const right =
        taskbarLocation === "right"
          ? `${(flyoutBottomOffset + extraOffset).toFixed(1)}px`
          : undefined;
      const transformOrigin =
        taskbarLocation === "top"
          ? "top center"
          : taskbarLocation === "left"
            ? "left center"
            : taskbarLocation === "right"
              ? "right center"
              : "bottom center";
      const baseTranslate = isVertical ? "translateY(-50%)" : "translateX(-50%)";
      const transform =
        effectiveScale > 1.005
          ? `${baseTranslate} scale(${effectiveScale.toFixed(3)})`
          : baseTranslate;

      return {
        effectiveScale,
        bottom,
        top,
        left,
        right,
        transformOrigin,
        transform,
      };
    },
    [
      isDockMagnificationEnabled,
      taskbarScale,
      taskbarLocation,
      flyoutBottomOffset,
      isVertical,
      effectiveMenuBarHeight,
    ],
  );

  const resetDockMagnification = useCallback(() => {
    dockMagPointerAxisRef.current = null;
    if (dockMagRafRef.current !== null) {
      cancelAnimationFrame(dockMagRafRef.current);
      dockMagRafRef.current = null;
    }
    const cluster = dockClusterRef.current;
    if (!cluster) return;
    const items = cluster.querySelectorAll<HTMLElement>("[data-dock-mag-item='true']");
    items.forEach((item) => {
      item.style.marginLeft = "";
      item.style.marginRight = "";
      item.style.marginTop = "";
      item.style.marginBottom = "";
      item.style.zIndex = "";
      item.style.transition = "";
      item.removeAttribute("data-dock-mag-scale");
      const iconWrap = item.querySelector<HTMLElement>(".taskbar-press-icon") || item;
      iconWrap.style.transform = "";
      iconWrap.style.transformOrigin = "";
      iconWrap.style.transition = "";
      iconWrap.style.willChange = "";
    });
  }, []);

  const applyDockMagnificationFrame = useCallback(() => {
    dockMagRafRef.current = null;
    const cluster = dockClusterRef.current;
    const pointerAxis = dockMagPointerAxisRef.current;
    if (!cluster || pointerAxis === null || !isDockMagnificationEnabled) {
      resetDockMagnification();
      return;
    }

    const items = cluster.querySelectorAll<HTMLElement>("[data-dock-mag-item='true']");
    const radius = 128;
    const baseSize = taskbarScale === "small" ? 34 : taskbarScale === "large" ? 46 : 40;
    const maxScale = dockMagnificationMaxScale;
    const origin =
      taskbarLocation === "top"
        ? "top center"
        : taskbarLocation === "left"
          ? "left center"
          : taskbarLocation === "right"
            ? "right center"
            : "bottom center";

    items.forEach((item) => {
      const rect = item.getBoundingClientRect();
      const center = isVertical ? rect.top + rect.height / 2 : rect.left + rect.width / 2;
      const dist = Math.abs(pointerAxis - center);
      const ratio = Math.max(0, 1 - dist / radius);
      const bell = ratio > 0 ? Math.pow(Math.cos(((1 - ratio) * Math.PI) / 2), 2) : 0;
      const scale = 1 + (maxScale - 1) * bell;
      const lift = (scale - 1) * baseSize * 0.42;
      const sideGap = (scale - 1) * baseSize * 0.36;

      item.style.transition = "margin 95ms cubic-bezier(0.22, 1, 0.36, 1)";
      if (isVertical) {
        item.style.marginTop = sideGap > 0.25 ? `${sideGap.toFixed(1)}px` : "";
        item.style.marginBottom = sideGap > 0.25 ? `${sideGap.toFixed(1)}px` : "";
        item.style.marginLeft = "";
        item.style.marginRight = "";
      } else {
        item.style.marginLeft = sideGap > 0.25 ? `${sideGap.toFixed(1)}px` : "";
        item.style.marginRight = sideGap > 0.25 ? `${sideGap.toFixed(1)}px` : "";
        item.style.marginTop = "";
        item.style.marginBottom = "";
      }
      item.style.zIndex = scale > 1.02 ? String(Math.round(scale * 20)) : "";
      item.setAttribute("data-dock-mag-scale", scale.toFixed(3));

      const iconWrap = item.querySelector<HTMLElement>(".taskbar-press-icon") || item;
      iconWrap.style.transformOrigin = origin;
      iconWrap.style.willChange = "transform";
      iconWrap.style.transition = "transform 95ms cubic-bezier(0.22, 1, 0.36, 1)";

      if (scale <= 1.005) {
        iconWrap.style.transform = "";
      } else if (taskbarLocation === "top") {
        iconWrap.style.transform = `translateY(${lift.toFixed(1)}px) scale(${scale.toFixed(3)})`;
      } else if (taskbarLocation === "left") {
        iconWrap.style.transform = `translateX(${lift.toFixed(1)}px) scale(${scale.toFixed(3)})`;
      } else if (taskbarLocation === "right") {
        iconWrap.style.transform = `translateX(${(-lift).toFixed(1)}px) scale(${scale.toFixed(3)})`;
      } else {
        iconWrap.style.transform = `translateY(${(-lift).toFixed(1)}px) scale(${scale.toFixed(3)})`;
      }
    });

    const tooltipTarget = hoverTooltipTargetRef.current;
    const tooltipEl = hoverTooltipElRef.current;
    if (tooltipTarget && tooltipEl) {
      const targetScale = Number(tooltipTarget.getAttribute("data-dock-mag-scale")) || 1;
      const targetRect = tooltipTarget.getBoundingClientRect();
      const layout = getDockTooltipLayout(
        targetRect.left + targetRect.width / 2,
        targetRect.top + targetRect.height / 2,
        targetScale,
      );
      tooltipEl.setAttribute("data-tooltip-scale", layout.effectiveScale.toFixed(3));
      tooltipEl.style.transformOrigin = layout.transformOrigin;
      tooltipEl.style.transform = layout.transform;
      if (layout.bottom !== undefined) tooltipEl.style.bottom = layout.bottom;
      if (layout.top !== undefined) tooltipEl.style.top = layout.top;
      if (layout.left !== undefined) tooltipEl.style.left = layout.left;
      if (layout.right !== undefined) tooltipEl.style.right = layout.right;
    }
  }, [
    isDockMagnificationEnabled,
    dockMagnificationMaxScale,
    isVertical,
    taskbarLocation,
    taskbarScale,
    resetDockMagnification,
    getDockTooltipLayout,
  ]);

  const handleDockClusterPointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement> | React.MouseEvent<HTMLDivElement>) => {
      if (!isDockMagnificationEnabled) return;
      dockMagPointerAxisRef.current = isVertical ? e.clientY : e.clientX;
      if (dockMagRafRef.current === null) {
        dockMagRafRef.current = requestAnimationFrame(applyDockMagnificationFrame);
      }
    },
    [isDockMagnificationEnabled, isVertical, applyDockMagnificationFrame],
  );

  useEffect(() => {
    if (!isDockMagnificationEnabled || !isBarVisible) {
      resetDockMagnification();
    }
  }, [isDockMagnificationEnabled, isBarVisible, taskbarLocation, resetDockMagnification]);

  useEffect(() => {
    if (!hoverTooltip) {
      hoverTooltipTargetRef.current = null;
    }
  }, [hoverTooltip]);

  const togglePinControlToTray = useCallback((id: ControlCenterItemId) => {
    setPinnedTrayControlIds((prev) => {
      const next = prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id];
      try {
        localStorage.setItem(CONTROL_CENTER_PINNED_TRAY_KEY, JSON.stringify(next));
      } catch {}
      return next;
    });
  }, []);

  const quickSettingsRef = useRef<HTMLDivElement>(null);
  const notificationCenterRef = useRef<HTMLDivElement>(null);
  const trayOverflowRef = useRef<HTMLDivElement>(null);
  const taskViewRef = useRef<HTMLDivElement>(null);
  const taskMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (target.closest("[data-windows-context-menu]")) return;
      if (
        isSearchFilterOpen &&
        searchFilterMenuRef.current &&
        !searchFilterMenuRef.current.contains(target) &&
        (!searchFilterBtnRef.current || !searchFilterBtnRef.current.contains(target))
      ) {
        setIsSearchFilterOpen(false);
      }
      if (target.closest("[data-search-filter-menu]")) return;
      if (
        isSearchOpen &&
        (!searchBoxRef.current || !searchBoxRef.current.contains(target)) &&
        !target.closest("#windows-taskbar-search-btn") &&
        !target.closest("#btn-topbar-search-tool") &&
        !target.closest("#btn-topbar-center-search") &&
        (!searchFlyoutRef.current || !searchFlyoutRef.current.contains(target))
      ) {
        setIsSearchOpen(false);
        setShowAllResults(false);
      }
      if (
        isQuickSettingsOpen &&
        quickSettingsRef.current &&
        !quickSettingsRef.current.contains(target) &&
        !target.closest("#btn-taskbar-quick-settings")
      ) {
        setIsQuickSettingsOpen(false);
      }
      if (
        isNotificationCenterOpen &&
        notificationCenterRef.current &&
        !notificationCenterRef.current.contains(target) &&
        !target.closest("#btn-taskbar-clock-tray")
      ) {
        setIsNotificationCenterOpen(false);
      }
      if (
        isTrayOverflowOpen &&
        trayOverflowRef.current &&
        !trayOverflowRef.current.contains(target) &&
        !target.closest("#btn-taskbar-tray-overflow")
      ) {
        setIsTrayOverflowOpen(false);
      }
      if (
        isTaskViewOpen &&
        taskViewRef.current &&
        !taskViewRef.current.contains(target) &&
        !target.closest("#windows-taskbar-taskview-overlay") &&
        !target.closest("#btn-taskbar-taskview")
      ) {
        setIsTaskViewOpen(false);
      }
      if (taskMenu && taskMenuRef.current && !taskMenuRef.current.contains(target)) {
        setTaskMenu(null);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (isSearchFilterOpen) {
          setIsSearchFilterOpen(false);
          return;
        }
        setIsSearchOpen(false);
        setShowAllResults(false);
        setIsQuickSettingsOpen(false);
        setIsNotificationCenterOpen(false);
        setIsTrayOverflowOpen(false);
        setIsTaskViewOpen(false);
        setTaskMenu(null);
        setControlContextMenu(null);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    window.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      window.removeEventListener("keydown", handleKey);
    };
  }, [
    isSearchOpen,
    isSearchFilterOpen,
    isQuickSettingsOpen,
    isNotificationCenterOpen,
    isTrayOverflowOpen,
    isTaskViewOpen,
    taskMenu,
  ]);

  // Listen to Start Menu -> Search Menu morph hints & vplay:focus-topbar-search shortcut
  useEffect(() => {
    const computeMorphOrigin = (
      sourceRect?: {
        width?: number;
        height?: number;
      } | null,
    ) => {
      const vw = typeof window !== "undefined" ? window.innerWidth : 1280;
      const vh = typeof window !== "undefined" ? window.innerHeight : 800;
      const maxW = Math.max(280, vw - 24);
      const maxH = isMobileMode
        ? Math.max(320, vh - (MOBILE_TOP_BAR_HEIGHT_PX + MOBILE_TASKBAR_HEIGHT_PX + 16))
        : Math.max(320, vh - 80);
      const targetWidth = Math.min(isMobileMode ? 440 : 396, maxW);
      const sourceWidth =
        sourceRect?.width && sourceRect.width > 0
          ? Math.min(sourceRect.width, maxW)
          : Math.min(isMobileMode ? 396 : 580, maxW);
      const sourceHeight =
        sourceRect?.height && sourceRect.height > 0
          ? Math.min(sourceRect.height, maxH)
          : Math.min(540, maxH);
      return {
        sourceWidth,
        sourceHeight,
        targetWidth,
        ts: Date.now(),
      };
    };

    const onStartMorph = (e: Event) => {
      const detail = (
        e as CustomEvent<{
          fromStartMenu?: boolean;
          sourceRect?: { width?: number; height?: number } | null;
        }>
      ).detail;
      if (!detail?.fromStartMenu) return;
      const morphPayload = computeMorphOrigin(detail.sourceRect);
      searchMorphOriginRef.current = morphPayload;
      setSearchMorphOrigin(morphPayload);
      setIsSearchMorphAnimating(true);
    };

    const onFocusSearch = (e: Event) => {
      const detail = (
        e as CustomEvent<{
          fromStartMenu?: boolean;
          sourceRect?: { width?: number; height?: number } | null;
        }>
      ).detail;
      if (detail?.fromStartMenu) {
        const morphPayload = computeMorphOrigin(detail.sourceRect);
        searchMorphOriginRef.current = morphPayload;
        setSearchMorphOrigin(morphPayload);
        setIsSearchMorphAnimating(true);
      } else if (
        !searchMorphOriginRef.current ||
        Date.now() - searchMorphOriginRef.current.ts > 200
      ) {
        searchMorphOriginRef.current = null;
        setSearchMorphOrigin(null);
        setIsSearchMorphAnimating(false);
      }
      onCloseStartMenu();
      onCloseDirectCommand();
      setIsQuickSettingsOpen(false);
      setIsNotificationCenterOpen(false);
      setIsTrayOverflowOpen(false);
      setIsTaskViewOpen(false);
      setIsWidgetsOpen(false);
      setIsSearchOpen(true);
      setTimeout(() => {
        searchFlyoutInputRef.current?.focus({ preventScroll: true });
      }, 60);
    };
    window.addEventListener("sparkle:start-to-search-morph", onStartMorph);
    window.addEventListener("vplay:focus-topbar-search", onFocusSearch);
    return () => {
      window.removeEventListener("sparkle:start-to-search-morph", onStartMorph);
      window.removeEventListener("vplay:focus-topbar-search", onFocusSearch);
    };
  }, [isMobileMode, onCloseDirectCommand, onCloseStartMenu, taskbarLocation]);

  useEffect(() => {
    if (!isSearchOpen) return;
    const t = setTimeout(() => {
      searchFlyoutInputRef.current?.focus({ preventScroll: true });
    }, 50);
    return () => clearTimeout(t);
  }, [isSearchOpen]);

  // Pinned taskbar apps (File Explorer and Watch by default), editable via right-click
  const { taskbarPins, startUnpinned } = usePinState();
  const uninstalledAppIds = useUninstalledAppIds();
  const pinnedApps: PinnedAppDef[] = useMemo(
    () =>
      taskbarPins
        .filter((pin) => {
          const matchedApp = findStartAppForRoute(pin.route);
          return !matchedApp || !isAppUninstalled(matchedApp.id, uninstalledAppIds);
        })
        .map((pin) => ({
          id: taskbarPinId(pin.route),
          title: pin.title,
          route: pin.route,
          matchPrefixes: [pin.route],
        })),
    [taskbarPins, uninstalledAppIds],
  );

  const routeMatchesPinned = (route: string, pinned: PinnedAppDef) => {
    const base = route.split("?")[0];
    return pinned.matchPrefixes.some((p) =>
      p === "/" ? base === "/" : base === p || base.startsWith(`${p}/`),
    );
  };

  // Build extra open tabs that aren't in pinnedApps
  const extraOpenTabs = useMemo(() => {
    return desktopTabs.filter((t) => !pinnedApps.some((p) => routeMatchesPinned(t.route, p)));
  }, [desktopTabs, pinnedApps]);

  // Unified draggable taskbar app slots (pinned + extra open tabs) persisted in localStorage
  const TASKBAR_ORDER_KEY = "sparkle_taskbar_order_v1";
  const [taskbarOrder, setTaskbarOrder] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(TASKBAR_ORDER_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {}
    return [];
  });
  const [draggedSlotKey, setDraggedSlotKey] = useState<string | null>(null);
  const [taskbarDropTarget, setTaskbarDropTarget] = useState<{
    key: string;
    side: "before" | "after";
  } | null>(null);

  type TaskbarSlot =
    | { key: string; kind: "pinned"; pinned: PinnedAppDef; matchingTabs: AppTab[] }
    | { key: string; kind: "tab"; tab: AppTab };

  const orderedTaskbarSlots: TaskbarSlot[] = useMemo(() => {
    const slotMap = new Map<string, TaskbarSlot>();
    const defaultKeys: string[] = [];

    pinnedApps.forEach((pinned) => {
      const key = `pin:${pinned.id}`;
      defaultKeys.push(key);
      slotMap.set(key, {
        key,
        kind: "pinned",
        pinned,
        matchingTabs: desktopTabs.filter((t) => routeMatchesPinned(t.route, pinned)),
      });
    });

    extraOpenTabs.forEach((tab) => {
      const key = `tab:${tab.id}`;
      defaultKeys.push(key);
      slotMap.set(key, {
        key,
        kind: "tab",
        tab,
      });
    });

    const orderedKeys: string[] = [];
    const used = new Set<string>();

    taskbarOrder.forEach((k) => {
      if (slotMap.has(k) && !used.has(k)) {
        used.add(k);
        orderedKeys.push(k);
      }
    });

    defaultKeys.forEach((k) => {
      if (!used.has(k)) {
        used.add(k);
        orderedKeys.push(k);
      }
    });

    return orderedKeys.map((k) => slotMap.get(k)!);
  }, [pinnedApps, extraOpenTabs, desktopTabs, taskbarOrder]);

  const handleTaskbarSlotDrop = (targetKey: string, side: "before" | "after") => {
    if (!draggedSlotKey || draggedSlotKey === targetKey) return;
    const keys = orderedTaskbarSlots.map((s) => s.key);
    const filtered = keys.filter((k) => k !== draggedSlotKey);
    const destIdx = filtered.indexOf(targetKey);
    if (destIdx === -1) return;
    filtered.splice(side === "after" ? destIdx + 1 : destIdx, 0, draggedSlotKey);
    setTaskbarOrder(filtered);
    try {
      localStorage.setItem(TASKBAR_ORDER_KEY, JSON.stringify(filtered));
    } catch {}
  };

  const taskbarLayoutTransition = !animateDock
    ? { duration: 0 }
    : { type: "spring" as const, stiffness: 460, damping: 34, mass: 0.85 };

  const TASKBAR_BOUNCE_DURATION_SEC = 0.85;
  const TASKBAR_BOUNCE_TIMEOUT_MS = 920;
  const taskbarBounceKeyframes = {
    y: [0, -11, 2, -4, 0],
    scale: [1, 1.06, 0.98, 1.02, 1],
  };
  const taskbarBounceTransition = {
    duration: TASKBAR_BOUNCE_DURATION_SEC,
    times: [0, 0.32, 0.64, 0.84, 1],
    ease: "easeInOut" as const,
  };

  // Track newly opened app tabs to trigger an upward bounce animation on their taskbar icon
  const prevTabIdsRef = useRef<Set<string> | null>(null);
  const [bouncingKeys, setBouncingKeys] = useState<Record<string, boolean>>({});
  const bounceTimersRef = useRef<Record<string, ReturnType<typeof setTimeout>>>({});

  const triggerBounceForKey = useCallback((key: string) => {
    setBouncingKeys((prev) => ({ ...prev, [key]: true }));
    if (bounceTimersRef.current[key]) {
      clearTimeout(bounceTimersRef.current[key]);
    }
    bounceTimersRef.current[key] = setTimeout(() => {
      setBouncingKeys((prev) => {
        if (!prev[key]) return prev;
        const next = { ...prev };
        delete next[key];
        return next;
      });
      delete bounceTimersRef.current[key];
    }, TASKBAR_BOUNCE_TIMEOUT_MS);
  }, []);

  useEffect(() => {
    const timers = bounceTimersRef.current;
    return () => {
      Object.values(timers).forEach((t) => clearTimeout(t));
    };
  }, []);

  useEffect(() => {
    const currentIds = new Set(desktopTabs.map((t) => t.id));
    if (prevTabIdsRef.current === null) {
      prevTabIdsRef.current = currentIds;
      return;
    }
    desktopTabs.forEach((tab) => {
      if (!prevTabIdsRef.current!.has(tab.id)) {
        const matchedPinned = pinnedApps.find((p) => routeMatchesPinned(tab.route, p));
        if (matchedPinned) {
          const matchedForPin = desktopTabs.filter((t) =>
            routeMatchesPinned(t.route, matchedPinned),
          );
          const key =
            matchedForPin.length > 1 && matchedForPin[0]?.id !== tab.id
              ? `tab:${tab.id}`
              : `pin:${matchedPinned.id}`;
          triggerBounceForKey(key);
        } else {
          triggerBounceForKey(`tab:${tab.id}`);
        }
      }
    });
    prevTabIdsRef.current = currentIds;
  }, [desktopTabs, pinnedApps, triggerBounceForKey]);

  const executePowerAction = useCallback(
    (action: "shutdown" | "restart" | "lock") => {
      setIsSearchOpen(false);
      setIsSearchFilterOpen(false);
      setShowAllResults(false);
      setSearchQuery("");
      if (action === "shutdown") {
        if (onShutdownSystem) {
          onShutdownSystem();
        } else {
          window.dispatchEvent(new CustomEvent("vplay:power-action", { detail: { action } }));
        }
      } else if (action === "restart") {
        if (onRestartSystem) {
          onRestartSystem();
        } else {
          window.dispatchEvent(new CustomEvent("vplay:power-action", { detail: { action } }));
        }
      } else {
        if (onLockScreen) {
          onLockScreen();
        } else {
          window.dispatchEvent(new CustomEvent("vplay:power-action", { detail: { action } }));
        }
      }
    },
    [onShutdownSystem, onRestartSystem, onLockScreen],
  );

  // Pre-configured App Aspects matching TopBar Search UI
  const appAspects = useMemo(() => {
    const aspects: SearchAspectItem[] = [
      {
        id: "page-watch",
        title: "TV",
        subtitle: "Open",
        startAppId: "app-watch",
        keywords: "live tv xem truyền hình trực tuyến watch",
        type: "page",
        onSelect: () => onLaunchRoute("/live-tv"),
      },
      {
        id: "page-channels",
        title: "Channels",
        subtitle: "Open",
        startAppId: "app-channels",
        keywords: "danh sách kênh channels channel directory",
        type: "page",
        onSelect: () => onLaunchRoute("/channels"),
      },
      {
        id: "page-favs",
        title: "Favorites",
        subtitle: "Open",
        startAppId: "app-favorites",
        keywords: "kênh yêu thích favorites favs",
        type: "page",
        onSelect: () => onLaunchRoute("/favorites"),
      },
      {
        id: "page-craftmine",
        title: "Craftmine",
        subtitle: "Open",
        startAppId: "app-craftmine",
        keywords: "minecraft preview web game",
        type: "page",
        onSelect: () => onLaunchRoute("/craftmine"),
      },
      {
        id: "page-photopea",
        title: "Photopea",
        subtitle: "Open",
        startAppId: "app-photopea",
        keywords: "photopea photoshop chỉnh sửa ảnh biên tập ảnh psd photo editor web app",
        type: "page",
        onSelect: () => onLaunchRoute("/photopea"),
      },
      {
        id: "page-vtvgo",
        title: "VTVgo",
        subtitle: "Open",
        startAppId: "app-vtvgo",
        keywords: "vtvgo vtv go tv truyền hình trực tuyến live tv vietnam vtv1 vtv2 vtv3",
        type: "page",
        onSelect: () => onLaunchRoute("/vtvgo"),
      },
      {
        id: "page-wikipedia",
        title: "Wikipedia",
        subtitle: "Open",
        startAppId: "app-wikipedia",
        keywords: "wikipedia wiki bách khoa toàn thư tiếng việt vi.wikipedia tra cứu kiến thức",
        type: "page",
        onSelect: () => onLaunchRoute("/wikipedia"),
      },
      {
        id: "page-photos",
        title: "Photos",
        subtitle: "Open",
        startAppId: "app-photos",
        keywords: "photos winui 3 pictures videos albums memories import onedrive icloud anh",
        type: "page",
        onSelect: () => onLaunchRoute("/photos"),
      },
      {
        id: "page-draws",
        title: "Ink Canvas",
        subtitle: "Open",
        startAppId: "app-draws",
        keywords: "ink canvas draws paint vẽ hội họa bút cọ sketch ms paint canvas",
        type: "page",
        onSelect: () => onLaunchRoute("/draws"),
      },
      {
        id: "page-camera",
        title: "Camera",
        subtitle: "Open",
        startAppId: "app-camera",
        keywords: "camera máy ảnh chụp ảnh camera rolls webcam snapshot photo insider",
        type: "page",
        onSelect: () => onLaunchRoute("/camera"),
      },
      {
        id: "page-calculator",
        title: "Calculator",
        subtitle: "Open",
        startAppId: "app-calculator",
        keywords: "calculator calc máy tính standard scientific math tính toán",
        type: "page",
        onSelect: () => onLaunchRoute("/calculator"),
      },
      {
        id: "page-weather",
        title: "Weather",
        subtitle: "Open",
        startAppId: "app-weather",
        keywords: "weather forecast thời tiết dự báo nhiệt độ mưa gió fluentweather",
        type: "page",
        onSelect: () => onLaunchRoute("/weather"),
      },
      {
        id: "page-clock",
        title: "Calendar and Clock",
        subtitle: "Open",
        startAppId: "app-clock",
        keywords:
          "calendar clock alarm timer stopwatch world clock focus sessions reminders events dong ho lich nhac nho su kien",
        type: "page",
        onSelect: () => onLaunchRoute("/clock"),
      },
      {
        id: "page-sound-memos",
        title: "Sound Memos",
        subtitle: "Open",
        startAppId: "app-sound-memos",
        keywords:
          "sound memos sound recorder voice memo audio record microphone wav mic ghi am am thanh",
        type: "page",
        onSelect: () => onLaunchRoute("/sound-memos"),
      },
      {
        id: "page-file-explorer",
        title: "Searcher",
        subtitle: "Open",
        startAppId: "app-flower",
        keywords:
          "searcher flower new finder flow explorer file explorer files folders drives documents downloads pictures explorer tep tin thu muc",
        type: "page",
        onSelect: () => onLaunchRoute("/flower"),
      },
      {
        id: "page-notepad",
        title: "Notes",
        subtitle: "Open",
        startAppId: "app-notepad",
        keywords: "slateboard notepad text editor markdown plain text ghi chu winui 3",
        type: "page",
        onSelect: () => onLaunchRoute("/notepad"),
      },
      {
        id: "page-html-writer",
        title: "HTML Playground",
        subtitle: "Open",
        startAppId: "app-html-writer",
        keywords: "html writer code editor css js preview winui 3 viet chay html",
        type: "page",
        onSelect: () => onLaunchRoute("/html-writer"),
      },
      {
        id: "page-project-odion",
        title: "System Preferences",
        subtitle: "Open",
        startAppId: "app-system-settings",
        keywords:
          "system preferences settings macos appearance liquid glass cài đặt hệ thống windows 11 system bluetooth network personalization",
        type: "page",
        onSelect: () => onLaunchRoute("/system-settings"),
      },
      {
        id: "page-screensight",
        title: "Screensight",
        subtitle: "Open",
        startAppId: "app-screensight",
        keywords: "screensight text detector ocr scan copy find on screen click to do",
        type: "page",
        onSelect: () => onLaunchRoute("/screensight"),
      },
      {
        id: "page-task-manager",
        title: "Activity Monitor",
        subtitle: "Open",
        startAppId: "app-activity-monitor",
        keywords:
          "activity monitor task monitor task manager taskmgr processes performance app history startup apps users details services cpu memory disk network gpu",
        type: "page",
        onSelect: () => onLaunchRoute("/activity-monitor"),
      },
      {
        id: "page-feedback",
        title: "Feedback",
        subtitle: "Open",
        startAppId: "app-feedback",
        keywords: "feedback bug report suggestion gop y bao loi",
        type: "page",
        onSelect: () => onLaunchRoute("/feedback"),
      },
      {
        id: "flag-theme-toggle",
        title: "Day / Night Mode",
        subtitle: "System Setting",
        keywords: "day night dark light mode theme sáng tối giao diện ban đêm ban ngày",
        type: "setting-toggle",
        customToggle: {
          checked: settings.theme === "light",
          onToggle: () => updateSetting("theme", settings.theme === "light" ? "dark" : "light"),
        },
        onSelect: () => onLaunchRoute("/project-odion"),
      },
      {
        id: "flag-mobile-mode",
        title: "Mobile mode",
        subtitle: "Control Center",
        keywords: "mobile mode phone touch ui responsive tablet taskbar clock",
        type: "setting-toggle",
        settingKey: "mobileMode",
        onSelect: () => updateSetting("mobileMode", !settings.mobileMode),
      },
      {
        id: "flag-float-bar",
        title: "FloatBar (Vive)",
        subtitle: "Vive Feature",
        keywords: "floatbar float bar floating taskbar rounded corners maximized vive velocity",
        type: "setting-toggle",
        settingKey: "floatBar",
        onSelect: () => onLaunchRoute("/project-odion"),
      },
      {
        id: "flag-dockbar-magnification",
        title: "Dockbar magnification",
        subtitle: "Personalization · Dockbar",
        searchCategory: "Actions",
        keywords:
          "dockbar magnification magnify magnifying zoom scale dock icons hover animation personalization",
        type: "setting-toggle",
        settingKey: "dockbarMagnification",
        onSelect: () => onLaunchRoute("/project-odion", { appSection: "personalization" }),
      },
      {
        id: "flag-natural-language-search-index",
        title: "Natural Language Searching (Vive)",
        subtitle: "Vive Feature",
        keywords:
          "natural language searching naturallanguagesearchindex natural language search index intent queries vive velocity",
        type: "setting-toggle",
        settingKey: "naturalLanguageSearchIndex",
        onSelect: () => onLaunchRoute("/project-odion"),
      },
      {
        id: "flag-dynamic-search-previews",
        title: "Dynamic Search Previews (Vive)",
        subtitle: "Vive Feature",
        keywords:
          "dynamic search previews dynamicsearchpreviews weather cards inline controls vive velocity",
        type: "setting-toggle",
        settingKey: "dynamicSearchPreviews",
        onSelect: () => onLaunchRoute("/project-odion"),
      },
      {
        id: "flag-framed-icons",
        title: "Framed Icons (Vive)",
        subtitle: "Vive Feature",
        keywords: "framed icons framedicons macos ios squircle icon frame size vive velocity",
        type: "setting-toggle",
        settingKey: "framedIcons",
        onSelect: () => onLaunchRoute("/project-odion"),
      },
      {
        id: "flag-liquid-glass",
        title: "Liquid Glass (Vive)",
        subtitle: "Vive Feature",
        keywords:
          "liquid glass liquidglass pill button shiny outline glassmorphism hover bounce vive velocity",
        type: "setting-toggle",
        settingKey: "liquidGlass",
        onSelect: () => onLaunchRoute("/project-odion"),
      },
      {
        id: "tool-direct-command",
        title: "Console Direct",
        subtitle: "Command Prompt / Terminal",
        startAppId: "app-console-direct",
        keywords: "console direct direct command cmd terminal prompt cli zsh vivetool sodiumos",
        type: "tool",
        logo: "/assets/aistudio/direct_command_6240d59d.png",
        onSelect: () => onLaunchRoute("/console-direct"),
      },
      {
        id: "tool-sodver",
        title: "About Sodium",
        subtitle: "Run command · sodver",
        startAppId: "app-sodver",
        keywords: "sodver winver about sodium version os build 27004 system info",
        type: "tool",
        onSelect: () => onLaunchRoute("/sodver"),
      },
      {
        id: "flag-spatial-glass",
        title: "Spatial Glass & Blur (Acrylic)",
        subtitle: "System Setting",
        keywords: "settings spatial glass acrylic blur kính mờ hiệu ứng mờ",
        type: "setting-toggle",
        settingKey: "spatialGlass",
        onSelect: () => onLaunchRoute("/project-odion"),
      },
      {
        id: "flag-super-dark",
        title: "Super Dark Mode (OLED Black)",
        subtitle: "System Setting",
        keywords: "settings super dark mode oled black đen hoàn toàn",
        type: "setting-toggle",
        settingKey: "superDarkMode",
        onSelect: () => onLaunchRoute("/project-odion"),
      },
      {
        id: "action-toggle-sticky-widget",
        title: "Sticky Note Widget",
        subtitle: "Direct Action",
        keywords: "sticky note stickies ghi chú dán mở stickies",
        type: "setting-toggle",
        customToggle: {
          checked: isStickyVisible,
          onToggle: () => toggleSticky(),
        },
        onSelect: () => onLaunchRoute("/notepad"),
      },
      {
        id: "action-create-new-note",
        title: "Tạo ghi chú mới (Create Note)",
        subtitle: "Direct Action",
        keywords: "tạo ghi chú mới create note new note notion apple notes",
        type: "setting-action",
        customAction: {
          label: "+ Tạo note",
          onAction: () => {
            createNote("Ghi chú mới", "<p></p>");
            onLaunchRoute("/notepad");
            setIsSearchOpen(false);
          },
        },
        onSelect: () => {
          createNote("Ghi chú mới", "<p></p>");
          onLaunchRoute("/notepad");
        },
      },
      {
        id: "flag-native-keyboard",
        title: "Touch keyboard",
        subtitle: "Insider Flags",
        keywords:
          "insider flags experimental touch keyboard native keyboard on-screen keyboard bàn phím cảm ứng",
        type: "setting-toggle",
        settingKey: "nativeKeyboard",
        onSelect: () => onLaunchRoute("/test"),
      },
      {
        id: "flag-fluent-icons",
        title: "Fluent icons (3D)",
        subtitle: "Insider Flags",
        keywords: "insider flags experimental fluent icons 3d icon biểu tượng",
        type: "setting-toggle",
        settingKey: "fluentIcons",
        onSelect: () => onLaunchRoute("/test"),
      },
      {
        id: "flag-developer-mode",
        title: "Developer Mode",
        subtitle: "Insider Flags",
        keywords: "developer mode chế độ nhà phát triển debug",
        type: "setting-toggle",
        settingKey: "developerMode",
        onSelect: () => onLaunchRoute("/test"),
      },
      {
        id: "tool-discord",
        title: "Discord Community",
        subtitle: "Open",
        startAppId: "app-discord",
        keywords: "community discord sodium",
        type: "tool",
        onSelect: () => window.open("https://discord.gg/wcdjaDDayK", "_blank"),
      },
    ];

    (channels || []).forEach((ch) => {
      aspects.push({
        id: `channel-${ch.id}`,
        title: ch.name,
        subtitle: ch.category || "Live Channel",
        keywords: `${ch.category} ${ch.shortName || ""} ${ch.slug}`,
        type: "channel",
        logo: ch.logo,
        onSelect: () => {
          onSelectChannel(ch);
          onLaunchRoute(`/live-tv?channel=${ch.slug}`);
        },
      });
    });

    (notes || []).forEach((note) => {
      const plainText = stripHtml(note.content).trim();
      aspects.push({
        id: `note-${note.id}`,
        title: note.title.trim() || "Ghi chú không có tiêu đề",
        subtitle: `Note • ${formatRelativeTime(note.updatedAt)}`,
        keywords: `note notes ghi chú notion apple notes ${plainText}`,
        type: "note",
        customAction: {
          label: "Mở",
          onAction: () => {
            setActiveNoteId(note.id);
            saveToHistory(note.title, { subtitle: "Note", type: "note" });
            onLaunchRoute("/notepad");
            setIsSearchOpen(false);
          },
        },
        onSelect: () => {
          setActiveNoteId(note.id);
          saveToHistory(note.title, { subtitle: "Note", type: "note" });
          onLaunchRoute("/notepad");
        },
      });
    });

    (galleryItems || []).forEach((media) => {
      aspects.push({
        id: `gallery-${media.id}`,
        title: media.title,
        subtitle:
          media.type === "document"
            ? "Gallery Document"
            : media.type === "video"
              ? "Gallery Video"
              : media.type === "audio"
                ? "Gallery Audio"
                : "Gallery Image",
        keywords: `gallery ${media.type} ${media.tags ? media.tags.join(" ") : ""} ${media.description || ""}`,
        type: "gallery",
        logo: media.thumbnailUrl || (media.type === "image" ? media.url : undefined),
        customAction: {
          label: "Xem",
          onAction: () => {
            saveToHistory(media.title, { subtitle: "Photos", type: "gallery" });
            onLaunchRoute("/photos");
            setIsSearchOpen(false);
          },
        },
        onSelect: () => {
          saveToHistory(media.title, { subtitle: "Photos", type: "gallery" });
          onLaunchRoute("/photos");
        },
      });
    });

    const explorerPool = buildAllExplorerFileAndFolderItems({
      notes,
      galleryItems,
      onLaunchRoute,
      onSelectNote: setActiveNoteId,
    });

    explorerPool.folders.forEach((folder) => {
      aspects.push({
        id: folder.id,
        title: folder.title,
        subtitle: folder.subtitle,
        searchCategory: "Folders",
        suggestionCategory: "folder",
        type: "tool",
        startAppId: "app-flower",
        keywords: `folder thư mục ${folder.title} ${folder.subtitle}`,
        dragPayload: folder.dragPayload,
        onSelect: folder.onSelect,
      });
    });

    explorerPool.files.forEach((fileItem) => {
      if (
        fileItem.id.startsWith("explorer-file-note-") ||
        fileItem.id.startsWith("explorer-image-")
      ) {
        return;
      }
      aspects.push({
        id: fileItem.id,
        title: fileItem.title,
        subtitle: fileItem.subtitle,
        searchCategory: "Files",
        suggestionCategory: fileItem.category,
        fileExt: fileItem.fileExt,
        logo: fileItem.logo,
        type: "tool",
        keywords: `file tệp ${fileItem.title} ${fileItem.subtitle} ${fileItem.fileExt || ""}`,
        dragPayload: fileItem.dragPayload,
        onSelect: fileItem.onSelect,
      });
    });

    aspects.push(
      {
        id: "action-scan-screen",
        title: "Scan screen text (Screensight)",
        subtitle: "Direct Action",
        searchCategory: "Actions",
        startAppId: "app-screensight",
        keywords: "action screenshot capture scan ocr text screensight chụp màn hình",
        type: "setting-action",
        onSelect: () => onLaunchRoute("/screensight"),
      },
      {
        id: "action-open-direct-command",
        title: "Open Console Direct",
        subtitle: "Direct Action",
        searchCategory: "Actions",
        startAppId: "app-console-direct",
        keywords: "action run command cmd terminal prompt cli console direct direct command",
        type: "setting-action",
        logo: "/assets/aistudio/direct_command_6240d59d.png",
        onSelect: () => onLaunchRoute("/console-direct"),
      },
      {
        id: "action-new-slateboard",
        title: "New text document (Notes)",
        subtitle: "Direct Action",
        searchCategory: "Actions",
        startAppId: "app-notepad",
        keywords: "action new file text document notepad slateboard create tạo văn bản",
        type: "setting-action",
        onSelect: () => onLaunchRoute("/notepad"),
      },
      {
        id: "action-power-shutdown",
        title: "Shut down",
        subtitle: "Power action · Perform immediately",
        searchCategory: "Actions",
        keywords: "shutdown shut down power off turn off tắt máy nguồn power",
        type: "setting-action",
        customAction: {
          label: "Shut down",
          onAction: () => executePowerAction("shutdown"),
        },
        onSelect: () => executePowerAction("shutdown"),
      },
      {
        id: "action-power-restart",
        title: "Restart",
        subtitle: "Power action · Restart session",
        searchCategory: "Actions",
        keywords: "restart reboot power khởi động lại nguồn",
        type: "setting-action",
        customAction: {
          label: "Restart",
          onAction: () => executePowerAction("restart"),
        },
        onSelect: () => executePowerAction("restart"),
      },
      {
        id: "action-power-lock",
        title: "Lock",
        subtitle: "Power action · Lock session",
        searchCategory: "Actions",
        keywords: "lock lock screen lock session power khóa màn hình",
        type: "setting-action",
        customAction: {
          label: "Lock",
          onAction: () => executePowerAction("lock"),
        },
        onSelect: () => executePowerAction("lock"),
      },
    );

    const existingTitles = new Set(aspects.map((item) => item.title.toLowerCase()));
    ODION_SEARCH_OPTIONS.forEach((opt) => {
      if (existingTitles.has(opt.title.toLowerCase())) return;
      aspects.push({
        id: `odion-${opt.id}`,
        title: opt.title,
        subtitle: `Settings · ${opt.sectionLabel}`,
        searchCategory: "Settings",
        keywords: `settings ${opt.sectionLabel} ${opt.keywords}`,
        type: "setting",
        startAppId: "app-project-odion",
        onSelect: () => onLaunchRoute("/project-odion", { appSection: opt.section }),
      });
    });

    return aspects.filter(
      (item) => !item.startAppId || !isAppUninstalled(item.startAppId, uninstalledAppIds),
    );
  }, [
    channels,
    onLaunchRoute,
    onSelectChannel,
    settings,
    updateSetting,
    isStickyVisible,
    toggleSticky,
    createNote,
    notes,
    galleryItems,
    setActiveNoteId,
    uninstalledAppIds,
    executePowerAction,
  ]);

  // Random 7 suggested results when search input is empty: 2 apps, 2 channels, 1 file, 1 image, 1 folder
  const suggestedSearchItems: SearchAspectItem[] = useMemo(() => {
    void searchSuggestionSeed;
    return buildStartSearchSuggestions({
      channels,
      notes,
      galleryItems,
      developerMode: Boolean(settings.developerMode),
      uninstalledAppIds,
      onLaunchRoute,
      onSelectChannel,
      onSelectNote: setActiveNoteId,
    }).map((item) => ({
      id: item.id,
      title: item.title,
      subtitle: item.subtitle,
      type:
        item.category === "channel"
          ? "channel"
          : item.category === "image"
            ? "gallery"
            : item.category === "app"
              ? "page"
              : "tool",
      logo: item.logo,
      startAppId: item.startAppId,
      suggestionCategory: item.category,
      fileExt: item.fileExt,
      dragPayload: item.dragPayload,
      externalUrl: item.externalUrl,
      onSelect: item.onSelect,
    }));
  }, [
    searchSuggestionSeed,
    channels,
    notes,
    galleryItems,
    settings.developerMode,
    uninstalledAppIds,
    onLaunchRoute,
    onSelectChannel,
    setActiveNoteId,
  ]);

  const buildWebSearchItems = useCallback((rawQuery: string): SearchAspectItem[] => {
    const clean = rawQuery.trim();
    const hasQuery = Boolean(clean);
    return [
      {
        id: "web-google",
        title: hasQuery ? "Find on Google" : "Search on Google",
        subtitle: hasQuery ? `Search "${clean}" on Google` : "Open Google Search",
        searchCategory: "Search the web",
        type: "web-search",
        externalUrl: hasQuery
          ? `https://www.google.com/search?q=${encodeURIComponent(clean)}`
          : "https://www.google.com/",
        onSelect: () => {
          window.open(
            hasQuery
              ? `https://www.google.com/search?q=${encodeURIComponent(clean)}`
              : "https://www.google.com/",
            "_blank",
          );
          if (hasQuery) {
            saveToHistory(clean, { subtitle: "Find on Google", type: "web-search" });
          }
          setIsSearchOpen(false);
          setShowAllResults(false);
        },
      },
      {
        id: "web-coccoc",
        title: hasQuery ? "Find on Cốc Cốc Search" : "Search on Cốc Cốc",
        subtitle: hasQuery ? `Search "${clean}" on Cốc Cốc` : "Open Cốc Cốc Search",
        searchCategory: "Search the web",
        type: "web-search",
        externalUrl: hasQuery
          ? `https://coccoc.com/search?query=${encodeURIComponent(clean)}`
          : "https://coccoc.com/search",
        onSelect: () => {
          window.open(
            hasQuery
              ? `https://coccoc.com/search?query=${encodeURIComponent(clean)}`
              : "https://coccoc.com/search",
            "_blank",
          );
          if (hasQuery) {
            saveToHistory(clean, {
              subtitle: "Find on Cốc Cốc Search",
              type: "web-search",
            });
          }
          setIsSearchOpen(false);
          setShowAllResults(false);
        },
      },
      {
        id: "web-bing",
        title: hasQuery ? "Find on Bing" : "Search on Bing",
        subtitle: hasQuery ? `Search "${clean}" on Bing` : "Open Bing Search",
        searchCategory: "Search the web",
        type: "web-search",
        externalUrl: hasQuery
          ? `https://www.bing.com/search?q=${encodeURIComponent(clean)}`
          : "https://www.bing.com/",
        onSelect: () => {
          window.open(
            hasQuery
              ? `https://www.bing.com/search?q=${encodeURIComponent(clean)}`
              : "https://www.bing.com/",
            "_blank",
          );
          if (hasQuery) {
            saveToHistory(clean, { subtitle: "Find on Bing", type: "web-search" });
          }
          setIsSearchOpen(false);
          setShowAllResults(false);
        },
      },
    ];
  }, []);

  const isSearchCategoryEnabled = useCallback(
    (cat: SearchMenuCategory): boolean => {
      switch (cat) {
        case "Actions":
          return settings.searchResultActions !== false;
        case "Apps":
          return settings.searchResultApps !== false;
        case "Files":
          return settings.searchResultFiles !== false;
        case "Folders":
          return settings.searchResultFolders !== false;
        case "Settings":
          return settings.searchResultSettings !== false;
        case "Search the web":
          return settings.searchResultWeb !== false;
        default:
          return true;
      }
    },
    [
      settings.searchResultActions,
      settings.searchResultApps,
      settings.searchResultFiles,
      settings.searchResultFolders,
      settings.searchResultSettings,
      settings.searchResultWeb,
    ],
  );

  const searchResults: SearchAspectItem[] = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const sortByCategoryOrder = (items: SearchAspectItem[]) => {
      const buckets: Record<SearchMenuCategory, SearchAspectItem[]> = {
        Actions: [],
        Apps: [],
        Files: [],
        Folders: [],
        Settings: [],
        "Search the web": [],
      };
      items.forEach((item) => {
        buckets[getSearchItemCategory(item)].push(item);
      });
      return SEARCH_MENU_CATEGORIES.flatMap((cat) => buckets[cat]);
    };

    if (!q) {
      if (showRecentHistory && searchCategoryFilter === "All") {
        if (searchHistory.length === 0) return [];
        return searchHistory.map((hist, idx) => ({
          id: `history-${idx}`,
          title: hist.query,
          subtitle: hist.subtitle || "Search history",
          type: "history" as const,
          logo: hist.logo,
          startAppId: hist.startAppId,
          timestamp: hist.timestamp,
          onSelect: () => {
            setSearchQuery(hist.query);
            saveToHistory(hist.query, {
              type: hist.type,
              logo: hist.logo,
              startAppId: hist.startAppId,
              subtitle: hist.subtitle,
              timestamp: hist.timestamp,
            });
            const found =
              appAspects.find((a) => a.title.toLowerCase() === hist.query.toLowerCase()) ||
              suggestedSearchItems.find((t) => t.title.toLowerCase() === hist.query.toLowerCase());
            if (found) {
              found.onSelect();
            }
            setIsSearchOpen(false);
            setShowAllResults(false);
          },
        }));
      }

      if (searchCategoryFilter === "Search the web") {
        return isSearchCategoryEnabled("Search the web") ? buildWebSearchItems("") : [];
      }

      if (searchCategoryFilter !== "All") {
        const pool = showRecentHistory
          ? searchHistory.map((hist, idx) => ({
              id: `history-${idx}`,
              title: hist.query,
              subtitle: hist.subtitle || "Search history",
              type: "history" as const,
              logo: hist.logo,
              startAppId: hist.startAppId,
              timestamp: hist.timestamp,
              onSelect: () => {
                const found =
                  appAspects.find((a) => a.title.toLowerCase() === hist.query.toLowerCase()) ||
                  suggestedSearchItems.find(
                    (t) => t.title.toLowerCase() === hist.query.toLowerCase(),
                  );
                if (found) found.onSelect();
                setIsSearchOpen(false);
                setShowAllResults(false);
              },
            }))
          : [...suggestedSearchItems, ...appAspects];
        const dedup = new Set<string>();
        return pool.filter((item) => {
          const cat = getSearchItemCategory(item);
          if (cat !== searchCategoryFilter || !isSearchCategoryEnabled(cat)) return false;
          const key = item.title.toLowerCase();
          if (dedup.has(key)) return false;
          dedup.add(key);
          return true;
        });
      }

      return sortByCategoryOrder(
        suggestedSearchItems.filter((item) => isSearchCategoryEnabled(getSearchItemCategory(item))),
      );
    }

    const matches: SearchAspectItem[] = [];

    searchHistory.forEach((hist, idx) => {
      if (hist.query.toLowerCase().includes(q)) {
        matches.push({
          id: `hist-match-${idx}`,
          title: hist.query,
          subtitle: hist.subtitle || "Search history",
          type: "history",
          logo: hist.logo,
          startAppId: hist.startAppId,
          timestamp: hist.timestamp,
          onSelect: () => {
            saveToHistory(hist.query, {
              type: hist.type,
              logo: hist.logo,
              startAppId: hist.startAppId,
              subtitle: hist.subtitle,
              timestamp: hist.timestamp,
            });
            const found =
              appAspects.find((a) => a.title.toLowerCase() === hist.query.toLowerCase()) ||
              suggestedSearchItems.find((t) => t.title.toLowerCase() === hist.query.toLowerCase());
            if (found) found.onSelect();
            setIsSearchOpen(false);
            setShowAllResults(false);
          },
        });
      }
    });

    const nlMatches =
      settings.naturalLanguageSearchIndex !== false ? matchNaturalLanguageIntents(q) : [];
    const seenIds = new Set<string>();

    nlMatches.forEach((intent) => {
      const linkedAspect = appAspects.find((a) => a.id === intent.aspectId);
      if (linkedAspect && !seenIds.has(linkedAspect.id)) {
        seenIds.add(linkedAspect.id);
        matches.push(linkedAspect);
      } else if (!linkedAspect && !seenIds.has(intent.id)) {
        seenIds.add(intent.id);
        matches.push({
          id: intent.id,
          title: intent.title,
          subtitle: intent.subtitle,
          startAppId: intent.startAppId,
          type: "page",
          onSelect: () => onLaunchRoute(intent.route),
        });
      }
    });

    appAspects.forEach((item) => {
      if (seenIds.has(item.id)) return;
      if (
        item.title.toLowerCase().includes(q) ||
        (item.keywords && item.keywords.toLowerCase().includes(q))
      ) {
        seenIds.add(item.id);
        matches.push(item);
      }
    });

    if (q === "sodver" || q.startsWith("sodv") || q === "winver") {
      const sodverIdx = matches.findIndex((m) => m.id === "tool-sodver");
      if (sodverIdx > 0) {
        const [sodverItem] = matches.splice(sodverIdx, 1);
        matches.unshift(sodverItem);
      }
    }

    const enabledMatches = matches.filter((item) =>
      isSearchCategoryEnabled(getSearchItemCategory(item)),
    );
    const webAllowed = isSearchCategoryEnabled("Search the web");
    const webItems = webAllowed ? buildWebSearchItems(searchQuery.trim()) : [];
    const combined =
      enabledMatches.length === 0
        ? webItems
        : webAllowed
          ? [...enabledMatches, webItems[0]!, webItems[2]!]
          : enabledMatches;

    const filtered =
      searchCategoryFilter === "All"
        ? combined
        : searchCategoryFilter === "Search the web"
          ? webItems
          : combined.filter((item) => getSearchItemCategory(item) === searchCategoryFilter);

    return sortByCategoryOrder(filtered);
  }, [
    searchQuery,
    searchHistory,
    appAspects,
    suggestedSearchItems,
    showRecentHistory,
    searchCategoryFilter,
    settings.naturalLanguageSearchIndex,
    isSearchCategoryEnabled,
    onLaunchRoute,
    buildWebSearchItems,
  ]);

  const dynamicSearchPreview: DynamicSearchPreview | null = useMemo(() => {
    if (settings.dynamicSearchPreviews === false || !searchQuery.trim()) return null;
    const preview = resolveDynamicSearchPreview(searchQuery, {
      settings,
      pcQuick: pcQuickState,
      odion: odionQuickState,
      activeCityWeather,
      naturalLanguageEnabled: settings.naturalLanguageSearchIndex !== false,
      taskManager: taskMgrSnapshot.totals,
    });
    if (!preview) return null;
    if (preview.kind === "action" || preview.kind === "power") {
      return settings.searchResultActions !== false ? preview : null;
    }
    return settings.searchResultApps !== false ? preview : null;
  }, [
    settings,
    searchQuery,
    pcQuickState,
    odionQuickState,
    activeCityWeather,
    taskMgrSnapshot.totals,
  ]);

  useLayoutEffect(() => {
    if (!isSearchOpen) {
      setSearchResultsHeight(null);
      setSearchFlyoutTargetHeight(null);
      return;
    }
    const inner = searchResultsInnerRef.current;
    if (!inner) return;
    const measure = () => {
      const rawHeight = inner.scrollHeight || inner.getBoundingClientRect().height;
      if (rawHeight <= 0) return;
      const maxAllowed =
        typeof window !== "undefined"
          ? isMobileMode
            ? Math.max(
                160,
                window.innerHeight - (MOBILE_TOP_BAR_HEIGHT_PX + MOBILE_TASKBAR_HEIGHT_PX + 74),
              )
            : Math.min(420, Math.max(160, window.innerHeight - 140))
          : rawHeight;
      const clampedResultsHeight = Math.min(rawHeight, maxAllowed);
      setSearchResultsHeight(clampedResultsHeight);
      const bottomHeight = searchBottomBarRef.current?.getBoundingClientRect().height || 54;
      setSearchFlyoutTargetHeight(Math.round(clampedResultsHeight + bottomHeight));
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => measure());
    ro.observe(inner);
    return () => ro.disconnect();
  }, [
    isSearchOpen,
    isMobileMode,
    showAllResults,
    searchQuery,
    showRecentHistory,
    searchCategoryFilter,
    searchResults.length,
    dynamicSearchPreview?.id,
    searchHistory.length,
    searchSuggestionSeed,
  ]);

  const handleDynamicPreviewSliderChange = useCallback(
    (target: DynamicActionPreviewData["actionTarget"], value: number) => {
      if (target === "mousePointerSize") {
        updateSetting("mousePointerSize", Math.max(1, Math.min(5, Math.round(value))));
      } else if (target === "brightness") {
        updatePcQuickState({ brightness: value });
      } else if (target === "soundVolume") {
        updatePcQuickState({ soundVolume: value, soundMuted: value === 0 });
      } else if (target === "dockbarMagnificationScale") {
        updateSetting(
          "dockbarMagnificationScale",
          Math.max(1.15, Math.min(2, Number((value / 100).toFixed(2)))),
        );
      }
    },
    [updateSetting, updatePcQuickState],
  );

  const handleDynamicPreviewToggleChange = useCallback(
    (target: DynamicActionPreviewData["actionTarget"]) => {
      if (target === "theme") {
        updateSetting("theme", settings.theme === "light" ? "dark" : "light");
      } else if (target === "nightLight") {
        updatePcQuickState({ nightLight: !pcQuickState.nightLight });
      } else if (target === "bluetooth") {
        updatePcQuickState({ bluetoothEnabled: !pcQuickState.bluetoothEnabled });
      } else if (target === "airplaneMode") {
        updatePcQuickState({ airplaneMode: !pcQuickState.airplaneMode });
      } else if (target === "energySaver") {
        updatePcQuickState({ energySaver: !pcQuickState.energySaver });
      } else if (target === "spatialGlass") {
        updateSetting("spatialGlass", !settings.spatialGlass);
      } else if (target === "floatBar") {
        updateSetting("floatBar", !settings.floatBar);
      } else if (target === "dockbarMagnification") {
        updateSetting("dockbarMagnification", !settings.dockbarMagnification);
      } else if (target === "mobileHotspot") {
        const current = loadOdionSettings();
        const next = { ...current, mobileHotspot: !current.mobileHotspot };
        saveOdionSettings(next);
        setOdionQuickState(next);
      } else if (target === "use24HourClock") {
        const current = loadOdionSettings();
        const next = { ...current, use24HourClock: !current.use24HourClock };
        saveOdionSettings(next);
        setOdionQuickState(next);
      }
    },
    [
      settings.theme,
      settings.spatialGlass,
      settings.floatBar,
      settings.dockbarMagnification,
      pcQuickState.nightLight,
      pcQuickState.bluetoothEnabled,
      pcQuickState.airplaneMode,
      pcQuickState.energySaver,
      updateSetting,
      updatePcQuickState,
    ],
  );

  const handleExecuteDynamicPreviewCta = useCallback(
    (preview: DynamicSearchPreview) => {
      if (preview.kind === "weather") {
        saveToHistory(preview.cityName, { subtitle: "Weather", type: "page" });
        onLaunchRoute(preview.route);
        setIsSearchOpen(false);
        setShowAllResults(false);
        setSearchQuery("");
        return;
      }
      if (preview.kind === "clock") {
        saveToHistory("Calendar and Clock", { subtitle: "Calendar and Clock", type: "page" });
        onLaunchRoute(preview.route);
        setIsSearchOpen(false);
        setShowAllResults(false);
        setSearchQuery("");
        return;
      }
      if (preview.kind === "task-manager") {
        saveToHistory("Activity Monitor", { subtitle: "Activity Monitor", type: "page" });
        onLaunchRoute("/activity-monitor");
        setIsSearchOpen(false);
        setShowAllResults(false);
        setSearchQuery("");
        return;
      }
      if (preview.kind === "power") {
        executePowerAction(preview.primaryAction);
        return;
      }
      if (preview.actionTarget === "mousePointerSize") {
        const cur = settings.mousePointerSize || 1;
        const nextSize = cur >= 5 ? 1 : cur + 1;
        updateSetting("mousePointerSize", nextSize);
        showAppToast(`Mouse pointer size: ${nextSize}`, { source: "search" });
        return;
      }
      if (preview.actionTarget === "brightness") {
        onLaunchRoute("/project-odion", { appSection: preview.settingsSection });
        setIsSearchOpen(false);
        setShowAllResults(false);
        return;
      }
      if (preview.actionTarget === "soundVolume") {
        updatePcQuickState({ soundMuted: !pcQuickState.soundMuted });
        return;
      }
      handleDynamicPreviewToggleChange(preview.actionTarget);
    },
    [
      settings.mousePointerSize,
      pcQuickState.soundMuted,
      updateSetting,
      updatePcQuickState,
      handleDynamicPreviewToggleChange,
      onLaunchRoute,
      executePowerAction,
    ],
  );

  const isWebSearch = Boolean(
    searchQuery.trim() && searchResults.length > 0 && searchResults[0]?.type === "web-search",
  );

  const handleClearAllWithAnimation = () => {
    if (isClearingHistory || searchHistory.length === 0) return;
    setIsClearingHistory(true);
    const count = showAllResults ? searchResults.length : Math.min(searchResults.length, 6);
    const totalDuration = Math.max(count * 45 + 260, 320);

    setTimeout(() => {
      clearAllHistory();
      setIsClearingHistory(false);
      setShowAllResults(false);
      setShowRecentHistory(false);
      setSearchSuggestionSeed((s) => s + 1);
    }, totalDuration);
  };

  const handleSelectSearchResult = (item: SearchAspectItem) => {
    saveToHistory(item.title, {
      type: item.type,
      logo: item.logo,
      startAppId:
        item.startAppId || (item.suggestionCategory === "folder" ? "app-flower" : undefined),
      subtitle: item.subtitle,
    });
    item.onSelect();
    setIsSearchOpen(false);
    setShowAllResults(false);
    setSearchQuery("");
  };

  const getRecentSearchIcon = (query: string, logo?: string) => {
    if (logo) {
      return (
        <div className="w-8.5 h-8.5 flex items-center justify-center shrink-0">
          <img src={logo} alt="" className="w-6.5 h-6.5 object-contain rounded-[4px]" />
        </div>
      );
    }

    const q = query.trim().toLowerCase();
    const cleanQ = q.replace(/[-_\s]/g, "");

    const matchedChannel = channels.find((c) => {
      const cName = c.name.toLowerCase().replace(/[-_\s]/g, "");
      const cShort = c.shortName ? c.shortName.toLowerCase().replace(/[-_\s]/g, "") : "";
      const cSlug = c.slug.toLowerCase().replace(/[-_\s]/g, "");
      return (
        cleanQ === cName ||
        cleanQ === cSlug ||
        (cShort && cleanQ === cShort) ||
        cleanQ.includes(cName) ||
        (cShort && cleanQ.includes(cShort)) ||
        cName.includes(cleanQ) ||
        (cShort && cShort.includes(cleanQ))
      );
    });
    if (matchedChannel?.logo) {
      return (
        <div className="w-8.5 h-8.5 flex items-center justify-center shrink-0">
          <img
            src={matchedChannel.logo}
            alt=""
            className="w-6.5 h-6.5 object-contain rounded-[4px]"
          />
        </div>
      );
    }

    if (
      q.includes("file explorer") ||
      q.includes("explorer") ||
      q.includes("thu muc") ||
      q.includes("tệp tin")
    ) {
      return (
        <div className="w-8.5 h-8.5 flex items-center justify-center shrink-0">
          <Fluent3DFileExplorerIcon className="w-7 h-7 drop-shadow-sm" />
        </div>
      );
    }
    if (
      q.includes("minecraft") ||
      q.includes("craftmine") ||
      q.includes("game") ||
      q.includes("play") ||
      q.includes("chơi")
    ) {
      return (
        <div className="w-8.5 h-8.5 flex items-center justify-center shrink-0">
          <Fluent3DCraftmineIcon className="w-7 h-7 drop-shadow-sm" />
        </div>
      );
    }
    if (
      q.includes("calculator") ||
      q.includes("calc") ||
      q.includes("máy tính") ||
      q.includes("math")
    ) {
      return (
        <div className="w-8.5 h-8.5 flex items-center justify-center shrink-0">
          <Fluent3DCalculatorIcon className="w-7 h-7 drop-shadow-sm" />
        </div>
      );
    }
    if (
      q.includes("clock") ||
      q.includes("alarm") ||
      q.includes("timer") ||
      q.includes("stopwatch") ||
      q.includes("đồng hồ") ||
      q.includes("báo thức")
    ) {
      return (
        <div className="w-8.5 h-8.5 flex items-center justify-center shrink-0">
          <Fluent3DClockIcon className="w-7 h-7 drop-shadow-sm" />
        </div>
      );
    }
    if (
      q.includes("mail") ||
      q.includes("calendar") ||
      q.includes("email") ||
      q.includes("outlook")
    ) {
      return (
        <div className="w-8.5 h-8.5 flex items-center justify-center shrink-0">
          <Fluent3DMailIcon className="w-7 h-7 drop-shadow-sm" />
        </div>
      );
    }
    if (q.includes("maps") || q.includes("map") || q.includes("bản đồ")) {
      return (
        <div className="w-8.5 h-8.5 flex items-center justify-center shrink-0">
          <Fluent3DMapsIcon className="w-7 h-7 drop-shadow-sm" />
        </div>
      );
    }
    if (
      q.includes("notepad") ||
      q.includes("notes") ||
      q.includes("note") ||
      q.includes("ghi chú")
    ) {
      return (
        <div className="w-8.5 h-8.5 flex items-center justify-center shrink-0">
          <Fluent3DNotesIcon className="w-7 h-7 drop-shadow-sm" />
        </div>
      );
    }
    if (
      q.includes("tv") ||
      q.includes("watch") ||
      q.includes("live") ||
      q.includes("vtv") ||
      q.includes("htv") ||
      q.includes("stream")
    ) {
      return (
        <div className="w-8.5 h-8.5 flex items-center justify-center shrink-0">
          <Fluent3DWatchIcon className="w-7 h-7 drop-shadow-sm" />
        </div>
      );
    }
    if (
      q.includes("photo") ||
      q.includes("gallery") ||
      q.includes("image") ||
      q.includes("ảnh") ||
      q.includes("album") ||
      q.includes("memories")
    ) {
      return (
        <div className="w-8.5 h-8.5 flex items-center justify-center shrink-0">
          <Fluent3DGalleryIcon className="w-7 h-7 drop-shadow-sm" />
        </div>
      );
    }
    if (
      q.includes("draw") ||
      q.includes("paint") ||
      q.includes("vẽ") ||
      q.includes("sketch") ||
      q.includes("canvas")
    ) {
      return (
        <div className="w-8.5 h-8.5 flex items-center justify-center shrink-0">
          <Fluent3DDrawsIcon className="w-7 h-7 drop-shadow-sm" />
        </div>
      );
    }
    if (q.includes("photopea") || q.includes("photoshop") || q.includes("psd")) {
      return (
        <div className="w-8.5 h-8.5 flex items-center justify-center shrink-0">
          <Fluent3DPhotopeaIcon className="w-7 h-7 drop-shadow-sm" />
        </div>
      );
    }
    if (q.includes("vtvgo") || q.includes("vtv go")) {
      return (
        <div className="w-8.5 h-8.5 flex items-center justify-center shrink-0">
          <img
            src="/assets/vtvgo-icon.png"
            alt="VTVgo"
            className="w-7 h-7 rounded-[7px] object-cover drop-shadow-sm"
            draggable={false}
          />
        </div>
      );
    }
    if (q.includes("wikipedia") || q.includes("wiki")) {
      return (
        <div className="w-8.5 h-8.5 flex items-center justify-center shrink-0">
          <img
            src="/assets/wikipedia-icon.png"
            alt="Wikipedia"
            className="w-7 h-7 rounded-[7px] bg-white object-cover ring-1 ring-black/10 drop-shadow-sm"
            draggable={false}
          />
        </div>
      );
    }
    if (q.includes("screenbug") || q.includes("vlc") || q.includes("screenbox")) {
      return (
        <div className="w-8.5 h-8.5 flex items-center justify-center shrink-0">
          <Fluent3DScreenbugIcon className="w-7 h-7 drop-shadow-sm" />
        </div>
      );
    }
    if (
      q.includes("setting") ||
      q.includes("cài đặt") ||
      q.includes("experimental") ||
      q.includes("flag")
    ) {
      return (
        <div className="w-8.5 h-8.5 flex items-center justify-center shrink-0">
          <Fluent3DSettingsIcon className="w-7 h-7 drop-shadow-sm" />
        </div>
      );
    }
    if (q.includes("update") || q.includes("cập nhật")) {
      return (
        <div className="w-8.5 h-8.5 flex items-center justify-center shrink-0">
          <Fluent3DUpdatesIcon className="w-7 h-7 drop-shadow-sm" />
        </div>
      );
    }
    if (q.includes("discord")) {
      return (
        <div className="w-8.5 h-8.5 flex items-center justify-center shrink-0">
          <Fluent3DDiscordIcon className="w-7 h-7 drop-shadow-sm" />
        </div>
      );
    }
    if (q.includes("home") || q.includes("trang chủ")) {
      return (
        <div className="w-8.5 h-8.5 flex items-center justify-center shrink-0">
          <FluentHomeIcon className="w-6 h-6" />
        </div>
      );
    }

    return (
      <div className="w-8.5 h-8.5 flex items-center justify-center shrink-0">
        <Fluent3DFolderSearchIcon className="w-7 h-7 drop-shadow-sm" />
      </div>
    );
  };

  const renderItemIcon = (item: SearchAspectItem) => {
    if (item.id === "trending-vtv1-hd" || item.title === "VTV1 HD") {
      const vtv1Logo =
        channels.find((c) => c.slug.includes("vtv1") || c.name.toLowerCase().includes("vtv1"))
          ?.logo ||
        "https://img.vtvprime.vn/CK-rS1WbUz0mcRIodGxvvpqXiQB6XhphIkl2z7F_S_4/rs:fit:836:468/czM6Ly9wcmQtc24taW1hZ2VzL2NoYW5uZWwvM2ZlMDdhZmQtYzIyZS00M2QwLTgyZTgtOWNkMGUyYTc3ZTRkLnBuZw==.png";
      return (
        <div className="w-8.5 h-8.5 flex items-center justify-center shrink-0">
          <img src={vtv1Logo} alt="VTV1 HD" className="w-7 h-7 object-contain rounded-[4px]" />
        </div>
      );
    }
    if (item.id === "trending-craftmine" || item.title === "The Craftmine") {
      return (
        <div className="w-8.5 h-8.5 flex items-center justify-center shrink-0">
          <Fluent3DCraftmineIcon className="w-7 h-7 drop-shadow-sm" />
        </div>
      );
    }
    if (item.id === "trending-memories" || item.title === "View memories") {
      return (
        <div className="w-8.5 h-8.5 flex items-center justify-center shrink-0">
          <Fluent3DGalleryIcon className="w-7 h-7 drop-shadow-sm" />
        </div>
      );
    }
    if (item.id === "trending-settings" || item.title === "Flag experimental") {
      return (
        <div className="w-8.5 h-8.5 flex items-center justify-center shrink-0">
          <Fluent3DSettingsIcon className="w-7 h-7 drop-shadow-sm" />
        </div>
      );
    }

    if (item.type === "web-search") {
      if (item.id === "web-google") {
        return (
          <div className="w-8.5 h-8.5 rounded-full bg-[#4285F4]/10 dark:bg-[#4285F4]/20 flex items-center justify-center shrink-0">
            <svg className="w-5 h-5" viewBox="0 0 24 24">
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
              />
            </svg>
          </div>
        );
      }
      if (item.id === "web-coccoc") {
        return (
          <div className="w-8.5 h-8.5 rounded-full bg-[#189947]/10 dark:bg-[#189947]/20 flex items-center justify-center shrink-0">
            <div className="w-6 h-6 rounded-full bg-[#189947] flex items-center justify-center text-white font-bold text-xs shadow-xs">
              C
            </div>
          </div>
        );
      }
      if (item.id === "web-bing") {
        return (
          <div className="w-8.5 h-8.5 rounded-full bg-[#008373]/10 dark:bg-[#008373]/20 flex items-center justify-center shrink-0">
            <svg className="w-5 h-5" viewBox="0 0 24 24" fill="#008373">
              <path d="M5 3v18l5.5-3.2L15 21l4-2.3V11l-8.5-3.2V3L5 3zm6 6.8l5 1.9v4.9l-2.4 1.4-2.6-1.5V9.8z" />
            </svg>
          </div>
        );
      }
      return (
        <div className="w-8.5 h-8.5 flex items-center justify-center shrink-0">
          <div className="w-7 h-7 rounded-full bg-[#005fb8]/10 dark:bg-[#4cc2ff]/15 flex items-center justify-center text-[#005fb8] dark:text-[#4cc2ff] shadow-xs">
            <Globe className="w-4 h-4" />
          </div>
        </div>
      );
    }

    if (item.type === "history") {
      return getRecentSearchIcon(item.title, item.logo);
    }

    if (item.logo) {
      return (
        <div className="w-8.5 h-8.5 flex items-center justify-center shrink-0">
          <img src={item.logo} alt="" className="w-6.5 h-6.5 object-contain rounded-[4px]" />
        </div>
      );
    }

    if (item.type === "note") {
      return (
        <div className="w-8.5 h-8.5 flex items-center justify-center shrink-0">
          <Fluent3DNotesIcon className="w-7 h-7 drop-shadow-sm" />
        </div>
      );
    }

    if (item.type === "gallery") {
      return (
        <div className="w-8.5 h-8.5 flex items-center justify-center shrink-0">
          <Fluent3DGalleryIcon className="w-7 h-7 drop-shadow-sm" />
        </div>
      );
    }

    if (
      item.type === "setting-toggle" ||
      item.type === "setting" ||
      item.type === "setting-action"
    ) {
      return (
        <div className="w-8.5 h-8.5 flex items-center justify-center shrink-0">
          <Fluent3DSettingsIcon className="w-7 h-7 drop-shadow-sm" />
        </div>
      );
    }

    if (item.type === "channel") {
      return (
        <div className="w-8.5 h-8.5 flex items-center justify-center shrink-0">
          <Fluent3DWatchPreviewIcon className="w-7 h-7 drop-shadow-sm" />
        </div>
      );
    }

    return (
      <div className="w-8.5 h-8.5 flex items-center justify-center shrink-0">
        <Fluent3DFolderSearchIcon className="w-7 h-7 drop-shadow-sm" />
      </div>
    );
  };

  const showTooltip = (label: string, e: React.MouseEvent<HTMLElement>) => {
    const targetEl = e.currentTarget;
    const rect = targetEl.getBoundingClientRect();
    const magItem = targetEl.closest<HTMLElement>("[data-dock-mag-item='true']");
    hoverTooltipTargetRef.current = magItem;
    let magScale = 1;
    if (isDockMagnificationEnabled && magItem) {
      const hasPointerCoords = e.clientX !== 0 || e.clientY !== 0;
      const pointerAxis = hasPointerCoords
        ? isVertical
          ? e.clientY
          : e.clientX
        : dockMagPointerAxisRef.current;
      const attrScale = Number(magItem.getAttribute("data-dock-mag-scale"));
      magScale =
        Number.isFinite(attrScale) && attrScale > 1
          ? attrScale
          : computeDockMagScaleForAxis(magItem, pointerAxis);
    }
    setHoverTooltip({
      label,
      left: rect.left + rect.width / 2,
      top: rect.top + rect.height / 2,
      scale: magScale,
    });
  };

  const taskbarHideOffset = taskbarThickness + effectiveTaskbarBottom + reimaginedTopOffset + 16;
  const hiddenAxisPose =
    taskbarLocation === "top"
      ? { x: 0, y: -taskbarHideOffset }
      : taskbarLocation === "left"
        ? { x: -taskbarHideOffset, y: 0 }
        : taskbarLocation === "right"
          ? { x: taskbarHideOffset, y: 0 }
          : { x: 0, y: taskbarHideOffset };

  const getControlCenterOption = (
    id: ControlCenterItemId,
    iconSizeClass = "w-4 h-4",
    source: "control-center" | "tray" = "control-center",
  ) => {
    let label = "";
    let icon: React.ReactNode = null;
    let isColored = false;
    let ariaPressed: boolean | undefined;
    let onTrigger: () => void = () => {};

    switch (id) {
      case "theme":
        label = settings.theme === "light" ? "Day" : "Night";
        icon =
          settings.theme === "light" ? (
            <Sun className={`${iconSizeClass} shrink-0`} />
          ) : (
            <Moon className={`${iconSizeClass} shrink-0`} />
          );
        isColored = true;
        onTrigger = () => updateSetting("theme", settings.theme === "light" ? "dark" : "light");
        break;
      case "night-light":
        label = "Night light";
        icon = <Sunset className={`${iconSizeClass} shrink-0`} />;
        isColored = pcQuickState.nightLight;
        ariaPressed = pcQuickState.nightLight;
        onTrigger = () => updatePcQuickState({ nightLight: !pcQuickState.nightLight });
        break;
      case "airplane-mode":
        label = "Airplane mode";
        icon = <Plane className={`${iconSizeClass} shrink-0`} />;
        isColored = pcQuickState.airplaneMode;
        ariaPressed = pcQuickState.airplaneMode;
        onTrigger = () => updatePcQuickState({ airplaneMode: !pcQuickState.airplaneMode });
        break;
      case "energy-saver":
        label = "Energy saver";
        icon = <Leaf className={`${iconSizeClass} shrink-0`} />;
        isColored = pcQuickState.energySaver;
        ariaPressed = pcQuickState.energySaver;
        onTrigger = () => {
          const next = !pcQuickState.energySaver;
          updatePcQuickState({
            energySaver: next,
            powerMode: next ? "Best power efficiency" : "Balanced",
          });
        };
        break;
      case "nearby-sharing":
        label = "Nearby sharing";
        icon = <Share2 className={`${iconSizeClass} shrink-0`} />;
        isColored = pcQuickState.nearbySharing;
        ariaPressed = pcQuickState.nearbySharing;
        onTrigger = () => updatePcQuickState({ nearbySharing: !pcQuickState.nearbySharing });
        break;
      case "touch-keyboard":
        label = "Touch keyboard";
        icon = <Keyboard className={`${iconSizeClass} shrink-0`} />;
        isColored = Boolean(settings.nativeKeyboard);
        ariaPressed = Boolean(settings.nativeKeyboard);
        onTrigger = () => updateSetting("nativeKeyboard", !settings.nativeKeyboard);
        break;
      case "mobile-mode":
        label = "Mobile mode";
        icon = <Smartphone className={`${iconSizeClass} shrink-0`} />;
        isColored = Boolean(settings.mobileMode);
        ariaPressed = Boolean(settings.mobileMode);
        onTrigger = () => updateSetting("mobileMode", !settings.mobileMode);
        break;
      case "screensight":
        label = "Screensight";
        icon = <ScanText className={`${iconSizeClass} shrink-0`} />;
        onTrigger = () => {
          if (source === "control-center") setIsQuickSettingsOpen(false);
          onLaunchRoute("/screensight");
        };
        break;
      case "speedtest":
        label = "Speedtest";
        icon = <SpeedtestDefaultGauge className={`${iconSizeClass} shrink-0`} />;
        onTrigger = () => {
          if (source === "control-center") setIsQuickSettingsOpen(false);
        };
        break;
      case "pc-settings":
        label = "System Preferences";
        icon = <SettingsIcon className={`${iconSizeClass} shrink-0`} />;
        onTrigger = () => {
          if (source === "control-center") setIsQuickSettingsOpen(false);
          onLaunchRoute("/system-settings");
        };
        break;
      case "wifi":
        label = "Wi-Fi";
        icon = <Wifi className={`${iconSizeClass} shrink-0`} />;
        isColored = pcQuickState.wifiEnabled && !pcQuickState.airplaneMode;
        ariaPressed = isColored;
        onTrigger = () =>
          updatePcQuickState({
            wifiEnabled: !pcQuickState.wifiEnabled,
            airplaneMode: pcQuickState.wifiEnabled ? pcQuickState.airplaneMode : false,
          });
        break;
      case "bluetooth":
        label = "Bluetooth";
        icon = <Bluetooth className={`${iconSizeClass} shrink-0`} />;
        isColored = pcQuickState.bluetoothEnabled && !pcQuickState.airplaneMode;
        ariaPressed = isColored;
        onTrigger = () =>
          updatePcQuickState({
            bluetoothEnabled: !pcQuickState.bluetoothEnabled,
          });
        break;
      case "personalization":
        label = "Personalization";
        icon = <Paintbrush className={`${iconSizeClass} shrink-0`} />;
        onTrigger = () => {
          if (source === "control-center") setIsQuickSettingsOpen(false);
          onLaunchRoute("/project-odion", { appSection: "personalization" });
        };
        break;
      case "file-explorer":
        label = "Searcher";
        icon = <FolderOpen className={`${iconSizeClass} shrink-0`} />;
        onTrigger = () => {
          if (source === "control-center") setIsQuickSettingsOpen(false);
          onLaunchRoute("/flower");
        };
        break;
      case "notes":
        label = "Notes";
        icon = <StickyNote className={`${iconSizeClass} shrink-0`} />;
        onTrigger = () => {
          if (source === "control-center") setIsQuickSettingsOpen(false);
          onLaunchRoute("/notepad");
        };
        break;
      case "camera":
        label = "Camera";
        icon = <Camera className={`${iconSizeClass} shrink-0`} />;
        onTrigger = () => {
          if (source === "control-center") setIsQuickSettingsOpen(false);
          onLaunchRoute("/camera");
        };
        break;
      case "calculator":
        label = "Calculator";
        icon = <CalculatorIcon className={`${iconSizeClass} shrink-0`} />;
        onTrigger = () => {
          if (source === "control-center") setIsQuickSettingsOpen(false);
          onLaunchRoute("/calculator");
        };
        break;
      case "direct-command":
        label = "Console Direct";
        icon = <Terminal className={`${iconSizeClass} shrink-0`} />;
        onTrigger = () => {
          if (source === "control-center") setIsQuickSettingsOpen(false);
          onToggleDirectCommand();
        };
        break;
      case "show-desktop":
        label = "Show desktop";
        icon = <Monitor className={`${iconSizeClass} shrink-0`} />;
        onTrigger = () => {
          if (source === "control-center") setIsQuickSettingsOpen(false);
          onShowDesktop();
        };
        break;
      case "mute-audio":
        label = "Mute audio";
        icon = <VolumeX className={`${iconSizeClass} shrink-0`} />;
        isColored = pcQuickState.soundMuted;
        ariaPressed = pcQuickState.soundMuted;
        onTrigger = () => updatePcQuickState({ soundMuted: !pcQuickState.soundMuted });
        break;
    }

    return { label, icon, isColored, ariaPressed, onTrigger };
  };

  const renderPinnedTrayControls = (isMobileTray = false) => {
    if (pinnedTrayControlIds.length === 0) return null;
    return (
      <div
        data-pinned-tray-group="true"
        className={`flex items-center shrink-0 ${
          isMobileTray ? "gap-0.5" : isVertical ? "flex-col gap-1" : "gap-0.5"
        }`}
      >
        {pinnedTrayControlIds.map((id) => {
          const opt = getControlCenterOption(id, "w-3.5 h-3.5", "tray");
          const sizeCls = isMobileTray
            ? "w-7 h-[28px] rounded-[7px]"
            : isVertical
              ? "w-8 h-7 rounded-[5px]"
              : "w-[30px] h-[34px] rounded-[5px]";
          const stateCls =
            opt.ariaPressed === true
              ? "bg-[#0067b8]/14 text-[#005fb8] dark:bg-[#4cc2ff]/18 dark:text-white"
              : "hover:bg-black/[0.06] dark:hover:bg-white/[0.08] dark:text-white";
          const handleTrayContextMenu = (e: React.MouseEvent<HTMLElement>) => {
            e.preventDefault();
            e.stopPropagation();
            setHoverTooltip(null);
            setTaskbarContextMenu(null);
            setTaskMenu(null);
            setControlContextMenu({ id, source: "tray", x: e.clientX, y: e.clientY });
          };

          if (id === "speedtest") {
            return (
              <a
                key={`tray-cc-${id}`}
                href="https://www.speedtest.net"
                target="_blank"
                rel="noopener noreferrer"
                data-pinned-tray-control={id}
                aria-label={opt.label}
                onMouseEnter={(e) => {
                  if (!isMobileTray) showTooltip(opt.label, e);
                }}
                onMouseLeave={() => setHoverTooltip(null)}
                onContextMenu={handleTrayContextMenu}
                className={`taskbar-press-btn ${sizeCls} flex items-center justify-center transition-colors cursor-pointer border-none no-underline text-current ${stateCls}`}
              >
                <span className="taskbar-press-icon inline-flex items-center justify-center">
                  {opt.icon}
                </span>
              </a>
            );
          }

          return (
            <button
              key={`tray-cc-${id}`}
              type="button"
              data-pinned-tray-control={id}
              aria-label={opt.label}
              aria-pressed={opt.ariaPressed}
              onClick={opt.onTrigger}
              onMouseEnter={(e) => {
                if (!isMobileTray) showTooltip(opt.label, e);
              }}
              onMouseLeave={() => setHoverTooltip(null)}
              onContextMenu={handleTrayContextMenu}
              className={`taskbar-press-btn ${sizeCls} flex items-center justify-center transition-colors cursor-pointer border-none bg-transparent ${stateCls}`}
            >
              <span className="taskbar-press-icon inline-flex items-center justify-center">
                {opt.icon}
              </span>
            </button>
          );
        })}
      </div>
    );
  };

  const startButtonEl = (
    <motion.button
      id="btn-taskbar-start"
      type="button"
      data-dock-mag-item="true"
      layout={animateDock ? "position" : false}
      transition={{ layout: taskbarLayoutTransition }}
      onClick={() => {
        setIsWidgetsOpen(false);
        setIsQuickSettingsOpen(false);
        setIsNotificationCenterOpen(false);
        setIsTrayOverflowOpen(false);
        setIsTaskViewOpen(false);
        setIsSearchOpen(false);
        onCloseDirectCommand();
        onToggleStartMenu();
      }}
      onMouseEnter={(e) => {
        if (!isMobileMode) showTooltip("Begin", e);
      }}
      onMouseLeave={() => setHoverTooltip(null)}
      aria-label="Begin"
      aria-expanded={isStartMenuOpen}
      className={`taskbar-press-btn ${
        isMobileMode ? "min-w-[60px] h-[42px] rounded-[10px]" : `${btnSizeClass} rounded-[6px]`
      } flex items-center justify-center shrink-0 transition-colors duration-150 cursor-pointer border-none ${
        isStartMenuOpen
          ? "bg-black/10 dark:bg-white/[0.14]"
          : isDockMagnificationEnabled
            ? "bg-transparent"
            : "hover:bg-black/[0.06] dark:hover:bg-white/[0.08]"
      }`}
    >
      <span className="taskbar-press-icon inline-flex items-center justify-center">
        <img
          src="/assets/aistudio/image_3602759f.png"
          alt="Begin"
          draggable={false}
          className={`framed-dock-icon framed-dock-icon--start ${isMobileMode ? "w-[25px] h-[25px]" : startIconSizeClass} object-contain select-none pointer-events-none`}
        />
      </span>
    </motion.button>
  );

  return (
    <>
      {isMobileMode && (
        <motion.header
          id="windows-mobile-topbar"
          role="region"
          aria-label="Sodium Mobile Status Bar"
          initial={!animateDock ? false : { x: 0, y: -(MOBILE_TOP_BAR_HEIGHT_PX + 12) }}
          animate={
            isDesktopRevealed ? { x: 0, y: 0 } : { x: 0, y: -(MOBILE_TOP_BAR_HEIGHT_PX + 12) }
          }
          transition={
            !animateDock
              ? { duration: 0 }
              : {
                  duration: 0.48,
                  delay: isDesktopRevealed ? 0.1 : 0,
                  ease: [0.22, 1, 0.36, 1],
                }
          }
          style={{
            height: `${MOBILE_TOP_BAR_HEIGHT_PX}px`,
            top: "0px",
            left: "0px",
            right: "0px",
            backgroundColor: isLightMode ? "rgba(226, 233, 243, 0.80)" : "rgba(28, 30, 36, 0.84)",
            backdropFilter: "blur(36px) saturate(165%)",
            WebkitBackdropFilter: "blur(36px) saturate(165%)",
            borderBottom: isLightMode
              ? "1px solid rgba(0, 0, 0, 0.06)"
              : "1px solid rgba(255, 255, 255, 0.07)",
          }}
          onContextMenu={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setHoverTooltip(null);
            setTaskMenu(null);
            setTaskbarContextMenu({ x: e.clientX, y: e.clientY });
          }}
          className={`fixed z-[9000] px-2.5 flex items-center justify-between select-none text-[#111827] dark:text-white ${
            isDesktopRevealed ? "" : "pointer-events-none"
          }`}
        >
          <div className="flex items-center gap-1 min-w-0">
            <TaskbarClock
              clockTextSizeClass={clockTextSizeClass}
              heightClass="h-[28px]"
              isMobileTopBar
              ariaExpanded={isWidgetsOpen}
              onClick={handleToggleWidgets}
            />
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <div className="relative">
              <button
                id="btn-taskbar-tray-overflow"
                type="button"
                onClick={() => {
                  onCloseDirectCommand();
                  setIsQuickSettingsOpen(false);
                  setIsNotificationCenterOpen(false);
                  setIsTrayOverflowOpen((prev) => !prev);
                }}
                aria-label="Show hidden icons"
                className="taskbar-press-btn w-7 h-[28px] rounded-[7px] flex items-center justify-center hover:bg-black/[0.06] dark:hover:bg-white/[0.09] transition-colors cursor-pointer border-none"
              >
                <span className="taskbar-press-icon inline-flex items-center justify-center">
                  <ChevronDown
                    className={`w-3.5 h-3.5 transition-transform ${isTrayOverflowOpen ? "rotate-180" : ""}`}
                  />
                </span>
              </button>

              <AnimatePresence>
                {isTrayOverflowOpen && (
                  <motion.div
                    ref={trayOverflowRef}
                    initial={!animateDockFlyouts ? false : { opacity: 0, y: -10, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={
                      !animateDockFlyouts
                        ? { opacity: 0, transition: { duration: 0 } }
                        : { opacity: 0, y: -10, scale: 0.96 }
                    }
                    transition={!animateDockFlyouts ? { duration: 0 } : { duration: 0.14 }}
                    style={{
                      top: `${MOBILE_TOP_BAR_HEIGHT_PX + 8}px`,
                      right: "12px",
                      backgroundColor: isLightMode
                        ? "rgba(245, 245, 247, 0.92)"
                        : "rgba(30, 32, 37, 0.92)",
                      backdropFilter: "blur(28px)",
                    }}
                    className="fixed w-[210px] p-1.5 rounded-[12px] border border-black/10 dark:border-white/[0.12] shadow-2xl space-y-0.5 z-[9500]"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        updateSetting("nativeKeyboard", !settings.nativeKeyboard);
                        setIsTrayOverflowOpen(false);
                      }}
                      className="w-full h-10 px-3 rounded-[8px] flex items-center gap-2.5 text-[12.5px] hover:bg-black/[0.06] dark:hover:bg-white/[0.08] cursor-pointer text-left border-none"
                    >
                      <Keyboard className="w-4 h-4" />
                      <span>
                        {settings.nativeKeyboard ? "Hide touch keyboard" : "Touch keyboard"}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onLaunchRoute("/project-odion");
                        setIsTrayOverflowOpen(false);
                      }}
                      className="w-full h-10 px-3 rounded-[8px] flex items-center gap-2.5 text-[12.5px] hover:bg-black/[0.06] dark:hover:bg-white/[0.08] cursor-pointer text-left border-none"
                    >
                      <SettingsIcon className="w-4 h-4" />
                      <span>SodiumOS Preferences</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        updateSetting("mobileMode", false);
                        setIsTrayOverflowOpen(false);
                      }}
                      className="w-full h-10 px-3 rounded-[8px] flex items-center gap-2.5 text-[12.5px] hover:bg-black/[0.06] dark:hover:bg-white/[0.08] cursor-pointer text-left border-none"
                    >
                      <Monitor className="w-4 h-4" />
                      <span>Switch to Desktop mode</span>
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {renderPinnedTrayControls(true)}

            <button
              id="btn-taskbar-quick-settings"
              type="button"
              onClick={() => {
                onCloseDirectCommand();
                setIsTrayOverflowOpen(false);
                setIsSearchOpen(false);
                setIsTaskViewOpen(false);
                setIsNotificationCenterOpen(false);
                setIsQuickSettingsOpen((prev) => !prev);
              }}
              aria-label="Quick settings"
              aria-expanded={isQuickSettingsOpen}
              className={`taskbar-press-btn h-[28px] px-2.5 rounded-[7px] flex items-center transition-colors cursor-pointer border-none ${
                isQuickSettingsOpen
                  ? "bg-black/10 dark:bg-white/[0.14]"
                  : "hover:bg-black/[0.06] dark:hover:bg-white/[0.09]"
              }`}
            >
              <span className="taskbar-press-icon inline-flex items-center gap-2">
                {pcQuickState.airplaneMode ? (
                  <Plane className="w-3.5 h-3.5" />
                ) : (
                  <Wifi className="w-3.5 h-3.5" />
                )}
                {isMuted ? (
                  <VolumeX className="w-3.5 h-3.5" />
                ) : (
                  <Volume2 className="w-3.5 h-3.5" />
                )}
                <Battery8 className="w-3.5 h-3.5" />
              </span>
            </button>

            {showDirectCommand && (
              <button
                id="btn-taskbar-direct-command"
                type="button"
                onClick={() => {
                  onCloseStartMenu();
                  setIsSearchOpen(false);
                  setIsQuickSettingsOpen(false);
                  setIsNotificationCenterOpen(false);
                  setIsTrayOverflowOpen(false);
                  setIsTaskViewOpen(false);
                  onToggleDirectCommand();
                }}
                aria-label="Console Direct"
                aria-expanded={isDirectCommandOpen}
                className={`taskbar-press-btn w-[28px] h-[28px] rounded-[7px] flex items-center justify-center shrink-0 transition-colors duration-150 cursor-pointer border-none ${
                  isDirectCommandOpen
                    ? "bg-black/10 dark:bg-white/[0.14]"
                    : "hover:bg-black/[0.06] dark:hover:bg-white/[0.08]"
                }`}
              >
                <span className="taskbar-press-icon inline-flex items-center justify-center">
                  {settings.framedIcons ? (
                    <MacOSDirectCommandIcon className="w-[18px] h-[18px]" />
                  ) : (
                    <img
                      src="/assets/aistudio/direct_command_6240d59d.png"
                      alt="Console Direct"
                      draggable={false}
                      className="framed-dock-icon direct-command-dock-icon w-[18px] h-[18px] object-contain select-none pointer-events-none"
                    />
                  )}
                </span>
              </button>
            )}
          </div>
        </motion.header>
      )}

      {isReimaginedDockbar && (
        <ReimaginedTopBar
          isDesktopRevealed={isDesktopRevealed}
          isLightMode={isLightMode}
          animateDock={animateDock}
          animateDockFlyouts={animateDockFlyouts}
          settings={settings}
          updateSetting={updateSetting}
          desktopTabs={desktopTabs}
          activeTabId={activeTabId}
          windowStates={windowStates}
          activeCityWeather={activeCityWeather}
          showTaskbarWidgets={showTaskbarWidgets}
          showWidgetsDetails={showWidgetsDetails}
          isWidgetsOpen={isWidgetsOpen}
          isSearchOpen={isSearchOpen}
          isQuickSettingsOpen={isQuickSettingsOpen}
          isNotificationCenterOpen={isNotificationCenterOpen}
          isStickyVisible={isStickyVisible}
          pcQuickState={{
            airplaneMode: pcQuickState.airplaneMode,
            soundMuted: isMuted,
          }}
          pinnedTrayNode={renderPinnedTrayControls(true)}
          onToggleWidgets={handleToggleWidgets}
          onWeatherMouseEnter={() => {
            if (widgetsPrefs.openOnHover && !isWidgetsOpen) {
              if (weatherHoverTimerRef.current) clearTimeout(weatherHoverTimerRef.current);
              weatherHoverTimerRef.current = setTimeout(() => {
                onCloseStartMenu();
                onCloseDirectCommand();
                setIsSearchOpen(false);
                setIsQuickSettingsOpen(false);
                setIsNotificationCenterOpen(false);
                setIsTrayOverflowOpen(false);
                setIsTaskViewOpen(false);
                setHoverTooltip(null);
                setIsWidgetsOpen(true);
              }, 300);
            }
          }}
          onWeatherMouseLeave={handleWeatherMouseLeave}
          onToggleSearch={() => {
            searchMorphOriginRef.current = null;
            setSearchMorphOrigin(null);
            setIsSearchMorphAnimating(false);
            onCloseStartMenu();
            onCloseDirectCommand();
            setIsWidgetsOpen(false);
            setIsQuickSettingsOpen(false);
            setIsNotificationCenterOpen(false);
            setIsTrayOverflowOpen(false);
            setIsTaskViewOpen(false);
            setIsSearchOpen((prev) => !prev);
          }}
          onToggleDirectCommand={() => {
            onCloseStartMenu();
            setIsSearchOpen(false);
            setIsWidgetsOpen(false);
            setIsQuickSettingsOpen(false);
            setIsNotificationCenterOpen(false);
            setIsTrayOverflowOpen(false);
            setIsTaskViewOpen(false);
            onToggleDirectCommand();
          }}
          onToggleQuickSettings={() => {
            onCloseStartMenu();
            onCloseDirectCommand();
            setIsWidgetsOpen(false);
            setIsTrayOverflowOpen(false);
            setIsSearchOpen(false);
            setIsTaskViewOpen(false);
            setIsNotificationCenterOpen(false);
            setIsQuickSettingsOpen((prev) => !prev);
          }}
          onToggleNotificationCenter={() => {
            onCloseStartMenu();
            onCloseDirectCommand();
            setIsWidgetsOpen(false);
            setIsQuickSettingsOpen(false);
            setIsTrayOverflowOpen(false);
            setIsSearchOpen(false);
            setIsTaskViewOpen(false);
            setIsNotificationCenterOpen((prev) => !prev);
          }}
          onOpenTaskView={() => {
            onCloseStartMenu();
            onCloseDirectCommand();
            setIsWidgetsOpen(false);
            setIsSearchOpen(false);
            setIsQuickSettingsOpen(false);
            setIsNotificationCenterOpen(false);
            setIsTrayOverflowOpen(false);
            setIsTaskViewOpen((prev) => !prev);
          }}
          onToggleSticky={toggleSticky}
          onLaunchRoute={onLaunchRoute}
          onLaunchNewWindow={onLaunchNewWindow}
          onFocusWindow={onFocusWindow}
          onMinimizeWindow={onMinimizeWindow}
          onToggleMaximizeWindow={onToggleMaximizeWindow}
          onCloseWindow={onCloseWindow}
          onCloseAllWindows={onCloseAllWindows}
          onShowDesktop={onShowDesktop}
          onLockScreen={onLockScreen}
          onSleepSystem={onSleepSystem}
          onRestartSystem={onRestartSystem}
          onShutdownSystem={onShutdownSystem}
          onContextMenu={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setHoverTooltip(null);
            setTaskMenu(null);
            setTaskbarContextMenu({ x: e.clientX, y: e.clientY, source: "menubar" });
          }}
        />
      )}

      {isDesktopRevealed && isAutoHideEnabled && (
        <div
          data-testid="task-dock-edge-hotspot"
          aria-hidden="true"
          onMouseEnter={handleEdgeTriggerEnter}
          onPointerEnter={handleEdgeTriggerEnter}
          onMouseLeave={handleEdgeTriggerLeave}
          onPointerLeave={handleEdgeTriggerLeave}
          style={{
            position: "fixed",
            zIndex: 8999,
            ...(taskbarLocation === "top"
              ? {
                  top: `${reimaginedTopOffset}px`,
                  left: 0,
                  right: 0,
                  height: isDockVisible ? "16px" : "6px",
                }
              : taskbarLocation === "left"
                ? {
                    left: 0,
                    top: `${effectiveMenuBarHeight}px`,
                    bottom: 0,
                    width: isDockVisible ? "16px" : "6px",
                  }
                : taskbarLocation === "right"
                  ? {
                      right: 0,
                      top: `${effectiveMenuBarHeight}px`,
                      bottom: 0,
                      width: isDockVisible ? "16px" : "6px",
                    }
                  : { bottom: 0, left: 0, right: 0, height: isDockVisible ? "16px" : "6px" }),
            background: "transparent",
          }}
        />
      )}

      <motion.footer
        ref={dockFooterRef}
        id="windows-taskbar"
        role="region"
        aria-label="Sodium Dockbar"
        data-auto-hidden={isAutoHideEnabled && !isDockVisible ? "true" : "false"}
        data-animate-flyouts={animateDockFlyouts ? "true" : "false"}
        data-dock-magnification={isDockMagnificationEnabled ? "true" : "false"}
        data-reimagined-dockbar={isReimaginedDockbar ? "true" : "false"}
        initial={!animateDock ? false : hiddenAxisPose}
        animate={isBarVisible ? { x: 0, y: 0 } : hiddenAxisPose}
        transition={
          !animateDock
            ? { duration: 0 }
            : {
                duration: isAutoHideEnabled ? 0.28 : 0.48,
                delay: !isAutoHideEnabled && isDesktopRevealed ? 0.1 : 0,
                ease: [0.22, 1, 0.36, 1],
              }
        }
        onMouseEnter={handleDockPointerEnter}
        onPointerEnter={handleDockPointerEnter}
        onMouseLeave={() => {
          handleDockPointerLeave();
          resetDockMagnification();
        }}
        onPointerLeave={() => {
          handleDockPointerLeave();
          resetDockMagnification();
        }}
        onContextMenu={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setHoverTooltip(null);
          setTaskMenu(null);
          setTaskbarContextMenu({ x: e.clientX, y: e.clientY, source: "dockbar" });
        }}
        style={{
          height: isVertical
            ? isReimaginedDockbar
              ? "fit-content"
              : undefined
            : `${taskbarThickness}px`,
          width: isVertical
            ? `${taskbarThickness}px`
            : isReimaginedDockbar
              ? "fit-content"
              : undefined,
          maxWidth: isReimaginedDockbar && !isVertical ? "calc(100vw - 24px)" : undefined,
          maxHeight:
            isReimaginedDockbar && isVertical
              ? `calc(100vh - ${effectiveMenuBarHeight + 24}px)`
              : undefined,
          marginLeft: isReimaginedDockbar && !isVertical ? "auto" : undefined,
          marginRight: isReimaginedDockbar && !isVertical ? "auto" : undefined,
          marginTop: isReimaginedDockbar && isVertical ? "auto" : undefined,
          marginBottom: isReimaginedDockbar && isVertical ? "auto" : undefined,
          bottom:
            taskbarLocation === "bottom"
              ? `${effectiveTaskbarBottom}px`
              : isVertical
                ? isFloating
                  ? "12px"
                  : "0px"
                : undefined,
          top:
            taskbarLocation === "top"
              ? `${reimaginedTopOffset + effectiveTaskbarBottom}px`
              : isVertical
                ? `${effectiveMenuBarHeight + (isFloating ? 12 : 0)}px`
                : undefined,
          left:
            taskbarLocation === "left"
              ? `${effectiveTaskbarBottom}px`
              : isReimaginedDockbar && !isVertical
                ? "0px"
                : !isVertical
                  ? isFloating
                    ? "12px"
                    : "0px"
                  : undefined,
          right:
            taskbarLocation === "right"
              ? `${effectiveTaskbarBottom}px`
              : isReimaginedDockbar && !isVertical
                ? "0px"
                : !isVertical
                  ? isFloating
                    ? "12px"
                    : "0px"
                  : undefined,
          borderRadius: isReimaginedDockbar ? "18px" : isFloating ? "10px" : "0px",
          backgroundColor: isLightMode
            ? "rgba(255, 255, 255, var(--lg-dock-opacity, 0.3))"
            : "rgba(28, 30, 36, var(--lg-dock-opacity, 0.3))",
          backdropFilter: "blur(var(--lg-dock-blur, 10px)) saturate(165%)",
          WebkitBackdropFilter: "blur(var(--lg-dock-blur, 10px)) saturate(165%)",
          border: isReimaginedDockbar
            ? isLightMode
              ? "1px solid rgba(255, 255, 255, 0.55)"
              : "1px solid rgba(255, 255, 255, 0.14)"
            : "none",
          outline: isReimaginedDockbar
            ? isLightMode
              ? "1px solid rgba(15, 23, 42, 0.08)"
              : "none"
            : isLightMode
              ? "1px solid rgba(15, 23, 42, 0.09)"
              : "1px solid rgba(255, 255, 255, 0.14)",
          outlineOffset: "0px",
          boxShadow: isReimaginedDockbar
            ? isLightMode
              ? "0 12px 32px rgba(15, 23, 42, 0.16), 0 2px 8px rgba(15, 23, 42, 0.08)"
              : "0 14px 36px rgba(0, 0, 0, 0.48), 0 2px 10px rgba(0, 0, 0, 0.28)"
            : "none",
        }}
        className={`fixed z-[9000] border-0 flex ${
          isMobileMode
            ? "flex-row items-center justify-center px-4"
            : isReimaginedDockbar
              ? isVertical
                ? "flex-col items-center justify-center py-2.5 px-1"
                : "flex-row items-center justify-center px-2.5"
              : isVertical
                ? "flex-col items-center justify-between py-2 px-1"
                : "flex-row items-center justify-between px-2 sm:px-3"
        } select-none text-[#111827] dark:text-white transition-[left,right,top,bottom,border-radius,height,width,box-shadow] duration-200 ease-out ${
          isFloating || isReimaginedDockbar ? "windows-taskbar-floating" : ""
        } ${isBarVisible ? "" : "pointer-events-none"}`}
      >
        {/* 1. Left / Top: Weather Widget (hidden in Mobile mode, Reimagined Dockbar mode, or when alignment is left) */}
        {!isMobileMode && !isReimaginedDockbar && !isLeftAligned && showTaskbarWidgets && (
          <button
            id="btn-taskbar-weather"
            type="button"
            onClick={handleToggleWidgets}
            onMouseEnter={handleWeatherMouseEnter}
            onMouseLeave={handleWeatherMouseLeave}
            aria-expanded={isWidgetsOpen}
            aria-label="Widgets"
            className={`taskbar-press-btn ${
              isVertical
                ? "flex flex-col items-center justify-center w-full py-1 px-0.5"
                : `hidden md:flex items-center ${isFloating ? (taskbarScale === "small" ? "h-[32px]" : "h-[38px]") : "h-[40px]"} ${showWidgetsDetails ? "px-2.5" : "px-2"}`
            } rounded-[6px] transition-colors duration-150 cursor-pointer border-0 outline-none focus:outline-none shrink-0 text-left ${
              isWidgetsOpen
                ? "bg-black/[0.08] dark:bg-white/[0.12]"
                : "hover:bg-black/[0.06] dark:hover:bg-white/[0.08]"
            }`}
          >
            {isVertical ? (
              <span className="taskbar-press-icon flex flex-col items-center gap-0.5">
                <div
                  id="windows-taskbar-weather-sun"
                  className="w-7 h-7 shrink-0 flex items-center justify-center"
                >
                  <TaskbarWeatherIcon
                    temp={activeCityWeather.temp}
                    condition={activeCityWeather.condition}
                    weatherCode={activeCityWeather.weatherCode}
                    isDay={activeCityWeather.isDay}
                    className="w-7 h-7"
                  />
                </div>
                {showWidgetsDetails && (
                  <span className="text-[10px] font-medium tabular-nums leading-none">
                    {activeCityWeather.temp}°
                  </span>
                )}
              </span>
            ) : (
              <span className="taskbar-press-icon flex items-center gap-2.5">
                <div
                  id="windows-taskbar-weather-sun"
                  className={`${taskbarScale === "small" ? "w-7 h-7" : "w-8 h-8"} shrink-0 flex items-center justify-center`}
                >
                  <TaskbarWeatherIcon
                    temp={activeCityWeather.temp}
                    condition={activeCityWeather.condition}
                    weatherCode={activeCityWeather.weatherCode}
                    isDay={activeCityWeather.isDay}
                    className={taskbarScale === "small" ? "w-7 h-7" : "w-8 h-8"}
                  />
                </div>
                {showWidgetsDetails && (
                  <div className="leading-tight">
                    <div className="text-[12px] font-medium tabular-nums">
                      {activeCityWeather.temp}°C
                    </div>
                    <div className="text-[11px] text-black/65 dark:text-white/70">
                      {activeCityWeather.conditionLabel}
                    </div>
                  </div>
                )}
              </span>
            )}
          </button>
        )}

        {/* 2. Main Cluster: Start + Search + Task View + App Icons (or Mobile: Search - Start - Task View) */}
        <LayoutGroup id="windows-taskbar-icons">
          <div
            ref={dockClusterRef}
            onPointerMove={handleDockClusterPointerMove}
            onMouseMove={handleDockClusterPointerMove}
            onPointerLeave={resetDockMagnification}
            onMouseLeave={resetDockMagnification}
            className={
              isMobileMode
                ? "flex items-center justify-center gap-7 w-full max-w-[340px] mx-auto"
                : isReimaginedDockbar
                  ? isVertical
                    ? `flex flex-col items-center gap-1 w-full min-h-0 max-h-full ${
                        isDockMagnificationEnabled
                          ? "overflow-visible"
                          : "overflow-y-auto overflow-x-hidden"
                      } no-scrollbar justify-center`
                    : "flex items-center gap-1 sm:gap-1.5 min-w-0 max-w-full max-md:overflow-x-auto md:overflow-visible no-scrollbar justify-center"
                  : `flex items-center gap-1 ${
                      isVertical
                        ? `flex-col w-full flex-1 min-h-0 max-h-full ${
                            isDockMagnificationEnabled
                              ? "overflow-visible"
                              : "overflow-y-auto overflow-x-hidden"
                          } no-scrollbar ${isLeftAligned ? "justify-start" : "justify-center"}`
                        : `sm:gap-1.5 flex-1 min-w-0 max-w-full max-md:overflow-x-auto md:overflow-visible no-scrollbar ${
                            isLeftAligned
                              ? "justify-start"
                              : "justify-center md:flex-none md:absolute md:left-1/2 md:-translate-x-1/2"
                          }`
                    }`
            }
          >
            {/* Desktop order: Start first */}
            {!isMobileMode && startButtonEl}

            {/* Search Box or Search Icon Button based on taskbarSearchStyle (on top bar in Reimagined Dockbar) */}
            {!isReimaginedDockbar && showTaskbarSearch && (
              <motion.div
                ref={searchBoxRef}
                layout={animateDock ? "position" : false}
                transition={{ layout: taskbarLayoutTransition }}
                className="relative shrink-0"
              >
                {isSearchButtonMode ? (
                  <button
                    id="windows-taskbar-search-btn"
                    type="button"
                    data-dock-mag-item="true"
                    onClick={() => {
                      searchMorphOriginRef.current = null;
                      setSearchMorphOrigin(null);
                      setIsSearchMorphAnimating(false);
                      onCloseStartMenu();
                      onCloseDirectCommand();
                      setIsQuickSettingsOpen(false);
                      setIsNotificationCenterOpen(false);
                      setIsTrayOverflowOpen(false);
                      setIsTaskViewOpen(false);
                      setIsSearchOpen((prev) => !prev);
                    }}
                    onMouseEnter={(e) => {
                      if (!isMobileMode) showTooltip("Search", e);
                    }}
                    onMouseLeave={() => setHoverTooltip(null)}
                    aria-label="Search"
                    aria-expanded={isSearchOpen}
                    className={`taskbar-press-btn ${
                      isMobileMode
                        ? "min-w-[60px] h-[42px] rounded-[10px]"
                        : `${btnSizeClass} rounded-[6px]`
                    } flex items-center justify-center shrink-0 transition-colors duration-150 cursor-pointer border-none ${
                      isSearchOpen
                        ? "bg-black/10 dark:bg-white/[0.14]"
                        : isDockMagnificationEnabled
                          ? "bg-transparent"
                          : "hover:bg-black/[0.06] dark:hover:bg-white/[0.08]"
                    }`}
                  >
                    <span className="taskbar-press-icon inline-flex items-center justify-center">
                      {settings.refreshedSearchIcon ? (
                        <img
                          src={
                            isSearchOpen
                              ? "https://hebbkx1anhila5yf.public.blob.vercel-storage.com/Focused.png-C6h07cJuZkQ7qxr3AwmqXxINQya0tI.x-icon"
                              : isLightMode
                                ? "https://hebbkx1anhila5yf.public.blob.vercel-storage.com/Light.png-HoVpbl8N1AMI4rRIqBouhKXe4NoTxd.x-icon"
                                : "https://hebbkx1anhila5yf.public.blob.vercel-storage.com/Dark.png-5e1aw6TgUECnUtZ4mPQmegFRSvNg6x.x-icon"
                          }
                          alt=""
                          aria-hidden="true"
                          draggable={false}
                          className={`${isMobileMode ? "w-[22px] h-[22px]" : appIconSizeClass} object-contain shrink-0 pointer-events-none select-none`}
                        />
                      ) : (
                        <FluentSearchIcon
                          className={`${isMobileMode ? "w-[22px] h-[22px]" : appIconSizeClass} text-[#374151] dark:text-white/90 shrink-0`}
                        />
                      )}
                    </span>
                  </button>
                ) : (
                  <form
                    id="windows-taskbar-search-box"
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (searchQuery.trim() && searchResults.length > 0) {
                        handleSelectSearchResult(searchResults[0]);
                      } else {
                        searchMorphOriginRef.current = null;
                        setSearchMorphOrigin(null);
                        setIsSearchMorphAnimating(false);
                        setIsSearchOpen(true);
                      }
                    }}
                    style={{
                      backgroundColor: isLightMode
                        ? isSearchOpen
                          ? "rgba(255, 255, 255, 0.85)"
                          : "rgba(255, 255, 255, 0.80)"
                        : "rgba(255, 255, 255, 0.10)",
                      border: "none",
                      outline: "none",
                      boxShadow: "none",
                    }}
                    className={`${searchBoxHeightClass} w-[118px] sm:w-[168px] rounded-full flex items-center pl-3 pr-1 gap-2 transition-colors !border-0 !outline-none focus:!outline-none focus-within:!outline-none ring-0 focus-within:ring-0`}
                  >
                    {settings.refreshedSearchIcon ? (
                      <img
                        src={
                          isSearchOpen
                            ? "https://hebbkx1anhila5yf.public.blob.vercel-storage.com/Focused.png-C6h07cJuZkQ7qxr3AwmqXxINQya0tI.x-icon"
                            : isLightMode
                              ? "https://hebbkx1anhila5yf.public.blob.vercel-storage.com/Light.png-HoVpbl8N1AMI4rRIqBouhKXe4NoTxd.x-icon"
                              : "https://hebbkx1anhila5yf.public.blob.vercel-storage.com/Dark.png-5e1aw6TgUECnUtZ4mPQmegFRSvNg6x.x-icon"
                        }
                        alt=""
                        aria-hidden="true"
                        draggable={false}
                        className="w-[16px] h-[16px] object-contain shrink-0 pointer-events-none select-none"
                      />
                    ) : (
                      <FluentSearchIcon className="w-[12px] h-[12px] text-[#374151] dark:text-white/90 shrink-0" />
                    )}
                    <input
                      type="text"
                      value={searchQuery}
                      onFocus={() => {
                        searchMorphOriginRef.current = null;
                        setSearchMorphOrigin(null);
                        setIsSearchMorphAnimating(false);
                        onCloseStartMenu();
                        onCloseDirectCommand();
                        setIsQuickSettingsOpen(false);
                        setIsNotificationCenterOpen(false);
                        setIsTrayOverflowOpen(false);
                        setIsTaskViewOpen(false);
                        setIsSearchOpen(true);
                      }}
                      onClick={() => {
                        searchMorphOriginRef.current = null;
                        setSearchMorphOrigin(null);
                        setIsSearchMorphAnimating(false);
                        onCloseStartMenu();
                        onCloseDirectCommand();
                        setIsSearchOpen(true);
                      }}
                      onChange={(e) => {
                        setSearchQuery(e.target.value);
                        setShowAllResults(false);
                        setIsSearchOpen(true);
                      }}
                      placeholder="Search here"
                      className="flex-1 min-w-0 !bg-transparent text-[12.5px] text-[#111827] dark:text-white placeholder-[#111827] dark:placeholder-white/80 !outline-none focus:!outline-none !border-none !border-b-0 !shadow-none"
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        onClick={() => setSearchQuery("")}
                        aria-label="Clear search"
                        className="w-5 h-5 rounded-full flex items-center justify-center hover:bg-black/10 dark:hover:bg-white/15 cursor-pointer border-none bg-transparent"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    )}
                  </form>
                )}
              </motion.div>
            )}

            {/* Straight Slide-Up or Start-Morph Search UI Card */}
            {typeof document !== "undefined" &&
              createPortal(
                <AnimatePresence
                  onExitComplete={() => {
                    searchMorphOriginRef.current = null;
                    setSearchMorphOrigin(null);
                    setIsSearchMorphAnimating(false);
                  }}
                >
                  {isSearchOpen &&
                    (() => {
                      const morphOrigin = searchMorphOriginRef.current ?? searchMorphOrigin;
                      const useWidthHeightMorph = Boolean(morphOrigin && animateDockFlyouts);
                      const searchFlyoutAtTop = isReimaginedDockbar || taskbarLocation === "top";
                      return (
                        <motion.div
                          key="windows-taskbar-search-flyout-wrapper"
                          initial={
                            !animateDockFlyouts
                              ? false
                              : useWidthHeightMorph
                                ? { x: 0, y: 0, opacity: 1 }
                                : searchFlyoutAtTop
                                  ? { y: "-100%" }
                                  : taskbarLocation === "left"
                                    ? { x: "-100%" }
                                    : taskbarLocation === "right"
                                      ? { x: "100%" }
                                      : { y: "100%" }
                          }
                          animate={{
                            x: 0,
                            y: 0,
                            opacity: 1,
                            transition: !animateDockFlyouts
                              ? { duration: 0 }
                              : { duration: 0.34, ease: [0.22, 1, 0.36, 1] },
                          }}
                          exit={
                            !animateDockFlyouts
                              ? undefined
                              : {
                                  ...(searchFlyoutAtTop
                                    ? { y: "-100%" }
                                    : taskbarLocation === "left"
                                      ? { x: "-100%" }
                                      : taskbarLocation === "right"
                                        ? { x: "100%" }
                                        : { y: "100%" }),
                                  transition: { duration: 0.26, ease: [0.4, 0, 0.2, 1] },
                                }
                          }
                          style={{
                            zIndex: 8990,
                            paddingBottom:
                              taskbarLocation === "bottom" ? `${flyoutBottomOffset}px` : undefined,
                            paddingTop: isMobileMode
                              ? `${MOBILE_TOP_BAR_HEIGHT_PX + 8}px`
                              : isReimaginedDockbar
                                ? taskbarLocation === "top"
                                  ? `${REIMAGINED_TOP_BAR_HEIGHT_PX + taskbarThickness + 8}px`
                                  : `${REIMAGINED_TOP_BAR_HEIGHT_PX + 8}px`
                                : taskbarLocation === "top"
                                  ? `${flyoutBottomOffset}px`
                                  : undefined,
                            paddingLeft:
                              !isReimaginedDockbar && taskbarLocation === "left"
                                ? `${flyoutBottomOffset}px`
                                : isReimaginedDockbar && taskbarLocation === "left"
                                  ? `${taskbarThickness + 12}px`
                                  : undefined,
                            paddingRight:
                              !isReimaginedDockbar && taskbarLocation === "right"
                                ? `${flyoutBottomOffset}px`
                                : isReimaginedDockbar && taskbarLocation === "right"
                                  ? `${taskbarThickness + 12}px`
                                  : undefined,
                          }}
                          className={`fixed pointer-events-none flex ${
                            searchFlyoutAtTop
                              ? `top-0 inset-x-0 px-3 ${isLeftAligned ? "justify-center md:justify-start" : "justify-center"}`
                              : taskbarLocation === "left"
                                ? `left-0 inset-y-0 py-3 ${isLeftAligned ? "items-start" : "items-center"}`
                                : taskbarLocation === "right"
                                  ? `right-0 inset-y-0 py-3 justify-end ${isLeftAligned ? "items-start" : "items-center"}`
                                  : `bottom-0 inset-x-0 px-3 ${isLeftAligned ? "justify-center md:justify-start" : "justify-center"}`
                          }`}
                        >
                          <motion.div
                            ref={searchFlyoutRef}
                            id="windows-taskbar-search-flyout"
                            data-morph-from-start={morphOrigin ? "true" : "false"}
                            data-morph-source-width={
                              morphOrigin ? String(Math.round(morphOrigin.sourceWidth)) : undefined
                            }
                            data-morph-source-height={
                              morphOrigin ? String(Math.round(morphOrigin.sourceHeight)) : undefined
                            }
                            initial={
                              useWidthHeightMorph && morphOrigin
                                ? {
                                    width: morphOrigin.sourceWidth,
                                    height: morphOrigin.sourceHeight,
                                    opacity: 1,
                                    boxShadow: "0 18px 48px rgba(0, 0, 0, 0.28)",
                                  }
                                : false
                            }
                            animate={
                              useWidthHeightMorph && morphOrigin
                                ? {
                                    width: morphOrigin.targetWidth,
                                    height: isSearchMorphAnimating
                                      ? (searchFlyoutTargetHeight ?? "auto")
                                      : "auto",
                                    opacity: 1,
                                    boxShadow: "0 0px 0px rgba(0, 0, 0, 0)",
                                    transition: {
                                      width: { duration: 0.38, ease: [0.16, 1, 0.3, 1] },
                                      height: { duration: 0.38, ease: [0.16, 1, 0.3, 1] },
                                      boxShadow: { duration: 0.34, ease: "easeOut" },
                                    },
                                  }
                                : undefined
                            }
                            onAnimationComplete={() => {
                              if (isSearchMorphAnimating) {
                                setIsSearchMorphAnimating(false);
                              }
                            }}
                            style={{
                              maxWidth: isSearchMorphAnimating ? "calc(100vw - 24px)" : undefined,
                              willChange: isSearchMorphAnimating ? "width, height" : undefined,
                              backgroundColor: isLightMode
                                ? "rgba(235, 240, 248, 0.84)"
                                : "rgba(32, 35, 42, 0.86)",
                              backdropFilter: "blur(38px) saturate(175%)",
                              WebkitBackdropFilter: "blur(38px) saturate(175%)",
                            }}
                            className={`pointer-events-auto ${
                              isSearchMorphAnimating
                                ? "shrink-0"
                                : `w-full ${isMobileMode ? "max-w-[440px]" : "max-w-[396px]"}`
                            } rounded-[14px] border-0 outline-none shadow-none overflow-hidden flex ${
                              searchFlyoutAtTop ? "flex-col-reverse" : "flex-col"
                            }`}
                          >
                            {/* Upper Frosted Results List with smooth lengthen/shorten height transition */}
                            <motion.div
                              data-testid="search-results-height-panel"
                              initial={false}
                              animate={
                                !isSearchMorphAnimating &&
                                searchResultsHeight !== null &&
                                animateDockFlyouts
                                  ? { height: searchResultsHeight }
                                  : undefined
                              }
                              transition={
                                !animateDockFlyouts || isSearchMorphAnimating
                                  ? { duration: 0 }
                                  : { duration: 0.28, ease: [0.22, 1, 0.36, 1] }
                              }
                              className={`${isSearchMorphAnimating ? "flex-auto min-h-0 " : ""}${
                                isMobileMode
                                  ? `max-h-[calc(100vh-${MOBILE_TOP_BAR_HEIGHT_PX + MOBILE_TASKBAR_HEIGHT_PX + 74}px)] overflow-y-auto search-menu-scroller`
                                  : "max-h-[min(420px,calc(100vh-140px))] overflow-y-auto search-menu-scroller"
                              }`}
                            >
                              <motion.div
                                ref={searchResultsInnerRef}
                                initial={useWidthHeightMorph ? { opacity: 0, y: 6 } : false}
                                animate={{ opacity: 1, y: 0 }}
                                transition={
                                  useWidthHeightMorph
                                    ? { duration: 0.24, delay: 0.04, ease: [0.22, 1, 0.36, 1] }
                                    : { duration: 0 }
                                }
                                className="p-2 space-y-0.5"
                              >
                                {!searchQuery.trim() && showRecentHistory && (
                                  <div
                                    data-search-category-heading="true"
                                    className="px-3 pt-1 pb-1 text-[11.5px] font-semibold text-black/70 dark:text-[#ffffff] select-none"
                                  >
                                    <span>Recent searches</span>
                                  </div>
                                )}
                                {!searchQuery.trim() &&
                                  showRecentHistory &&
                                  searchHistory.length === 0 && (
                                    <div className="px-3 py-5 text-center text-[12px] text-black/55 dark:text-white/55 select-none">
                                      No recent searches yet
                                    </div>
                                  )}
                                {dynamicSearchPreview && (
                                  <TaskbarSearchPreviewCard
                                    preview={dynamicSearchPreview}
                                    isLightMode={isLightMode}
                                    weatherIcon={
                                      dynamicSearchPreview.kind === "weather" ? (
                                        <TaskbarWeatherIcon
                                          temp={dynamicSearchPreview.tempC}
                                          condition={dynamicSearchPreview.condition}
                                          weatherCode={dynamicSearchPreview.weatherCode}
                                          isDay={dynamicSearchPreview.isDay}
                                          className="w-16 h-16 shrink-0"
                                        />
                                      ) : undefined
                                    }
                                    onExecuteCta={handleExecuteDynamicPreviewCta}
                                    onExecutePowerAction={executePowerAction}
                                    onSliderChange={handleDynamicPreviewSliderChange}
                                    onToggleChange={handleDynamicPreviewToggleChange}
                                    onOpenSettingsSection={(section) => {
                                      onLaunchRoute("/project-odion", { appSection: section });
                                      setIsSearchOpen(false);
                                      setShowAllResults(false);
                                    }}
                                  />
                                )}
                                {(() => {
                                  const initialVisibleCount = dynamicSearchPreview
                                    ? 3
                                    : !searchQuery.trim() && !showRecentHistory
                                      ? 7
                                      : 8;
                                  const visibleItems = (() => {
                                    if (
                                      !searchQuery.trim() &&
                                      showRecentHistory &&
                                      searchHistory.length === 0 &&
                                      searchCategoryFilter === "All"
                                    ) {
                                      return [];
                                    }
                                    if (
                                      showAllResults ||
                                      searchResults.length <= initialVisibleCount
                                    ) {
                                      return searchResults;
                                    }
                                    if (!searchQuery.trim() || searchCategoryFilter !== "All") {
                                      return searchResults.slice(0, initialVisibleCount);
                                    }
                                    const buckets = new Map<
                                      SearchMenuCategory,
                                      SearchAspectItem[]
                                    >();
                                    for (const cat of SEARCH_MENU_CATEGORIES) {
                                      buckets.set(cat, []);
                                    }
                                    for (const item of searchResults) {
                                      buckets.get(getSearchItemCategory(item))?.push(item);
                                    }
                                    const picked = new Set<SearchAspectItem>();
                                    for (const cat of SEARCH_MENU_CATEGORIES) {
                                      if (picked.size >= initialVisibleCount) break;
                                      const list = buckets.get(cat)!;
                                      if (list.length > 0) picked.add(list[0]!);
                                    }
                                    let round = 1;
                                    while (picked.size < initialVisibleCount) {
                                      let addedInRound = false;
                                      for (const cat of SEARCH_MENU_CATEGORIES) {
                                        if (picked.size >= initialVisibleCount) break;
                                        const list = buckets.get(cat)!;
                                        if (round < list.length) {
                                          picked.add(list[round]!);
                                          addedInRound = true;
                                        }
                                      }
                                      if (!addedInRound) break;
                                      round += 1;
                                    }
                                    return searchResults.filter((item) => picked.has(item));
                                  })();
                                  if (visibleItems.length === 0 && !dynamicSearchPreview) {
                                    if (searchCategoryFilter !== "All") {
                                      return (
                                        <div className="px-3 py-5 text-center space-y-2 select-none">
                                          <div className="text-[12px] text-black/60 dark:text-white/60">
                                            No results in {searchCategoryFilter}
                                          </div>
                                          <button
                                            type="button"
                                            onClick={() => setSearchCategoryFilter("All")}
                                            className="px-2.5 py-1 rounded-[6px] text-[11.5px] font-medium text-[#005fb8] dark:text-[#4cc2ff] bg-[#005fb8]/10 dark:bg-[#4cc2ff]/15 hover:bg-[#005fb8]/20 cursor-pointer border-none"
                                          >
                                            Show all categories
                                          </button>
                                        </div>
                                      );
                                    }
                                    if (searchQuery.trim() || !showRecentHistory) {
                                      return (
                                        <div className="px-3 py-5 text-center space-y-1.5 select-none">
                                          <div className="text-[12px] text-black/60 dark:text-white/65">
                                            No matching search categories enabled
                                          </div>
                                          <button
                                            type="button"
                                            onClick={() => {
                                              onLaunchRoute("/project-odion", {
                                                appSection: "accessibility",
                                              });
                                              setIsSearchOpen(false);
                                            }}
                                            className="px-2.5 py-1 rounded-[6px] text-[11.5px] font-medium text-[#005fb8] dark:text-[#4cc2ff] bg-[#005fb8]/10 dark:bg-[#4cc2ff]/15 hover:bg-[#005fb8]/20 cursor-pointer border-none"
                                          >
                                            Manage in Accessibility settings
                                          </button>
                                        </div>
                                      );
                                    }
                                  }

                                  const showCategoryHeaders = !(
                                    !searchQuery.trim() &&
                                    showRecentHistory &&
                                    searchCategoryFilter === "All"
                                  );
                                  const groupedSections = showCategoryHeaders
                                    ? SEARCH_MENU_CATEGORIES.map((category) => ({
                                        category,
                                        items: visibleItems.filter(
                                          (item) => getSearchItemCategory(item) === category,
                                        ),
                                      })).filter((group) => group.items.length > 0)
                                    : [
                                        {
                                          category: null as SearchMenuCategory | null,
                                          items: visibleItems,
                                        },
                                      ];

                                  let runningIndex = 0;
                                  return groupedSections.map((group) => (
                                    <div
                                      key={group.category || "recent-history"}
                                      data-search-category={group.category || undefined}
                                      className="space-y-0.5"
                                    >
                                      {group.category && (
                                        <div
                                          data-search-category-heading="true"
                                          className="px-3 pt-1.5 pb-0.5 text-[11px] font-semibold tracking-[0.01em] text-black/70 dark:text-[#ffffff] select-none"
                                        >
                                          {group.category}
                                        </div>
                                      )}
                                      {group.items.map((item) => {
                                        const index = runningIndex++;
                                        const matchedChannelLogo =
                                          item.logo ||
                                          channels.find((c) => {
                                            const q = item.title
                                              .trim()
                                              .toLowerCase()
                                              .replace(/[-_\s]/g, "");
                                            return (
                                              q === c.name.toLowerCase().replace(/[-_\s]/g, "") ||
                                              q === c.slug.toLowerCase().replace(/[-_\s]/g, "")
                                            );
                                          })?.logo;

                                        const normalizedSubtitle =
                                          item.subtitle === "Switch page" ? "Open" : item.subtitle;
                                        const isOpenItem = normalizedSubtitle === "Open";
                                        const matchedAspectAppId =
                                          item.startAppId ||
                                          (isOpenItem
                                            ? appAspects.find(
                                                (a) =>
                                                  a.title.toLowerCase() ===
                                                  item.title.toLowerCase(),
                                              )?.startAppId
                                            : undefined);
                                        const startAppIconRenderer = matchedAspectAppId
                                          ? START_APP_ICONS[matchedAspectAppId]
                                          : undefined;
                                        const startAppIconCls =
                                          matchedAspectAppId === "app-craftmine" ||
                                          matchedAspectAppId === "app-settings"
                                            ? "w-5 h-5 [&_img]:!w-[88%] [&_img]:!h-[88%] [&_svg]:!w-[88%] [&_svg]:!h-[88%]"
                                            : "w-5 h-5";

                                        const resolveDragPayload = (): SodiumDragPayload | null => {
                                          if (item.dragPayload) {
                                            return item.dragPayload;
                                          }
                                          const routeMap: Record<
                                            string,
                                            { route: string; appId?: string }
                                          > = {
                                            "page-watch": { route: "/live-tv", appId: "app-watch" },
                                            "page-channels": {
                                              route: "/channels",
                                              appId: "app-channels",
                                            },
                                            "page-favs": {
                                              route: "/favorites",
                                              appId: "app-favorites",
                                            },
                                            "page-craftmine": {
                                              route: "/craftmine",
                                              appId: "app-craftmine",
                                            },
                                            "page-photopea": {
                                              route: "/photopea",
                                              appId: "app-photopea",
                                            },
                                            "page-vtvgo": {
                                              route: "/vtvgo",
                                              appId: "app-vtvgo",
                                            },
                                            "page-wikipedia": {
                                              route: "/wikipedia",
                                              appId: "app-wikipedia",
                                            },
                                            "page-photos": {
                                              route: "/photos",
                                              appId: "app-photos",
                                            },
                                            "page-draws": { route: "/draws", appId: "app-draws" },
                                            "page-notes": {
                                              route: "/notepad",
                                              appId: "app-notepad",
                                            },
                                            "page-screenbox": {
                                              route: "/screenbox",
                                              appId: "app-screenbox",
                                            },
                                            "page-camera": {
                                              route: "/camera",
                                              appId: "app-camera",
                                            },
                                            "page-calculator": {
                                              route: "/calculator",
                                              appId: "app-calculator",
                                            },
                                            "page-weather": {
                                              route: "/weather",
                                              appId: "app-weather",
                                            },
                                            "page-clock": { route: "/clock", appId: "app-clock" },
                                            "page-sound-memos": {
                                              route: "/sound-memos",
                                              appId: "app-sound-memos",
                                            },
                                            "page-file-explorer": {
                                              route: "/flower",
                                              appId: "app-flower",
                                            },
                                            "page-notepad": {
                                              route: "/notepad",
                                              appId: "app-notepad",
                                            },
                                            "page-html-writer": {
                                              route: "/html-writer",
                                              appId: "app-html-writer",
                                            },
                                            "page-project-odion": {
                                              route: "/project-odion",
                                              appId: "app-project-odion",
                                            },
                                            "page-screensight": {
                                              route: "/screensight",
                                              appId: "app-screensight",
                                            },
                                            "page-task-manager": {
                                              route: "/activity-monitor",
                                              appId: "app-activity-monitor",
                                            },
                                            "trending-craftmine": {
                                              route: "/craftmine",
                                              appId: "app-craftmine",
                                            },
                                            "trending-memories": {
                                              route: "/photos",
                                              appId: "app-photos",
                                            },
                                            "action-create-new-note": {
                                              route: "/notepad",
                                              appId: "app-notepad",
                                            },
                                            "action-toggle-sticky-widget": {
                                              route: "/notepad",
                                              appId: "app-notepad",
                                            },
                                            "tool-sodver": {
                                              route: "/sodver",
                                              appId: "app-sodver",
                                            },
                                          };
                                          const mapped = routeMap[item.id];
                                          if (mapped) {
                                            return {
                                              kind: "app",
                                              appId: item.startAppId || mapped.appId,
                                              label: item.title,
                                              route: mapped.route,
                                            };
                                          }
                                          if (item.id === "tool-discord") {
                                            return {
                                              kind: "app",
                                              appId: "app-discord",
                                              label: item.title,
                                              route: "/home",
                                              externalUrl: "https://discord.gg/wcdjaDDayK",
                                            };
                                          }
                                          if (item.id.startsWith("channel-")) {
                                            const chId = item.id.slice("channel-".length);
                                            const ch = channels.find((c) => c.id === chId);
                                            if (ch) {
                                              return {
                                                kind: "channel",
                                                channelId: ch.id,
                                                slug: ch.slug,
                                                name: ch.name,
                                                logo: ch.logo,
                                                category: ch.category,
                                              };
                                            }
                                          }
                                          if (item.id === "trending-vtv1-hd") {
                                            const ch = channels.find(
                                              (c) =>
                                                c.slug.toLowerCase().includes("vtv1") ||
                                                c.name.toLowerCase().includes("vtv1"),
                                            );
                                            return {
                                              kind: "channel",
                                              channelId: ch?.id || "vtv1-hd",
                                              slug: ch?.slug || "vtv1-hd",
                                              name: ch?.name || "VTV1 HD",
                                              logo: ch?.logo || matchedChannelLogo,
                                              category: ch?.category,
                                            };
                                          }
                                          if (item.id.startsWith("note-")) {
                                            const noteId = item.id.slice("note-".length);
                                            const n = notes.find((nt) => nt.id === noteId);
                                            if (n) {
                                              return {
                                                kind: "note",
                                                noteId: n.id,
                                                title: n.title || "Untitled Note",
                                                colorId: n.colorId,
                                              };
                                            }
                                          }
                                          if (item.id.startsWith("gallery-")) {
                                            const gId = item.id.slice("gallery-".length);
                                            const g = galleryItems.find((gi) => gi.id === gId);
                                            if (g) {
                                              return {
                                                kind: "file",
                                                name: g.title,
                                                fileKind: g.type,
                                                mediaUrl: g.url,
                                                thumbnailUrl:
                                                  g.thumbnailUrl ||
                                                  (g.type === "image" ? g.url : undefined),
                                                linkedSource: "gallery",
                                                linkedId: g.id,
                                                targetRoute: "/photos",
                                              };
                                            }
                                          }
                                          if (
                                            item.type === "setting-toggle" ||
                                            item.type === "setting"
                                          ) {
                                            return {
                                              kind: "setting",
                                              title: item.title,
                                              route: item.keywords?.includes("insider")
                                                ? "/test"
                                                : "/project-odion",
                                            };
                                          }
                                          if (item.type === "history") {
                                            const matched = appAspects.find(
                                              (a) =>
                                                a.title.toLowerCase() === item.title.toLowerCase(),
                                            );
                                            if (matched?.startAppId) {
                                              return {
                                                kind: "app",
                                                appId: matched.startAppId,
                                                label: matched.title,
                                                route: routeMap[matched.id]?.route || "/",
                                              };
                                            }
                                          }
                                          return null;
                                        };

                                        const dragPayload = resolveDragPayload();

                                        return (
                                          <div
                                            key={`${item.id}-${searchQuery}-${index}`}
                                            draggable={Boolean(dragPayload)}
                                            onDragStart={(e) => {
                                              if (dragPayload) setSodiumDragData(e, dragPayload);
                                            }}
                                            onClick={() =>
                                              !isClearingHistory && handleSelectSearchResult(item)
                                            }
                                            title={item.title}
                                            className="w-full min-h-[48px] px-3 py-2 rounded-[8px] flex items-center gap-3.5 text-left text-[#111827] dark:text-white hover:bg-black/[0.06] dark:hover:bg-white/[0.08] active:bg-black/[0.09] dark:active:bg-white/[0.12] transition-colors cursor-pointer group select-none"
                                          >
                                            <div className="w-5 h-5 flex items-center justify-center shrink-0">
                                              {item.suggestionCategory === "folder" ? (
                                                <svg
                                                  className="w-5 h-5"
                                                  viewBox="0 0 24 24"
                                                  fill="none"
                                                >
                                                  <path
                                                    d="M2.5 6.5C2.5 5.4 3.4 4.5 4.5 4.5H9.4L11.2 6.5H19.5C20.6 6.5 21.5 7.4 21.5 8.5V17.5C21.5 18.6 20.6 19.5 19.5 19.5H4.5C3.4 19.5 2.5 18.6 2.5 17.5V6.5Z"
                                                    fill="#F6D052"
                                                    stroke="#D99B1E"
                                                    strokeWidth="0.9"
                                                  />
                                                  <path
                                                    d="M2.5 9.5H21.5V17.5C21.5 18.6 20.6 19.5 19.5 19.5H4.5C3.4 19.5 2.5 18.6 2.5 17.5V9.5Z"
                                                    fill="#FBE178"
                                                  />
                                                </svg>
                                              ) : item.suggestionCategory === "image" ? (
                                                matchedChannelLogo ? (
                                                  <img
                                                    src={matchedChannelLogo}
                                                    alt=""
                                                    referrerPolicy="no-referrer"
                                                    onError={(e) => {
                                                      (
                                                        e.currentTarget as HTMLImageElement
                                                      ).style.display = "none";
                                                    }}
                                                    className="w-5 h-5 object-cover rounded-[4px]"
                                                  />
                                                ) : (
                                                  <ImageIcon
                                                    className="w-4 h-4 text-[#0ea5e9]"
                                                    strokeWidth={1.8}
                                                  />
                                                )
                                              ) : item.suggestionCategory === "file" ? (
                                                item.fileExt === "XLSX" ? (
                                                  <FileSpreadsheet
                                                    className="w-4 h-4 text-[#16a34a]"
                                                    strokeWidth={1.85}
                                                  />
                                                ) : item.fileExt === "PPTX" ? (
                                                  <Presentation
                                                    className="w-4 h-4 text-[#ea580c]"
                                                    strokeWidth={1.85}
                                                  />
                                                ) : item.fileExt === "HTML" ? (
                                                  <Code2
                                                    className="w-4 h-4 text-[#0284c7]"
                                                    strokeWidth={1.85}
                                                  />
                                                ) : item.fileExt === "NOTE" ? (
                                                  <StickyNote
                                                    className="w-4 h-4 text-[#d97706]"
                                                    strokeWidth={1.85}
                                                  />
                                                ) : (
                                                  <FileText
                                                    className="w-4 h-4 text-[#2563eb]"
                                                    strokeWidth={1.85}
                                                  />
                                                )
                                              ) : matchedChannelLogo ? (
                                                <img
                                                  src={matchedChannelLogo}
                                                  alt=""
                                                  referrerPolicy="no-referrer"
                                                  onError={(e) => {
                                                    (
                                                      e.currentTarget as HTMLImageElement
                                                    ).style.display = "none";
                                                  }}
                                                  className="w-5 h-5 object-contain rounded-[3px]"
                                                />
                                              ) : item.suggestionCategory === "channel" ? (
                                                <Tv
                                                  className="w-4 h-4 text-[#005fb8] dark:text-[#60cdff]"
                                                  strokeWidth={1.85}
                                                />
                                              ) : item.id === "action-power-shutdown" ? (
                                                <Power
                                                  className="w-4 h-4 text-[#005fb8] dark:text-[#4cc2ff]"
                                                  strokeWidth={1.85}
                                                />
                                              ) : item.id === "action-power-restart" ? (
                                                <RotateCcw
                                                  className="w-4 h-4 text-[#005fb8] dark:text-[#4cc2ff]"
                                                  strokeWidth={1.85}
                                                />
                                              ) : item.id === "action-power-lock" ? (
                                                <Lock
                                                  className="w-4 h-4 text-[#005fb8] dark:text-[#4cc2ff]"
                                                  strokeWidth={1.85}
                                                />
                                              ) : startAppIconRenderer ? (
                                                startAppIconRenderer(startAppIconCls)
                                              ) : (
                                                <Search
                                                  className="w-[15px] h-[15px] text-black/75 dark:text-white/80"
                                                  strokeWidth={1.75}
                                                />
                                              )}
                                            </div>

                                            <div className="min-w-0 flex-1">
                                              <div className="search-result-title text-[13px] font-medium text-[#111827] dark:text-white truncate leading-[1.3]">
                                                <FluentEmojiText>{item.title}</FluentEmojiText>
                                              </div>
                                              <div className="text-[11.5px] font-normal text-black/60 dark:text-white/60 truncate leading-[1.25] mt-0.5">
                                                {item.type === "history" && item.timestamp ? (
                                                  <>
                                                    {formatRelativeTime(item.timestamp)} •{" "}
                                                    <span
                                                      className={
                                                        isOpenItem
                                                          ? "text-[#0057A2] dark:text-[#43AAE0] font-medium"
                                                          : undefined
                                                      }
                                                    >
                                                      <FluentEmojiText>
                                                        {normalizedSubtitle || "Search history"}
                                                      </FluentEmojiText>
                                                    </span>
                                                  </>
                                                ) : (
                                                  <span
                                                    className={
                                                      isOpenItem || !normalizedSubtitle
                                                        ? "text-[#0057A2] dark:text-[#43AAE0] font-medium"
                                                        : undefined
                                                    }
                                                  >
                                                    <FluentEmojiText>
                                                      {normalizedSubtitle || "Open"}
                                                    </FluentEmojiText>
                                                  </span>
                                                )}
                                              </div>
                                            </div>

                                            {item.type === "setting-toggle" &&
                                              (item.settingKey || item.customToggle) && (
                                                <button
                                                  type="button"
                                                  role="switch"
                                                  aria-checked={
                                                    item.customToggle
                                                      ? item.customToggle.checked
                                                      : Boolean(settings[item.settingKey!])
                                                  }
                                                  aria-disabled={
                                                    (item.settingKey === "liquidGlass" &&
                                                      Boolean(settings.liquidGlass)) ||
                                                    undefined
                                                  }
                                                  disabled={
                                                    item.settingKey === "liquidGlass" &&
                                                    Boolean(settings.liquidGlass)
                                                  }
                                                  onClick={(e) => {
                                                    e.stopPropagation();
                                                    if (item.customToggle) {
                                                      item.customToggle.onToggle();
                                                    } else if (item.settingKey) {
                                                      const currentVal = Boolean(
                                                        settings[item.settingKey],
                                                      );
                                                      if (
                                                        item.settingKey === "liquidGlass" &&
                                                        currentVal
                                                      ) {
                                                        return;
                                                      }
                                                      const nextVal = !currentVal;
                                                      updateSetting(item.settingKey, nextVal);
                                                      showAppToast(
                                                        nextVal
                                                          ? `Enable ${item.title}`
                                                          : `Disable ${item.title}`,
                                                        { source: "search" },
                                                      );
                                                    }
                                                  }}
                                                  className={`toggle-switch-btn shrink-0 ${
                                                    item.settingKey === "liquidGlass" &&
                                                    Boolean(settings.liquidGlass)
                                                      ? "opacity-50 cursor-not-allowed"
                                                      : ""
                                                  }`}
                                                  title={
                                                    item.settingKey === "liquidGlass" &&
                                                    Boolean(settings.liquidGlass)
                                                      ? 'Use Direct Command: "force disable liquid-glass"'
                                                      : (
                                                            item.customToggle
                                                              ? item.customToggle.checked
                                                              : Boolean(settings[item.settingKey!])
                                                          )
                                                        ? "Turn off"
                                                        : "Turn on"
                                                  }
                                                >
                                                  <span className="toggle-switch-thumb" />
                                                </button>
                                              )}

                                            {item.customAction && (
                                              <button
                                                type="button"
                                                onClick={(e) => {
                                                  e.stopPropagation();
                                                  item.customAction!.onAction();
                                                }}
                                                className="px-2 py-0.5 rounded-[6px] bg-[#005fb8]/10 dark:bg-[#4cc2ff]/15 hover:bg-[#005fb8]/20 text-[#005fb8] dark:text-[#4cc2ff] text-[11px] font-semibold shrink-0 cursor-pointer border-none"
                                              >
                                                {item.customAction.label}
                                              </button>
                                            )}

                                            {item.type === "web-search" && (
                                              <span className="text-[11px] px-2 py-0.5 rounded-[4px] bg-[#005fb8]/10 dark:bg-[#4cc2ff]/15 text-[#005fb8] dark:text-[#4cc2ff] font-medium shrink-0">
                                                Open tab
                                              </span>
                                            )}

                                            {item.type === "history" && (
                                              <button
                                                type="button"
                                                onClick={(e) => {
                                                  e.stopPropagation();
                                                  removeFromHistory(item.title);
                                                }}
                                                aria-label="Remove from history"
                                                className="opacity-0 group-hover:opacity-100 p-1 hover:bg-black/10 dark:hover:bg-white/10 rounded-full text-black/55 dark:text-white/60 hover:text-black dark:hover:text-white shrink-0 cursor-pointer border-none bg-transparent"
                                              >
                                                <X className="w-3.5 h-3.5" />
                                              </button>
                                            )}
                                          </div>
                                        );
                                      })}
                                    </div>
                                  ));
                                })()}

                                {/* Compact Show more footer */}
                                {(searchQuery.trim() || searchCategoryFilter !== "All") &&
                                  searchResults.length > (dynamicSearchPreview ? 3 : 8) && (
                                    <div className="pt-1 pb-0.5 px-2.5 flex items-center justify-between text-[11px] text-black/55 dark:text-white/55 border-t border-black/[0.06] dark:border-white/[0.06] mt-1">
                                      <button
                                        type="button"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          setShowAllResults((prev) => !prev);
                                        }}
                                        className="text-[#005fb8] dark:text-[#4cc2ff] hover:underline font-medium cursor-pointer border-none bg-transparent"
                                      >
                                        {showAllResults
                                          ? "Show less"
                                          : `Show more (${searchResults.length})`}
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          onLaunchRoute("/search");
                                          setIsSearchOpen(false);
                                        }}
                                        className="text-[#005fb8] dark:text-[#4cc2ff] hover:underline font-medium cursor-pointer border-none bg-transparent"
                                      >
                                        Spotlight
                                      </button>
                                    </div>
                                  )}
                              </motion.div>
                            </motion.div>

                            {/* Floating Bottom Search Input Area */}
                            <motion.div
                              ref={searchBottomBarRef}
                              initial={useWidthHeightMorph ? { opacity: 0.35 } : false}
                              animate={{ opacity: 1 }}
                              transition={
                                useWidthHeightMorph
                                  ? { duration: 0.2, ease: [0.22, 1, 0.36, 1] }
                                  : { duration: 0 }
                              }
                              style={{
                                backgroundColor: isLightMode
                                  ? "rgba(255, 255, 255, 0.16)"
                                  : "rgba(0, 0, 0, 0.14)",
                              }}
                              className="px-2.5 pb-2.5 pt-1.5 shrink-0"
                            >
                              <form
                                id="windows-flyout-search-box"
                                onSubmit={(e) => {
                                  e.preventDefault();
                                  if (dynamicSearchPreview) {
                                    handleExecuteDynamicPreviewCta(dynamicSearchPreview);
                                  } else if (searchQuery.trim() && searchResults.length > 0) {
                                    handleSelectSearchResult(searchResults[0]);
                                  }
                                }}
                                className={`app-search-box app-search-box--no-underline ${isLightMode ? "app-search-box--light" : "app-search-box--dark"} h-[38px] px-3 !rounded-[10px] !border-0 !outline-none focus-within:!outline-none flex items-center gap-2`}
                              >
                                <FluentSearchIcon
                                  data-testid="flyout-search-icon"
                                  className="w-[16px] h-[16px] text-[#374151] dark:text-white shrink-0 pointer-events-none select-none"
                                />
                                <input
                                  ref={searchFlyoutInputRef}
                                  type="text"
                                  value={searchQuery}
                                  onChange={(e) => {
                                    setSearchQuery(e.target.value);
                                    setShowAllResults(false);
                                  }}
                                  placeholder="Search"
                                  className="flex-1 min-w-0 !bg-transparent text-[13.5px] text-[#111827] dark:text-white placeholder-black/55 dark:placeholder-white/55 !outline-none focus:!outline-none !border-none !shadow-none"
                                />
                                {searchQuery ? (
                                  <div className="flex items-center gap-1 shrink-0">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setSearchQuery("");
                                        searchFlyoutInputRef.current?.focus();
                                      }}
                                      aria-label="Clear search"
                                      className="w-7 h-7 rounded-[6px] flex items-center justify-center hover:bg-black/10 dark:hover:bg-white/15 cursor-pointer border-none bg-transparent text-black/60 dark:text-white"
                                    >
                                      <X className="w-4 h-4" />
                                    </button>
                                    <button
                                      ref={searchFilterBtnRef}
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setIsSearchFilterOpen((prev) => !prev);
                                      }}
                                      title={
                                        searchCategoryFilter === "All"
                                          ? "Filter by category"
                                          : `Filter: ${searchCategoryFilter}`
                                      }
                                      aria-label="Filter search results"
                                      aria-expanded={isSearchFilterOpen}
                                      aria-haspopup="menu"
                                      aria-pressed={searchCategoryFilter !== "All"}
                                      className={`relative w-7 h-7 rounded-[6px] flex items-center justify-center transition-colors cursor-pointer border-none ${
                                        isSearchFilterOpen || searchCategoryFilter !== "All"
                                          ? "bg-[#005fb8]/15 dark:bg-[#4cc2ff]/20 text-[#005fb8] dark:text-white"
                                          : "bg-transparent hover:bg-black/[0.08] dark:hover:bg-white/[0.10] text-black/60 dark:text-white hover:text-black dark:hover:text-white"
                                      }`}
                                    >
                                      <Filter className="w-4 h-4" />
                                      {searchCategoryFilter !== "All" && (
                                        <span
                                          aria-hidden="true"
                                          className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-[#005fb8] dark:bg-[#4cc2ff]"
                                        />
                                      )}
                                    </button>
                                    {dynamicSearchPreview && (
                                      <button
                                        type="button"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          handleExecuteDynamicPreviewCta(dynamicSearchPreview);
                                        }}
                                        className="px-3 h-[26px] rounded-[6px] bg-[#005fb8] hover:bg-[#0052a3] text-white dark:bg-[#4cc2ff] dark:hover:bg-[#60cdff] dark:text-black text-[12px] font-semibold transition-colors cursor-pointer border-none shrink-0"
                                      >
                                        {dynamicSearchPreview.ctaLabel}
                                      </button>
                                    )}
                                  </div>
                                ) : (
                                  <div className="flex items-center gap-0.5 shrink-0">
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setShowRecentHistory(false);
                                        setSearchSuggestionSeed((s) => s + 1);
                                      }}
                                      title="Shuffle suggestions"
                                      aria-label="Shuffle suggestions"
                                      className="w-7 h-7 rounded-[6px] flex items-center justify-center hover:bg-black/[0.08] dark:hover:bg-white/[0.10] text-black/60 dark:text-white hover:text-black dark:hover:text-white transition-colors cursor-pointer border-none bg-transparent"
                                    >
                                      <RefreshCw className="w-4 h-4" />
                                    </button>
                                    <button
                                      ref={searchFilterBtnRef}
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setIsSearchFilterOpen((prev) => !prev);
                                      }}
                                      title={
                                        searchCategoryFilter === "All"
                                          ? "Filter by category"
                                          : `Filter: ${searchCategoryFilter}`
                                      }
                                      aria-label="Filter search results"
                                      aria-expanded={isSearchFilterOpen}
                                      aria-haspopup="menu"
                                      aria-pressed={searchCategoryFilter !== "All"}
                                      className={`relative w-7 h-7 rounded-[6px] flex items-center justify-center transition-colors cursor-pointer border-none ${
                                        isSearchFilterOpen || searchCategoryFilter !== "All"
                                          ? "bg-[#005fb8]/15 dark:bg-[#4cc2ff]/20 text-[#005fb8] dark:text-white"
                                          : "bg-transparent hover:bg-black/[0.08] dark:hover:bg-white/[0.10] text-black/60 dark:text-white hover:text-black dark:hover:text-white"
                                      }`}
                                    >
                                      <Filter className="w-4 h-4" />
                                      {searchCategoryFilter !== "All" && (
                                        <span
                                          aria-hidden="true"
                                          className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-[#005fb8] dark:bg-[#4cc2ff]"
                                        />
                                      )}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setShowAllResults(false);
                                        setShowRecentHistory((prev) => !prev);
                                      }}
                                      title={
                                        showRecentHistory
                                          ? "Show suggested items"
                                          : "Show recent searches"
                                      }
                                      aria-label={
                                        showRecentHistory
                                          ? "Show suggested items"
                                          : "Show recent searches"
                                      }
                                      aria-pressed={showRecentHistory}
                                      className={`w-7 h-7 rounded-[6px] flex items-center justify-center transition-colors cursor-pointer border-none ${
                                        showRecentHistory
                                          ? "bg-[#005fb8]/15 dark:bg-[#4cc2ff]/20 text-[#005fb8] dark:text-white"
                                          : "bg-transparent hover:bg-black/[0.08] dark:hover:bg-white/[0.10] text-black/60 dark:text-white hover:text-black dark:hover:text-white"
                                      }`}
                                    >
                                      <History className="w-4 h-4" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleClearAllWithAnimation();
                                      }}
                                      disabled={isClearingHistory || searchHistory.length === 0}
                                      title="Clear all recent searches"
                                      aria-label="Clear all recent searches"
                                      className={`w-7 h-7 rounded-[6px] flex items-center justify-center transition-colors border-none bg-transparent ${
                                        searchHistory.length === 0 || isClearingHistory
                                          ? "opacity-45 cursor-default text-black/45 dark:text-white"
                                          : "cursor-pointer hover:bg-black/[0.08] dark:hover:bg-white/[0.10] text-black/60 dark:text-white hover:text-[#dc2626] dark:hover:text-[#ff99a4]"
                                      }`}
                                    >
                                      <Trash2 className="w-4 h-4" />
                                    </button>
                                  </div>
                                )}
                              </form>
                            </motion.div>
                          </motion.div>
                        </motion.div>
                      );
                    })()}
                </AnimatePresence>,
                document.body,
              )}
            {typeof document !== "undefined" &&
              createPortal(
                <AnimatePresence>
                  {isSearchOpen && isSearchFilterOpen && (
                    <div
                      data-search-filter-menu="true"
                      style={{
                        position: "fixed",
                        zIndex: 9120,
                        ...(isReimaginedDockbar || taskbarLocation === "top"
                          ? {
                              top:
                                searchFilterAnchorRect && searchFilterAnchorRect.bottom > 0
                                  ? `${searchFilterAnchorRect.bottom + 8}px`
                                  : `${REIMAGINED_TOP_BAR_HEIGHT_PX + 54}px`,
                            }
                          : {
                              bottom:
                                searchFilterAnchorRect && searchFilterAnchorRect.top > 0
                                  ? `${Math.max(56, window.innerHeight - searchFilterAnchorRect.top + 8)}px`
                                  : `${flyoutBottomOffset + 54}px`,
                            }),
                        left:
                          searchFilterAnchorRect && searchFilterAnchorRect.right > 0
                            ? `${Math.max(8, Math.min(window.innerWidth - 196, searchFilterAnchorRect.right - 188))}px`
                            : "50%",
                      }}
                      className="overflow-hidden rounded-[8px] pointer-events-auto"
                    >
                      <motion.div
                        ref={searchFilterMenuRef}
                        role="menu"
                        aria-label="Filter search categories"
                        initial={
                          !animateContextualMenus
                            ? false
                            : isReimaginedDockbar || taskbarLocation === "top"
                              ? contextMenuMotionProps.initial
                              : contextMenuUpMotionProps.initial
                        }
                        animate={
                          !animateContextualMenus
                            ? { y: 0 }
                            : isReimaginedDockbar || taskbarLocation === "top"
                              ? contextMenuMotionProps.animate
                              : contextMenuUpMotionProps.animate
                        }
                        exit={
                          !animateContextualMenus
                            ? undefined
                            : isReimaginedDockbar || taskbarLocation === "top"
                              ? contextMenuMotionProps.exit
                              : contextMenuUpMotionProps.exit
                        }
                        transition={
                          !animateContextualMenus
                            ? { duration: 0 }
                            : isReimaginedDockbar || taskbarLocation === "top"
                              ? contextMenuMotionProps.transition
                              : contextMenuUpMotionProps.transition
                        }
                        style={flyoutPanelStyle}
                        className={`${flyoutPanelClassName} min-w-[188px] p-1 space-y-0.5 text-[#111827] dark:text-white select-none`}
                      >
                        {(
                          [
                            "All",
                            ...SEARCH_MENU_CATEGORIES.filter((cat) => isSearchCategoryEnabled(cat)),
                          ] as const
                        ).map((cat) => {
                          const selected = searchCategoryFilter === cat;
                          return (
                            <button
                              key={cat}
                              type="button"
                              role="menuitemradio"
                              aria-checked={selected}
                              onClick={(e) => {
                                e.stopPropagation();
                                setSearchCategoryFilter(cat);
                                setShowAllResults(false);
                                setIsSearchFilterOpen(false);
                                searchFlyoutInputRef.current?.focus();
                              }}
                              className={`w-full px-2.5 py-1.5 rounded-[5px] flex items-center justify-between gap-2 text-left text-[12.5px] cursor-pointer border-none transition-colors ${
                                selected
                                  ? "bg-[#005fb8]/12 dark:bg-[#4cc2ff]/18 text-[#005fb8] dark:text-[#4cc2ff] font-semibold"
                                  : "bg-transparent hover:bg-black/[0.06] dark:hover:bg-white/[0.08] font-normal"
                              }`}
                            >
                              <span>{cat === "All" ? "All results" : cat}</span>
                              {selected && <Check className="w-3.5 h-3.5 shrink-0" />}
                            </button>
                          );
                        })}
                      </motion.div>
                    </div>
                  )}
                </AnimatePresence>,
                document.body,
              )}

            {/* Mobile order: Start in the middle between Search and Task view */}
            {isMobileMode && startButtonEl}

            {/* Task View / Open Windows Button (hidden on bottom dockbar in Reimagined Dockbar) */}
            {showTaskView && !isReimaginedDockbar && (
              <motion.div
                layout={animateDock ? "position" : false}
                transition={{ layout: taskbarLayoutTransition }}
                className="relative shrink-0"
              >
                <button
                  id="btn-taskbar-taskview"
                  type="button"
                  data-dock-mag-item="true"
                  onClick={() => {
                    onCloseStartMenu();
                    onCloseDirectCommand();
                    setIsSearchOpen(false);
                    setIsQuickSettingsOpen(false);
                    setIsNotificationCenterOpen(false);
                    setIsTrayOverflowOpen(false);
                    setIsTaskViewOpen((prev) => !prev);
                  }}
                  onMouseEnter={(e) => {
                    if (!isMobileMode) showTooltip("Mission controls", e);
                  }}
                  onMouseLeave={() => setHoverTooltip(null)}
                  aria-label="Mission controls"
                  className={`taskbar-press-btn ${
                    isMobileMode
                      ? "min-w-[60px] h-[42px] rounded-[10px]"
                      : `${btnSizeClass} rounded-[6px]`
                  } flex items-center justify-center transition-colors duration-150 cursor-pointer border-none ${
                    isTaskViewOpen
                      ? "bg-white/55 dark:bg-white/[0.14]"
                      : isDockMagnificationEnabled
                        ? "bg-transparent"
                        : "hover:bg-black/[0.06] dark:hover:bg-white/[0.08]"
                  }`}
                >
                  <span className="taskbar-press-icon inline-flex items-center justify-center">
                    {settings.framedIcons ? (
                      <MacOSTaskViewIcon
                        className={isMobileMode ? "w-[22px] h-[22px]" : appIconSizeClass}
                      />
                    ) : (
                      <img
                        src="/assets/aistudio/new_taskview_b01f63c9.png"
                        alt=""
                        draggable={false}
                        className={`framed-dock-icon ${isMobileMode ? "w-[22px] h-[22px]" : appIconSizeClass} object-contain select-none pointer-events-none`}
                      />
                    )}
                  </span>
                </button>
              </motion.div>
            )}

            {/* Direct Command and divider separating pinned apps in Reimagined Dockbar */}
            {!isMobileMode && isReimaginedDockbar && (
              <>
                {showDirectCommand && (
                  <motion.button
                    id="btn-taskbar-direct-command"
                    type="button"
                    data-dock-mag-item="true"
                    layout={animateDock ? "position" : false}
                    transition={{ layout: taskbarLayoutTransition }}
                    onClick={() => {
                      onCloseStartMenu();
                      setIsSearchOpen(false);
                      setIsQuickSettingsOpen(false);
                      setIsNotificationCenterOpen(false);
                      setIsTrayOverflowOpen(false);
                      setIsTaskViewOpen(false);
                      onToggleDirectCommand();
                    }}
                    onMouseEnter={(e) => showTooltip("Console Direct", e)}
                    onMouseLeave={() => setHoverTooltip(null)}
                    aria-label="Console Direct"
                    aria-expanded={isDirectCommandOpen}
                    className={`taskbar-press-btn ${btnSizeClass} rounded-[6px] flex items-center justify-center shrink-0 transition-colors duration-150 cursor-pointer border-none ${
                      isDirectCommandOpen
                        ? "bg-black/10 dark:bg-white/[0.14]"
                        : isDockMagnificationEnabled
                          ? "bg-transparent"
                          : "hover:bg-black/[0.06] dark:hover:bg-white/[0.08]"
                    }`}
                  >
                    <span className="taskbar-press-icon inline-flex items-center justify-center">
                      {settings.framedIcons ? (
                        <MacOSDirectCommandIcon className={directCommandIconSizeClass} />
                      ) : (
                        <img
                          src="/assets/aistudio/direct_command_6240d59d.png"
                          alt="Console Direct"
                          draggable={false}
                          className={`framed-dock-icon direct-command-dock-icon ${directCommandIconSizeClass} object-contain select-none pointer-events-none`}
                        />
                      )}
                    </span>
                  </motion.button>
                )}
                <div
                  data-dock-divider="true"
                  aria-hidden="true"
                  className={
                    isVertical
                      ? "w-[22px] h-[1px] my-1 rounded-full bg-black dark:bg-white/90 shrink-0"
                      : "w-[1px] h-[22px] mx-1 rounded-full bg-black dark:bg-white/90 shrink-0"
                  }
                />
              </>
            )}

            {typeof document !== "undefined" &&
              createPortal(
                <TaskViewSwitcher
                  ref={taskViewRef}
                  isOpen={isTaskViewOpen}
                  tabs={tabs}
                  activeTabId={activeTabId}
                  windowStates={windowStates}
                  virtualDesktops={virtualDesktops}
                  activeDesktopId={activeDesktopId}
                  wallpaperUrl={resolveDesktopWallpaper(settings).image}
                  isMobileMode={isMobileMode}
                  isLightMode={isLightMode}
                  reduceMotion={!animateDockFlyouts}
                  topInsetPx={
                    isMobileMode
                      ? MOBILE_TOP_BAR_HEIGHT_PX
                      : taskbarLocation === "top"
                        ? effectiveMenuBarHeight + taskbarThickness + effectiveTaskbarBottom
                        : isReimaginedDockbar
                          ? effectiveMenuBarHeight
                          : 0
                  }
                  bottomInsetPx={
                    isMobileMode
                      ? MOBILE_TASKBAR_HEIGHT_PX
                      : taskbarLocation === "bottom"
                        ? taskbarThickness + effectiveTaskbarBottom
                        : 0
                  }
                  leftInsetPx={
                    !isMobileMode && taskbarLocation === "left"
                      ? taskbarThickness + effectiveTaskbarBottom
                      : 0
                  }
                  rightInsetPx={
                    !isMobileMode && taskbarLocation === "right"
                      ? taskbarThickness + effectiveTaskbarBottom
                      : 0
                  }
                  onSelectWindow={(tabId) => {
                    if (onFocusWindow) {
                      onFocusWindow(tabId);
                    } else {
                      onTaskbarWindowClick(tabId);
                    }
                  }}
                  onCloseWindow={onCloseWindow}
                  onCloseAllWindows={() => {
                    if (onCloseAllWindows) {
                      onCloseAllWindows();
                    } else {
                      desktopTabs.forEach((t) => onCloseWindow(t.id));
                    }
                  }}
                  onCreateNewWindow={onCreateNewWindow}
                  onSwitchDesktop={(id) => onSwitchDesktop?.(id)}
                  onCreateDesktop={() => (onCreateDesktop ? onCreateDesktop() : activeDesktopId)}
                  onCloseDesktop={(id) => onCloseDesktop?.(id)}
                  onRenameDesktop={(id, name) => onRenameDesktop?.(id, name)}
                  onMoveWindowToDesktop={(tabId, deskId) => onMoveWindowToDesktop?.(tabId, deskId)}
                  onClose={() => setIsTaskViewOpen(false)}
                />,
                document.body,
              )}

            {/* Unified Draggable Taskbar App Icons (pinned + open windows — hidden in Mobile mode) */}
            {!isMobileMode && (
              <AnimatePresence mode="popLayout" initial={false}>
                {orderedTaskbarSlots.map((slot) => {
                  const isSlotDragged = draggedSlotKey === slot.key;
                  const dropSide =
                    taskbarDropTarget?.key === slot.key ? taskbarDropTarget.side : null;

                  if (slot.kind === "pinned") {
                    const { pinned, matchingTabs } = slot;
                    if (matchingTabs.length === 0) {
                      const isBouncing = Boolean(bouncingKeys[slot.key]);
                      return (
                        <motion.div
                          key={slot.key}
                          role="button"
                          data-dock-mag-item="true"
                          layout={animateDock ? "position" : false}
                          initial={!animateDock ? false : { opacity: 0, scale: 0.72, y: 12 }}
                          animate={{ opacity: 1, scale: 1, y: 0 }}
                          exit={!animateDock ? undefined : { opacity: 0, scale: 0.72, y: 12 }}
                          transition={
                            !animateDock
                              ? { duration: 0 }
                              : { layout: taskbarLayoutTransition, duration: 0.2 }
                          }
                          tabIndex={0}
                          draggable
                          onClick={() => {
                            if (!draggedSlotKey) {
                              onCloseStartMenu();
                              onCloseDirectCommand();
                              setIsSearchOpen(false);
                              onLaunchRoute(pinned.route);
                            }
                          }}
                          onMouseDown={(e) => {
                            if (e.button === 1) e.preventDefault();
                          }}
                          onAuxClick={(e) => {
                            if (e.button !== 1) return;
                            e.preventDefault();
                            onCloseStartMenu();
                            onCloseDirectCommand();
                            setIsSearchOpen(false);
                            onLaunchNewWindow(pinned.route);
                          }}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              onCloseStartMenu();
                              onCloseDirectCommand();
                              setIsSearchOpen(false);
                              onLaunchRoute(pinned.route);
                            }
                          }}
                          onDragStart={(e) => {
                            e.dataTransfer.effectAllowed = "move";
                            e.dataTransfer.setData("text/plain", slot.key);
                            setHoverTooltip(null);
                            setDraggedSlotKey(slot.key);
                          }}
                          onDragOver={(e) => {
                            if (!draggedSlotKey || draggedSlotKey === slot.key) return;
                            e.preventDefault();
                            const rect = e.currentTarget.getBoundingClientRect();
                            const side = isVertical
                              ? e.clientY < rect.top + rect.height / 2
                                ? "before"
                                : "after"
                              : e.clientX < rect.left + rect.width / 2
                                ? "before"
                                : "after";
                            setTaskbarDropTarget({ key: slot.key, side });
                          }}
                          onDragLeave={(e) => {
                            if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                              setTaskbarDropTarget((prev) =>
                                prev?.key === slot.key ? null : prev,
                              );
                            }
                          }}
                          onDrop={(e) => {
                            e.preventDefault();
                            const side =
                              taskbarDropTarget?.key === slot.key
                                ? taskbarDropTarget.side
                                : "before";
                            handleTaskbarSlotDrop(slot.key, side);
                            setDraggedSlotKey(null);
                            setTaskbarDropTarget(null);
                          }}
                          onDragEnd={() => {
                            setDraggedSlotKey(null);
                            setTaskbarDropTarget(null);
                          }}
                          onContextMenu={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            setTaskMenu({
                              route: pinned.route,
                              title: pinned.title,
                              x: e.clientX,
                              y: e.clientY,
                            });
                          }}
                          onMouseEnter={(e) => !draggedSlotKey && showTooltip(pinned.title, e)}
                          onMouseLeave={() => setHoverTooltip(null)}
                          aria-label={pinned.title}
                          className={`taskbar-press-btn relative ${btnSizeClass} rounded-[6px] flex items-center justify-center shrink-0 ${
                            isDockMagnificationEnabled
                              ? "bg-transparent"
                              : "hover:bg-black/[0.06] dark:hover:bg-white/[0.08]"
                          } transition-colors duration-150 cursor-pointer border-0 outline-none select-none ${
                            isSlotDragged ? "opacity-45 scale-90" : ""
                          }`}
                        >
                          {dropSide === "before" && (
                            <span
                              className={
                                isVertical
                                  ? "absolute -top-[2px] left-1.5 right-1.5 h-[2.5px] rounded-full bg-[#0078d4] dark:bg-[#4cc2ff] pointer-events-none"
                                  : "absolute -left-[2px] top-1.5 bottom-1.5 w-[2.5px] rounded-full bg-[#0078d4] dark:bg-[#4cc2ff] pointer-events-none"
                              }
                            />
                          )}
                          {dropSide === "after" && (
                            <span
                              className={
                                isVertical
                                  ? "absolute -bottom-[2px] left-1.5 right-1.5 h-[2.5px] rounded-full bg-[#0078d4] dark:bg-[#4cc2ff] pointer-events-none"
                                  : "absolute -right-[2px] top-1.5 bottom-1.5 w-[2.5px] rounded-full bg-[#0078d4] dark:bg-[#4cc2ff] pointer-events-none"
                              }
                            />
                          )}
                          <span className="taskbar-press-icon inline-flex items-center justify-center">
                            <motion.span
                              className="inline-flex items-center justify-center"
                              animate={
                                animateDock && isBouncing
                                  ? taskbarBounceKeyframes
                                  : { y: 0, scale: 1 }
                              }
                              transition={!animateDock ? { duration: 0 } : taskbarBounceTransition}
                            >
                              <StartMenuRouteIcon
                                route={pinned.route}
                                className={`${appIconSizeClass} shrink-0`}
                              />
                            </motion.span>
                          </span>
                        </motion.div>
                      );
                    }

                    return matchingTabs.map((tab, tabIdx) => {
                      const ws = windowStates[tab.id];
                      const isFocused = tab.id === activeTabId && !ws?.isMinimized;
                      const itemKey = tabIdx === 0 ? slot.key : tab.id;
                      const bounceLookupKey = tabIdx === 0 ? slot.key : `tab:${tab.id}`;
                      const isBouncing = Boolean(bouncingKeys[bounceLookupKey]);
                      return (
                        <motion.div
                          key={itemKey}
                          role="button"
                          data-dock-mag-item="true"
                          layout={animateDock ? "position" : false}
                          initial={!animateDock ? false : { opacity: 0, scale: 0.72, y: 12 }}
                          animate={{ opacity: 1, scale: 1, y: 0 }}
                          exit={!animateDock ? undefined : { opacity: 0, scale: 0.72, y: 12 }}
                          transition={
                            !animateDock
                              ? { duration: 0 }
                              : { layout: taskbarLayoutTransition, duration: 0.2 }
                          }
                          tabIndex={0}
                          draggable
                          onClick={(e) => {
                            if (!draggedSlotKey) {
                              onCloseStartMenu();
                              onCloseDirectCommand();
                              setIsSearchOpen(false);
                              if (e.shiftKey) {
                                onLaunchNewWindow(getAppLaunchRoute(tab.route));
                              } else {
                                onTaskbarWindowClick(tab.id);
                              }
                            }
                          }}
                          onMouseDown={(e) => {
                            if (e.button === 1) e.preventDefault();
                          }}
                          onAuxClick={(e) => {
                            if (e.button !== 1) return;
                            e.preventDefault();
                            onCloseStartMenu();
                            onCloseDirectCommand();
                            setIsSearchOpen(false);
                            onLaunchNewWindow(getAppLaunchRoute(tab.route));
                          }}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              onCloseStartMenu();
                              onCloseDirectCommand();
                              setIsSearchOpen(false);
                              onTaskbarWindowClick(tab.id);
                            }
                          }}
                          onDragStart={(e) => {
                            e.dataTransfer.effectAllowed = "move";
                            e.dataTransfer.setData("text/plain", slot.key);
                            setHoverTooltip(null);
                            setDraggedSlotKey(slot.key);
                          }}
                          onDragOver={(e) => {
                            if (!draggedSlotKey || draggedSlotKey === slot.key) return;
                            e.preventDefault();
                            const rect = e.currentTarget.getBoundingClientRect();
                            const side = isVertical
                              ? e.clientY < rect.top + rect.height / 2
                                ? "before"
                                : "after"
                              : e.clientX < rect.left + rect.width / 2
                                ? "before"
                                : "after";
                            setTaskbarDropTarget({ key: slot.key, side });
                          }}
                          onDragLeave={(e) => {
                            if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                              setTaskbarDropTarget((prev) =>
                                prev?.key === slot.key ? null : prev,
                              );
                            }
                          }}
                          onDrop={(e) => {
                            e.preventDefault();
                            const side =
                              taskbarDropTarget?.key === slot.key
                                ? taskbarDropTarget.side
                                : "before";
                            handleTaskbarSlotDrop(slot.key, side);
                            setDraggedSlotKey(null);
                            setTaskbarDropTarget(null);
                          }}
                          onDragEnd={() => {
                            setDraggedSlotKey(null);
                            setTaskbarDropTarget(null);
                          }}
                          onContextMenu={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            setTaskMenu({
                              tabId: tab.id,
                              route: tab.route,
                              title: tab.title,
                              x: e.clientX,
                              y: e.clientY,
                            });
                          }}
                          onMouseEnter={(e) => !draggedSlotKey && showTooltip(tab.title, e)}
                          onMouseLeave={() => setHoverTooltip(null)}
                          aria-label={tab.title}
                          className={`taskbar-press-btn relative ${btnSizeClass} rounded-[6px] flex items-center justify-center shrink-0 transition-colors duration-150 cursor-pointer border-0 outline-none select-none ${
                            isFocused
                              ? "bg-black/[0.08] dark:bg-white/[0.12]"
                              : isDockMagnificationEnabled
                                ? "bg-transparent"
                                : "hover:bg-black/[0.06] dark:hover:bg-white/[0.08]"
                          } ${isSlotDragged ? "opacity-45 scale-90" : ""}`}
                        >
                          {tabIdx === 0 && dropSide === "before" && (
                            <span
                              className={
                                isVertical
                                  ? "absolute -top-[2px] left-1.5 right-1.5 h-[2.5px] rounded-full bg-[#0078d4] dark:bg-[#4cc2ff] pointer-events-none"
                                  : "absolute -left-[2px] top-1.5 bottom-1.5 w-[2.5px] rounded-full bg-[#0078d4] dark:bg-[#4cc2ff] pointer-events-none"
                              }
                            />
                          )}
                          {tabIdx === matchingTabs.length - 1 && dropSide === "after" && (
                            <span
                              className={
                                isVertical
                                  ? "absolute -bottom-[2px] left-1.5 right-1.5 h-[2.5px] rounded-full bg-[#0078d4] dark:bg-[#4cc2ff] pointer-events-none"
                                  : "absolute -right-[2px] top-1.5 bottom-1.5 w-[2.5px] rounded-full bg-[#0078d4] dark:bg-[#4cc2ff] pointer-events-none"
                              }
                            />
                          )}
                          <span className="taskbar-press-icon inline-flex items-center justify-center">
                            <motion.span
                              className="inline-flex items-center justify-center"
                              animate={
                                animateDock && isBouncing
                                  ? taskbarBounceKeyframes
                                  : { y: 0, scale: 1 }
                              }
                              transition={!animateDock ? { duration: 0 } : taskbarBounceTransition}
                            >
                              <StartMenuRouteIcon
                                route={tab.route}
                                className={`${appIconSizeClass} shrink-0`}
                              />
                            </motion.span>
                          </span>
                          <span
                            className={`absolute rounded-full transition-all duration-200 ${
                              isVertical
                                ? `${taskbarLocation === "right" ? "right-[2px]" : "left-[2px]"} top-1/2 -translate-y-1/2 w-[3px] ${
                                    isFocused
                                      ? "h-[16px] bg-[#0078d4] dark:bg-[#4cc2ff]"
                                      : "h-[6px] bg-black/40 dark:bg-white/50"
                                  }`
                                : `bottom-[2px] left-1/2 -translate-x-1/2 h-[3px] ${
                                    isFocused
                                      ? "w-[16px] bg-[#0078d4] dark:bg-[#4cc2ff]"
                                      : "w-[6px] bg-black/40 dark:bg-white/50"
                                  }`
                            }`}
                          />
                        </motion.div>
                      );
                    });
                  }

                  const { tab } = slot;
                  const ws = windowStates[tab.id];
                  const isFocused = tab.id === activeTabId && !ws?.isMinimized;
                  const isBouncing = Boolean(bouncingKeys[slot.key]);
                  return (
                    <motion.div
                      key={slot.key}
                      role="button"
                      data-dock-mag-item="true"
                      layout={animateDock ? "position" : false}
                      initial={!animateDock ? false : { opacity: 0, scale: 0.72, y: 12 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={!animateDock ? undefined : { opacity: 0, scale: 0.72, y: 12 }}
                      transition={
                        !animateDock
                          ? { duration: 0 }
                          : { layout: taskbarLayoutTransition, duration: 0.2 }
                      }
                      tabIndex={0}
                      draggable
                      onClick={(e) => {
                        if (!draggedSlotKey) {
                          onCloseStartMenu();
                          onCloseDirectCommand();
                          setIsSearchOpen(false);
                          if (e.shiftKey) {
                            onLaunchNewWindow(getAppLaunchRoute(tab.route));
                          } else {
                            onTaskbarWindowClick(tab.id);
                          }
                        }
                      }}
                      onMouseDown={(e) => {
                        if (e.button === 1) e.preventDefault();
                      }}
                      onAuxClick={(e) => {
                        if (e.button !== 1) return;
                        e.preventDefault();
                        onCloseStartMenu();
                        onCloseDirectCommand();
                        setIsSearchOpen(false);
                        onLaunchNewWindow(getAppLaunchRoute(tab.route));
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          onCloseStartMenu();
                          onCloseDirectCommand();
                          setIsSearchOpen(false);
                          onTaskbarWindowClick(tab.id);
                        }
                      }}
                      onDragStart={(e) => {
                        e.dataTransfer.effectAllowed = "move";
                        e.dataTransfer.setData("text/plain", slot.key);
                        setHoverTooltip(null);
                        setDraggedSlotKey(slot.key);
                      }}
                      onDragOver={(e) => {
                        if (!draggedSlotKey || draggedSlotKey === slot.key) return;
                        e.preventDefault();
                        const rect = e.currentTarget.getBoundingClientRect();
                        const side = isVertical
                          ? e.clientY < rect.top + rect.height / 2
                            ? "before"
                            : "after"
                          : e.clientX < rect.left + rect.width / 2
                            ? "before"
                            : "after";
                        setTaskbarDropTarget({ key: slot.key, side });
                      }}
                      onDragLeave={(e) => {
                        if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                          setTaskbarDropTarget((prev) => (prev?.key === slot.key ? null : prev));
                        }
                      }}
                      onDrop={(e) => {
                        e.preventDefault();
                        const side =
                          taskbarDropTarget?.key === slot.key ? taskbarDropTarget.side : "before";
                        handleTaskbarSlotDrop(slot.key, side);
                        setDraggedSlotKey(null);
                        setTaskbarDropTarget(null);
                      }}
                      onDragEnd={() => {
                        setDraggedSlotKey(null);
                        setTaskbarDropTarget(null);
                      }}
                      onContextMenu={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        setTaskMenu({
                          tabId: tab.id,
                          route: tab.route,
                          title: tab.title,
                          x: e.clientX,
                          y: e.clientY,
                        });
                      }}
                      onMouseEnter={(e) => !draggedSlotKey && showTooltip(tab.title, e)}
                      onMouseLeave={() => setHoverTooltip(null)}
                      aria-label={tab.title}
                      className={`taskbar-press-btn relative ${btnSizeClass} rounded-[6px] flex items-center justify-center shrink-0 transition-colors duration-150 cursor-pointer border-0 outline-none select-none ${
                        isFocused
                          ? "bg-black/[0.08] dark:bg-white/[0.12]"
                          : isDockMagnificationEnabled
                            ? "bg-transparent"
                            : "hover:bg-black/[0.06] dark:hover:bg-white/[0.08]"
                      } ${isSlotDragged ? "opacity-45 scale-90" : ""}`}
                    >
                      {dropSide === "before" && (
                        <span
                          className={
                            isVertical
                              ? "absolute -top-[2px] left-1.5 right-1.5 h-[2.5px] rounded-full bg-[#0078d4] dark:bg-[#4cc2ff] pointer-events-none"
                              : "absolute -left-[2px] top-1.5 bottom-1.5 w-[2.5px] rounded-full bg-[#0078d4] dark:bg-[#4cc2ff] pointer-events-none"
                          }
                        />
                      )}
                      {dropSide === "after" && (
                        <span
                          className={
                            isVertical
                              ? "absolute -bottom-[2px] left-1.5 right-1.5 h-[2.5px] rounded-full bg-[#0078d4] dark:bg-[#4cc2ff] pointer-events-none"
                              : "absolute -right-[2px] top-1.5 bottom-1.5 w-[2.5px] rounded-full bg-[#0078d4] dark:bg-[#4cc2ff] pointer-events-none"
                          }
                        />
                      )}
                      <span className="taskbar-press-icon inline-flex items-center justify-center">
                        <motion.span
                          className="inline-flex items-center justify-center"
                          animate={
                            animateDock && isBouncing ? taskbarBounceKeyframes : { y: 0, scale: 1 }
                          }
                          transition={!animateDock ? { duration: 0 } : taskbarBounceTransition}
                        >
                          <StartMenuRouteIcon
                            route={tab.route}
                            className={`${appIconSizeClass} shrink-0`}
                          />
                        </motion.span>
                      </span>
                      <span
                        className={`absolute rounded-full transition-all duration-200 ${
                          isVertical
                            ? `${taskbarLocation === "right" ? "right-[2px]" : "left-[2px]"} top-1/2 -translate-y-1/2 w-[3px] ${
                                isFocused
                                  ? "h-[16px] bg-[#0078d4] dark:bg-[#4cc2ff]"
                                  : "h-[6px] bg-black/40 dark:bg-white/50"
                              }`
                            : `bottom-[2px] left-1/2 -translate-x-1/2 h-[3px] ${
                                isFocused
                                  ? "w-[16px] bg-[#0078d4] dark:bg-[#4cc2ff]"
                                  : "w-[6px] bg-black/40 dark:bg-white/50"
                              }`
                        }`}
                      />
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            )}

            {/* Right dock group in Reimagined Dockbar: | Mission Control - Trashcan */}
            {!isMobileMode && isReimaginedDockbar && (
              <>
                <div
                  data-dock-divider="true"
                  aria-hidden="true"
                  className={
                    isVertical
                      ? "w-[22px] h-[1px] my-1 rounded-full bg-black dark:bg-white/90 shrink-0"
                      : "w-[1px] h-[22px] mx-1 rounded-full bg-black dark:bg-white/90 shrink-0"
                  }
                />
                {showTaskView && (
                  <motion.div
                    layout={animateDock ? "position" : false}
                    transition={{ layout: taskbarLayoutTransition }}
                    className="relative shrink-0"
                  >
                    <button
                      id="btn-taskbar-taskview"
                      type="button"
                      data-dock-mag-item="true"
                      onClick={() => {
                        onCloseStartMenu();
                        onCloseDirectCommand();
                        setIsSearchOpen(false);
                        setIsQuickSettingsOpen(false);
                        setIsNotificationCenterOpen(false);
                        setIsTrayOverflowOpen(false);
                        setIsTaskViewOpen((prev) => !prev);
                      }}
                      onMouseEnter={(e) => showTooltip("Mission Control", e)}
                      onMouseLeave={() => setHoverTooltip(null)}
                      aria-label="Mission Control"
                      className={`taskbar-press-btn ${btnSizeClass} rounded-[6px] flex items-center justify-center transition-colors duration-150 cursor-pointer border-none ${
                        isTaskViewOpen
                          ? "bg-white/55 dark:bg-white/[0.14]"
                          : isDockMagnificationEnabled
                            ? "bg-transparent"
                            : "hover:bg-black/[0.06] dark:hover:bg-white/[0.08]"
                      }`}
                    >
                      <span className="taskbar-press-icon inline-flex items-center justify-center">
                        {settings.framedIcons ? (
                          <MacOSTaskViewIcon className={appIconSizeClass} />
                        ) : (
                          <img
                            src="/assets/aistudio/new_taskview_b01f63c9.png"
                            alt=""
                            draggable={false}
                            className={`framed-dock-icon ${appIconSizeClass} object-contain select-none pointer-events-none`}
                          />
                        )}
                      </span>
                    </button>
                  </motion.div>
                )}
                <motion.div
                  layout={animateDock ? "position" : false}
                  transition={{ layout: taskbarLayoutTransition }}
                  className="relative shrink-0"
                >
                  <button
                    id="btn-taskbar-trashcan"
                    type="button"
                    data-dock-mag-item="true"
                    onClick={() => {
                      onCloseStartMenu();
                      onCloseDirectCommand();
                      setIsSearchOpen(false);
                      setIsQuickSettingsOpen(false);
                      setIsNotificationCenterOpen(false);
                      setIsTrayOverflowOpen(false);
                      setIsTaskViewOpen(false);
                      window.dispatchEvent(
                        new CustomEvent("sodium:open-explorer-dir", {
                          detail: { targetDirId: "dir-recycle-trash" },
                        }),
                      );
                      onLaunchRoute("/flower", { targetDirId: "dir-recycle-trash" });
                    }}
                    onMouseEnter={(e) => showTooltip("Trashcan", e)}
                    onMouseLeave={() => setHoverTooltip(null)}
                    aria-label="Trashcan"
                    className={`taskbar-press-btn ${btnSizeClass} rounded-[6px] flex items-center justify-center transition-colors duration-150 cursor-pointer border-none ${
                      isDockMagnificationEnabled
                        ? "bg-transparent"
                        : "hover:bg-black/[0.06] dark:hover:bg-white/[0.08]"
                    }`}
                  >
                    <span className="taskbar-press-icon inline-flex items-center justify-center">
                      {settings.framedIcons ? (
                        <MacOSRecycleTrashGraphic
                          isEmpty={isDockTrashEmpty}
                          className={appIconSizeClass}
                        />
                      ) : (
                        <svg
                          viewBox="0 0 48 48"
                          fill="none"
                          data-desktop-system-icon="true"
                          className={`fluent-3d-icon fluent-3d-app-icon ${appIconSizeClass} shrink-0 drop-shadow-[0_1px_3px_rgba(0,0,0,0.28)] select-none pointer-events-none`}
                        >
                          <defs>
                            <linearGradient
                              id="dock_trash_rim"
                              x1="8"
                              y1="8"
                              x2="40"
                              y2="15"
                              gradientUnits="userSpaceOnUse"
                            >
                              <stop offset="0%" stopColor="#F8FAFC" />
                              <stop offset="100%" stopColor="#CBD5E1" />
                            </linearGradient>
                            <linearGradient
                              id="dock_trash_body"
                              x1="10"
                              y1="13"
                              x2="38"
                              y2="43"
                              gradientUnits="userSpaceOnUse"
                            >
                              <stop offset="0%" stopColor="#E2E8F0" stopOpacity="0.92" />
                              <stop offset="60%" stopColor="#CBD5E1" stopOpacity="0.88" />
                              <stop offset="100%" stopColor="#94A3B8" stopOpacity="0.95" />
                            </linearGradient>
                          </defs>
                          {!isDockTrashEmpty && (
                            <>
                              <rect
                                x="15"
                                y="7"
                                width="11"
                                height="13"
                                rx="1.8"
                                transform="rotate(-14 15 7)"
                                fill="#FFFFFF"
                                stroke="#94A3B8"
                                strokeWidth="1"
                              />
                              <rect
                                x="22"
                                y="6"
                                width="11"
                                height="13"
                                rx="1.8"
                                transform="rotate(11 22 6)"
                                fill="#E0F2FE"
                                stroke="#38BDF8"
                                strokeWidth="1"
                              />
                            </>
                          )}
                          <path
                            d="M10.5 13.5H37.5L34.2 40C33.9 41.7 32.4 43 30.7 43H17.3C15.6 43 14.1 41.7 13.8 40L10.5 13.5Z"
                            fill="url(#dock_trash_body)"
                            stroke="#94A3B8"
                            strokeWidth="1.2"
                          />
                          <ellipse
                            cx="24"
                            cy="13"
                            rx="14.5"
                            ry="3.4"
                            fill="url(#dock_trash_rim)"
                            stroke="#94A3B8"
                            strokeWidth="1.1"
                          />
                          <path
                            d="M21 23L24 19.5L27 23M20.5 29.5L18.5 32.5L22.2 33.2M27.8 29.5L29.8 32.5L26 33.2"
                            stroke="#0284C7"
                            strokeWidth="2.1"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      )}
                    </span>
                  </button>
                </motion.div>
              </>
            )}
          </div>
        </LayoutGroup>

        {/* 3. Right / Bottom System Tray (Desktop classic mode only; moved to top bar in Mobile & Reimagined Dockbar modes) */}
        {!isMobileMode && !isReimaginedDockbar && (
          <div
            className={`flex items-center shrink-0 ${isVertical ? "flex-col gap-1 w-full" : "gap-0.5 sm:gap-1 h-full"}`}
          >
            {isLeftAligned && showTaskbarWidgets && (
              <button
                id="btn-taskbar-weather"
                type="button"
                onClick={handleToggleWidgets}
                onMouseEnter={handleWeatherMouseEnter}
                onMouseLeave={handleWeatherMouseLeave}
                aria-expanded={isWidgetsOpen}
                aria-label="Widgets"
                className={`taskbar-press-btn ${
                  isVertical
                    ? "flex flex-col items-center justify-center w-full py-1 px-0.5"
                    : `hidden lg:flex items-center h-[34px] ${showWidgetsDetails ? "px-2" : "px-1.5"} mr-0.5`
                } rounded-[5px] transition-colors duration-150 cursor-pointer border-0 outline-none focus:outline-none shrink-0 text-left ${
                  isWidgetsOpen
                    ? "bg-black/[0.08] dark:bg-white/[0.12]"
                    : "hover:bg-black/[0.06] dark:hover:bg-white/[0.08]"
                }`}
              >
                <span
                  className={`taskbar-press-icon inline-flex items-center ${isVertical ? "flex-col gap-0.5" : "gap-2"}`}
                >
                  <div
                    id="windows-taskbar-weather-sun"
                    className="w-7 h-7 shrink-0 flex items-center justify-center"
                  >
                    <TaskbarWeatherIcon
                      temp={activeCityWeather.temp}
                      condition={activeCityWeather.condition}
                      weatherCode={activeCityWeather.weatherCode}
                      isDay={activeCityWeather.isDay}
                      className="w-7 h-7"
                    />
                  </div>
                  {showWidgetsDetails && (
                    <span
                      className={`${isVertical ? "text-[10px] leading-none" : "text-[11.5px]"} font-medium tabular-nums`}
                    >
                      {isVertical ? `${activeCityWeather.temp}°` : `${activeCityWeather.temp}°C`}
                    </span>
                  )}
                </span>
              </button>
            )}

            <div className="relative hidden sm:block">
              <button
                id="btn-taskbar-tray-overflow"
                type="button"
                onClick={() => {
                  onCloseDirectCommand();
                  setIsQuickSettingsOpen(false);
                  setIsNotificationCenterOpen(false);
                  setIsTrayOverflowOpen((prev) => !prev);
                }}
                aria-label="Show hidden icons"
                className={`taskbar-press-btn ${isVertical ? "w-8 h-7" : "w-7 h-[34px]"} rounded-[5px] flex items-center justify-center hover:bg-black/[0.06] dark:hover:bg-white/[0.08] transition-colors cursor-pointer border-none`}
              >
                <span className="taskbar-press-icon inline-flex items-center justify-center">
                  <ChevronUp
                    className={`w-3.5 h-3.5 transition-transform ${isTrayOverflowOpen ? "rotate-180" : ""}`}
                  />
                </span>
              </button>

              <AnimatePresence>
                {isTrayOverflowOpen && (
                  <motion.div
                    ref={trayOverflowRef}
                    initial={
                      !animateDockFlyouts
                        ? false
                        : { opacity: 0, y: taskbarLocation === "top" ? -10 : 10, scale: 0.96 }
                    }
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={
                      !animateDockFlyouts
                        ? { opacity: 0, transition: { duration: 0 } }
                        : { opacity: 0, y: taskbarLocation === "top" ? -10 : 10, scale: 0.96 }
                    }
                    transition={!animateDockFlyouts ? { duration: 0 } : { duration: 0.14 }}
                    style={{
                      bottom:
                        taskbarLocation === "top"
                          ? undefined
                          : taskbarLocation === "bottom"
                            ? `${flyoutBottomOffset}px`
                            : "12px",
                      top: taskbarLocation === "top" ? `${flyoutBottomOffset}px` : undefined,
                      left: taskbarLocation === "left" ? `${flyoutBottomOffset}px` : undefined,
                      right:
                        taskbarLocation === "left"
                          ? undefined
                          : taskbarLocation === "right"
                            ? `${flyoutBottomOffset}px`
                            : "48px",
                      backgroundColor: isLightMode
                        ? "rgba(245, 245, 247, 0.92)"
                        : "rgba(30, 32, 37, 0.92)",
                      backdropFilter: "blur(28px)",
                    }}
                    className="fixed w-[195px] p-1.5 rounded-[10px] border border-black/10 dark:border-white/[0.12] shadow-2xl space-y-0.5 z-[9500]"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        updateSetting("nativeKeyboard", !settings.nativeKeyboard);
                        setIsTrayOverflowOpen(false);
                      }}
                      className="w-full h-8 px-2.5 rounded-[6px] flex items-center gap-2.5 text-[12px] hover:bg-black/[0.06] dark:hover:bg-white/[0.08] cursor-pointer text-left border-none"
                    >
                      <Keyboard className="w-3.5 h-3.5" />
                      <span>
                        {settings.nativeKeyboard ? "Hide touch keyboard" : "Touch keyboard"}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onLaunchRoute("/project-odion");
                        setIsTrayOverflowOpen(false);
                      }}
                      className="w-full h-8 px-2.5 rounded-[6px] flex items-center gap-2.5 text-[12px] hover:bg-black/[0.06] dark:hover:bg-white/[0.08] cursor-pointer text-left border-none"
                    >
                      <SettingsIcon className="w-3.5 h-3.5" />
                      <span>SodiumOS Preferences</span>
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {renderPinnedTrayControls(false)}

            <div className="relative">
              <button
                id="btn-taskbar-quick-settings"
                type="button"
                onClick={() => {
                  onCloseDirectCommand();
                  setIsTrayOverflowOpen(false);
                  setIsNotificationCenterOpen(false);
                  setIsQuickSettingsOpen((prev) => !prev);
                }}
                aria-label="Quick settings"
                aria-expanded={isQuickSettingsOpen}
                className={`taskbar-press-btn ${isVertical ? "w-9 py-1.5 px-1 justify-center" : "h-[34px] px-2"} rounded-[5px] flex items-center transition-colors cursor-pointer border-none ${
                  isQuickSettingsOpen
                    ? "bg-black/10 dark:bg-white/[0.14]"
                    : "hover:bg-black/[0.06] dark:hover:bg-white/[0.08]"
                }`}
              >
                <span
                  className={`taskbar-press-icon inline-flex items-center ${isVertical ? "flex-col gap-1" : "gap-2"}`}
                >
                  {pcQuickState.airplaneMode ? (
                    <Plane className="w-3.5 h-3.5" />
                  ) : (
                    <Wifi className="w-3.5 h-3.5" />
                  )}
                  {isMuted ? (
                    <VolumeX className="w-3.5 h-3.5" />
                  ) : (
                    <Volume2 className="w-3.5 h-3.5" />
                  )}
                  <Battery8 className="w-3.5 h-3.5" />
                </span>
              </button>
            </div>

            <div
              className={`flex items-center shrink-0 ${isVertical ? "flex-col gap-1 w-full" : "gap-0"}`}
            >
              <TaskbarClock
                clockTextSizeClass={clockTextSizeClass}
                heightClass={
                  isFloating ? (taskbarScale === "small" ? "h-[30px]" : "h-[36px]") : "h-[36px]"
                }
                isVertical={isVertical}
                ariaExpanded={isNotificationCenterOpen}
                onClick={() => {
                  onCloseDirectCommand();
                  onCloseStartMenu();
                  setIsSearchOpen(false);
                  setIsTrayOverflowOpen(false);
                  setIsTaskViewOpen(false);
                  setIsWidgetsOpen(false);
                  setIsQuickSettingsOpen(false);
                  setIsNotificationCenterOpen((prev) => !prev);
                }}
              />

              {/* Direct Command icon placed tightly to the right / below Clock Tray */}
              {showDirectCommand && (
                <button
                  id="btn-taskbar-direct-command"
                  type="button"
                  onClick={() => {
                    onCloseStartMenu();
                    setIsSearchOpen(false);
                    setIsQuickSettingsOpen(false);
                    setIsNotificationCenterOpen(false);
                    setIsTrayOverflowOpen(false);
                    setIsTaskViewOpen(false);
                    onToggleDirectCommand();
                  }}
                  onMouseEnter={(e) => showTooltip("Console Direct", e)}
                  onMouseLeave={() => setHoverTooltip(null)}
                  aria-label="Console Direct"
                  aria-expanded={isDirectCommandOpen}
                  className={`taskbar-press-btn ${directCmdBtnSizeClass} rounded-[6px] flex items-center justify-center shrink-0 transition-colors duration-150 cursor-pointer border-none ${
                    isDirectCommandOpen
                      ? "bg-black/10 dark:bg-white/[0.14]"
                      : "hover:bg-black/[0.06] dark:hover:bg-white/[0.08]"
                  }`}
                >
                  <span className="taskbar-press-icon inline-flex items-center justify-center">
                    {settings.framedIcons ? (
                      <MacOSDirectCommandIcon className={directCommandIconSizeClass} />
                    ) : (
                      <img
                        src="/assets/aistudio/direct_command_6240d59d.png"
                        alt="Console Direct"
                        draggable={false}
                        className={`framed-dock-icon direct-command-dock-icon ${directCommandIconSizeClass} object-contain select-none pointer-events-none`}
                      />
                    )}
                  </span>
                </button>
              )}
            </div>
          </div>
        )}
      </motion.footer>

      {/* Portaled Control Center (outside #windows-taskbar so backdropFilter blurs the desktop/windows cleanly) */}
      {typeof document !== "undefined" &&
        createPortal(
          <AnimatePresence>
            {isQuickSettingsOpen && (
              <motion.div
                key="windows-control-center"
                ref={quickSettingsRef}
                initial={
                  !animateDockFlyouts
                    ? false
                    : isMobileMode
                      ? { y: "calc(-100% - 64px)" }
                      : {
                          x:
                            taskbarLocation === "left" ? "calc(-100% - 96px)" : "calc(100% + 96px)",
                        }
                }
                animate={{
                  x: 0,
                  y: 0,
                  transition: !animateDockFlyouts
                    ? { duration: 0 }
                    : { duration: 0.28, ease: [0.16, 1, 0.3, 1] },
                }}
                exit={
                  !animateDockFlyouts
                    ? undefined
                    : isMobileMode
                      ? {
                          y: "calc(-100% - 64px)",
                          transition: { duration: 0.22, ease: [0.4, 0, 1, 1] },
                        }
                      : {
                          x:
                            taskbarLocation === "left" ? "calc(-100% - 96px)" : "calc(100% + 96px)",
                          transition: { duration: 0.22, ease: [0.4, 0, 1, 1] },
                        }
                }
                style={
                  isMobileMode
                    ? {
                        top: `${MOBILE_TOP_BAR_HEIGHT_PX + 8}px`,
                        right: "10px",
                        left: "10px",
                        marginLeft: "auto",
                        marginRight: "auto",
                        zIndex: 9500,
                      }
                    : isReimaginedDockbar
                      ? {
                          top: `${REIMAGINED_TOP_BAR_HEIGHT_PX + 8}px`,
                          right:
                            taskbarLocation === "right" ? `${taskbarThickness + 12}px` : "12px",
                          zIndex: 9500,
                        }
                      : {
                          bottom:
                            taskbarLocation === "top"
                              ? undefined
                              : taskbarLocation === "bottom"
                                ? `${flyoutBottomOffset}px`
                                : "12px",
                          top: taskbarLocation === "top" ? `${flyoutBottomOffset}px` : undefined,
                          left: taskbarLocation === "left" ? `${flyoutBottomOffset}px` : undefined,
                          right:
                            taskbarLocation === "left"
                              ? undefined
                              : taskbarLocation === "right"
                                ? `${flyoutBottomOffset}px`
                                : "12px",
                          zIndex: 9500,
                        }
                }
                className={
                  isMobileMode
                    ? "fixed w-[calc(100vw-20px)] max-w-[396px]"
                    : "fixed w-[356px] max-w-[calc(100vw-24px)]"
                }
              >
                <div
                  id="windows-control-center"
                  role="dialog"
                  aria-label="Quick settings"
                  style={{
                    maxHeight: isMobileMode
                      ? `calc(100vh - ${MOBILE_TOP_BAR_HEIGHT_PX + MOBILE_TASKBAR_HEIGHT_PX + 16}px)`
                      : isReimaginedDockbar
                        ? `calc(100vh - ${
                            REIMAGINED_TOP_BAR_HEIGHT_PX +
                            (taskbarLocation === "bottom" ? taskbarThickness : 0) +
                            24
                          }px)`
                        : "calc(100vh - 84px)",
                    overflowY: "auto",
                  }}
                  className="w-full flex flex-col gap-2.5 select-none text-[#111827] dark:text-white no-scrollbar"
                >
                  <section
                    aria-label="Quick settings"
                    className="w-full bg-transparent border-0 shadow-none overflow-visible"
                  >
                    <div className="p-1 space-y-2.5">
                      <div className="flex items-center justify-between gap-2 px-1">
                        <span className="text-[12.5px] font-semibold tracking-tight text-[#111827]/90 dark:text-white/95 drop-shadow-[0_1px_2px_rgba(0,0,0,0.18)]">
                          Quick settings
                        </span>
                        <button
                          type="button"
                          onClick={() => setIsQuickSettingsCollapsed((prev) => !prev)}
                          aria-label={
                            isQuickSettingsCollapsed
                              ? "Expand quick settings"
                              : "Collapse quick settings"
                          }
                          aria-expanded={!isQuickSettingsCollapsed}
                          className="w-6 h-6 rounded-full bg-white/80 dark:bg-white/[0.1] hover:bg-white dark:hover:bg-white/[0.16] border border-black/[0.06] dark:border-white/[0.08] flex items-center justify-center cursor-pointer transition-colors"
                        >
                          {isQuickSettingsCollapsed ? (
                            <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                          ) : (
                            <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                          )}
                        </button>
                      </div>

                      {!isQuickSettingsCollapsed && (
                        <>
                          {isCustomizingControls ? (
                            <div className="cc-glass-card rounded-[22px] p-3.5 space-y-3">
                              <div className="flex items-center justify-between gap-2 pb-1 border-b border-black/[0.07] dark:border-white/[0.08]">
                                <div className="flex items-center gap-1.5 min-w-0">
                                  <Pencil className="w-4 h-4 opacity-80 shrink-0" />
                                  <span className="text-[12px] font-semibold truncate">
                                    Customize controls
                                  </span>
                                </div>
                                <div className="flex items-center gap-1.5 shrink-0">
                                  <button
                                    type="button"
                                    onClick={resetControlLayout}
                                    title="Reset to default layout"
                                    className="h-6 px-2 rounded-[5px] bg-transparent hover:bg-black/[0.06] dark:hover:bg-white/[0.08] text-[11px] font-medium inline-flex items-center gap-1 border border-black/10 dark:border-white/15 cursor-pointer"
                                  >
                                    <RotateCcw className="w-3 h-3" />
                                    <span>Reset</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setIsCustomizingControls(false);
                                      setDraggedControlId(null);
                                    }}
                                    className="h-6 px-2.5 rounded-[5px] bg-[#0067b8] dark:bg-[#4cc2ff] text-white dark:text-[#0b1220] text-[11px] font-semibold inline-flex items-center gap-1 border-none cursor-pointer shadow-none"
                                  >
                                    <Check className="w-3 h-3" />
                                    <span>Done</span>
                                  </button>
                                </div>
                              </div>

                              <div className="text-[10.5px] opacity-70">
                                Drag tiles or use arrows to rearrange, and add or remove shortcuts.
                              </div>

                              <div className="grid grid-cols-3 gap-2 max-h-[224px] overflow-y-auto pr-0.5 no-scrollbar">
                                {controlCenterIds.map((id, idx) => {
                                  const meta = ALL_CONTROL_CENTER_ITEMS.find(
                                    (item) => item.id === id,
                                  );
                                  if (!meta) return null;
                                  const renderCustomIcon = () => {
                                    switch (id) {
                                      case "theme":
                                        return settings.theme === "light" ? (
                                          <Sun className="w-4 h-4 shrink-0" />
                                        ) : (
                                          <Moon className="w-4 h-4 shrink-0" />
                                        );
                                      case "night-light":
                                        return <Sunset className="w-4 h-4 shrink-0" />;
                                      case "airplane-mode":
                                        return <Plane className="w-4 h-4 shrink-0" />;
                                      case "energy-saver":
                                        return <Leaf className="w-4 h-4 shrink-0" />;
                                      case "nearby-sharing":
                                        return <Share2 className="w-4 h-4 shrink-0" />;
                                      case "touch-keyboard":
                                        return <Keyboard className="w-4 h-4 shrink-0" />;
                                      case "mobile-mode":
                                        return <Smartphone className="w-4 h-4 shrink-0" />;
                                      case "screensight":
                                        return <ScanText className="w-4 h-4 shrink-0" />;
                                      case "speedtest":
                                        return (
                                          <SpeedtestDefaultGauge className="w-4 h-4 shrink-0" />
                                        );
                                      case "pc-settings":
                                        return <SettingsIcon className="w-4 h-4 shrink-0" />;
                                      case "wifi":
                                        return <Wifi className="w-4 h-4 shrink-0" />;
                                      case "bluetooth":
                                        return <Bluetooth className="w-4 h-4 shrink-0" />;
                                      case "personalization":
                                        return <Paintbrush className="w-4 h-4 shrink-0" />;
                                      case "file-explorer":
                                        return <FolderOpen className="w-4 h-4 shrink-0" />;
                                      case "notes":
                                        return <StickyNote className="w-4 h-4 shrink-0" />;
                                      case "camera":
                                        return <Camera className="w-4 h-4 shrink-0" />;
                                      case "calculator":
                                        return <CalculatorIcon className="w-4 h-4 shrink-0" />;
                                      case "direct-command":
                                        return <Terminal className="w-4 h-4 shrink-0" />;
                                      case "show-desktop":
                                        return <Monitor className="w-4 h-4 shrink-0" />;
                                      case "mute-audio":
                                        return <VolumeX className="w-4 h-4 shrink-0" />;
                                    }
                                  };
                                  return (
                                    <div
                                      key={id}
                                      draggable
                                      onDragStart={() => setDraggedControlId(id)}
                                      onDragOver={(e) => {
                                        e.preventDefault();
                                      }}
                                      onDrop={(e) => {
                                        e.preventDefault();
                                        if (!draggedControlId || draggedControlId === id) return;
                                        const fromIdx = controlCenterIds.indexOf(draggedControlId);
                                        if (fromIdx >= 0) moveControlIndex(fromIdx, idx);
                                        setDraggedControlId(null);
                                      }}
                                      onDragEnd={() => setDraggedControlId(null)}
                                      className={`relative min-h-[82px] p-1.5 rounded-[8px] bg-black/[0.05] dark:bg-white/[0.08] border-none flex flex-col items-center justify-between cursor-grab active:cursor-grabbing transition-opacity ${
                                        draggedControlId === id ? "opacity-45" : "opacity-100"
                                      }`}
                                    >
                                      <div className="w-full flex items-center justify-between gap-0.5">
                                        <div className="flex items-center gap-0.5">
                                          <button
                                            type="button"
                                            disabled={idx === 0}
                                            onClick={() => moveControlIndex(idx, idx - 1)}
                                            aria-label={`Move ${meta.label} back`}
                                            className="w-4 h-4 rounded-[4px] flex items-center justify-center hover:bg-black/10 dark:hover:bg-white/10 disabled:opacity-25 border-none bg-transparent cursor-pointer"
                                          >
                                            <ChevronLeft className="w-3 h-3" />
                                          </button>
                                          <button
                                            type="button"
                                            disabled={idx === controlCenterIds.length - 1}
                                            onClick={() => moveControlIndex(idx, idx + 1)}
                                            aria-label={`Move ${meta.label} forward`}
                                            className="w-4 h-4 rounded-[4px] flex items-center justify-center hover:bg-black/10 dark:hover:bg-white/10 disabled:opacity-25 border-none bg-transparent cursor-pointer"
                                          >
                                            <ChevronRight className="w-3 h-3" />
                                          </button>
                                        </div>
                                        {meta.removable && (
                                          <button
                                            type="button"
                                            onClick={() => removeControlId(id)}
                                            aria-label={`Remove ${meta.label}`}
                                            className="w-4 h-4 rounded-[4px] flex items-center justify-center hover:bg-red-500/20 text-red-500 dark:text-red-400 border-none bg-transparent cursor-pointer"
                                          >
                                            <X className="w-3 h-3" />
                                          </button>
                                        )}
                                      </div>
                                      <div className="flex flex-col items-center justify-center gap-0.5 w-full min-w-0">
                                        {renderCustomIcon()}
                                        <span className="text-[10px] font-medium leading-[1.15] text-center line-clamp-1 max-w-full px-0.5">
                                          {id === "theme"
                                            ? settings.theme === "light"
                                              ? "Day"
                                              : "Night"
                                            : meta.label}
                                        </span>
                                      </div>
                                      <div className="flex items-center gap-0.5 mt-0.5">
                                        {(["small", "wide", "large"] as const).map((sz) => {
                                          const currentSz = controlCenterSizes[id] || "small";
                                          const isSelected = currentSz === sz;
                                          const shortLabel =
                                            sz === "small" ? "S" : sz === "wide" ? "W" : "L";
                                          return (
                                            <button
                                              key={sz}
                                              type="button"
                                              onClick={(e) => {
                                                e.stopPropagation();
                                                setControlSize(id, sz);
                                              }}
                                              aria-label={`Resize ${meta.label} to ${sz}`}
                                              title={`Size: ${sz}`}
                                              className={`h-[15px] min-w-[17px] px-1 rounded-[4px] text-[9px] font-semibold border-none cursor-pointer transition-colors ${
                                                isSelected
                                                  ? "bg-[#2170cc] text-white"
                                                  : "bg-black/10 dark:bg-white/15 hover:bg-black/20 dark:hover:bg-white/25 text-inherit"
                                              }`}
                                            >
                                              {shortLabel}
                                            </button>
                                          );
                                        })}
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>

                              {ALL_CONTROL_CENTER_ITEMS.some(
                                (item) => !controlCenterIds.includes(item.id),
                              ) && (
                                <div className="pt-2 border-t border-black/[0.07] dark:border-white/[0.08] space-y-1.5">
                                  <div className="text-[11px] font-semibold opacity-80">
                                    Add shortcuts
                                  </div>
                                  <div className="flex flex-wrap gap-1.5 max-h-[104px] overflow-y-auto no-scrollbar">
                                    {ALL_CONTROL_CENTER_ITEMS.filter(
                                      (item) => !controlCenterIds.includes(item.id),
                                    ).map((item) => (
                                      <button
                                        key={item.id}
                                        type="button"
                                        onClick={() => addControlId(item.id)}
                                        className="h-[26px] px-2 rounded-[6px] bg-black/[0.05] dark:bg-white/[0.08] hover:bg-black/[0.09] dark:hover:bg-white/[0.13] border-none outline-none text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer"
                                      >
                                        <Plus className="w-3 h-3 shrink-0" />
                                        <span>{item.label}</span>
                                      </button>
                                    ))}
                                  </div>
                                </div>
                              )}
                            </div>
                          ) : (
                            <>
                              {/* Top modular Control Center capsules (Wi-Fi / Theme Mode + System Audio) */}
                              <div className="grid grid-cols-2 gap-2.5">
                                <div className="flex flex-col gap-2">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      updatePcQuickState({
                                        wifiEnabled: !pcQuickState.wifiEnabled,
                                        airplaneMode: pcQuickState.wifiEnabled
                                          ? pcQuickState.airplaneMode
                                          : false,
                                      })
                                    }
                                    className="cc-glass-card h-[50px] px-2.5 rounded-full flex items-center gap-2.5 cursor-pointer text-left transition-transform active:scale-[0.98]"
                                  >
                                    <span
                                      className={`w-[32px] h-[32px] rounded-full flex items-center justify-center shrink-0 transition-colors ${
                                        pcQuickState.wifiEnabled && !pcQuickState.airplaneMode
                                          ? "bg-white text-[#2170cc] shadow-sm"
                                          : "bg-black/10 dark:bg-white/15 text-[#111827] dark:text-white"
                                      }`}
                                    >
                                      <Wifi className="w-[16px] h-[16px]" aria-hidden="true" />
                                    </span>
                                    <span className="min-w-0 leading-tight">
                                      <span className="block text-[12px] font-semibold truncate">
                                        Wi-Fi
                                      </span>
                                      <span className="block text-[10px] opacity-70 truncate">
                                        {pcQuickState.wifiEnabled && !pcQuickState.airplaneMode
                                          ? "Connected"
                                          : "Off"}
                                      </span>
                                    </span>
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() =>
                                      updateSetting(
                                        "theme",
                                        settings.theme === "light" ? "dark" : "light",
                                      )
                                    }
                                    aria-label="Theme Mode"
                                    className="cc-glass-card h-[50px] px-2.5 rounded-full flex items-center gap-2.5 cursor-pointer text-left transition-transform active:scale-[0.98]"
                                  >
                                    <span
                                      className={`w-[32px] h-[32px] rounded-full flex items-center justify-center shrink-0 transition-colors ${
                                        settings.theme === "light"
                                          ? "bg-white text-[#2170cc] shadow-sm"
                                          : "bg-[#2170cc] text-white shadow-sm"
                                      }`}
                                    >
                                      {settings.theme === "light" ? (
                                        <Sun className="w-[16px] h-[16px]" aria-hidden="true" />
                                      ) : (
                                        <Moon className="w-[16px] h-[16px]" aria-hidden="true" />
                                      )}
                                    </span>
                                    <span className="min-w-0 leading-tight">
                                      <span className="block text-[12px] font-semibold truncate">
                                        {settings.theme === "light" ? "Day mode" : "Night mode"}
                                      </span>
                                      <span className="block text-[10px] opacity-70 truncate">
                                        {settings.theme === "light" ? "Light theme" : "Dark theme"}
                                      </span>
                                    </span>
                                  </button>
                                </div>

                                <div className="cc-glass-card h-[108px] p-3 rounded-[22px] flex flex-col justify-between">
                                  <div className="flex items-start justify-between gap-2">
                                    <span className="w-[34px] h-[34px] rounded-[10px] bg-white/75 dark:bg-white/15 flex items-center justify-center shrink-0">
                                      {isMuted ? (
                                        <VolumeX
                                          className="w-[18px] h-[18px] opacity-80"
                                          aria-hidden="true"
                                        />
                                      ) : (
                                        <Volume2
                                          className="w-[18px] h-[18px] text-[#2170cc] dark:text-white"
                                          aria-hidden="true"
                                        />
                                      )}
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        updatePcQuickState({
                                          soundMuted: !pcQuickState.soundMuted,
                                        })
                                      }
                                      aria-label={isMuted ? "Unmute" : "Mute"}
                                      className={`h-[26px] px-2.5 rounded-full text-[10.5px] font-semibold border-0 cursor-pointer transition-colors ${
                                        isMuted
                                          ? "bg-[#2170cc] text-white"
                                          : "bg-black/[0.08] dark:bg-white/[0.14] text-[#111827] dark:text-white hover:bg-black/[0.14] dark:hover:bg-white/[0.22]"
                                      }`}
                                    >
                                      {isMuted ? "Muted" : "Mute"}
                                    </button>
                                  </div>
                                  <div className="leading-tight">
                                    <div className="text-[12px] font-semibold truncate">
                                      System Audio
                                    </div>
                                    <div className="text-[10.5px] opacity-70 truncate">
                                      {isMuted ? "Output muted" : "Speakers active"}
                                    </div>
                                  </div>
                                </div>
                              </div>

                              {/* Separate frosted glass Display card with Settings-style slider */}
                              <div className="cc-glass-card rounded-[20px] px-3 py-2.5 space-y-1.5">
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-[11.5px] font-semibold opacity-90">
                                    Display
                                  </span>
                                  <span className="text-[10.5px] tabular-nums opacity-75">
                                    {pcQuickState.brightness}%
                                  </span>
                                </div>
                                <div className="flex items-center gap-2">
                                  <Sun
                                    className="w-[14px] h-[14px] opacity-75 shrink-0"
                                    aria-hidden="true"
                                  />
                                  <ControlCenterWinUISlider
                                    label="Brightness"
                                    min={20}
                                    max={100}
                                    value={pcQuickState.brightness}
                                    onChange={(nextBrightness) =>
                                      updatePcQuickState({ brightness: nextBrightness })
                                    }
                                  />
                                  <Sun
                                    className="w-[16px] h-[16px] opacity-90 shrink-0"
                                    aria-hidden="true"
                                  />
                                </div>
                              </div>

                              {/* Separate frosted glass Sound card with Settings-style slider */}
                              <div className="cc-glass-card rounded-[20px] px-3 py-2.5 space-y-1.5">
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-[11.5px] font-semibold opacity-90">
                                    Sound
                                  </span>
                                  <span className="text-[10.5px] tabular-nums opacity-75">
                                    {isMuted ? 0 : volume}%
                                  </span>
                                </div>
                                <div className="flex items-center gap-2">
                                  <VolumeX
                                    className="w-[14px] h-[14px] opacity-75 shrink-0"
                                    aria-hidden="true"
                                  />
                                  <ControlCenterWinUISlider
                                    label="Volume"
                                    min={0}
                                    max={100}
                                    value={isMuted ? 0 : volume}
                                    onChange={(nextVolume) =>
                                      updatePcQuickState({
                                        soundMuted: nextVolume === 0,
                                        soundVolume: nextVolume,
                                      })
                                    }
                                  />
                                  <Volume2
                                    className="w-[15px] h-[15px] opacity-85 shrink-0"
                                    aria-hidden="true"
                                  />
                                </div>
                              </div>

                              {/* Scrollable 4-column dense resizable Quick Action Buttons (Small circle / Wide pill / Large card) */}
                              <div className="max-h-[244px] overflow-y-auto no-scrollbar py-0.5">
                                <div
                                  aria-label="Quick settings controls"
                                  className="grid grid-cols-4 grid-flow-dense gap-2.5 content-start items-center"
                                >
                                  {controlCenterIds.map((id) => {
                                    const size: ControlCenterItemSize =
                                      controlCenterSizes[id] || "small";
                                    const isPinnedToTray = pinnedTrayControlIds.includes(id);

                                    const handleTileContextMenu = (
                                      e: React.MouseEvent<HTMLElement>,
                                    ) => {
                                      e.preventDefault();
                                      e.stopPropagation();
                                      setHoverTooltip(null);
                                      setTaskbarContextMenu(null);
                                      setTaskMenu(null);
                                      setControlContextMenu({
                                        id,
                                        source: "control-center",
                                        x: e.clientX,
                                        y: e.clientY,
                                      });
                                    };

                                    const handleTileDragStart = (
                                      e: React.DragEvent<HTMLElement>,
                                    ) => {
                                      draggedControlIdRef.current = id;
                                      lastMovedTargetRef.current = null;
                                      justDraggedControlRef.current = false;
                                      setDraggedControlId(id);
                                      if (e.dataTransfer) {
                                        e.dataTransfer.effectAllowed = "move";
                                        e.dataTransfer.setData("text/plain", id);
                                      }
                                    };

                                    const handleTileDragEnter = (
                                      e: React.DragEvent<HTMLElement>,
                                    ) => {
                                      e.preventDefault();
                                      const fromId =
                                        draggedControlIdRef.current ?? draggedControlId;
                                      if (!fromId || fromId === id) return;
                                      if (lastMovedTargetRef.current === id) return;
                                      lastMovedTargetRef.current = id;
                                      justDraggedControlRef.current = true;
                                      moveControlById(fromId, id);
                                    };

                                    const handleTileDragOver = (
                                      e: React.DragEvent<HTMLElement>,
                                    ) => {
                                      e.preventDefault();
                                      if (e.dataTransfer) {
                                        e.dataTransfer.dropEffect = "move";
                                      }
                                    };

                                    const handleTileDrop = (e: React.DragEvent<HTMLElement>) => {
                                      e.preventDefault();
                                      const transferredId = e.dataTransfer?.getData(
                                        "text/plain",
                                      ) as ControlCenterItemId | undefined;
                                      const fromId =
                                        draggedControlIdRef.current ??
                                        draggedControlId ??
                                        transferredId;
                                      if (
                                        fromId &&
                                        fromId !== id &&
                                        lastMovedTargetRef.current !== id
                                      ) {
                                        justDraggedControlRef.current = true;
                                        moveControlById(fromId, id);
                                      }
                                      draggedControlIdRef.current = null;
                                      lastMovedTargetRef.current = null;
                                      setDraggedControlId(null);
                                      window.setTimeout(() => {
                                        justDraggedControlRef.current = false;
                                      }, 120);
                                    };

                                    const handleTileDragEnd = () => {
                                      draggedControlIdRef.current = null;
                                      lastMovedTargetRef.current = null;
                                      setDraggedControlId(null);
                                      window.setTimeout(() => {
                                        justDraggedControlRef.current = false;
                                      }, 120);
                                    };

                                    const isSpeedtest = id === "speedtest";
                                    const opt = isSpeedtest
                                      ? {
                                          label: "Speedtest",
                                          icon: (
                                            <SpeedtestDefaultGauge
                                              aria-hidden="true"
                                              className="w-[18px] h-[18px] shrink-0"
                                            />
                                          ),
                                          isColored: false,
                                          ariaPressed: undefined as boolean | undefined,
                                          onTrigger: () => setIsQuickSettingsOpen(false),
                                        }
                                      : getControlCenterOption(
                                          id,
                                          "w-[18px] h-[18px]",
                                          "control-center",
                                        );

                                    const getStatusText = () => {
                                      if (id === "bluetooth") return opt.isColored ? "On" : "Off";
                                      if (id === "wifi") return opt.isColored ? "Connected" : "Off";
                                      if (id === "nearby-sharing")
                                        return opt.isColored ? "Everyone" : "Off";
                                      if (id === "night-light")
                                        return opt.isColored ? "Active" : "Off";
                                      if (id === "airplane-mode")
                                        return opt.isColored ? "On" : "Off";
                                      if (id === "energy-saver")
                                        return opt.isColored ? "Saving power" : "Off";
                                      if (id === "touch-keyboard")
                                        return opt.isColored ? "Enabled" : "Off";
                                      if (id === "mobile-mode") return opt.isColored ? "On" : "Off";
                                      if (id === "mute-audio")
                                        return opt.isColored ? "Muted" : "Unmuted";
                                      if (id === "theme")
                                        return settings.theme === "light"
                                          ? "Light theme"
                                          : "Dark theme";
                                      if (isSpeedtest) return "speedtest.net";
                                      return "Open";
                                    };

                                    const statusText = getStatusText();
                                    const dragClass =
                                      draggedControlId === id ? "opacity-45 scale-[0.97]" : "";

                                    const tileContent =
                                      size === "wide" ? (
                                        <>
                                          <span
                                            className={`w-[32px] h-[32px] rounded-full flex items-center justify-center shrink-0 transition-colors ${
                                              opt.isColored
                                                ? "bg-white text-[#2170cc] shadow-sm"
                                                : "bg-black/10 dark:bg-white/15 text-[#111827] dark:text-white"
                                            }`}
                                          >
                                            <span
                                              aria-hidden="true"
                                              className="inline-flex items-center justify-center"
                                            >
                                              {opt.icon}
                                            </span>
                                          </span>
                                          <span className="min-w-0 leading-tight flex-1">
                                            <span className="block text-[11.5px] font-semibold truncate">
                                              {opt.label}
                                            </span>
                                            <span className="block text-[10px] opacity-70 truncate">
                                              {statusText}
                                            </span>
                                          </span>
                                          {isPinnedToTray && (
                                            <Pin
                                              aria-hidden="true"
                                              className="w-3 h-3 opacity-60 shrink-0 pointer-events-none"
                                            />
                                          )}
                                        </>
                                      ) : size === "large" ? (
                                        <>
                                          <div className="flex items-start justify-between gap-2 w-full">
                                            <span
                                              className={`w-[34px] h-[34px] rounded-[10px] flex items-center justify-center shrink-0 transition-colors ${
                                                opt.isColored
                                                  ? "bg-[#2170cc] text-white shadow-sm"
                                                  : "bg-white/75 dark:bg-white/15 text-[#111827] dark:text-white"
                                              }`}
                                            >
                                              <span
                                                aria-hidden="true"
                                                className="inline-flex items-center justify-center"
                                              >
                                                {opt.icon}
                                              </span>
                                            </span>
                                            <span
                                              className={`h-[24px] px-2 rounded-full text-[10px] font-semibold inline-flex items-center gap-1 shrink-0 ${
                                                opt.isColored
                                                  ? "bg-[#2170cc] text-white"
                                                  : "bg-black/[0.08] dark:bg-white/[0.14] text-[#111827] dark:text-white"
                                              }`}
                                            >
                                              {isPinnedToTray && (
                                                <Pin
                                                  aria-hidden="true"
                                                  className="w-2.5 h-2.5 pointer-events-none"
                                                />
                                              )}
                                              {opt.ariaPressed !== undefined
                                                ? opt.isColored
                                                  ? "On"
                                                  : "Off"
                                                : "Open"}
                                            </span>
                                          </div>
                                          <div className="leading-tight w-full min-w-0">
                                            <div className="text-[12px] font-semibold truncate">
                                              {opt.label}
                                            </div>
                                            <div className="text-[10.5px] opacity-70 truncate">
                                              {statusText}
                                            </div>
                                          </div>
                                        </>
                                      ) : (
                                        <div
                                          className="cc-control-tile-box w-[50px] h-[50px] rounded-full flex items-center justify-center relative transition-colors shrink-0"
                                          data-colored={opt.isColored ? "true" : "false"}
                                        >
                                          {isPinnedToTray && (
                                            <Pin
                                              aria-hidden="true"
                                              className="w-2.5 h-2.5 opacity-70 absolute -top-0.5 -right-0.5 pointer-events-none"
                                            />
                                          )}
                                          <span
                                            aria-hidden="true"
                                            className="inline-flex items-center justify-center"
                                          >
                                            {opt.icon}
                                          </span>
                                        </div>
                                      );

                                    const sizeClass =
                                      size === "wide"
                                        ? `col-span-2 row-span-1 cc-glass-card h-[50px] px-2.5 rounded-full flex items-center gap-2.5 cursor-pointer text-left text-[#111827] dark:text-white no-underline transition-[opacity,transform] duration-150 active:scale-[0.98] ${dragClass}`
                                        : size === "large"
                                          ? `col-span-2 row-span-2 cc-glass-card cc-control-large h-[110px] p-3 rounded-[22px] flex flex-col justify-between cursor-pointer text-left text-[#111827] dark:text-white no-underline transition-[opacity,transform] duration-150 active:scale-[0.98] ${dragClass}`
                                          : `col-span-1 row-span-1 cc-control-tile relative flex items-center justify-center cursor-pointer border-0 outline-none shadow-none no-underline bg-transparent p-0 transition-[opacity,transform] duration-150 mx-auto ${dragClass}`;

                                    if (isSpeedtest) {
                                      return (
                                        <a
                                          key={id}
                                          href="https://www.speedtest.net"
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          draggable
                                          aria-label="Speedtest"
                                          title="Speedtest"
                                          data-control-center-item={id}
                                          data-control-size={size}
                                          data-colored="false"
                                          onDragStart={handleTileDragStart}
                                          onDragEnter={handleTileDragEnter}
                                          onDragOver={handleTileDragOver}
                                          onDrop={handleTileDrop}
                                          onDragEnd={handleTileDragEnd}
                                          onClick={(e) => {
                                            if (justDraggedControlRef.current) {
                                              e.preventDefault();
                                              return;
                                            }
                                            setIsQuickSettingsOpen(false);
                                          }}
                                          onContextMenu={handleTileContextMenu}
                                          className={sizeClass}
                                        >
                                          {tileContent}
                                        </a>
                                      );
                                    }

                                    return (
                                      <button
                                        key={id}
                                        type="button"
                                        draggable
                                        aria-label={opt.label}
                                        title={opt.label}
                                        data-control-center-item={id}
                                        data-control-size={size}
                                        aria-pressed={opt.ariaPressed}
                                        data-colored={opt.isColored ? "true" : "false"}
                                        onDragStart={handleTileDragStart}
                                        onDragEnter={handleTileDragEnter}
                                        onDragOver={handleTileDragOver}
                                        onDrop={handleTileDrop}
                                        onDragEnd={handleTileDragEnd}
                                        onClick={() => {
                                          if (justDraggedControlRef.current) return;
                                          opt.onTrigger();
                                        }}
                                        onContextMenu={handleTileContextMenu}
                                        className={sizeClass}
                                      >
                                        {tileContent}
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>
                            </>
                          )}
                        </>
                      )}
                    </div>

                    {/* Floating glass footer utility bar */}
                    <div className="cc-glass-card mt-1 h-[42px] px-3 rounded-full flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 text-[11.5px] font-medium tabular-nums text-[#111827]/85 dark:text-white/85">
                        {pcQuickState.energySaver && (
                          <Leaf className="w-3.5 h-3.5 text-[#107c10] dark:text-[#6ccb5f]" />
                        )}
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setIsQuickSettingsCollapsed(false);
                            setIsCustomizingControls((prev) => !prev);
                          }}
                          aria-label="Edit quick settings"
                          title="Edit quick settings"
                          className={`w-7 h-7 rounded-[6px] flex items-center justify-center border-none cursor-pointer transition-colors ${
                            isCustomizingControls
                              ? "bg-black/10 dark:bg-white/15"
                              : "bg-transparent hover:bg-black/[0.06] dark:hover:bg-white/[0.08]"
                          }`}
                        >
                          <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setIsQuickSettingsOpen(false);
                            onLaunchRoute("/system-settings");
                          }}
                          aria-label="Open System Preferences"
                          title="System Preferences"
                          className="w-7 h-7 rounded-[6px] flex items-center justify-center bg-transparent hover:bg-black/[0.06] dark:hover:bg-white/[0.08] border-none cursor-pointer transition-colors"
                        >
                          <SettingsIcon className="w-4 h-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setIsQuickSettingsOpen(false);
                            if (onLockScreen) onLockScreen();
                            else if (onShutdownSystem) onShutdownSystem();
                            else onLaunchRoute("/sodver");
                          }}
                          aria-label="Power"
                          title="Lock or Power"
                          className="w-7 h-7 rounded-[6px] flex items-center justify-center bg-transparent hover:bg-black/[0.06] dark:hover:bg-white/[0.08] border-none cursor-pointer transition-colors"
                        >
                          <Power className="w-4 h-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setIsQuickSettingsOpen(false);
                            onLaunchRoute("/auth");
                          }}
                          aria-label={controlCenterProfile.displayName}
                          title={controlCenterProfile.displayName}
                          className={`w-7 h-7 rounded-full ml-0.5 text-[10.5px] font-semibold flex items-center justify-center overflow-hidden cursor-pointer hover:opacity-90 transition-opacity ${
                            isLightMode
                              ? "bg-black/[0.08] hover:bg-black/[0.13] text-[#111827] border border-black/[0.12]"
                              : "bg-white/20 text-white border border-white/[0.16]"
                          }`}
                        >
                          {controlCenterProfile.avatarUrl ? (
                            <img
                              src={controlCenterProfile.avatarUrl}
                              alt={controlCenterProfile.displayName}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <span>{controlCenterInitials || <User className="w-3.5 h-3.5" />}</span>
                          )}
                        </button>
                      </div>
                    </div>
                  </section>
                </div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body,
        )}

      {/* Portaled Notification Center (opened from date & time tray on desktop taskbar) */}
      {typeof document !== "undefined" &&
        createPortal(
          <AnimatePresence>
            {isNotificationCenterOpen && (
              <motion.div
                key="windows-notification-center"
                ref={notificationCenterRef}
                initial={
                  !animateDockFlyouts
                    ? false
                    : isMobileMode
                      ? { y: "calc(-100% - 64px)" }
                      : {
                          x:
                            taskbarLocation === "left" ? "calc(-100% - 96px)" : "calc(100% + 96px)",
                        }
                }
                animate={{
                  x: 0,
                  y: 0,
                  transition: !animateDockFlyouts
                    ? { duration: 0 }
                    : { duration: 0.28, ease: [0.16, 1, 0.3, 1] },
                }}
                exit={
                  !animateDockFlyouts
                    ? undefined
                    : isMobileMode
                      ? {
                          y: "calc(-100% - 64px)",
                          transition: { duration: 0.22, ease: [0.4, 0, 1, 1] },
                        }
                      : {
                          x:
                            taskbarLocation === "left" ? "calc(-100% - 96px)" : "calc(100% + 96px)",
                          transition: { duration: 0.22, ease: [0.4, 0, 1, 1] },
                        }
                }
                style={
                  isMobileMode
                    ? {
                        top: `${MOBILE_TOP_BAR_HEIGHT_PX + 8}px`,
                        right: "10px",
                        left: "10px",
                        marginLeft: "auto",
                        marginRight: "auto",
                        zIndex: 9500,
                      }
                    : isReimaginedDockbar
                      ? {
                          top: `${REIMAGINED_TOP_BAR_HEIGHT_PX + 8}px`,
                          right:
                            taskbarLocation === "right" ? `${taskbarThickness + 12}px` : "12px",
                          zIndex: 9500,
                        }
                      : {
                          bottom:
                            taskbarLocation === "top"
                              ? undefined
                              : taskbarLocation === "bottom"
                                ? `${flyoutBottomOffset}px`
                                : "12px",
                          top: taskbarLocation === "top" ? `${flyoutBottomOffset}px` : undefined,
                          left: taskbarLocation === "left" ? `${flyoutBottomOffset}px` : undefined,
                          right:
                            taskbarLocation === "left"
                              ? undefined
                              : taskbarLocation === "right"
                                ? `${flyoutBottomOffset}px`
                                : "12px",
                          zIndex: 9500,
                        }
                }
                className={
                  isMobileMode
                    ? "fixed w-[calc(100vw-20px)] max-w-[396px]"
                    : "fixed w-[356px] max-w-[calc(100vw-24px)]"
                }
              >
                <div
                  id="windows-notification-center"
                  role="dialog"
                  aria-label="Notification Center"
                  style={{
                    maxHeight: isMobileMode
                      ? `calc(100vh - ${MOBILE_TOP_BAR_HEIGHT_PX + MOBILE_TASKBAR_HEIGHT_PX + 16}px)`
                      : isReimaginedDockbar
                        ? `calc(100vh - ${
                            REIMAGINED_TOP_BAR_HEIGHT_PX +
                            (taskbarLocation === "bottom" ? taskbarThickness : 0) +
                            24
                          }px)`
                        : "calc(100vh - 84px)",
                    overflowY: "auto",
                  }}
                  className="w-full flex flex-col gap-2.5 select-none text-[#111827] dark:text-white no-scrollbar"
                >
                  <section
                    aria-label="Notifications"
                    style={{
                      backgroundColor: isReimaginedDockbar
                        ? isLightMode
                          ? "rgba(226, 233, 243, 0.40)"
                          : "rgba(28, 30, 36, 0.40)"
                        : isLightMode
                          ? "rgba(226, 233, 243, 0.76)"
                          : "rgba(28, 30, 36, 0.80)",
                      backdropFilter: "blur(36px) saturate(165%)",
                      WebkitBackdropFilter: "blur(36px) saturate(165%)",
                    }}
                    className="w-full rounded-[12px] border border-black/10 dark:border-white/[0.12] shadow-[0_14px_38px_rgba(0,0,0,0.22)] p-3.5 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-[13.5px] font-semibold tracking-tight">
                          Notifications
                        </span>
                        <span
                          aria-label={`${controlCenterNotifications.length} notifications`}
                          className="min-w-[20px] h-5 px-1.5 rounded-full bg-black/[0.06] dark:bg-white/[0.12] text-[11px] font-semibold inline-flex items-center justify-center tabular-nums"
                        >
                          {controlCenterNotifications.length}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => notificationActions.clearAll()}
                        disabled={controlCenterNotifications.length === 0}
                        className="h-[26px] px-2.5 rounded-full bg-white/80 dark:bg-white/[0.1] hover:bg-white dark:hover:bg-white/[0.16] disabled:opacity-45 disabled:cursor-default text-[11.5px] font-medium text-[#111827] dark:text-white border border-black/[0.06] dark:border-white/[0.08] cursor-pointer transition-colors"
                      >
                        Clear all
                      </button>
                    </div>

                    {controlCenterNotifications.length > 0 ? (
                      <div className="space-y-2 max-h-[220px] overflow-y-auto search-menu-scroller pr-0.5">
                        {controlCenterNotifications.map((notif: SystemNotificationItem) => {
                          const NotifIcon =
                            notif.source === "settings"
                              ? SettingsIcon
                              : notif.source === "search"
                                ? Search
                                : notif.source === "sidebar"
                                  ? PanelLeft
                                  : notif.source === "live-tv"
                                    ? Tv
                                    : notif.source === "gallery"
                                      ? Images
                                      : notif.source === "camera"
                                        ? Camera
                                        : Bell;
                          const formattedTime = new Date(notif.timestamp).toLocaleTimeString([], {
                            hour: "numeric",
                            minute: "2-digit",
                          });
                          return (
                            <div
                              key={notif.id}
                              onClick={() => {
                                if (notif.route) {
                                  setIsNotificationCenterOpen(false);
                                  onLaunchRoute(notif.route);
                                }
                              }}
                              className={`group rounded-[8px] px-2.5 py-2 bg-white/55 dark:bg-white/[0.06] hover:bg-white/80 dark:hover:bg-white/[0.1] transition-colors ${
                                notif.route ? "cursor-pointer" : ""
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2 mb-1">
                                <div className="flex items-center gap-1.5 min-w-0 text-[11px] text-[#4b5563] dark:text-[#cbd5e1]">
                                  <NotifIcon
                                    className="w-3.5 h-3.5 shrink-0 opacity-85"
                                    aria-hidden="true"
                                  />
                                  <span className="font-medium truncate">{notif.appName}</span>
                                  <span className="opacity-70 shrink-0 tabular-nums">
                                    {formattedTime}
                                  </span>
                                </div>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    notificationActions.dismiss(notif.id);
                                  }}
                                  aria-label={`Dismiss ${notif.title}`}
                                  className="w-5 h-5 rounded-full flex items-center justify-center opacity-70 hover:opacity-100 hover:bg-black/[0.08] dark:hover:bg-white/[0.14] border-none bg-transparent cursor-pointer shrink-0"
                                >
                                  <X className="w-3 h-3" aria-hidden="true" />
                                </button>
                              </div>
                              <div className="text-[12.5px] font-semibold leading-snug text-[#111827] dark:text-white truncate">
                                {notif.title}
                              </div>
                              <div className="text-[11.5px] leading-snug text-[#4b5563] dark:text-[#cbd5e1]/85 line-clamp-2 mt-0.5">
                                {notif.body}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="py-4 text-center text-[11.5px] opacity-60">
                        No new notifications
                      </div>
                    )}
                  </section>

                  {/* Calendar Flyout positioned directly below Notification Flyout */}
                  <section
                    id="windows-calendar-flyout"
                    aria-label="Calendar"
                    style={{
                      backgroundColor: isReimaginedDockbar
                        ? isLightMode
                          ? "rgba(226, 233, 243, 0.40)"
                          : "rgba(28, 30, 36, 0.40)"
                        : isLightMode
                          ? "rgba(226, 233, 243, 0.76)"
                          : "rgba(28, 30, 36, 0.80)",
                      backdropFilter: "blur(36px) saturate(165%)",
                      WebkitBackdropFilter: "blur(36px) saturate(165%)",
                    }}
                    className="w-full rounded-[12px] border border-black/10 dark:border-white/[0.12] shadow-[0_14px_38px_rgba(0,0,0,0.22)] overflow-hidden"
                  >
                    <div className="px-3.5 py-2.5 flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          const now = calendarGridData.today;
                          setCalendarMonthDate(new Date(now.getFullYear(), now.getMonth(), 1));
                          setSelectedCalendarDateKey(calendarGridData.todayKey);
                        }}
                        className="text-[13px] font-semibold tracking-tight text-left hover:opacity-80 bg-transparent border-none p-0 cursor-pointer text-[#111827] dark:text-white"
                      >
                        {calendarGridData.headerDateLabel}
                      </button>
                      <button
                        type="button"
                        onClick={() => setIsCalendarCollapsed((prev) => !prev)}
                        aria-label={isCalendarCollapsed ? "Expand calendar" : "Collapse calendar"}
                        aria-expanded={!isCalendarCollapsed}
                        className="w-6 h-6 rounded-full bg-white/80 dark:bg-white/[0.1] hover:bg-white dark:hover:bg-white/[0.16] border border-black/[0.06] dark:border-white/[0.08] flex items-center justify-center cursor-pointer transition-colors shrink-0"
                      >
                        {isCalendarCollapsed ? (
                          <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                        ) : (
                          <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                        )}
                      </button>
                    </div>

                    {!isCalendarCollapsed && (
                      <div className="px-3.5 pb-3 pt-2 border-t border-black/[0.07] dark:border-white/[0.08] space-y-2">
                        <div
                          id="windows-calendar-clock"
                          aria-label="Current time"
                          className="flex items-baseline gap-1.5 pt-0.5 pb-0.5"
                        >
                          <span className="text-[28px] font-semibold leading-none tracking-tight tabular-nums text-[#111827] dark:text-white">
                            {odionQuickState.use24HourClock
                              ? calendarClockParts.timeWithSeconds
                              : calendarClockParts.timeWithSeconds.replace(/\s?(AM|PM)$/i, "")}
                          </span>
                          {!odionQuickState.use24HourClock && (
                            <span className="text-[13px] font-medium opacity-75 uppercase">
                              {calendarClockParts.ampm}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              const now = calendarGridData.today;
                              setCalendarMonthDate(new Date(now.getFullYear(), now.getMonth(), 1));
                              setSelectedCalendarDateKey(calendarGridData.todayKey);
                            }}
                            className="text-[12.5px] font-semibold text-[#111827] dark:text-white hover:opacity-80 bg-transparent border-none p-0 cursor-pointer"
                          >
                            {calendarGridData.monthYearLabel}
                          </button>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() =>
                                setCalendarMonthDate(
                                  (prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1),
                                )
                              }
                              aria-label="Previous month"
                              className="w-6 h-6 rounded-[6px] flex items-center justify-center hover:bg-black/[0.06] dark:hover:bg-white/[0.1] bg-transparent border-none cursor-pointer"
                            >
                              <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setCalendarMonthDate(
                                  (prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1),
                                )
                              }
                              aria-label="Next month"
                              className="w-6 h-6 rounded-[6px] flex items-center justify-center hover:bg-black/[0.06] dark:hover:bg-white/[0.1] bg-transparent border-none cursor-pointer"
                            >
                              <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        </div>

                        <div className="grid grid-cols-7 text-center text-[11px] font-medium opacity-75">
                          {["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map((dayLabel) => (
                            <div key={dayLabel} className="h-6 flex items-center justify-center">
                              {dayLabel}
                            </div>
                          ))}
                        </div>

                        <div className="grid grid-cols-7 gap-y-0.5 text-center">
                          {calendarGridData.cells.map((cell) => {
                            const isToday = cell.key === calendarGridData.todayKey;
                            const isSelected = cell.key === selectedCalendarDateKey;
                            return (
                              <button
                                key={cell.key}
                                type="button"
                                onClick={() => {
                                  setSelectedCalendarDateKey(cell.key);
                                  if (!cell.isCurrentMonth) {
                                    setCalendarMonthDate(
                                      new Date(cell.date.getFullYear(), cell.date.getMonth(), 1),
                                    );
                                  }
                                }}
                                aria-label={cell.date.toLocaleDateString("en-US", {
                                  weekday: "long",
                                  month: "long",
                                  day: "numeric",
                                  year: "numeric",
                                })}
                                aria-pressed={isSelected}
                                data-calendar-date={
                                  isToday || isSelected ? "selected" : "unselected"
                                }
                                className={`w-8 h-8 mx-auto rounded-full flex items-center justify-center text-[12px] tabular-nums transition-colors border-none cursor-pointer ${
                                  isToday
                                    ? "bg-[#0067b8] dark:bg-[#4cc2ff] text-white dark:text-[#0b1220] font-semibold"
                                    : isSelected
                                      ? "bg-black/[0.08] dark:bg-white/[0.16] ring-1 ring-[#0067b8] dark:ring-[#4cc2ff] font-medium text-[#111827] dark:text-white"
                                      : cell.isCurrentMonth
                                        ? "bg-transparent text-[#111827] dark:text-white hover:bg-black/[0.06] dark:hover:bg-white/[0.08]"
                                        : "bg-transparent text-[#111827]/40 dark:text-white/35 hover:bg-black/[0.05] dark:hover:bg-white/[0.06]"
                                }`}
                              >
                                {cell.day}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </section>
                </div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body,
        )}

      {/* WinUI 3 Acrylic Tooltip matching Sidebar tooltip */}
      {typeof document !== "undefined" &&
        createPortal(
          <AnimatePresence>
            {hoverTooltip &&
              (() => {
                const tooltipLayout = getDockTooltipLayout(
                  hoverTooltip.left,
                  hoverTooltip.top,
                  hoverTooltip.scale ?? 1,
                );
                return (
                  <motion.div
                    ref={hoverTooltipElRef}
                    key="taskbar-hover-tooltip"
                    role="tooltip"
                    data-tooltip-scale={tooltipLayout.effectiveScale.toFixed(3)}
                    data-tooltip-fade={isDockMagnificationEnabled ? "false" : "true"}
                    initial={isDockMagnificationEnabled ? false : { opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={
                      isDockMagnificationEnabled
                        ? { opacity: 0, transition: { duration: 0 } }
                        : { opacity: 0 }
                    }
                    transition={
                      isDockMagnificationEnabled
                        ? { duration: 0 }
                        : { duration: 0.18, ease: "easeOut" }
                    }
                    style={{
                      position: "fixed",
                      bottom: tooltipLayout.bottom,
                      top: tooltipLayout.top,
                      left: tooltipLayout.left,
                      right: tooltipLayout.right,
                      transformOrigin: tooltipLayout.transformOrigin,
                      transform: tooltipLayout.transform,
                      transition:
                        "transform 95ms cubic-bezier(0.22, 1, 0.36, 1), bottom 95ms cubic-bezier(0.22, 1, 0.36, 1), top 95ms cubic-bezier(0.22, 1, 0.36, 1)",
                      backgroundColor: isLightMode
                        ? "rgba(255, 255, 255, 0.50)"
                        : "rgba(24, 24, 28, 0.50)",
                      backdropFilter: "blur(16px) saturate(140%)",
                      WebkitBackdropFilter: "blur(16px) saturate(140%)",
                    }}
                    className="fluent-tooltip z-[2147483647] px-3 py-1.5 min-h-[30px] flex items-center rounded-[6px] text-[#111827] dark:text-white text-xs font-medium shadow-[0_4px_20px_rgba(0,0,0,0.18)] border-0 outline-none pointer-events-none whitespace-nowrap select-none"
                  >
                    {hoverTooltip.label}
                  </motion.div>
                );
              })()}
          </AnimatePresence>,
          document.body,
        )}

      {typeof document !== "undefined" &&
        createPortal(
          <AnimatePresence>
            {taskMenu && (
              <div
                key={`task-menu-${taskMenu.tabId ?? taskMenu.route}-${taskMenu.x}`}
                ref={taskMenuRef}
                data-windows-context-menu="true"
                style={{
                  position: "fixed",
                  left:
                    taskbarLocation === "left"
                      ? `${flyoutBottomOffset}px`
                      : taskbarLocation === "right"
                        ? undefined
                        : Math.max(8, Math.min(taskMenu.x, window.innerWidth - 190)),
                  right: taskbarLocation === "right" ? `${flyoutBottomOffset}px` : undefined,
                  bottom:
                    taskbarLocation === "bottom"
                      ? `${taskbarThickness + effectiveTaskbarBottom + 6}px`
                      : undefined,
                  top:
                    taskbarLocation === "top"
                      ? `${taskbarThickness + effectiveTaskbarBottom + 6}px`
                      : isVertical
                        ? Math.max(8, Math.min(taskMenu.y, window.innerHeight - 220))
                        : undefined,
                  zIndex: 2147483647,
                }}
                className="fluent-context-menu-wrapper pointer-events-auto"
              >
                <motion.div
                  {...(!animateContextualMenus
                    ? {
                        initial: { opacity: 1 },
                        animate: { opacity: 1 },
                        exit: { opacity: 0, transition: { duration: 0 } },
                      }
                    : taskbarLocation === "top"
                      ? contextMenuMotionProps
                      : contextMenuUpMotionProps)}
                  role="menu"
                  style={flyoutPanelStyle}
                  className={`w-[180px] p-1 ${flyoutPanelClassName} fluent-context-menu shadow-none space-y-0.5 text-[#111827] dark:text-white`}
                >
                  {taskMenu.tabId && (
                    <>
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          onTaskbarWindowClick(taskMenu.tabId);
                          setTaskMenu(null);
                        }}
                        className="w-full h-8 px-2.5 rounded-[5px] flex items-center gap-2.5 text-[12px] hover:bg-black/[0.06] dark:hover:bg-white/[0.08] cursor-pointer text-left border-none"
                      >
                        <Minus className="w-[18px] h-[18px] shrink-0 text-[#111827] dark:text-white" />
                        <span>
                          {windowStates[taskMenu.tabId]?.isMinimized ? "Restore" : "Minimize"}
                        </span>
                      </button>
                      {!(
                        taskMenu.route === "/sodver" || taskMenu.route?.startsWith("/sodver/")
                      ) && (
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            onToggleMaximizeWindow(taskMenu.tabId);
                            setTaskMenu(null);
                          }}
                          className="w-full h-8 px-2.5 rounded-[5px] flex items-center gap-2.5 text-[12px] hover:bg-black/[0.06] dark:hover:bg-white/[0.08] cursor-pointer text-left border-none"
                        >
                          <Square className="w-[18px] h-[18px] shrink-0 text-[#111827] dark:text-white" />
                          <span>
                            {windowStates[taskMenu.tabId]?.isMaximized
                              ? "Restore size"
                              : "Maximize"}
                          </span>
                        </button>
                      )}
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          onLaunchNewWindow(getAppLaunchRoute(taskMenu.route));
                          setTaskMenu(null);
                        }}
                        className="w-full h-8 px-2.5 rounded-[5px] flex items-center gap-2.5 text-[12px] hover:bg-black/[0.06] dark:hover:bg-white/[0.08] cursor-pointer text-left border-none"
                      >
                        <Plus className="w-[18px] h-[18px] shrink-0 text-[#111827] dark:text-white" />
                        <span>New window</span>
                      </button>
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          onDuplicateWindow(taskMenu.tabId);
                          setTaskMenu(null);
                        }}
                        className="w-full h-8 px-2.5 rounded-[5px] flex items-center gap-2.5 text-[12px] hover:bg-black/[0.06] dark:hover:bg-white/[0.08] cursor-pointer text-left border-none"
                      >
                        <Copy className="w-[18px] h-[18px] shrink-0 text-[#111827] dark:text-white" />
                        <span>Duplicate window</span>
                      </button>
                      <div className="h-[1px] my-1 bg-black/10 dark:bg-white/10" />
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          onCloseWindow(taskMenu.tabId);
                          setTaskMenu(null);
                        }}
                        className="w-full h-8 px-2.5 rounded-[5px] flex items-center gap-2.5 text-[12px] text-[#c42b1c] dark:text-[#ff99a4] hover:bg-black/[0.06] dark:hover:bg-white/[0.08] cursor-pointer text-left border-none"
                      >
                        <X className="w-[18px] h-[18px] shrink-0" />
                        <span>Close window</span>
                      </button>
                      <div className="h-[1px] my-1 bg-black/10 dark:bg-white/10" />
                    </>
                  )}
                  {(() => {
                    const startApp = findStartAppForRoute(taskMenu.route);
                    const onTaskbar = isRoutePinnedToTaskbar(taskbarPins, taskMenu.route);
                    const onStart = startApp ? !startUnpinned.includes(startApp.id) : false;
                    const itemClass =
                      "w-full h-8 px-2.5 rounded-[5px] flex items-center gap-2.5 text-[12px] hover:bg-black/[0.06] dark:hover:bg-white/[0.08] cursor-pointer text-left border-none";
                    return (
                      <>
                        {!taskMenu.tabId && (
                          <>
                            <button
                              type="button"
                              role="menuitem"
                              onClick={() => {
                                onCloseStartMenu();
                                onCloseDirectCommand();
                                setIsSearchOpen(false);
                                onLaunchRoute(taskMenu.route);
                                setTaskMenu(null);
                              }}
                              className={itemClass}
                            >
                              <ExternalLink className="w-[18px] h-[18px] shrink-0 text-[#111827] dark:text-white" />
                              <span className="truncate">{taskMenu.title}</span>
                            </button>
                            <div className="h-[1px] my-1 bg-black/10 dark:bg-white/10" />
                          </>
                        )}
                        {startApp && (
                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              if (onStart) pinActions.unpinFromStart(startApp.id);
                              else pinActions.pinToStart(startApp.id);
                              setTaskMenu(null);
                            }}
                            className={itemClass}
                          >
                            {onStart ? (
                              <PinOff className="w-[18px] h-[18px] shrink-0 text-[#111827] dark:text-white" />
                            ) : (
                              <Pin className="w-[18px] h-[18px] shrink-0 text-[#111827] dark:text-white" />
                            )}
                            <span>{onStart ? "Unpin from Begin" : "Pin to Begin"}</span>
                          </button>
                        )}
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            if (onTaskbar) {
                              pinActions.unpinFromTaskbar(taskMenu.route);
                            } else {
                              pinActions.pinToTaskbar(taskMenu.route, taskMenu.title);
                              // Keep the icon where it was: swap its open-window slot for the new pinned slot
                              if (taskMenu.tabId) {
                                const tabKey = `tab:${taskMenu.tabId}`;
                                const pinKey = `pin:${taskbarPinId(canonicalPinRoute(taskMenu.route))}`;
                                const keys = orderedTaskbarSlots.map((slot) => slot.key);
                                const idx = keys.indexOf(tabKey);
                                if (idx !== -1) {
                                  keys.splice(idx, 1, pinKey);
                                  setTaskbarOrder(keys);
                                  try {
                                    localStorage.setItem(TASKBAR_ORDER_KEY, JSON.stringify(keys));
                                  } catch {}
                                }
                              }
                            }
                            setTaskMenu(null);
                          }}
                          className={itemClass}
                        >
                          {onTaskbar ? (
                            <PinOff className="w-[18px] h-[18px] shrink-0 text-[#111827] dark:text-white" />
                          ) : (
                            <Pin className="w-[18px] h-[18px] shrink-0 text-[#111827] dark:text-white" />
                          )}
                          <span>{onTaskbar ? "Unpin from Dockbar" : "Pin to Dockbar"}</span>
                        </button>
                      </>
                    );
                  })()}
                </motion.div>
              </div>
            )}
          </AnimatePresence>,
          document.body,
        )}

      <AnimatePresence>
        {taskbarContextMenu && (
          <WindowsContextMenu
            key={`tb-ctx-${taskbarContextMenu.source}-${taskbarContextMenu.x}-${taskbarContextMenu.y}`}
            x={taskbarContextMenu.x}
            y={taskbarContextMenu.y}
            ariaLabel={
              taskbarContextMenu.source === "menubar" ? "Menubar actions" : "Dockbar actions"
            }
            onClose={() => setTaskbarContextMenu(null)}
            items={
              taskbarContextMenu.source === "menubar"
                ? [
                    {
                      id: "mb-theme-mode",
                      label: "Theme mode",
                      icon: isLightMode ? (
                        <Sun className="w-4 h-4" />
                      ) : (
                        <Moon className="w-4 h-4" />
                      ),
                      submenu: [
                        {
                          id: "mb-theme-light",
                          label: "Day",
                          icon: <Sun className="w-4 h-4" />,
                          checked: isLightMode,
                          onSelect: () => updateSetting("theme", "light"),
                        },
                        {
                          id: "mb-theme-dark",
                          label: "Night",
                          icon: <Moon className="w-4 h-4" />,
                          checked: !isLightMode,
                          onSelect: () => updateSetting("theme", "dark"),
                        },
                      ],
                    },
                    {
                      id: "mb-auto-hide-menubar",
                      label: "Auto-hide Menubar",
                      icon: <EyeOff className="w-4 h-4" />,
                      checked: Boolean(settings.autoHideMenuBar),
                      onSelect: () => updateSetting("autoHideMenuBar", !settings.autoHideMenuBar),
                    },
                    {
                      id: "mb-settings",
                      label: "Menubar settings",
                      icon: <SettingsIcon className="w-4 h-4" />,
                      onSelect: () => {
                        onLaunchRoute("/project-odion", { appSection: "personalization-menubar" });
                      },
                    },
                  ]
                : [
                    {
                      id: "tb-location",
                      label: "Location",
                      icon:
                        taskbarLocation === "top" ? (
                          <PanelTop className="w-4 h-4" />
                        ) : taskbarLocation === "left" ? (
                          <PanelLeft className="w-4 h-4" />
                        ) : taskbarLocation === "right" ? (
                          <PanelRight className="w-4 h-4" />
                        ) : (
                          <PanelBottom className="w-4 h-4" />
                        ),
                      submenu: [
                        {
                          id: "tb-loc-bottom",
                          label: "Bottom",
                          icon: <PanelBottom className="w-4 h-4" />,
                          checked: taskbarLocation === "bottom",
                          onSelect: () => updateSetting("taskbarLocation", "bottom"),
                        },
                        {
                          id: "tb-loc-top",
                          label: "Top",
                          icon: <PanelTop className="w-4 h-4" />,
                          checked: taskbarLocation === "top",
                          onSelect: () => updateSetting("taskbarLocation", "top"),
                        },
                        {
                          id: "tb-loc-left",
                          label: "Left",
                          icon: <PanelLeft className="w-4 h-4" />,
                          checked: taskbarLocation === "left",
                          onSelect: () => updateSetting("taskbarLocation", "left"),
                        },
                        {
                          id: "tb-loc-right",
                          label: "Right",
                          icon: <PanelRight className="w-4 h-4" />,
                          checked: taskbarLocation === "right",
                          onSelect: () => updateSetting("taskbarLocation", "right"),
                        },
                      ],
                    },
                    {
                      id: "tb-auto-hide",
                      label: "Auto-hide Dockbar",
                      icon: <EyeOff className="w-4 h-4" />,
                      checked: Boolean(settings.autoHideTaskDock),
                      onSelect: () => updateSetting("autoHideTaskDock", !settings.autoHideTaskDock),
                    },
                    {
                      id: "tb-settings",
                      label: "Dockbar settings",
                      icon: <SettingsIcon className="w-4 h-4" />,
                      onSelect: () => {
                        onLaunchRoute("/project-odion", { appSection: "personalization-dockbar" });
                      },
                    },
                  ]
            }
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {controlContextMenu &&
          (() => {
            const isPinned = pinnedTrayControlIds.includes(controlContextMenu.id);
            const currentSize: ControlCenterItemSize =
              controlCenterSizes[controlContextMenu.id] || "small";
            const meta = ALL_CONTROL_CENTER_ITEMS.find((i) => i.id === controlContextMenu.id);
            const label = meta?.label || controlContextMenu.id;
            const ctxItems = [
              {
                id: isPinned ? "cc-unpin-tray" : "cc-pin-tray",
                label: isPinned ? "Unpin from Dockbar tray" : "Pin to Dockbar tray",
                icon: isPinned ? <PinOff className="w-4 h-4" /> : <Pin className="w-4 h-4" />,
                onSelect: () => togglePinControlToTray(controlContextMenu.id),
              },
              ...(controlContextMenu.source === "control-center"
                ? [
                    { id: "cc-resize-divider", divider: true },
                    {
                      id: "cc-resize-submenu",
                      label: "Resize button",
                      icon: <Square className="w-4 h-4" />,
                      submenu: [
                        {
                          id: "cc-size-small",
                          label: "Small button",
                          checked: currentSize === "small",
                          onSelect: () => setControlSize(controlContextMenu.id, "small"),
                        },
                        {
                          id: "cc-size-wide",
                          label: "Wide button",
                          checked: currentSize === "wide",
                          onSelect: () => setControlSize(controlContextMenu.id, "wide"),
                        },
                        {
                          id: "cc-size-large",
                          label: "Large button",
                          checked: currentSize === "large",
                          onSelect: () => setControlSize(controlContextMenu.id, "large"),
                        },
                      ],
                    },
                  ]
                : []),
            ];
            return (
              <WindowsContextMenu
                key={`cc-ctx-${controlContextMenu.id}-${controlContextMenu.x}-${controlContextMenu.y}`}
                x={controlContextMenu.x}
                y={controlContextMenu.y}
                ariaLabel={`${label} options`}
                onClose={() => setControlContextMenu(null)}
                items={ctxItems}
              />
            );
          })()}
      </AnimatePresence>

      <WindowsWidgetsBoard
        isOpen={isWidgetsOpen}
        onClose={() => setIsWidgetsOpen(false)}
        onLaunchRoute={onLaunchRoute}
        channels={channels}
        onSelectChannel={onSelectChannel}
        taskbarBottomGap={effectiveTaskbarBottom}
        isTaskbarFloating={isFloating}
      />

      {!isMobileMode && (
        <CharmsBar
          isEnabled={settings.charmsBar !== false}
          isDesktopRevealed={isDesktopRevealed}
          isLightMode={isLightMode}
          spatialGlass={settings.spatialGlass !== false}
          animateDockFlyouts={animateDockFlyouts}
          isReimaginedDockbar={isReimaginedDockbar}
          autoHideMenuBar={Boolean(settings.autoHideMenuBar)}
          onOpenMissionControls={() => {
            onCloseStartMenu();
            onCloseDirectCommand();
            setIsWidgetsOpen(false);
            setIsSearchOpen(false);
            setIsQuickSettingsOpen(false);
            setIsNotificationCenterOpen(false);
            setIsTrayOverflowOpen(false);
            setHoverTooltip(null);
            setIsTaskViewOpen(true);
          }}
          onOpenBegin={() => {
            onCloseDirectCommand();
            setIsWidgetsOpen(false);
            setIsSearchOpen(false);
            setIsQuickSettingsOpen(false);
            setIsNotificationCenterOpen(false);
            setIsTrayOverflowOpen(false);
            setIsTaskViewOpen(false);
            setHoverTooltip(null);
            if (!isStartMenuOpen) {
              onToggleStartMenu();
            }
          }}
          onOpenSearch={() => {
            searchMorphOriginRef.current = null;
            setSearchMorphOrigin(null);
            setIsSearchMorphAnimating(false);
            onCloseStartMenu();
            onCloseDirectCommand();
            setIsWidgetsOpen(false);
            setIsQuickSettingsOpen(false);
            setIsNotificationCenterOpen(false);
            setIsTrayOverflowOpen(false);
            setIsTaskViewOpen(false);
            setHoverTooltip(null);
            setIsSearchOpen(true);
          }}
          onOpenSettings={() => {
            onCloseStartMenu();
            onCloseDirectCommand();
            setIsWidgetsOpen(false);
            setIsSearchOpen(false);
            setIsQuickSettingsOpen(false);
            setIsNotificationCenterOpen(false);
            setIsTrayOverflowOpen(false);
            setIsTaskViewOpen(false);
            setHoverTooltip(null);
            onLaunchRoute("/project-odion");
          }}
        />
      )}
    </>
  );
};
