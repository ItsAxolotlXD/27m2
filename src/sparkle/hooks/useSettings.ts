// @ts-nocheck -- ported as-is from the original Sparkle project, which was not written for this strict TypeScript setup.
import { useSyncExternalStore } from "react";
import { CustomKeybinds } from "../types";
import { DEFAULT_KEYBINDS } from "../utils/keybinds";
import { keyboardSound } from "../utils/keyboardSound";
import {
  CUSTOM_WALLPAPER_ID,
  DEFAULT_DARK_WALLPAPER_ID,
  DEFAULT_WALLPAPER_ID,
  DREAMSCENE_WALLPAPER_ID,
  SPOTLIGHT_COLLECTION_THEME_ID,
  WINDOWS_WALLPAPERS,
  getWallpaperById,
  getWallpaperForMode,
  readCustomWallpaper,
  type WallpaperOption,
} from "../constants/wallpapers";
import { hasDreamSceneVideo } from "../services/dreamSceneStorage";
import {
  getCurrentSpotlightPhoto,
  normalizeSpotlightInterval,
  normalizeSpotlightTarget,
  type SpotlightInterval,
  type SpotlightTarget,
} from "../services/spotlightService";

export interface SystemSettings {
  theme: "dark" | "light";
  themeVersion?: number;
  superDarkMode: boolean;
  spatialGlass: boolean;
  spatialGlassVersion?: number;
  spatialGlassOpacity: number; // 0 to 100 (%)
  spatialGlassBlur: number; // 0 to 100 (%)
  disableShinyOutline?: boolean;
  dockToSidebar: boolean;
  fontScale: number; // 0: Cực nhỏ, 1: Nhỏ, 2: Trung bình, 3: Lớn, 4: Cực lớn
  fontScaleVersion?: number;
  autoScrollBanner: boolean;
  autoHideSidebar: boolean;
  hoverToExpand: boolean;
  hoverToExpandVersion?: number;
  searchCategories: boolean;
  searchNews: boolean;
  searchTv: boolean;
  searchChannelNumber: boolean;
  searchSettings: boolean;
  searchResultActions: boolean;
  searchResultApps: boolean;
  searchResultFiles: boolean;
  searchResultFolders: boolean;
  searchResultSettings: boolean;
  searchResultWeb: boolean;
  searchHistoryEnabled: boolean;
  reduceAllMotion: boolean;
  animateWindows: boolean;
  animateWindowsVersion?: number;
  animateDock: boolean;
  animateDockFlyouts: boolean;
  animateContextualMenus: boolean;
  animateControls: boolean;
  animateSidebar: boolean;
  animateModals: boolean;
  animatePageTransitions: boolean;
  immersiveSearch: boolean;
  nativeKeyboard: boolean;
  nativeKeyboardVersion?: number;
  keyboardNumberRow: boolean;
  keyboardClipboard: boolean;
  keyboardSoundEnabled: boolean;
  immersiveSidebar: boolean;
  sidebarPosition: "left" | "right";
  navigationMode: "sidebar" | "topbar" | "floaty";
  navModeVersion?: number;
  floatingSearchBar: boolean;
  floatingSearchBarVersion?: number;
  streamAspectRatio: "16:9" | "4:3";
  developerMode: boolean;
  animatedBootScreen: boolean;
  triangleExperiment: boolean;
  triangleExperimentVersion?: number;
  tabbedSparkle: boolean;
  tabbedSparkleVersion?: number;
  windowsMode: boolean;
  windowsModeVersion?: number;
  mobileMode: boolean;
  floatBar: boolean;
  floatBarVersion?: number;
  startLayoutConcept: boolean;
  startLayoutConceptVersion?: number;
  discoverFunctional: boolean;
  discoverFunctionalVersion?: number;
  winUIDropdownMenus: boolean;
  winUIDropdownMenusVersion?: number;
  updatedFluentIcons: boolean;
  updatedFluentIconsVersion?: number;
  framedIcons: boolean;
  framedIconsVersion?: number;
  liquidGlass: boolean;
  liquidGlassVersion?: number;
  liquidGlassBlur: number; // 0 to 100 (%) legacy fallback
  liquidGlassOpacity: number; // 0 to 100 (%) legacy fallback
  liquidGlassButtonsBlur: number; // default 20
  liquidGlassButtonsOpacity: number; // default 50
  liquidGlassDockBlur: number; // default 20
  liquidGlassDockOpacity: number; // default 30
  liquidGlassMenuBarBlur: number; // default 20
  liquidGlassMenuBarOpacity: number; // default 10
  liquidGlassSidebarBlur: number; // default 20
  liquidGlassSidebarOpacity: number; // default 50
  liquidGlassPopupBlur: number; // default 20
  liquidGlassPopupOpacity: number; // default 50
  liquidGlassWidgetsBlur: number; // default 20
  liquidGlassWidgetsOpacity: number; // default 50
  naturalLanguageSearchIndex: boolean;
  naturalLanguageSearchIndexVersion?: number;
  dynamicSearchPreviews: boolean;
  dynamicSearchPreviewsVersion?: number;
  mousePointerSize: number;
  windowsWallpaper: string;
  wallpaperVersion?: number;
  desktopWallpaperFollowsTheme: boolean;
  spotlightInterval: SpotlightInterval;
  spotlightTarget: SpotlightTarget;
  spotlightStaticWallpaper?: string;
  dynamicThemesEnabled: boolean;
  dynamicThemesLightTime: string;
  dynamicThemesDarkTime: string;
  windowsUiScale: "small" | "default" | "large";
  taskbarSearchStyle: "box" | "button" | "hide";
  taskbarScale: "small" | "default" | "large";
  taskbarAlignment: "center" | "left";
  taskbarLocation: "bottom" | "top" | "left" | "right";
  autoHideTaskDock?: boolean;
  smartAutoHideTaskDock: boolean;
  dockbarOverlayWindow: boolean;
  dockbarMagnification: boolean;
  dockbarMagnificationScale: number;
  reimaginedDockbar: boolean;
  reimaginedDockbarVersion?: number;
  autoHideMenuBar: boolean;
  menuBarSearch: boolean;
  menuBarAppTitle: boolean;
  menuBarWidgetsStyle: "hide" | "icon" | "details";
  menuBarTrayIcons: boolean;
  menuBarDateTime: boolean;
  menuBarUserProfile: boolean;
  charmsBar: boolean;
  dreamScene: boolean;
  dreamScenePaused: boolean;
  taskbarTaskView: boolean;
  taskbarWidgetsStyle: "hide" | "icon" | "details";
  taskbarDirectCommand: boolean;
  refreshedSearchIcon: boolean;
  refreshedSearchIconVersion?: number;
  newWatchTab: boolean;
  fluentIcons: boolean;
  dynamicSidebarIcons: boolean;
  dynamicSidebarIconsVersion?: number;
  animatedBootScreenVersion?: number;
  useFlumojs: boolean;
  pageAnimation: "slideUp" | "zoomIn";
  pageLoading: boolean;
  pageLoadingVersion?: number;
  loadPagesSequentially: boolean;
  openSettingsInNewTab: boolean;
  customKeybinds: CustomKeybinds;
}

export const getDefaultNavigationMode = (): "sidebar" | "topbar" | "floaty" => {
  return "sidebar";
};

export const getDefaultWindowsMode = (): boolean => {
  return true;
};

