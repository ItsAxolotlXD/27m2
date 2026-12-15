import React, { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  Accessibility,
  Activity,
  Bluetooth,
  BookOpen,
  Bug,
  CalendarClock,
  CheckSquare,
  ChevronRight,
  CircleDot,
  Clock,
  CloudSun,
  Code2,
  Columns2,
  Eye,
  FileText,
  Files,
  Film,
  FlaskConical,
  Folder,
  Gamepad2,
  Gauge,
  Globe,
  Heart,
  History,
  Image as ImageIcon,
  Info,
  Keyboard,
  Layers,
  LayoutGrid,
  LayoutTemplate,
  Lightbulb,
  ListTree,
  Loader2,
  Megaphone,
  Monitor,
  MousePointerClick,
  Music,
  Newspaper,
  Paintbrush,
  Palette,
  PanelBottom,
  RefreshCw,
  Search,
  SearchSparkle,
  Server,
  Shapes,
  Shield,
  ShieldCheck,
  SlidersHorizontal,
  SquarePen,
  Star,
  ToggleRight,
  Tv,
  User,
  UserCheck,
  Users,
  Wifi,
  Wrench,
  X,
  MessageSquare,
} from "@/sparkle/components/FluentRegularIcons";
import {
  FluentAccessibilityIcon,
  FluentAppsIcon,
  FluentDateTimeIcon,
  FluentHomeIcon,
  FluentPersonalizationIcon,
  FluentSearchIcon,
  FluentSettingsIcon,
  FluentSystemMonitorIcon,
  FluentUserIcon,
  FluentWifiIcon,
} from "./FluentIcons";
import { START_APP_ICONS } from "./StartAppIcons";
import { DISCOVER_APPS_AZ } from "../data/discoverGuideData";
import { filterOdionSearchOptions, type OdionSearchOption } from "../data/odionSearchCatalog";
import { useSettings } from "../hooks/useSettings";
import type { Channel } from "../types";

export interface WindowSidebarState {
  appSection?: string;
  initialCategory?: string;
  appTab?: string;
  appFilter?: string;
  appCategory?: string;
  folderId?: string | null;
  sectionNonce?: number;
}

interface WindowAppSidebarProps {
  currentRoute: string;
  routeState?: unknown;
  appTitle: string;
  navigate: (route: string, state?: unknown) => void;
  canGoBack?: boolean;
  onGoBack?: () => void;
  isCompactWindow?: boolean;
  isCollapsed?: boolean;
  onToggleCollapse?: () => void;
  isMobileOpen?: boolean;
  onCloseMobile?: () => void;
  channels?: Channel[];
  searchQuery?: string;
  onSearchChange?: (query: string) => void;
  searchPlaceholder?: string;
}

type SidebarEntry =
  | {
      kind: "item";
      id: string;
      label: string;
      icon: React.ReactNode;
      active: boolean;
      onClick: () => void;
    }
  | {
      kind: "header";
      id: string;
      label: string;
    }
  | {
      kind: "divider";
      id: string;
    };

function asSidebarState(value: unknown): WindowSidebarState {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    return value as WindowSidebarState;
  }
  return {};
}

export function getWindowFrameSurfaceStyle(theme: string): React.CSSProperties {
  return theme === "light"
    ? {
        backgroundColor: "rgba(243, 243, 243, 0.8)",
        backgroundImage:
          "linear-gradient(180deg, rgba(255, 255, 255, 0.28) 0%, rgba(255, 255, 255, 0) 45%)",
        backdropFilter: "blur(40px) saturate(160%)",
        WebkitBackdropFilter: "blur(40px) saturate(160%)",
      }
    : {
        backgroundColor: "rgba(30, 33, 38, 0.9)",
        backgroundImage:
          "linear-gradient(180deg, rgba(255, 255, 255, 0.03) 0%, rgba(255, 255, 255, 0) 45%)",
        backdropFilter: "blur(40px) saturate(160%)",
        WebkitBackdropFilter: "blur(40px) saturate(160%)",
      };
}

export function getWindowStandaloneSidebarSurfaceStyle(theme: string): React.CSSProperties {
  return theme === "light"
    ? {
        backgroundColor: "rgba(243, 243, 243, 0.8)",
        backgroundImage:
          "linear-gradient(180deg, rgba(255, 255, 255, 0.28) 0%, rgba(255, 255, 255, 0) 45%)",
        backdropFilter: "blur(40px) saturate(160%)",
        WebkitBackdropFilter: "blur(40px) saturate(160%)",
      }
    : {
        backgroundColor: "rgba(26, 29, 34, 0.95)",
        backgroundImage:
          "linear-gradient(180deg, rgba(255, 255, 255, 0.03) 0%, rgba(255, 255, 255, 0) 45%)",
        backdropFilter: "blur(40px) saturate(160%)",
        WebkitBackdropFilter: "blur(40px) saturate(160%)",
      };
}

export function getWindowOverlaySidebarSurfaceStyle(theme: string): React.CSSProperties {
  return theme === "light"
    ? {
        backgroundColor: "rgba(243, 243, 243, 0.88)",
        backgroundImage:
          "linear-gradient(180deg, rgba(255, 255, 255, 0.34) 0%, rgba(255, 255, 255, 0) 45%)",
        backdropFilter: "blur(40px) saturate(160%)",
        WebkitBackdropFilter: "blur(40px) saturate(160%)",
      }
    : {
        backgroundColor: "rgba(26, 29, 34, 0.95)",
        backgroundImage:
          "linear-gradient(180deg, rgba(255, 255, 255, 0.04) 0%, rgba(255, 255, 255, 0) 45%)",
        backdropFilter: "blur(40px) saturate(160%)",
        WebkitBackdropFilter: "blur(40px) saturate(160%)",
      };
}

export function getWindowSidebarSurfaceStyle(theme: string): React.CSSProperties {
  return theme === "light"
    ? { backgroundColor: "transparent" }
    : { backgroundColor: "rgba(22, 25, 30, 0.5)" };
}

export function getWindowMainContentSurfaceStyle(theme: string): React.CSSProperties {
  return theme === "light"
    ? { backgroundColor: "rgba(255, 255, 255, 0.35)" }
    : { backgroundColor: "rgba(255, 255, 255, 0.025)" };
}

interface WindowMorphingIndicatorProps {
  containerRef: React.RefObject<HTMLDivElement | null>;
  dependencyKey: string;
  reduceMotion?: boolean;
}

