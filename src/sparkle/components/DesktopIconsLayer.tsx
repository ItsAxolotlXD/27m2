import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence } from "motion/react";
import {
  Check,
  Code2,
  Download,
  Edit3,
  ExternalLink,
  FileArchive,
  FileCode2,
  FileSpreadsheet,
  FileText,
  Film,
  FolderOpen,
  Info,
  Monitor,
  Music,
  Pin,
  PinOff,
  Presentation,
  RotateCcw,
  Settings,
  StickyNote,
  Trash2,
  Tv,
  Upload,
  X,
} from "@/sparkle/components/FluentRegularIcons";
import { MacOSDirectCommandIcon } from "./MacOSFramedIcons";
import {
  Fluent3DCalculatorIcon,
  Fluent3DCameraIcon,
  Fluent3DClockIcon,
  Fluent3DCraftmineIcon,
  Fluent3DDiscordIcon,
  Fluent3DDrawsIcon,
  Fluent3DFeedbackIcon,
  Fluent3DFileExplorerIcon,
  Fluent3DGalleryIcon,
  Fluent3DHomeIcon,
  Fluent3DHtmlWriterIcon,
  Fluent3DNotepadIcon,
  Fluent3DNotesIcon,
  Fluent3DPhotosIcon,
  Fluent3DPhotopeaIcon,
  Fluent3DProjectOdionIcon,
  Fluent3DScreenbugIcon,
  Fluent3DScreensightIcon,
  Fluent3DSearchIcon,
  Fluent3DSodverIcon,
  Fluent3DSoundMemosIcon,
  Fluent3DTaskManagerIcon,
  Fluent3DUpdatesIcon,
  Fluent3DWatchIcon,
  Fluent3DWeatherIcon,
  Fluent3DWinUI3Icon,
} from "./Fluent3DIcons";
import { MacOSFolderGraphic } from "./MacOSFramedIcons";
import { WindowsContextMenu, type WindowsContextMenuItem } from "./WindowsContextMenu";
import {
  addSodiumPayloadToDesktop,
  computeDesktopLayout,
  DESKTOP_ICONS_UPDATED_EVENT,
  emptyRecycleTrash,
  getGridBounds,
  gridCellToPixel,
  importDeviceDropToDesktop,
  loadDesktopIcons,
  loadRecycleTrash,
  moveDesktopIcon,
  moveDesktopIconToTrash,
  moveIconIntoDesktopFolder,
  pinWidgetToDesktop,
  pixelToGridCell,
  RECYCLE_TRASH_KEY,
  RECYCLE_TRASH_UPDATED_EVENT,
  renameDesktopIcon,
  restoreAllRecycleTrash,
  snapAllDesktopIconsToGrid,
  type DesktopIconItem,
  type DesktopSortBy,
  type DesktopViewSize,
  type RecycleTrashItem,
} from "../services/desktopStore";
import {
  getSodiumDragData,
  hasExternalDeviceFiles,
  hasSodiumDragType,
  resolveBlobUrl,
  setSodiumDragData,
} from "../utils/sodiumDragData";
import { isRoutePinnedToTaskbar, pinActions, usePinState } from "../services/pinStore";
import { useNotes } from "../context/NotesContext";
import { useSettings } from "../hooks/useSettings";
import { START_APPS, type StartAppDef } from "../data/startApps";
import { START_APP_ICONS, getStartAppIdForRoute } from "./StartAppIcons";
import { isAppUninstalled, useUninstalledAppIds } from "../services/appInstallStore";
import { FluentHomeIcon } from "./FluentIcons";
import { showAppToast } from "../utils/toast";
import {
  dispatchOpenInPhotos,
  dispatchOpenInSlateboard,
  getFileExtension,
  isPhotosAssociatedFile,
  isSlateboardAssociatedFile,
} from "../utils/fileAssociations";
import {
  FOLDER_COLOR_PRESETS,
  resolveFolderPalette,
  setFolderColor,
  useFolderColors,
} from "../utils/folderColors";
import type { Channel } from "../types";

interface DesktopIconsLayerProps {
  viewSize: DesktopViewSize;
  sortBy: DesktopSortBy;
  autoArrange: boolean;
  snapToGrid: boolean;
  taskbarLocation: string;
  taskbarThickness: number;
  isTaskbarFloating: boolean;
  onLaunchRoute: (route: string, state?: Record<string, unknown>) => void;
  onSelectChannel?: (channel: Channel) => void;
  channels?: Channel[];
  onClearMenus?: () => void;
}

const ORIGINAL_APP_ICON_IDS = new Set([
  "app-flower",
  "app-calculator",
  "app-notes",
  "app-sodver",
  "app-feedback",
  "app-watch",
  "app-weather",
  "app-task-manager",
  "app-sound-memos",
  "app-notepad",
  "app-photos",
  "app-html-writer",
  "app-project-odion",
]);

function renderAppIcon(item: DesktopIconItem, _sizePx: number) {
  const cls = "w-full h-full";
  const r = (item.route || "").toLowerCase();
  const id = (item.appId || "").toLowerCase();
  if (ORIGINAL_APP_ICON_IDS.has(id) && START_APP_ICONS[id]) return START_APP_ICONS[id](cls);

  if (
    id === "app-flower" ||
    id === "app-file-explorer" ||
    r.startsWith("/flower") ||
    r.startsWith("/file-explorer") ||
    r.startsWith("/searcher")
  ) {
    return START_APP_ICONS["app-flower"](cls);
  }
  if (id === "app-home" || r === "/" || r === "/home") {
    return <Fluent3DHomeIcon className={cls} />;
  }
  if (
    id === "app-watch" ||
    r.startsWith("/live-tv") ||
    r.startsWith("/channels") ||
    r.startsWith("/favorites")
  ) {
    return <Fluent3DWatchIcon className={cls} />;
  }
  if (id === "app-photos" || r.startsWith("/photos")) {
    return <Fluent3DPhotosIcon className={cls} />;
  }
  if (id === "app-gallery" || r.startsWith("/gallery")) {
    return <Fluent3DGalleryIcon className={cls} />;
  }
  if (id === "app-notes" || r.startsWith("/notes") || r.startsWith("/write")) {
    return <Fluent3DNotesIcon className={cls} />;
  }
  if (id === "app-draws" || r.startsWith("/draws")) {
    return <Fluent3DDrawsIcon className={cls} />;
  }
  if (id === "app-screenbox" || r.startsWith("/screenbox") || r.startsWith("/vlc")) {
    return <Fluent3DScreenbugIcon className={cls} />;
  }
  if (id === "app-camera" || r.startsWith("/camera")) {
    return <Fluent3DCameraIcon className={cls} />;
  }
  if (id === "app-calculator" || r.startsWith("/calculator")) {
    return <Fluent3DCalculatorIcon className={cls} />;
  }
  if (id === "app-weather" || r.startsWith("/weather")) {
    return <Fluent3DWeatherIcon className={cls} />;
  }
  if (id === "app-clock" || r.startsWith("/clock")) {
    return <Fluent3DClockIcon className={cls} />;
  }
  if (id === "app-sound-memos" || r.startsWith("/sound-memos")) {
    return <Fluent3DSoundMemosIcon className={cls} />;
  }
  if (id === "app-screensight" || r.startsWith("/screensight")) {
    return <Fluent3DScreensightIcon className={cls} />;
  }
  if (
    id === "app-activity-monitor" ||
    id === "app-task-manager" ||
    r.startsWith("/activity-monitor") ||
    r.startsWith("/task-manager")
  ) {
    return <Fluent3DTaskManagerIcon className={cls} />;
  }
  if (
    id === "app-console-direct" ||
    r.startsWith("/console-direct") ||
    r.startsWith("/direct-command") ||
    r.startsWith("/terminal") ||
    r.startsWith("/cmd")
  ) {
    return <MacOSDirectCommandIcon className={cls} />;
  }
  if (id === "app-craftmine" || r.startsWith("/craftmine")) {
    return <Fluent3DCraftmineIcon className={cls} />;
  }
  if (id === "app-photopea" || r.startsWith("/photopea")) {
    return <Fluent3DPhotopeaIcon className={cls} />;
  }
  if (id === "app-vtvgo" || r.startsWith("/vtvgo")) {
    return (
      <img
        src="/assets/vtvgo-icon.png"
        alt="VTVgo"
        className={`${cls} rounded-[22%] object-cover shrink-0`}
        draggable={false}
      />
    );
  }
  if (id === "app-wikipedia" || r.startsWith("/wikipedia")) {
    return (
      <img
        src="/assets/wikipedia-icon.png"
        alt="Wikipedia"
        className={`${cls} rounded-[22%] bg-white object-cover shrink-0 ring-1 ring-black/10`}
        draggable={false}
      />
    );
  }
  if (id === "app-notepad" || r.startsWith("/notepad")) {
    return <Fluent3DNotepadIcon className={cls} />;
  }
  if (id === "app-html-writer" || r.startsWith("/html-writer")) {
    return <Fluent3DHtmlWriterIcon className={cls} />;
  }
  if (
    id === "app-project-odion" ||
    r.startsWith("/project-odion") ||
    r.startsWith("/pc-settings") ||
    r.startsWith("/settings")
  ) {
    return <Fluent3DProjectOdionIcon className={cls} />;
  }
  if (id === "app-search" || r.startsWith("/search")) {
    return <Fluent3DSearchIcon className={cls} />;
  }
  if (id === "app-discord" || item.externalUrl?.includes("discord")) {
    return <Fluent3DDiscordIcon className={cls} />;
  }
  if (id === "app-insider" || r.startsWith("/test")) {
    return <Fluent3DUpdatesIcon className={cls} />;
  }
  if (id === "app-winui3" || r.startsWith("/winui-3") || r.startsWith("/winui")) {
    return <Fluent3DWinUI3Icon className={cls} />;
  }
  if (id === "app-feedback" || r.startsWith("/feedback")) {
    return <Fluent3DFeedbackIcon className={cls} />;
  }
  if (id === "app-sodver" || r.startsWith("/sodver")) {
    return <Fluent3DSodverIcon className={cls} />;
  }

  return <Fluent3DSodverIcon className={cls} />;
}