export const DEFAULT_SETTINGS: SystemSettings = {
  theme: "light", // Ban ngày (Day mode) là mặc định
  themeVersion: 3,
  superDarkMode: false,
  spatialGlass: true,
  spatialGlassVersion: 3,
  spatialGlassOpacity: 20, // 20% mặc định
  spatialGlassBlur: 20, // 20% mặc định
  disableShinyOutline: false,
  dockToSidebar: true,
  fontScale: 2, // Mặc định là "Trung bình" (quy chuẩn chuẩn cho cả desktop nhỏ và mobile)
  fontScaleVersion: 2,
  autoScrollBanner: true,
  autoHideSidebar: false,
  hoverToExpand: true,
  hoverToExpandVersion: 1,
  searchCategories: true,
  searchNews: true,
  searchTv: true,
  searchChannelNumber: true,
  searchSettings: true,
  searchResultActions: true,
  searchResultApps: true,
  searchResultFiles: true,
  searchResultFolders: true,
  searchResultSettings: true,
  searchResultWeb: true,
  searchHistoryEnabled: true,
  reduceAllMotion: false,
  animateWindows: false,
  animateWindowsVersion: 2,
  animateDock: true,
  animateDockFlyouts: true,
  animateContextualMenus: true,
  animateControls: true,
  animateSidebar: true,
  animateModals: true,
  animatePageTransitions: true,
  immersiveSearch: true,
  nativeKeyboard: typeof window !== "undefined" ? window.innerWidth < 768 : false,
  nativeKeyboardVersion: 3,
  keyboardNumberRow: false,
  keyboardClipboard: true,
  keyboardSoundEnabled: true,
  immersiveSidebar: false,
  sidebarPosition: "left",
  navigationMode: "sidebar",
  navModeVersion: 3,
  floatingSearchBar: true,
  floatingSearchBarVersion: 1,
  streamAspectRatio: "16:9",
  developerMode: false,
  animatedBootScreen: false,
  animatedBootScreenVersion: 2,
  triangleExperiment: true,
  triangleExperimentVersion: 1,
  tabbedSparkle: false,
  tabbedSparkleVersion: 2,
  windowsMode: getDefaultWindowsMode(),
  windowsModeVersion: 1,
  mobileMode: false,
  floatBar: true,
  floatBarVersion: 1,
  startLayoutConcept: true,
  startLayoutConceptVersion: 2,
  discoverFunctional: false,
  discoverFunctionalVersion: 2,
  winUIDropdownMenus: true,
  winUIDropdownMenusVersion: 2,
  updatedFluentIcons: true,
  updatedFluentIconsVersion: 2,
  framedIcons: false,
  framedIconsVersion: 1,
  liquidGlass: true,
  liquidGlassVersion: 4,
  liquidGlassBlur: 20,
  liquidGlassOpacity: 20,
  liquidGlassButtonsBlur: 20,
  liquidGlassButtonsOpacity: 50,
  liquidGlassDockBlur: 20,
  liquidGlassDockOpacity: 30,
  liquidGlassMenuBarBlur: 20,
  liquidGlassMenuBarOpacity: 10,
  liquidGlassSidebarBlur: 20,
  liquidGlassSidebarOpacity: 50,
  liquidGlassPopupBlur: 20,
  liquidGlassPopupOpacity: 50,
  liquidGlassWidgetsBlur: 20,
  liquidGlassWidgetsOpacity: 50,
  naturalLanguageSearchIndex: true,
  naturalLanguageSearchIndexVersion: 1,
  dynamicSearchPreviews: true,
  dynamicSearchPreviewsVersion: 1,
  mousePointerSize: 1,
  windowsWallpaper: DEFAULT_WALLPAPER_ID,
  wallpaperVersion: 2,
  desktopWallpaperFollowsTheme: true,
  spotlightInterval: "1m",
  spotlightTarget: "both",
  spotlightStaticWallpaper: DEFAULT_WALLPAPER_ID,
  dynamicThemesEnabled: false,
  dynamicThemesLightTime: "07:00",
  dynamicThemesDarkTime: "19:00",
  windowsUiScale: "default",
  taskbarSearchStyle: "box",
  taskbarScale: "default",
  taskbarAlignment: "center",
  taskbarLocation: "bottom",
  autoHideTaskDock: false,
  smartAutoHideTaskDock: false,
  dockbarOverlayWindow: false,
  dockbarMagnification: true,
  dockbarMagnificationScale: 2,
  reimaginedDockbar: true,
  reimaginedDockbarVersion: 2,
  autoHideMenuBar: false,
  menuBarSearch: true,
  menuBarAppTitle: true,
  menuBarWidgetsStyle: "details",
  menuBarTrayIcons: true,
  menuBarDateTime: true,
  menuBarUserProfile: true,
  charmsBar: true,
  dreamScene: false,
  dreamScenePaused: false,
  taskbarTaskView: true,
  taskbarWidgetsStyle: "details",
  taskbarDirectCommand: true,
  refreshedSearchIcon: true,
  refreshedSearchIconVersion: 2,
  newWatchTab: false,
  fluentIcons: false,
  dynamicSidebarIcons: false,
  dynamicSidebarIconsVersion: 2,
  useFlumojs: true,
  pageAnimation: "slideUp",
  pageLoading: false,
  pageLoadingVersion: 2,
  loadPagesSequentially: false,
  openSettingsInNewTab: false,
  customKeybinds: DEFAULT_KEYBINDS,
};

export type TaskbarLocation = "bottom" | "top" | "left" | "right";

export const FLOAT_BAR_BOTTOM_GAP_PX = 10;
export const MOBILE_TOP_BAR_HEIGHT_PX = 36;
export const MOBILE_TASKBAR_HEIGHT_PX = 52;
export const REIMAGINED_TOP_BAR_HEIGHT_PX = 42;

export const getTaskbarHeightPx = (
  scale?: "small" | "default" | "large",
  isFloating = false,
): number => {
  if (isFloating) {
    if (scale === "small") return 40;
    if (scale === "large") return 56;
    return 48;
  }
  if (scale === "small") return 40;
  if (scale === "large") return 56;
  return 48;
};

export const getTaskbarWidthPx = (
  scale?: "small" | "default" | "large",
  isFloating = false,
): number => {
  if (isFloating) {
    if (scale === "small") return 48;
    if (scale === "large") return 64;
    return 56;
  }
  if (scale === "small") return 48;
  if (scale === "large") return 64;
  return 56;
};

export const getTaskbarThicknessPx = (
  scale?: "small" | "default" | "large",
  isFloating = false,
  location: TaskbarLocation = "bottom",
): number => {
  if (location === "left" || location === "right") {
    return getTaskbarWidthPx(scale, isFloating);
  }
  return getTaskbarHeightPx(scale, isFloating);
};

export const getWindowsUiScaleMultiplier = (scale?: "small" | "default" | "large"): number => {
  if (scale === "small") return 0.88;
  if (scale === "large") return 1.12;
  return 1;
};

export const FONT_SCALE_CONFIG = [
  { label: "Cực nhỏ", value: 75, badge: "Cực nhỏ", scale: "0.78" },
  { label: "Nhỏ", value: 88, badge: "Nhỏ", scale: "0.88" },
  { label: "Trung bình", value: 100, badge: "Trung bình", scale: "1" },
  { label: "Lớn", value: 112, badge: "Lớn", scale: "1.12" },
  { label: "Cực lớn", value: 125, badge: "Cực lớn", scale: "1.24" },
];

const TIME_HHMM_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;

export const normalizeScheduleTime = (value: unknown, fallback: string): string => {
  if (typeof value === "string" && TIME_HHMM_RE.test(value.trim())) {
    return value.trim();
  }
  return fallback;
};

const parseTimeToMinutes = (hhmm: string, fallbackMinutes: number): number => {
  const match = TIME_HHMM_RE.exec(hhmm.trim());
  if (!match) return fallbackMinutes;
  return Number(match[1]) * 60 + Number(match[2]);
};

export const resolveDynamicThemeForDate = (
  lightTime: string,
  darkTime: string,
  now: Date = new Date(),
): "light" | "dark" => {
  const lightMin = parseTimeToMinutes(lightTime, 7 * 60);
  const darkMin = parseTimeToMinutes(darkTime, 19 * 60);
  const nowMin = now.getHours() * 60 + now.getMinutes();

  if (lightMin === darkMin) return "light";
  if (lightMin < darkMin) {
    return nowMin >= lightMin && nowMin < darkMin ? "light" : "dark";
  }
  return nowMin >= lightMin || nowMin < darkMin ? "light" : "dark";
};