const WindowMorphingVerticalIndicator: React.FC<WindowMorphingIndicatorProps> = ({
  containerRef,
  dependencyKey,
  reduceMotion = false,
}) => {
  const [bounds, setBounds] = useState<{
    top: number;
    left: number;
    height: number;
    visible: boolean;
  }>({ top: 0, left: 8, height: 36, visible: false });

  const prevTopRef = useRef<number | null>(null);
  const [stretchKey, setStretchKey] = useState(0);

  useEffect(() => {
    let isCancelled = false;
    let observer: ResizeObserver | null = null;
    let mutationObserver: MutationObserver | null = null;
    let rafId: number | null = null;
    let timer1: ReturnType<typeof setTimeout> | null = null;
    let timer2: ReturnType<typeof setTimeout> | null = null;
    let timer3: ReturnType<typeof setTimeout> | null = null;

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
    timer2 = setTimeout(measure, 120);
    timer3 = setTimeout(measure, 300);

    const container = containerRef.current;
    if (container) {
      if (typeof ResizeObserver !== "undefined") {
        observer = new ResizeObserver(() => measure());
        observer.observe(container);
      }

      if (typeof MutationObserver !== "undefined") {
        mutationObserver = new MutationObserver(() => measure());
        mutationObserver.observe(container, {
          attributes: true,
          attributeFilter: ["data-nav-active"],
          subtree: true,
        });
      }

      container.addEventListener("scroll", measure, { capture: true, passive: true });
    }

    return () => {
      isCancelled = true;
      if (rafId) cancelAnimationFrame(rafId);
      if (timer1) clearTimeout(timer1);
      if (timer2) clearTimeout(timer2);
      if (timer3) clearTimeout(timer3);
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
              top: {
                duration: 0.38,
                ease: [0.4, 0.0, 0.2, 1],
              },
              left: {
                duration: 0.38,
                ease: [0.4, 0.0, 0.2, 1],
              },
              opacity: {
                duration: 0.15,
              },
            }
      }
    >
      <motion.div
        key={`win-sidebar-pill-stretch-${stretchKey}`}
        className="w-full h-full bg-[#4cc2ff] rounded-full origin-center"
        initial={{ scaleY: 1 }}
        animate={{
          scaleY: !reduceMotion && stretchKey > 0 ? [1, 2.2, 1] : 1,
        }}
        transition={
          reduceMotion
            ? { duration: 0 }
            : {
                duration: 0.38,
                times: [0, 0.5, 1],
                ease: [0.4, 0.0, 0.2, 1],
              }
        }
      />
    </motion.div>
  );
};