const Win11FolderGraphic: React.FC<{ sizePx: number; folderColor?: string }> = ({
  sizePx,
  folderColor,
}) => {
  const uid = React.useId().replace(/:/g, "");
  const palette = resolveFolderPalette(folderColor, "win11");
  const backId = `desk_win11_folder_back_${uid}`;
  const frontId = `desk_win11_folder_front_${uid}`;
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      style={{ width: sizePx, height: sizePx }}
      className="fluent-3d-icon fluent-3d-app-icon shrink-0 drop-shadow-[0_2px_4px_rgba(0,0,0,0.3)] select-none pointer-events-none"
    >
      <defs>
        <linearGradient id={backId} x1="6" y1="9" x2="42" y2="38" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={palette.backStart} />
          <stop offset="100%" stopColor={palette.backEnd} />
        </linearGradient>
        <linearGradient id={frontId} x1="4" y1="15" x2="44" y2="41" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={palette.frontStart} />
          <stop offset="50%" stopColor={palette.frontMid} />
          <stop offset="100%" stopColor={palette.frontEnd} />
        </linearGradient>
      </defs>
      <path
        d="M5 12.5C5 10.2909 6.79086 8.5 9 8.5H17.8C19.1 8.5 20.3 9.1 21.1 10.1L23.2 12.8C23.7 13.4 24.4 13.8 25.2 13.8H39C41.2091 13.8 43 15.5909 43 17.8V35.5C43 37.7091 41.2091 39.5 39 39.5H9C6.79086 39.5 5 37.7091 5 35.5V12.5Z"
        fill={`url(#${backId})`}
      />
      <rect x="8" y="13" width="32" height="5" rx="1.5" fill="#FFFFFF" fillOpacity="0.9" />
      <path
        d="M4 18.5C4 16.567 5.567 15 7.5 15H40.5C42.433 15 44 16.567 44 18.5V36C44 38.2091 42.2091 40 40 40H8C5.79086 40 4 38.2091 4 36V18.5Z"
        fill={`url(#${frontId})`}
      />
      <path
        d="M6.5 16H41.5"
        stroke={palette.highlight}
        strokeWidth="1.2"
        strokeLinecap="round"
        opacity="0.75"
      />
    </svg>
  );
};

const Win11ComputerGraphic: React.FC<{ sizePx: number }> = ({ sizePx }) => (
  <svg
    viewBox="0 0 48 48"
    fill="none"
    data-desktop-system-icon="true"
    style={{ width: sizePx, height: sizePx }}
    className="fluent-3d-icon fluent-3d-app-icon shrink-0 drop-shadow-[0_2px_5px_rgba(0,0,0,0.35)] select-none pointer-events-none"
  >
    <defs>
      <linearGradient
        id="desk_pc_screen"
        x1="6"
        y1="7"
        x2="42"
        y2="33"
        gradientUnits="userSpaceOnUse"
      >
        <stop offset="0%" stopColor="#60CDFF" />
        <stop offset="55%" stopColor="#0078D4" />
        <stop offset="100%" stopColor="#004E8C" />
      </linearGradient>
      <linearGradient
        id="desk_pc_frame"
        x1="4"
        y1="6"
        x2="44"
        y2="35"
        gradientUnits="userSpaceOnUse"
      >
        <stop offset="0%" stopColor="#334155" />
        <stop offset="100%" stopColor="#0F172A" />
      </linearGradient>
    </defs>
    <path
      d="M19 34H29V39.5H33.5C34.3 39.5 35 40.2 35 41C35 41.8 34.3 42.5 33.5 42.5H14.5C13.7 42.5 13 41.8 13 41C13 40.2 13.7 39.5 14.5 39.5H19V34Z"
      fill="#94A3B8"
    />
    <rect x="4" y="6" width="40" height="28.5" rx="4" fill="url(#desk_pc_frame)" />
    <rect x="6.5" y="8.5" width="35" height="23.5" rx="2.2" fill="url(#desk_pc_screen)" />
    <path
      d="M8.5 29.5C13.5 22.5 19.5 22.5 24.5 27.2C28.5 31 33.5 27 39.5 20.5V30.5C39.5 31.3 38.8 32 38 32H10C9.2 32 8.5 31.3 8.5 30.5V29.5Z"
      fill="#BAE6FD"
      opacity="0.48"
    />
  </svg>
);