export const getStoredSettings = (): SystemSettings => {
  try {
    const saved = localStorage.getItem("waves_system_settings");

    if (saved) {
      const parsed = JSON.parse(saved);
      const isTabbedSparkle =
        parsed.tabbedSparkleVersion === 2 && typeof parsed.tabbedSparkle === "boolean"
          ? parsed.tabbedSparkle
          : false;
      const isWindowsMode = true;
      let fontScale =
        typeof parsed.fontScale === "number" ? parsed.fontScale : DEFAULT_SETTINGS.fontScale;
      // Auto-migrate from old 4-item scheme if needed
      if (parsed.fontScaleVersion !== 2) {
        if (fontScale === 1) {
          fontScale = 2; // Old 'Mặc định' was idx 1 -> now 'Trung bình' at idx 2
        } else if (fontScale === 0) {
          fontScale = 1; // Old 'Nhỏ' was idx 0 -> now 'Nhỏ' at idx 1
        } else if (fontScale === 2) {
          fontScale = 3; // Old 'Lớn' was idx 2 -> now 'Lớn' at idx 3
        } else if (fontScale === 3) {
          fontScale = 4; // Old 'Cực lớn' was idx 3 -> now 'Cực lớn' at idx 4
        } else {
          fontScale = 2;
        }
      }
      let navigationMode = parsed.navigationMode;
      if (navigationMode === "immersive" || navigationMode === "immersive_floaty") {
        navigationMode = "floaty";
      }
      // Side View (sidebar) is the default navigation mode
      if (!navigationMode || parsed.navModeVersion !== 3) {
        navigationMode = "sidebar";
      }
      const immersiveSearch = parsed.immersiveSearchVersion === 2 ? parsed.immersiveSearch : true;
      const isLatestThemeVersion = parsed.themeVersion === 3;
      const theme = isLatestThemeVersion ? (parsed.theme === "dark" ? "dark" : "light") : "light";
      const legacyReduceAllMotion = Boolean(parsed.reduceAllMotion);
      const animateWindows =
        parsed.animateWindowsVersion === 2 && typeof parsed.animateWindows === "boolean"
          ? parsed.animateWindows
          : false;
      const animateDock =
        typeof parsed.animateDock === "boolean" ? parsed.animateDock : !legacyReduceAllMotion;
      const animateDockFlyouts =
        typeof parsed.animateDockFlyouts === "boolean"
          ? parsed.animateDockFlyouts
          : !legacyReduceAllMotion;
      const animateContextualMenus =
        typeof parsed.animateContextualMenus === "boolean"
          ? parsed.animateContextualMenus
          : !legacyReduceAllMotion;
      const animateControls =
        typeof parsed.animateControls === "boolean"
          ? parsed.animateControls
          : !legacyReduceAllMotion;
      const reduceAllMotion =
        !animateWindows &&
        !animateDock &&
        !animateDockFlyouts &&
        !animateContextualMenus &&
        !animateControls;
      return {
        ...DEFAULT_SETTINGS,
        ...parsed,
        reduceAllMotion,
        animateWindows,
        animateWindowsVersion: 2,
        animateDock,
        animateDockFlyouts,
        animateContextualMenus,
        animateControls,
        theme,
        themeVersion: 3,
        immersiveSearch,
        immersiveSearchVersion: 2,
        navigationMode: navigationMode || DEFAULT_SETTINGS.navigationMode,
        navModeVersion: 2,
        floatingSearchBar:
          parsed.floatingSearchBarVersion === 1
            ? typeof parsed.floatingSearchBar === "boolean"
              ? parsed.floatingSearchBar
              : true
            : true,
        floatingSearchBarVersion: 1,
        nativeKeyboard:
          parsed.nativeKeyboardVersion === 3
            ? typeof parsed.nativeKeyboard === "boolean"
              ? parsed.nativeKeyboard
              : typeof window !== "undefined"
                ? window.innerWidth < 768
                : false
            : typeof window !== "undefined"
              ? window.innerWidth < 768
              : false,
        nativeKeyboardVersion: 3,
        keyboardNumberRow:
          typeof parsed.keyboardNumberRow === "boolean"
            ? parsed.keyboardNumberRow
            : DEFAULT_SETTINGS.keyboardNumberRow,
        keyboardClipboard:
          typeof parsed.keyboardClipboard === "boolean"
            ? parsed.keyboardClipboard
            : DEFAULT_SETTINGS.keyboardClipboard,
        keyboardSoundEnabled:
          typeof parsed.keyboardSoundEnabled === "boolean"
            ? parsed.keyboardSoundEnabled
            : DEFAULT_SETTINGS.keyboardSoundEnabled,
        useFlumojs:
          typeof parsed.useFlumojs === "boolean" ? parsed.useFlumojs : DEFAULT_SETTINGS.useFlumojs,
        superDarkMode:
          typeof parsed.superDarkMode === "boolean"
            ? parsed.superDarkMode
            : DEFAULT_SETTINGS.superDarkMode,
        spatialGlass:
          parsed.spatialGlassVersion >= 2
            ? typeof parsed.spatialGlass === "boolean"
              ? parsed.spatialGlass
              : true
            : true,
        spatialGlassVersion: 3,
        spatialGlassOpacity:
          parsed.liquidGlassVersion === 3 && typeof parsed.spatialGlassOpacity === "number"
            ? Math.max(0, Math.min(100, parsed.spatialGlassOpacity))
            : 20,
        spatialGlassBlur:
          parsed.liquidGlassVersion === 3 && typeof parsed.spatialGlassBlur === "number"
            ? Math.max(0, Math.min(100, parsed.spatialGlassBlur))
            : 20,
        disableShinyOutline: false,
        customKeybinds: {
          ...DEFAULT_KEYBINDS,
          ...(parsed.customKeybinds || {}),
        },
        animatedBootScreen:
          parsed.animatedBootScreenVersion === 2 && typeof parsed.animatedBootScreen === "boolean"
            ? parsed.animatedBootScreen
            : false,
        animatedBootScreenVersion: 2,
        triangleExperiment:
          parsed.triangleExperimentVersion === 1
            ? typeof parsed.triangleExperiment === "boolean"
              ? parsed.triangleExperiment
              : true
            : true,
        triangleExperimentVersion: 1,
        tabbedSparkle: isTabbedSparkle,
        tabbedSparkleVersion: 2,
        windowsMode: isWindowsMode,
        windowsModeVersion: 1,
        mobileMode: typeof parsed.mobileMode === "boolean" ? parsed.mobileMode : false,
        floatBar:
          parsed.floatBarVersion === 1
            ? typeof parsed.floatBar === "boolean"
              ? parsed.floatBar
              : true
            : true,
        floatBarVersion: 1,
        startLayoutConcept:
          parsed.startLayoutConceptVersion === 2
            ? typeof parsed.startLayoutConcept === "boolean"
              ? parsed.startLayoutConcept
              : true
            : true,
        startLayoutConceptVersion: 2,
        discoverFunctional:
          parsed.discoverFunctionalVersion === 2 && typeof parsed.discoverFunctional === "boolean"
            ? parsed.discoverFunctional
            : false,
        discoverFunctionalVersion: 2,
        winUIDropdownMenus:
          parsed.winUIDropdownMenusVersion === 2
            ? typeof parsed.winUIDropdownMenus === "boolean"
              ? parsed.winUIDropdownMenus
              : true
            : true,
        winUIDropdownMenusVersion: 2,
        updatedFluentIcons:
          parsed.updatedFluentIconsVersion === 2
            ? typeof parsed.updatedFluentIcons === "boolean"
              ? parsed.updatedFluentIcons
              : true
            : true,
        updatedFluentIconsVersion: 2,
        framedIcons:
          parsed.framedIconsVersion === 1 && typeof parsed.framedIcons === "boolean"
            ? parsed.framedIcons
            : DEFAULT_SETTINGS.framedIcons,
        framedIconsVersion: 1,
        liquidGlass:
          parsed.liquidGlassVersion >= 2 && typeof parsed.liquidGlass === "boolean"
            ? parsed.liquidGlass
            : DEFAULT_SETTINGS.liquidGlass,
        liquidGlassVersion: 4,
        liquidGlassBlur:
          parsed.liquidGlassVersion >= 3 && typeof parsed.liquidGlassBlur === "number"
            ? Math.max(0, Math.min(100, parsed.liquidGlassBlur))
            : 20,
        liquidGlassOpacity:
          parsed.liquidGlassVersion >= 3 && typeof parsed.liquidGlassOpacity === "number"
            ? Math.max(0, Math.min(100, parsed.liquidGlassOpacity))
            : 20,
        liquidGlassButtonsBlur:
          parsed.liquidGlassVersion === 4 && typeof parsed.liquidGlassButtonsBlur === "number"
            ? Math.max(0, Math.min(100, parsed.liquidGlassButtonsBlur))
            : 20,
        liquidGlassButtonsOpacity:
          parsed.liquidGlassVersion === 4 && typeof parsed.liquidGlassButtonsOpacity === "number"
            ? Math.max(0, Math.min(100, parsed.liquidGlassButtonsOpacity))
            : 50,
        liquidGlassDockBlur:
          parsed.liquidGlassVersion === 4 && typeof parsed.liquidGlassDockBlur === "number"
            ? Math.max(0, Math.min(100, parsed.liquidGlassDockBlur))
            : 20,
        liquidGlassDockOpacity:
          parsed.liquidGlassVersion === 4 && typeof parsed.liquidGlassDockOpacity === "number"
            ? Math.max(0, Math.min(100, parsed.liquidGlassDockOpacity))
            : 30,
        liquidGlassMenuBarBlur:
          parsed.liquidGlassVersion === 4 && typeof parsed.liquidGlassMenuBarBlur === "number"
            ? Math.max(0, Math.min(100, parsed.liquidGlassMenuBarBlur))
            : 20,
        liquidGlassMenuBarOpacity:
          parsed.liquidGlassVersion === 4 && typeof parsed.liquidGlassMenuBarOpacity === "number"
            ? Math.max(0, Math.min(100, parsed.liquidGlassMenuBarOpacity))
            : 10,
        liquidGlassSidebarBlur:
          parsed.liquidGlassVersion === 4 && typeof parsed.liquidGlassSidebarBlur === "number"
            ? Math.max(0, Math.min(100, parsed.liquidGlassSidebarBlur))
            : 20,
        liquidGlassSidebarOpacity:
          parsed.liquidGlassVersion === 4 && typeof parsed.liquidGlassSidebarOpacity === "number"
            ? Math.max(0, Math.min(100, parsed.liquidGlassSidebarOpacity))
            : 50,
        liquidGlassPopupBlur:
          parsed.liquidGlassVersion === 4 && typeof parsed.liquidGlassPopupBlur === "number"
            ? Math.max(0, Math.min(100, parsed.liquidGlassPopupBlur))
            : 20,
        liquidGlassPopupOpacity:
          parsed.liquidGlassVersion === 4 && typeof parsed.liquidGlassPopupOpacity === "number"
            ? Math.max(0, Math.min(100, parsed.liquidGlassPopupOpacity))
            : 50,
        liquidGlassWidgetsBlur:
          parsed.liquidGlassVersion === 4 && typeof parsed.liquidGlassWidgetsBlur === "number"
            ? Math.max(0, Math.min(100, parsed.liquidGlassWidgetsBlur))
            : 20,
        liquidGlassWidgetsOpacity:
          parsed.liquidGlassVersion === 4 && typeof parsed.liquidGlassWidgetsOpacity === "number"
            ? Math.max(0, Math.min(100, parsed.liquidGlassWidgetsOpacity))
            : 50,
        naturalLanguageSearchIndex:
          parsed.naturalLanguageSearchIndexVersion === 1
            ? typeof parsed.naturalLanguageSearchIndex === "boolean"
              ? parsed.naturalLanguageSearchIndex
              : true
            : true,
        naturalLanguageSearchIndexVersion: 1,
        dynamicSearchPreviews:
          parsed.dynamicSearchPreviewsVersion === 1
            ? typeof parsed.dynamicSearchPreviews === "boolean"
              ? parsed.dynamicSearchPreviews
              : true
            : true,
        dynamicSearchPreviewsVersion: 1,
        mousePointerSize:
          typeof parsed.mousePointerSize === "number" && Number.isFinite(parsed.mousePointerSize)
            ? Math.max(1, Math.min(5, Math.round(parsed.mousePointerSize)))
            : 1,
        windowsWallpaper: (() => {
          const hasLatestWpVersion = parsed.wallpaperVersion === 2;
          const candidateWp =
            !hasLatestWpVersion &&
            (!parsed.windowsWallpaper ||
              parsed.windowsWallpaper === "bubbly-glass-light" ||
              parsed.windowsWallpaper === "bubbly-glass-dark")
              ? theme === "dark"
                ? DEFAULT_DARK_WALLPAPER_ID
                : DEFAULT_WALLPAPER_ID
              : parsed.windowsWallpaper;
          if (
            candidateWp === DREAMSCENE_WALLPAPER_ID &&
            Boolean(parsed.dreamScene) &&
            hasDreamSceneVideo()
          ) {
            return DREAMSCENE_WALLPAPER_ID;
          }
          if (candidateWp === CUSTOM_WALLPAPER_ID && readCustomWallpaper()) {
            return CUSTOM_WALLPAPER_ID;
          }
          if (WINDOWS_WALLPAPERS.some((w) => w.id === candidateWp)) {
            return candidateWp;
          }
          return theme === "dark" ? DEFAULT_DARK_WALLPAPER_ID : DEFAULT_WALLPAPER_ID;
        })(),
        wallpaperVersion: 2,
        desktopWallpaperFollowsTheme:
          typeof parsed.desktopWallpaperFollowsTheme === "boolean"
            ? parsed.desktopWallpaperFollowsTheme
            : DEFAULT_SETTINGS.desktopWallpaperFollowsTheme,
        spotlightInterval: normalizeSpotlightInterval(parsed.spotlightInterval),
        spotlightTarget: normalizeSpotlightTarget(parsed.spotlightTarget),
        spotlightStaticWallpaper: (() => {
          const hasLatestWpVersion = parsed.wallpaperVersion === 2;
          const candidateStatic =
            !hasLatestWpVersion &&
            (!parsed.spotlightStaticWallpaper ||
              parsed.spotlightStaticWallpaper === "bubbly-glass-light" ||
              parsed.spotlightStaticWallpaper === "bubbly-glass-dark")
              ? theme === "dark"
                ? DEFAULT_DARK_WALLPAPER_ID
                : DEFAULT_WALLPAPER_ID
              : parsed.spotlightStaticWallpaper;
          if (candidateStatic === CUSTOM_WALLPAPER_ID && readCustomWallpaper()) {
            return CUSTOM_WALLPAPER_ID;
          }
          if (
            typeof candidateStatic === "string" &&
            candidateStatic !== SPOTLIGHT_COLLECTION_THEME_ID &&
            WINDOWS_WALLPAPERS.some((w) => w.id === candidateStatic)
          ) {
            return candidateStatic;
          }
          return theme === "dark" ? DEFAULT_DARK_WALLPAPER_ID : DEFAULT_WALLPAPER_ID;
        })(),
        dynamicThemesEnabled:
          typeof parsed.dynamicThemesEnabled === "boolean"
            ? parsed.dynamicThemesEnabled
            : DEFAULT_SETTINGS.dynamicThemesEnabled,
        dynamicThemesLightTime: normalizeScheduleTime(
          parsed.dynamicThemesLightTime,
          DEFAULT_SETTINGS.dynamicThemesLightTime,
        ),
        dynamicThemesDarkTime: normalizeScheduleTime(
          parsed.dynamicThemesDarkTime,
          DEFAULT_SETTINGS.dynamicThemesDarkTime,
        ),
        windowsUiScale:
          parsed.windowsUiScale === "small" || parsed.windowsUiScale === "large"
            ? parsed.windowsUiScale
            : "default",
        taskbarSearchStyle:
          parsed.taskbarSearchStyle === "hide" || parsed.taskbarSearchStyle === "button"
            ? parsed.taskbarSearchStyle
            : "box",
        taskbarScale:
          parsed.taskbarScale === "small" || parsed.taskbarScale === "large"
            ? parsed.taskbarScale
            : "default",
        taskbarAlignment: parsed.taskbarAlignment === "left" ? "left" : "center",
        taskbarLocation:
          parsed.taskbarLocation === "top" ||
          parsed.taskbarLocation === "left" ||
          parsed.taskbarLocation === "right"
            ? parsed.taskbarLocation
            : "bottom",
        autoHideTaskDock:
          typeof parsed.autoHideTaskDock === "boolean" ? parsed.autoHideTaskDock : false,
        smartAutoHideTaskDock:
          typeof parsed.smartAutoHideTaskDock === "boolean" ? parsed.smartAutoHideTaskDock : false,
        dockbarOverlayWindow:
          typeof parsed.dockbarOverlayWindow === "boolean" ? parsed.dockbarOverlayWindow : false,
        dockbarMagnification:
          parsed.reimaginedDockbarVersion === 2
            ? typeof parsed.dockbarMagnification === "boolean"
              ? parsed.dockbarMagnification
              : DEFAULT_SETTINGS.dockbarMagnification
            : true,
        dockbarMagnificationScale:
          parsed.reimaginedDockbarVersion === 2
            ? typeof parsed.dockbarMagnificationScale === "number" &&
              Number.isFinite(parsed.dockbarMagnificationScale)
              ? Math.max(1.15, Math.min(2, Number(parsed.dockbarMagnificationScale.toFixed(2))))
              : DEFAULT_SETTINGS.dockbarMagnificationScale
            : 2,
        reimaginedDockbar:
          parsed.reimaginedDockbarVersion === 2 && typeof parsed.reimaginedDockbar === "boolean"
            ? parsed.reimaginedDockbar
            : DEFAULT_SETTINGS.reimaginedDockbar,
        reimaginedDockbarVersion: 2,
        autoHideMenuBar:
          typeof parsed.autoHideMenuBar === "boolean"
            ? parsed.autoHideMenuBar
            : DEFAULT_SETTINGS.autoHideMenuBar,
        menuBarSearch:
          typeof parsed.menuBarSearch === "boolean"
            ? parsed.menuBarSearch
            : DEFAULT_SETTINGS.menuBarSearch,
        menuBarAppTitle:
          typeof parsed.menuBarAppTitle === "boolean"
            ? parsed.menuBarAppTitle
            : DEFAULT_SETTINGS.menuBarAppTitle,
        menuBarWidgetsStyle:
          parsed.menuBarWidgetsStyle === "hide" || parsed.menuBarWidgetsStyle === "icon"
            ? parsed.menuBarWidgetsStyle
            : "details",
        menuBarTrayIcons:
          typeof parsed.menuBarTrayIcons === "boolean"
            ? parsed.menuBarTrayIcons
            : DEFAULT_SETTINGS.menuBarTrayIcons,
        menuBarDateTime:
          typeof parsed.menuBarDateTime === "boolean"
            ? parsed.menuBarDateTime
            : DEFAULT_SETTINGS.menuBarDateTime,
        menuBarUserProfile:
          typeof parsed.menuBarUserProfile === "boolean"
            ? parsed.menuBarUserProfile
            : DEFAULT_SETTINGS.menuBarUserProfile,
        dreamScene:
          typeof parsed.dreamScene === "boolean" ? parsed.dreamScene : DEFAULT_SETTINGS.dreamScene,
        dreamScenePaused:
          typeof parsed.dreamScenePaused === "boolean"
            ? parsed.dreamScenePaused
            : DEFAULT_SETTINGS.dreamScenePaused,
        taskbarTaskView:
          typeof parsed.taskbarTaskView === "boolean" ? parsed.taskbarTaskView : true,
        taskbarWidgetsStyle:
          parsed.taskbarWidgetsStyle === "hide" || parsed.taskbarWidgetsStyle === "icon"
            ? parsed.taskbarWidgetsStyle
            : "details",
        taskbarDirectCommand:
          typeof parsed.taskbarDirectCommand === "boolean" ? parsed.taskbarDirectCommand : true,
        refreshedSearchIcon:
          parsed.refreshedSearchIconVersion === 2
            ? typeof parsed.refreshedSearchIcon === "boolean"
              ? parsed.refreshedSearchIcon
              : true
            : true,
        refreshedSearchIconVersion: 2,
        newWatchTab:
          typeof parsed.newWatchTab === "boolean"
            ? parsed.newWatchTab
            : DEFAULT_SETTINGS.newWatchTab,
        fluentIcons:
          typeof parsed.fluentIcons === "boolean"
            ? parsed.fluentIcons
            : DEFAULT_SETTINGS.fluentIcons,
        dynamicSidebarIcons:
          parsed.dynamicSidebarIconsVersion === 2 && typeof parsed.dynamicSidebarIcons === "boolean"
            ? parsed.dynamicSidebarIcons
            : false,
        dynamicSidebarIconsVersion: 2,
        pageAnimation: parsed.pageAnimation === "zoomIn" ? "zoomIn" : "slideUp",
        pageLoading:
          parsed.pageLoadingVersion === 2
            ? typeof parsed.pageLoading === "boolean"
              ? parsed.pageLoading
              : false
            : false,
        pageLoadingVersion: 2,
        loadPagesSequentially:
          typeof parsed.loadPagesSequentially === "boolean" ? parsed.loadPagesSequentially : false,
        openSettingsInNewTab:
          typeof parsed.openSettingsInNewTab === "boolean"
            ? isTabbedSparkle
              ? parsed.openSettingsInNewTab
              : false
            : isTabbedSparkle,
        hoverToExpand:
          parsed.hoverToExpandVersion === 1
            ? typeof parsed.hoverToExpand === "boolean"
              ? parsed.hoverToExpand
              : true
            : true,
        hoverToExpandVersion: 1,
        searchResultActions:
          typeof parsed.searchResultActions === "boolean" ? parsed.searchResultActions : true,
        searchResultApps:
          typeof parsed.searchResultApps === "boolean" ? parsed.searchResultApps : true,
        searchResultFiles:
          typeof parsed.searchResultFiles === "boolean" ? parsed.searchResultFiles : true,
        searchResultFolders:
          typeof parsed.searchResultFolders === "boolean" ? parsed.searchResultFolders : true,
        searchResultSettings:
          typeof parsed.searchResultSettings === "boolean" ? parsed.searchResultSettings : true,
        searchResultWeb:
          typeof parsed.searchResultWeb === "boolean" ? parsed.searchResultWeb : true,
        searchHistoryEnabled:
          typeof parsed.searchHistoryEnabled === "boolean" ? parsed.searchHistoryEnabled : true,
        fontScale,
        fontScaleVersion: 2,
      };
    }
  } catch {}
  return DEFAULT_SETTINGS;
};

