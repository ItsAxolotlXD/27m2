import React, { useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, type MotionStyle } from "motion/react";
import {
  ArrowUpDown,
  Camera,
  Check,
  CheckSquare,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Cloud,
  Download,
  ExternalLink,
  Film,
  Filter,
  Folder,
  FolderOpen,
  Heart,
  Image as ImageIcon,
  ImagePlus,
  Images,
  Info,
  LayoutGrid,
  Menu,
  Monitor,
  MoreHorizontal,
  Pencil,
  Play,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
  Upload,
  Users,
  X,
} from "@/sparkle/components/FluentRegularIcons";
import { WindowTitleBarPortalContext } from "../components/WindowFrame";
import {
  getWindowFrameSurfaceStyle,
  getWindowMainContentSurfaceStyle,
  getWindowOverlaySidebarSurfaceStyle,
  getWindowSidebarSurfaceStyle,
  getWindowStandaloneSidebarSurfaceStyle,
} from "../components/WindowAppSidebar";
import { FluentSearchIcon, FluentSettingsIcon } from "../components/FluentIcons";
import { Fluent3DPhotosIcon } from "../components/Fluent3DIcons";
import { WinUISelect } from "../components/WinUISelect";
import {
  getContextMenuMotionProps,
  flyoutPanelClassName,
  flyoutPanelStyle,
} from "../components/FlyoutDropdown";
import { useSettings } from "../hooks/useSettings";
import { showAppToast } from "../utils/toast";
import {
  formatStorageBytes,
  formatVideoDuration,
  photosDB,
  type PhotoAlbum,
  type PhotoFolder,
  type PhotoMediaItem,
} from "../services/photosStorage";
import {
  DEFAULT_PHOTOS_PREFS,
  loadPhotosPreferences,
  PhotosAddAlbumDialog,
  PhotosMoveFolderDialog,
  PhotosPromptDialog,
  savePhotosPreferences,
  type PhotosPreferences,
} from "../components/photos/PhotosDialogs";
import { PhotosLightbox } from "../components/photos/PhotosLightbox";
import {
  isPhotosAssociatedFile,
  PHOTOS_OPEN_STORAGE_KEY,
  type PendingPhotosOpenPayload,
} from "../utils/fileAssociations";

interface PhotosProps {
  navigate?: (route: string, state?: unknown) => void;
  searchQuery?: string;
  routeState?: unknown;
}

type NavSection =
  | { kind: "all" }
  | { kind: "memories" }
  | { kind: "my-albums" }
  | { kind: "shared-albums" }
  | { kind: "album"; albumId: string }
  | { kind: "favorites" }
  | { kind: "folders" }
  | { kind: "folder"; folderId: string };

type SortMode = "newest" | "oldest" | "name" | "size";
type MediaFilterMode = "all" | "image" | "video" | "favorites" | "imported";

interface DateGroup {
  key: string;
  label: string;
  shortLabel: string;
  year: number;
  items: PhotoMediaItem[];
}

const motionFlyoutStyle = flyoutPanelStyle as MotionStyle;

const DENSITY_ROW_HEIGHT: Record<PhotosPreferences["density"], number> = {
  compact: 158,
  comfortable: 205,
  large: 265,
};

const PhotosCloudBurstIcon: React.FC<{ className?: string }> = ({ className = "w-4 h-4" }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <circle cx="12" cy="12" r="9.5" fill="#1e293b" stroke="#ffffff22" strokeWidth="1" />
    <circle cx="12" cy="7.3" r="2.3" fill="#f97316" />
    <circle cx="16.4" cy="9.9" r="2.3" fill="#eab308" />
    <circle cx="15.8" cy="14.9" r="2.3" fill="#22c55e" />
    <circle cx="10.2" cy="16.5" r="2.3" fill="#38bdf8" />
    <circle cx="7.6" cy="11.6" r="2.3" fill="#a855f7" />
    <circle cx="12" cy="12" r="2.1" fill="#ffffff" fillOpacity="0.9" />
  </svg>
);

interface PhotosMorphingIndicatorProps {
  containerRef: React.RefObject<HTMLDivElement | null>;
  dependencyKey: string;
  reduceMotion?: boolean;
}

const PhotosMorphingVerticalIndicator: React.FC<PhotosMorphingIndicatorProps> = ({
  containerRef,
  dependencyKey,
  reduceMotion = false,
}) => {
  const [bounds, setBounds] = useState<{
    top: number;
    left: number;
    height: number;
    visible: boolean;
  }>({ top: 0, left: 8, height: 32, visible: false });

  const prevTopRef = useRef<number | null>(null);
  const [stretchKey, setStretchKey] = useState(0);

  useEffect(() => {
    let isCancelled = false;
    let observer: ResizeObserver | null = null;
    let mutationObserver: MutationObserver | null = null;
    let rafId: number | null = null;
    let timer1: ReturnType<typeof setTimeout> | null = null;
    let timer2: ReturnType<typeof setTimeout> | null = null;

    const measure = () => {
      if (isCancelled) return;
      const container = containerRef.current;
      if (!container) return;

      const activeEl = container.querySelector('[data-nav-active="true"]') as HTMLElement | null;
      if (!activeEl) {
        setBounds((prev) => (prev.visible ? { ...prev, visible: false } : prev));
        return;
      }

      const containerRect = container.getBoundingClientRect();
      const activeRect = activeEl.getBoundingClientRect();
      const top = Math.round(activeRect.top - containerRect.top + container.scrollTop);
      const left = Math.round(activeRect.left - containerRect.left);
      const height = Math.round(activeRect.height);

      if (height > 0) {
        setBounds({ top, left, height, visible: true });
      }
    };

    measure();
    rafId = requestAnimationFrame(measure);
    timer1 = setTimeout(measure, 40);
    timer2 = setTimeout(measure, 160);

    const container = containerRef.current;
    if (container) {
      observer = new ResizeObserver(() => measure());
      observer.observe(container);

      mutationObserver = new MutationObserver(() => measure());
      mutationObserver.observe(container, {
        attributes: true,
        attributeFilter: ["data-nav-active"],
        subtree: true,
      });

      container.addEventListener("scroll", measure, { capture: true, passive: true });
    }

    return () => {
      isCancelled = true;
      if (rafId) cancelAnimationFrame(rafId);
      if (timer1) clearTimeout(timer1);
      if (timer2) clearTimeout(timer2);
      if (observer) observer.disconnect();
      if (mutationObserver) mutationObserver.disconnect();
      if (container) container.removeEventListener("scroll", measure, true);
    };
  }, [dependencyKey, containerRef]);

  const INDICATOR_HEIGHT = 14;
  const centeredTop = bounds.top + Math.round((bounds.height - INDICATOR_HEIGHT) / 2);

  useEffect(() => {
    if (bounds.visible) {
      if (
        !reduceMotion &&
        prevTopRef.current !== null &&
        Math.abs(prevTopRef.current - centeredTop) > 2
      ) {
        setStretchKey((k) => k + 1);
      }
      prevTopRef.current = centeredTop;
    } else {
      prevTopRef.current = null;
    }
  }, [centeredTop, bounds.visible, reduceMotion]);

  if (!bounds.visible) return null;

  return (
    <motion.div
      aria-hidden="true"
      className="absolute w-[3px] h-[14px] z-30 pointer-events-none rounded-full"
      initial={false}
      animate={{
        top: centeredTop,
        left: bounds.left,
        opacity: bounds.visible ? 1 : 0,
      }}
      transition={
        reduceMotion
          ? { duration: 0 }
          : {
              top: { duration: 0.38, ease: [0.4, 0.0, 0.2, 1] },
              left: { duration: 0.38, ease: [0.4, 0.0, 0.2, 1] },
              opacity: { duration: 0.15 },
            }
      }
    >
      <motion.div
        key={`photos-sidebar-pill-${stretchKey}`}
        className="w-full h-full bg-[#0067b8] dark:bg-[#4cc2ff] rounded-full origin-center"
        initial={{ scaleY: 1 }}
        animate={{
          scaleY: !reduceMotion && stretchKey > 0 ? [1, 2.2, 1] : 1,
        }}
        transition={
          reduceMotion
            ? { duration: 0 }
            : { duration: 0.38, times: [0, 0.5, 1], ease: [0.4, 0.0, 0.2, 1] }
        }
      />
    </motion.div>
  );
};