const Win11RecycleTrashGraphic: React.FC<{ sizePx: number; isEmpty: boolean }> = ({
  sizePx,
  isEmpty,
}) => (
  <svg
    viewBox="0 0 48 48"
    fill="none"
    data-desktop-system-icon="true"
    style={{ width: sizePx, height: sizePx }}
    className="fluent-3d-icon fluent-3d-app-icon shrink-0 drop-shadow-[0_2px_5px_rgba(0,0,0,0.35)] select-none pointer-events-none"
  >
    <defs>
      <linearGradient
        id="desk_trash_rim"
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
        id="desk_trash_body"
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
    {!isEmpty && (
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
      fill="url(#desk_trash_body)"
      stroke="#94A3B8"
      strokeWidth="1.2"
    />
    <ellipse
      cx="24"
      cy="13"
      rx="14.5"
      ry="3.4"
      fill="url(#desk_trash_rim)"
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
);

function formatBytes(bytes?: number): string {
  if (!bytes || bytes <= 0) return "Shortcut";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

export const DesktopIconsLayer: React.FC<DesktopIconsLayerProps> = ({
  viewSize,
  sortBy,
  autoArrange,
  snapToGrid,
  onLaunchRoute,
  onSelectChannel,
  channels = [],
  onClearMenus,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const mobileScrollerRef = useRef<HTMLDivElement>(null);
  const mobileSwipeRef = useRef<{
    pointerId: number;
    startX: number;
    startScrollLeft: number;
    moved: boolean;
  } | null>(null);
  const suppressMobileTapRef = useRef(false);
  const wheelCooldownRef = useRef(0);
  const { settings } = useSettings();
  const isMobileMode = Boolean(settings.windowsMode && settings.mobileMode);
  const pinState = usePinState();
  const uninstalledAppIds = useUninstalledAppIds();
  const { setActiveNoteId } = useNotes();
  const folderColors = useFolderColors();

  const [icons, setIcons] = useState<DesktopIconItem[]>(() => loadDesktopIcons());
  const [recycleTrash, setRecycleTrash] = useState<RecycleTrashItem[]>(() => loadRecycleTrash());
  const [resolvedUrls, setResolvedUrls] = useState<Record<string, string>>({});
  const [workspaceSize, setWorkspaceSize] = useState<{ width: number; height: number }>({
    width: typeof window !== "undefined" ? window.innerWidth : 1280,
    height: typeof window !== "undefined" ? window.innerHeight - 64 : 720,
  });

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [marqueeBox, setMarqueeBox] = useState<{
    x: number;
    y: number;
    width: number;
    height: number;
  } | null>(null);
  const marqueeActiveRef = useRef(false);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState("");
  const [iconContextMenu, setIconContextMenu] = useState<{
    x: number;
    y: number;
    item: DesktopIconItem;
  } | null>(null);
  const [activeMobilePage, setActiveMobilePage] = useState(0);
  const [mobileAppContextMenu, setMobileAppContextMenu] = useState<{
    x: number;
    y: number;
    app: StartAppDef & { label: string };
  } | null>(null);

  const [dragHighlightCell, setDragHighlightCell] = useState<{ col: number; row: number } | null>(
    null,
  );
  const [dragTargetFolderId, setDragTargetFolderId] = useState<string | null>(null);
  const [isExternalDragHover, setIsExternalDragHover] = useState(false);

  const [previewFile, setPreviewFile] = useState<{
    item: DesktopIconItem;
    mediaUrl?: string | undefined;
  } | null>(null);

  // Sync icon list and Recycle Trash with external updates
  useEffect(() => {
    const syncIcons = () => setIcons(loadDesktopIcons());
    const syncTrash = () => setRecycleTrash(loadRecycleTrash());
    const onStorage = (e: StorageEvent) => {
      if (!e.key || e.key === "sodium_desktop_icons_v1") {
        syncIcons();
      }
      if (!e.key || e.key === RECYCLE_TRASH_KEY) {
        syncTrash();
      }
    };
    const onRequestRename = (ev: Event) => {
      const detail = (ev as CustomEvent<{ id?: string }>).detail;
      if (!detail?.id) return;
      const latest = loadDesktopIcons();
      setIcons(latest);
      const target = latest.find((it) => it.id === detail.id);
      if (target) {
        setSelectedIds([target.id]);
        setRenamingId(target.id);
        setRenameDraft(target.name);
      }
    };
    window.addEventListener(DESKTOP_ICONS_UPDATED_EVENT, syncIcons);
    window.addEventListener(RECYCLE_TRASH_UPDATED_EVENT, syncTrash);
    window.addEventListener("sparkle:desktop-refresh", syncIcons);
    window.addEventListener("sparkle:desktop-refresh", syncTrash);
    window.addEventListener("sodium:rename-desktop-icon", onRequestRename);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener(DESKTOP_ICONS_UPDATED_EVENT, syncIcons);
      window.removeEventListener(RECYCLE_TRASH_UPDATED_EVENT, syncTrash);
      window.removeEventListener("sparkle:desktop-refresh", syncIcons);
      window.removeEventListener("sparkle:desktop-refresh", syncTrash);
      window.removeEventListener("sodium:rename-desktop-icon", onRequestRename);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  // Measure workspace dimensions dynamically
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const measure = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 40 && rect.height > 40) {
        setWorkspaceSize({ width: rect.width, height: rect.height });
      }
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Resolve persisted IndexedDB blobs for dropped media files
  useEffect(() => {
    let active = true;
    const needed = icons.filter((it) => it.blobId && !resolvedUrls[it.id]);
    if (needed.length === 0) return;

    Promise.all(
      needed.map(async (it) => {
        const url = await resolveBlobUrl(it.blobId, it.mediaUrl || it.thumbnailUrl);
        return { id: it.id, url };
      }),
    )
      .then((results) => {
        if (!active) return;
        const updates: Record<string, string> = {};
        for (const res of results) {
          if (res.url) updates[res.id] = res.url;
        }
        if (Object.keys(updates).length > 0) {
          setResolvedUrls((prev) => ({ ...prev, ...updates }));
        }
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [icons, resolvedUrls]);

  // Snap icons to grid automatically whenever user turns "Arrange icons to grid" ON
  const prevSnapRef = useRef(snapToGrid);
  useEffect(() => {
    if (!prevSnapRef.current && snapToGrid && !autoArrange) {
      const snapped = snapAllDesktopIconsToGrid({
        workspaceWidth: workspaceSize.width,
        workspaceHeight: workspaceSize.height,
        viewSize,
        sortBy,
        autoArrange,
        snapToGrid,
      });
      setIcons(snapped);
    }
    prevSnapRef.current = snapToGrid;
  }, [snapToGrid, autoArrange, workspaceSize.width, workspaceSize.height, viewSize, sortBy]);

  const layoutConfig = useMemo(
    () => ({
      workspaceWidth: workspaceSize.width,
      workspaceHeight: workspaceSize.height,
      viewSize,
      sortBy,
      autoArrange,
      snapToGrid,
    }),
    [workspaceSize.width, workspaceSize.height, viewSize, sortBy, autoArrange, snapToGrid],
  );

  const visibleDesktopIcons = useMemo(
    () =>
      icons.filter((it) => {
        if (it.kind !== "app") return true;
        const appId = it.appId || (it.route ? getStartAppIdForRoute(it.route) : "");
        return !appId || !isAppUninstalled(appId, uninstalledAppIds);
      }),
    [icons, uninstalledAppIds],
  );

  const positionedIcons = useMemo(
    () => computeDesktopLayout(visibleDesktopIcons, layoutConfig),
    [visibleDesktopIcons, layoutConfig],
  );

  const { metrics } = useMemo(
    () => getGridBounds(workspaceSize.width, workspaceSize.height, viewSize),
    [workspaceSize.width, workspaceSize.height, viewSize],
  );

  const openDesktopItem = useCallback(
    async (item: DesktopIconItem) => {
      onClearMenus?.();
      const liveUrl =
        resolvedUrls[item.id] ||
        (item.blobId
          ? await resolveBlobUrl(item.blobId, item.mediaUrl || item.thumbnailUrl)
          : undefined) ||
        item.mediaUrl ||
        item.thumbnailUrl;

      if (item.kind === "app") {
        if (item.externalUrl) {
          showAppToast(`Visit community link: ${item.externalUrl}`, { appName: item.name });
          return;
        }
        if (item.route) {
          onLaunchRoute(item.route, item.routeState);
        }
        return;
      }

      if (item.kind === "setting") {
        onLaunchRoute(item.route || "/project-odion", item.routeState);
        return;
      }

      if (item.kind === "system-computer") {
        window.dispatchEvent(
          new CustomEvent("sodium:open-explorer-dir", { detail: { targetDirId: "dir-this-pc" } }),
        );
        onLaunchRoute("/flower", { targetDirId: "dir-this-pc" });
        return;
      }

      if (item.kind === "system-recycle-trash") {
        window.dispatchEvent(
          new CustomEvent("sodium:open-explorer-dir", {
            detail: { targetDirId: "dir-recycle-trash" },
          }),
        );
        onLaunchRoute("/flower", { targetDirId: "dir-recycle-trash" });
        return;
      }

      if (item.kind === "folder") {
        if (item.galleryFolderId) {
          onLaunchRoute("/photos");
          return;
        }
        const targetDirId = item.targetDirId || "dir-desktop";
        window.dispatchEvent(
          new CustomEvent("sodium:open-explorer-dir", { detail: { targetDirId } }),
        );
        onLaunchRoute("/flower", { targetDirId });
        return;
      }

      if (item.kind === "channel") {
        const found = channels.find((c) => c.id === item.channelId || c.slug === item.slug);
        if (found && onSelectChannel) onSelectChannel(found);
        onLaunchRoute(`/live-tv?channel=${item.slug || ""}`);
        return;
      }

      if (item.kind === "note") {
        if (item.noteId) setActiveNoteId(item.noteId);
        onLaunchRoute("/notepad", { noteId: item.noteId });
        return;
      }

      // File handling
      const extLower = getFileExtension(item.name, item.fileExtension);
      if (
        item.fileKind === "html" ||
        extLower === "html" ||
        extLower === "htm" ||
        item.linkedSource === "html-writer"
      ) {
        let docId = item.linkedId || "";
        try {
          const raw = localStorage.getItem("sparkle_html_writer_files_v1");
          const list = raw
            ? (JSON.parse(raw) as Array<{
                id: string;
                name: string;
                content: string;
                updatedAt: number;
              }>)
            : [];
          if (!docId || !list.some((d) => d.id === docId)) {
            docId = `html-desk-${Date.now()}`;
            const next = [
              {
                id: docId,
                name: item.name,
                content: item.textContent || "",
                updatedAt: Date.now(),
              },
              ...(Array.isArray(list) ? list : []),
            ];
            localStorage.setItem("sparkle_html_writer_files_v1", JSON.stringify(next));
          }
          localStorage.setItem("sparkle_html_writer_active_id_v1", docId);
          window.dispatchEvent(new CustomEvent("sodium:open-html-doc", { detail: { docId } }));
        } catch {
          // ignore
        }
        onLaunchRoute("/html-writer", { htmlDocId: docId });
        return;
      }

      if (
        isSlateboardAssociatedFile(item.name, item.fileExtension) ||
        item.fileKind === "text" ||
        item.fileKind === "code" ||
        item.linkedSource === "notepad" ||
        [
          "txt",
          "doc",
          "docx",
          "md",
          "markdown",
          "json",
          "css",
          "js",
          "ts",
          "tsx",
          "jsx",
          "py",
          "log",
          "csv",
          "xml",
          "yml",
          "yaml",
          "sql",
        ].includes(extLower)
      ) {
        dispatchOpenInSlateboard({
          id: item.explorerEntryId || item.id,
          parentId: "dir-desktop",
          name: item.name,
          textContent: item.textContent ?? "",
          fileExtension: extLower || "txt",
        });
        onLaunchRoute("/notepad");
        return;
      }

      if (isPhotosAssociatedFile(item.name, item.fileExtension)) {
        const photoUrl = liveUrl || item.mediaUrl || item.thumbnailUrl || "";
        dispatchOpenInPhotos({
          id: item.linkedId || item.explorerEntryId || item.id,
          title: item.name,
          url: photoUrl,
          thumbnailUrl: item.thumbnailUrl || photoUrl || undefined,
          mimeType: item.mimeType,
          sizeBytes: item.sizeBytes,
          description: item.textContent,
        });
        onLaunchRoute("/photos");
        return;
      }

      if (item.fileKind === "video" || item.fileKind === "audio") {
        if (liveUrl) {
          const screenboxPayload = {
            id: `desk-media-${item.id}`,
            title: item.name,
            url: liveUrl,
            type: item.fileKind === "audio" ? "audio" : "video",
            format: (item.fileExtension || item.mimeType || "MEDIA").toUpperCase(),
          };
          try {
            localStorage.setItem("sodium_screenbox_open_item_v1", JSON.stringify(screenboxPayload));
          } catch {
            // ignore
          }
          window.dispatchEvent(
            new CustomEvent("sodium:open-in-screenbox", { detail: screenboxPayload }),
          );
        }
        onLaunchRoute("/screenbox");
        return;
      }

      // Remaining PDFs, spreadsheets, presentations, Archives, Binaries -> Open in Fluent Desktop Preview modal
      setPreviewFile({ item, mediaUrl: liveUrl });
    },
    [channels, onClearMenus, onLaunchRoute, onSelectChannel, resolvedUrls, setActiveNoteId],
  );

  // Keyboard shortcuts for selected desktop icons (Enter = Open, Delete = Remove, F2 = Rename)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (selectedIds.length === 0 || renamingId) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)
      ) {
        return;
      }
      if (target?.closest("[data-window-frame]")) return;

      if (e.key === "Enter") {
        const first = icons.find((it) => it.id === selectedIds[0]);
        if (first) {
          e.preventDefault();
          void openDesktopItem(first);
        }
      } else if (e.key === "F2" && selectedIds.length === 1) {
        const targetItem = icons.find((it) => it.id === selectedIds[0]);
        if (targetItem) {
          e.preventDefault();
          setRenamingId(targetItem.id);
          setRenameDraft(targetItem.name);
        }
      } else if (e.key === "Delete" || e.key === "Backspace") {
        e.preventDefault();
        let next = icons;
        let trashedCount = 0;
        for (const id of selectedIds) {
          const res = moveDesktopIconToTrash(id);
          next = res.icons;
          if (res.moved) trashedCount += 1;
        }
        setIcons(next);
        setSelectedIds([]);
        if (trashedCount > 0) {
          showAppToast(
            trashedCount === 1
              ? "Moved item to Trashcan"
              : `Moved ${trashedCount} items to Trashcan`,
            { appName: "Trashcan" },
          );
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [icons, openDesktopItem, renamingId, selectedIds]);

  const handleWorkspaceDragOver = useCallback(
    (e: React.DragEvent<HTMLDivElement>) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest("[data-window-frame]")) {
        setDragHighlightCell(null);
        setIsExternalDragHover(false);
        return;
      }
      const isInternal = hasSodiumDragType(e.dataTransfer);
      const isExternal = hasExternalDeviceFiles(e.dataTransfer);
      if (!isInternal && !isExternal) return;

      e.preventDefault();
      e.dataTransfer.dropEffect = isExternal ? "copy" : "move";
      if (isExternal && !isExternalDragHover) {
        setIsExternalDragHover(true);
      }

      if (!autoArrange && snapToGrid && containerRef.current) {
        const rect = containerRef.current.getBoundingClientRect();
        const relX = e.clientX - rect.left;
        const relY = e.clientY - rect.top;
        const cell = pixelToGridCell(
          relX,
          relY,
          viewSize,
          workspaceSize.width,
          workspaceSize.height,
        );
        setDragHighlightCell(cell);
      } else {
        setDragHighlightCell(null);
      }
    },
    [
      autoArrange,
      isExternalDragHover,
      snapToGrid,
      viewSize,
      workspaceSize.height,
      workspaceSize.width,
    ],
  );

  const handleWorkspaceDragLeave = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    const related = e.relatedTarget as Node | null;
    if (!related || !containerRef.current?.contains(related)) {
      setDragHighlightCell(null);
      setDragTargetFolderId(null);
      setIsExternalDragHover(false);
    }
  }, []);

  const handleWorkspaceDrop = useCallback(
    async (e: React.DragEvent<HTMLDivElement>) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest("[data-window-frame]")) return;

      const isInternal = hasSodiumDragType(e.dataTransfer);
      const isExternal = hasExternalDeviceFiles(e.dataTransfer);
      if (!isInternal && !isExternal) return;

      e.preventDefault();
      e.stopPropagation();

      setDragHighlightCell(null);
      setDragTargetFolderId(null);
      setIsExternalDragHover(false);
      onClearMenus?.();

      const rect = containerRef.current?.getBoundingClientRect();
      const relX = rect ? e.clientX - rect.left : 24;
      const relY = rect ? e.clientY - rect.top : 24;

      if (isInternal) {
        const payload = getSodiumDragData(e);
        if (!payload) return;
        if (payload.kind === "widget") {
          pinWidgetToDesktop(
            payload.widgetId,
            relX,
            relY,
            workspaceSize.width,
            workspaceSize.height,
          );
          showAppToast(`Pinned ${payload.title} widget to Desktop`, { appName: "Widgets" });
          return;
        }
        if (payload.kind === "desktop-icon") {
          const offsetX = payload.dragOffsetX ?? metrics.cellWidth / 2;
          const offsetY = payload.dragOffsetY ?? metrics.cellHeight / 2;
          const next = moveDesktopIcon(
            payload.desktopIconId,
            snapToGrid ? relX : relX - offsetX,
            snapToGrid ? relY : relY - offsetY,
            layoutConfig,
          );
          setIcons(next);
          return;
        }
        const next = addSodiumPayloadToDesktop(payload, layoutConfig, relX, relY);
        setIcons(next);
        return;
      }

      if (isExternal) {
        const next = await importDeviceDropToDesktop(e.dataTransfer, layoutConfig, relX, relY);
        setIcons(next);
      }
    },
    [
      layoutConfig,
      metrics.cellHeight,
      metrics.cellWidth,
      onClearMenus,
      snapToGrid,
      workspaceSize.height,
      workspaceSize.width,
    ],
  );

  const handleFolderDrop = useCallback(
    async (e: React.DragEvent<HTMLButtonElement>, folderItem: DesktopIconItem) => {
      const isInternal = hasSodiumDragType(e.dataTransfer);
      const isExternal = hasExternalDeviceFiles(e.dataTransfer);
      if (!isInternal && !isExternal) return;

      e.preventDefault();
      e.stopPropagation();
      setDragHighlightCell(null);
      setDragTargetFolderId(null);
      setIsExternalDragHover(false);
      onClearMenus?.();

      if (isInternal) {
        const payload = getSodiumDragData(e);
        if (!payload) return;
        if (folderItem.kind === "system-recycle-trash") {
          if (payload.kind === "desktop-icon" && payload.desktopIconId !== folderItem.id) {
            const res = moveDesktopIconToTrash(payload.desktopIconId);
            setIcons(res.icons);
            if (res.moved) {
              setSelectedIds((prev) => prev.filter((id) => id !== res.moved!.id));
              showAppToast(`Moved "${res.moved.name}" to Trashcan`, {
                appName: "Trashcan",
              });
            }
          }
          return;
        }
        if (payload.kind === "widget") {
          const rect = containerRef.current?.getBoundingClientRect();
          const relX = rect ? e.clientX - rect.left : 24;
          const relY = rect ? e.clientY - rect.top : 24;
          pinWidgetToDesktop(
            payload.widgetId,
            relX,
            relY,
            workspaceSize.width,
            workspaceSize.height,
          );
          showAppToast(`Pinned ${payload.title} widget to Desktop`, { appName: "Widgets" });
          return;
        }
        if (payload.kind === "desktop-icon") {
          if (payload.desktopIconId === folderItem.id) return;
          const next = moveIconIntoDesktopFolder(payload.desktopIconId, folderItem.id);
          setIcons(next);
          return;
        }
        // Dropping Start/Search/Explorer item directly onto Desktop Folder adds to Desktop unless folder accepts
        const rect = containerRef.current?.getBoundingClientRect();
        const relX = rect ? e.clientX - rect.left : 24;
        const relY = rect ? e.clientY - rect.top : 24;
        const next = addSodiumPayloadToDesktop(payload, layoutConfig, relX, relY);
        setIcons(next);
        return;
      }

      if (isExternal) {
        if (folderItem.kind === "system-recycle-trash") return;
        const next = await importDeviceDropToDesktop(
          e.dataTransfer,
          layoutConfig,
          undefined,
          undefined,
          folderItem.id,
        );
        setIcons(next);
      }
    },
    [layoutConfig, onClearMenus, workspaceSize.height, workspaceSize.width],
  );

  const renderIconGraphic = (item: DesktopIconItem) => {
    const iconPx = metrics.iconSize;
    const liveThumb = resolvedUrls[item.id] || item.thumbnailUrl || item.mediaUrl;

    if (item.kind === "app") {
      return (
        <div
          style={{ width: iconPx, height: iconPx }}
          className="flex items-center justify-center shrink-0"
        >
          {renderAppIcon(item, iconPx)}
        </div>
      );
    }

    const systemIconPx =
      layoutConfig.viewSize === "large" ? 56 : layoutConfig.viewSize === "small" ? 32 : 44;

    if (item.kind === "system-computer") {
      return <Win11ComputerGraphic sizePx={systemIconPx} />;
    }

    if (item.kind === "system-recycle-trash") {
      return <Win11RecycleTrashGraphic sizePx={systemIconPx} isEmpty={recycleTrash.length === 0} />;
    }

    if (item.kind === "folder") {
      const folderColor =
        folderColors[item.id] ??
        (item.explorerEntryId ? folderColors[item.explorerEntryId] : undefined) ??
        (item.targetDirId ? folderColors[item.targetDirId] : undefined);
      return settings.framedIcons ? (
        <MacOSFolderGraphic
          folderColor={folderColor}
          style={{ width: iconPx, height: iconPx }}
          className="drop-shadow-[0_2px_4px_rgba(0,0,0,0.3)] select-none pointer-events-none"
        />
      ) : (
        <Win11FolderGraphic sizePx={iconPx} folderColor={folderColor} />
      );
    }

    if (item.kind === "setting") {
      return (
        <div
          style={{ width: iconPx, height: iconPx }}
          className="flex items-center justify-center shrink-0"
        >
          <Fluent3DProjectOdionIcon className="w-full h-full" />
        </div>
      );
    }

    if (item.kind === "channel") {
      return (
        <div
          style={{ width: iconPx, height: iconPx }}
          className="rounded-[8px] bg-white/90 dark:bg-[#23272e]/90 border border-black/10 dark:border-white/15 p-1 flex items-center justify-center shadow-sm overflow-hidden"
        >
          {item.logo ? (
            <img
              src={item.logo}
              alt={item.name}
              draggable={false}
              className="w-full h-full object-contain pointer-events-none"
            />
          ) : (
            <Tv className="w-6 h-6 text-[#0078d4]" />
          )}
        </div>
      );
    }

    if (item.kind === "note") {
      return (
        <div
          style={{ width: iconPx, height: iconPx }}
          className="rounded-[8px] bg-gradient-to-br from-[#fef08a] to-[#facc15] border border-amber-500/40 flex items-center justify-center shadow-sm"
        >
          <StickyNote className="w-1/2 h-1/2 text-amber-900" />
        </div>
      );
    }

    // Files
    if (item.fileKind === "image" && liveThumb) {
      return (
        <div
          style={{ width: iconPx, height: iconPx }}
          className="rounded-[6px] overflow-hidden border border-white/35 bg-black/25 shadow-[0_2px_8px_rgba(0,0,0,0.35)]"
        >
          <img
            src={liveThumb}
            alt={item.name}
            draggable={false}
            className="w-full h-full object-cover pointer-events-none"
          />
        </div>
      );
    }

    if (item.fileKind === "video") {
      return (
        <div
          style={{ width: iconPx, height: iconPx }}
          className="rounded-[8px] bg-gradient-to-br from-sky-500 to-indigo-700 border border-white/20 flex items-center justify-center shadow-sm"
        >
          <Film className="w-1/2 h-1/2 text-white" />
        </div>
      );
    }

    if (item.fileKind === "audio") {
      return (
        <div
          style={{ width: iconPx, height: iconPx }}
          className="rounded-[8px] bg-gradient-to-br from-emerald-500 to-teal-700 border border-white/20 flex items-center justify-center shadow-sm"
        >
          <Music className="w-1/2 h-1/2 text-white" />
        </div>
      );
    }

    if (item.fileKind === "html" || item.fileExtension === "html" || item.fileExtension === "htm") {
      return (
        <div
          style={{ width: iconPx, height: iconPx }}
          className="flex items-center justify-center shrink-0"
        >
          <Fluent3DHtmlWriterIcon className="w-full h-full" />
        </div>
      );
    }

    if (item.fileKind === "code") {
      return (
        <div
          style={{ width: iconPx, height: iconPx }}
          className="rounded-[8px] bg-gradient-to-br from-slate-700 to-slate-900 border border-sky-400/40 flex items-center justify-center shadow-sm"
        >
          <FileCode2 className="w-1/2 h-1/2 text-sky-300" />
        </div>
      );
    }

    if (item.fileKind === "pdf") {
      return (
        <div
          style={{ width: iconPx, height: iconPx }}
          className="rounded-[8px] bg-gradient-to-br from-rose-500 to-red-700 border border-white/20 flex flex-col items-center justify-center shadow-sm text-white"
        >
          <FileText className="w-5 h-5" />
          <span className="text-[8px] font-bold tracking-wider mt-0.5">PDF</span>
        </div>
      );
    }

    if (item.fileKind === "excel") {
      return (
        <div
          style={{ width: iconPx, height: iconPx }}
          className="rounded-[8px] bg-gradient-to-br from-emerald-600 to-green-800 border border-white/20 flex items-center justify-center shadow-sm"
        >
          <FileSpreadsheet className="w-1/2 h-1/2 text-white" />
        </div>
      );
    }

    if (item.fileKind === "ppt") {
      return (
        <div
          style={{ width: iconPx, height: iconPx }}
          className="rounded-[8px] bg-gradient-to-br from-orange-500 to-red-600 border border-white/20 flex items-center justify-center shadow-sm"
        >
          <Presentation className="w-1/2 h-1/2 text-white" />
        </div>
      );
    }

    if (item.fileKind === "archive") {
      return (
        <div
          style={{ width: iconPx, height: iconPx }}
          className="rounded-[8px] bg-gradient-to-br from-amber-500 to-amber-700 border border-white/20 flex items-center justify-center shadow-sm"
        >
          <FileArchive className="w-1/2 h-1/2 text-white" />
        </div>
      );
    }

    // Default / text document
    return (
      <div
        style={{ width: iconPx, height: iconPx }}
        className="rounded-[8px] bg-gradient-to-br from-white to-slate-200 border border-slate-400/50 flex flex-col items-center justify-center shadow-sm"
      >
        <FileText className="w-1/2 h-1/2 text-[#0067c0]" />
      </div>
    );
  };

  const buildContextMenuItems = (item: DesktopIconItem): WindowsContextMenuItem[] => {
    if (item.kind === "system-computer") {
      return [
        {
          id: "desk-computer-open",
          label: "Open",
          icon: <ExternalLink className="w-4 h-4" />,
          onSelect: () => {
            void openDesktopItem(item);
          },
        },
        { id: "desk-computer-div-1", divider: true },
        {
          id: "desk-computer-rename",
          label: "Rename",
          icon: <Edit3 className="w-4 h-4" />,
          onSelect: () => {
            setRenamingId(item.id);
            setRenameDraft(item.name);
          },
        },
        {
          id: "desk-computer-properties",
          label: "Properties",
          icon: <Info className="w-4 h-4" />,
          onSelect: () => {
            onClearMenus?.();
            onLaunchRoute("/sodver");
          },
        },
      ];
    }

    if (item.kind === "system-recycle-trash") {
      const hasItems = recycleTrash.length > 0;
      const list: WindowsContextMenuItem[] = [
        {
          id: "desk-trash-open",
          label: "Open",
          icon: <ExternalLink className="w-4 h-4" />,
          onSelect: () => {
            void openDesktopItem(item);
          },
        },
        {
          id: "desk-trash-empty",
          label: "Empty Trashcan",
          icon: <Trash2 className="w-4 h-4" />,
          danger: hasItems,
          onSelect: () => {
            if (!hasItems) {
              showAppToast("Trashcan is already empty", { appName: "Trashcan" });
              return;
            }
            emptyRecycleTrash();
            setRecycleTrash([]);
            showAppToast("Emptied Trashcan", { appName: "Trashcan" });
          },
        },
      ];
      if (hasItems) {
        list.push({
          id: "desk-trash-restore-all",
          label: "Restore all items",
          icon: <RotateCcw className="w-4 h-4" />,
          onSelect: () => {
            const res = restoreAllRecycleTrash();
            setIcons(res.icons);
            setRecycleTrash(res.trash);
            showAppToast("Restored all items to Desktop", { appName: "Trashcan" });
          },
        });
      }
      list.push(
        { id: "desk-trash-div-1", divider: true },
        {
          id: "desk-trash-properties",
          label: "Properties",
          icon: <Info className="w-4 h-4" />,
          onSelect: () => {
            showAppToast(
              `${recycleTrash.length} item${recycleTrash.length === 1 ? "" : "s"} in Trashcan`,
              { appName: "Trashcan" },
            );
          },
        },
      );
      return list;
    }

    const extLower = (item.fileExtension || item.name.split(".").pop() || "").toLowerCase();
    const isHtml = item.fileKind === "html" || extLower === "html" || extLower === "htm";
    const isMedia = item.fileKind === "video" || item.fileKind === "audio";
    const isTextLike =
      item.fileKind === "text" ||
      item.fileKind === "code" ||
      ["txt", "md", "json", "css", "js", "ts", "py", "log", "csv", "xml", "yml"].includes(extLower);

    const list: WindowsContextMenuItem[] = [
      {
        id: "desk-icon-open",
        label: "Open",
        icon: <ExternalLink className="w-4 h-4" />,
        onSelect: () => {
          void openDesktopItem(item);
        },
      },
    ];

    if (isHtml) {
      list.push({
        id: "desk-icon-html",
        label: "Open in HTML Writer",
        icon: <Code2 className="w-4 h-4" />,
        onSelect: () => {
          void openDesktopItem(item);
        },
      });
    } else if (isTextLike) {
      list.push({
        id: "desk-icon-notepad",
        label: "Open with Notepad",
        icon: <FileText className="w-4 h-4" />,
        onSelect: () => {
          void openDesktopItem(item);
        },
      });
    } else if (isMedia) {
      list.push({
        id: "desk-icon-screenbox",
        label: "Open in Screenbox",
        icon: <Film className="w-4 h-4" />,
        onSelect: () => {
          void openDesktopItem(item);
        },
      });
    } else if (item.explorerEntryId || item.targetDirId) {
      list.push({
        id: "desk-icon-explorer",
        label: "Open in File Explorer",
        icon: <FolderOpen className="w-4 h-4" />,
        onSelect: () => {
          const targetDir = item.targetDirId || "dir-desktop";
          window.dispatchEvent(
            new CustomEvent("sodium:open-explorer-dir", { detail: { targetDirId: targetDir } }),
          );
          onLaunchRoute("/flower", { targetDirId: targetDir });
        },
      });
    }

    if (item.appId) {
      const isPinnedStart = !pinState.startUnpinned.includes(item.appId);
      list.push({
        id: "desk-icon-pin-start",
        label: isPinnedStart ? "Unpin from Begin" : "Pin to Begin",
        icon: isPinnedStart ? <PinOff className="w-4 h-4" /> : <Pin className="w-4 h-4" />,
        onSelect: () => {
          if (isPinnedStart) {
            pinActions.unpinFromStart(item.appId!);
            showAppToast(`Unpinned ${item.name} from Begin`, { appName: "Begin" });
          } else {
            pinActions.pinToStart(item.appId!);
            showAppToast(`Pinned ${item.name} to Begin`, { appName: "Begin" });
          }
        },
      });
    }

    if (item.route && !item.externalUrl) {
      const isPinnedTaskbar = isRoutePinnedToTaskbar(pinState.taskbarPins, item.route);
      list.push({
        id: "desk-icon-pin-taskbar",
        label: isPinnedTaskbar ? "Unpin from Dockbar" : "Pin to Dockbar",
        icon: isPinnedTaskbar ? <PinOff className="w-4 h-4" /> : <Pin className="w-4 h-4" />,
        onSelect: () => {
          if (isPinnedTaskbar) {
            pinActions.unpinFromTaskbar(item.route!);
            showAppToast(`Unpinned ${item.name} from Dockbar`, { appName: "Dockbar" });
          } else {
            pinActions.pinToTaskbar(item.route!, item.name);
            showAppToast(`Pinned ${item.name} to Dockbar`, { appName: "Dockbar" });
          }
        },
      });
    }

    if (item.kind === "folder") {
      const activeFolderColor =
        folderColors[item.id] ??
        (item.explorerEntryId ? folderColors[item.explorerEntryId] : undefined) ??
        (item.targetDirId ? folderColors[item.targetDirId] : undefined) ??
        "default";
      const activePreset = resolveFolderPalette(
        activeFolderColor,
        settings.framedIcons ? "macos" : "win11",
      );
      list.push({
        id: "desk-icon-folder-color",
        label: "Folder color",
        icon: (
          <span
            className="w-3.5 h-3.5 rounded-full border border-black/15 dark:border-white/25 inline-block shrink-0"
            style={{ backgroundColor: activePreset.swatch }}
          />
        ),
        submenu: FOLDER_COLOR_PRESETS.map((preset) => ({
          id: `desk-folder-color-${preset.id}`,
          label: preset.label,
          checked: activeFolderColor === preset.id,
          icon: (
            <span
              className="w-3.5 h-3.5 rounded-full border border-black/15 dark:border-white/25 inline-block shrink-0"
              style={{
                backgroundColor:
                  preset.id === "default" && settings.framedIcons ? "#0EA5E9" : preset.swatch,
              }}
            />
          ),
          onSelect: () => {
            setFolderColor([item.id, item.explorerEntryId, item.targetDirId], preset.id);
          },
        })),
      });
    }

    list.push(
      { id: "desk-icon-div-1", divider: true },
      {
        id: "desk-icon-rename",
        label: "Rename",
        icon: <Edit3 className="w-4 h-4" />,
        onSelect: () => {
          setRenamingId(item.id);
          setRenameDraft(item.name);
        },
      },
      {
        id: "desk-icon-remove",
        label: "Move to Trashcan",
        icon: <Trash2 className="w-4 h-4" />,
        danger: true,
        onSelect: () => {
          const res = moveDesktopIconToTrash(item.id);
          setIcons(res.icons);
          setSelectedIds((prev) => prev.filter((id) => id !== item.id));
          showAppToast(`Moved "${item.name}" to Trashcan`, { appName: "Trashcan" });
        },
      },
    );

    return list;
  };

  const handleWorkspaceMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    const t = e.target as HTMLElement | null;
    if (
      !t ||
      t.closest("[data-desktop-icon-item]") ||
      t.closest("[data-desktop-widget]") ||
      t.closest("[data-window-frame]") ||
      t.closest("[data-windows-context-menu]")
    ) {
      return;
    }

    setIconContextMenu(null);
    if (renamingId) {
      const next = renameDesktopIcon(renamingId, renameDraft);
      setIcons(next);
      setRenamingId(null);
    }

    if (e.button !== 0 || !containerRef.current) return;

    const additive = e.ctrlKey || e.metaKey;
    const baseSelected = additive ? [...selectedIds] : [];
    if (!additive) {
      setSelectedIds([]);
    }

    const rect = containerRef.current.getBoundingClientRect();
    const startClientX = e.clientX;
    const startClientY = e.clientY;
    const startRelX = Math.max(0, Math.min(rect.width, startClientX - rect.left));
    const startRelY = Math.max(0, Math.min(rect.height, startClientY - rect.top));
    marqueeActiveRef.current = false;

    const onMouseMove = (moveEv: MouseEvent) => {
      const dx = moveEv.clientX - startClientX;
      const dy = moveEv.clientY - startClientY;
      if (!marqueeActiveRef.current && Math.hypot(dx, dy) < 4) return;
      marqueeActiveRef.current = true;

      const curRelX = Math.max(0, Math.min(rect.width, moveEv.clientX - rect.left));
      const curRelY = Math.max(0, Math.min(rect.height, moveEv.clientY - rect.top));
      const box = {
        x: Math.min(startRelX, curRelX),
        y: Math.min(startRelY, curRelY),
        width: Math.abs(curRelX - startRelX),
        height: Math.abs(curRelY - startRelY),
      };
      setMarqueeBox(box);

      const boxRight = box.x + box.width;
      const boxBottom = box.y + box.height;
      const hitIds: string[] = [];
      for (const pos of positionedIcons) {
        const iconLeft = pos.x;
        const iconTop = pos.y;
        const iconRight = pos.x + Math.max(24, metrics.cellWidth - 4);
        const iconBottom = pos.y + Math.max(24, metrics.cellHeight - 4);
        const overlaps = !(
          boxRight < iconLeft ||
          box.x > iconRight ||
          boxBottom < iconTop ||
          box.y > iconBottom
        );
        if (overlaps) {
          hitIds.push(pos.item.id);
        }
      }

      if (additive) {
        const combined = new Set([...baseSelected, ...hitIds]);
        setSelectedIds(Array.from(combined));
      } else {
        setSelectedIds(hitIds);
      }
    };

    const onMouseUp = () => {
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseup", onMouseUp);
      marqueeActiveRef.current = false;
      setMarqueeBox(null);
    };

    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseup", onMouseUp);
  };

  const mobileApps = useMemo(
    () =>
      START_APPS.filter(
        (app) =>
          !app.legacyHidden &&
          (!app.devOnly || settings.developerMode) &&
          !isAppUninstalled(app.id, uninstalledAppIds),
      ),
    [settings.developerMode, uninstalledAppIds],
  );

  const mobilePages = useMemo(() => {
    const pageSize = 20; // 5 rows x 4 app icons per page
    const pages: Array<typeof mobileApps> = [];
    for (let i = 0; i < mobileApps.length; i += pageSize) {
      pages.push(mobileApps.slice(i, i + pageSize));
    }
    return pages;
  }, [mobileApps]);

  useEffect(() => {
    if (!isMobileMode) {
      setMobileAppContextMenu(null);
      return;
    }
    setActiveMobilePage((prev) => Math.min(prev, Math.max(0, mobilePages.length - 1)));
  }, [isMobileMode, mobilePages.length]);

  const scrollToMobilePage = useCallback(
    (pageIndex: number) => {
      const clamped = Math.max(0, Math.min(pageIndex, Math.max(0, mobilePages.length - 1)));
      setActiveMobilePage(clamped);
      const scroller = mobileScrollerRef.current;
      if (!scroller) return;
      scroller.scrollTo({
        left: clamped * scroller.clientWidth,
        behavior: "smooth",
      });
    },
    [mobilePages.length],
  );

  const launchMobileApp = useCallback(
    (app: StartAppDef & { label: string }) => {
      onClearMenus?.();
      setMobileAppContextMenu(null);
      if (app.externalUrl) {
        showAppToast(`Visit community link: ${app.externalUrl}`, { appName: app.label });
        return;
      }
      if (app.route) {
        onLaunchRoute(app.route);
      }
    },
    [onClearMenus, onLaunchRoute],
  );

  if (isMobileMode) {
    return (
      <>
        <div
          ref={containerRef}
          data-desktop-icons-layer="true"
          data-mobile-launcher="true"
          onClick={() => {
            onClearMenus?.();
            setMobileAppContextMenu(null);
          }}
          className="absolute inset-0 z-[2] select-none overflow-hidden flex flex-col"
        >
          <div
            ref={mobileScrollerRef}
            onScroll={(e) => {
              const el = e.currentTarget;
              const pageW = Math.max(1, el.clientWidth);
              const nextPage = Math.round(el.scrollLeft / pageW);
              if (nextPage !== activeMobilePage) {
                setActiveMobilePage(nextPage);
              }
            }}
            onPointerDown={(e) => {
              if (e.pointerType !== "mouse" || e.button !== 0) return;
              const scroller = mobileScrollerRef.current;
              if (!scroller) return;
              mobileSwipeRef.current = {
                pointerId: e.pointerId,
                startX: e.clientX,
                startScrollLeft: scroller.scrollLeft,
                moved: false,
              };
            }}
            onPointerMove={(e) => {
              const drag = mobileSwipeRef.current;
              const scroller = mobileScrollerRef.current;
              if (!drag || !scroller || e.pointerId !== drag.pointerId) return;
              const dx = e.clientX - drag.startX;
              if (Math.abs(dx) > 8) {
                drag.moved = true;
                suppressMobileTapRef.current = true;
              }
              if (drag.moved) {
                scroller.style.scrollSnapType = "none";
                scroller.scrollLeft = drag.startScrollLeft - dx;
              }
            }}
            onPointerUp={(e) => {
              const drag = mobileSwipeRef.current;
              const scroller = mobileScrollerRef.current;
              if (!drag || !scroller || e.pointerId !== drag.pointerId) return;
              const dx = e.clientX - drag.startX;
              const wasMoved = drag.moved;
              mobileSwipeRef.current = null;
              scroller.style.scrollSnapType = "";
              if (wasMoved) {
                const pageW = Math.max(1, scroller.clientWidth);
                const threshold = Math.min(64, pageW * 0.16);
                let targetPage = Math.round(drag.startScrollLeft / pageW);
                if (dx < -threshold) targetPage += 1;
                else if (dx > threshold) targetPage -= 1;
                scrollToMobilePage(targetPage);
                window.setTimeout(() => {
                  suppressMobileTapRef.current = false;
                }, 120);
              }
            }}
            onPointerCancel={() => {
              const scroller = mobileScrollerRef.current;
              if (scroller) scroller.style.scrollSnapType = "";
              mobileSwipeRef.current = null;
              suppressMobileTapRef.current = false;
            }}
            onWheel={(e) => {
              if (mobilePages.length <= 1) return;
              const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
              if (Math.abs(delta) < 18) return;
              const now = Date.now();
              if (now - wheelCooldownRef.current < 260) return;
              wheelCooldownRef.current = now;
              scrollToMobilePage(activeMobilePage + (delta > 0 ? 1 : -1));
            }}
            className="flex-1 min-h-0 w-full flex overflow-x-auto overflow-y-hidden snap-x snap-mandatory no-scrollbar"
          >
            {mobilePages.map((pageApps, pageIdx) => (
              <div
                key={`mobile-home-page-${pageIdx}`}
                data-mobile-home-page={pageIdx}
                className="w-full h-full shrink-0 snap-start snap-always grid grid-cols-4 grid-rows-5 gap-x-2 gap-y-1.5 px-3.5 pt-3 pb-1 place-items-stretch"
              >
                {pageApps.map((app) => {
                  const iconRenderer = START_APP_ICONS[app.id];
                  const isScaledWrapper =
                    app.id === "app-craftmine" &&
                    !settings.updatedFluentIcons &&
                    !settings.framedIcons;
                  const iconCls = isScaledWrapper
                    ? "w-11 h-11 sm:w-12 sm:h-12 [&_img]:!w-[88%] [&_img]:!h-[88%] [&_svg]:!w-[88%] [&_svg]:!h-[88%]"
                    : "w-11 h-11 sm:w-12 sm:h-12";
                  return (
                    <button
                      key={app.id}
                      type="button"
                      data-mobile-home-app={app.id}
                      onClick={(e) => {
                        e.stopPropagation();
                        if (suppressMobileTapRef.current) return;
                        launchMobileApp(app);
                      }}
                      onContextMenu={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        onClearMenus?.();
                        setMobileAppContextMenu({ x: e.clientX, y: e.clientY, app });
                      }}
                      aria-label={app.label}
                      className="group w-full h-full rounded-[14px] px-1 py-1 flex flex-col items-center justify-center gap-1.5 hover:bg-white/10 active:bg-white/18 active:scale-92 transition-all duration-150 cursor-pointer border-0 outline-none select-none"
                    >
                      <div className="w-12 h-12 sm:w-[52px] sm:h-[52px] flex items-center justify-center shrink-0 pointer-events-none drop-shadow-[0_4px_10px_rgba(0,0,0,0.35)]">
                        {iconRenderer ? (
                          iconRenderer(iconCls)
                        ) : (
                          <FluentHomeIcon className={iconCls} />
                        )}
                      </div>
                      <span
                        style={{
                          textShadow:
                            "0 1px 2px rgba(0,0,0,0.58), 0 2px 6px rgba(0,0,0,0.48), 0 0 8px rgba(0,0,0,0.34)",
                        }}
                        className="w-full text-[11.5px] leading-[1.2] font-medium text-white text-center line-clamp-1 px-0.5 pointer-events-none"
                      >
                        {app.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            ))}
          </div>

          {mobilePages.length > 1 && (
            <div
              role="tablist"
              aria-label="Home screen pages"
              className="h-8 shrink-0 flex items-center justify-center gap-1.5 pb-1"
            >
              {mobilePages.map((_, idx) => {
                const isCurrent = idx === activeMobilePage;
                return (
                  <button
                    key={`mobile-page-dot-${idx}`}
                    type="button"
                    role="tab"
                    aria-selected={isCurrent}
                    aria-label={`Page ${idx + 1}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      scrollToMobilePage(idx);
                    }}
                    className="min-w-[24px] min-h-[24px] flex items-center justify-center cursor-pointer border-0 bg-transparent p-0"
                  >
                    <span
                      className={`block rounded-full transition-all duration-200 ${
                        isCurrent
                          ? "w-5 h-[7px] bg-white shadow-[0_1px_4px_rgba(0,0,0,0.45)]"
                          : "w-[7px] h-[7px] bg-white/45 hover:bg-white/70"
                      }`}
                    />
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <AnimatePresence>
          {mobileAppContextMenu &&
            (() => {
              const { app } = mobileAppContextMenu;
              const isOnStart = !pinState.startUnpinned.includes(app.id);
              const isOnTaskbar = app.route
                ? isRoutePinnedToTaskbar(pinState.taskbarPins, app.route)
                : false;
              return (
                <WindowsContextMenu
                  key={`mobile-app-ctx-${app.id}-${mobileAppContextMenu.x}-${mobileAppContextMenu.y}`}
                  x={mobileAppContextMenu.x}
                  y={mobileAppContextMenu.y}
                  ariaLabel={`${app.label} actions`}
                  onClose={() => setMobileAppContextMenu(null)}
                  items={[
                    {
                      id: "mobile-app-open",
                      label: "Open",
                      icon: <ExternalLink className="w-4 h-4" />,
                      onSelect: () => launchMobileApp(app),
                    },
                    { id: "mobile-app-div", divider: true },
                    {
                      id: "mobile-app-start-pin",
                      label: isOnStart ? "Unpin from Begin" : "Pin to Begin",
                      icon: isOnStart ? (
                        <PinOff className="w-4 h-4" />
                      ) : (
                        <Pin className="w-4 h-4" />
                      ),
                      onSelect: () => {
                        if (isOnStart) {
                          pinActions.unpinFromStart(app.id);
                          showAppToast(`Unpinned ${app.label} from Begin`, { appName: "Begin" });
                        } else {
                          pinActions.pinToStart(app.id);
                          showAppToast(`Pinned ${app.label} to Begin`, { appName: "Begin" });
                        }
                      },
                    },
                    ...(app.route
                      ? [
                          {
                            id: "mobile-app-taskbar-pin",
                            label: isOnTaskbar ? "Unpin from Dockbar" : "Pin to Dockbar",
                            icon: isOnTaskbar ? (
                              <PinOff className="w-4 h-4" />
                            ) : (
                              <Pin className="w-4 h-4" />
                            ),
                            onSelect: () => {
                              if (isOnTaskbar) {
                                pinActions.unpinFromTaskbar(app.route!);
                                showAppToast(`Unpinned ${app.label} from Dockbar`, {
                                  appName: "Dockbar",
                                });
                              } else {
                                pinActions.pinToTaskbar(app.route!, app.label);
                                showAppToast(`Pinned ${app.label} to Dockbar`, {
                                  appName: "Dockbar",
                                });
                              }
                            },
                          },
                        ]
                      : []),
                  ]}
                />
              );
            })()}
        </AnimatePresence>
      </>
    );
  }

  return (
    <>
      <div
        ref={containerRef}
        data-desktop-icons-layer="true"
        onMouseDown={handleWorkspaceMouseDown}
        onDragOver={handleWorkspaceDragOver}
        onDragLeave={handleWorkspaceDragLeave}
        onDrop={handleWorkspaceDrop}
        className="absolute inset-0 z-[2] select-none overflow-hidden"
      >
        {/* Grid cell drop highlight */}
        {dragHighlightCell &&
          !autoArrange &&
          snapToGrid &&
          (() => {
            const pos = gridCellToPixel(
              dragHighlightCell.col,
              dragHighlightCell.row,
              viewSize,
              workspaceSize.width,
            );
            return (
              <div
                aria-hidden="true"
                style={{
                  left: pos.x,
                  top: pos.y,
                  width: metrics.cellWidth - 4,
                  height: metrics.cellHeight - 4,
                }}
                className="absolute rounded-[8px] border border-[#60cdff]/80 bg-[#60cdff]/15 backdrop-blur-sm pointer-events-none transition-all duration-75"
              />
            );
          })()}

        {/* Desktop marquee drag selection box */}
        {marqueeBox && (
          <div
            aria-hidden="true"
            data-desktop-selection-box="true"
            style={{
              left: marqueeBox.x,
              top: marqueeBox.y,
              width: marqueeBox.width,
              height: marqueeBox.height,
              opacity: 0.3,
            }}
            className="pointer-events-none absolute z-[8] rounded-[2px] border border-[#005a9e] dark:border-[#60cdff] bg-[#0078d4] dark:bg-[#4cc2ff]"
          />
        )}

        {/* External file drag overlay banner */}
        {isExternalDragHover && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-4 left-1/2 -translate-x-1/2 z-[15] px-4 py-2 rounded-[8px] bg-[#20242c]/90 border border-[#60cdff]/60 text-white text-[12.5px] font-medium flex items-center gap-2 shadow-lg backdrop-blur-md"
          >
            <Upload className="w-4 h-4 text-[#60cdff]" />
            <span>Drop files or folders from your device to import onto Desktop</span>
          </div>
        )}

        {/* Positioned Desktop Icons */}
        {positionedIcons.map(({ item, x, y }) => {
          const isSelected = selectedIds.includes(item.id);
          const isRenaming = renamingId === item.id;
          const isFolderDropTarget = dragTargetFolderId === item.id;
          const acceptsIconDrop = item.kind === "folder" || item.kind === "system-recycle-trash";

          return (
            <button
              key={item.id}
              type="button"
              data-desktop-icon-item="true"
              data-icon-id={item.id}
              draggable={!isRenaming}
              onDragStart={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                setSodiumDragData(e, {
                  kind: "desktop-icon",
                  desktopIconId: item.id,
                  name: item.name,
                  itemKind: item.kind,
                  dragOffsetX: e.clientX - rect.left,
                  dragOffsetY: e.clientY - rect.top,
                });
              }}
              onDragOver={
                acceptsIconDrop
                  ? (e) => {
                      const isInternal = hasSodiumDragType(e.dataTransfer);
                      const isExternal = hasExternalDeviceFiles(e.dataTransfer);
                      if (!isInternal && !isExternal) return;
                      if (item.kind === "system-recycle-trash" && !isInternal) return;
                      e.preventDefault();
                      e.stopPropagation();
                      setDragTargetFolderId(item.id);
                      setDragHighlightCell(null);
                    }
                  : undefined
              }
              onDragLeave={
                acceptsIconDrop
                  ? () => {
                      setDragTargetFolderId((prev) => (prev === item.id ? null : prev));
                    }
                  : undefined
              }
              onDrop={acceptsIconDrop ? (e) => void handleFolderDrop(e, item) : undefined}
              onClick={(e) => {
                e.stopPropagation();
                onClearMenus?.();
                setIconContextMenu(null);
                if (e.ctrlKey || e.metaKey) {
                  setSelectedIds((prev) =>
                    prev.includes(item.id)
                      ? prev.filter((id) => id !== item.id)
                      : [...prev, item.id],
                  );
                } else {
                  setSelectedIds([item.id]);
                }
              }}
              onDoubleClick={(e) => {
                e.stopPropagation();
                void openDesktopItem(item);
              }}
              onContextMenu={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onClearMenus?.();
                setSelectedIds([item.id]);
                setIconContextMenu({ x: e.clientX, y: e.clientY, item });
              }}
              style={{
                left: x,
                top: y,
                width: metrics.cellWidth - 4,
                minHeight: metrics.cellHeight - 4,
              }}
              title={item.name}
              className={`absolute flex flex-col items-center justify-start px-1.5 pt-2 pb-1.5 rounded-[6px] border transition-colors cursor-default outline-none text-center group ${
                isFolderDropTarget
                  ? "bg-[#60cdff]/30 border-[#60cdff] ring-2 ring-[#60cdff]/60"
                  : isSelected
                    ? "bg-white/22 border-white/45 backdrop-blur-[4px]"
                    : "bg-transparent border-transparent"
              }`}
            >
              <div className="flex items-center justify-center mb-1.5 pointer-events-none">
                {renderIconGraphic(item)}
              </div>

              {isRenaming ? (
                <input
                  type="text"
                  autoFocus
                  value={renameDraft}
                  onFocus={(e) => e.currentTarget.select()}
                  onClick={(e) => e.stopPropagation()}
                  onChange={(e) => setRenameDraft(e.target.value)}
                  onKeyDown={(e) => {
                    e.stopPropagation();
                    if (e.key === "Enter") {
                      const next = renameDesktopIcon(item.id, renameDraft);
                      setIcons(next);
                      setRenamingId(null);
                    } else if (e.key === "Escape") {
                      setRenamingId(null);
                    }
                  }}
                  onBlur={() => {
                    const next = renameDesktopIcon(item.id, renameDraft);
                    setIcons(next);
                    setRenamingId(null);
                  }}
                  className="w-full px-1 py-0.5 text-[11.5px] leading-tight text-center bg-black/80 text-white border border-[#60cdff] rounded-[4px] outline-none"
                />
              ) : (
                <span
                  style={{
                    textShadow:
                      "0 1px 2px rgba(0,0,0,0.58), 0 2px 6px rgba(0,0,0,0.48), 0 0 10px rgba(0,0,0,0.34), 0 0 2px rgba(0,0,0,0.52)",
                    filter: "drop-shadow(0 1.5px 3px rgba(0,0,0,0.42))",
                  }}
                  className={`w-full text-[11.5px] leading-[1.25] font-normal text-white break-words ${
                    isSelected ? "line-clamp-3" : "line-clamp-2"
                  }`}
                >
                  {item.name}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Desktop Icon Right-Click Context Menu */}
      <AnimatePresence>
        {iconContextMenu && (
          <WindowsContextMenu
            key={`desk-icon-ctx-${iconContextMenu.item.id}-${iconContextMenu.x}`}
            x={iconContextMenu.x}
            y={iconContextMenu.y}
            ariaLabel={`${iconContextMenu.item.name} actions`}
            items={buildContextMenuItems(iconContextMenu.item)}
            onClose={() => setIconContextMenu(null)}
          />
        )}
      </AnimatePresence>

      {/* Fluent Desktop Preview Modal for Images, PDFs, Office Docs & Binary Imports */}
      {previewFile &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            onMouseDown={() => setPreviewFile(null)}
            className="fixed inset-0 z-[10000] bg-black/60 backdrop-blur-md flex items-center justify-center p-4"
          >
            <div
              onMouseDown={(e) => e.stopPropagation()}
              className="w-full max-w-[780px] max-h-[86vh] rounded-[12px] bg-[#f7f7f9] dark:bg-[#20242b] border border-black/10 dark:border-white/15 shadow-2xl flex flex-col overflow-hidden text-[#111827] dark:text-white"
            >
              <div className="px-4 py-3 border-b border-black/10 dark:border-white/10 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <Monitor className="w-4 h-4 text-[#0078d4] dark:text-[#60cdff] shrink-0" />
                  <span className="font-semibold text-[13.5px] truncate">
                    {previewFile.item.name}
                  </span>
                  <span className="text-[11px] px-2 py-0.5 rounded-[5px] bg-black/5 dark:bg-white/10 opacity-75 shrink-0">
                    {formatBytes(previewFile.item.sizeBytes)}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {previewFile.item.fileKind === "image" && (
                    <button
                      type="button"
                      onClick={() => {
                        setPreviewFile(null);
                        onLaunchRoute("/photos");
                      }}
                      className="px-2.5 py-1.5 rounded-[6px] text-[12px] font-medium bg-black/5 dark:bg-white/10 hover:bg-black/10 dark:hover:bg-white/15 transition-colors cursor-pointer"
                    >
                      Open in Photos
                    </button>
                  )}
                  {previewFile.mediaUrl && (
                    <a
                      href={previewFile.mediaUrl}
                      download={previewFile.item.name}
                      className="px-2.5 py-1.5 rounded-[6px] text-[12px] font-medium bg-[#0078d4] text-white hover:bg-[#0067b8] transition-colors inline-flex items-center gap-1.5"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Download
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => setPreviewFile(null)}
                    aria-label="Close preview"
                    className="w-8 h-8 rounded-[6px] flex items-center justify-center hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="flex-1 overflow-auto p-4 flex items-center justify-center bg-black/[0.03] dark:bg-black/25">
                {previewFile.item.fileKind === "image" && previewFile.mediaUrl ? (
                  <img
                    src={previewFile.mediaUrl}
                    alt={previewFile.item.name}
                    className="max-w-full max-h-[65vh] object-contain rounded-[8px] shadow"
                  />
                ) : previewFile.item.fileKind === "pdf" && previewFile.mediaUrl ? (
                  <iframe
                    src={previewFile.mediaUrl}
                    title={previewFile.item.name}
                    className="w-full h-[64vh] rounded-[8px] border border-black/10 dark:border-white/10 bg-white"
                  />
                ) : previewFile.item.textContent ? (
                  <pre className="w-full max-h-[60vh] overflow-auto p-4 rounded-[8px] bg-white dark:bg-[#16191f] border border-black/10 dark:border-white/10 text-[12.5px] font-mono whitespace-pre-wrap break-words">
                    {previewFile.item.textContent}
                  </pre>
                ) : (
                  <div className="text-center py-10 px-6 space-y-2">
                    <div className="mx-auto w-12 h-12 rounded-[10px] bg-black/5 dark:bg-white/10 flex items-center justify-center">
                      <Settings className="w-6 h-6 opacity-70" />
                    </div>
                    <div className="text-[14px] font-semibold">{previewFile.item.name}</div>
                    <div className="text-[12px] opacity-70">
                      Type: {previewFile.item.mimeType || previewFile.item.fileKind || "File"} •
                      Size: {formatBytes(previewFile.item.sizeBytes)}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
};