// Apply side-effects (theme class, font-scale property)
export const applySystemSettings = (settings: SystemSettings) => {
  if (typeof document === "undefined") return;

  // Granular motion settings + legacy Reduce All Motion (Accessibility -> Animation)
  const animWindows = settings.animateWindows !== false && !settings.reduceAllMotion;
  const animDock = settings.animateDock !== false && !settings.reduceAllMotion;
  const animDockFlyouts = settings.animateDockFlyouts !== false && !settings.reduceAllMotion;
  const animContextualMenus =
    settings.animateContextualMenus !== false && !settings.reduceAllMotion;
  const animControls = settings.animateControls !== false && !settings.reduceAllMotion;
  const isReduceAllMotion =
    Boolean(settings.reduceAllMotion) ||
    (!animWindows && !animDock && !animDockFlyouts && !animContextualMenus && !animControls);

  document.documentElement.classList.toggle("reduce-all-motion", isReduceAllMotion);
  document.body?.classList.toggle("reduce-all-motion", isReduceAllMotion);
  document.documentElement.classList.toggle("no-animate-windows", !animWindows);
  document.documentElement.classList.toggle("no-animate-dock", !animDock);
  document.documentElement.classList.toggle("no-animate-dock-flyouts", !animDockFlyouts);
  document.documentElement.classList.toggle("no-animate-contextual-menus", !animContextualMenus);
  document.documentElement.classList.toggle("no-animate-controls", !animControls);
  document.documentElement.dataset.reduceAllMotion = String(isReduceAllMotion);
  document.documentElement.dataset.animateWindows = String(animWindows);
  document.documentElement.dataset.animateDock = String(animDock);
  document.documentElement.dataset.animateDockFlyouts = String(animDockFlyouts);
  document.documentElement.dataset.animateContextualMenus = String(animContextualMenus);
  document.documentElement.dataset.animateControls = String(animControls);

  // Triangle Loading Experiment
  if (settings.triangleExperiment) {
    document.documentElement.classList.add("triangle-experiment-active");
  } else {
    document.documentElement.classList.remove("triangle-experiment-active");
  }

  // Windows Mode (Vive Feature)
  if (settings.windowsMode) {
    document.documentElement.classList.add("windows-mode");
    document.body?.classList.add("windows-mode");
  } else {
    document.documentElement.classList.remove("windows-mode");
    document.body?.classList.remove("windows-mode");
  }

  const isMobileMode = Boolean(settings.mobileMode);
  document.documentElement.classList.toggle("mobile-mode", isMobileMode);
  document.body?.classList.toggle("mobile-mode", isMobileMode);
  document.documentElement.dataset.mobileMode = String(isMobileMode);

  const isWinUIDropdownMenus = settings.winUIDropdownMenus !== false;
  document.documentElement.classList.toggle("winui-dropdown-menus", isWinUIDropdownMenus);
  document.body?.classList.toggle("winui-dropdown-menus", isWinUIDropdownMenus);
  document.documentElement.dataset.winuiDropdownMenus = String(isWinUIDropdownMenus);

  const isUpdatedFluentIcons = Boolean(settings.updatedFluentIcons);
  document.documentElement.classList.toggle("updated-fluent-icons", isUpdatedFluentIcons);
  document.body?.classList.toggle("updated-fluent-icons", isUpdatedFluentIcons);
  document.documentElement.dataset.updatedFluentIcons = String(isUpdatedFluentIcons);

  const isFramedIcons = Boolean(settings.framedIcons);
  document.documentElement.classList.toggle("framed-icons", isFramedIcons);
  document.body?.classList.toggle("framed-icons", isFramedIcons);
  document.documentElement.dataset.framedIcons = String(isFramedIcons);

  const isLiquidGlass = Boolean(settings.liquidGlass);
  document.documentElement.classList.toggle("liquid-glass", isLiquidGlass);
  document.body?.classList.toggle("liquid-glass", isLiquidGlass);
  document.documentElement.dataset.liquidGlass = String(isLiquidGlass);

  document.documentElement.dataset.naturalLanguageSearchIndex = String(
    settings.naturalLanguageSearchIndex !== false,
  );
  document.documentElement.dataset.dynamicSearchPreviews = String(
    settings.dynamicSearchPreviews !== false,
  );
  const pointerSize = Math.max(1, Math.min(5, Math.round(settings.mousePointerSize || 1)));
  document.documentElement.dataset.mousePointerSize = String(pointerSize);
  document.documentElement.style.setProperty("--mouse-pointer-size", String(pointerSize));

  const activeWallpaper = resolveDesktopWallpaper(settings);
  document.documentElement.style.setProperty(
    "--windows-wallpaper-url",
    `url('${activeWallpaper.image}')`,
  );

  const windowsUiScaleMult = getWindowsUiScaleMultiplier(settings.windowsUiScale);
  document.documentElement.style.setProperty("--windows-ui-scale", String(windowsUiScaleMult));
  document.documentElement.dataset.windowsUiScale = settings.windowsUiScale || "default";
  document.documentElement.dataset.taskbarScale = settings.taskbarScale || "default";
  document.documentElement.dataset.taskbarAlignment = settings.taskbarAlignment || "center";
  document.documentElement.dataset.taskbarLocation = settings.taskbarLocation || "bottom";
  document.documentElement.dataset.taskbarSearchStyle = settings.taskbarSearchStyle || "box";
  document.documentElement.dataset.floatBar = String(Boolean(settings.floatBar));
  document.documentElement.dataset.autoHideTaskDock = String(Boolean(settings.autoHideTaskDock));
  document.documentElement.dataset.dockbarMagnification = String(
    Boolean(settings.dockbarMagnification),
  );
  document.documentElement.dataset.reimaginedDockbar = String(Boolean(settings.reimaginedDockbar));
  document.documentElement.dataset.autoHideMenuBar = String(Boolean(settings.autoHideMenuBar));
  document.documentElement.dataset.dreamScene = String(Boolean(settings.dreamScene));

  // App Theme Mode (Ban ngày / Ban đêm - Ban đêm là mặc định)
  if (settings.theme === "light") {
    document.documentElement.classList.add("light-mode");
    document.documentElement.classList.remove("dark");
    document.body?.classList.add("light-mode");
  } else {
    document.documentElement.classList.remove("light-mode");
    document.documentElement.classList.add("dark");
    document.body?.classList.remove("light-mode");
  }
  document.documentElement.dataset.immersiveSidebar = String(settings.immersiveSidebar);
  document.documentElement.dataset.sidebarPosition = settings.sidebarPosition;

  // Super Dark Mode
  if (settings.superDarkMode) {
    document.documentElement.classList.add("super-dark");
    document.body?.classList.add("super-dark");
  } else {
    document.documentElement.classList.remove("super-dark");
    document.body?.classList.remove("super-dark");
  }

  // Per-element Liquid Glass variables (window backgrounds are always solid)
  const isSpatialGlassActive = settings.spatialGlass !== false;
  const clampPct = (v: unknown, fallback: number) =>
    typeof v === "number" && Number.isFinite(v) ? Math.max(0, Math.min(100, v)) : fallback;
  const toBlurPx = (pct: number) => `${(pct * 0.5).toFixed(1)}px`;
  const toAlpha = (pct: number) => (pct / 100).toFixed(3);

  const btnBlur = clampPct(settings.liquidGlassButtonsBlur, 20);
  const btnOpacity = clampPct(settings.liquidGlassButtonsOpacity, 50);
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

  const isDarkContent = isSpatialGlassActive && sidebarOpacity > 40;
  const isUnder40 = isSpatialGlassActive && dockOpacity < 40;
  document.documentElement.classList.toggle("spatial-glass-dark-content", isDarkContent);
  document.documentElement.classList.toggle("spatial-glass-under-40", isUnder40);

  const rootStyle = document.documentElement.style;
  rootStyle.setProperty("--lg-blur-pct", String(popupBlur));
  rootStyle.setProperty("--lg-opacity-pct", String(popupOpacity));

  if (!isSpatialGlassActive && !isLiquidGlass) {
    document.documentElement.classList.add("no-spatial-glass", "no-shiny-outline");
    document.body?.classList.add("no-spatial-glass", "no-shiny-outline");
    rootStyle.setProperty("--spatial-glass-opacity", "0");
    rootStyle.setProperty("--spatial-glass-bg", "rgba(24, 24, 27, 0.85)");
    rootStyle.setProperty("--spatial-glass-blur", "0px");
    rootStyle.setProperty("--lg-blur", "0px");
    rootStyle.setProperty("--lg-opacity", "0.85");
    rootStyle.setProperty("--lg-opacity-hover", "0.9");
    rootStyle.setProperty("--lg-opacity-active", "0.94");
    rootStyle.setProperty("--lg-opacity-popup", "0.95");
    rootStyle.setProperty("--lg-opacity-modal", "0.96");
    rootStyle.setProperty("--lg-btn-blur", "0px");
    rootStyle.setProperty("--lg-btn-opacity", "0.85");
    rootStyle.setProperty("--lg-dock-blur", "0px");
    rootStyle.setProperty("--lg-dock-opacity", "0.85");
    rootStyle.setProperty("--lg-menubar-blur", "0px");
    rootStyle.setProperty("--lg-menubar-opacity", "0.9");
    rootStyle.setProperty("--lg-sidebar-blur", "0px");
    rootStyle.setProperty("--lg-sidebar-opacity", "0.95");
    rootStyle.setProperty("--lg-popup-blur", "0px");
    rootStyle.setProperty("--lg-popup-opacity", "0.95");
    rootStyle.setProperty("--lg-widgets-blur", "0px");
    rootStyle.setProperty("--lg-widgets-opacity", "0.9");
  } else {
    if (!isSpatialGlassActive) {
      document.documentElement.classList.add("no-spatial-glass", "no-shiny-outline");
      document.body?.classList.add("no-spatial-glass", "no-shiny-outline");
    } else {
      document.documentElement.classList.remove("no-spatial-glass", "no-shiny-outline");
      document.body?.classList.remove("no-spatial-glass", "no-shiny-outline");
    }
    const popupAlpha = popupOpacity / 100;
    const modalOpacity = Math.min(0.96, 0.45 + popupAlpha * 0.51);

    rootStyle.setProperty("--spatial-glass-opacity", toAlpha(sidebarOpacity));
    rootStyle.setProperty("--spatial-glass-bg", `rgba(255, 255, 255, ${toAlpha(sidebarOpacity)})`);
    rootStyle.setProperty("--spatial-glass-blur", toBlurPx(sidebarBlur));

    rootStyle.setProperty("--lg-blur", toBlurPx(popupBlur));
    rootStyle.setProperty("--lg-opacity", toAlpha(popupOpacity));
    rootStyle.setProperty("--lg-opacity-hover", Math.min(1, popupAlpha + 0.08).toFixed(3));
    rootStyle.setProperty("--lg-opacity-active", Math.min(1, popupAlpha + 0.14).toFixed(3));
    rootStyle.setProperty("--lg-opacity-popup", toAlpha(popupOpacity));
    rootStyle.setProperty("--lg-opacity-modal", modalOpacity.toFixed(3));

    rootStyle.setProperty("--lg-btn-blur", toBlurPx(btnBlur));
    rootStyle.setProperty("--lg-btn-opacity", toAlpha(btnOpacity));
    rootStyle.setProperty("--lg-dock-blur", toBlurPx(dockBlur));
    rootStyle.setProperty("--lg-dock-opacity", toAlpha(dockOpacity));
    rootStyle.setProperty("--lg-menubar-blur", toBlurPx(menuBarBlur));
    rootStyle.setProperty("--lg-menubar-opacity", toAlpha(menuBarOpacity));
    rootStyle.setProperty("--lg-sidebar-blur", toBlurPx(sidebarBlur));
    rootStyle.setProperty("--lg-sidebar-opacity", toAlpha(sidebarOpacity));
    rootStyle.setProperty("--lg-popup-blur", toBlurPx(popupBlur));
    rootStyle.setProperty("--lg-popup-opacity", toAlpha(popupOpacity));
    rootStyle.setProperty("--lg-widgets-blur", toBlurPx(widgetsBlur));
    rootStyle.setProperty("--lg-widgets-opacity", toAlpha(widgetsOpacity));
  }

  // Apply font scale
  const scaleVal = FONT_SCALE_CONFIG[settings.fontScale]?.scale || "1";
  document.documentElement.style.setProperty("--waves-font-scale", scaleVal);

  // Apply keyboard sound preference
  keyboardSound.setEnabled(settings.keyboardSoundEnabled !== false);
};