export const Photos: React.FC<PhotosProps> = ({ navigate, searchQuery = "" }) => {
  const { settings } = useSettings();
  const animateControls = !settings.reduceAllMotion && settings.animateControls !== false;
  const animateContextualMenus =
    !settings.reduceAllMotion && settings.animateContextualMenus !== false;
  const menuMotionProps = getContextMenuMotionProps(animateContextualMenus);
  const {
    isInsideWindowFrame,
    isCompactWindow: frameCompactWindow,
    isWindowSidebarCollapsed: frameSidebarCollapsed,
    isWindowSidebarDrawerOpen: frameDrawerOpen,
    onCloseWindowSidebarDrawer: frameCloseDrawer,
  } = useContext(WindowTitleBarPortalContext);

  const [prefs, setPrefs] = useState<PhotosPreferences>(() => loadPhotosPreferences());
  const isDark =
    prefs.themeOverride === "dark"
      ? true
      : prefs.themeOverride === "light"
        ? false
        : settings.theme !== "light";
  const effectiveTheme = isDark ? "dark" : "light";

  const palette = useMemo(
    () =>
      isDark
        ? {
            surface: "#2B2B2B",
            border: "rgba(255,255,255,0.08)",
            divider: "rgba(255,255,255,0.09)",
            text: "#FFFFFF",
            textMuted: "#9CA3AF",
            accent: "#4CC2FF",
            accentText: "#000000",
            buttonBg: "#333333",
            buttonBorder: "rgba(255,255,255,0.1)",
          }
        : {
            surface: "#FFFFFF",
            border: "rgba(0,0,0,0.08)",
            divider: "rgba(0,0,0,0.09)",
            text: "#1A1A1A",
            textMuted: "#6B7280",
            accent: "#0067B8",
            accentText: "#FFFFFF",
            buttonBg: "#FFFFFF",
            buttonBorder: "rgba(0,0,0,0.14)",
          },
    [isDark],
  );

  const [aboutExpanded, setAboutExpanded] = useState(false);

  const [items, setItems] = useState<PhotoMediaItem[]>([]);
  const [folders, setFolders] = useState<PhotoFolder[]>([]);
  const [albums, setAlbums] = useState<PhotoAlbum[]>([]);
  const [loading, setLoading] = useState(true);

  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isMobileDrawerOpen, setIsMobileDrawerOpen] = useState(false);
  const [tooltip, setTooltip] = useState<{ label: string; top: number; left: number } | null>(null);
  const [isIcloudExpanded, setIsIcloudExpanded] = useState(true);
  const [isFoldersExpanded, setIsFoldersExpanded] = useState(true);
  const [isStorageExpanded, setIsStorageExpanded] = useState(true);

  const desktopNavRef = useRef<HTMLDivElement>(null);
  const drawerNavRef = useRef<HTMLDivElement>(null);

  const [navSection, setNavSection] = useState<NavSection>({ kind: "all" });
  const [localSearch, setLocalSearch] = useState(searchQuery);
  const [sortMode, setSortMode] = useState<SortMode>("newest");
  const [filterMode, setFilterMode] = useState<MediaFilterMode>("all");

  // Dropdown open states
  const [openMenu, setOpenMenu] = useState<"import" | "sort" | "filter" | "view" | "more" | null>(
    null,
  );

  // Selection mode
  const [isSelectMode, setIsSelectMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  // Lightbox
  const [viewerItem, setViewerItem] = useState<PhotoMediaItem | null>(null);
  const [failedThumbIds, setFailedThumbIds] = useState<Set<string>>(new Set());

  // Dialogs & Context Menu
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [moveFolderIds, setMoveFolderIds] = useState<string[] | null>(null);
  const [addAlbumIds, setAddAlbumIds] = useState<string[] | null>(null);
  const [promptConfig, setPromptConfig] = useState<{
    title: string;
    subtitle?: string;
    initialValue?: string;
    placeholder?: string;
    confirmLabel?: string;
    onConfirm: (val: string) => Promise<void> | void;
  } | null>(null);

  const [tileContextMenu, setTileContextMenu] = useState<{
    item: PhotoMediaItem;
    x: number;
    y: number;
  } | null>(null);

  // Drag-and-drop & Import state
  const [isDragOver, setIsDragOver] = useState(false);
  const [isImporting, setIsImporting] = useState(false);

  // Timeline Scrubber state
  const [activeYear, setActiveYear] = useState<number | null>(null);
  const [activeMonthBadge, setActiveMonthBadge] = useState<string | null>(null);

  const rootRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const folderInputRef = useRef<HTMLInputElement>(null);
  const sectionRefs = useRef<Map<string, HTMLDivElement>>(new Map());

  const loadData = useCallback(async () => {
    try {
      const [allItems, allFolders, allAlbums] = await Promise.all([
        photosDB.getAll(),
        photosDB.getFolders(),
        photosDB.getAlbums(),
      ]);
      setItems(allItems);
      setFolders(allFolders);
      setAlbums(allAlbums);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
    const unsub = photosDB.subscribe(() => {
      void loadData();
    });
    return unsub;
  }, [loadData]);

  useEffect(() => {
    if (searchQuery) {
      setLocalSearch(searchQuery);
    }
  }, [searchQuery]);

  const pendingOpenPayloadRef = useRef<PendingPhotosOpenPayload | null>(null);

  const openPhotoFromPayload = useCallback(
    (payload: PendingPhotosOpenPayload, pool: PhotoMediaItem[]) => {
      if (!payload || (!payload.title && !payload.url && !payload.id)) return;
      const strippedId = payload.id?.replace(/^gal-/, "");
      const matched = pool.find(
        (it) =>
          (payload.id && (it.id === payload.id || it.id === strippedId)) ||
          (payload.url && it.url === payload.url) ||
          (payload.title && it.title.toLowerCase() === payload.title.toLowerCase()),
      );
      const fallbackUrl = payload.url || payload.thumbnailUrl || "";
      const resolvedItem: PhotoMediaItem | null =
        matched ??
        (fallbackUrl
          ? {
              id: payload.id || `opened-photo-${Date.now()}`,
              title: payload.title || "Photo",
              type: "image",
              url: fallbackUrl,
              thumbnailUrl: payload.thumbnailUrl || fallbackUrl,
              mimeType: payload.mimeType || "image/png",
              size: payload.sizeBytes || 0,
              dateAdded: new Date().toISOString(),
              dateLabel: new Date().toLocaleDateString(),
              year: new Date().getFullYear(),
              month: new Date().getMonth() + 1,
              dimensions: payload.dimensions || { width: 1280, height: 720 },
              aspectRatio:
                payload.dimensions && payload.dimensions.height > 0
                  ? payload.dimensions.width / payload.dimensions.height
                  : 16 / 9,
              description: payload.description,
              source: "imported",
            }
          : null);

      if (!resolvedItem) return;
      setIsSettingsOpen(false);
      setNavSection({ kind: "all" });
      setViewerItem(resolvedItem);
    },
    [],
  );

  useEffect(() => {
    const consumeStoredPayload = () => {
      try {
        const raw = localStorage.getItem(PHOTOS_OPEN_STORAGE_KEY);
        if (raw) {
          localStorage.removeItem(PHOTOS_OPEN_STORAGE_KEY);
          const parsed = JSON.parse(raw) as PendingPhotosOpenPayload;
          if (parsed && (parsed.url || parsed.title || parsed.id)) {
            if (!loading) {
              openPhotoFromPayload(parsed, items);
            } else {
              pendingOpenPayloadRef.current = parsed;
            }
          }
        }
      } catch {
        // ignore storage parse errors
      }
    };

    consumeStoredPayload();

    const onOpenEvent = (e: Event) => {
      const custom = e as CustomEvent<PendingPhotosOpenPayload | undefined>;
      try {
        localStorage.removeItem(PHOTOS_OPEN_STORAGE_KEY);
      } catch {
        // ignore
      }
      if (custom.detail) {
        if (!loading) {
          openPhotoFromPayload(custom.detail, items);
        } else {
          pendingOpenPayloadRef.current = custom.detail;
        }
      } else {
        consumeStoredPayload();
      }
    };

    window.addEventListener("sodium:open-in-photos", onOpenEvent);
    return () => window.removeEventListener("sodium:open-in-photos", onOpenEvent);
  }, [loading, items, openPhotoFromPayload]);

  useEffect(() => {
    if (loading || !pendingOpenPayloadRef.current) return;
    const queued = pendingOpenPayloadRef.current;
    pendingOpenPayloadRef.current = null;
    openPhotoFromPayload(queued, items);
  }, [loading, items, openPhotoFromPayload]);

  // Keep viewer synced with updates (favorites, edits)
  useEffect(() => {
    if (!viewerItem) return;
    const updated = items.find((it) => it.id === viewerItem.id);
    if (updated) {
      setViewerItem(updated);
    }
  }, [items, viewerItem?.id]);

  // Close menus on outside click
  useEffect(() => {
    if (!openMenu && !tileContextMenu) return;
    const handleOutside = () => {
      setOpenMenu(null);
      setTileContextMenu(null);
    };
    window.addEventListener("click", handleOutside);
    return () => window.removeEventListener("click", handleOutside);
  }, [openMenu, tileContextMenu]);

  const handleUpdatePrefs = useCallback((next: PhotosPreferences) => {
    setPrefs(next);
    savePhotosPreferences(next);
  }, []);

  // Import helper (respects active folder/album context!)
  const handleImportFilesList = useCallback(
    async (fileList: FileList | File[]) => {
      const files = Array.from(fileList).filter(
        (f) =>
          f.type.startsWith("image/") ||
          f.type.startsWith("video/") ||
          isPhotosAssociatedFile(f.name),
      );
      if (files.length === 0) {
        showAppToast(
          "Please select image or video files (.png, .jpg, .webp, .svg, .avif, .ico, .mp4, .webm).",
          {
            appName: "Photos",
          },
        );
        return;
      }
      setIsImporting(true);
      try {
        const folderId = navSection.kind === "folder" ? navSection.folderId : undefined;
        const albumId = navSection.kind === "album" ? navSection.albumId : undefined;
        const created = await photosDB.importFiles(files, {
          folderId: folderId ?? null,
          albumId: albumId ?? null,
        });
        showAppToast(
          `Imported ${created.length} ${created.length === 1 ? "item" : "items"} into your Photos library.`,
          { appName: "Photos" },
        );
      } finally {
        setIsImporting(false);
      }
    },
    [navSection],
  );

  // Storage stats
  const storageStats = useMemo(() => {
    let photosBytes = 0;
    let videosBytes = 0;
    let photosCount = 0;
    let videosCount = 0;
    for (const item of items) {
      if (item.type === "video") {
        videosCount += 1;
        videosBytes += item.size || 0;
      } else {
        photosCount += 1;
        photosBytes += item.size || 0;
      }
    }
    const totalBytes = photosBytes + videosBytes;
    const quotaBytes = 5 * 1024 * 1024 * 1024;
    const percent = Math.min(100, Math.max(0.4, (totalBytes / quotaBytes) * 100));
    return {
      photosBytes,
      videosBytes,
      totalBytes,
      photosCount,
      videosCount,
      percent,
    };
  }, [items]);

  // Filtered & Sorted Items
  const visibleItems = useMemo(() => {
    let list = [...items];

    // 1. Sidebar Nav scoping
    switch (navSection.kind) {
      case "favorites":
        list = list.filter((it) => Boolean(it.isFavorite));
        break;
      case "memories":
        list = list.filter(
          (it) => it.isFavorite || it.type === "video" || (it.albumIds?.length ?? 0) > 0,
        );
        break;
      case "folder":
        list = list.filter((it) => it.folderId === navSection.folderId);
        break;
      case "album":
        list = list.filter((it) => it.albumIds?.includes(navSection.albumId));
        break;
      case "my-albums": {
        const myIds = new Set(albums.filter((a) => !a.isShared).map((a) => a.id));
        list = list.filter((it) => it.albumIds?.some((id) => myIds.has(id)));
        break;
      }
      case "shared-albums": {
        const sharedIds = new Set(albums.filter((a) => a.isShared).map((a) => a.id));
        list = list.filter((it) => it.albumIds?.some((id) => sharedIds.has(id)));
        break;
      }
      default:
        break;
    }

    // 2. Top Filter menu
    if (filterMode === "image") list = list.filter((it) => it.type === "image");
    if (filterMode === "video") list = list.filter((it) => it.type === "video");
    if (filterMode === "favorites") list = list.filter((it) => Boolean(it.isFavorite));
    if (filterMode === "imported") list = list.filter((it) => it.source === "imported");

    // 3. Search box query
    const q = localSearch.trim().toLowerCase();
    if (q) {
      list = list.filter((it) => {
        const inTitle = it.title.toLowerCase().includes(q);
        const inDesc = (it.description ?? "").toLowerCase().includes(q);
        const inDate = it.dateLabel.toLowerCase().includes(q);
        const inTags = (it.tags ?? []).some((t) => t.toLowerCase().includes(q));
        return inTitle || inDesc || inDate || inTags;
      });
    }

    // 4. Sort
    list.sort((a, b) => {
      if (sortMode === "oldest") {
        return new Date(a.dateAdded).getTime() - new Date(b.dateAdded).getTime();
      }
      if (sortMode === "name") {
        return a.title.localeCompare(b.title);
      }
      if (sortMode === "size") {
        return (b.size || 0) - (a.size || 0);
      }
      return new Date(b.dateAdded).getTime() - new Date(a.dateAdded).getTime();
    });

    return list;
  }, [items, navSection, albums, filterMode, localSearch, sortMode]);

  const visibleCounts = useMemo(() => {
    const photos = visibleItems.filter((i) => i.type === "image").length;
    const videos = visibleItems.filter((i) => i.type === "video").length;
    return { photos, videos };
  }, [visibleItems]);

  // Group items into Windows 11 Photos date cluster sections
  const dateGroups = useMemo<DateGroup[]>(() => {
    if (sortMode === "name" || sortMode === "size") {
      return visibleItems.length > 0
        ? [
            {
              key: "all-sorted",
              label: sortMode === "name" ? "Sorted alphabetically" : "Sorted by file size",
              shortLabel: "Sorted",
              year: visibleItems[0]?.year ?? 2026,
              items: visibleItems,
            },
          ]
        : [];
    }

    const buckets = new Map<string, PhotoMediaItem[]>();
    for (const item of visibleItems) {
      const d = new Date(item.dateAdded);
      const y = d.getFullYear();
      const m = d.getMonth();
      const key = `${y}-${String(m + 1).padStart(2, "0")}`;
      const existing = buckets.get(key) ?? [];
      existing.push(item);
      buckets.set(key, existing);
    }

    const result: DateGroup[] = [];
    for (const [key, groupItems] of buckets.entries()) {
      const sortedDates = [...groupItems].sort(
        (a, b) => new Date(a.dateAdded).getTime() - new Date(b.dateAdded).getTime(),
      );
      const firstDate = new Date(sortedDates[0]!.dateAdded);
      const lastDate = new Date(sortedDates[sortedDates.length - 1]!.dateAdded);
      const monthName = firstDate.toLocaleDateString("en-US", { month: "long" });
      const year = firstDate.getFullYear();
      const shortLabel = `${monthName} ${year}`;
      let label = shortLabel;

      if (groupItems.length >= 3 && firstDate.getDate() !== lastDate.getDate()) {
        const firstStr = firstDate.toLocaleDateString("en-US", {
          month: "long",
          day: "numeric",
          year: "numeric",
        });
        const lastStr = lastDate.toLocaleDateString("en-US", {
          month: "long",
          day: "numeric",
          year: "numeric",
        });
        label = `${firstStr} - ${lastStr}`;
      } else if (groupItems.length === 1) {
        label = firstDate.toLocaleDateString("en-US", {
          month: "long",
          day: "numeric",
          year: "numeric",
        });
      }

      result.push({
        key,
        label,
        shortLabel,
        year,
        items: groupItems,
      });
    }
    return result;
  }, [visibleItems, sortMode]);

  const timelineYears = useMemo(() => {
    const yrs = Array.from(new Set(dateGroups.map((g) => g.year))).sort((a, b) => b - a);
    return yrs;
  }, [dateGroups]);

  useEffect(() => {
    if (timelineYears.length > 0 && activeYear === null) {
      setActiveYear(timelineYears[0]!);
      setActiveMonthBadge(dateGroups[0]?.shortLabel ?? null);
    }
  }, [timelineYears, activeYear, dateGroups]);

  const handleScrollTimeline = () => {
    const container = scrollRef.current;
    if (!container || dateGroups.length === 0) return;
    const containerTop = container.getBoundingClientRect().top;
    let closestGroup = dateGroups[0]!;
    let closestDist = Infinity;

    for (const group of dateGroups) {
      const el = sectionRefs.current.get(group.key);
      if (!el) continue;
      const dist = Math.abs(el.getBoundingClientRect().top - (containerTop + 60));
      if (dist < closestDist) {
        closestDist = dist;
        closestGroup = group;
      }
    }
    setActiveYear(closestGroup.year);
    setActiveMonthBadge(closestGroup.shortLabel);
  };

  const jumpToYear = (year: number) => {
    const match = dateGroups.find((g) => g.year === year);
    if (!match) return;
    const el = sectionRefs.current.get(match.key);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
      setActiveYear(year);
      setActiveMonthBadge(match.shortLabel);
    }
  };

  // Current Header Title & Icon
  const viewHeaderInfo = useMemo(() => {
    switch (navSection.kind) {
      case "memories":
        return {
          title: "Memories",
          icon: <Sparkles className="w-5 h-5 text-[#0078d4] dark:text-[#4cc2ff]" />,
        };
      case "my-albums":
        return {
          title: "My Albums",
          icon: <Images className="w-5 h-5 text-[#0078d4] dark:text-[#4cc2ff]" />,
        };
      case "shared-albums":
        return {
          title: "Shared Albums",
          icon: <Users className="w-5 h-5 text-[#0078d4] dark:text-[#4cc2ff]" />,
        };
      case "album": {
        const found = albums.find((a) => a.id === navSection.albumId);
        return {
          title: found?.name ?? "Album",
          icon: <ImageIcon className="w-5 h-5 text-[#0078d4] dark:text-[#4cc2ff]" />,
        };
      }
      case "favorites":
        return {
          title: "Favorites",
          icon: <Heart className="w-5 h-5 text-rose-500 fill-rose-500" />,
        };
      case "folders":
        return {
          title: "Folders",
          icon: <Folder className="w-5 h-5 text-amber-500" />,
        };
      case "folder": {
        const found = folders.find((f) => f.id === navSection.folderId);
        return {
          title: found?.name ?? "Folder",
          icon: <FolderOpen className="w-5 h-5 text-amber-500" />,
        };
      }
      default:
        return {
          title: "All Photos",
          icon: <Images className="w-5 h-5 text-[#0078d4] dark:text-[#4cc2ff]" />,
        };
    }
  }, [navSection, albums, folders]);

  const toggleSelectItem = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleDownloadItem = (item: PhotoMediaItem) => {
    try {
      const a = document.createElement("a");
      a.href = item.url;
      const ext = item.type === "video" ? "mp4" : "jpg";
      a.download = `${item.title}.${ext}`;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } catch {
      showAppToast("Started download.", { appName: "Photos" });
    }
  };

  const handleDeleteIds = async (ids: string[]) => {
    if (ids.length === 0) return;
    await photosDB.deleteMany(ids);
    if (viewerItem && ids.includes(viewerItem.id)) {
      setViewerItem(null);
    }
    setSelectedIds(new Set());
    setIsSelectMode(false);
    showAppToast(`Removed ${ids.length} ${ids.length === 1 ? "item" : "items"}.`, {
      appName: "Photos",
    });
  };

  const renderFolderIcon = (iconType: PhotoFolder["iconType"]) => {
    switch (iconType) {
      case "desktop":
        return <Monitor className="w-4 h-4 shrink-0 text-neutral-400" />;
      case "downloads":
        return <Download className="w-4 h-4 shrink-0 text-neutral-400" />;
      case "icloud":
        return <PhotosCloudBurstIcon className="w-4 h-4 shrink-0" />;
      case "onedrive":
        return <Cloud className="w-4 h-4 shrink-0 text-[#38bdf8]" />;
      default:
        return <Folder className="w-4 h-4 shrink-0 text-amber-400" />;
    }
  };

  const renderImportDropdown = (align: "right" | "left" = "right") => (
    <div
      className={`absolute top-full mt-1.5 z-50 ${align === "right" ? "right-0" : "left-0"}`}
      onClick={(e) => e.stopPropagation()}
    >
      <motion.div
        {...menuMotionProps}
        className={`${flyoutPanelClassName} w-[250px] p-1.5`}
        style={motionFlyoutStyle}
      >
        <button
          type="button"
          onClick={() => {
            setOpenMenu(null);
            fileInputRef.current?.click();
          }}
          className="w-full h-9 px-2.5 rounded-[5px] flex items-center gap-2.5 text-[12.5px] hover:bg-black/5 dark:hover:bg-white/[0.08] text-left cursor-pointer"
        >
          <ImagePlus className="w-4 h-4 text-[#0078d4] dark:text-[#4cc2ff] shrink-0" />
          <div className="min-w-0">
            <div className="font-medium truncate">From this device</div>
            <div className="text-[10.5px] text-neutral-500 dark:text-neutral-400 truncate">
              Select photos or videos
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => {
            setOpenMenu(null);
            folderInputRef.current?.click();
          }}
          className="w-full h-9 px-2.5 rounded-[5px] flex items-center gap-2.5 text-[12.5px] hover:bg-black/5 dark:hover:bg-white/[0.08] text-left cursor-pointer"
        >
          <FolderOpen className="w-4 h-4 text-amber-500 shrink-0" />
          <div className="min-w-0">
            <div className="font-medium truncate">Import folder</div>
            <div className="text-[10.5px] text-neutral-500 dark:text-neutral-400 truncate">
              Add all media from a folder
            </div>
          </div>
        </button>

        {navigate && (
          <button
            type="button"
            onClick={() => {
              setOpenMenu(null);
              navigate("/camera");
            }}
            className="w-full h-8 px-2.5 rounded-[5px] flex items-center justify-between text-[12.5px] hover:bg-black/5 dark:hover:bg-white/[0.08] text-left cursor-pointer"
          >
            <span className="flex items-center gap-2.5">
              <Camera className="w-4 h-4 text-neutral-500 dark:text-neutral-300 shrink-0" />
              <span>Open Camera</span>
            </span>
            <ExternalLink className="w-3 h-3 opacity-50" />
          </button>
        )}

        <div className="my-1 h-[1px] bg-black/[0.07] dark:bg-white/[0.08]" />

        <button
          type="button"
          onClick={async () => {
            setOpenMenu(null);
            await photosDB.restoreSamples();
            showAppToast("Added sample photos and videos.", { appName: "Photos" });
          }}
          className="w-full h-8 px-2.5 rounded-[5px] flex items-center gap-2.5 text-[12.5px] hover:bg-black/5 dark:hover:bg-white/[0.08] text-left cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5 text-neutral-500 dark:text-neutral-300 shrink-0" />
          <span>Load sample collection</span>
        </button>
      </motion.div>
    </div>
  );

  const effectiveIsCompact = isInsideWindowFrame ? Boolean(frameCompactWindow) : false;
  const effectiveIsCollapsed = isInsideWindowFrame
    ? Boolean(frameSidebarCollapsed)
    : isSidebarCollapsed;
  const effectiveIsDrawerOpen = isInsideWindowFrame ? Boolean(frameDrawerOpen) : isMobileDrawerOpen;

  const closeSidebarDrawer = () => {
    if (isInsideWindowFrame) {
      frameCloseDrawer?.();
    } else {
      setIsMobileDrawerOpen(false);
    }
  };

  const selectNavSection = (next: NavSection) => {
    setIsSettingsOpen(false);
    setNavSection(next);
    closeSidebarDrawer();
  };

  const showNavTooltip = (label: string, e: React.MouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setTooltip({
      label,
      top: rect.top + rect.height / 2,
      left: rect.right + 10,
    });
  };

  const embeddedSurfaceStyle = isInsideWindowFrame
    ? getWindowSidebarSurfaceStyle(effectiveTheme)
    : getWindowStandaloneSidebarSurfaceStyle(effectiveTheme);

  const mainContentSurfaceStyle = getWindowMainContentSurfaceStyle(effectiveTheme);

  const overlaySurfaceStyle = getWindowOverlaySidebarSurfaceStyle(effectiveTheme);

  const navSectionKey =
    navSection.kind === "album"
      ? `album:${navSection.albumId}`
      : navSection.kind === "folder"
        ? `folder:${navSection.folderId}`
        : navSection.kind;
  const indicatorDependencyKey = `${navSectionKey}|${effectiveIsCollapsed}|${isIcloudExpanded}|${isFoldersExpanded}|${isSettingsOpen}|${effectiveIsDrawerOpen}|${albums.length}|${folders.length}`;

  // Memories curated groups
  const memoryGroups = useMemo(() => {
    const favs = items.filter((i) => i.isFavorite);
    const videos = items.filter((i) => i.type === "video");
    const scenic = items.filter((i) =>
      i.tags?.some((t) => /mountain|ocean|sky|aurora|desert|nature|vietnam|japan/i.test(t)),
    );
    const recent = items.slice(0, 8);
    return [
      {
        id: "mem-highlights",
        title: "Favorite Moments",
        subtitle: `${favs.length} curated highlights`,
        items: favs,
        cover: favs[0]?.thumbnailUrl || favs[0]?.url,
      },
      {
        id: "mem-videos",
        title: "Motion & Video Reels",
        subtitle: `${videos.length} captured clips`,
        items: videos,
        cover: videos[0]?.thumbnailUrl || videos[0]?.url,
      },
      {
        id: "mem-scenic",
        title: "Mountains & Horizons",
        subtitle: `${scenic.length} scenic captures`,
        items: scenic,
        cover: scenic[0]?.thumbnailUrl || scenic[0]?.url,
      },
      {
        id: "mem-recent",
        title: "Recent Imports & Shots",
        subtitle: `${recent.length} latest items`,
        items: recent,
        cover: recent[0]?.thumbnailUrl || recent[0]?.url,
      },
    ];
  }, [items]);

  const rowHeightPx = DENSITY_ROW_HEIGHT[prefs.density];
  const currentAlbumsToShow = useMemo(() => {
    if (navSection.kind === "my-albums") return albums.filter((a) => !a.isShared);
    if (navSection.kind === "shared-albums") return albums.filter((a) => a.isShared);
    return [];
  }, [navSection.kind, albums]);

  const renderSidebarBody = (
    collapsed: boolean,
    navContainerRef: React.RefObject<HTMLDivElement | null>,
  ) => (
    <div ref={navContainerRef} className="relative flex-1 min-h-0 flex flex-col overflow-hidden">
      <PhotosMorphingVerticalIndicator
        containerRef={navContainerRef}
        dependencyKey={indicatorDependencyKey}
        reduceMotion={!animateControls}
      />

      <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar px-2 pb-2 space-y-1">
        {/* All Photos */}
        <button
          type="button"
          data-nav-active={!isSettingsOpen && navSection.kind === "all" ? "true" : undefined}
          onClick={() => selectNavSection({ kind: "all" })}
          onMouseEnter={collapsed ? (e) => showNavTooltip("All Photos", e) : undefined}
          onMouseLeave={collapsed ? () => setTooltip(null) : undefined}
          aria-label="All Photos"
          aria-current={!isSettingsOpen && navSection.kind === "all" ? "page" : undefined}
          className={`sidebar-nav-item relative w-full h-[32px] flex items-center ${
            collapsed ? "justify-center px-0" : "gap-3 px-3"
          } rounded-[6px] text-[13px] text-left transition-colors cursor-pointer border-none ${
            !isSettingsOpen && navSection.kind === "all"
              ? "bg-black/5 dark:bg-white/[0.08] font-medium text-black dark:text-white shadow-xs"
              : "text-black/80 dark:text-[#cccccc] hover:bg-black/5 dark:hover:bg-white/[0.05] hover:text-black dark:hover:text-white font-normal"
          }`}
        >
          <Images className="w-4 h-4 shrink-0" />
          {!collapsed && <span className="truncate">All Photos</span>}
        </button>

        {/* OneDrive - Personal + Memories */}
        {!collapsed && (
          <div className="pt-2 pb-0.5 px-3 flex items-center gap-2.5 text-[12px] font-semibold text-black/55 dark:text-white/55">
            <Cloud className="w-3.5 h-3.5 text-[#0078d4] dark:text-[#38bdf8] shrink-0" />
            <span className="truncate">OneDrive - Personal</span>
          </div>
        )}

        <button
          type="button"
          data-nav-active={!isSettingsOpen && navSection.kind === "memories" ? "true" : undefined}
          onClick={() => selectNavSection({ kind: "memories" })}
          onMouseEnter={collapsed ? (e) => showNavTooltip("Memories", e) : undefined}
          onMouseLeave={collapsed ? () => setTooltip(null) : undefined}
          aria-label="Memories"
          aria-current={!isSettingsOpen && navSection.kind === "memories" ? "page" : undefined}
          className={`sidebar-nav-item relative w-full h-[32px] flex items-center ${
            collapsed ? "justify-center px-0" : "gap-3 pl-7 pr-3"
          } rounded-[6px] text-[13px] text-left transition-colors cursor-pointer border-none ${
            !isSettingsOpen && navSection.kind === "memories"
              ? "bg-black/5 dark:bg-white/[0.08] font-medium text-black dark:text-white shadow-xs"
              : "text-black/80 dark:text-[#cccccc] hover:bg-black/5 dark:hover:bg-white/[0.05] hover:text-black dark:hover:text-white font-normal"
          }`}
        >
          <Sparkles className="w-4 h-4 shrink-0" />
          {!collapsed && <span className="truncate">Memories</span>}
        </button>

        {/* iCloud / Albums Group */}
        {!collapsed ? (
          <div className="pt-1 space-y-0.5">
            <button
              type="button"
              onClick={() => setIsIcloudExpanded((v) => !v)}
              className="w-full h-[32px] px-3 rounded-[6px] flex items-center justify-between text-[13px] text-black/80 dark:text-[#cccccc] hover:bg-black/5 dark:hover:bg-white/[0.05] hover:text-black dark:hover:text-white cursor-pointer border-none"
            >
              <span className="flex items-center gap-3 truncate">
                <PhotosCloudBurstIcon className="w-4 h-4 shrink-0" />
                <span className="truncate">iCloud Photos</span>
              </span>
              {isIcloudExpanded ? (
                <ChevronUp className="w-3.5 h-3.5 opacity-60 shrink-0" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5 opacity-60 shrink-0" />
              )}
            </button>

            {isIcloudExpanded && (
              <div className="space-y-0.5">
                <div className="flex items-center">
                  <button
                    type="button"
                    data-nav-active={
                      !isSettingsOpen && navSection.kind === "my-albums" ? "true" : undefined
                    }
                    onClick={() => selectNavSection({ kind: "my-albums" })}
                    className={`sidebar-nav-item relative flex-1 h-[32px] pl-7 pr-2 rounded-[6px] flex items-center justify-between text-[12.5px] transition-colors cursor-pointer border-none ${
                      !isSettingsOpen && navSection.kind === "my-albums"
                        ? "bg-black/5 dark:bg-white/[0.08] font-medium text-black dark:text-white shadow-xs"
                        : "text-black/80 dark:text-[#cccccc] hover:bg-black/5 dark:hover:bg-white/[0.05] hover:text-black dark:hover:text-white"
                    }`}
                  >
                    <span className="flex items-center gap-2.5 truncate">
                      <ImageIcon className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">My Albums</span>
                    </span>
                    <ChevronDown className="w-3.5 h-3.5 opacity-55 shrink-0" />
                  </button>
                  <button
                    type="button"
                    title="Create album"
                    onClick={() =>
                      setPromptConfig({
                        title: "New album",
                        subtitle: "Group photos and videos into a custom album.",
                        placeholder: "Album name...",
                        confirmLabel: "Create",
                        onConfirm: async (name) => {
                          const album = await photosDB.createAlbum(name, false);
                          setPromptConfig(null);
                          selectNavSection({ kind: "album", albumId: album.id });
                        },
                      })
                    }
                    className="w-7 h-7 rounded-[5px] flex items-center justify-center hover:bg-black/[0.06] dark:hover:bg-white/[0.08] opacity-70 hover:opacity-100 cursor-pointer border-none"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>

                {albums
                  .filter((a) => !a.isShared)
                  .map((album) => {
                    const isActive =
                      !isSettingsOpen &&
                      navSection.kind === "album" &&
                      navSection.albumId === album.id;
                    return (
                      <button
                        key={album.id}
                        type="button"
                        data-nav-active={isActive ? "true" : undefined}
                        onClick={() => selectNavSection({ kind: "album", albumId: album.id })}
                        className={`sidebar-nav-item relative w-full h-[30px] pl-11 pr-2.5 rounded-[6px] flex items-center justify-between text-[12px] transition-colors cursor-pointer border-none ${
                          isActive
                            ? "bg-black/5 dark:bg-white/[0.08] font-medium text-black dark:text-white shadow-xs"
                            : "text-black/75 dark:text-[#b5b5b5] hover:bg-black/5 dark:hover:bg-white/[0.05] hover:text-black dark:hover:text-white"
                        }`}
                      >
                        <span className="truncate">{album.name}</span>
                      </button>
                    );
                  })}

                <button
                  type="button"
                  data-nav-active={
                    !isSettingsOpen && navSection.kind === "shared-albums" ? "true" : undefined
                  }
                  onClick={() => selectNavSection({ kind: "shared-albums" })}
                  className={`sidebar-nav-item relative w-full h-[32px] pl-7 pr-2.5 rounded-[6px] flex items-center justify-between text-[12.5px] transition-colors cursor-pointer border-none ${
                    !isSettingsOpen && navSection.kind === "shared-albums"
                      ? "bg-black/5 dark:bg-white/[0.08] font-medium text-black dark:text-white shadow-xs"
                      : "text-black/80 dark:text-[#cccccc] hover:bg-black/5 dark:hover:bg-white/[0.05] hover:text-black dark:hover:text-white"
                  }`}
                >
                  <span className="flex items-center gap-2.5 truncate">
                    <Users className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">Shared Albums</span>
                  </span>
                  <ChevronDown className="w-3.5 h-3.5 opacity-55 shrink-0" />
                </button>
              </div>
            )}
          </div>
        ) : (
          <button
            type="button"
            data-nav-active={
              !isSettingsOpen &&
              (navSection.kind === "my-albums" ||
                navSection.kind === "shared-albums" ||
                navSection.kind === "album")
                ? "true"
                : undefined
            }
            onClick={() => selectNavSection({ kind: "my-albums" })}
            onMouseEnter={(e) => showNavTooltip("Albums", e)}
            onMouseLeave={() => setTooltip(null)}
            aria-label="Albums"
            className={`sidebar-nav-item relative w-full h-[32px] flex items-center justify-center rounded-[6px] cursor-pointer border-none ${
              !isSettingsOpen &&
              (navSection.kind === "my-albums" ||
                navSection.kind === "shared-albums" ||
                navSection.kind === "album")
                ? "bg-black/5 dark:bg-white/[0.08] text-black dark:text-white shadow-xs"
                : "text-black/80 dark:text-[#cccccc] hover:bg-black/5 dark:hover:bg-white/[0.05]"
            }`}
          >
            <PhotosCloudBurstIcon className="w-4 h-4 shrink-0" />
          </button>
        )}

        {/* Favorites */}
        <button
          type="button"
          data-nav-active={!isSettingsOpen && navSection.kind === "favorites" ? "true" : undefined}
          onClick={() => selectNavSection({ kind: "favorites" })}
          onMouseEnter={collapsed ? (e) => showNavTooltip("Favorites", e) : undefined}
          onMouseLeave={collapsed ? () => setTooltip(null) : undefined}
          aria-label="Favorites"
          aria-current={!isSettingsOpen && navSection.kind === "favorites" ? "page" : undefined}
          className={`sidebar-nav-item relative w-full h-[32px] flex items-center ${
            collapsed ? "justify-center px-0" : "gap-3 px-3"
          } rounded-[6px] text-[13px] text-left transition-colors cursor-pointer border-none ${
            !isSettingsOpen && navSection.kind === "favorites"
              ? "bg-black/5 dark:bg-white/[0.08] font-medium text-black dark:text-white shadow-xs"
              : "text-black/80 dark:text-[#cccccc] hover:bg-black/5 dark:hover:bg-white/[0.05] hover:text-black dark:hover:text-white font-normal"
          }`}
        >
          <Heart
            className={`w-4 h-4 shrink-0 ${
              navSection.kind === "favorites" ? "fill-rose-500 text-rose-500" : "opacity-85"
            }`}
          />
          {!collapsed && <span className="truncate">Favorites</span>}
        </button>

        {/* Folders Section */}
        {!collapsed ? (
          <div className="pt-1 space-y-0.5">
            <div className="flex items-center">
              <button
                type="button"
                onClick={() => setIsFoldersExpanded((v) => !v)}
                className="flex-1 h-[32px] px-3 rounded-[6px] flex items-center justify-between text-[13px] text-black/80 dark:text-[#cccccc] hover:bg-black/5 dark:hover:bg-white/[0.05] hover:text-black dark:hover:text-white cursor-pointer border-none"
              >
                <span className="flex items-center gap-3 truncate">
                  <Folder className="w-4 h-4 shrink-0" />
                  <span className="truncate">Folders</span>
                </span>
                {isFoldersExpanded ? (
                  <ChevronUp className="w-3.5 h-3.5 opacity-60 shrink-0" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5 opacity-60 shrink-0" />
                )}
              </button>
              <button
                type="button"
                title="New folder"
                onClick={() =>
                  setPromptConfig({
                    title: "New folder",
                    subtitle: "Create a folder inside Photos library.",
                    placeholder: "Folder name...",
                    confirmLabel: "Create",
                    onConfirm: async (name) => {
                      const f = await photosDB.createFolder(name);
                      setPromptConfig(null);
                      selectNavSection({ kind: "folder", folderId: f.id });
                    },
                  })
                }
                className="w-7 h-7 rounded-[5px] flex items-center justify-center hover:bg-black/[0.06] dark:hover:bg-white/[0.08] opacity-70 hover:opacity-100 cursor-pointer border-none"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>

            {isFoldersExpanded && (
              <div className="space-y-0.5">
                {folders.map((folder) => {
                  const isActive =
                    !isSettingsOpen &&
                    navSection.kind === "folder" &&
                    navSection.folderId === folder.id;
                  return (
                    <button
                      key={folder.id}
                      type="button"
                      data-nav-active={isActive ? "true" : undefined}
                      onClick={() => selectNavSection({ kind: "folder", folderId: folder.id })}
                      className={`sidebar-nav-item relative w-full h-[32px] pl-6 pr-2.5 rounded-[6px] flex items-center justify-between text-[12.5px] transition-colors cursor-pointer border-none ${
                        isActive
                          ? "bg-black/5 dark:bg-white/[0.08] font-medium text-black dark:text-white shadow-xs"
                          : "text-black/80 dark:text-[#cccccc] hover:bg-black/5 dark:hover:bg-white/[0.05] hover:text-black dark:hover:text-white"
                      }`}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        {renderFolderIcon(folder.iconType)}
                        <span className="truncate">{folder.name}</span>
                      </span>
                      <ChevronDown className="w-3.5 h-3.5 opacity-45 shrink-0" />
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
          <button
            type="button"
            data-nav-active={!isSettingsOpen && navSection.kind === "folder" ? "true" : undefined}
            onClick={() => {
              const first = folders[0];
              if (first) selectNavSection({ kind: "folder", folderId: first.id });
            }}
            onMouseEnter={(e) => showNavTooltip("Folders", e)}
            onMouseLeave={() => setTooltip(null)}
            aria-label="Folders"
            className={`sidebar-nav-item relative w-full h-[32px] flex items-center justify-center rounded-[6px] cursor-pointer border-none ${
              !isSettingsOpen && navSection.kind === "folder"
                ? "bg-black/5 dark:bg-white/[0.08] text-black dark:text-white shadow-xs"
                : "text-black/80 dark:text-[#cccccc] hover:bg-black/5 dark:hover:bg-white/[0.05]"
            }`}
          >
            <Folder className="w-4 h-4 shrink-0" />
          </button>
        )}
      </div>

      {/* Bottom OneDrive Storage Widget + Settings Footer matching Feedback Hub */}
      <div className="shrink-0">
        {!collapsed && (
          <div className="px-3 py-2.5 border-t border-black/[0.06] dark:border-white/[0.07]">
            <button
              type="button"
              onClick={() => setIsStorageExpanded((s) => !s)}
              className="w-full flex items-center justify-between text-[12px] font-medium hover:opacity-85 cursor-pointer border-none bg-transparent"
            >
              <span className="flex items-center gap-2 truncate">
                <Cloud className="w-3.5 h-3.5 text-[#0078d4] dark:text-[#4cc2ff] shrink-0" />
                <span className="truncate">OneDrive - Personal</span>
              </span>
              {isStorageExpanded ? (
                <ChevronDown className="w-3.5 h-3.5 opacity-65 shrink-0" />
              ) : (
                <ChevronRight className="w-3.5 h-3.5 opacity-65 shrink-0" />
              )}
            </button>

            {isStorageExpanded && (
              <button
                type="button"
                onClick={() => {
                  setIsSettingsOpen(true);
                  closeSidebarDrawer();
                }}
                className="w-full mt-2 text-left space-y-1.5 group cursor-pointer border-none bg-transparent"
              >
                <div className="h-[3px] w-full rounded-full bg-black/15 dark:bg-white/20 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#0067b8] dark:bg-[#4cc2ff] transition-all"
                    style={{ width: `${Math.max(4, storageStats.percent)}%` }}
                  />
                </div>
                <div className="text-[11px] text-neutral-600 dark:text-neutral-300 tabular-nums underline-offset-2 group-hover:underline">
                  {formatStorageBytes(storageStats.totalBytes)} used of 5 GB (
                  {storageStats.percent.toFixed(1)}%)
                </div>
              </button>
            )}
          </div>
        )}

        <div className="p-2 border-t border-black/[0.06] dark:border-white/[0.07]">
          <button
            type="button"
            data-nav-active={isSettingsOpen ? "true" : undefined}
            onClick={() => {
              setIsSettingsOpen(true);
              closeSidebarDrawer();
            }}
            onMouseEnter={collapsed ? (e) => showNavTooltip("Settings", e) : undefined}
            onMouseLeave={collapsed ? () => setTooltip(null) : undefined}
            aria-label="Settings"
            className={`sidebar-nav-item relative w-full h-[32px] flex items-center ${
              collapsed ? "justify-center px-0" : "gap-3 px-3"
            } rounded-[6px] text-[13px] text-left transition-colors cursor-pointer border-none ${
              isSettingsOpen
                ? "bg-black/5 dark:bg-white/[0.08] text-black dark:text-white font-medium shadow-xs"
                : "text-black/80 dark:text-[#cccccc] hover:bg-black/5 dark:hover:bg-white/[0.05] hover:text-black dark:hover:text-white font-normal"
            }`}
          >
            <FluentSettingsIcon className="w-[18px] h-[18px] shrink-0 settings-spin-icon text-black dark:text-white" />
            {!collapsed && <span className="truncate">Settings</span>}
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div
      ref={rootRef}
      style={{
        ...(!isInsideWindowFrame ? getWindowFrameSurfaceStyle(effectiveTheme) : {}),
        fontFamily:
          "'Segoe UI Variable Display', 'Segoe UI Variable Text', 'Segoe UI', 'Be Vietnam Pro', system-ui, sans-serif",
      }}
      className={`${isDark ? "dark" : ""} w-full h-full relative flex flex-col overflow-hidden bg-transparent text-[#18181b] dark:text-[#f3f3f3] select-none`}
      onDragOver={(e) => {
        e.preventDefault();
        if (e.dataTransfer.types.includes("Files")) {
          setIsDragOver(true);
        }
      }}
      onDragLeave={(e) => {
        if (!rootRef.current?.contains(e.relatedTarget as Node | null)) {
          setIsDragOver(false);
        }
      }}
      onDrop={(e) => {
        e.preventDefault();
        setIsDragOver(false);
        if (e.dataTransfer.files?.length) {
          void handleImportFilesList(e.dataTransfer.files);
        }
      }}
    >
      {/* Hidden native file & folder inputs */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*,video/*,.png,.jpg,.jpeg,.webp,.svg,.avif,.ico"
        multiple
        className="hidden"
        onChange={(e) => {
          if (e.target.files?.length) {
            void handleImportFilesList(e.target.files);
            e.target.value = "";
          }
        }}
      />
      <input
        ref={folderInputRef}
        type="file"
        multiple
        {...({ webkitdirectory: "", directory: "" } as React.InputHTMLAttributes<HTMLInputElement>)}
        className="hidden"
        onChange={(e) => {
          if (e.target.files?.length) {
            void handleImportFilesList(e.target.files);
            e.target.value = "";
          }
        }}
      />

      {/* Standalone compact top bar when rendered outside WindowFrame (mobile or browser mode) */}
      {!isInsideWindowFrame && (
        <header
          style={getWindowStandaloneSidebarSurfaceStyle(effectiveTheme)}
          className="h-11 px-2.5 border-b border-black/[0.06] dark:border-white/[0.06] flex items-center justify-between gap-2 shrink-0"
        >
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setIsMobileDrawerOpen((v) => !v)}
              aria-label="Toggle navigation"
              className="md:hidden w-8 h-8 rounded-[6px] flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer border-none bg-transparent"
            >
              <Menu className="w-4 h-4 stroke-[1.75]" />
            </button>
            <Fluent3DPhotosIcon className="w-4 h-4 shrink-0" />
            <span className="text-[13px] font-semibold">Photos</span>
          </div>
          <button
            type="button"
            onClick={() => setIsSettingsOpen(true)}
            className="w-8 h-8 rounded-[6px] flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer border-none bg-transparent"
            aria-label="Photos settings"
          >
            <FluentSettingsIcon className="w-[18px] h-[18px] text-black dark:text-white" />
          </button>
        </header>
      )}

      {/* Main Split Workspace */}
      <div className="flex-1 min-h-0 flex relative overflow-hidden">
        {/* Desktop / Wide-Window WinUI 3 Embedded NavigationView (Mica translucent surface matching Feedback Hub) */}
        {!effectiveIsCompact && (
          <aside
            aria-label="Photos navigation"
            style={embeddedSurfaceStyle}
            className={`${
              isInsideWindowFrame ? "flex" : "hidden md:flex"
            } relative z-20 h-full flex-col pt-1.5 text-[#111827] dark:text-white select-none shrink-0 overflow-hidden transition-[width] duration-150 ${
              effectiveIsCollapsed ? "w-[52px]" : "w-[248px]"
            }`}
          >
            {!isInsideWindowFrame && (
              <div
                className={`pt-0.5 pb-1.5 flex items-center ${
                  effectiveIsCollapsed ? "justify-center px-1" : "gap-1.5 px-2.5"
                } shrink-0`}
              >
                <button
                  type="button"
                  onClick={() => setIsSidebarCollapsed((v) => !v)}
                  aria-label={effectiveIsCollapsed ? "Expand navigation" : "Collapse navigation"}
                  className="w-8 h-8 rounded-[6px] flex items-center justify-center hover:bg-black/[0.06] dark:hover:bg-white/10 transition-colors cursor-pointer border-none bg-transparent shrink-0"
                >
                  <Menu className="w-4 h-4 stroke-[1.75]" />
                </button>
                {!effectiveIsCollapsed && (
                  <div className="flex items-center gap-2 min-w-0 px-1">
                    <Fluent3DPhotosIcon className="w-4 h-4 shrink-0" />
                    <span className="text-[13px] font-semibold truncate">Photos</span>
                  </div>
                )}
              </div>
            )}
            {renderSidebarBody(effectiveIsCollapsed, desktopNavRef)}
          </aside>
        )}

        {/* Compact-Window / Mobile Overlay Hamburger Drawer matching Feedback Hub */}
        <AnimatePresence>
          {effectiveIsDrawerOpen && (
            <div
              className={`${isInsideWindowFrame ? "" : "md:hidden "}absolute inset-0 z-[150] flex`}
            >
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.16 }}
                onClick={closeSidebarDrawer}
                className="absolute inset-0 bg-black/35 backdrop-blur-[2px]"
              />
              <motion.aside
                aria-label="Photos navigation"
                initial={{ x: -260 }}
                animate={{ x: 0 }}
                exit={{ x: -260 }}
                transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                style={overlaySurfaceStyle}
                className="relative z-10 w-[252px] max-w-[82%] h-full flex flex-col border-r border-[#e5e5e5] dark:border-[#2e2e2e] text-[#111827] dark:text-white select-none shadow-xl"
              >
                <div className="px-2.5 pt-2.5 pb-2 flex items-center justify-between gap-2 shrink-0">
                  <div className="flex items-center gap-2 px-1">
                    <Fluent3DPhotosIcon className="w-4 h-4 shrink-0" />
                    <span className="text-[13px] font-semibold truncate">Photos</span>
                  </div>
                  <button
                    type="button"
                    onClick={closeSidebarDrawer}
                    aria-label="Close navigation"
                    className="w-8 h-8 rounded-[6px] flex items-center justify-center text-black dark:text-white hover:bg-black/5 dark:hover:bg-white/10 transition-colors cursor-pointer border-none bg-transparent shrink-0"
                  >
                    <X className="w-4 h-4 stroke-[1.75]" />
                  </button>
                </div>
                {renderSidebarBody(false, drawerNavRef)}
              </motion.aside>
            </div>
          )}
        </AnimatePresence>

        {/* Collapsed hover tooltip */}
        {effectiveIsCollapsed && tooltip && !effectiveIsCompact && (
          <div
            style={{ top: tooltip.top, left: tooltip.left }}
            className="fixed -translate-y-1/2 z-[9999] pointer-events-none px-2.5 py-1 rounded-[5px] bg-[#2c3037] text-white text-[11.5px] font-medium shadow-md border border-white/10 whitespace-nowrap"
          >
            {tooltip.label}
          </div>
        )}

        {/* Main Content Canvas (Mica Content Pane with rounded-tl-[8px] matching Feedback Hub) */}
        <div
          style={mainContentSurfaceStyle}
          className={`flex-1 min-w-0 h-full relative flex flex-col overflow-hidden ${
            isInsideWindowFrame ? "rounded-tl-[8px]" : ""
          }`}
        >
          {/* Scrollable Library or Settings Content */}
          <div
            ref={scrollRef}
            onScroll={isSettingsOpen ? undefined : handleScrollTimeline}
            className={
              isSettingsOpen
                ? "flex-1 overflow-y-auto px-5 sm:px-10 py-6 sm:py-8"
                : "flex-1 overflow-y-auto pl-6 pr-12 py-5 space-y-5"
            }
          >
            <AnimatePresence
              mode="wait"
              initial={false}
              onExitComplete={() => {
                if (scrollRef.current) scrollRef.current.scrollTop = 0;
              }}
            >
              {isSettingsOpen ? (
                <motion.div
                  key="photos-page-settings"
                  initial={!animateControls ? false : { opacity: 0, y: 52 }}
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
                    !animateControls ? { duration: 0 } : { duration: 0.34, ease: [0.16, 1, 0.3, 1] }
                  }
                  className="w-full max-w-[920px] mx-auto"
                >
                  <div className="max-w-[660px] space-y-7">
                    <h1
                      style={{ color: palette.text }}
                      className="text-[26px] sm:text-[28px] font-semibold tracking-tight"
                    >
                      Settings
                    </h1>

                    {/* App theme (Radio Buttons matching Feedback Hub General theme) */}
                    <section className="space-y-3">
                      <div className="space-y-0.5">
                        <h2 style={{ color: palette.text }} className="text-[16px] font-semibold">
                          App theme
                        </h2>
                        <p style={{ color: palette.textMuted }} className="text-[12.5px]">
                          Choose Day, Night, or match your Sodium OS system theme across Photos.
                        </p>
                      </div>

                      <div role="radiogroup" aria-label="App theme" className="space-y-2.5 pt-1">
                        {(
                          [
                            { value: "system", label: "Use system setting" },
                            { value: "light", label: "Day" },
                            { value: "dark", label: "Night" },
                          ] as const
                        ).map((opt) => {
                          const selected = prefs.themeOverride === opt.value;
                          return (
                            <button
                              key={opt.value}
                              type="button"
                              role="radio"
                              aria-checked={selected}
                              onClick={() =>
                                handleUpdatePrefs({ ...prefs, themeOverride: opt.value })
                              }
                              className="flex items-center gap-3 bg-transparent border-none p-0 cursor-pointer text-left"
                            >
                              <span
                                style={{
                                  borderColor: selected ? palette.accent : palette.textMuted,
                                  backgroundColor: selected ? palette.accent : "transparent",
                                }}
                                className="w-[18px] h-[18px] rounded-full border-[1.5px] flex items-center justify-center transition-colors shrink-0"
                              >
                                {selected && (
                                  <span
                                    style={{ backgroundColor: palette.accentText }}
                                    className="w-[8px] h-[8px] rounded-full"
                                  />
                                )}
                              </span>
                              <span
                                style={{ color: palette.text }}
                                className="text-[13.5px] font-normal"
                              >
                                {opt.label}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </section>

                    {/* Viewing & gallery options (Checkboxes & dropdowns matching Feedback Hub) */}
                    <section
                      style={{ borderTop: `1px solid ${palette.divider}` }}
                      className="pt-6 space-y-4"
                    >
                      <h2 style={{ color: palette.text }} className="text-[16px] font-semibold">
                        Viewing &amp; gallery options
                      </h2>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 max-w-[460px]">
                        <div className="space-y-1.5">
                          <label
                            style={{ color: palette.textMuted }}
                            className="block text-[12px] font-medium"
                          >
                            Grid layout
                          </label>
                          <WinUISelect
                            value={prefs.layoutMode}
                            onChange={(e) =>
                              handleUpdatePrefs({
                                ...prefs,
                                layoutMode: e.target.value as PhotosPreferences["layoutMode"],
                              })
                            }
                            className="w-full h-8 text-[12.5px]"
                            aria-label="Grid layout"
                          >
                            <option value="justified">Justified (WinUI)</option>
                            <option value="square">Square grid</option>
                          </WinUISelect>
                        </div>

                        <div className="space-y-1.5">
                          <label
                            style={{ color: palette.textMuted }}
                            className="block text-[12px] font-medium"
                          >
                            Thumbnail size
                          </label>
                          <WinUISelect
                            value={prefs.density}
                            onChange={(e) =>
                              handleUpdatePrefs({
                                ...prefs,
                                density: e.target.value as PhotosPreferences["density"],
                              })
                            }
                            className="w-full h-8 text-[12.5px]"
                            aria-label="Thumbnail size"
                          >
                            <option value="compact">Compact</option>
                            <option value="comfortable">Comfortable</option>
                            <option value="large">Large</option>
                          </WinUISelect>
                        </div>
                      </div>

                      <div className="space-y-3 pt-1">
                        <button
                          type="button"
                          role="checkbox"
                          aria-checked={prefs.showBadges}
                          onClick={() =>
                            handleUpdatePrefs({ ...prefs, showBadges: !prefs.showBadges })
                          }
                          className="flex items-start gap-2.5 bg-transparent border-none p-0 cursor-pointer text-left"
                        >
                          <span
                            style={{
                              backgroundColor: prefs.showBadges ? palette.accent : "transparent",
                              borderColor: prefs.showBadges ? palette.accent : palette.textMuted,
                              color: palette.accentText,
                            }}
                            className="mt-0.5 w-[18px] h-[18px] rounded-[4px] border-[1.5px] flex items-center justify-center shrink-0 transition-colors"
                          >
                            {prefs.showBadges && <Check className="w-3.5 h-3.5 stroke-[2.6]" />}
                          </span>
                          <span
                            style={{ color: palette.text }}
                            className="text-[13px] leading-snug"
                          >
                            Show source and video duration badges on thumbnails
                          </span>
                        </button>

                        <button
                          type="button"
                          role="checkbox"
                          aria-checked={prefs.autoPlayVideos}
                          onClick={() =>
                            handleUpdatePrefs({ ...prefs, autoPlayVideos: !prefs.autoPlayVideos })
                          }
                          className="flex items-start gap-2.5 bg-transparent border-none p-0 cursor-pointer text-left"
                        >
                          <span
                            style={{
                              backgroundColor: prefs.autoPlayVideos
                                ? palette.accent
                                : "transparent",
                              borderColor: prefs.autoPlayVideos
                                ? palette.accent
                                : palette.textMuted,
                              color: palette.accentText,
                            }}
                            className="mt-0.5 w-[18px] h-[18px] rounded-[4px] border-[1.5px] flex items-center justify-center shrink-0 transition-colors"
                          >
                            {prefs.autoPlayVideos && <Check className="w-3.5 h-3.5 stroke-[2.6]" />}
                          </span>
                          <span
                            style={{ color: palette.text }}
                            className="text-[13px] leading-snug"
                          >
                            Auto-play videos automatically when opened in viewer
                          </span>
                        </button>
                      </div>
                    </section>

                    {/* Local library & storage matching Feedback Hub Local data */}
                    <section
                      style={{ borderTop: `1px solid ${palette.divider}` }}
                      className="pt-6 space-y-3"
                    >
                      <h2 style={{ color: palette.text }} className="text-[15px] font-semibold">
                        Local library &amp; storage
                      </h2>
                      <p
                        style={{ color: palette.textMuted }}
                        className="text-[12.5px] tabular-nums"
                      >
                        {storageStats.photosCount} photo(s) (
                        {formatStorageBytes(storageStats.photosBytes)}) · {storageStats.videosCount}{" "}
                        video(s) ({formatStorageBytes(storageStats.videosBytes)}) ·{" "}
                        {formatStorageBytes(storageStats.totalBytes)} of 5 GB
                      </p>
                      <div className="h-[4px] max-w-[420px] rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all"
                          style={{
                            width: `${Math.max(1, storageStats.percent)}%`,
                            backgroundColor: palette.accent,
                          }}
                        />
                      </div>
                      <div className="flex flex-wrap items-center gap-2.5 pt-1">
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          style={{
                            backgroundColor: palette.buttonBg,
                            border: `1px solid ${palette.buttonBorder}`,
                            color: palette.text,
                          }}
                          className="px-3.5 h-[30px] rounded-[5px] text-[12px] font-medium cursor-pointer"
                        >
                          Import photos &amp; videos
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await photosDB.restoreSamples();
                            showAppToast("Sample photos & videos restored.", { appName: "Photos" });
                          }}
                          style={{
                            backgroundColor: palette.buttonBg,
                            border: `1px solid ${palette.buttonBorder}`,
                            color: palette.text,
                          }}
                          className="px-3.5 h-[30px] rounded-[5px] text-[12px] font-medium cursor-pointer"
                        >
                          Restore sample collection
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await photosDB.clearAll();
                            showAppToast("Cleared Photos library.", { appName: "Photos" });
                          }}
                          style={{
                            backgroundColor: palette.buttonBg,
                            border: `1px solid ${palette.buttonBorder}`,
                            color: palette.text,
                          }}
                          className="px-3.5 h-[30px] rounded-[5px] text-[12px] font-medium cursor-pointer"
                        >
                          Clear Photos library
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            handleUpdatePrefs({ ...DEFAULT_PHOTOS_PREFS });
                            showAppToast("Photos settings restored to defaults.", {
                              appName: "Photos",
                            });
                          }}
                          style={{
                            backgroundColor: palette.buttonBg,
                            border: `1px solid ${palette.buttonBorder}`,
                            color: palette.text,
                          }}
                          className="px-3.5 h-[30px] rounded-[5px] text-[12px] font-medium cursor-pointer"
                        >
                          Reset settings
                        </button>
                      </div>
                    </section>

                    {/* About matching Feedback Hub About card */}
                    <section
                      style={{ borderTop: `1px solid ${palette.divider}` }}
                      className="pt-6 space-y-2.5"
                    >
                      <h2 style={{ color: palette.text }} className="text-[16px] font-semibold">
                        About
                      </h2>

                      <div
                        style={{
                          backgroundColor: palette.surface,
                          border: `1px solid ${palette.border}`,
                        }}
                        className="rounded-[8px] overflow-hidden divide-y divide-black/[0.06] dark:divide-white/[0.07]"
                      >
                        <button
                          type="button"
                          onClick={() => setAboutExpanded((v) => !v)}
                          style={{ color: palette.text }}
                          className="w-full px-4 py-3.5 flex items-center justify-between gap-4 hover:bg-black/[0.03] dark:hover:bg-white/[0.04] cursor-pointer border-none bg-transparent text-left"
                        >
                          <div className="flex items-center gap-3.5 min-w-0">
                            <Info className="w-4 h-4 shrink-0" />
                            <div className="min-w-0">
                              <div className="text-[13.5px] font-medium">Photos</div>
                              <div
                                style={{ color: palette.textMuted }}
                                className="text-[11.5px] tabular-nums"
                              >
                                Version: 27.27001.0
                              </div>
                            </div>
                          </div>
                          {aboutExpanded ? (
                            <ChevronUp className="w-4 h-4 shrink-0" />
                          ) : (
                            <ChevronDown className="w-4 h-4 shrink-0" />
                          )}
                        </button>

                        {aboutExpanded && (
                          <>
                            {navigate && (
                              <button
                                type="button"
                                onClick={() => navigate("/project-odion")}
                                style={{ color: palette.text }}
                                className="w-full px-11 py-3 flex items-center justify-between text-[13px] hover:bg-black/[0.03] dark:hover:bg-white/[0.04] cursor-pointer border-none bg-transparent text-left"
                              >
                                <span>Open Preferences</span>
                                <ExternalLink className="w-3.5 h-3.5 opacity-60 shrink-0" />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                handleUpdatePrefs({ ...DEFAULT_PHOTOS_PREFS });
                                showAppToast("Photos settings restored to defaults.", {
                                  appName: "Photos",
                                });
                              }}
                              style={{ color: palette.text }}
                              className="w-full px-11 py-3 flex items-center justify-between text-[13px] hover:bg-black/[0.03] dark:hover:bg-white/[0.04] cursor-pointer border-none bg-transparent text-left"
                            >
                              <span>Restore default Photos preferences</span>
                              <ExternalLink className="w-3.5 h-3.5 opacity-60 shrink-0" />
                            </button>
                          </>
                        )}
                      </div>
                    </section>
                  </div>
                </motion.div>
              ) : (
                <motion.div
                  key={`photos-page-${navSectionKey}`}
                  initial={!animateControls ? false : { opacity: 0, y: 52 }}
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
                    !animateControls ? { duration: 0 } : { duration: 0.34, ease: [0.16, 1, 0.3, 1] }
                  }
                  className="space-y-5"
                >
                  {/* Header + Command Bar */}
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2.5">
                        {viewHeaderInfo.icon}
                        <h1 className="text-[22px] font-semibold tracking-tight leading-tight">
                          {viewHeaderInfo.title}
                        </h1>
                      </div>
                      <div className="text-[12.5px] text-neutral-600 dark:text-neutral-300/80 mt-1 tabular-nums">
                        {visibleCounts.photos} {visibleCounts.photos === 1 ? "photo" : "photos"},{" "}
                        {visibleCounts.videos} {visibleCounts.videos === 1 ? "video" : "videos"}
                        {isImporting && " · Importing media..."}
                      </div>
                    </div>

                    {/* Right WinUI Command Bar (Search + Import + Sort/Filter/View/More) */}
                    <div className="flex flex-wrap items-center gap-1.5">
                      <div
                        className={`app-search-box ${
                          isDark ? "app-search-box--dark" : "app-search-box--light"
                        } relative w-[170px] sm:w-[215px] h-8 rounded-[6px] flex items-center gap-2 px-2.5 transition-colors`}
                      >
                        <FluentSearchIcon className="w-[15px] h-[15px] text-[#111827] dark:text-white shrink-0 pointer-events-none" />
                        <input
                          type="text"
                          value={localSearch}
                          onChange={(e) => setLocalSearch(e.target.value)}
                          placeholder="Search photos"
                          aria-label="Search photos and videos"
                          className="w-full !bg-transparent text-[12.5px] text-[#18181b] dark:text-white placeholder:text-neutral-500 dark:placeholder:text-neutral-400 !outline-none !border-none !border-b-0 !shadow-none"
                        />
                        {localSearch && (
                          <button
                            type="button"
                            onClick={() => setLocalSearch("")}
                            className="p-0.5 rounded hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer border-none bg-transparent"
                            aria-label="Clear search"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        )}
                      </div>

                      <div className="relative">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setOpenMenu((prev) => (prev === "import" ? null : "import"));
                          }}
                          className="h-8 px-2.5 rounded-[5px] flex items-center gap-1.5 text-[12.5px] font-medium bg-black/[0.05] hover:bg-black/[0.09] dark:bg-white/[0.08] dark:hover:bg-white/[0.13] border border-black/[0.07] dark:border-white/[0.08] text-[#18181b] dark:text-white transition-colors cursor-pointer"
                        >
                          <ImagePlus className="w-3.5 h-3.5 text-[#0078d4] dark:text-[#4cc2ff]" />
                          <span>Import</span>
                          <ChevronDown className="w-3 h-3 opacity-65" />
                        </button>
                        <AnimatePresence>
                          {openMenu === "import" && renderImportDropdown("right")}
                        </AnimatePresence>
                      </div>

                      {/* Sort Dropdown */}
                      <div className="relative">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setOpenMenu((prev) => (prev === "sort" ? null : "sort"));
                          }}
                          title="Sort items"
                          className="h-8 px-2.5 rounded-[5px] flex items-center gap-1.5 text-[12.5px] hover:bg-black/[0.05] dark:hover:bg-white/[0.08] cursor-pointer"
                        >
                          <ArrowUpDown className="w-3.5 h-3.5" />
                          <ChevronDown className="w-3 h-3 opacity-70" />
                        </button>
                        <AnimatePresence>
                          {openMenu === "sort" && (
                            <div
                              className="absolute right-0 top-full mt-1.5 z-50"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <motion.div
                                {...menuMotionProps}
                                className={`${flyoutPanelClassName} w-[195px] p-1.5`}
                                style={motionFlyoutStyle}
                              >
                                {(
                                  [
                                    { id: "newest", label: "Date taken (Newest)" },
                                    { id: "oldest", label: "Date taken (Oldest)" },
                                    { id: "name", label: "Name (A–Z)" },
                                    { id: "size", label: "File size (Largest)" },
                                  ] as const
                                ).map((opt) => (
                                  <button
                                    key={opt.id}
                                    type="button"
                                    onClick={() => {
                                      setSortMode(opt.id);
                                      setOpenMenu(null);
                                    }}
                                    className="w-full h-8 px-2.5 rounded-[5px] flex items-center justify-between text-[12.5px] hover:bg-black/5 dark:hover:bg-white/[0.08] cursor-pointer"
                                  >
                                    <span>{opt.label}</span>
                                    {sortMode === opt.id && (
                                      <Check className="w-3.5 h-3.5 text-[#0067b8] dark:text-[#4cc2ff]" />
                                    )}
                                  </button>
                                ))}
                              </motion.div>
                            </div>
                          )}
                        </AnimatePresence>
                      </div>

                      {/* Filter Dropdown */}
                      <div className="relative">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setOpenMenu((prev) => (prev === "filter" ? null : "filter"));
                          }}
                          title="Filter media"
                          className={`h-8 px-2.5 rounded-[5px] flex items-center gap-1.5 text-[12.5px] cursor-pointer ${
                            filterMode !== "all"
                              ? "bg-[#0067b8]/12 dark:bg-[#4cc2ff]/15 text-[#0067b8] dark:text-[#4cc2ff]"
                              : "hover:bg-black/[0.05] dark:hover:bg-white/[0.08]"
                          }`}
                        >
                          <Filter className="w-3.5 h-3.5" />
                          <ChevronDown className="w-3 h-3 opacity-70" />
                        </button>
                        <AnimatePresence>
                          {openMenu === "filter" && (
                            <div
                              className="absolute right-0 top-full mt-1.5 z-50"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <motion.div
                                {...menuMotionProps}
                                className={`${flyoutPanelClassName} w-[180px] p-1.5`}
                                style={motionFlyoutStyle}
                              >
                                {(
                                  [
                                    { id: "all", label: "All photos & videos" },
                                    { id: "image", label: "Photos only" },
                                    { id: "video", label: "Videos only" },
                                    { id: "favorites", label: "Favorites" },
                                    { id: "imported", label: "Imported files" },
                                  ] as const
                                ).map((opt) => (
                                  <button
                                    key={opt.id}
                                    type="button"
                                    onClick={() => {
                                      setFilterMode(opt.id);
                                      setOpenMenu(null);
                                    }}
                                    className="w-full h-8 px-2.5 rounded-[5px] flex items-center justify-between text-[12.5px] hover:bg-black/5 dark:hover:bg-white/[0.08] cursor-pointer"
                                  >
                                    <span>{opt.label}</span>
                                    {filterMode === opt.id && (
                                      <Check className="w-3.5 h-3.5 text-[#0067b8] dark:text-[#4cc2ff]" />
                                    )}
                                  </button>
                                ))}
                              </motion.div>
                            </div>
                          )}
                        </AnimatePresence>
                      </div>

                      {/* Layout / View Dropdown */}
                      <div className="relative">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setOpenMenu((prev) => (prev === "view" ? null : "view"));
                          }}
                          title="Grid layout & size"
                          className="h-8 px-2.5 rounded-[5px] flex items-center gap-1.5 text-[12.5px] hover:bg-black/[0.05] dark:hover:bg-white/[0.08] cursor-pointer"
                        >
                          <LayoutGrid className="w-3.5 h-3.5" />
                          <ChevronDown className="w-3 h-3 opacity-70" />
                        </button>
                        <AnimatePresence>
                          {openMenu === "view" && (
                            <div
                              className="absolute right-0 top-full mt-1.5 z-50"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <motion.div
                                {...menuMotionProps}
                                className={`${flyoutPanelClassName} w-[205px] p-1.5`}
                                style={motionFlyoutStyle}
                              >
                                <div className="px-2.5 py-1 text-[11px] font-semibold text-neutral-500 dark:text-neutral-400">
                                  Size
                                </div>
                                {(
                                  [
                                    { id: "compact", label: "Compact" },
                                    { id: "comfortable", label: "Comfortable" },
                                    { id: "large", label: "Large" },
                                  ] as const
                                ).map((opt) => (
                                  <button
                                    key={opt.id}
                                    type="button"
                                    onClick={() => {
                                      handleUpdatePrefs({ ...prefs, density: opt.id });
                                      setOpenMenu(null);
                                    }}
                                    className="w-full h-8 px-2.5 rounded-[5px] flex items-center justify-between text-[12.5px] hover:bg-black/5 dark:hover:bg-white/[0.08] cursor-pointer"
                                  >
                                    <span>{opt.label}</span>
                                    {prefs.density === opt.id && (
                                      <Check className="w-3.5 h-3.5 text-[#0067b8] dark:text-[#4cc2ff]" />
                                    )}
                                  </button>
                                ))}
                                <div className="my-1 h-[1px] bg-black/[0.07] dark:bg-white/[0.08]" />
                                <button
                                  type="button"
                                  onClick={() => {
                                    handleUpdatePrefs({
                                      ...prefs,
                                      layoutMode:
                                        prefs.layoutMode === "justified" ? "square" : "justified",
                                    });
                                    setOpenMenu(null);
                                  }}
                                  className="w-full h-8 px-2.5 rounded-[5px] flex items-center justify-between text-[12.5px] hover:bg-black/5 dark:hover:bg-white/[0.08] cursor-pointer"
                                >
                                  <span>Square thumbnails</span>
                                  {prefs.layoutMode === "square" && (
                                    <Check className="w-3.5 h-3.5 text-[#0067b8] dark:text-[#4cc2ff]" />
                                  )}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    handleUpdatePrefs({ ...prefs, showBadges: !prefs.showBadges });
                                    setOpenMenu(null);
                                  }}
                                  className="w-full h-8 px-2.5 rounded-[5px] flex items-center justify-between text-[12.5px] hover:bg-black/5 dark:hover:bg-white/[0.08] cursor-pointer"
                                >
                                  <span>Show source badges</span>
                                  {prefs.showBadges && (
                                    <Check className="w-3.5 h-3.5 text-[#0067b8] dark:text-[#4cc2ff]" />
                                  )}
                                </button>
                              </motion.div>
                            </div>
                          )}
                        </AnimatePresence>
                      </div>

                      {/* More (...) Dropdown */}
                      <div className="relative">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setOpenMenu((prev) => (prev === "more" ? null : "more"));
                          }}
                          title="More actions"
                          className="w-8 h-8 rounded-[5px] flex items-center justify-center hover:bg-black/[0.05] dark:hover:bg-white/[0.08] cursor-pointer"
                        >
                          <MoreHorizontal className="w-4 h-4" />
                        </button>
                        <AnimatePresence>
                          {openMenu === "more" && (
                            <div
                              className="absolute right-0 top-full mt-1.5 z-50"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <motion.div
                                {...menuMotionProps}
                                className={`${flyoutPanelClassName} w-[210px] p-1.5`}
                                style={motionFlyoutStyle}
                              >
                                <button
                                  type="button"
                                  onClick={() => {
                                    setOpenMenu(null);
                                    setIsSelectMode((v) => !v);
                                    if (isSelectMode) setSelectedIds(new Set());
                                  }}
                                  className="w-full h-8 px-2.5 rounded-[5px] flex items-center gap-2.5 text-[12.5px] hover:bg-black/5 dark:hover:bg-white/[0.08] cursor-pointer"
                                >
                                  <CheckSquare className="w-3.5 h-3.5" />
                                  <span>
                                    {isSelectMode ? "Cancel selection" : "Select multiple"}
                                  </span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setOpenMenu(null);
                                    setIsSelectMode(true);
                                    setSelectedIds(new Set(visibleItems.map((it) => it.id)));
                                  }}
                                  className="w-full h-8 px-2.5 rounded-[5px] flex items-center gap-2.5 text-[12.5px] hover:bg-black/5 dark:hover:bg-white/[0.08] cursor-pointer"
                                >
                                  <Images className="w-3.5 h-3.5" />
                                  <span>Select all ({visibleItems.length})</span>
                                </button>
                                {visibleItems.length > 0 && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setOpenMenu(null);
                                      setViewerItem(visibleItems[0]!);
                                    }}
                                    className="w-full h-8 px-2.5 rounded-[5px] flex items-center gap-2.5 text-[12.5px] hover:bg-black/5 dark:hover:bg-white/[0.08] cursor-pointer"
                                  >
                                    <Play className="w-3.5 h-3.5" />
                                    <span>Start slideshow</span>
                                  </button>
                                )}
                                <div className="my-1 h-[1px] bg-black/[0.07] dark:bg-white/[0.08]" />
                                <button
                                  type="button"
                                  onClick={() => {
                                    setOpenMenu(null);
                                    fileInputRef.current?.click();
                                  }}
                                  className="w-full h-8 px-2.5 rounded-[5px] flex items-center gap-2.5 text-[12.5px] hover:bg-black/5 dark:hover:bg-white/[0.08] cursor-pointer"
                                >
                                  <Upload className="w-3.5 h-3.5" />
                                  <span>Import photos & videos</span>
                                </button>
                              </motion.div>
                            </div>
                          )}
                        </AnimatePresence>
                      </div>
                    </div>
                  </div>

                  {/* Active Selection Bar */}
                  <AnimatePresence>
                    {(isSelectMode || selectedIds.size > 0) && (
                      <motion.div
                        initial={{ opacity: 0, y: -6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -6 }}
                        className="px-3.5 py-2 rounded-[8px] bg-white dark:bg-[#24272c] border border-black/[0.08] dark:border-white/[0.08] shadow-sm flex flex-wrap items-center justify-between gap-2 text-[12.5px]"
                      >
                        <div className="flex items-center gap-3">
                          <span className="font-medium tabular-nums">
                            {selectedIds.size} selected
                          </span>
                          <button
                            type="button"
                            onClick={() => setSelectedIds(new Set(visibleItems.map((i) => i.id)))}
                            className="text-[#0067b8] dark:text-[#4cc2ff] hover:underline cursor-pointer"
                          >
                            Select all
                          </button>
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            disabled={selectedIds.size === 0}
                            onClick={async () => {
                              await photosDB.setFavorites(Array.from(selectedIds), true);
                              showAppToast("Added selection to Favorites.", { appName: "Photos" });
                            }}
                            className="h-7 px-2.5 rounded-[5px] bg-black/[0.05] hover:bg-black/[0.09] dark:bg-white/[0.08] dark:hover:bg-white/[0.13] disabled:opacity-40 flex items-center gap-1.5 cursor-pointer"
                          >
                            <Heart className="w-3.5 h-3.5" />
                            <span>Favorite</span>
                          </button>
                          <button
                            type="button"
                            disabled={selectedIds.size === 0}
                            onClick={() => setAddAlbumIds(Array.from(selectedIds))}
                            className="h-7 px-2.5 rounded-[5px] bg-black/[0.05] hover:bg-black/[0.09] dark:bg-white/[0.08] dark:hover:bg-white/[0.13] disabled:opacity-40 flex items-center gap-1.5 cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>Add to album</span>
                          </button>
                          <button
                            type="button"
                            disabled={selectedIds.size === 0}
                            onClick={() => setMoveFolderIds(Array.from(selectedIds))}
                            className="h-7 px-2.5 rounded-[5px] bg-black/[0.05] hover:bg-black/[0.09] dark:bg-white/[0.08] dark:hover:bg-white/[0.13] disabled:opacity-40 flex items-center gap-1.5 cursor-pointer"
                          >
                            <FolderOpen className="w-3.5 h-3.5" />
                            <span>Move to folder</span>
                          </button>
                          <button
                            type="button"
                            disabled={selectedIds.size === 0}
                            onClick={() => void handleDeleteIds(Array.from(selectedIds))}
                            className="h-7 px-2.5 rounded-[5px] text-rose-600 dark:text-rose-400 bg-rose-500/10 hover:bg-rose-500/20 disabled:opacity-40 flex items-center gap-1.5 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Delete</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setIsSelectMode(false);
                              setSelectedIds(new Set());
                            }}
                            className="h-7 px-2.5 rounded-[5px] hover:bg-black/[0.06] dark:hover:bg-white/[0.08] cursor-pointer"
                          >
                            Done
                          </button>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* Curated Memories Strip when in Memories view */}
                  {navSection.kind === "memories" && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                      {memoryGroups.map((mem) => (
                        <button
                          key={mem.id}
                          type="button"
                          onClick={() => {
                            if (mem.items[0]) setViewerItem(mem.items[0]);
                          }}
                          className="group relative h-40 rounded-[8px] overflow-hidden bg-[#23262b] border border-black/[0.06] dark:border-white/[0.08] text-left cursor-pointer"
                        >
                          {mem.cover ? (
                            <img
                              src={mem.cover}
                              alt={mem.title}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                            />
                          ) : (
                            <div className="w-full h-full bg-gradient-to-br from-[#0284c7] to-[#1e293b]" />
                          )}
                          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent p-3.5 flex flex-col justify-end">
                            <div className="text-[14px] font-semibold text-white leading-tight">
                              {mem.title}
                            </div>
                            <div className="text-[11.5px] text-white/75 mt-0.5 tabular-nums">
                              {mem.subtitle}
                            </div>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Albums Overview Cards when in My Albums / Shared Albums */}
                  {(navSection.kind === "my-albums" || navSection.kind === "shared-albums") && (
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5">
                      {currentAlbumsToShow.map((album) => {
                        const albumMedia = items.filter((it) => it.albumIds?.includes(album.id));
                        const cover = albumMedia[0]?.thumbnailUrl || albumMedia[0]?.url;
                        return (
                          <div
                            key={album.id}
                            onClick={() => setNavSection({ kind: "album", albumId: album.id })}
                            className="group rounded-[8px] overflow-hidden bg-white dark:bg-[#23262b] border border-black/[0.06] dark:border-white/[0.07] hover:border-[#0067b8]/50 dark:hover:border-[#4cc2ff]/50 transition-colors cursor-pointer"
                          >
                            <div className="aspect-[16/10] bg-black/10 dark:bg-black/30 relative overflow-hidden">
                              {cover ? (
                                <img
                                  src={cover}
                                  alt={album.name}
                                  referrerPolicy="no-referrer"
                                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center text-neutral-400">
                                  <Images className="w-7 h-7" />
                                </div>
                              )}
                            </div>
                            <div className="p-2.5 flex items-center justify-between gap-2">
                              <div className="min-w-0">
                                <div className="text-[13px] font-medium truncate">{album.name}</div>
                                <div className="text-[11.5px] text-neutral-500 dark:text-neutral-400 tabular-nums">
                                  {albumMedia.length} {albumMedia.length === 1 ? "item" : "items"}
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setPromptConfig({
                                    title: "Rename album",
                                    initialValue: album.name,
                                    confirmLabel: "Rename",
                                    onConfirm: async (newName) => {
                                      await photosDB.renameAlbum(album.id, newName);
                                      setPromptConfig(null);
                                    },
                                  });
                                }}
                                title="Rename album"
                                className="p-1.5 rounded-[5px] opacity-0 group-hover:opacity-100 hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                      <button
                        type="button"
                        onClick={() =>
                          setPromptConfig({
                            title:
                              navSection.kind === "shared-albums"
                                ? "New shared album"
                                : "New album",
                            placeholder: "Album name...",
                            confirmLabel: "Create",
                            onConfirm: async (name) => {
                              const created = await photosDB.createAlbum(
                                name,
                                navSection.kind === "shared-albums",
                              );
                              setPromptConfig(null);
                              setNavSection({ kind: "album", albumId: created.id });
                            },
                          })
                        }
                        className="aspect-[16/10] sm:aspect-auto sm:min-h-[150px] rounded-[8px] border border-dashed border-black/15 dark:border-white/15 hover:border-[#0067b8] dark:hover:border-[#4cc2ff] bg-black/[0.02] dark:bg-white/[0.02] flex flex-col items-center justify-center gap-2 text-[12.5px] font-medium text-neutral-600 dark:text-neutral-300 cursor-pointer"
                      >
                        <Plus className="w-5 h-5 text-[#0067b8] dark:text-[#4cc2ff]" />
                        <span>Create album</span>
                      </button>
                    </div>
                  )}

                  {/* Empty / Loading States */}
                  {loading ? (
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                      {Array.from({ length: 8 }).map((_, idx) => (
                        <div
                          key={idx}
                          className="h-44 rounded-[6px] bg-black/[0.06] dark:bg-white/[0.05] animate-pulse"
                        />
                      ))}
                    </div>
                  ) : dateGroups.length === 0 ? (
                    <div className="py-16 px-4 rounded-[10px] border border-dashed border-black/10 dark:border-white/10 flex flex-col items-center justify-center text-center gap-3">
                      <Fluent3DPhotosIcon className="w-12 h-12" />
                      <div className="text-[15px] font-semibold">No photos or videos here</div>
                      <p className="text-[12.5px] text-neutral-500 dark:text-neutral-400 max-w-sm">
                        {localSearch
                          ? `No items matched "${localSearch}". Clear your search or try importing new media.`
                          : "Import photos and videos from your device or drag & drop files directly onto this window."}
                      </p>
                      <div className="flex items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="h-8 px-3.5 rounded-[6px] text-[12.5px] font-semibold bg-[#0067b8] dark:bg-[#4cc2ff] text-white dark:text-[#091521] flex items-center gap-1.5 cursor-pointer"
                        >
                          <ImagePlus className="w-3.5 h-3.5" />
                          <span>Import media</span>
                        </button>
                        {(localSearch || filterMode !== "all") && (
                          <button
                            type="button"
                            onClick={() => {
                              setLocalSearch("");
                              setFilterMode("all");
                            }}
                            className="h-8 px-3.5 rounded-[6px] text-[12.5px] font-medium bg-black/[0.05] dark:bg-white/[0.08] cursor-pointer"
                          >
                            Reset filters
                          </button>
                        )}
                      </div>
                    </div>
                  ) : (
                    /* Date-Grouped Justified / Square Media Grid */
                    <div className="space-y-6 pb-8">
                      {dateGroups.map((group) => (
                        <section
                          key={group.key}
                          ref={(el) => {
                            if (el) sectionRefs.current.set(group.key, el as HTMLDivElement);
                            else sectionRefs.current.delete(group.key);
                          }}
                          className="space-y-2.5"
                        >
                          <h2 className="text-[13px] font-semibold text-[#18181b] dark:text-[#f3f3f3]">
                            {group.label}
                          </h2>

                          {prefs.layoutMode === "square" ? (
                            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-2">
                              {group.items.map((item) => renderMediaTile(item, true))}
                            </div>
                          ) : (
                            /* Windows 11 Photos justified variable-aspect flex rows */
                            <div className="flex flex-wrap gap-2 after:content-[''] after:grow-[999]">
                              {group.items.map((item) => renderMediaTile(item, false))}
                            </div>
                          )}
                        </section>
                      ))}
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Right-Edge Timeline Scrubber matching reference */}
          {!isSettingsOpen && timelineYears.length > 0 && (
            <div
              className="w-10 h-full absolute right-0 top-0 bottom-0 z-10 flex flex-col items-end justify-center py-8 pr-2 pointer-events-none select-none"
              aria-label="Timeline scrubber"
            >
              <div className="pointer-events-auto flex flex-col items-end gap-2">
                {timelineYears.map((yr) => {
                  const isCurrent = yr === activeYear;
                  return (
                    <div key={yr} className="relative flex items-center gap-1.5">
                      {isCurrent && activeMonthBadge && (
                        <span className="px-2 py-0.5 rounded-[5px] text-[10.5px] font-medium whitespace-nowrap bg-[#25323d] text-white shadow-md border border-white/10">
                          {activeMonthBadge}
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => jumpToYear(yr)}
                        className={`text-[10.5px] tabular-nums leading-none py-0.5 px-1 rounded transition-colors cursor-pointer ${
                          isCurrent
                            ? "text-[#0067b8] dark:text-[#4cc2ff] font-semibold"
                            : "text-neutral-500 dark:text-neutral-400 hover:text-[#18181b] dark:hover:text-white"
                        }`}
                      >
                        {yr}
                      </button>
                      <span
                        className={`h-[2px] rounded-full transition-all ${
                          isCurrent
                            ? "w-3 bg-[#0067b8] dark:bg-[#4cc2ff]"
                            : "w-1 bg-black/20 dark:bg-white/25"
                        }`}
                      />
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Drag & Drop File Overlay */}
          <AnimatePresence>
            {isDragOver && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-3 z-30 rounded-[12px] border-2 border-dashed border-[#0067b8] dark:border-[#4cc2ff] bg-[#0067b8]/12 dark:bg-[#4cc2ff]/12 backdrop-blur-sm flex flex-col items-center justify-center gap-2 pointer-events-none"
              >
                <Upload className="w-10 h-10 text-[#0067b8] dark:text-[#4cc2ff]" />
                <div className="text-[15px] font-semibold">Drop photos or videos to import</div>
                <div className="text-[12px] text-neutral-600 dark:text-neutral-300">
                  Files are saved directly into your Photos library
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Tile Right-Click Context Menu (WinUI animation matching OS context menu) */}
      <AnimatePresence>
        {tileContextMenu && (
          <div
            className="fixed z-[10050]"
            style={{
              left: Math.min(window.innerWidth - 220, tileContextMenu.x),
              top: Math.min(window.innerHeight - 280, tileContextMenu.y),
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <motion.div
              {...menuMotionProps}
              className={`${flyoutPanelClassName} w-[205px] p-1.5`}
              style={motionFlyoutStyle}
            >
              <button
                type="button"
                onClick={() => {
                  const target = tileContextMenu.item;
                  setTileContextMenu(null);
                  setViewerItem(target);
                }}
                className="w-full h-8 px-2.5 rounded-[5px] flex items-center gap-2.5 text-[12.5px] hover:bg-black/5 dark:hover:bg-white/[0.08] cursor-pointer"
              >
                <ImageIcon className="w-3.5 h-3.5" />
                <span>Open</span>
              </button>
              <button
                type="button"
                onClick={async () => {
                  const target = tileContextMenu.item;
                  setTileContextMenu(null);
                  await photosDB.toggleFavorite(target.id);
                }}
                className="w-full h-8 px-2.5 rounded-[5px] flex items-center gap-2.5 text-[12.5px] hover:bg-black/5 dark:hover:bg-white/[0.08] cursor-pointer"
              >
                <Heart
                  className={`w-3.5 h-3.5 ${
                    tileContextMenu.item.isFavorite ? "fill-rose-500 text-rose-500" : ""
                  }`}
                />
                <span>
                  {tileContextMenu.item.isFavorite ? "Remove from Favorites" : "Add to Favorites"}
                </span>
              </button>
              <button
                type="button"
                onClick={() => {
                  const target = tileContextMenu.item;
                  setTileContextMenu(null);
                  setAddAlbumIds([target.id]);
                }}
                className="w-full h-8 px-2.5 rounded-[5px] flex items-center gap-2.5 text-[12.5px] hover:bg-black/5 dark:hover:bg-white/[0.08] cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add to album...</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  const target = tileContextMenu.item;
                  setTileContextMenu(null);
                  setMoveFolderIds([target.id]);
                }}
                className="w-full h-8 px-2.5 rounded-[5px] flex items-center gap-2.5 text-[12.5px] hover:bg-black/5 dark:hover:bg-white/[0.08] cursor-pointer"
              >
                <FolderOpen className="w-3.5 h-3.5" />
                <span>Move to folder...</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  const target = tileContextMenu.item;
                  setTileContextMenu(null);
                  setPromptConfig({
                    title: "Rename item",
                    initialValue: target.title,
                    confirmLabel: "Save",
                    onConfirm: async (newTitle) => {
                      await photosDB.updateItemDetails(target.id, { title: newTitle });
                      setPromptConfig(null);
                    },
                  });
                }}
                className="w-full h-8 px-2.5 rounded-[5px] flex items-center gap-2.5 text-[12.5px] hover:bg-black/5 dark:hover:bg-white/[0.08] cursor-pointer"
              >
                <Pencil className="w-3.5 h-3.5" />
                <span>Rename</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  const target = tileContextMenu.item;
                  setTileContextMenu(null);
                  handleDownloadItem(target);
                }}
                className="w-full h-8 px-2.5 rounded-[5px] flex items-center gap-2.5 text-[12.5px] hover:bg-black/5 dark:hover:bg-white/[0.08] cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download</span>
              </button>
              <div className="my-1 h-[1px] bg-black/[0.07] dark:bg-white/[0.08]" />
              <button
                type="button"
                onClick={() => {
                  const target = tileContextMenu.item;
                  setTileContextMenu(null);
                  void handleDeleteIds([target.id]);
                }}
                className="w-full h-8 px-2.5 rounded-[5px] flex items-center gap-2.5 text-[12.5px] text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete</span>
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Lightbox Viewer & Editor */}
      <PhotosLightbox
        item={viewerItem}
        items={
          viewerItem && !visibleItems.some((it) => it.id === viewerItem.id)
            ? [viewerItem, ...visibleItems]
            : visibleItems
        }
        folders={folders}
        albums={albums}
        autoPlayVideos={prefs.autoPlayVideos}
        onClose={() => setViewerItem(null)}
        onSelectItem={(next) => setViewerItem(next)}
        onToggleFavorite={(id) => void photosDB.toggleFavorite(id)}
        onAddToAlbum={(id) => setAddAlbumIds([id])}
        onDeleteItem={(id) => void handleDeleteIds([id])}
        onDownloadItem={handleDownloadItem}
      />

      {/* Dialogs */}
      <PhotosPromptDialog
        open={Boolean(promptConfig)}
        title={promptConfig?.title ?? ""}
        subtitle={promptConfig?.subtitle}
        initialValue={promptConfig?.initialValue}
        placeholder={promptConfig?.placeholder}
        confirmLabel={promptConfig?.confirmLabel}
        onCancel={() => setPromptConfig(null)}
        onConfirm={(val) => {
          void promptConfig?.onConfirm(val);
        }}
      />

      <PhotosMoveFolderDialog
        open={Boolean(moveFolderIds)}
        folders={folders}
        itemCount={moveFolderIds?.length ?? 0}
        onClose={() => setMoveFolderIds(null)}
        onCreateFolder={(name) => photosDB.createFolder(name)}
        onSelectFolder={async (folderId) => {
          if (!moveFolderIds) return;
          await photosDB.moveToFolder(moveFolderIds, folderId);
          setMoveFolderIds(null);
          showAppToast("Moved items to folder.", { appName: "Photos" });
        }}
      />

      <PhotosAddAlbumDialog
        open={Boolean(addAlbumIds)}
        albums={albums}
        itemCount={addAlbumIds?.length ?? 0}
        onClose={() => setAddAlbumIds(null)}
        onCreateAlbum={(name, isShared) => photosDB.createAlbum(name, isShared)}
        onSelectAlbum={async (albumId) => {
          if (!addAlbumIds) return;
          await photosDB.addToAlbum(addAlbumIds, albumId);
          setAddAlbumIds(null);
          showAppToast("Added items to album.", { appName: "Photos" });
        }}
      />
    </div>
  );

  function renderMediaTile(item: PhotoMediaItem, square: boolean): React.ReactNode {
    const isSelected = selectedIds.has(item.id);
    const ratio = Math.min(2.2, Math.max(0.55, item.aspectRatio || 1.4));
    const thumb = item.thumbnailUrl || item.url;
    const isFailed = failedThumbIds.has(item.id);
    const filterStyle = item.adjustments
      ? `brightness(${item.adjustments.brightness}%) contrast(${item.adjustments.contrast}%) saturate(${item.adjustments.saturate}%) sepia(${item.adjustments.warmth}%)`
      : undefined;

    return (
      <div
        key={item.id}
        onClick={() => {
          if (isSelectMode || selectedIds.size > 0) {
            toggleSelectItem(item.id);
          } else {
            setViewerItem(item);
          }
        }}
        onContextMenu={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setTileContextMenu({ item, x: e.clientX, y: e.clientY });
        }}
        style={
          square
            ? undefined
            : {
                height: `${rowHeightPx}px`,
                flexGrow: ratio,
                flexBasis: `${Math.round(rowHeightPx * ratio)}px`,
                maxWidth: "100%",
              }
        }
        className={`group relative overflow-hidden rounded-[6px] bg-black/10 dark:bg-[#24272c] cursor-pointer transition-all ${
          square ? "aspect-square" : ""
        } ${isSelected ? "ring-2 ring-[#0067b8] dark:ring-[#4cc2ff] scale-[0.985]" : ""}`}
      >
        {isFailed || (item.type === "video" && !item.thumbnailUrl) ? (
          item.type === "video" && !isFailed ? (
            <video
              src={item.url}
              muted
              playsInline
              preload="metadata"
              onError={() => setFailedThumbIds((prev) => new Set(prev).add(item.id))}
              className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-[#1e3a8a]/55 via-[#0284c7]/35 to-[#0f172a] flex flex-col items-center justify-center p-3 text-center gap-1.5">
              {item.type === "video" ? (
                <Film className="w-6 h-6 text-[#4cc2ff]" />
              ) : (
                <ImageIcon className="w-6 h-6 text-[#4cc2ff]" />
              )}
              <span className="text-[11px] font-medium text-white/90 line-clamp-2">
                {item.title}
              </span>
            </div>
          )
        ) : (
          <img
            src={thumb}
            alt={item.title}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setFailedThumbIds((prev) => new Set(prev).add(item.id))}
            style={filterStyle ? { filter: filterStyle } : undefined}
            className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
          />
        )}

        {/* Top-Left Source & Video Badges matching Windows 11 Photos screenshot */}
        {prefs.showBadges && (
          <div className="absolute top-2 left-2 flex items-center gap-1 pointer-events-none">
            {item.type === "video" && (
              <span className="h-[22px] px-1.5 rounded-[4px] bg-[#161b20]/75 backdrop-blur-md text-white flex items-center gap-1 text-[10.5px] font-medium tabular-nums shadow-sm">
                <Film className="w-3 h-3" />
                {item.duration ? <span>{formatVideoDuration(item.duration)}</span> : null}
              </span>
            )}
            <span className="w-[22px] h-[22px] rounded-[4px] bg-[#161b20]/75 backdrop-blur-md flex items-center justify-center shadow-sm">
              {item.source === "icloud" ? (
                <PhotosCloudBurstIcon className="w-3.5 h-3.5" />
              ) : item.source === "onedrive" ? (
                <Cloud className="w-3 h-3 text-[#38bdf8] fill-[#38bdf8]" />
              ) : (
                <Monitor className="w-3 h-3 text-white/90" />
              )}
            </span>
          </div>
        )}

        {/* Top-Right Hover / Selected Controls */}
        <div
          className={`absolute top-2 right-2 flex items-center gap-1 transition-opacity ${
            isSelected || isSelectMode || item.isFavorite
              ? "opacity-100"
              : "opacity-0 group-hover:opacity-100"
          }`}
        >
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              void photosDB.toggleFavorite(item.id);
            }}
            aria-label={item.isFavorite ? "Unfavorite" : "Favorite"}
            className={`w-6 h-6 rounded-[4px] backdrop-blur-md flex items-center justify-center transition-opacity cursor-pointer ${
              item.isFavorite
                ? "bg-[#161b20]/75 text-rose-400"
                : "opacity-0 group-hover:opacity-100 bg-[#161b20]/75 text-white hover:text-rose-300"
            }`}
          >
            <Heart
              className={`w-3.5 h-3.5 ${item.isFavorite ? "fill-rose-500 text-rose-500" : ""}`}
            />
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              toggleSelectItem(item.id);
            }}
            aria-label={isSelected ? "Deselect item" : "Select item"}
            className={`w-6 h-6 rounded-[4px] border flex items-center justify-center transition-all cursor-pointer ${
              isSelected
                ? "bg-[#0067b8] dark:bg-[#4cc2ff] border-transparent text-white dark:text-[#091521]"
                : "opacity-0 group-hover:opacity-100 bg-[#161b20]/70 border-white/40 text-transparent hover:border-white"
            }`}
          >
            <Check className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    );
  }
};

export default Photos;