export const WindowAppSidebar: React.FC<WindowAppSidebarProps> = ({
  currentRoute,
  routeState,
  appTitle,
  navigate,
  isCompactWindow = false,
  isCollapsed = false,
  onToggleCollapse,
  isMobileOpen = false,
  onCloseMobile,
  channels = [],
  searchQuery = "",
  onSearchChange,
  searchPlaceholder,
}) => {
  const { settings } = useSettings();
  const state = asSidebarState(routeState);
  const [tooltip, setTooltip] = useState<{ label: string; top: number; left: number } | null>(null);
  const desktopNavRef = useRef<HTMLDivElement | null>(null);
  const drawerNavRef = useRef<HTMLDivElement | null>(null);
  const desktopSearchInputRef = useRef<HTMLInputElement | null>(null);
  const drawerSearchInputRef = useRef<HTMLInputElement | null>(null);
  const desktopOdionSearchRef = useRef<HTMLDivElement | null>(null);
  const drawerOdionSearchRef = useRef<HTMLDivElement | null>(null);
  const pendingSearchFocusRef = useRef(false);

  const baseRouteForSearch = (currentRoute || "/").split(/[?#]/)[0]?.toLowerCase() || "/";
  const isOdionSidebarRoute =
    baseRouteForSearch === "/project-odion" || baseRouteForSearch.startsWith("/project-odion/");
  const [odionSearchQuery, setOdionSearchQuery] = useState("");
  const [isOdionSearchOpen, setIsOdionSearchOpen] = useState(false);
  const [odionSearchActiveIdx, setOdionSearchActiveIdx] = useState(0);

  const odionSearchResults = useMemo(
    () => (isOdionSidebarRoute ? filterOdionSearchOptions(odionSearchQuery).slice(0, 8) : []),
    [isOdionSidebarRoute, odionSearchQuery],
  );

  useEffect(() => {
    setOdionSearchActiveIdx(0);
  }, [odionSearchQuery]);

  useEffect(() => {
    if (!isOdionSearchOpen) return;
    const handleOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      const insideDesktop = desktopOdionSearchRef.current?.contains(target);
      const insideDrawer = drawerOdionSearchRef.current?.contains(target);
      if (!insideDesktop && !insideDrawer) {
        setIsOdionSearchOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [isOdionSearchOpen]);

  const handleSelectOdionSearchOption = (option: OdionSearchOption) => {
    navigate("/project-odion", {
      appSection: option.section,
      sectionNonce: Date.now(),
      focusKey: option.focusKey,
      bluetoothCategoryId: option.bluetoothCategoryId,
      odionAction: option.action,
    });
    if (isCompactWindow && onCloseMobile) onCloseMobile();
    setIsOdionSearchOpen(false);
    setOdionSearchQuery("");
  };

  useEffect(() => {
    if (!isCollapsed && pendingSearchFocusRef.current) {
      pendingSearchFocusRef.current = false;
      const timer = window.setTimeout(() => {
        desktopSearchInputRef.current?.focus();
      }, 60);
      return () => window.clearTimeout(timer);
    }
    return undefined;
  }, [isCollapsed]);

  const distinctCategories = useMemo(
    () => Array.from(new Set(channels.map((c) => c.category).filter(Boolean))).slice(0, 6),
    [channels],
  );

  const { headerLabel, entries } = useMemo((): {
    headerLabel: string;
    entries: SidebarEntry[];
  } => {
    const base = (currentRoute || "/").split(/[?#]/)[0]?.toLowerCase() || "/";
    const isAppSettingsOpen = state.appSection === "settings";
    const triggerSection = (targetRoute: string, patch: WindowSidebarState) => {
      navigate(targetRoute, { ...patch, sectionNonce: Date.now() });
      if (isCompactWindow && onCloseMobile) onCloseMobile();
    };

    // 1. Feedback Hub
    if (base === "/feedback" || base.startsWith("/feedback/")) {
      const rawActive = state.appSection || "home";
      const active =
        rawActive === "suggestion" ||
        rawActive === "bug" ||
        rawActive === "problem" ||
        rawActive === "compliment"
          ? "create"
          : rawActive;
      return {
        headerLabel: "Feedback Hub",
        entries: [
          {
            kind: "item",
            id: "fb-home",
            label: "Home",
            icon: (
              <FluentHomeIcon className="w-[18px] h-[18px] shrink-0 text-black dark:text-white" />
            ),
            active: !isAppSettingsOpen && active === "home",
            onClick: () => triggerSection("/feedback", { appSection: "home" }),
          },
          {
            kind: "item",
            id: "fb-create",
            label: "Create new",
            icon: <SquarePen className="w-4 h-4 shrink-0" />,
            active: !isAppSettingsOpen && active === "create",
            onClick: () => triggerSection("/feedback", { appSection: "create" }),
          },
          { kind: "divider", id: "fb-divider" },
          {
            kind: "item",
            id: "fb-community",
            label: "Community Feedback",
            icon: <Globe className="w-4 h-4 shrink-0" />,
            active: !isAppSettingsOpen && active === "community",
            onClick: () => triggerSection("/feedback", { appSection: "community" }),
          },
          {
            kind: "item",
            id: "fb-yours",
            label: "Your Feedback",
            icon: <MessageSquare className="w-4 h-4 shrink-0" />,
            active: !isAppSettingsOpen && active === "yours",
            onClick: () => triggerSection("/feedback", { appSection: "yours" }),
          },
        ],
      };
    }

    // 1b. HTML Writer
    if (base === "/html-writer" || base.startsWith("/html-writer/")) {
      const active = state.appSection || "split";
      return {
        headerLabel: "HTML Playground",
        entries: [
          {
            kind: "item",
            id: "hw-split",
            label: "Split studio",
            icon: <Columns2 className="w-4 h-4 shrink-0" />,
            active: !isAppSettingsOpen && active === "split",
            onClick: () => triggerSection("/html-writer", { appSection: "split" }),
          },
          {
            kind: "item",
            id: "hw-code",
            label: "Code editor",
            icon: <Code2 className="w-4 h-4 shrink-0" />,
            active: !isAppSettingsOpen && active === "code",
            onClick: () => triggerSection("/html-writer", { appSection: "code" }),
          },
          {
            kind: "item",
            id: "hw-preview",
            label: "Live preview",
            icon: <Eye className="w-4 h-4 shrink-0" />,
            active: !isAppSettingsOpen && active === "preview",
            onClick: () => triggerSection("/html-writer", { appSection: "preview" }),
          },
          { kind: "divider", id: "hw-divider" },
          {
            kind: "item",
            id: "hw-templates",
            label: "Templates",
            icon: <LayoutTemplate className="w-4 h-4 shrink-0" />,
            active: !isAppSettingsOpen && active === "templates",
            onClick: () => triggerSection("/html-writer", { appSection: "templates" }),
          },
          {
            kind: "item",
            id: "hw-files",
            label: "Saved files",
            icon: <Files className="w-4 h-4 shrink-0" />,
            active: !isAppSettingsOpen && active === "files",
            onClick: () => triggerSection("/html-writer", { appSection: "files" }),
          },
        ],
      };
    }

    // 2. WinUI 3 Gallery
    if (base === "/winui-3" || base === "/winui" || base.startsWith("/winui-3/")) {
      const active = state.appSection || "home";
      return {
        headerLabel: "WinUI 3 Gallery",
        entries: [
          {
            kind: "item",
            id: "winui-home",
            label: "Home",
            icon: (
              <FluentHomeIcon className="w-[18px] h-[18px] shrink-0 text-black dark:text-white" />
            ),
            active: !isAppSettingsOpen && active === "home",
            onClick: () => triggerSection("/winui-3", { appSection: "home" }),
          },
          {
            kind: "item",
            id: "winui-buttons",
            label: "Buttons",
            icon: <MousePointerClick className="w-4 h-4 shrink-0" />,
            active: !isAppSettingsOpen && active === "buttons",
            onClick: () => triggerSection("/winui-3", { appSection: "buttons" }),
          },
          {
            kind: "item",
            id: "winui-toggles",
            label: "Toggles",
            icon: <ToggleRight className="w-4 h-4 shrink-0" />,
            active: !isAppSettingsOpen && active === "toggles",
            onClick: () => triggerSection("/winui-3", { appSection: "toggles" }),
          },
          {
            kind: "item",
            id: "winui-sliders",
            label: "Sliders",
            icon: <SlidersHorizontal className="w-4 h-4 shrink-0" />,
            active: !isAppSettingsOpen && active === "sliders",
            onClick: () => triggerSection("/winui-3", { appSection: "sliders" }),
          },
          {
            kind: "item",
            id: "winui-checkbox",
            label: "Checkbox",
            icon: <CheckSquare className="w-4 h-4 shrink-0" />,
            active: !isAppSettingsOpen && active === "checkbox",
            onClick: () => triggerSection("/winui-3", { appSection: "checkbox" }),
          },
          {
            kind: "item",
            id: "winui-radio",
            label: "Radio",
            icon: <CircleDot className="w-4 h-4 shrink-0" />,
            active: !isAppSettingsOpen && active === "radio",
            onClick: () => triggerSection("/winui-3", { appSection: "radio" }),
          },
          {
            kind: "item",
            id: "winui-inputs",
            label: "Input boxes",
            icon: <SquarePen className="w-4 h-4 shrink-0" />,
            active: !isAppSettingsOpen && active === "inputs",
            onClick: () => triggerSection("/winui-3", { appSection: "inputs" }),
          },
          {
            kind: "item",
            id: "winui-dialogs",
            label: "Dialogs",
            icon: <MessageSquare className="w-4 h-4 shrink-0" />,
            active: !isAppSettingsOpen && active === "dialogs",
            onClick: () => triggerSection("/winui-3", { appSection: "dialogs" }),
          },
          {
            kind: "item",
            id: "winui-progress",
            label: "Progress throbber",
            icon: <Loader2 className="w-4 h-4 shrink-0" />,
            active: !isAppSettingsOpen && active === "progress",
            onClick: () => triggerSection("/winui-3", { appSection: "progress" }),
          },
          {
            kind: "item",
            id: "winui-icons",
            label: "Fluent icons",
            icon: <Shapes className="w-4 h-4 shrink-0" />,
            active: !isAppSettingsOpen && active === "iconography",
            onClick: () => triggerSection("/winui-3", { appSection: "iconography" }),
          },
          {
            kind: "item",
            id: "winui-weather",
            label: "Weather",
            icon: <CloudSun className="w-4 h-4 shrink-0" />,
            active: !isAppSettingsOpen && active === "weather",
            onClick: () => triggerSection("/winui-3", { appSection: "weather" }),
          },
        ],
      };
    }

    // 3. Watch / Channels / Favorites
    if (
      base === "/live-tv" ||
      base === "/watch-preview" ||
      base === "/channels" ||
      base === "/favorites" ||
      base === "/test"
    ) {
      const activeCat = state.appCategory;
      const items: SidebarEntry[] = [
        {
          kind: "item",
          id: "watch-now",
          label: "Watch live",
          icon: <Tv className="w-4 h-4 shrink-0" />,
          active:
            !isAppSettingsOpen &&
            (base === "/live-tv" || base === "/watch-preview") &&
            (!activeCat || activeCat === "All"),
          onClick: () => triggerSection("/live-tv", { appCategory: "All" }),
        },
        {
          kind: "item",
          id: "watch-channels",
          label: "Channels",
          icon: <LayoutGrid className="w-4 h-4 shrink-0" />,
          active: !isAppSettingsOpen && base === "/channels",
          onClick: () => triggerSection("/channels", {}),
        },
        {
          kind: "item",
          id: "watch-favorites",
          label: "Favorites",
          icon: <Heart className="w-4 h-4 shrink-0" />,
          active: !isAppSettingsOpen && base === "/favorites",
          onClick: () => triggerSection("/favorites", {}),
        },
      ];
      if (distinctCategories.length > 0) {
        items.push({ kind: "divider", id: "watch-divider" });
        distinctCategories.forEach((cat) => {
          items.push({
            kind: "item",
            id: `watch-cat-${cat}`,
            label: cat,
            icon: <Tv className="w-4 h-4 shrink-0" />,
            active: !isAppSettingsOpen && base === "/live-tv" && activeCat === cat,
            onClick: () => triggerSection("/live-tv", { appCategory: cat }),
          });
        });
      }
      return { headerLabel: "Watch", entries: items };
    }

    // 5. Gallery
    if (base === "/gallery" || base.startsWith("/gallery/")) {
      const activeFilter = state.appFilter || "all";
      return {
        headerLabel: "Photos (Legacy)",
        entries: [
          {
            kind: "item",
            id: "gal-all",
            label: "All media",
            icon: <LayoutGrid className="w-4 h-4 shrink-0" />,
            active: !isAppSettingsOpen && activeFilter === "all",
            onClick: () => triggerSection("/gallery", { appFilter: "all", folderId: null }),
          },
          {
            kind: "item",
            id: "gal-images",
            label: "Images",
            icon: <ImageIcon className="w-4 h-4 shrink-0" />,
            active: !isAppSettingsOpen && activeFilter === "image",
            onClick: () => triggerSection("/gallery", { appFilter: "image" }),
          },
          {
            kind: "item",
            id: "gal-videos",
            label: "Videos",
            icon: <Film className="w-4 h-4 shrink-0" />,
            active: !isAppSettingsOpen && activeFilter === "video",
            onClick: () => triggerSection("/gallery", { appFilter: "video" }),
          },
          {
            kind: "item",
            id: "gal-audio",
            label: "Audio",
            icon: <Music className="w-4 h-4 shrink-0" />,
            active: !isAppSettingsOpen && activeFilter === "audio",
            onClick: () => triggerSection("/gallery", { appFilter: "audio" }),
          },
          {
            kind: "item",
            id: "gal-docs",
            label: "Documents",
            icon: <FileText className="w-4 h-4 shrink-0" />,
            active: !isAppSettingsOpen && activeFilter === "document",
            onClick: () => triggerSection("/gallery", { appFilter: "document" }),
          },
          { kind: "divider", id: "gal-divider" },
          {
            kind: "item",
            id: "gal-favorites",
            label: "Favorites",
            icon: <Heart className="w-4 h-4 shrink-0" />,
            active: !isAppSettingsOpen && activeFilter === "favorites",
            onClick: () => triggerSection("/gallery", { appFilter: "favorites" }),
          },
          {
            kind: "item",
            id: "gal-folders",
            label: "Folders",
            icon: <Folder className="w-4 h-4 shrink-0" />,
            active: !isAppSettingsOpen && activeFilter === "folders",
            onClick: () => triggerSection("/gallery", { appFilter: "folders" }),
          },
        ],
      };
    }

    // 6. Preferences (Project Odion)
    if (base === "/project-odion" || base.startsWith("/project-odion/")) {
      const subCat = base.startsWith("/project-odion/")
        ? base.replace("/project-odion/", "").split(/[/?#]/)[0]
        : undefined;
      const activeSection = state.appSection || state.initialCategory || subCat || "home";
      const selectOdionSection = (secId: string) =>
        triggerSection("/project-odion", { appSection: secId });
      return {
        headerLabel: "Preferences",
        entries: [
          {
            kind: "item",
            id: "odion-home",
            label: "Home",
            icon: (
              <FluentHomeIcon className="w-[18px] h-[18px] shrink-0 text-black dark:text-white" />
            ),
            active: activeSection === "home",
            onClick: () => selectOdionSection("home"),
          },
          { kind: "divider", id: "odion-divider-top" },
          {
            kind: "item",
            id: "odion-system",
            label: "System",
            icon: (
              <FluentSystemMonitorIcon className="w-[18px] h-[18px] shrink-0 text-black dark:text-white" />
            ),
            active: activeSection === "system",
            onClick: () => selectOdionSection("system"),
          },
          {
            kind: "item",
            id: "odion-network",
            label: "Network and connection",
            icon: (
              <FluentWifiIcon className="w-[18px] h-[18px] shrink-0 text-black dark:text-white" />
            ),
            active: activeSection === "network",
            onClick: () => selectOdionSection("network"),
          },
          {
            kind: "item",
            id: "odion-personalization",
            label: "Personalization",
            icon: (
              <FluentPersonalizationIcon className="w-[18px] h-[18px] shrink-0 text-black dark:text-white" />
            ),
            active: activeSection.startsWith("personalization"),
            onClick: () => selectOdionSection("personalization"),
          },
          {
            kind: "item",
            id: "odion-apps",
            label: "Apps and Features",
            icon: (
              <FluentAppsIcon className="w-[18px] h-[18px] shrink-0 text-black dark:text-white" />
            ),
            active: activeSection === "apps",
            onClick: () => selectOdionSection("apps"),
          },
          {
            kind: "item",
            id: "odion-accounts",
            label: "Accounts",
            icon: (
              <FluentUserIcon className="w-[18px] h-[18px] shrink-0 text-black dark:text-white" />
            ),
            active: activeSection === "accounts",
            onClick: () => selectOdionSection("accounts"),
          },
          {
            kind: "item",
            id: "odion-datetime",
            label: "Date and time",
            icon: (
              <FluentDateTimeIcon className="w-[18px] h-[18px] shrink-0 text-black dark:text-white" />
            ),
            active: activeSection === "datetime",
            onClick: () => selectOdionSection("datetime"),
          },
          {
            kind: "item",
            id: "odion-accessibility",
            label: "Accessibility",
            icon: (
              <FluentAccessibilityIcon className="w-[18px] h-[18px] shrink-0 text-black dark:text-white" />
            ),
            active: activeSection === "accessibility",
            onClick: () => selectOdionSection("accessibility"),
          },
          { kind: "divider", id: "odion-divider-bottom" },
          {
            kind: "item",
            id: "odion-insider-program",
            label: "Insider Program",
            icon: <Star className="w-[18px] h-[18px] shrink-0 text-black dark:text-white" />,
            active: activeSection === "insider-program",
            onClick: () => selectOdionSection("insider-program"),
          },
          {
            kind: "item",
            id: "odion-about-sodium",
            label: "About Sodium",
            icon: (
              <SearchSparkle className="w-[18px] h-[18px] shrink-0 text-black dark:text-white" />
            ),
            active: activeSection === "about-sodium",
            onClick: () => selectOdionSection("about-sodium"),
          },
        ],
      };
    }

    // 6c. Task Manager
    if (base === "/task-manager" || base.startsWith("/task-manager/")) {
      const activeSection = state.appSection || "processes";
      const selectTaskMgrSection = (secId: string) =>
        triggerSection("/task-manager", { appSection: secId });
      return {
        headerLabel: "Task Monitor",
        entries: [
          {
            kind: "item",
            id: "tm-processes",
            label: "Processes",
            icon: <LayoutGrid className="w-4 h-4 shrink-0" />,
            active: !isAppSettingsOpen && activeSection === "processes",
            onClick: () => selectTaskMgrSection("processes"),
          },
          {
            kind: "item",
            id: "tm-performance",
            label: "Performance",
            icon: <Activity className="w-4 h-4 shrink-0" />,
            active: !isAppSettingsOpen && activeSection === "performance",
            onClick: () => selectTaskMgrSection("performance"),
          },
          {
            kind: "item",
            id: "tm-app-history",
            label: "App history",
            icon: <History className="w-4 h-4 shrink-0" />,
            active: !isAppSettingsOpen && activeSection === "app-history",
            onClick: () => selectTaskMgrSection("app-history"),
          },
          {
            kind: "item",
            id: "tm-startup",
            label: "Startup apps",
            icon: <Gauge className="w-4 h-4 shrink-0" />,
            active: !isAppSettingsOpen && activeSection === "startup",
            onClick: () => selectTaskMgrSection("startup"),
          },
          {
            kind: "item",
            id: "tm-users",
            label: "Users",
            icon: <Users className="w-4 h-4 shrink-0" />,
            active: !isAppSettingsOpen && activeSection === "users",
            onClick: () => selectTaskMgrSection("users"),
          },
          {
            kind: "item",
            id: "tm-details",
            label: "Details",
            icon: <ListTree className="w-4 h-4 shrink-0" />,
            active: !isAppSettingsOpen && activeSection === "details",
            onClick: () => selectTaskMgrSection("details"),
          },
          {
            kind: "item",
            id: "tm-services",
            label: "Services",
            icon: <Server className="w-4 h-4 shrink-0" />,
            active: !isAppSettingsOpen && activeSection === "services",
            onClick: () => selectTaskMgrSection("services"),
          },
        ],
      };
    }

    // 7. About
    if (base === "/about") {
      const active = state.appSection || "top";
      return {
        headerLabel: "About",
        entries: [
          {
            kind: "item",
            id: "about-overview",
            label: "Overview",
            icon: <Info className="w-4 h-4 shrink-0" />,
            active: !isAppSettingsOpen && active === "top",
            onClick: () => triggerSection("/about", { appSection: "top" }),
          },
          {
            kind: "item",
            id: "about-disclaimer",
            label: "Disclaimer",
            icon: <Shield className="w-4 h-4 shrink-0" />,
            active: !isAppSettingsOpen && active === "about-disclaimer-card",
            onClick: () => triggerSection("/about", { appSection: "about-disclaimer-card" }),
          },
          {
            kind: "item",
            id: "about-community",
            label: "Community",
            icon: <Users className="w-4 h-4 shrink-0" />,
            active: !isAppSettingsOpen && active === "about-community-card",
            onClick: () => triggerSection("/about", { appSection: "about-community-card" }),
          },
        ],
      };
    }

    // 8. Discover / Sodium Guide (default fallback)
    const rawHomeSection = state.appSection || "home";
    const activeHome = rawHomeSection === "top" ? "home" : rawHomeSection;
    const discoverAppsEntries: SidebarEntry[] = DISCOVER_APPS_AZ.map((app) => {
      const renderIcon = START_APP_ICONS[app.startAppId];
      return {
        kind: "item",
        id: `discover-${app.id}`,
        label: app.name,
        icon: renderIcon ? (
          renderIcon("w-4 h-4 shrink-0")
        ) : (
          <LayoutGrid className="w-4 h-4 shrink-0" />
        ),
        active: !isAppSettingsOpen && activeHome === app.id,
        onClick: () => triggerSection("/", { appSection: app.id }),
      };
    });

    return {
      headerLabel: appTitle || "Discover",
      entries: [
        {
          kind: "item",
          id: "discover-home",
          label: "Home",
          icon: (
            <FluentHomeIcon className="w-[18px] h-[18px] shrink-0 text-black dark:text-white" />
          ),
          active: !isAppSettingsOpen && activeHome === "home",
          onClick: () => triggerSection("/", { appSection: "home" }),
        },
        {
          kind: "item",
          id: "discover-what-is-sodium",
          label: "What is Sodium?",
          icon: <Info className="w-4 h-4 shrink-0" />,
          active: !isAppSettingsOpen && activeHome === "what-is-sodium",
          onClick: () => triggerSection("/", { appSection: "what-is-sodium" }),
        },
        { kind: "header", id: "discover-header-basic", label: "Basic" },
        {
          kind: "item",
          id: "discover-basic-start-menu",
          label: "Begin menu",
          icon: <LayoutGrid className="w-4 h-4 shrink-0" />,
          active: !isAppSettingsOpen && activeHome === "basic-start-menu",
          onClick: () => triggerSection("/", { appSection: "basic-start-menu" }),
        },
        {
          kind: "item",
          id: "discover-basic-taskbar",
          label: "Dockbar",
          icon: <PanelBottom className="w-4 h-4 shrink-0" />,
          active: !isAppSettingsOpen && activeHome === "basic-taskbar",
          onClick: () => triggerSection("/", { appSection: "basic-taskbar" }),
        },
        {
          kind: "item",
          id: "discover-basic-search",
          label: "Search",
          icon: <Search className="w-4 h-4 shrink-0" />,
          active: !isAppSettingsOpen && activeHome === "basic-search",
          onClick: () => triggerSection("/", { appSection: "basic-search" }),
        },
        {
          kind: "item",
          id: "discover-basic-task-view",
          label: "Mission Controls",
          icon: <Layers className="w-4 h-4 shrink-0" />,
          active: !isAppSettingsOpen && activeHome === "basic-task-view",
          onClick: () => triggerSection("/", { appSection: "basic-task-view" }),
        },
        {
          kind: "item",
          id: "discover-basic-control-center",
          label: "Control center",
          icon: <SlidersHorizontal className="w-4 h-4 shrink-0" />,
          active: !isAppSettingsOpen && activeHome === "basic-control-center",
          onClick: () => triggerSection("/", { appSection: "basic-control-center" }),
        },
        { kind: "header", id: "discover-header-apps", label: "Apps" },
        ...discoverAppsEntries,
        { kind: "header", id: "discover-header-advanced", label: "Advanced" },
        {
          kind: "item",
          id: "discover-adv-design-principles",
          label: "Design principles",
          icon: <Palette className="w-4 h-4 shrink-0" />,
          active: !isAppSettingsOpen && activeHome === "adv-design-principles",
          onClick: () => triggerSection("/", { appSection: "adv-design-principles" }),
        },
        {
          kind: "item",
          id: "discover-adv-insider-program",
          label: "Sodium Insider Program",
          icon: <FlaskConical className="w-4 h-4 shrink-0" />,
          active: !isAppSettingsOpen && activeHome === "adv-insider-program",
          onClick: () => triggerSection("/", { appSection: "adv-insider-program" }),
        },
      ],
    };
  }, [currentRoute, state, appTitle, navigate, isCompactWindow, onCloseMobile, distinctCategories]);

  const showTooltip = (label: string, e: React.MouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setTooltip({
      label,
      top: rect.top + rect.height / 2,
      left: rect.right + 8,
    });
  };

  const renderNavItems = (collapsed: boolean) => (
    <div className="flex-1 overflow-y-auto no-scrollbar px-2 pb-3 space-y-0.5">
      {entries.map((entry) => {
        if (entry.kind === "divider") {
          return (
            <div
              key={entry.id}
              role="separator"
              className="my-2 mx-1.5 h-[1px] bg-black/10 dark:bg-white/10"
            />
          );
        }
        if (entry.kind === "header") {
          if (collapsed) {
            return (
              <div
                key={entry.id}
                role="separator"
                className="my-2 mx-1.5 h-[1px] bg-black/10 dark:bg-white/10"
              />
            );
          }
          return (
            <div key={entry.id} className="pt-3 pb-1 px-3 flex items-center">
              <span className="text-[11.5px] font-semibold text-black/55 dark:text-white/55 tracking-[0.01em] select-none">
                {entry.label}
              </span>
            </div>
          );
        }
        const itemColorClass = entry.active
          ? "bg-black/5 dark:bg-white/[0.08] text-black dark:text-white font-medium shadow-xs"
          : "text-black/80 dark:text-white hover:bg-black/5 dark:hover:bg-white/[0.05] hover:text-black dark:hover:text-white font-normal";

        return (
          <button
            key={entry.id}
            type="button"
            data-nav-active={entry.active ? "true" : undefined}
            onClick={entry.onClick}
            onMouseEnter={collapsed ? (e) => showTooltip(entry.label, e) : undefined}
            onMouseLeave={collapsed ? () => setTooltip(null) : undefined}
            aria-label={entry.label}
            aria-current={entry.active ? "page" : undefined}
            className={`sidebar-nav-item relative w-full h-[32px] flex items-center ${
              collapsed ? "justify-center px-0" : "gap-3 px-3"
            } rounded-[6px] text-[13px] text-left transition-colors cursor-pointer border-none ${itemColorClass}`}
          >
            <span className="flex items-center justify-center shrink-0">{entry.icon}</span>
            {!collapsed && <span className="truncate">{entry.label}</span>}
          </button>
        );
      })}
    </div>
  );

  const baseRoute = (currentRoute || "/").split(/[?#]/)[0]?.toLowerCase() || "/";
  const isProjectOdionRoute =
    baseRoute === "/project-odion" || baseRoute.startsWith("/project-odion/");
  const isSettingsActive = state.appSection === "settings";

  const handleOpenAppSettings = () => {
    navigate(baseRoute, { appSection: "settings", sectionNonce: Date.now() });
    if (isCompactWindow && onCloseMobile) onCloseMobile();
  };

  const renderFooterSettings = (collapsed: boolean) => (
    <div className="p-2 border-t shrink-0 border-black/[0.06] dark:border-white/[0.07]">
      <button
        type="button"
        data-nav-active={isSettingsActive ? "true" : undefined}
        onClick={handleOpenAppSettings}
        onMouseEnter={collapsed ? (e) => showTooltip("Settings", e) : undefined}
        onMouseLeave={collapsed ? () => setTooltip(null) : undefined}
        aria-label="Settings"
        aria-current={isSettingsActive ? "page" : undefined}
        className={`sidebar-nav-item relative w-full h-[32px] flex items-center ${
          collapsed ? "justify-center px-0" : "gap-3 px-3"
        } rounded-[6px] text-[13px] text-left transition-colors cursor-pointer border-none ${
          isSettingsActive
            ? "bg-black/5 dark:bg-white/[0.08] text-black dark:text-white font-medium shadow-xs"
            : "text-black/80 dark:text-white hover:bg-black/5 dark:hover:bg-white/[0.05] hover:text-black dark:hover:text-white font-normal"
        }`}
      >
        <FluentSettingsIcon className="w-[18px] h-[18px] shrink-0 settings-spin-icon text-black dark:text-white" />
        {!collapsed && <span className="truncate">Settings</span>}
      </button>
    </div>
  );

  // Match the parent Mica frame's background & opacity, just slightly brighter
  const embeddedSurfaceStyle = getWindowSidebarSurfaceStyle(settings.theme);
  const hasSearch = Boolean((searchPlaceholder && onSearchChange) || isProjectOdionRoute);
  const indicatorDependencyKey = `${currentRoute}|${entries.length}|${isCollapsed}|${hasSearch}|${state.appSection || ""}|${state.initialCategory || ""}|${state.appTab || ""}|${state.appFilter || ""}|${state.appCategory || ""}|${state.folderId || ""}|${isSettingsActive}|${isMobileOpen}`;

  const renderSidebarSearch = (
    collapsed: boolean,
    inputRef?: React.RefObject<HTMLInputElement | null>,
    containerRef?: React.RefObject<HTMLDivElement | null>,
  ) => {
    if (!hasSearch) return null;
    if (collapsed) {
      return (
        <div className="px-2 pb-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              pendingSearchFocusRef.current = true;
              onToggleCollapse?.();
            }}
            onMouseEnter={(e) =>
              showTooltip(isProjectOdionRoute ? "Find a setting" : searchPlaceholder || "Search", e)
            }
            onMouseLeave={() => setTooltip(null)}
            aria-label={isProjectOdionRoute ? "Find a setting" : searchPlaceholder || "Search"}
            className="sidebar-nav-item relative w-full h-[36px] flex items-center justify-center rounded-[6px] text-black/80 dark:text-white hover:bg-black/5 dark:hover:bg-white/[0.05] hover:text-black dark:hover:text-white transition-colors cursor-pointer border-none"
          >
            <Search className="w-4 h-4 shrink-0" />
          </button>
        </div>
      );
    }

    if (isProjectOdionRoute) {
      return (
        <div ref={containerRef} className="px-2.5 pb-2.5 shrink-0 relative z-40">
          <div
            id="odion-settings-search-box"
            className="app-search-box relative flex items-center gap-2 px-2.5 h-[34px] rounded-[6px] transition-colors"
          >
            <FluentSearchIcon className="w-[15px] h-[15px] text-[#111827] dark:text-white shrink-0 pointer-events-none" />
            <input
              ref={inputRef}
              type="text"
              aria-label="Find a setting"
              value={odionSearchQuery}
              spellCheck={false}
              autoCapitalize="off"
              autoComplete="off"
              autoCorrect="off"
              onFocus={() => setIsOdionSearchOpen(true)}
              onChange={(e) => {
                setOdionSearchQuery(e.target.value);
                setIsOdionSearchOpen(true);
              }}
              onKeyDown={(e) => {
                if (e.key === "Escape") {
                  setIsOdionSearchOpen(false);
                  if (odionSearchQuery) {
                    e.stopPropagation();
                    setOdionSearchQuery("");
                  }
                  return;
                }
                if (e.key === "ArrowDown" && odionSearchResults.length > 0) {
                  e.preventDefault();
                  setIsOdionSearchOpen(true);
                  setOdionSearchActiveIdx((prev) => (prev + 1) % odionSearchResults.length);
                  return;
                }
                if (e.key === "ArrowUp" && odionSearchResults.length > 0) {
                  e.preventDefault();
                  setIsOdionSearchOpen(true);
                  setOdionSearchActiveIdx(
                    (prev) => (prev - 1 + odionSearchResults.length) % odionSearchResults.length,
                  );
                  return;
                }
                if (e.key === "Enter" && odionSearchResults.length > 0) {
                  e.preventDefault();
                  const target = odionSearchResults[odionSearchActiveIdx] ?? odionSearchResults[0];
                  if (target) handleSelectOdionSearchOption(target);
                }
              }}
              placeholder="Find a setting"
              className="flex-1 min-w-0 !bg-transparent text-[12.5px] text-[#18181b] dark:text-white placeholder:text-neutral-500 dark:placeholder:text-neutral-400 !outline-none !border-none !border-b-0 !shadow-none leading-none py-0"
            />
            {odionSearchQuery && (
              <button
                type="button"
                aria-label="Clear settings search"
                onClick={(e) => {
                  e.stopPropagation();
                  setOdionSearchQuery("");
                  setIsOdionSearchOpen(false);
                  inputRef?.current?.focus();
                }}
                className="p-0.5 rounded hover:bg-black/10 dark:hover:bg-white/10 text-neutral-500 dark:text-neutral-300 hover:text-[#18181b] dark:hover:text-white transition-colors cursor-pointer shrink-0 border-none bg-transparent"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {isOdionSearchOpen && odionSearchQuery.trim() && (
            <div
              role="listbox"
              aria-label="Matching settings"
              className={`absolute left-2.5 top-[calc(100%-2px)] z-50 rounded-[8px] shadow-2xl overflow-hidden backdrop-blur-2xl bg-white/95 dark:bg-[#262a31]/95 border border-black/10 dark:border-white/12 p-1.5 space-y-0.5 ${
                isCompactWindow ? "right-2.5" : "w-[290px]"
              }`}
            >
              {odionSearchResults.length === 0 ? (
                <div className="px-3 py-3 text-[12.5px] text-center text-[#52525b] dark:text-[#cbd5e1]">
                  No matching settings found for "{odionSearchQuery.trim()}"
                </div>
              ) : (
                odionSearchResults.map((option, idx) => {
                  const isSelected = idx === odionSearchActiveIdx;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      onMouseEnter={() => setOdionSearchActiveIdx(idx)}
                      onClick={() => handleSelectOdionSearchOption(option)}
                      className={`w-full px-3 py-2 rounded-[6px] flex items-center justify-between gap-3 text-left transition-colors cursor-pointer border-none ${
                        isSelected
                          ? "bg-black/[0.07] dark:bg-white/[0.12]"
                          : "bg-transparent hover:bg-black/[0.05] dark:hover:bg-white/[0.08]"
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-[13px] font-medium truncate text-[#18181b] dark:text-white">
                          {option.title}
                        </div>
                        <div className="text-[11.5px] truncate mt-0.5 text-[#52525b] dark:text-[#cbd5e1]">
                          {option.sectionLabel} · {option.subtitle}
                        </div>
                      </div>
                      <ChevronRight className="w-3.5 h-3.5 text-black/60 dark:text-white/75 shrink-0" />
                    </button>
                  );
                })
              )}
            </div>
          )}
        </div>
      );
    }

    if (!onSearchChange) return null;

    return (
      <div className="px-2.5 pb-2.5 shrink-0">
        <div className="app-search-box relative flex items-center gap-2 px-2.5 h-[34px] rounded-[6px] transition-colors">
          <FluentSearchIcon className="w-[15px] h-[15px] text-[#111827] dark:text-white shrink-0 pointer-events-none" />
          <input
            ref={inputRef}
            type="text"
            value={searchQuery}
            spellCheck={false}
            autoCapitalize="off"
            autoComplete="off"
            autoCorrect="off"
            onChange={(e) => onSearchChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape" && searchQuery) {
                e.stopPropagation();
                onSearchChange("");
              }
            }}
            placeholder={searchPlaceholder}
            aria-label={searchPlaceholder}
            className="flex-1 min-w-0 !bg-transparent text-[12.5px] text-[#18181b] dark:text-white placeholder:text-neutral-500 dark:placeholder:text-neutral-400 !outline-none !border-none !border-b-0 !shadow-none leading-none py-0"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onSearchChange("");
                inputRef?.current?.focus();
              }}
              aria-label="Clear search"
              className="p-0.5 rounded hover:bg-black/10 dark:hover:bg-white/10 text-neutral-500 dark:text-neutral-300 hover:text-[#18181b] dark:hover:text-white transition-colors cursor-pointer shrink-0 border-none bg-transparent"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
    );
  };

  const overlaySurfaceStyle = getWindowOverlaySidebarSurfaceStyle(settings.theme);

  return (
    <>
      {/* Desktop / wide-window embedded NavigationView */}
      {!isCompactWindow && (
        <aside
          aria-label={`${headerLabel} navigation`}
          style={embeddedSurfaceStyle}
          className={`window-app-sidebar flex relative z-30 h-full flex-col pt-1.5 text-[#111827] dark:text-white select-none shrink-0 ${
            isCollapsed ? "overflow-hidden w-[52px]" : "overflow-visible w-[248px]"
          } transition-[width] duration-150`}
        >
          {renderSidebarSearch(isCollapsed, desktopSearchInputRef, desktopOdionSearchRef)}
          <div
            ref={desktopNavRef}
            className="relative flex-1 min-h-0 flex flex-col overflow-hidden"
          >
            <WindowMorphingVerticalIndicator
              containerRef={desktopNavRef}
              dependencyKey={indicatorDependencyKey}
              reduceMotion={settings.reduceAllMotion || settings.animateControls === false}
            />
            {renderNavItems(isCollapsed)}
            {!isProjectOdionRoute && renderFooterSettings(isCollapsed)}
          </div>
        </aside>
      )}

      {/* Compact-window overlay drawer triggered from WindowFrame titlebar hamburger button */}
      <AnimatePresence>
        {isCompactWindow && isMobileOpen && (
          <div className="absolute inset-0 z-[150] flex">
            <motion.div
              initial={
                settings.reduceAllMotion || settings.animateControls === false
                  ? false
                  : { opacity: 0 }
              }
              animate={{ opacity: 1 }}
              exit={
                settings.reduceAllMotion || settings.animateControls === false
                  ? { opacity: 0, transition: { duration: 0 } }
                  : { opacity: 0 }
              }
              transition={
                settings.reduceAllMotion || settings.animateControls === false
                  ? { duration: 0 }
                  : { duration: 0.16 }
              }
              onClick={onCloseMobile}
              className="absolute inset-0 bg-black/35 backdrop-blur-[2px]"
            />
            <motion.aside
              aria-label={`${headerLabel} navigation`}
              initial={
                settings.reduceAllMotion || settings.animateControls === false ? false : { x: -260 }
              }
              animate={{ x: 0 }}
              exit={
                settings.reduceAllMotion || settings.animateControls === false
                  ? { opacity: 0, transition: { duration: 0 } }
                  : { x: -260 }
              }
              transition={
                settings.reduceAllMotion || settings.animateControls === false
                  ? { duration: 0 }
                  : { duration: 0.2, ease: [0.22, 1, 0.36, 1] }
              }
              style={overlaySurfaceStyle}
              className="window-app-sidebar relative z-10 w-[252px] max-w-[82%] h-full flex flex-col border-r border-[#e5e5e5] dark:border-[#2e2e2e] text-[#111827] dark:text-white select-none shadow-xl"
            >
              <div className="px-2.5 pt-2.5 pb-2 flex items-center justify-end shrink-0">
                <button
                  type="button"
                  onClick={onCloseMobile}
                  aria-label="Close navigation"
                  className="w-8 h-8 rounded-[6px] flex items-center justify-center text-black dark:text-white hover:bg-black/5 dark:hover:bg-white/10 transition-colors cursor-pointer border-none bg-transparent shrink-0"
                >
                  <X className="w-4 h-4 stroke-[1.75]" />
                </button>
              </div>
              {renderSidebarSearch(false, drawerSearchInputRef, drawerOdionSearchRef)}
              <div
                ref={drawerNavRef}
                className="relative flex-1 min-h-0 flex flex-col overflow-hidden"
              >
                <WindowMorphingVerticalIndicator
                  containerRef={drawerNavRef}
                  dependencyKey={indicatorDependencyKey}
                  reduceMotion={settings.reduceAllMotion || settings.animateControls === false}
                />
                {renderNavItems(false)}
                {!isProjectOdionRoute && renderFooterSettings(false)}
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Collapsed hover tooltip */}
      {isCollapsed && tooltip && !isCompactWindow && (
        <div
          style={{ top: tooltip.top, left: tooltip.left }}
          className="fixed -translate-y-1/2 z-[9999] pointer-events-none px-2.5 py-1 rounded-[5px] bg-[#2c3037] text-white text-[11.5px] font-medium shadow-md border border-white/10 whitespace-nowrap"
        >
          {tooltip.label}
        </div>
      )}
    </>
  );
};