export function resolveDesktopWallpaper(settings: SystemSettings): WallpaperOption {
  const isSpotlight = settings.windowsWallpaper === SPOTLIGHT_COLLECTION_THEME_ID;
  const target = normalizeSpotlightTarget(settings.spotlightTarget);
  if (isSpotlight && target !== "lock") {
    const photo = getCurrentSpotlightPhoto();
    return {
      id: SPOTLIGHT_COLLECTION_THEME_ID,
      label: photo.title || "Spotlight Collection",
      mode: settings.theme,
      image: photo.imageUrl,
      accent: settings.theme === "light" ? "#0067b8" : "#4cc2ff",
      taskbarBg: settings.theme === "light" ? "bg-white/85" : "bg-[#1c2026]/90",
      isSpotlight: true,
    };
  }
  if (isSpotlight && target === "lock") {
    const fallbackId =
      settings.spotlightStaticWallpaper &&
      settings.spotlightStaticWallpaper !== SPOTLIGHT_COLLECTION_THEME_ID
        ? settings.spotlightStaticWallpaper
        : settings.theme === "light"
          ? DEFAULT_WALLPAPER_ID
          : DEFAULT_DARK_WALLPAPER_ID;
    return getWallpaperById(fallbackId, settings.theme);
  }
  if (settings.windowsWallpaper === DREAMSCENE_WALLPAPER_ID) {
    const fallbackId =
      settings.spotlightStaticWallpaper &&
      settings.spotlightStaticWallpaper !== SPOTLIGHT_COLLECTION_THEME_ID &&
      settings.spotlightStaticWallpaper !== DREAMSCENE_WALLPAPER_ID
        ? settings.spotlightStaticWallpaper
        : settings.theme === "light"
          ? DEFAULT_WALLPAPER_ID
          : DEFAULT_DARK_WALLPAPER_ID;
    return getWallpaperById(fallbackId, settings.theme);
  }
  return getWallpaperById(settings.windowsWallpaper, settings.theme);
}

