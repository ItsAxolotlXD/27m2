/* eslint-disable @typescript-eslint/no-explicit-any */
// @ts-nocheck -- ported as-is from the original Sparkle project, which was not written for this strict TypeScript setup.
import React, { useState, useMemo, useEffect, useLayoutEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "motion/react";
import {
  Search,
  ChevronDown,
  ChevronRight,
  ChevronLeft,
  Power,
  RotateCcw,
  Settings as SettingsIcon,
  User,
  Sparkles,
  Sun,
  Moon,
  LayoutGrid,
  X,
  FolderOpen,
  Pin,
  PinOff,
  ExternalLink,
  Lock,
  DoorOpen,
  FileCode2,
  FileText,
  Image as ImageIcon,
  Newspaper,
  Play,
  StickyNote,
  Tv,
  Accessibility,
} from "@/sparkle/components/FluentRegularIcons";
import { WindowsContextMenu } from "./WindowsContextMenu";
import {
  contextMenuMotionProps,
  contextMenuUpMotionProps,
  flyoutPanelClassName,
  flyoutPanelStyle,
} from "./FlyoutDropdown";
import { Fluent3DWatchPreviewIcon, Fluent3DNotesIcon } from "./Fluent3DIcons";
import { FluentHomeIcon, FluentSearchIcon } from "./FluentIcons";
import { START_APP_ICONS } from "./StartAppIcons";
import { buildStartForYouSuggestions, type StartForYouItem } from "../utils/startForYouSuggestions";
import {
  galleryDB,
  DEFAULT_GALLERY_ITEMS,
  type GalleryFolder,
  type GalleryMediaItem,
} from "../services/galleryStorage";
import {
  useSettings,
  getTaskbarThicknessPx,
  getWindowsUiScaleMultiplier,
  FLOAT_BAR_BOTTOM_GAP_PX,
  MOBILE_TOP_BAR_HEIGHT_PX,
  MOBILE_TASKBAR_HEIGHT_PX,
  REIMAGINED_TOP_BAR_HEIGHT_PX,
} from "../hooks/useSettings";
import { useNotes } from "../context/NotesContext";
import { useAuthSession } from "../services/authSession";
import { resolveAccountProfile } from "../services/odionStorage";
import { isAppUninstalled, useUninstalledAppIds } from "../services/appInstallStore";
import { START_APPS, START_APP_CATEGORIES, type StartAppCategory } from "../data/startApps";
import { usePinState, pinActions, isRoutePinnedToTaskbar } from "../services/pinStore";
import { Channel } from "../types";
import { setSodiumDragData, type SodiumDragPayload } from "../utils/sodiumDragData";

export interface StartMenuAppItem {
  id: string;
  label: string;
  route?: string;
  externalUrl?: string;
  keywords: string;
  category: StartAppCategory;
  routeState?: unknown;
  renderIcon: (sizeClass?: string) => React.ReactNode;
}

const START_RECENT_APPS_STORAGE_KEY = "sparkle_start_recent_apps_v1";

function recordRecentAppId(appId: string): void {
  try {
    const raw = localStorage.getItem(START_RECENT_APPS_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    const existing = Array.isArray(parsed)
      ? parsed.filter((id): id is string => typeof id === "string" && id !== appId)
      : [];
    const next = [appId, ...existing].slice(0, 8);
    localStorage.setItem(START_RECENT_APPS_STORAGE_KEY, JSON.stringify(next));
  } catch {}
}

const StartFolderGraphic: React.FC<{ className?: string }> = ({ className = "w-10 h-10" }) => (
  <svg viewBox="0 0 48 48" fill="none" aria-hidden="true" className={className}>
    <path
      d="M5 12.5C5 10.567 6.567 9 8.5 9H18.3c1.05 0 2.04.47 2.7 1.28L23 12.75H39.5C41.433 12.75 43 14.317 43 16.25V35.5C43 37.433 41.433 39 39.5 39H8.5C6.567 39 5 37.433 5 35.5V12.5Z"
      fill="#E8A42B"
    />
    <path
      d="M5 17C5 15.619 6.119 14.5 7.5 14.5H40.5C41.881 14.5 43 15.619 43 17V35.5C43 37.433 41.433 39 39.5 39H8.5C6.567 39 5 37.433 5 35.5V17Z"
      fill="#FCD34D"
    />
    <path d="M5 18.5H43V20H5V18.5Z" fill="#FDE68A" fillOpacity="0.65" />
  </svg>
);

function renderRecentlyOpenedMiniIcon(item: StartForYouItem): React.ReactNode {
  switch (item.kind) {
    case "channel":
      return item.imageUrl ? (
        <img src={item.imageUrl} alt="" className="w-4 h-4 rounded-[3px] object-contain shrink-0" />
      ) : (
        <Tv className="w-4 h-4 shrink-0 opacity-80" />
      );
    case "note":
      return START_APP_ICONS["app-notes"] ? (
        START_APP_ICONS["app-notes"]("w-4 h-4 shrink-0")
      ) : (
        <StickyNote className="w-4 h-4 shrink-0 text-amber-500" />
      );
    case "folder":
      return <StartFolderGraphic className="w-4 h-4 shrink-0" />;
    case "html":
      return START_APP_ICONS["app-html-writer"] ? (
        START_APP_ICONS["app-html-writer"]("w-4 h-4 shrink-0")
      ) : (
        <FileCode2 className="w-4 h-4 shrink-0 text-[#0078d4] dark:text-[#4cc2ff]" />
      );
    case "imported":
      return <FileText className="w-4 h-4 shrink-0 text-[#0078d4] dark:text-[#4cc2ff]" />;
    case "app":
      return item.appId && START_APP_ICONS[item.appId] ? (
        START_APP_ICONS[item.appId]!("w-4 h-4 shrink-0")
      ) : (
        <LayoutGrid className="w-4 h-4 shrink-0" />
      );
    case "screenbox":
      return START_APP_ICONS["app-screenbox"] ? (
        START_APP_ICONS["app-screenbox"]("w-4 h-4 shrink-0")
      ) : (
        <Play className="w-4 h-4 shrink-0 text-[#0078d4] dark:text-[#4cc2ff]" />
      );
    case "gallery":
      return START_APP_ICONS["app-photos"] ? (
        START_APP_ICONS["app-photos"]("w-4 h-4 shrink-0")
      ) : (
        <ImageIcon className="w-4 h-4 shrink-0 text-sky-500" />
      );
    case "setting":
      return START_APP_ICONS["app-project-odion"] ? (
        START_APP_ICONS["app-project-odion"]("w-4 h-4 shrink-0")
      ) : (
        <SettingsIcon className="w-4 h-4 shrink-0 text-[#0078d4] dark:text-[#4cc2ff]" />
      );
  }
}

function renderRecentlyOpenedPreview(item: StartForYouItem): React.ReactNode {
  if (item.kind === "note") {
    return (
      <div
        style={{
          backgroundColor: item.noteBg ?? "#fef9c3",
          color: item.noteText ?? "#1f2937",
        }}
        className="w-full h-full p-3 text-left flex items-start overflow-hidden"
      >
        <p className="text-[11px] leading-[1.4] font-medium line-clamp-4 m-0 break-words">
          {item.noteExcerpt}
        </p>
      </div>
    );
  }

  if (item.kind === "channel") {
    return (
      <div className="w-full h-full bg-white/85 dark:bg-white/[0.1] flex items-center justify-center p-3">
        {item.imageUrl ? (
          <img
            src={item.imageUrl}
            alt={item.title}
            className="max-w-[74%] max-h-[68%] object-contain"
            loading="lazy"
          />
        ) : (
          <span className="text-[12.5px] font-semibold text-[#111827] dark:text-white text-center line-clamp-2">
            {item.title}
          </span>
        )}
      </div>
    );
  }

  if (item.imageUrl) {
    return (
      <img
        src={item.imageUrl}
        alt={item.title}
        className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-200"
        loading="lazy"
      />
    );
  }

  if (item.kind === "app") {
    const iconRenderer = item.appId ? START_APP_ICONS[item.appId] : undefined;
    return (
      <div className="w-full h-full bg-gradient-to-br from-black/[0.03] to-black/[0.08] dark:from-white/[0.05] dark:to-white/[0.1] flex items-center justify-center">
        {iconRenderer ? (
          iconRenderer("w-11 h-11 group-hover:scale-105 transition-transform")
        ) : (
          <LayoutGrid className="w-10 h-10 opacity-75" />
        )}
      </div>
    );
  }

  if (item.kind === "folder") {
    return (
      <div className="w-full h-full bg-gradient-to-br from-amber-50/80 to-amber-100/60 dark:from-white/[0.05] dark:to-white/[0.1] flex items-center justify-center">
        <StartFolderGraphic className="w-12 h-12 group-hover:scale-105 transition-transform" />
      </div>
    );
  }

  if (item.kind === "html") {
    return (
      <div className="w-full h-full bg-[#1b2029] text-[#cbd5e1] p-2.5 text-left flex flex-col justify-between overflow-hidden">
        <pre className="m-0 font-mono text-[8.5px] leading-[1.35] text-[#7dd3fc] whitespace-pre-wrap line-clamp-4">
          {item.htmlSnippet || "<!DOCTYPE html>"}
        </pre>
        <span className="self-end px-1.5 py-0.5 rounded-[4px] bg-[#0078d4]/30 text-[#93c5fd] text-[8.5px] font-bold">
          HTML
        </span>
      </div>
    );
  }

  if (item.kind === "screenbox") {
    return (
      <div className="w-full h-full bg-gradient-to-br from-[#16213e] via-[#0f3460] to-[#1a1a2e] text-white flex items-center justify-center">
        <div className="w-10 h-10 rounded-full bg-white/15 flex items-center justify-center">
          <Play className="w-4 h-4 fill-current ml-0.5" />
        </div>
      </div>
    );
  }

  if (item.kind === "setting") {
    return (
      <div className="w-full h-full bg-gradient-to-br from-sky-50/90 to-slate-100/80 dark:from-white/[0.06] dark:to-white/[0.11] flex items-center justify-center">
        <div className="w-11 h-11 rounded-[10px] bg-black/[0.05] dark:bg-white/[0.1] flex items-center justify-center group-hover:scale-105 transition-transform">
          <SettingsIcon className="w-6 h-6 text-[#0067b8] dark:text-[#4cc2ff]" />
        </div>
      </div>
    );
  }

  return (
    <div className="w-full h-full bg-gradient-to-br from-slate-50/90 to-slate-100/80 dark:from-white/[0.05] dark:to-white/[0.1] flex flex-col items-center justify-center gap-1">
      <FileText className="w-7 h-7 text-[#0078d4] dark:text-[#4cc2ff]" />
      {item.fileExt && (
        <span className="px-1.5 py-0.5 rounded-[4px] bg-black/[0.07] dark:bg-white/[0.12] text-[8.5px] font-bold tracking-wide">
          {item.fileExt}
        </span>
      )}
    </div>
  );
}

interface WindowsStartMenuProps {
  isOpen: boolean;
  onClose: () => void;
  onLaunchRoute: (route: string, state?: any) => void;
  channels: Channel[];
  onSelectChannel: (channel: Channel) => void;
  onRestartOobe?: () => void;
  onShutdownSystem?: () => void;
  onRestartSystem?: () => void;
  onLockScreen?: () => void;
  onOpenDirectCommand?: () => void;
  onOpenSearch?: () => void;
  isTaskbarFloating?: boolean;
}

type StartPinnedEntry =
  { type: "app"; appId: string } | { type: "folder"; id: string; name: string; appIds: string[] };

const START_LAYOUT_STORAGE_KEY = "sparkle_start_pinned_layout_v1";

const getEntryKey = (entry: StartPinnedEntry) => (entry.type === "app" ? entry.appId : entry.id);

function reconcileStartLayout(
  saved: StartPinnedEntry[] | null,
  apps: StartMenuAppItem[],
): StartPinnedEntry[] {
  const validIds = new Set(apps.map((a) => a.id));
  const seen = new Set<string>();
  const result: StartPinnedEntry[] = [];

  if (Array.isArray(saved)) {
    for (const entry of saved) {
      if (!entry || typeof entry !== "object") continue;
      if (entry.type === "app") {
        if (validIds.has(entry.appId) && !seen.has(entry.appId)) {
          seen.add(entry.appId);
          result.push({ type: "app", appId: entry.appId });
        }
      } else if (entry.type === "folder" && Array.isArray(entry.appIds)) {
        const cleanIds: string[] = [];
        for (const id of entry.appIds) {
          if (validIds.has(id) && !seen.has(id)) {
            seen.add(id);
            cleanIds.push(id);
          }
        }
        if (cleanIds.length >= 2) {
          result.push({
            type: "folder",
            id: entry.id || `folder-${cleanIds[0]}`,
            name: typeof entry.name === "string" && entry.name.trim() ? entry.name : "Folder",
            appIds: cleanIds,
          });
        } else if (cleanIds.length === 1) {
          result.push({ type: "app", appId: cleanIds[0] });
        }
      }
    }
  }

  for (const app of apps) {
    if (!seen.has(app.id)) {
      seen.add(app.id);
      result.push({ type: "app", appId: app.id });
    }
  }
  return result;
}

export const WindowsStartMenu: React.FC<WindowsStartMenuProps> = ({
  isOpen,
  onClose,
  onLaunchRoute,
  channels,
  onSelectChannel,
  onRestartOobe,
  onShutdownSystem,
  onRestartSystem,
  onLockScreen,
  onOpenDirectCommand: _onOpenDirectCommand,
  onOpenSearch,
  isTaskbarFloating = false,
}) => {
  const session = useAuthSession();
  const uninstalledAppIds = useUninstalledAppIds();
  const { settings, updateSetting } = useSettings();
  const animateDockFlyouts = !settings.reduceAllMotion && settings.animateDockFlyouts !== false;
  const animateContextualMenus =
    !settings.reduceAllMotion && settings.animateContextualMenus !== false;
  const { notes, setActiveNoteId } = useNotes();
  const [pcProfile, setPcProfile] = useState<{
    userName?: string;
    userNameCustomized?: boolean;
    userEmail?: string;
    userAvatar?: string;
  }>({});

  useEffect(() => {
    const syncProfile = () => {
      try {
        const raw = localStorage.getItem("sparkle_pc_settings_v1");
        if (raw) {
          const parsed = JSON.parse(raw) as {
            userName?: string;
            userNameCustomized?: boolean;
            userEmail?: string;
            userAvatar?: string;
          };
          setPcProfile({
            userName: typeof parsed.userName === "string" ? parsed.userName : undefined,
            userNameCustomized:
              typeof parsed.userNameCustomized === "boolean"
                ? parsed.userNameCustomized
                : undefined,
            userEmail: typeof parsed.userEmail === "string" ? parsed.userEmail : undefined,
            userAvatar: typeof parsed.userAvatar === "string" ? parsed.userAvatar : undefined,
          });
        }
      } catch {}
    };
    syncProfile();
    window.addEventListener("storage", syncProfile);
    window.addEventListener("sparkle:pc-settings-updated", syncProfile);
    return () => {
      window.removeEventListener("storage", syncProfile);
      window.removeEventListener("sparkle:pc-settings-updated", syncProfile);
    };
  }, [isOpen]);

  const resolvedProfile = resolveAccountProfile(session, pcProfile);
  const displayAvatar = resolvedProfile.avatarUrl;
  const displayAccountName = resolvedProfile.displayName;
  const displayAccountSubtitle = resolvedProfile.email;
  const isLightMode = settings.theme === "light";
  const isMobileMode = Boolean(settings.mobileMode);
  const isReimaginedDockbar = !isMobileMode && Boolean(settings.reimaginedDockbar);
  const taskbarLocation = isMobileMode ? "bottom" : settings.taskbarLocation || "bottom";
  const effectiveMenuBarHeight =
    isReimaginedDockbar && !settings.autoHideMenuBar ? REIMAGINED_TOP_BAR_HEIGHT_PX : 0;
  const taskbarThickness = isMobileMode
    ? MOBILE_TASKBAR_HEIGHT_PX
    : getTaskbarThicknessPx(settings.taskbarScale, isTaskbarFloating, taskbarLocation);
  const uiScaleMult = isMobileMode ? 1 : getWindowsUiScaleMultiplier(settings.windowsUiScale);
  const isLeftAligned =
    !isMobileMode && !isReimaginedDockbar && settings.taskbarAlignment === "left";
  const taskbarEdgeOffset = isMobileMode
    ? MOBILE_TASKBAR_HEIGHT_PX + 8
    : taskbarThickness + (isTaskbarFloating ? FLOAT_BAR_BOTTOM_GAP_PX : 0) + 8;
  const menuRef = useRef<HTMLDivElement>(null);
  const searchBoxFormRef = useRef<HTMLFormElement>(null);
  const powerMenuRef = useRef<HTMLDivElement>(null);
  const powerMenuPanelRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const [showAllApps, setShowAllApps] = useState(false);
  const [allAppsViewMode, setAllAppsViewMode] = useState<"az" | "categories">("az");
  const [isForYouExpanded, setIsForYouExpanded] = useState(false);
  const [expandedCategories, setExpandedCategories] = useState<Record<string, boolean>>({});
  const [forYouItems, setForYouItems] = useState<StartForYouItem[]>([]);
  const [featuredWatchChannel, setFeaturedWatchChannel] = useState<Channel | null>(null);
  const [isMorphingToSearch, setIsMorphingToSearch] = useState(false);
  const isMorphingToSearchRef = useRef(false);
  const galleryItemsRef = useRef<GalleryMediaItem[]>(DEFAULT_GALLERY_ITEMS);
  const galleryFoldersRef = useRef<GalleryFolder[]>([]);
  const wasOpenRef = useRef(false);
  const [isPowerMenuOpen, setIsPowerMenuOpen] = useState(false);
  const [powerMenuPos, setPowerMenuPos] = useState<{
    top?: number;
    bottom?: number;
    right: number;
    opensUpward: boolean;
  } | null>(null);
  const [startContextMenu, setStartContextMenu] = useState<{ x: number; y: number } | null>(null);
  const [openFolderId, setOpenFolderId] = useState<string | null>(null);
  const [appContextMenu, setAppContextMenu] = useState<{
    x: number;
    y: number;
    app: StartMenuAppItem;
  } | null>(null);
  const openAppContextMenu = (e: React.MouseEvent, app: StartMenuAppItem) => {
    e.preventDefault();
    e.stopPropagation();
    setStartContextMenu(null);
    setAppContextMenu({ x: e.clientX, y: e.clientY, app });
  };
  const [dragState, setDragState] = useState<
    | { kind: "pinned"; entryKey: string }
    | { kind: "folder-app"; folderId: string; appId: string }
    | null
  >(null);
  const [dropTarget, setDropTarget] = useState<{
    entryKey: string;
    zone: "before" | "after" | "merge";
  } | null>(null);
  const [folderAppDropTarget, setFolderAppDropTarget] = useState<{
    appId: string;
    side: "before" | "after";
  } | null>(null);
  const [savedLayout, setSavedLayout] = useState<StartPinnedEntry[] | null>(() => {
    try {
      const raw = localStorage.getItem(START_LAYOUT_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {}
    return null;
  });

  const { startUnpinned, taskbarPins } = usePinState();

  const pinnedApps: StartMenuAppItem[] = useMemo(
    () =>
      START_APPS.filter(
        (app) =>
          !app.legacyHidden &&
          (!app.devOnly || settings.developerMode) &&
          !isAppUninstalled(app.id, uninstalledAppIds) &&
          !["app-channels", "app-favorites", "app-search"].includes(app.id),
      ).map((app) => ({
        ...app,
        renderIcon:
          START_APP_ICONS[app.id] ?? ((cls = "w-8 h-8") => <FluentHomeIcon className={cls} />),
      })),
    [settings.developerMode, uninstalledAppIds],
  );

  // Apps shown in the "Pinned" grid (All apps and search still list everything)
  const startPinnedApps = useMemo(
    () => pinnedApps.filter((app) => !startUnpinned.includes(app.id)),
    [pinnedApps, startUnpinned],
  );

  const appById = useMemo(() => {
    const map = new Map<string, StartMenuAppItem>();
    pinnedApps.forEach((app) => map.set(app.id, app));
    return map;
  }, [pinnedApps]);

  const pinnedEntries = useMemo(
    () => reconcileStartLayout(savedLayout, startPinnedApps),
    [savedLayout, startPinnedApps],
  );

  const commitStartLayout = (nextEntries: StartPinnedEntry[]) => {
    const clean = reconcileStartLayout(nextEntries, startPinnedApps);
    setSavedLayout(clean);
    try {
      localStorage.setItem(START_LAYOUT_STORAGE_KEY, JSON.stringify(clean));
    } catch {}
  };

  const resetStartLayout = () => {
    setSavedLayout(null);
    setOpenFolderId(null);
    try {
      localStorage.removeItem(START_LAYOUT_STORAGE_KEY);
    } catch {}
  };

  const openFolder = useMemo(
    () =>
      openFolderId
        ? (pinnedEntries.find(
            (e): e is Extract<StartPinnedEntry, { type: "folder" }> =>
              e.type === "folder" && e.id === openFolderId,
          ) ?? null)
        : null,
    [openFolderId, pinnedEntries],
  );

  const handlePinnedEntryDrop = (
    targetEntry: StartPinnedEntry,
    zone: "before" | "after" | "merge",
  ) => {
    if (!dragState || dragState.kind !== "pinned") return;
    const sourceKey = dragState.entryKey;
    const targetKey = getEntryKey(targetEntry);
    if (sourceKey === targetKey) return;

    const current = [...pinnedEntries];
    const sourceIdx = current.findIndex((e) => getEntryKey(e) === sourceKey);
    if (sourceIdx === -1) return;
    const sourceEntry = current[sourceIdx];

    if (zone === "merge" && sourceEntry.type === "app") {
      if (targetEntry.type === "app") {
        const newFolderId = `folder-${Date.now()}`;
        const updated = current
          .map((e) =>
            getEntryKey(e) === targetKey
              ? {
                  type: "folder" as const,
                  id: newFolderId,
                  name: "Folder",
                  appIds: [targetEntry.appId, sourceEntry.appId],
                }
              : e,
          )
          .filter((e) => getEntryKey(e) !== sourceKey);
        commitStartLayout(updated);
        return;
      }
      if (targetEntry.type === "folder") {
        const updated = current
          .map((e) =>
            e.type === "folder" && e.id === targetEntry.id
              ? { ...e, appIds: [...e.appIds, sourceEntry.appId] }
              : e,
          )
          .filter((e) => getEntryKey(e) !== sourceKey);
        commitStartLayout(updated);
        return;
      }
    }

    const withoutSource = current.filter((e) => getEntryKey(e) !== sourceKey);
    const destIdx = withoutSource.findIndex((e) => getEntryKey(e) === targetKey);
    if (destIdx === -1) return;
    const insertIdx = zone === "after" ? destIdx + 1 : destIdx;
    withoutSource.splice(insertIdx, 0, sourceEntry);
    commitStartLayout(withoutSource);
  };

  const handleRenameFolder = (folderId: string, name: string) => {
    const updated = pinnedEntries.map((e) =>
      e.type === "folder" && e.id === folderId ? { ...e, name } : e,
    );
    commitStartLayout(updated);
  };

  const handleRemoveAppFromFolder = (folderId: string, appId: string) => {
    const folderIdx = pinnedEntries.findIndex((e) => e.type === "folder" && e.id === folderId);
    if (folderIdx === -1) return;
    const folder = pinnedEntries[folderIdx];
    if (folder.type !== "folder") return;
    const remaining = folder.appIds.filter((id) => id !== appId);
    const next = [...pinnedEntries];
    if (remaining.length >= 2) {
      next.splice(folderIdx, 1, { ...folder, appIds: remaining }, { type: "app", appId });
    } else if (remaining.length === 1) {
      next.splice(folderIdx, 1, { type: "app", appId: remaining[0] }, { type: "app", appId });
      setOpenFolderId(null);
    } else {
      next.splice(folderIdx, 1, { type: "app", appId });
      setOpenFolderId(null);
    }
    commitStartLayout(next);
  };

  const handleUngroupFolder = (folderId: string) => {
    const folderIdx = pinnedEntries.findIndex((e) => e.type === "folder" && e.id === folderId);
    if (folderIdx === -1) return;
    const folder = pinnedEntries[folderIdx];
    if (folder.type !== "folder") return;
    const next = [...pinnedEntries];
    next.splice(folderIdx, 1, ...folder.appIds.map((appId) => ({ type: "app" as const, appId })));
    setOpenFolderId(null);
    commitStartLayout(next);
  };

  const handleReorderFolderApp = (
    folderId: string,
    sourceAppId: string,
    targetAppId: string,
    side: "before" | "after",
  ) => {
    if (sourceAppId === targetAppId) return;
    const updated = pinnedEntries.map((e) => {
      if (e.type !== "folder" || e.id !== folderId) return e;
      const filtered = e.appIds.filter((id) => id !== sourceAppId);
      const targetIdx = filtered.indexOf(targetAppId);
      if (targetIdx === -1) return e;
      filtered.splice(side === "after" ? targetIdx + 1 : targetIdx, 0, sourceAppId);
      return { ...e, appIds: filtered };
    });
    commitStartLayout(updated);
  };

  const filteredApps = useMemo(() => {
    if (!isOpen) return [];
    return [...pinnedApps].sort((a, b) =>
      a.label.localeCompare(b.label, "en", { sensitivity: "base" }),
    );
  }, [isOpen, pinnedApps]);

  const companionCollectionApps = useMemo(() => {
    const preferredIds = [
      "app-file-explorer",
      "app-notes",
      "app-photos",
      "app-html-writer",
      "app-calculator",
    ];
    const picked: StartMenuAppItem[] = [];
    const seen = new Set<string>();
    for (const id of preferredIds) {
      const app = appById.get(id);
      if (app && !seen.has(app.id)) {
        seen.add(app.id);
        picked.push(app);
      }
    }
    for (const app of pinnedApps) {
      if (picked.length >= 5) break;
      if (!seen.has(app.id)) {
        seen.add(app.id);
        picked.push(app);
      }
    }
    return picked.slice(0, 5);
  }, [appById, pinnedApps]);

  const companionExtraAppCount = Math.max(1, pinnedApps.length - companionCollectionApps.length);

  const appsByCategory = useMemo(() => {
    const map = new Map<StartAppCategory, StartMenuAppItem[]>();
    for (const cat of START_APP_CATEGORIES) {
      map.set(cat, []);
    }
    for (const app of pinnedApps) {
      const bucket = map.get(app.category) ?? map.get("Other")!;
      bucket.push(app);
    }
    const accessibilityBucket = map.get("Accessibility");
    if (accessibilityBucket) {
      accessibilityBucket.push({
        id: "app-accessibility-settings",
        label: "Accessibility",
        route: "/project-odion",
        routeState: { appSection: "accessibility" },
        keywords: "accessibility contrast text size reduce motion captions",
        category: "Accessibility",
        renderIcon: (cls = "w-6 h-6") => (
          <Accessibility className={`${cls} text-[#0067b8] dark:text-[#4cc2ff]`} />
        ),
      });
    }
    return map;
  }, [pinnedApps]);

  const recommendedItems = useMemo(() => {
    if (!isOpen) return [];
    const items: Array<{
      id: string;
      title: string;
      subtitle: string;
      icon: React.ReactNode;
      dragPayload: SodiumDragPayload;
      onClick: () => void;
    }> = [];

    if (notes && notes.length > 0) {
      const latestNote = [...notes].sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0))[0];
      if (latestNote) {
        const title = latestNote.title.trim() || "Untitled Note";
        items.push({
          id: `rec-note-${latestNote.id}`,
          title,
          subtitle: "Recent note",
          icon: <Fluent3DNotesIcon className="w-6 h-6 shrink-0" />,
          dragPayload: {
            kind: "note",
            noteId: latestNote.id,
            title,
            colorId: latestNote.colorId,
          },
          onClick: () => {
            setActiveNoteId(latestNote.id);
            onLaunchRoute("/notes");
            onClose();
          },
        });
      }
    }

    const featuredChannels = channels.slice(0, 2);
    featuredChannels.forEach((ch) => {
      items.push({
        id: `rec-ch-${ch.id}`,
        title: ch.name,
        subtitle: ch.category || "Live TV",
        icon: ch.logo ? (
          <img
            src={ch.logo}
            alt={ch.name}
            className="w-6 h-6 object-contain rounded-[4px] shrink-0"
          />
        ) : (
          <Fluent3DWatchPreviewIcon className="w-6 h-6 shrink-0" />
        ),
        dragPayload: {
          kind: "channel",
          channelId: ch.id,
          slug: ch.slug,
          name: ch.name,
          logo: ch.logo,
          category: ch.category,
        },
        onClick: () => {
          onSelectChannel(ch);
          onLaunchRoute(`/live-tv?channel=${ch.slug}`);
          onClose();
        },
      });
    });

    return items.slice(0, 6);
  }, [isOpen, notes, channels, setActiveNoteId, onLaunchRoute, onClose, onSelectChannel]);

  useEffect(() => {
    let active = true;
    const syncGalleryCache = () => {
      Promise.all([galleryDB.getAll(), galleryDB.getFolders()])
        .then(([items, folders]) => {
          if (!active) return;
          if (items.length > 0) galleryItemsRef.current = items;
          galleryFoldersRef.current = folders;
        })
        .catch(() => {});
    };
    syncGalleryCache();
    const unsubscribe = galleryDB.subscribe(syncGalleryCache);
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!isOpen) {
      wasOpenRef.current = false;
      return;
    }
    if (!wasOpenRef.current) {
      wasOpenRef.current = true;
      isMorphingToSearchRef.current = false;
      setIsMorphingToSearch(false);

      const vtvChannels = channels.filter(
        (ch) =>
          ch.category === "Kênh VTV" ||
          /^vtv\d*/i.test(ch.id) ||
          /^vtv\b/i.test((ch.name || "").trim()),
      );
      const watchPool = vtvChannels.length > 0 ? vtvChannels : channels;
      const pickedWatchChannel =
        watchPool.length > 0 ? watchPool[Math.floor(Math.random() * watchPool.length)] : null;
      setFeaturedWatchChannel(pickedWatchChannel);

      setForYouItems(
        buildStartForYouSuggestions({
          channels,
          notes,
          pinnedApps,
          uninstalledAppIds,
          galleryItems: galleryItemsRef.current,
          galleryFolders: galleryFoldersRef.current,
          onLaunchApp: (app) => {
            if (app.externalUrl) {
              window.open(app.externalUrl, "_blank", "noopener,noreferrer");
              onClose();
            } else if (app.route) {
              onLaunchRoute(app.route);
              onClose();
            }
          },
          onSelectChannel,
          onSelectNote: setActiveNoteId,
          onLaunchRoute,
          onClose,
        }),
      );
    }
  }, [
    isOpen,
    pinnedApps,
    uninstalledAppIds,
    channels,
    notes,
    onSelectChannel,
    setActiveNoteId,
    onLaunchRoute,
    onClose,
  ]);

  useEffect(() => {
    if (!isOpen) {
      setShowAllApps(false);
      setAllAppsViewMode("az");
      setIsForYouExpanded(false);
      setIsPowerMenuOpen(false);
      setStartContextMenu(null);
      setAppContextMenu(null);
      setOpenFolderId(null);
      setDragState(null);
      setDropTarget(null);
      setFolderAppDropTarget(null);
      return;
    }

    const handleOutside = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (target.closest("#btn-taskbar-start") || target.closest("[data-windows-context-menu]"))
        return;
      if (menuRef.current && !menuRef.current.contains(target)) {
        onClose();
        return;
      }
      if (
        isPowerMenuOpen &&
        powerMenuRef.current &&
        !powerMenuRef.current.contains(target) &&
        !powerMenuPanelRef.current?.contains(target)
      ) {
        setIsPowerMenuOpen(false);
      }
    };

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (isPowerMenuOpen) {
          setIsPowerMenuOpen(false);
          return;
        }
        if (openFolderId) {
          setOpenFolderId(null);
          return;
        }
        onClose();
      }
    };

    document.addEventListener("mousedown", handleOutside);
    window.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      window.removeEventListener("keydown", handleKey);
    };
  }, [isOpen, onClose, openFolderId, isPowerMenuOpen]);

  useLayoutEffect(() => {
    if (!isPowerMenuOpen || !powerMenuRef.current) return;
    const rect = powerMenuRef.current.getBoundingClientRect();
    const opensUpward = true;
    setPowerMenuPos({
      top: undefined,
      bottom: Math.max(8, window.innerHeight - rect.top + 8),
      right: Math.max(8, window.innerWidth - rect.right),
      opensUpward,
    });
  }, [isPowerMenuOpen]);

  const handleLaunchApp = (app: StartMenuAppItem) => {
    if (appById.has(app.id)) {
      recordRecentAppId(app.id);
    }
    if (app.externalUrl) {
      window.open(app.externalUrl, "_blank", "noopener,noreferrer");
      onClose();
      return;
    }
    if (app.route) {
      onLaunchRoute(app.route, app.routeState);
      onClose();
    }
  };

  const handleOpenSearchFromStart = () => {
    const menuRect = menuRef.current?.getBoundingClientRect();
    const searchRect = searchBoxFormRef.current?.getBoundingClientRect();
    const morphDetail = {
      fromStartMenu: true,
      sourceRect: menuRect
        ? {
            left: menuRect.left,
            top: menuRect.top,
            width: menuRect.width,
            height: menuRect.height,
            bottom: menuRect.bottom,
          }
        : null,
      searchRect: searchRect
        ? {
            left: searchRect.left,
            top: searchRect.top,
            width: searchRect.width,
            height: searchRect.height,
          }
        : null,
    };
    isMorphingToSearchRef.current = true;
    setIsMorphingToSearch(true);
    window.dispatchEvent(new CustomEvent("sparkle:start-to-search-morph", { detail: morphDetail }));
    onClose();
    if (onOpenSearch) {
      onOpenSearch();
    } else {
      window.dispatchEvent(new CustomEvent("vplay:focus-topbar-search", { detail: morphDetail }));
    }
  };

  const recentlyOpenedItems = useMemo<StartForYouItem[]>(() => {
    if (forYouItems.length > 0) return forYouItems.slice(0, 8);
    return recommendedItems.slice(0, 8).map((item) => ({
      id: item.id,
      kind: item.id.startsWith("rec-note-")
        ? "note"
        : item.id.startsWith("rec-ch-")
          ? "channel"
          : "article",
      title: item.title,
      subtitle: item.subtitle,
      dragPayload: item.dragPayload,
      onSelect: item.onClick,
    }));
  }, [forYouItems, recommendedItems]);

  const toggleCategory = (category: StartAppCategory) => {
    setExpandedCategories((prev) => ({
      ...prev,
      [category]: !prev[category],
    }));
  };

  if (typeof document === "undefined") return null;

  const activeWatchChannel =
    featuredWatchChannel ??
    channels.find(
      (ch) =>
        ch.category === "Kênh VTV" ||
        /^vtv\d*/i.test(ch.id) ||
        /^vtv\b/i.test((ch.name || "").trim()),
    ) ??
    channels[0] ??
    null;

  return (
    <>
      {createPortal(
        <AnimatePresence
          custom={isMorphingToSearch || isMorphingToSearchRef.current}
          onExitComplete={() => {
            isMorphingToSearchRef.current = false;
            setIsMorphingToSearch(false);
          }}
        >
          {isOpen && (
            <motion.div
              key="windows-start-menu-wrapper"
              data-morph-state={
                isMorphingToSearch || isMorphingToSearchRef.current ? "morphing-to-search" : "idle"
              }
              variants={{
                initial: () =>
                  !animateDockFlyouts
                    ? { x: 0, y: 0, scaleX: 1, scaleY: 1, opacity: 1 }
                    : taskbarLocation === "top"
                      ? { y: "-100%", x: 0, scaleX: 1, scaleY: 1, opacity: 1 }
                      : taskbarLocation === "left"
                        ? { x: "-100%", y: 0, scaleX: 1, scaleY: 1, opacity: 1 }
                        : taskbarLocation === "right"
                          ? { x: "100%", y: 0, scaleX: 1, scaleY: 1, opacity: 1 }
                          : { y: "100%", x: 0, scaleX: 1, scaleY: 1, opacity: 1 },
                animate: {
                  x: 0,
                  y: 0,
                  scaleX: 1,
                  scaleY: 1,
                  opacity: 1,
                  transition: !animateDockFlyouts
                    ? { duration: 0 }
                    : { duration: 0.34, ease: [0.22, 1, 0.36, 1] },
                },
                exit: (morphing: boolean) => {
                  if (!animateDockFlyouts) {
                    return { opacity: 0, transition: { duration: 0 } };
                  }
                  if (morphing) {
                    return {
                      x: 0,
                      y: 0,
                      opacity: 0,
                      transition: { duration: 0 },
                    };
                  }
                  return {
                    ...(taskbarLocation === "top"
                      ? { y: "-100%" }
                      : taskbarLocation === "left"
                        ? { x: "-100%" }
                        : taskbarLocation === "right"
                          ? { x: "100%" }
                          : { y: "100%" }),
                    transition: { duration: 0.26, ease: [0.4, 0, 0.2, 1] },
                  };
                },
              }}
              initial="initial"
              animate="animate"
              exit="exit"
              style={{
                zIndex: 8990,
                transformOrigin: taskbarLocation === "top" ? "center top" : "center bottom",
                paddingBottom: taskbarLocation === "bottom" ? `${taskbarEdgeOffset}px` : undefined,
                paddingTop: isMobileMode
                  ? `${MOBILE_TOP_BAR_HEIGHT_PX + 8}px`
                  : taskbarLocation === "top"
                    ? `${effectiveMenuBarHeight + taskbarEdgeOffset}px`
                    : isReimaginedDockbar && effectiveMenuBarHeight > 0
                      ? `${effectiveMenuBarHeight + 8}px`
                      : undefined,
                paddingLeft: taskbarLocation === "left" ? `${taskbarEdgeOffset}px` : undefined,
                paddingRight: taskbarLocation === "right" ? `${taskbarEdgeOffset}px` : undefined,
              }}
              className={`fixed pointer-events-none flex ${
                taskbarLocation === "top"
                  ? `top-0 inset-x-0 px-3 ${isLeftAligned ? "justify-center md:justify-start" : "justify-center"}`
                  : taskbarLocation === "left"
                    ? `left-0 inset-y-0 py-3 ${isLeftAligned ? "items-start" : "items-center"}`
                    : taskbarLocation === "right"
                      ? `right-0 inset-y-0 py-3 justify-end ${isLeftAligned ? "items-start" : "items-center"}`
                      : `bottom-0 inset-x-0 px-3 ${isLeftAligned ? "justify-center md:justify-start" : "justify-center"}`
              }`}
            >
              <div
                ref={menuRef}
                id="windows-start-menu"
                role="dialog"
                aria-label="Begin Menu"
                onContextMenu={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setStartContextMenu({ x: e.clientX, y: e.clientY });
                }}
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
                  zoom: uiScaleMult,
                  maxHeight: isMobileMode
                    ? `calc(100vh - ${MOBILE_TOP_BAR_HEIGHT_PX + MOBILE_TASKBAR_HEIGHT_PX + 16}px)`
                    : isReimaginedDockbar
                      ? `calc(100vh - ${
                          effectiveMenuBarHeight +
                          (taskbarLocation === "left" || taskbarLocation === "right"
                            ? 16
                            : taskbarEdgeOffset) +
                          12
                        }px)`
                      : "calc(100vh - 80px)",
                }}
                className={`pointer-events-auto w-full ${
                  isMobileMode ? "max-w-[396px]" : "max-w-[580px]"
                } rounded-[14px] border-0 outline-none shadow-[0_18px_48px_rgba(0,0,0,0.28)] flex flex-col overflow-hidden select-none text-[#111827] dark:text-white`}
              >
                {/* Top Pill Search Bar (clicking transitions into taskbar Search Menu) */}
                <div
                  className={`${isMobileMode ? "px-3.5 pt-3.5 pb-2" : "px-4 pt-4 pb-2.5"} shrink-0`}
                >
                  <form
                    ref={searchBoxFormRef}
                    id="windows-start-search-box"
                    onClick={handleOpenSearchFromStart}
                    onSubmit={(e) => {
                      e.preventDefault();
                      handleOpenSearchFromStart();
                    }}
                    className="h-[40px] px-4 rounded-full bg-white/90 dark:bg-white/[0.08] border-0 outline-none shadow-[0_1px_4px_rgba(0,0,0,0.06)] flex items-center gap-2.5 cursor-text"
                  >
                    <FluentSearchIcon className="w-[15px] h-[15px] text-black/70 dark:text-white/80 shrink-0" />
                    <input
                      ref={searchInputRef}
                      type="text"
                      readOnly
                      value=""
                      onClick={(e) => {
                        e.stopPropagation();
                        handleOpenSearchFromStart();
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          handleOpenSearchFromStart();
                        }
                      }}
                      placeholder="Type here to search"
                      aria-label="Type here to search"
                      className="flex-1 min-w-0 !bg-transparent text-[13.5px] text-[#111827] dark:text-white placeholder-black/50 dark:placeholder-white/60 !outline-none !border-0 !border-b-0 !shadow-none cursor-text"
                    />
                  </form>
                </div>

                {/* Body */}
                <div
                  className={`flex-1 min-h-0 overflow-y-auto sidebar-scroller ${isMobileMode ? "px-3.5 pb-3" : "px-4 pb-3"} space-y-3`}
                >
                  {/* Card 1: Pinned / All apps */}
                  <section
                    aria-label={showAllApps ? "All apps" : "Pinned"}
                    className="rounded-[12px] bg-white/55 dark:bg-white/[0.05] border-0 outline-none p-3.5 sm:p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-[13.5px] font-semibold text-[#111827] dark:text-white m-0">
                        {showAllApps ? "All apps" : "Pinned"}
                      </h3>
                      {showAllApps && (
                        <div className="flex items-center gap-1.5">
                          <div className="inline-flex rounded-full bg-black/[0.05] dark:bg-white/[0.08] p-0.5">
                            <button
                              type="button"
                              onClick={() => setAllAppsViewMode("az")}
                              aria-pressed={allAppsViewMode === "az"}
                              className={`h-[22px] px-2.5 rounded-full text-[11px] font-medium border-none outline-none cursor-pointer transition-colors ${
                                allAppsViewMode === "az"
                                  ? "bg-white dark:bg-white/[0.18] text-[#111827] dark:text-white shadow-xs"
                                  : "bg-transparent text-black/65 dark:text-white/70"
                              }`}
                            >
                              A–Z
                            </button>
                            <button
                              type="button"
                              onClick={() => setAllAppsViewMode("categories")}
                              aria-pressed={allAppsViewMode === "categories"}
                              className={`h-[22px] px-2.5 rounded-full text-[11px] font-medium border-none outline-none cursor-pointer transition-colors ${
                                allAppsViewMode === "categories"
                                  ? "bg-white dark:bg-white/[0.18] text-[#111827] dark:text-white shadow-xs"
                                  : "bg-transparent text-black/65 dark:text-white/70"
                              }`}
                            >
                              Categories
                            </button>
                          </div>
                          <button
                            type="button"
                            onClick={() => setShowAllApps(false)}
                            className="h-[26px] px-2.5 rounded-full bg-white/85 dark:bg-white/[0.1] hover:bg-white dark:hover:bg-white/[0.16] border-0 outline-none text-[11.5px] font-medium inline-flex items-center gap-1 cursor-pointer transition-colors"
                          >
                            <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Back</span>
                          </button>
                        </div>
                      )}
                    </div>

                    {showAllApps ? (
                      <div className="max-h-[268px] overflow-y-auto sidebar-scroller pr-1">
                        {allAppsViewMode === "az" ? (
                          <div className="flex flex-col gap-0.5">
                            {filteredApps.map((app, index) => {
                              const letter = (app.label.trim().charAt(0) || "#").toUpperCase();
                              const prevLetter =
                                index > 0
                                  ? (
                                      filteredApps[index - 1].label.trim().charAt(0) || "#"
                                    ).toUpperCase()
                                  : null;
                              const showHeader = letter !== prevLetter;
                              return (
                                <React.Fragment key={app.id}>
                                  {showHeader && (
                                    <div
                                      className={`px-2.5 ${index === 0 ? "pt-0.5" : "pt-2"} pb-0.5 text-[11.5px] font-semibold text-[#111827]/75 dark:text-white/75 select-none`}
                                    >
                                      {letter}
                                    </div>
                                  )}
                                  <button
                                    type="button"
                                    draggable
                                    onDragStart={(e) =>
                                      setSodiumDragData(e, {
                                        kind: "app",
                                        appId: app.id,
                                        label: app.label,
                                        route: app.route || "/",
                                        externalUrl: app.externalUrl,
                                      })
                                    }
                                    onClick={() => handleLaunchApp(app)}
                                    onContextMenu={(e) => openAppContextMenu(e, app)}
                                    className="w-full h-[36px] px-2.5 rounded-[8px] flex items-center gap-3 hover:bg-white/75 dark:hover:bg-white/[0.08] active:scale-[0.99] transition-all cursor-pointer text-left border-none bg-transparent"
                                  >
                                    <div className="w-5 h-5 flex items-center justify-center shrink-0">
                                      {app.renderIcon("w-5 h-5")}
                                    </div>
                                    <span className="text-[12.5px] font-normal truncate">
                                      {app.label}
                                    </span>
                                  </button>
                                </React.Fragment>
                              );
                            })}
                          </div>
                        ) : (
                          <div className="flex flex-col gap-0.5">
                            {START_APP_CATEGORIES.map((category) => {
                              const categoryApps = appsByCategory.get(category) ?? [];
                              const isExpanded = Boolean(expandedCategories[category]);
                              return (
                                <div key={category} className="flex flex-col">
                                  <button
                                    type="button"
                                    aria-expanded={isExpanded}
                                    onClick={() => toggleCategory(category)}
                                    className="w-full h-[35px] px-2 rounded-[8px] flex items-center gap-2 hover:bg-white/75 dark:hover:bg-white/[0.08] transition-colors cursor-pointer text-left border-none bg-transparent text-[#111827] dark:text-white"
                                  >
                                    {isExpanded ? (
                                      <ChevronDown className="w-3.5 h-3.5 shrink-0 opacity-75" />
                                    ) : (
                                      <ChevronRight className="w-3.5 h-3.5 shrink-0 opacity-75" />
                                    )}
                                    <span className="text-[13px] font-medium truncate">
                                      {category}
                                    </span>
                                  </button>

                                  {isExpanded && categoryApps.length > 0 && (
                                    <div className="pl-3 py-0.5 grid grid-cols-1 sm:grid-cols-2 gap-0.5">
                                      {categoryApps.map((app) => (
                                        <button
                                          key={`${category}-${app.id}`}
                                          type="button"
                                          draggable={appById.has(app.id)}
                                          onDragStart={(e) => {
                                            if (!appById.has(app.id)) return;
                                            setSodiumDragData(e, {
                                              kind: "app",
                                              appId: app.id,
                                              label: app.label,
                                              route: app.route || "/",
                                              externalUrl: app.externalUrl,
                                            });
                                          }}
                                          onClick={() => handleLaunchApp(app)}
                                          onContextMenu={(e) => {
                                            if (appById.has(app.id)) openAppContextMenu(e, app);
                                          }}
                                          className="w-full h-[34px] px-2.5 rounded-[6px] flex items-center gap-2.5 hover:bg-white/75 dark:hover:bg-white/[0.08] transition-colors cursor-pointer text-left border-none bg-transparent"
                                        >
                                          <div className="w-5 h-5 flex items-center justify-center shrink-0">
                                            {app.renderIcon("w-5 h-5")}
                                          </div>
                                          <span className="text-[12.5px] font-normal truncate">
                                            {app.label}
                                          </span>
                                        </button>
                                      ))}
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="flex flex-col sm:flex-row gap-3 items-stretch">
                        {/* Left: 4-column Pinned Grid */}
                        <div className="flex-1 min-w-0 grid grid-cols-4 gap-y-2 gap-x-1 max-h-[272px] overflow-y-auto sidebar-scroller pr-0.5 content-start">
                          {pinnedEntries.map((entry) => {
                            const entryKey = getEntryKey(entry);
                            const isDragged =
                              dragState?.kind === "pinned" && dragState.entryKey === entryKey;
                            const activeDrop =
                              dropTarget?.entryKey === entryKey ? dropTarget.zone : null;

                            if (entry.type === "folder") {
                              const folderApps = entry.appIds
                                .map((id) => appById.get(id))
                                .filter((a): a is StartMenuAppItem => Boolean(a));

                              return (
                                <div
                                  key={entry.id}
                                  role="button"
                                  tabIndex={0}
                                  draggable
                                  onClick={() => {
                                    if (!dragState) setOpenFolderId(entry.id);
                                  }}
                                  onKeyDown={(e) => {
                                    if (e.key === "Enter" || e.key === " ") {
                                      e.preventDefault();
                                      setOpenFolderId(entry.id);
                                    }
                                  }}
                                  onDragStart={(e) => {
                                    e.dataTransfer.effectAllowed = "copyMove";
                                    e.dataTransfer.setData("text/plain", entryKey);
                                    setSodiumDragData(
                                      e,
                                      {
                                        kind: "folder",
                                        name: entry.name,
                                        startFolderId: entry.id,
                                        appIds: entry.appIds,
                                      },
                                      { preserveTextPlain: true },
                                    );
                                    setDragState({ kind: "pinned", entryKey });
                                  }}
                                  onDragOver={(e) => {
                                    if (!dragState || dragState.kind !== "pinned") return;
                                    if (dragState.entryKey === entryKey) return;
                                    e.preventDefault();
                                    const sourceEntry = pinnedEntries.find(
                                      (p) => getEntryKey(p) === dragState.entryKey,
                                    );
                                    const rect = e.currentTarget.getBoundingClientRect();
                                    const ratio = (e.clientX - rect.left) / Math.max(1, rect.width);
                                    if (
                                      sourceEntry?.type === "app" &&
                                      ratio >= 0.22 &&
                                      ratio <= 0.78
                                    ) {
                                      setDropTarget({ entryKey, zone: "merge" });
                                    } else {
                                      setDropTarget({
                                        entryKey,
                                        zone: ratio < 0.5 ? "before" : "after",
                                      });
                                    }
                                  }}
                                  onDragLeave={(e) => {
                                    if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                                      setDropTarget((prev) =>
                                        prev?.entryKey === entryKey ? null : prev,
                                      );
                                    }
                                  }}
                                  onDrop={(e) => {
                                    e.preventDefault();
                                    const zone =
                                      dropTarget?.entryKey === entryKey ? dropTarget.zone : "merge";
                                    handlePinnedEntryDrop(entry, zone);
                                    setDragState(null);
                                    setDropTarget(null);
                                  }}
                                  onDragEnd={() => {
                                    setDragState(null);
                                    setDropTarget(null);
                                  }}
                                  className={`relative group py-2 px-1 rounded-[8px] flex flex-col items-center justify-center gap-1.5 hover:bg-white/75 dark:hover:bg-white/[0.08] active:scale-95 transition-all cursor-pointer select-none ${
                                    isDragged ? "opacity-40 scale-95" : ""
                                  } ${
                                    activeDrop === "merge"
                                      ? "ring-2 ring-[#0078d4] dark:ring-[#4cc2ff] bg-[#0078d4]/15 dark:bg-[#4cc2ff]/15 scale-[1.04]"
                                      : ""
                                  }`}
                                >
                                  {activeDrop === "before" && (
                                    <span className="absolute left-0 top-2 bottom-2 w-[3px] rounded-full bg-[#0078d4] dark:bg-[#4cc2ff] pointer-events-none" />
                                  )}
                                  {activeDrop === "after" && (
                                    <span className="absolute right-0 top-2 bottom-2 w-[3px] rounded-full bg-[#0078d4] dark:bg-[#4cc2ff] pointer-events-none" />
                                  )}
                                  <div className="w-9 h-9 rounded-[8px] bg-black/[0.07] dark:bg-white/[0.11] border-0 outline-none p-1 grid grid-cols-2 gap-0.5 place-items-center group-hover:scale-105 transition-transform">
                                    {folderApps.slice(0, 4).map((fa) => (
                                      <div
                                        key={fa.id}
                                        className="w-3.5 h-3.5 flex items-center justify-center overflow-hidden"
                                      >
                                        {fa.renderIcon("w-3.5 h-3.5")}
                                      </div>
                                    ))}
                                  </div>
                                  <span className="text-[11px] font-normal text-center leading-tight line-clamp-1 max-w-full">
                                    {entry.name}
                                  </span>
                                </div>
                              );
                            }

                            const app = appById.get(entry.appId);
                            if (!app) return null;

                            return (
                              <div
                                key={app.id}
                                role="button"
                                tabIndex={0}
                                draggable
                                onClick={() => {
                                  if (!dragState) handleLaunchApp(app);
                                }}
                                onContextMenu={(e) => openAppContextMenu(e, app)}
                                onKeyDown={(e) => {
                                  if (e.key === "Enter" || e.key === " ") {
                                    e.preventDefault();
                                    handleLaunchApp(app);
                                  }
                                }}
                                onDragStart={(e) => {
                                  e.dataTransfer.effectAllowed = "copyMove";
                                  e.dataTransfer.setData("text/plain", entryKey);
                                  setSodiumDragData(
                                    e,
                                    {
                                      kind: "app",
                                      appId: app.id,
                                      label: app.label,
                                      route: app.route || "/",
                                      externalUrl: app.externalUrl,
                                    },
                                    { preserveTextPlain: true },
                                  );
                                  setDragState({ kind: "pinned", entryKey });
                                }}
                                onDragOver={(e) => {
                                  if (!dragState || dragState.kind !== "pinned") return;
                                  if (dragState.entryKey === entryKey) return;
                                  e.preventDefault();
                                  const sourceEntry = pinnedEntries.find(
                                    (p) => getEntryKey(p) === dragState.entryKey,
                                  );
                                  const rect = e.currentTarget.getBoundingClientRect();
                                  const ratio = (e.clientX - rect.left) / Math.max(1, rect.width);
                                  if (
                                    sourceEntry?.type === "app" &&
                                    ratio >= 0.24 &&
                                    ratio <= 0.76
                                  ) {
                                    setDropTarget({ entryKey, zone: "merge" });
                                  } else {
                                    setDropTarget({
                                      entryKey,
                                      zone: ratio < 0.5 ? "before" : "after",
                                    });
                                  }
                                }}
                                onDragLeave={(e) => {
                                  if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                                    setDropTarget((prev) =>
                                      prev?.entryKey === entryKey ? null : prev,
                                    );
                                  }
                                }}
                                onDrop={(e) => {
                                  e.preventDefault();
                                  const zone =
                                    dropTarget?.entryKey === entryKey ? dropTarget.zone : "before";
                                  handlePinnedEntryDrop(entry, zone);
                                  setDragState(null);
                                  setDropTarget(null);
                                }}
                                onDragEnd={() => {
                                  setDragState(null);
                                  setDropTarget(null);
                                }}
                                className={`relative group py-2 px-1 rounded-[8px] flex flex-col items-center justify-center gap-1.5 hover:bg-white/75 dark:hover:bg-white/[0.08] active:scale-95 transition-all cursor-pointer select-none ${
                                  isDragged ? "opacity-40 scale-95" : ""
                                } ${
                                  activeDrop === "merge"
                                    ? "ring-2 ring-[#0078d4] dark:ring-[#4cc2ff] bg-[#0078d4]/15 dark:bg-[#4cc2ff]/15 scale-[1.04]"
                                    : ""
                                }`}
                              >
                                {activeDrop === "before" && (
                                  <span className="absolute left-0 top-2 bottom-2 w-[3px] rounded-full bg-[#0078d4] dark:bg-[#4cc2ff] pointer-events-none" />
                                )}
                                {activeDrop === "after" && (
                                  <span className="absolute right-0 top-2 bottom-2 w-[3px] rounded-full bg-[#0078d4] dark:bg-[#4cc2ff] pointer-events-none" />
                                )}
                                <div
                                  className={`w-9 h-9 flex items-center justify-center transition-transform ${
                                    activeDrop === "merge"
                                      ? "scale-90 rounded-[8px] bg-black/[0.08] dark:bg-white/[0.14] p-1"
                                      : "group-hover:scale-105"
                                  }`}
                                >
                                  {app.renderIcon("w-8 h-8")}
                                </div>
                                <span className="text-[11px] font-normal text-center leading-tight line-clamp-1 max-w-full">
                                  {app.label}
                                </span>
                              </div>
                            );
                          })}
                        </div>

                        {/* Right Companion Column: Show all big folder + Featured Watch Card */}
                        <div className="w-[172px] shrink-0 hidden sm:flex flex-col justify-between gap-2.5">
                          <button
                            type="button"
                            onClick={() => setShowAllApps(true)}
                            aria-label="Show all"
                            className="group w-full flex flex-col items-center gap-1.5 bg-transparent border-0 outline-none p-0 cursor-pointer text-left"
                          >
                            <div className="w-full h-[106px] rounded-[10px] bg-white/80 dark:bg-white/[0.08] group-hover:bg-white dark:group-hover:bg-white/[0.13] border-0 outline-none p-3 grid grid-cols-3 gap-2 place-items-center transition-colors shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
                              {companionCollectionApps.map((app) => (
                                <div
                                  key={app.id}
                                  className="w-7 h-7 flex items-center justify-center group-hover:scale-105 transition-transform"
                                >
                                  {app.renderIcon("w-6 h-6")}
                                </div>
                              ))}
                              <span className="text-[11.5px] font-semibold text-black/65 dark:text-white/70 tabular-nums">
                                +{companionExtraAppCount}
                              </span>
                            </div>
                            <span className="text-[11px] font-normal text-center leading-tight text-[#111827] dark:text-white">
                              Show all
                            </span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              if (activeWatchChannel) {
                                onSelectChannel(activeWatchChannel);
                                onLaunchRoute(`/live-tv?channel=${activeWatchChannel.slug}`);
                              } else {
                                onLaunchRoute("/live-tv");
                              }
                              onClose();
                            }}
                            aria-label="Featured Watch"
                            title={activeWatchChannel?.name || "Watch"}
                            data-featured-channel-id={activeWatchChannel?.id || ""}
                            className="group w-full flex flex-col items-center gap-1.5 bg-transparent border-0 outline-none p-0 cursor-pointer text-left"
                          >
                            <div className="w-full h-[106px] rounded-[10px] overflow-hidden relative border-0 outline-none bg-white/75 dark:bg-white/[0.06] group-hover:bg-white dark:group-hover:bg-white/[0.11] transition-colors flex items-center justify-center p-4 shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
                              {activeWatchChannel?.logo ? (
                                <img
                                  src={activeWatchChannel.logo}
                                  alt={activeWatchChannel.name}
                                  className="max-w-[76%] max-h-[76%] w-auto h-auto object-contain group-hover:scale-105 transition-transform duration-200 select-none pointer-events-none"
                                />
                              ) : (
                                <Fluent3DWatchPreviewIcon className="w-9 h-9 group-hover:scale-105 transition-transform duration-200" />
                              )}
                            </div>
                            <span className="text-[11px] font-normal text-center leading-tight text-[#111827] dark:text-white">
                              Watch
                            </span>
                          </button>
                        </div>
                      </div>
                    )}
                  </section>

                  {/* Card 2: For you */}
                  {recentlyOpenedItems.length > 0 && (
                    <section
                      aria-label="For you"
                      className="rounded-[12px] bg-white/55 dark:bg-white/[0.05] border-0 outline-none p-3.5 sm:p-4 space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-[13.5px] font-semibold text-[#111827] dark:text-white m-0">
                          For you
                        </h3>
                        <button
                          type="button"
                          onClick={() => setIsForYouExpanded((prev) => !prev)}
                          className="h-[26px] px-3 rounded-full bg-white/85 dark:bg-white/[0.1] hover:bg-white dark:hover:bg-white/[0.16] border-0 outline-none text-[11.5px] font-medium cursor-pointer transition-colors"
                        >
                          {isForYouExpanded ? "Show less" : "View more"}
                        </button>
                      </div>

                      <div className="grid grid-cols-3 gap-2.5">
                        {recentlyOpenedItems.slice(0, isForYouExpanded ? 6 : 3).map((item) => {
                          const dragPayload: SodiumDragPayload =
                            item.dragPayload ??
                            (item.kind === "folder"
                              ? {
                                  kind: "folder",
                                  name: item.title,
                                  targetDirId: "dir-documents",
                                }
                              : item.kind === "app"
                                ? {
                                    kind: "app",
                                    appId: item.appId,
                                    label: item.title,
                                    route: "/",
                                  }
                                : {
                                    kind: "file",
                                    name: item.title,
                                    fileKind: item.kind,
                                    thumbnailUrl: item.imageUrl,
                                    targetRoute: "/file-explorer",
                                  });

                          return (
                            <button
                              key={item.id}
                              type="button"
                              draggable
                              onDragStart={(e) => setSodiumDragData(e, dragPayload)}
                              onClick={item.onSelect}
                              className="group rounded-[8px] overflow-hidden bg-white/75 dark:bg-white/[0.06] border-0 outline-none hover:bg-white dark:hover:bg-white/[0.11] active:scale-[0.99] transition-all text-left flex flex-col cursor-pointer min-w-0 p-0"
                            >
                              <div className="w-full h-[80px] overflow-hidden">
                                {renderRecentlyOpenedPreview(item)}
                              </div>
                              <div className="px-2 py-1.5 flex items-center gap-2 min-w-0">
                                <div className="w-4 h-4 flex items-center justify-center shrink-0 overflow-hidden">
                                  {renderRecentlyOpenedMiniIcon(item)}
                                </div>
                                <div className="min-w-0 flex-1">
                                  <div className="text-[11.5px] font-medium leading-tight truncate text-[#111827] dark:text-white">
                                    {item.title}
                                  </div>
                                  <div className="text-[10px] leading-tight text-black/55 dark:text-white/60 truncate mt-0.5 tabular-nums">
                                    {item.subtitle}
                                  </div>
                                </div>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </section>
                  )}
                </div>

                {/* Bottom Footer Bar */}
                <footer
                  aria-label="Begin menu footer"
                  className={`relative h-[46px] ${isMobileMode ? "px-4" : "px-5"} shrink-0 bg-black/[0.03] dark:bg-black/20 border-0 outline-none flex items-center justify-between`}
                >
                  {/* User Avatar & Name */}
                  <button
                    type="button"
                    onClick={() => {
                      onLaunchRoute("/auth");
                      onClose();
                    }}
                    aria-label={displayAccountName}
                    title={`${displayAccountName} · ${displayAccountSubtitle}`}
                    className="h-8 pl-1 pr-2.5 rounded-full flex items-center gap-2 hover:bg-black/[0.06] dark:hover:bg-white/[0.08] transition-colors cursor-pointer border-none bg-transparent shrink-0"
                  >
                    <div className="w-6 h-6 rounded-full bg-gradient-to-br from-[#0078d4] to-[#4cc2ff] flex items-center justify-center text-white overflow-hidden shrink-0">
                      {displayAvatar ? (
                        <img
                          src={displayAvatar}
                          alt={displayAccountName}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <User className="w-3.5 h-3.5 text-white" />
                      )}
                    </div>
                    <span className="text-[12px] font-medium text-[#111827] dark:text-white truncate max-w-[160px]">
                      {displayAccountName}
                    </span>
                  </button>

                  {/* Right Actions: Settings, Exit Mobile Mode & Power */}
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        onLaunchRoute("/project-odion");
                        onClose();
                      }}
                      aria-label="Preferences"
                      title="Preferences"
                      className={`${
                        isMobileMode ? "w-9 h-9 rounded-[8px]" : "w-8 h-8 rounded-[6px]"
                      } flex items-center justify-center hover:bg-black/[0.06] dark:hover:bg-white/[0.08] transition-colors cursor-pointer border-none bg-transparent text-[#111827] dark:text-white`}
                    >
                      <SettingsIcon
                        className={
                          isMobileMode
                            ? "w-[20px] h-[20px] text-[#111827] dark:text-white"
                            : "w-[17px] h-[17px] text-[#111827] dark:text-white"
                        }
                      />
                    </button>

                    {isMobileMode && (
                      <button
                        type="button"
                        id="btn-start-exit-mobile-mode"
                        onClick={() => {
                          updateSetting("mobileMode", false);
                          onClose();
                        }}
                        aria-label="Exit Mobile mode"
                        title="Exit Mobile mode"
                        className="w-9 h-9 rounded-[8px] flex items-center justify-center hover:bg-black/[0.06] dark:hover:bg-white/[0.08] active:bg-black/[0.1] dark:active:bg-white/[0.14] transition-colors cursor-pointer border-none bg-transparent text-[#111827] dark:text-white"
                      >
                        <DoorOpen className="w-[20px] h-[20px] text-[#111827] dark:text-white" />
                      </button>
                    )}

                    <div ref={powerMenuRef} className="relative">
                      <button
                        type="button"
                        onClick={() => setIsPowerMenuOpen((prev) => !prev)}
                        aria-label="Power"
                        aria-haspopup="menu"
                        aria-expanded={isPowerMenuOpen}
                        className={`w-8 h-8 rounded-[6px] flex items-center justify-center transition-colors cursor-pointer border-none bg-transparent text-[#111827] dark:text-white ${
                          isPowerMenuOpen
                            ? "bg-black/10 dark:bg-white/15"
                            : "hover:bg-black/[0.06] dark:hover:bg-white/[0.08]"
                        }`}
                      >
                        <Power className="w-[17px] h-[17px] text-[#111827] dark:text-white" />
                      </button>
                    </div>
                  </div>
                </footer>

                {/* Open Start Folder Modal Overlay */}
                <AnimatePresence>
                  {openFolder && (
                    <motion.div
                      initial={!animateDockFlyouts ? false : { opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={!animateDockFlyouts ? { opacity: 0 } : { opacity: 0 }}
                      transition={!animateDockFlyouts ? { duration: 0 } : { duration: 0.16 }}
                      onClick={() => setOpenFolderId(null)}
                      onDragOver={(e) => {
                        if (dragState?.kind === "folder-app") {
                          e.preventDefault();
                        }
                      }}
                      onDrop={(e) => {
                        e.preventDefault();
                        if (dragState?.kind === "folder-app") {
                          handleRemoveAppFromFolder(dragState.folderId, dragState.appId);
                          setDragState(null);
                          setFolderAppDropTarget(null);
                        }
                      }}
                      className="absolute inset-0 z-30 bg-black/25 dark:bg-black/45 backdrop-blur-[4px] flex items-center justify-center p-6"
                    >
                      <motion.div
                        initial={!animateDockFlyouts ? false : { scale: 0.94, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        exit={!animateDockFlyouts ? { opacity: 0 } : { scale: 0.94, opacity: 0 }}
                        transition={
                          !animateDockFlyouts
                            ? { duration: 0 }
                            : { duration: 0.18, ease: [0.22, 1, 0.36, 1] }
                        }
                        onClick={(e) => e.stopPropagation()}
                        onDragOver={(e) => e.stopPropagation()}
                        style={{
                          backgroundColor: isLightMode
                            ? "rgba(246, 248, 252, 0.94)"
                            : "rgba(36, 39, 46, 0.94)",
                          backdropFilter: "blur(36px) saturate(180%)",
                        }}
                        className="w-full max-w-[380px] rounded-[12px] border-0 outline-none p-4 flex flex-col gap-3"
                      >
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            value={openFolder.name}
                            onChange={(e) => handleRenameFolder(openFolder.id, e.target.value)}
                            placeholder="Folder name"
                            className="flex-1 min-w-0 h-8 px-2.5 rounded-[6px] !bg-black/[0.04] dark:!bg-white/[0.07] text-[14px] font-semibold text-[#111827] dark:text-white !outline-none !border-none shadow-none"
                          />
                          <button
                            type="button"
                            onClick={() => handleUngroupFolder(openFolder.id)}
                            title="Ungroup folder"
                            className="h-8 px-2.5 rounded-[6px] text-[11.5px] font-medium bg-black/[0.05] dark:bg-white/[0.08] hover:bg-black/[0.1] dark:hover:bg-white/[0.14] cursor-pointer border-0"
                          >
                            Ungroup
                          </button>
                          <button
                            type="button"
                            onClick={() => setOpenFolderId(null)}
                            aria-label="Close folder"
                            className="w-8 h-8 rounded-[6px] flex items-center justify-center hover:bg-black/[0.07] dark:hover:bg-white/[0.1] cursor-pointer border-0 text-[#111827] dark:text-white"
                          >
                            <X className="w-5 h-5" />
                          </button>
                        </div>

                        <div className="grid grid-cols-4 gap-2 max-h-[260px] overflow-y-auto no-scrollbar">
                          {openFolder.appIds.map((appId) => {
                            const fa = appById.get(appId);
                            if (!fa) return null;
                            const isAppDragged =
                              dragState?.kind === "folder-app" && dragState.appId === appId;
                            const appDropSide =
                              folderAppDropTarget?.appId === appId
                                ? folderAppDropTarget.side
                                : null;

                            return (
                              <div
                                key={fa.id}
                                role="button"
                                tabIndex={0}
                                draggable
                                onClick={() => {
                                  if (!dragState) handleLaunchApp(fa);
                                }}
                                onContextMenu={(e) => openAppContextMenu(e, fa)}
                                onKeyDown={(e) => {
                                  if (e.key === "Enter" || e.key === " ") {
                                    e.preventDefault();
                                    handleLaunchApp(fa);
                                  }
                                }}
                                onDragStart={(e) => {
                                  e.stopPropagation();
                                  e.dataTransfer.effectAllowed = "copyMove";
                                  e.dataTransfer.setData("text/plain", fa.id);
                                  setSodiumDragData(
                                    e,
                                    {
                                      kind: "app",
                                      appId: fa.id,
                                      label: fa.label,
                                      route: fa.route || "/",
                                      externalUrl: fa.externalUrl,
                                    },
                                    { preserveTextPlain: true },
                                  );
                                  setDragState({
                                    kind: "folder-app",
                                    folderId: openFolder.id,
                                    appId: fa.id,
                                  });
                                }}
                                onDragOver={(e) => {
                                  if (dragState?.kind !== "folder-app" || dragState.appId === fa.id)
                                    return;
                                  e.preventDefault();
                                  e.stopPropagation();
                                  const rect = e.currentTarget.getBoundingClientRect();
                                  const side =
                                    e.clientX < rect.left + rect.width / 2 ? "before" : "after";
                                  setFolderAppDropTarget({ appId: fa.id, side });
                                }}
                                onDragLeave={(e) => {
                                  if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                                    setFolderAppDropTarget((prev) =>
                                      prev?.appId === fa.id ? null : prev,
                                    );
                                  }
                                }}
                                onDrop={(e) => {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  if (dragState?.kind === "folder-app") {
                                    const side =
                                      folderAppDropTarget?.appId === fa.id
                                        ? folderAppDropTarget.side
                                        : "before";
                                    handleReorderFolderApp(
                                      openFolder.id,
                                      dragState.appId,
                                      fa.id,
                                      side,
                                    );
                                  }
                                  setDragState(null);
                                  setFolderAppDropTarget(null);
                                }}
                                onDragEnd={() => {
                                  setDragState(null);
                                  setFolderAppDropTarget(null);
                                }}
                                className={`relative group py-2 px-1 rounded-[6px] flex flex-col items-center justify-center gap-1.5 hover:bg-black/[0.06] dark:hover:bg-white/[0.08] cursor-pointer select-none ${
                                  isAppDragged ? "opacity-40" : ""
                                }`}
                              >
                                {appDropSide === "before" && (
                                  <span className="absolute left-0 top-2 bottom-2 w-[3px] rounded-full bg-[#0078d4] dark:bg-[#4cc2ff] pointer-events-none" />
                                )}
                                {appDropSide === "after" && (
                                  <span className="absolute right-0 top-2 bottom-2 w-[3px] rounded-full bg-[#0078d4] dark:bg-[#4cc2ff] pointer-events-none" />
                                )}
                                <div className="w-8 h-8 flex items-center justify-center">
                                  {fa.renderIcon("w-7 h-7")}
                                </div>
                                <span className="text-[11px] text-center leading-tight line-clamp-1 max-w-full">
                                  {fa.label}
                                </span>
                              </div>
                            );
                          })}
                        </div>

                        <div className="text-[11px] text-center text-black/50 dark:text-white/50">
                          Drag an app outside this box to move it back to Pinned
                        </div>
                      </motion.div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </motion.div>
          )}
        </AnimatePresence>,
        document.body,
      )}

      <AnimatePresence>
        {appContextMenu &&
          (() => {
            const { app } = appContextMenu;
            const isOnStart = !startUnpinned.includes(app.id);
            const isOnTaskbar = app.route ? isRoutePinnedToTaskbar(taskbarPins, app.route) : false;
            return (
              <WindowsContextMenu
                key={`start-app-ctx-${app.id}-${appContextMenu.x}-${appContextMenu.y}`}
                x={appContextMenu.x}
                y={appContextMenu.y}
                ariaLabel={`${app.label} actions`}
                onClose={() => setAppContextMenu(null)}
                items={[
                  {
                    id: "start-app-open",
                    label: "Open",
                    icon: <ExternalLink className="w-4 h-4" />,
                    onSelect: () => handleLaunchApp(app),
                  },
                  { id: "start-app-div", divider: true },
                  {
                    id: "start-app-start-pin",
                    label: isOnStart ? "Unpin from Begin" : "Pin to Begin",
                    icon: isOnStart ? <PinOff className="w-4 h-4" /> : <Pin className="w-4 h-4" />,
                    onSelect: () =>
                      isOnStart ? pinActions.unpinFromStart(app.id) : pinActions.pinToStart(app.id),
                  },
                  ...(app.route
                    ? [
                        {
                          id: "start-app-taskbar-pin",
                          label: isOnTaskbar ? "Unpin from Dockbar" : "Pin to Dockbar",
                          icon: isOnTaskbar ? (
                            <PinOff className="w-4 h-4" />
                          ) : (
                            <Pin className="w-4 h-4" />
                          ),
                          onSelect: () =>
                            isOnTaskbar
                              ? pinActions.unpinFromTaskbar(app.route)
                              : pinActions.pinToTaskbar(app.route, app.label),
                        },
                      ]
                    : []),
                ]}
              />
            );
          })()}
      </AnimatePresence>

      <AnimatePresence>
        {startContextMenu && (
          <WindowsContextMenu
            key={`start-ctx-${startContextMenu.x}-${startContextMenu.y}`}
            x={startContextMenu.x}
            y={startContextMenu.y}
            ariaLabel="Begin menu actions"
            onClose={() => setStartContextMenu(null)}
            items={[
              {
                id: "start-toggle-all",
                label: showAllApps ? "Back to Pinned" : "All apps",
                icon: <LayoutGrid className="w-4 h-4" />,
                onSelect: () => setShowAllApps((prev) => !prev),
              },
              {
                id: "start-focus-search",
                label: "Search Begin",
                icon: <Search className="w-4 h-4" />,
                onSelect: handleOpenSearchFromStart,
              },
              {
                id: "start-reset-layout",
                label: "Reset Pinned layout",
                icon: <FolderOpen className="w-4 h-4" />,
                onSelect: resetStartLayout,
              },
              { id: "start-div-1", divider: true },
              {
                id: "start-theme",
                label: isLightMode ? "Switch to Night mode" : "Switch to Day mode",
                icon: isLightMode ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />,
                onSelect: () => updateSetting("theme", isLightMode ? "dark" : "light"),
              },
              {
                id: "start-settings",
                label: "Start settings",
                icon: <SettingsIcon className="w-4 h-4" />,
                onSelect: () => {
                  onLaunchRoute("/project-odion");
                  onClose();
                },
              },
              ...(onRestartOobe
                ? [
                    {
                      id: "start-oobe",
                      label: "Launch OOBE Setup",
                      icon: <Sparkles className="w-4 h-4" />,
                      onSelect: () => {
                        onClose();
                        onRestartOobe();
                      },
                    },
                  ]
                : []),
            ]}
          />
        )}
      </AnimatePresence>

      {typeof document !== "undefined" &&
        createPortal(
          <AnimatePresence>
            {isPowerMenuOpen && powerMenuPos && (
              <div
                ref={powerMenuPanelRef}
                data-windows-context-menu="true"
                style={{
                  position: "fixed",
                  top: powerMenuPos.top,
                  bottom: powerMenuPos.bottom,
                  right: powerMenuPos.right,
                  zIndex: 2147483647,
                }}
                className="fluent-context-menu-wrapper pointer-events-auto"
                onMouseDown={(e) => e.stopPropagation()}
                onClick={(e) => e.stopPropagation()}
              >
                <motion.div
                  {...(!animateContextualMenus
                    ? {
                        initial: { opacity: 1 },
                        animate: { opacity: 1 },
                        exit: { opacity: 0, transition: { duration: 0 } },
                      }
                    : powerMenuPos.opensUpward
                      ? contextMenuUpMotionProps
                      : contextMenuMotionProps)}
                  role="menu"
                  aria-label="Power"
                  style={flyoutPanelStyle}
                  className={`w-[228px] p-1.5 ${flyoutPanelClassName} fluent-context-menu shadow-none`}
                >
                  <div className="w-full flex flex-col space-y-0.5">
                    {onLockScreen && (
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setIsPowerMenuOpen(false);
                          onClose();
                          onLockScreen();
                        }}
                        className="w-full h-[36px] px-3 rounded-[6px] flex items-center gap-3 text-[13px] font-medium text-left outline-none transition-colors cursor-pointer hover:bg-black/[0.05] dark:hover:bg-white/[0.08] focus-visible:bg-black/[0.05] dark:focus-visible:bg-white/[0.08] active:bg-black/[0.08] dark:active:bg-white/[0.12] border-none"
                      >
                        <span className="w-5 h-5 shrink-0 flex items-center justify-center text-black dark:text-white [&_svg]:w-5 [&_svg]:h-5">
                          <Lock className="w-5 h-5" />
                        </span>
                        <span className="truncate flex-1">Lock session</span>
                      </button>
                    )}

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setIsPowerMenuOpen(false);
                        onClose();
                        if (onRestartSystem) {
                          onRestartSystem();
                        } else {
                          window.location.reload();
                        }
                      }}
                      className="w-full h-[36px] px-3 rounded-[6px] flex items-center gap-3 text-[13px] font-medium text-left outline-none transition-colors cursor-pointer hover:bg-black/[0.05] dark:hover:bg-white/[0.08] focus-visible:bg-black/[0.05] dark:focus-visible:bg-white/[0.08] active:bg-black/[0.08] dark:active:bg-white/[0.12] border-none"
                    >
                      <span className="w-5 h-5 shrink-0 flex items-center justify-center text-black dark:text-white [&_svg]:w-5 [&_svg]:h-5">
                        <RotateCcw className="w-5 h-5" />
                      </span>
                      <span className="truncate flex-1">Restart session</span>
                    </button>

                    {onShutdownSystem && (
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setIsPowerMenuOpen(false);
                          onClose();
                          onShutdownSystem();
                        }}
                        className="w-full h-[36px] px-3 rounded-[6px] flex items-center gap-3 text-[13px] font-medium text-left outline-none transition-colors cursor-pointer hover:bg-black/[0.05] dark:hover:bg-white/[0.08] focus-visible:bg-black/[0.05] dark:focus-visible:bg-white/[0.08] active:bg-black/[0.08] dark:active:bg-white/[0.12] border-none"
                      >
                        <span className="w-5 h-5 shrink-0 flex items-center justify-center text-black dark:text-white [&_svg]:w-5 [&_svg]:h-5">
                          <Power className="w-5 h-5" />
                        </span>
                        <span className="truncate flex-1">Shut down</span>
                      </button>
                    )}
                  </div>
                </motion.div>
              </div>
            )}
          </AnimatePresence>,
          document.body,
        )}
    </>
  );
};
