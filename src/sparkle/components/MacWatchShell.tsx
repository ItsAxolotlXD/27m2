import React, { useContext, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { getTabSlideMotionProps } from "../utils/tabSlideTransition";
import {
  Calendar,
  ChevronLeft,
  Compass,
  Heart,
  LayoutGrid,
  PanelLeft,
  SearchSparkle,
  Settings,
  Tv,
  X,
} from "@/sparkle/components/FluentRegularIcons";
import { WindowTitleBarPortalContext } from "./WindowFrame";
import { getWindowFrameSurfaceStyle } from "./WindowAppSidebar";
import { WatchSettingsView } from "./WatchSettingsView";
import { useSettings } from "../hooks/useSettings";
import { useRubberBandBounce } from "../hooks/useRubberBandBounce";

export type WatchSectionId = "explore" | "live-tv" | "channels" | "favorites";

interface MacWatchShellProps {
  activeSection: WatchSectionId;
  title: string;
  subtitle?: string | undefined;
  isLive?: boolean | undefined;
  totalChannels?: number | undefined;
  favoritesCount?: number | undefined;
  categories?: string[] | undefined;
  selectedCategory?: string | undefined;
  onSelectCategory?: ((category: string) => void) | undefined;
  searchQuery?: string | undefined;
  onSearchChange?: ((query: string) => void) | undefined;
  searchPlaceholder?: string | undefined;
  navigate: (route: string, state?: unknown) => void;
  onOpenEpg?: (() => void) | undefined;
  initialSettingsOpen?: boolean | undefined;
  settingsNonce?: number | undefined;
  toolbarActions?: React.ReactNode;
  overlay?: React.ReactNode;
  contentClassName?: string | undefined;
  isExploreActive?: boolean | undefined;
  onSelectExplore?: (() => void) | undefined;
  onSelectLiveTv?: (() => void) | undefined;
  exploreContent?: React.ReactNode;
  children: React.ReactNode;
}

export const MacWatchShell: React.FC<MacWatchShellProps> = ({
  activeSection,
  title,
  subtitle,
  isLive = false,
  totalChannels,
  favoritesCount,
  categories = [],
  selectedCategory,
  onSelectCategory,
  searchQuery = "",
  onSearchChange,
  searchPlaceholder = "Search channels",
  navigate,
  onOpenEpg,
  initialSettingsOpen = false,
  settingsNonce,
  toolbarActions,
  overlay,
  contentClassName = "px-4 sm:px-6 pb-10 pt-2",
  isExploreActive = false,
  onSelectExplore,
  onSelectLiveTv,
  exploreContent,
  children,
}) => {
  const { settings } = useSettings();
  const { isInsideWindowFrame } = useContext(WindowTitleBarPortalContext);
  const isLightMode = settings.theme === "light";

  const [sidebarOpen, setSidebarOpen] = useState(() => !settings.mobileMode);
  const [isSettingsView, setIsSettingsView] = useState(initialSettingsOpen);

  useEffect(() => {
    if (settings.mobileMode) {
      setSidebarOpen(false);
    }
  }, [settings.mobileMode]);

  useEffect(() => {
    setIsSettingsView(initialSettingsOpen);
  }, [initialSettingsOpen, settingsNonce]);

  const sidebarScrollRef = useRef<HTMLDivElement>(null);
  const sidebarBounceRef = useRef<HTMLDivElement>(null);
  const contentScrollRef = useRef<HTMLDivElement>(null);
  const contentBounceRef = useRef<HTMLDivElement>(null);

  useRubberBandBounce({
    scrollRef: sidebarScrollRef,
    contentRef: sidebarBounceRef,
    disabled: settings.reduceAllMotion,
  });

  useRubberBandBounce({
    scrollRef: contentScrollRef,
    contentRef: contentBounceRef,
    disabled: settings.reduceAllMotion,
  });

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if ((e.metaKey || e.ctrlKey) && e.key === "\\") {
      e.preventDefault();
      setSidebarOpen((prev) => !prev);
    }
  };

  const renderNavItem = (opts: {
    id: string;
    label: string;
    icon: React.ReactNode;
    active: boolean;
    badge?: number | undefined;
    onClick: () => void;
  }) => (
    <button
      key={opts.id}
      type="button"
      data-watch-sidebar-item="true"
      data-active={opts.active ? "true" : "false"}
      onClick={opts.onClick}
      className={`w-full h-[30px] px-2.5 rounded-[9px] flex items-center gap-2 text-[13px] font-medium text-left border-0 cursor-pointer transition-colors ${
        opts.active
          ? isLightMode
            ? "bg-black/[0.08] text-[#1d1d1f]"
            : "bg-white/[0.16] text-white"
          : isLightMode
            ? "bg-transparent text-[#1f2937] hover:bg-black/[0.045]"
            : "bg-transparent text-white/85 hover:bg-white/[0.08]"
      }`}
    >
      <span className="w-[18px] h-[18px] flex items-center justify-center shrink-0">
        {opts.icon}
      </span>
      <span className="truncate flex-1">{opts.label}</span>
      {opts.badge !== undefined && opts.badge > 0 && (
        <span className="text-[11px] tabular-nums opacity-55">{opts.badge}</span>
      )}
    </button>
  );

  return (
    <div
      id="mac-watch-app"
      data-watch-theme={isLightMode ? "light" : "dark"}
      tabIndex={0}
      onKeyDown={handleKeyDown}
      style={{
        ...(isInsideWindowFrame ? {} : getWindowFrameSurfaceStyle(settings.theme)),
        fontFamily:
          "'Google Sans Flex', 'Be Vietnam Pro', system-ui, -apple-system, 'Segoe UI', sans-serif",
      }}
      className="relative w-full h-full min-h-[420px] flex overflow-hidden select-none outline-none text-[#1d1d1f] dark:text-[#f5f5f7]"
    >
      {/* Translucent Left Sidebar (matching Searcher, Notes & System Preferences) */}
      <AnimatePresence initial={false}>
        {sidebarOpen && (
          <motion.aside
            key="mac-watch-sidebar"
            initial={{ width: 0, opacity: 0 }}
            animate={{ width: 236, opacity: 1 }}
            exit={{ width: 0, opacity: 0 }}
            transition={
              settings.reduceAllMotion
                ? { duration: 0 }
                : { duration: 0.18, ease: [0.22, 1, 0.36, 1] }
            }
            className="mac-watch-sidebar shrink-0 h-full overflow-hidden z-10 flex flex-col"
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
                data-watch-shiny-btn="true"
                data-window-no-drag="true"
                onClick={() => setSidebarOpen(false)}
                aria-label="Hide sidebar"
                title="Hide sidebar (Ctrl+\\)"
                className="relative w-8 h-8 rounded-full flex items-center justify-center cursor-pointer mac-watch-toolbar-pill shrink-0"
              >
                <PanelLeft className="w-[15px] h-[15px]" />
              </button>
            </div>

            {/* Menubar-style Search capsule (matches System Preferences & Notes) */}
            {onSearchChange && (
              <div className="px-3 pb-2.5 shrink-0">
                <div className="menubar-search-capsule h-[30px] pl-3 pr-2.5 rounded-full flex items-center gap-2">
                  <SearchSparkle
                    className={`w-[15px] h-[15px] shrink-0 opacity-90 ${
                      isLightMode ? "text-[#111827]/75" : "text-white/85"
                    }`}
                  />
                  <input
                    value={searchQuery}
                    onChange={(e) => onSearchChange(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Escape") onSearchChange("");
                    }}
                    placeholder={searchPlaceholder}
                    aria-label={searchPlaceholder}
                    className={`w-full min-w-0 bg-transparent border-0 outline-none text-[12px] ${
                      isLightMode
                        ? "text-[#111827] placeholder:text-[#111827]/65"
                        : "text-white placeholder:text-white/70"
                    }`}
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      data-watch-plain-btn="true"
                      aria-label="Clear search"
                      onClick={() => onSearchChange("")}
                      className="w-4 h-4 rounded-full bg-black/15 dark:bg-white/20 flex items-center justify-center cursor-pointer border-0 shrink-0"
                    >
                      <X className="w-2.5 h-2.5" />
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Sidebar navigation */}
            <nav
              ref={sidebarScrollRef}
              aria-label="TV navigation"
              className="flex-1 min-h-0 overflow-y-auto overscroll-y-contain px-2.5 pb-3"
            >
              <div ref={sidebarBounceRef} className="space-y-4">
                <div className="space-y-0.5">
                  <div className="px-2.5 pb-1 text-[11px] font-semibold tracking-tight text-black/45 dark:text-white/45">
                    Library
                  </div>
                  {renderNavItem({
                    id: "nav-explore",
                    label: "Explore",
                    icon: <Compass className="w-[15px] h-[15px]" />,
                    active: !isSettingsView && (isExploreActive || activeSection === "explore"),
                    onClick: () => {
                      setIsSettingsView(false);
                      if (onSelectExplore) {
                        onSelectExplore();
                      } else {
                        navigate("/live-tv", { openExplore: true, sectionNonce: Date.now() });
                      }
                    },
                  })}
                  {renderNavItem({
                    id: "nav-live-tv",
                    label: "Live TV",
                    icon: <Tv className="w-[15px] h-[15px]" />,
                    active: !isSettingsView && !isExploreActive && activeSection === "live-tv",
                    onClick: () => {
                      setIsSettingsView(false);
                      if (onSelectLiveTv) {
                        onSelectLiveTv();
                      } else if (activeSection !== "live-tv") {
                        navigate("/live-tv", { openLivePlayer: true, sectionNonce: Date.now() });
                      }
                    },
                  })}
                  {renderNavItem({
                    id: "nav-channels",
                    label: "Channels",
                    icon: <LayoutGrid className="w-[15px] h-[15px]" />,
                    active: !isSettingsView && activeSection === "channels",
                    badge: totalChannels,
                    onClick: () => {
                      setIsSettingsView(false);
                      if (activeSection !== "channels") navigate("/channels");
                    },
                  })}
                  {renderNavItem({
                    id: "nav-favorites",
                    label: "Favorites",
                    icon: <Heart className="w-[15px] h-[15px]" />,
                    active: !isSettingsView && activeSection === "favorites",
                    badge: favoritesCount,
                    onClick: () => {
                      setIsSettingsView(false);
                      if (activeSection !== "favorites") navigate("/favorites");
                    },
                  })}
                </div>

                {categories.length > 0 && (
                  <div className="space-y-0.5">
                    <div className="px-2.5 pb-1 text-[11px] font-semibold tracking-tight text-black/45 dark:text-white/45">
                      Categories
                    </div>
                    {categories.map((cat) =>
                      renderNavItem({
                        id: `cat-${cat}`,
                        label: cat,
                        icon: (
                          <span
                            className={`w-[6px] h-[6px] rounded-full shrink-0 ${
                              !isSettingsView && selectedCategory === cat
                                ? "bg-[#007aff] dark:bg-[#4cc2ff]"
                                : isLightMode
                                  ? "bg-black/25"
                                  : "bg-white/30"
                            }`}
                          />
                        ),
                        active: !isSettingsView && selectedCategory === cat,
                        onClick: () => {
                          setIsSettingsView(false);
                          if (onSelectCategory) {
                            onSelectCategory(cat);
                          } else {
                            navigate("/live-tv", {
                              appCategory: cat,
                              sectionNonce: Date.now(),
                            });
                          }
                        },
                      }),
                    )}
                  </div>
                )}
              </div>
            </nav>

            {/* Bottom actions row */}
            <div className="px-2.5 py-2 border-t border-black/[0.06] dark:border-white/[0.08] shrink-0 space-y-0.5">
              {onOpenEpg &&
                renderNavItem({
                  id: "nav-epg",
                  label: "Schedule (EPG)",
                  icon: <Calendar className="w-[15px] h-[15px]" />,
                  active: false,
                  onClick: () => {
                    setIsSettingsView(false);
                    onOpenEpg();
                  },
                })}
              {renderNavItem({
                id: "nav-settings",
                label: "Options",
                icon: <Settings className="w-[15px] h-[15px]" />,
                active: isSettingsView,
                onClick: () => setIsSettingsView((prev) => !prev),
              })}
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      {/* Right Solid Canvas */}
      <div className="mac-watch-canvas relative flex-1 min-w-0 h-full flex flex-col">
        {/* Top Floating Glass Toolbar (drag region for titlebarless window) */}
        <header
          data-window-drag-region="true"
          className={`mac-watch-titlebar-surface h-[54px] pr-3.5 ${
            !sidebarOpen && isInsideWindowFrame ? "pl-[78px]" : "pl-3.5"
          } flex items-center gap-2.5 shrink-0 z-20 transition-[padding] duration-150`}
        >
          {!sidebarOpen && (
            <button
              type="button"
              data-watch-shiny-btn="true"
              data-window-no-drag="true"
              onClick={() => setSidebarOpen(true)}
              aria-label="Show sidebar"
              title="Show sidebar (Ctrl+\\)"
              className="relative w-8 h-8 rounded-full flex items-center justify-center cursor-pointer mac-watch-toolbar-pill shrink-0"
            >
              <PanelLeft className="w-[15px] h-[15px]" />
            </button>
          )}

          {isSettingsView ? (
            <button
              type="button"
              data-watch-shiny-btn="true"
              data-window-no-drag="true"
              onClick={() => setIsSettingsView(false)}
              className="relative h-[32px] px-3 rounded-full flex items-center gap-1.5 text-[12px] font-medium cursor-pointer mac-watch-toolbar-pill shrink-0"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span>Back to TV</span>
            </button>
          ) : (
            <>
              <div className="min-w-0 flex items-center gap-2 mr-auto">
                {isLive && (
                  <span
                    className="w-2 h-2 rounded-full bg-[#ff3b30] shrink-0 shadow-[0_0_8px_rgba(255,59,48,0.65)]"
                    aria-hidden="true"
                  />
                )}
                <h1 className="text-[15px] font-bold tracking-[-0.01em] truncate">{title}</h1>
                {subtitle && (
                  <span className="hidden sm:inline text-[12px] opacity-55 truncate">
                    {subtitle}
                  </span>
                )}
              </div>

              {toolbarActions && (
                <div data-window-no-drag="true" className="flex items-center gap-2 shrink-0">
                  {toolbarActions}
                </div>
              )}
            </>
          )}
        </header>

        {/* Scrollable Content Canvas */}
        <div ref={contentScrollRef} className="flex-1 min-h-0 overflow-y-auto overscroll-y-contain">
          <div
            ref={contentBounceRef}
            className={isSettingsView ? "px-6 sm:px-10 pb-10 pt-2" : contentClassName}
          >
            <AnimatePresence mode="wait">
              <motion.div
                key={
                  isSettingsView
                    ? "settings"
                    : isExploreActive
                      ? "explore"
                      : `${activeSection}:${selectedCategory ?? "all"}`
                }
                {...getTabSlideMotionProps(
                  settings.reduceAllMotion || settings.animateControls === false,
                )}
              >
                {isSettingsView ? (
                  <WatchSettingsView navigate={navigate} />
                ) : isExploreActive && exploreContent ? (
                  exploreContent
                ) : (
                  children
                )}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>

      {/* Window-scoped overlays (e.g. EPG drawer) */}
      {overlay}
    </div>
  );
};