export function resolveLockWallpaper(
  settings: SystemSettings,
  customLockWallpaperId?: string | null,
): WallpaperOption & { pageUrl?: string } {
  const isSpotlight = settings.windowsWallpaper === SPOTLIGHT_COLLECTION_THEME_ID;
  const target = normalizeSpotlightTarget(settings.spotlightTarget);
  if (isSpotlight && target !== "desktop") {
    const photo = getCurrentSpotlightPhoto();
    return {
      id: SPOTLIGHT_COLLECTION_THEME_ID,
      label: photo.title || "Spotlight Collection",
      mode: settings.theme,
      image: photo.imageUrl,
      accent: settings.theme === "light" ? "#0067b8" : "#4cc2ff",
      taskbarBg: settings.theme === "light" ? "bg-white/85" : "bg-[#1c2026]/90",
      isSpotlight: true,
      pageUrl: photo.pageUrl,
    };
  }
  if (isSpotlight && target === "desktop") {
    const fallbackId =
      (customLockWallpaperId && customLockWallpaperId !== SPOTLIGHT_COLLECTION_THEME_ID
        ? customLockWallpaperId
        : null) ||
      (settings.spotlightStaticWallpaper &&
      settings.spotlightStaticWallpaper !== SPOTLIGHT_COLLECTION_THEME_ID
        ? settings.spotlightStaticWallpaper
        : null) ||
      (settings.theme === "light" ? DEFAULT_WALLPAPER_ID : DEFAULT_DARK_WALLPAPER_ID);
    return getWallpaperById(fallbackId, settings.theme);
  }
  return getWallpaperById(customLockWallpaperId || settings.windowsWallpaper, settings.theme);
}

// Initialize current settings and apply them to DOM immediately
let settingsStore = getStoredSettings();
if (settingsStore.dynamicThemesEnabled) {
  const scheduled = resolveDynamicThemeForDate(
    settingsStore.dynamicThemesLightTime,
    settingsStore.dynamicThemesDarkTime,
  );
  if (settingsStore.theme !== scheduled) {
    settingsStore = {
      ...settingsStore,
      theme: scheduled,
      ...(settingsStore.desktopWallpaperFollowsTheme !== false
        ? { windowsWallpaper: getWallpaperForMode(settingsStore.windowsWallpaper, scheduled) }
        : {}),
    };
  }
}
let draftSettingsStore: SystemSettings = { ...settingsStore };

const listeners = new Set<() => void>();
const draftListeners = new Set<() => void>();

export const syncDynamicThemeNow = (now: Date = new Date()) => {
  if (!settingsStore.dynamicThemesEnabled) return;
  const scheduledTheme = resolveDynamicThemeForDate(
    settingsStore.dynamicThemesLightTime,
    settingsStore.dynamicThemesDarkTime,
    now,
  );
  if (settingsStore.theme !== scheduledTheme) {
    updateGlobalSetting("theme", scheduledTheme);
  }
};

if (typeof window !== "undefined") {
  applySystemSettings(settingsStore);
  window.addEventListener("sparkle:spotlight-updated", () => {
    applySystemSettings(settingsStore);
  });
  window.addEventListener("sparkle:custom-wallpaper-updated", () => {
    applySystemSettings(settingsStore);
    listeners.forEach((listener) => {
      try {
        listener();
      } catch (err) {
        console.error(err);
      }
    });
  });
  window.setInterval(() => {
    syncDynamicThemeNow();
  }, 15_000);
}

function notifyDraftListeners() {
  draftListeners.forEach((listener) => {
    try {
      listener();
    } catch (err) {
      console.error(err);
    }
  });
}

function subscribe(callback: () => void) {
  listeners.add(callback);
  const handleStorage = (e: StorageEvent) => {
    if (e.key === "waves_system_settings" || e.key === "waves_theme" || !e.key) {
      settingsStore = getStoredSettings();
      draftSettingsStore = { ...settingsStore };
      applySystemSettings(settingsStore);
      callback();
      notifyDraftListeners();
    }
  };
  window.addEventListener("storage", handleStorage);
  return () => {
    listeners.delete(callback);
    window.removeEventListener("storage", handleStorage);
  };
}

function subscribeDraft(callback: () => void) {
  draftListeners.add(callback);
  return () => {
    draftListeners.delete(callback);
  };
}

function getSnapshot(): SystemSettings {
  return settingsStore;
}

function getDraftSnapshot(): SystemSettings {
  return draftSettingsStore;
}

export const updateDraftSetting = <K extends keyof SystemSettings>(
  key: K,
  value: SystemSettings[K],
) => {
  // Auto-save immediately: changing an option saves immediately without manual confirmation
  updateGlobalSetting(key, value);
};

export const discardDraftSettings = () => {
  draftSettingsStore = { ...settingsStore };
  applySystemSettings(settingsStore);
  notifyDraftListeners();
};

export const applyDraftSettings = () => {
  updateMultipleSettings(draftSettingsStore);
  if (typeof window !== "undefined") {
    window.dispatchEvent(
      new CustomEvent("settings-applied-toast", {
        detail: { timestamp: Date.now() },
      }),
    );
  }
};

export const updateGlobalSetting = <K extends keyof SystemSettings>(
  key: K,
  value: SystemSettings[K],
) => {
  const extraUpdates: Partial<SystemSettings> = {};
  if (key === "theme") {
    const nextTheme = value === "light" ? "light" : "dark";
    if (settingsStore.desktopWallpaperFollowsTheme !== false) {
      extraUpdates.windowsWallpaper = getWallpaperForMode(
        settingsStore.windowsWallpaper,
        nextTheme,
      );
      if (settingsStore.spotlightStaticWallpaper) {
        extraUpdates.spotlightStaticWallpaper = getWallpaperForMode(
          settingsStore.spotlightStaticWallpaper,
          nextTheme,
        );
      }
    }
  }
  if (key === "windowsWallpaper") {
    const nextWp = String(value || "");
    if (
      (nextWp === SPOTLIGHT_COLLECTION_THEME_ID || nextWp === DREAMSCENE_WALLPAPER_ID) &&
      settingsStore.windowsWallpaper !== SPOTLIGHT_COLLECTION_THEME_ID &&
      settingsStore.windowsWallpaper !== DREAMSCENE_WALLPAPER_ID
    ) {
      extraUpdates.spotlightStaticWallpaper = settingsStore.windowsWallpaper;
    } else if (
      nextWp !== SPOTLIGHT_COLLECTION_THEME_ID &&
      nextWp !== DREAMSCENE_WALLPAPER_ID &&
      nextWp
    ) {
      extraUpdates.spotlightStaticWallpaper = nextWp;
    }
  }
  if (
    key === "dreamScene" &&
    !value &&
    settingsStore.windowsWallpaper === DREAMSCENE_WALLPAPER_ID
  ) {
    const fallbackId =
      settingsStore.spotlightStaticWallpaper &&
      settingsStore.spotlightStaticWallpaper !== SPOTLIGHT_COLLECTION_THEME_ID &&
      settingsStore.spotlightStaticWallpaper !== DREAMSCENE_WALLPAPER_ID
        ? settingsStore.spotlightStaticWallpaper
        : settingsStore.theme === "dark"
          ? DEFAULT_DARK_WALLPAPER_ID
          : DEFAULT_WALLPAPER_ID;
    extraUpdates.windowsWallpaper = fallbackId;
  }
  if (key === "dockbarMagnificationScale") {
    const num = Number(value);
    extraUpdates.dockbarMagnificationScale = Number.isFinite(num)
      ? Math.max(1.15, Math.min(2, Number(num.toFixed(2))))
      : DEFAULT_SETTINGS.dockbarMagnificationScale;
  }
  if (key === "reimaginedDockbar" && Boolean(value)) {
    extraUpdates.dockbarMagnification = true;
    extraUpdates.dockbarMagnificationScale = 2;
  }
  if (
    key === "dynamicThemesEnabled" ||
    key === "dynamicThemesLightTime" ||
    key === "dynamicThemesDarkTime"
  ) {
    const nextEnabled =
      key === "dynamicThemesEnabled" ? Boolean(value) : Boolean(settingsStore.dynamicThemesEnabled);
    const nextLightTime =
      key === "dynamicThemesLightTime"
        ? normalizeScheduleTime(value, settingsStore.dynamicThemesLightTime)
        : settingsStore.dynamicThemesLightTime;
    const nextDarkTime =
      key === "dynamicThemesDarkTime"
        ? normalizeScheduleTime(value, settingsStore.dynamicThemesDarkTime)
        : settingsStore.dynamicThemesDarkTime;
    if (key === "dynamicThemesLightTime") extraUpdates.dynamicThemesLightTime = nextLightTime;
    if (key === "dynamicThemesDarkTime") extraUpdates.dynamicThemesDarkTime = nextDarkTime;
    if (nextEnabled) {
      const scheduledTheme = resolveDynamicThemeForDate(nextLightTime, nextDarkTime);
      extraUpdates.theme = scheduledTheme;
      if (settingsStore.desktopWallpaperFollowsTheme !== false) {
        extraUpdates.windowsWallpaper = getWallpaperForMode(
          settingsStore.windowsWallpaper,
          scheduledTheme,
        );
        if (settingsStore.spotlightStaticWallpaper) {
          extraUpdates.spotlightStaticWallpaper = getWallpaperForMode(
            settingsStore.spotlightStaticWallpaper,
            scheduledTheme,
          );
        }
      }
    }
  }
  if (key === "tabbedSparkle") {
    extraUpdates.openSettingsInNewTab = Boolean(value);
  }
  if (key === "reduceAllMotion") {
    const enabled = !value;
    extraUpdates.animateWindows = enabled;
    extraUpdates.animateDock = enabled;
    extraUpdates.animateDockFlyouts = enabled;
    extraUpdates.animateContextualMenus = enabled;
    extraUpdates.animateControls = enabled;
  } else if (
    key === "animateWindows" ||
    key === "animateDock" ||
    key === "animateDockFlyouts" ||
    key === "animateContextualMenus" ||
    key === "animateControls"
  ) {
    const nextAnim = {
      animateWindows: settingsStore.animateWindows !== false,
      animateDock: settingsStore.animateDock !== false,
      animateDockFlyouts: settingsStore.animateDockFlyouts !== false,
      animateContextualMenus: settingsStore.animateContextualMenus !== false,
      animateControls: settingsStore.animateControls !== false,
      [key]: Boolean(value),
    };
    extraUpdates.reduceAllMotion = !(
      nextAnim.animateWindows ||
      nextAnim.animateDock ||
      nextAnim.animateDockFlyouts ||
      nextAnim.animateContextualMenus ||
      nextAnim.animateControls
    );
  }
  settingsStore = {
    ...settingsStore,
    [key]: value,
    ...extraUpdates,
    themeVersion: 3,
    windowsMode: true,
    fontScaleVersion: 2,
    spatialGlassVersion: 3,
    nativeKeyboardVersion: 3,
    pageLoadingVersion: 2,
    windowsModeVersion: 1,
    tabbedSparkleVersion: 2,
    animatedBootScreenVersion: 2,
    startLayoutConceptVersion: 2,
    discoverFunctionalVersion: 2,
    winUIDropdownMenusVersion: 2,
    updatedFluentIconsVersion: 2,
    framedIconsVersion: 1,
    liquidGlassVersion: 2,
    refreshedSearchIconVersion: 2,
    dynamicSidebarIconsVersion: 2,
    naturalLanguageSearchIndexVersion: 1,
    dynamicSearchPreviewsVersion: 1,
    animateWindowsVersion: 2,
    reimaginedDockbarVersion: 2,
  };
  draftSettingsStore = { ...settingsStore };
  try {
    localStorage.setItem("waves_system_settings", JSON.stringify(settingsStore));
    if (key === "theme") {
      localStorage.setItem("waves_theme", value as string);
    }
  } catch {}
  applySystemSettings(settingsStore);
  listeners.forEach((listener) => {
    try {
      listener();
    } catch (err) {
      console.error(err);
    }
  });
  notifyDraftListeners();
};

export const updateMultipleSettings = (newSettings: Partial<SystemSettings>) => {
  const extraUpdates: Partial<SystemSettings> = {};
  const followsTheme =
    "desktopWallpaperFollowsTheme" in newSettings
      ? Boolean(newSettings.desktopWallpaperFollowsTheme)
      : settingsStore.desktopWallpaperFollowsTheme !== false;
  if (newSettings.theme && !newSettings.windowsWallpaper && followsTheme) {
    extraUpdates.windowsWallpaper = getWallpaperForMode(
      settingsStore.windowsWallpaper,
      newSettings.theme,
    );
  }
  if (newSettings.reimaginedDockbar) {
    if (!("dockbarMagnification" in newSettings)) {
      extraUpdates.dockbarMagnification = true;
    }
    if (!("dockbarMagnificationScale" in newSettings)) {
      extraUpdates.dockbarMagnificationScale = 2;
    }
  }
  const hasGranularAnimUpdate =
    "animateWindows" in newSettings ||
    "animateDock" in newSettings ||
    "animateDockFlyouts" in newSettings ||
    "animateContextualMenus" in newSettings ||
    "animateControls" in newSettings;
  if ("reduceAllMotion" in newSettings && !hasGranularAnimUpdate) {
    const enabled = !newSettings.reduceAllMotion;
    extraUpdates.animateWindows = enabled;
    extraUpdates.animateDock = enabled;
    extraUpdates.animateDockFlyouts = enabled;
    extraUpdates.animateContextualMenus = enabled;
    extraUpdates.animateControls = enabled;
  } else if (hasGranularAnimUpdate) {
    const nextAnim = {
      animateWindows:
        "animateWindows" in newSettings
          ? Boolean(newSettings.animateWindows)
          : settingsStore.animateWindows !== false,
      animateDock:
        "animateDock" in newSettings
          ? Boolean(newSettings.animateDock)
          : settingsStore.animateDock !== false,
      animateDockFlyouts:
        "animateDockFlyouts" in newSettings
          ? Boolean(newSettings.animateDockFlyouts)
          : settingsStore.animateDockFlyouts !== false,
      animateContextualMenus:
        "animateContextualMenus" in newSettings
          ? Boolean(newSettings.animateContextualMenus)
          : settingsStore.animateContextualMenus !== false,
      animateControls:
        "animateControls" in newSettings
          ? Boolean(newSettings.animateControls)
          : settingsStore.animateControls !== false,
    };
    extraUpdates.reduceAllMotion = !(
      nextAnim.animateWindows ||
      nextAnim.animateDock ||
      nextAnim.animateDockFlyouts ||
      nextAnim.animateContextualMenus ||
      nextAnim.animateControls
    );
  }
  settingsStore = {
    ...settingsStore,
    ...newSettings,
    ...extraUpdates,
    themeVersion: 3,
    windowsMode: true,
    fontScaleVersion: 2,
    spatialGlassVersion: 3,
    nativeKeyboardVersion: 3,
    pageLoadingVersion: 2,
    windowsModeVersion: 1,
    tabbedSparkleVersion: 2,
    animatedBootScreenVersion: 2,
    startLayoutConceptVersion: 2,
    discoverFunctionalVersion: 2,
    winUIDropdownMenusVersion: 2,
    updatedFluentIconsVersion: 2,
    framedIconsVersion: 1,
    liquidGlassVersion: 2,
    refreshedSearchIconVersion: 2,
    dynamicSidebarIconsVersion: 2,
    naturalLanguageSearchIndexVersion: 1,
    dynamicSearchPreviewsVersion: 1,
    animateWindowsVersion: 2,
    reimaginedDockbarVersion: 2,
  };
  draftSettingsStore = { ...settingsStore };
  try {
    localStorage.setItem("waves_system_settings", JSON.stringify(settingsStore));
    if (newSettings.theme) {
      localStorage.setItem("waves_theme", newSettings.theme);
    }
  } catch {}
  applySystemSettings(settingsStore);
  listeners.forEach((listener) => {
    try {
      listener();
    } catch (err) {
      console.error(err);
    }
  });
  notifyDraftListeners();
};

export const useSettings = () => {
  const settings = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
  const draftSettings = useSyncExternalStore(subscribeDraft, getDraftSnapshot, getDraftSnapshot);

  const keys = Object.keys(draftSettings) as (keyof SystemSettings)[];
  const changedKeys = keys.filter((k) => draftSettings[k] !== settings[k]);
  const hasChanges = changedKeys.length > 0;

  return {
    settings,
    draftSettings,
    hasChanges,
    changedKeys,
    updateSetting: updateGlobalSetting,
    updateMultipleSettings,
    updateDraftSetting,
    applyDraftSettings,
    discardDraftSettings,
  };
};
