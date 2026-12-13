import React, { useMemo, useState } from "react";
import { motion } from "motion/react";
import {
  Bluetooth,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  FolderOpen,
  Keyboard,
  Layers,
  Leaf,
  Lock,
  Monitor,
  Moon,
  Paintbrush,
  Pencil,
  Plane,
  Plus,
  Power,
  RotateCcw,
  Search,
  Settings as SettingsIcon,
  Share2,
  Smartphone,
  Sun,
  Sunset,
  Trash2,
  Volume2,
  VolumeX,
  Wifi,
  X,
  Gauge as SpeedtestDefaultGauge,
} from "@/sparkle/components/FluentRegularIcons";
import { START_APPS } from "../data/startApps";
import { resolveDesktopWallpaper, useSettings } from "../hooks/useSettings";
import { buildStartForYouSuggestions, type StartForYouItem } from "../utils/startForYouSuggestions";
import { Fluent3DNotesIcon, Fluent3DSettingsIcon, Fluent3DWatchPreviewIcon } from "./Fluent3DIcons";
import { FluentHomeIcon, FluentSearchIcon } from "./FluentIcons";
import { START_APP_ICONS, StartMenuRouteIcon } from "./StartAppIcons";
import {
  StartConceptFooterShortcuts,
  StartConceptTabs,
  StartConceptWidgets,
  StartForYouGrid,
  type StartConceptAppItem,
  type StartConceptTab,
} from "./StartLayoutConceptPanel";
import { TaskbarWeatherIcon } from "./WindowsTaskbar";

interface DiscoverBasicShowcaseProps {
  topicId: string;
}

const WINUI_EASE = [0.16, 1, 0.3, 1] as const;

interface SearchMockItem {
  id: string;
  title: string;
  subtitle: string;
  isOpen?: boolean;
  startAppId?: string;
  isToggle?: boolean;
  toggleKey?: "mobileMode" | "spatialGlass";
  isHistory?: boolean;
}

const REAL_SEARCH_MOCK_ITEMS: SearchMockItem[] = [
  {
    id: "hist-discover",
    title: "Discover",
    subtitle: "Open",
    isOpen: true,
    isHistory: true,
    startAppId: "app-home",
  },
  {
    id: "page-screenbox",
    title: "Screenbox",
    subtitle: "Open",
    isOpen: true,
    startAppId: "app-screenbox",
  },
  {
    id: "page-file-explorer",
    title: "Flow Explorer",
    subtitle: "Open",
    isOpen: true,
    startAppId: "app-file-explorer",
  },
  {
    id: "page-notes",
    title: "Notes",
    subtitle: "Open",
    isOpen: true,
    startAppId: "app-notes",
  },
  {
    id: "flag-mobile-mode",
    title: "Mobile mode",
    subtitle: "Control Center",
    isToggle: true,
    toggleKey: "mobileMode",
  },
  {
    id: "flag-spatial-glass",
    title: "Spatial Glass & Blur (Acrylic)",
    subtitle: "System Setting",
    isToggle: true,
    toggleKey: "spatialGlass",
  },
  {
    id: "tool-sodver",
    title: "About Sodium",
    subtitle: "Run command · sodver",
    startAppId: "app-sodver",
  },
  {
    id: "page-weather",
    title: "Weather",
    subtitle: "Open",
    isOpen: true,
    startAppId: "app-weather",
  },
];

interface PreviewWindowCard {
  id: string;
  route: string;
  title: string;
  snapped?: boolean;
}

interface PreviewDesktop {
  id: string;
  name: string;
  windows: PreviewWindowCard[];
}

const INITIAL_TASKVIEW_DESKTOPS: PreviewDesktop[] = [
  {
    id: "desktop-1",
    name: "Desktop 1",
    windows: [
      { id: "win-discover", route: "/", title: "Discover" },
      { id: "win-explorer", route: "/file-explorer", title: "Flow Explorer", snapped: true },
      { id: "win-notes", route: "/notes", title: "Notes", snapped: true },
    ],
  },
  {
    id: "desktop-2",
    name: "Desktop 2",
    windows: [
      { id: "win-screenbox", route: "/screenbox", title: "Screenbox" },
      { id: "win-weather", route: "/weather", title: "Weather" },
    ],
  },
];

type CcTileId =
  | "theme"
  | "night-light"
  | "airplane-mode"
  | "energy-saver"
  | "nearby-sharing"
  | "touch-keyboard"
  | "mobile-mode"
  | "speedtest"
  | "pc-settings"
  | "customize"
  | "wifi"
  | "bluetooth";

const DEFAULT_CC_TILES: CcTileId[] = [
  "theme",
  "night-light",
  "airplane-mode",
  "energy-saver",
  "nearby-sharing",
  "touch-keyboard",
  "mobile-mode",
  "speedtest",
  "pc-settings",
  "customize",
];

const EXTRA_CC_TILES: Array<{ id: CcTileId; label: string }> = [
  { id: "wifi", label: "Wi-Fi" },
  { id: "bluetooth", label: "Bluetooth" },
];

export const DiscoverBasicShowcase: React.FC<DiscoverBasicShowcaseProps> = ({ topicId }) => {
  const { settings } = useSettings();
  const isGlobalLight = settings.theme === "light";
  const reduceMotion = Boolean(settings.reduceAllMotion);
  const wallpaperUrl = resolveDesktopWallpaper(settings).image;

  // Start menu showcase state (matches real WindowsStartMenu + StartLayoutConcept)
  const [startTab, setStartTab] = useState<StartConceptTab>("pinned");
  const [startQuery, setStartQuery] = useState("");
  const [isStartPowerOpen, setIsStartPowerOpen] = useState(false);

  // Taskbar showcase state
  const [taskbarMode, setTaskbarMode] = useState<"float" | "left" | "mobile">("float");
  const [snapPreview, setSnapPreview] = useState(true);

  // Search flyout showcase state (matches real WindowsTaskbar Search flyout)
  const [searchQuery, setSearchQuery] = useState("");
  const [showAllSearch, setShowAllSearch] = useState(false);
  const [mockMobileSetting, setMockMobileSetting] = useState(false);
  const [mockAcrylicSetting, setMockAcrylicSetting] = useState(true);

  // Task View showcase state (matches real TaskViewSwitcher)
  const [desktops, setDesktops] = useState<PreviewDesktop[]>(INITIAL_TASKVIEW_DESKTOPS);
  const [activeDesktopId, setActiveDesktopId] = useState("desktop-1");
  const [activeWinId, setActiveWinId] = useState("win-discover");

  // Control Center showcase state (matches real WindowsTaskbar Control Center)
  const [ccLightMode, setCcLightMode] = useState(isGlobalLight);
  const [ccNightLight, setCcNightLight] = useState(false);
  const [ccAirplane, setCcAirplane] = useState(false);
  const [ccEnergySaver, setCcEnergySaver] = useState(false);
  const [ccNearby, setCcNearby] = useState(false);
  const [ccTouchKb, setCcTouchKb] = useState(false);
  const [ccMobileMode, setCcMobileMode] = useState(false);
  const [ccWifi, setCcWifi] = useState(true);
  const [ccBluetooth, setCcBluetooth] = useState(true);
  const [ccBrightness, setCcBrightness] = useState(85);
  const [ccVolume, setCcVolume] = useState(68);
  const [ccMuted, setCcMuted] = useState(false);
  const [ccCustomize, setCcCustomize] = useState(false);
  const [ccTileIds, setCcTileIds] = useState<CcTileId[]>(DEFAULT_CC_TILES);

  const startMenuApps = useMemo<StartConceptAppItem[]>(() => {
    return START_APPS.filter(
      (app) =>
        !app.legacyHidden &&
        !app.devOnly &&
        !["app-channels", "app-favorites", "app-search"].includes(app.id),
    )
      .slice(0, 16)
      .map((app) => ({
        id: app.id,
        label: app.id === "app-home" ? "Discover" : app.label,
        ...(app.route ? { route: app.route } : {}),
        ...(app.externalUrl ? { externalUrl: app.externalUrl } : {}),
        renderIcon:
          START_APP_ICONS[app.id] ?? ((cls = "w-8 h-8") => <FluentHomeIcon className={cls} />),
      }));
  }, []);

  const mockForYouItems = useMemo<StartForYouItem[]>(
    () =>
      buildStartForYouSuggestions({
        channels: [],
        notes: [
          {
            id: "demo-note",
            title: "Sodium 27 Notes",
            content: "Pinned workspace ideas, Aero Snap checklist, and keyboard shortcuts.",
            colorId: "yellow",
            createdAt: Date.now() - 3600000,
            updatedAt: Date.now(),
          },
        ],
        pinnedApps: startMenuApps.map(({ id, label, route, externalUrl }) => ({
          id,
          label,
          ...(route ? { route } : {}),
          ...(externalUrl ? { externalUrl } : {}),
        })),
        galleryItems: [],
        galleryFolders: [
          {
            id: "demo-wallpapers",
            name: "Wallpapers",
            dateCreated: "2026-11-28T00:00:00Z",
          },
        ],
        onLaunchApp: () => {},
        onSelectChannel: () => {},
        onSelectNote: () => {},
        onLaunchRoute: () => {},
        onClose: () => {},
      }),
    [startMenuApps],
  );

  // 1. REAL START MENU COPY (WindowsStartMenu + StartLayoutConcept)
  if (topicId === "basic-start-menu") {
    const q = startQuery.trim().toLowerCase();
    const filteredStartApps = q
      ? startMenuApps.filter((a) => a.label.toLowerCase().includes(q))
      : startMenuApps;
    const sortedAllApps = [...filteredStartApps].sort((a, b) =>
      a.label.localeCompare(b.label, "en", { sensitivity: "base" }),
    );

    return (
      <section className="space-y-2.5" aria-label="Real Begin menu interactive preview">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-[15.5px] font-semibold">Begin menu preview</h2>
            <p className="text-[12px] text-black/60 dark:text-white/60">
              Try switching For you / Pinned / All / Recents tabs or typing to filter apps.
            </p>
          </div>
        </div>

        <div
          style={{
            backgroundImage: `url('${wallpaperUrl}')`,
            backgroundSize: "cover",
            backgroundPosition: "center",
          }}
          className="relative overflow-hidden rounded-[12px] border border-black/15 dark:border-white/15 pt-5 px-3 sm:px-5 pb-14 flex flex-col items-center justify-end"
        >
          {/* Exact #windows-start-menu */}
          <div
            style={{
              backgroundColor: isGlobalLight
                ? "rgba(243, 243, 243, 0.86)"
                : "rgba(30, 32, 37, 0.86)",
              backdropFilter: "blur(42px) saturate(180%)",
              WebkitBackdropFilter: "blur(42px) saturate(180%)",
            }}
            className="w-full max-w-[740px] rounded-[12px] flex flex-col overflow-hidden select-none text-[#111827] dark:text-white shadow-[0_18px_48px_rgba(0,0,0,0.34)]"
          >
            {/* Top Search Bar + Direct Command + Power */}
            <div className="px-4 sm:px-6 pt-4 pb-2.5 flex items-center gap-2 shrink-0">
              <button
                type="button"
                aria-label="Direct Command"
                title="Direct Command"
                className="w-9 h-9 rounded-[6px] flex items-center justify-center shrink-0 hover:bg-black/[0.06] dark:hover:bg-white/[0.08] transition-colors cursor-pointer border-none bg-transparent"
              >
                <span
                  role="img"
                  aria-hidden="true"
                  className="inline-block w-4 h-4 shrink-0 home-icon-themed pointer-events-none select-none"
                  style={{
                    maskImage: "url('/assets/aistudio/image_141d85b6.png')",
                    WebkitMaskImage: "url('/assets/aistudio/image_141d85b6.png')",
                    maskSize: "contain",
                    WebkitMaskSize: "contain",
                    maskRepeat: "no-repeat",
                    WebkitMaskRepeat: "no-repeat",
                    maskPosition: "center",
                    WebkitMaskPosition: "center",
                  }}
                />
              </button>

              <form
                onSubmit={(e) => e.preventDefault()}
                className="app-search-box flex-1 min-w-0 h-[36px] px-3.5 rounded-[6px] flex items-center gap-2.5 overflow-hidden transition-colors"
              >
                <FluentSearchIcon className="w-[15px] h-[15px] text-[#374151] dark:text-white/85 shrink-0" />
                <input
                  type="text"
                  value={startQuery}
                  onChange={(e) => setStartQuery(e.target.value)}
                  placeholder="Type here to search"
                  aria-label="Begin menu search preview"
                  className="flex-1 min-w-0 !bg-transparent text-[13.5px] text-[#111827] dark:text-white placeholder-black/55 dark:placeholder-white/75 !outline-none !border-0 !shadow-none"
                />
                {startQuery && (
                  <button
                    type="button"
                    onClick={() => setStartQuery("")}
                    aria-label="Clear search"
                    className="w-4 h-4 rounded-full flex items-center justify-center hover:bg-black/10 dark:hover:bg-white/10 border-none bg-transparent cursor-pointer shrink-0"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </form>

              <div className="relative shrink-0">
                <button
                  type="button"
                  onClick={() => setIsStartPowerOpen((v) => !v)}
                  aria-label="Power"
                  className={`w-9 h-9 rounded-[6px] flex items-center justify-center transition-colors cursor-pointer border-none ${
                    isStartPowerOpen
                      ? "bg-black/10 dark:bg-white/15"
                      : "hover:bg-black/[0.06] dark:hover:bg-white/[0.08]"
                  }`}
                >
                  <Power className="w-4 h-4" />
                </button>
                {isStartPowerOpen && (
                  <div
                    style={{
                      backgroundColor: isGlobalLight
                        ? "rgba(250, 250, 252, 0.96)"
                        : "rgba(38, 41, 48, 0.96)",
                    }}
                    className="absolute right-0 top-full mt-1.5 w-[180px] p-1 rounded-[8px] border border-black/10 dark:border-white/12 shadow-xl z-20 space-y-0.5"
                  >
                    <button
                      type="button"
                      onClick={() => setIsStartPowerOpen(false)}
                      className="w-full h-8 px-2.5 rounded-[5px] flex items-center gap-2.5 text-[12.5px] font-medium hover:bg-black/[0.05] dark:hover:bg-white/[0.08] border-none bg-transparent text-inherit cursor-pointer text-left"
                    >
                      <Lock className="w-3.5 h-3.5" />
                      <span>Lock session</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsStartPowerOpen(false)}
                      className="w-full h-8 px-2.5 rounded-[5px] flex items-center gap-2.5 text-[12.5px] font-medium hover:bg-black/[0.05] dark:hover:bg-white/[0.08] border-none bg-transparent text-inherit cursor-pointer text-left"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Restart session</span>
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Split Body: Left Tabs/Grid + Right Live Widgets */}
            <div className="flex-1 min-h-0 flex gap-3.5 px-4 sm:px-6 pt-1 pb-4">
              <div className="flex-1 min-w-0 md:pr-3.5 md:border-r border-black/[0.08] dark:border-white/[0.08]">
                {!q && <StartConceptTabs value={startTab} onChange={setStartTab} />}

                {q ? (
                  <div className="grid grid-cols-4 gap-y-3 gap-x-1.5 pt-1">
                    {filteredStartApps.map((app) => (
                      <div
                        key={app.id}
                        className="group py-2.5 px-1.5 rounded-[6px] flex flex-col items-center justify-center gap-1.5 hover:bg-black/[0.06] dark:hover:bg-white/[0.08] transition-all cursor-pointer"
                      >
                        <div className="w-9 h-9 flex items-center justify-center">
                          {app.renderIcon("w-8 h-8")}
                        </div>
                        <span className="text-[11.5px] font-normal text-center leading-tight line-clamp-1 max-w-full">
                          {app.label}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : startTab === "for-you" ? (
                  <div className="max-h-[290px] overflow-y-auto no-scrollbar">
                    <StartForYouGrid items={mockForYouItems} />
                  </div>
                ) : startTab === "recents" ? (
                  <div className="flex flex-col gap-0.5 max-h-[290px] overflow-y-auto no-scrollbar">
                    {[
                      {
                        id: "rec-1",
                        title: "Sodium 27 Notes",
                        sub: "Recent note",
                        icon: <Fluent3DNotesIcon className="w-6 h-6 shrink-0" />,
                      },
                      {
                        id: "rec-2",
                        title: "Live Broadcasts",
                        sub: "Live TV",
                        icon: <Fluent3DWatchPreviewIcon className="w-6 h-6 shrink-0" />,
                      },
                      {
                        id: "rec-3",
                        title: "Personalization & Dockbar",
                        sub: "Preferences",
                        icon: <Fluent3DSettingsIcon className="w-6 h-6 shrink-0" />,
                      },
                    ].map((row) => (
                      <div
                        key={row.id}
                        className="h-[48px] px-2.5 rounded-[6px] flex items-center gap-3 hover:bg-black/[0.06] dark:hover:bg-white/[0.08] transition-colors cursor-pointer"
                      >
                        {row.icon}
                        <div className="min-w-0 flex-1">
                          <div className="text-[12.5px] font-medium truncate">{row.title}</div>
                          <div className="text-[11px] text-[#6b7280] dark:text-[#9ca3af] truncate">
                            {row.sub}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : startTab === "all" ? (
                  <div className="flex flex-col gap-0.5 max-h-[290px] overflow-y-auto no-scrollbar">
                    {sortedAllApps.map((app, index) => {
                      const letter = (app.label.trim().charAt(0) || "#").toUpperCase();
                      const prevLetter =
                        index > 0
                          ? (
                              (sortedAllApps[index - 1]?.label ?? "").trim().charAt(0) || "#"
                            ).toUpperCase()
                          : null;
                      return (
                        <React.Fragment key={app.id}>
                          {letter !== prevLetter && (
                            <div
                              className={`px-3 ${index === 0 ? "pt-0.5" : "pt-2"} pb-0.5 text-[12px] font-semibold text-[#111827]/80 dark:text-white/80`}
                            >
                              {letter}
                            </div>
                          )}
                          <div className="w-full h-[38px] px-3 rounded-[6px] flex items-center gap-3.5 hover:bg-black/[0.05] dark:hover:bg-white/[0.08] transition-all cursor-pointer">
                            <div className="w-6 h-6 flex items-center justify-center shrink-0">
                              {app.renderIcon("w-6 h-6")}
                            </div>
                            <span className="text-[13px] font-normal truncate">{app.label}</span>
                          </div>
                        </React.Fragment>
                      );
                    })}
                  </div>
                ) : (
                  <div className="grid grid-cols-4 gap-y-3 gap-x-1.5 max-h-[290px] overflow-y-auto no-scrollbar">
                    {startMenuApps.slice(0, 12).map((app) => (
                      <div
                        key={app.id}
                        className="group py-2.5 px-1.5 rounded-[6px] flex flex-col items-center justify-center gap-1.5 hover:bg-black/[0.06] dark:hover:bg-white/[0.08] transition-all cursor-pointer"
                      >
                        <div className="w-9 h-9 flex items-center justify-center group-hover:scale-105 transition-transform">
                          {app.renderIcon("w-8 h-8")}
                        </div>
                        <span className="text-[11.5px] font-normal text-center leading-tight line-clamp-1 max-w-full">
                          {app.label}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Right Column: Live Weather + Clock + Suggested Apps Widgets */}
              <div className="hidden md:block w-[248px] shrink-0">
                <StartConceptWidgets
                  suggestedApps={startMenuApps.slice(0, 6)}
                  onLaunchApp={() => {}}
                  onOpenRoute={() => {}}
                />
              </div>
            </div>

            {/* Exact Windows 11 Start Menu Footer */}
            <div className="relative h-[54px] px-4 sm:px-6 shrink-0 bg-black/[0.04] dark:bg-black/25 border-t border-black/[0.07] dark:border-white/[0.08] flex items-center justify-between">
              <div className="h-[40px] px-2.5 -ml-2 rounded-[6px] flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-full bg-black/20 dark:bg-white/20 backdrop-blur-md flex items-center justify-center text-white overflow-hidden shrink-0">
                  <svg
                    viewBox="0 0 64 64"
                    fill="none"
                    aria-hidden="true"
                    className="w-[76%] h-[76%] text-white"
                  >
                    <circle cx="32" cy="21.5" r="8.2" fill="currentColor" />
                    <path
                      d="M16.2 40.5c0-4.9 6.3-8.1 15.8-8.1s15.8 3.2 15.8 8.1c0 4.7-6.3 7.7-15.8 7.7s-15.8-3-15.8-7.7z"
                      fill="currentColor"
                    />
                  </svg>
                </div>
                <div className="min-w-0 leading-tight">
                  <div className="text-[12.5px] font-semibold truncate">Sodium User</div>
                  <div className="text-[10.5px] text-[#6b7280] dark:text-white/60 truncate">
                    Unregistered Account
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1">
                <StartConceptFooterShortcuts onOpenRoute={() => {}} />
                <div className="w-9 h-9 rounded-[6px] flex items-center justify-center hover:bg-black/[0.06] dark:hover:bg-white/[0.08] cursor-pointer">
                  <SettingsIcon className="w-4 h-4" />
                </div>
              </div>
            </div>
          </div>

          {/* Exact Bottom Taskbar Anchor */}
          <div
            style={{
              backgroundColor: isGlobalLight
                ? "rgba(226, 233, 243, 0.76)"
                : "rgba(28, 30, 36, 0.80)",
              backdropFilter: "blur(36px) saturate(165%)",
              WebkitBackdropFilter: "blur(36px) saturate(165%)",
            }}
            className="absolute inset-x-0 bottom-0 h-11 px-3 flex items-center justify-between text-[#111827] dark:text-white"
          >
            <div className="hidden sm:flex items-center gap-2">
              <TaskbarWeatherIcon temp={25} condition="partly" isDay className="w-6 h-6" />
              <span className="text-[11.5px] font-medium tabular-nums">25°C</span>
            </div>
            <div className="flex items-center gap-1.5 mx-auto sm:mx-0">
              <div className="w-9 h-9 rounded-[6px] bg-black/10 dark:bg-white/[0.14] flex items-center justify-center">
                <img
                  src="/assets/aistudio/image_3602759f.png"
                  alt="Begin"
                  className="w-5 h-5 object-contain"
                />
              </div>
              <div
                style={{
                  backgroundColor: isGlobalLight
                    ? "rgba(255, 255, 255, 0.80)"
                    : "rgba(255, 255, 255, 0.10)",
                }}
                className="h-7 w-[140px] rounded-full flex items-center pl-2.5 pr-1 gap-2"
              >
                <img
                  src={
                    isGlobalLight
                      ? "https://hebbkx1anhila5yf.public.blob.vercel-storage.com/Light.png-HoVpbl8N1AMI4rRIqBouhKXe4NoTxd.x-icon"
                      : "https://hebbkx1anhila5yf.public.blob.vercel-storage.com/Dark.png-5e1aw6TgUECnUtZ4mPQmegFRSvNg6x.x-icon"
                  }
                  alt=""
                  className="w-3.5 h-3.5 object-contain"
                />
                <span className="text-[11.5px] opacity-80 truncate flex-1">Search here</span>
                <div className="w-[30px] h-[18px] rounded-full overflow-hidden shrink-0">
                  <img
                    src="/__l5e/assets-v1/8a5b6632-d756-4612-9389-90cdf9883685/image_4ca107ee.png"
                    alt=""
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
              <div className="w-9 h-9 rounded-[6px] flex items-center justify-center">
                <img
                  src="/assets/aistudio/new_taskview_b01f63c9.png"
                  alt="Task view"
                  className="w-4 h-4 object-contain"
                />
              </div>
            </div>
            <div className="flex items-center gap-2 text-[11px] font-medium tabular-nums">
              <Wifi className="w-3.5 h-3.5" />
              <Volume2 className="w-3.5 h-3.5" />
              <span>09:41</span>
            </div>
          </div>
        </div>
      </section>
    );
  }

  // 2. REAL TASKBAR + AERO SNAP COPY
  if (topicId === "basic-taskbar") {
    return (
      <section className="space-y-2.5" aria-label="Real Dockbar and Aero Snap preview">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-[15.5px] font-semibold">Dockbar & Aero Snap preview</h2>
            <p className="text-[12px] text-black/60 dark:text-white/60">
              Compare FloatBar (centered), Left-aligned, and Mobile Dockbar alongside 50/50 Aero
              Snap.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1 p-1 rounded-[7px] bg-black/[0.05] dark:bg-white/[0.07]">
              {(
                [
                  { id: "float", label: "FloatBar" },
                  { id: "left", label: "Left" },
                  { id: "mobile", label: "Mobile Dockbar" },
                ] as const
              ).map((mode) => (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => setTaskbarMode(mode.id)}
                  className={`px-2.5 py-1 rounded-[5px] text-[12px] font-medium transition-colors cursor-pointer border-0 ${
                    taskbarMode === mode.id
                      ? "bg-white dark:bg-[#2e333c] text-[#111827] dark:text-white shadow-xs"
                      : "bg-transparent text-black/65 dark:text-white/65 hover:text-black dark:hover:text-white"
                  }`}
                >
                  {mode.label}
                </button>
              ))}
            </div>
            {taskbarMode !== "mobile" && (
              <button
                type="button"
                onClick={() => setSnapPreview((v) => !v)}
                className={`px-2.5 py-1.5 rounded-[6px] text-[12px] font-medium border transition-colors cursor-pointer ${
                  snapPreview
                    ? "bg-white dark:bg-[#2e333c] border-black/[0.15] dark:border-white/[0.18] text-[#111827] dark:text-white"
                    : "bg-black/[0.04] dark:bg-white/[0.06] border-transparent text-black/65 dark:text-white/65"
                }`}
              >
                Aero Snap: {snapPreview ? "50 / 50" : "Floating"}
              </button>
            )}
          </div>
        </div>

        <div
          style={{
            backgroundImage: `url('${wallpaperUrl}')`,
            backgroundSize: "cover",
            backgroundPosition: "center",
          }}
          className="relative overflow-hidden rounded-[12px] border border-black/15 dark:border-white/15 h-[300px] flex flex-col justify-between text-[#111827] dark:text-white"
        >
          {/* Mobile Top Status Bar (#windows-mobile-topbar) */}
          {taskbarMode === "mobile" ? (
            <div
              style={{
                backgroundColor: isGlobalLight
                  ? "rgba(226, 233, 243, 0.76)"
                  : "rgba(28, 30, 36, 0.80)",
                backdropFilter: "blur(30px) saturate(160%)",
              }}
              className="h-9 px-4 flex items-center justify-between text-[11.5px] font-medium tabular-nums"
            >
              <span>09:41 AM</span>
              <div className="flex items-center gap-2.5">
                <ChevronDown className="w-3.5 h-3.5" />
                <Wifi className="w-3.5 h-3.5" />
                <Volume2 className="w-3.5 h-3.5" />
              </div>
            </div>
          ) : (
            <div className="h-2" />
          )}

          {/* Windows Canvas */}
          <div className="flex-1 px-3 py-2 flex items-stretch gap-2 overflow-hidden">
            {taskbarMode === "mobile" ? (
              <div className="w-full rounded-[10px] bg-white/90 dark:bg-[#20232a]/92 backdrop-blur-xl border border-black/10 dark:border-white/12 p-4 flex flex-col justify-between">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    {START_APP_ICONS["app-file-explorer"]?.("w-5 h-5")}
                    <span className="text-[13px] font-semibold">Flow Explorer</span>
                  </div>
                  <span className="text-[11px] opacity-60">Single-window full screen</span>
                </div>
                <div className="grid grid-cols-3 gap-2 my-auto">
                  {["Documents", "Downloads", "Pictures"].map((folder) => (
                    <div
                      key={folder}
                      className="rounded-[6px] p-2.5 bg-black/[0.04] dark:bg-white/[0.06] text-[11.5px] font-medium flex items-center gap-2"
                    >
                      <FolderOpen className="w-3.5 h-3.5 opacity-70 shrink-0" />
                      <span className="truncate">{folder}</span>
                    </div>
                  ))}
                </div>
                <div className="text-[11px] opacity-60">
                  Mobile dockbar shows Search, Begin, and Task View at the bottom.
                </div>
              </div>
            ) : snapPreview ? (
              <>
                <div className="flex-1 rounded-[8px] bg-white/88 dark:bg-[#20232a]/90 backdrop-blur-xl border border-black/10 dark:border-white/12 flex flex-col overflow-hidden">
                  <div className="h-7 px-2.5 border-b border-black/[0.06] dark:border-white/[0.07] flex items-center justify-between text-[11px] font-medium">
                    <span className="flex items-center gap-1.5">
                      {START_APP_ICONS["app-file-explorer"]?.("w-3.5 h-3.5")}
                      Flow Explorer
                    </span>
                    <span className="opacity-55">Snapped Left</span>
                  </div>
                  <div className="p-3 space-y-2">
                    <div className="h-2.5 w-2/3 rounded bg-black/[0.08] dark:bg-white/[0.1]" />
                    <div className="h-2.5 w-1/2 rounded bg-black/[0.05] dark:bg-white/[0.07]" />
                  </div>
                </div>
                <div className="flex-1 rounded-[8px] bg-white/88 dark:bg-[#20232a]/90 backdrop-blur-xl border-2 border-dashed border-[#0078d4]/60 dark:border-[#60cdff]/60 flex flex-col overflow-hidden">
                  <div className="h-7 px-2.5 border-b border-black/[0.06] dark:border-white/[0.07] flex items-center justify-between text-[11px] font-medium">
                    <span className="flex items-center gap-1.5">
                      {START_APP_ICONS["app-notes"]?.("w-3.5 h-3.5")}
                      Notes
                    </span>
                    <span className="opacity-55">Snapped Right</span>
                  </div>
                  <div className="p-3 space-y-2">
                    <div className="h-2.5 w-3/4 rounded bg-black/[0.08] dark:bg-white/[0.1]" />
                    <div className="h-2.5 w-1/2 rounded bg-black/[0.05] dark:bg-white/[0.07]" />
                  </div>
                </div>
              </>
            ) : (
              <div className="w-[72%] mx-auto my-2 rounded-[8px] bg-white/90 dark:bg-[#20232a]/92 backdrop-blur-xl border border-black/10 dark:border-white/12 shadow-xl flex flex-col overflow-hidden">
                <div className="h-7 px-2.5 border-b border-black/[0.06] dark:border-white/[0.07] flex items-center justify-between text-[11px] font-medium">
                  <span className="flex items-center gap-1.5">
                    {START_APP_ICONS["app-notes"]?.("w-3.5 h-3.5")}
                    Notes
                  </span>
                  <span className="opacity-55">Drag title bar to edge</span>
                </div>
                <div className="p-3.5 space-y-2">
                  <div className="h-2.5 w-3/4 rounded bg-black/[0.08] dark:bg-white/[0.1]" />
                  <div className="h-2.5 w-1/2 rounded bg-black/[0.05] dark:bg-white/[0.07]" />
                </div>
              </div>
            )}
          </div>

          {/* Exact Real Taskbar */}
          {taskbarMode === "mobile" ? (
            <div
              style={{
                backgroundColor: isGlobalLight
                  ? "rgba(226, 233, 243, 0.76)"
                  : "rgba(28, 30, 36, 0.80)",
                backdropFilter: "blur(36px) saturate(165%)",
              }}
              className="h-[52px] px-4 flex items-center justify-center gap-4"
            >
              <div className="min-w-[60px] h-[42px] rounded-[10px] flex items-center justify-center">
                <FluentSearchIcon className="w-[22px] h-[22px] text-[#374151] dark:text-white/90" />
              </div>
              <div className="min-w-[60px] h-[42px] rounded-[10px] bg-black/10 dark:bg-white/[0.14] flex items-center justify-center">
                <img
                  src="/assets/aistudio/image_3602759f.png"
                  alt="Begin"
                  className="w-[25px] h-[25px] object-contain"
                />
              </div>
              <div className="min-w-[60px] h-[42px] rounded-[10px] flex items-center justify-center">
                <img
                  src="/assets/aistudio/new_taskview_b01f63c9.png"
                  alt="Task view"
                  className="w-[22px] h-[22px] object-contain"
                />
              </div>
            </div>
          ) : (
            <div
              style={{
                backgroundColor: isGlobalLight
                  ? "rgba(226, 233, 243, 0.76)"
                  : "rgba(28, 30, 36, 0.80)",
                backdropFilter: "blur(36px) saturate(165%)",
              }}
              className={`${
                taskbarMode === "float" ? "mx-3 mb-2.5 rounded-[10px]" : "mx-0 mb-0 rounded-none"
              } h-12 px-3 flex items-center justify-between transition-all`}
            >
              {taskbarMode === "float" ? (
                <div className="hidden md:flex items-center gap-2">
                  <TaskbarWeatherIcon temp={25} condition="partly" isDay className="w-6 h-6" />
                  <span className="text-[11.5px] font-medium tabular-nums">25°C</span>
                </div>
              ) : null}

              <div className="flex items-center gap-1.5">
                <div className="w-9 h-9 rounded-[6px] flex items-center justify-center">
                  <img
                    src="/assets/aistudio/image_3602759f.png"
                    alt="Begin"
                    className="w-5 h-5 object-contain"
                  />
                </div>
                <div
                  style={{
                    backgroundColor: isGlobalLight
                      ? "rgba(255, 255, 255, 0.80)"
                      : "rgba(255, 255, 255, 0.10)",
                  }}
                  className="h-7 w-[142px] rounded-full flex items-center pl-2.5 pr-1 gap-2"
                >
                  <img
                    src={
                      isGlobalLight
                        ? "https://hebbkx1anhila5yf.public.blob.vercel-storage.com/Light.png-HoVpbl8N1AMI4rRIqBouhKXe4NoTxd.x-icon"
                        : "https://hebbkx1anhila5yf.public.blob.vercel-storage.com/Dark.png-5e1aw6TgUECnUtZ4mPQmegFRSvNg6x.x-icon"
                    }
                    alt=""
                    className="w-3.5 h-3.5 object-contain"
                  />
                  <span className="text-[11.5px] opacity-80 truncate flex-1">Search here</span>
                  <div className="w-[30px] h-[18px] rounded-full overflow-hidden shrink-0">
                    <img
                      src="/__l5e/assets-v1/8a5b6632-d756-4612-9389-90cdf9883685/image_4ca107ee.png"
                      alt=""
                      className="w-full h-full object-cover"
                    />
                  </div>
                </div>
                <div className="w-9 h-9 rounded-[6px] flex items-center justify-center">
                  <img
                    src="/assets/aistudio/new_taskview_b01f63c9.png"
                    alt="Task view"
                    className="w-4 h-4 object-contain"
                  />
                </div>
                <div className="relative w-9 h-9 rounded-[6px] bg-black/[0.06] dark:bg-white/[0.1] flex items-center justify-center">
                  {START_APP_ICONS["app-file-explorer"]?.("w-5 h-5")}
                  <span className="absolute bottom-1 w-3 h-[2.5px] rounded-full bg-[#0067b8] dark:bg-[#4cc2ff]" />
                </div>
                <div className="relative w-9 h-9 rounded-[6px] flex items-center justify-center">
                  {START_APP_ICONS["app-notes"]?.("w-5 h-5")}
                  <span className="absolute bottom-1 w-1.5 h-[2.5px] rounded-full bg-black/45 dark:bg-white/45" />
                </div>
              </div>

              <div className="flex items-center gap-2 text-[11px] font-medium tabular-nums">
                <ChevronUp className="w-3.5 h-3.5 hidden sm:block opacity-75" />
                <Wifi className="w-3.5 h-3.5" />
                <Volume2 className="w-3.5 h-3.5" />
                <span>09:41</span>
                <img
                  src="/assets/aistudio/direct_command_6240d59d.png"
                  alt="Direct Command"
                  className="w-4 h-4 object-contain hidden sm:block"
                />
              </div>
            </div>
          )}
        </div>
      </section>
    );
  }

  // 3. REAL SEARCH FLYOUT COPY (#windows-taskbar-search-flyout)
  if (topicId === "basic-search") {
    const q = searchQuery.trim().toLowerCase();
    const filtered = q
      ? REAL_SEARCH_MOCK_ITEMS.filter((item) =>
          `${item.title} ${item.subtitle}`.toLowerCase().includes(q),
        )
      : REAL_SEARCH_MOCK_ITEMS;
    const visibleItems = showAllSearch ? filtered : filtered.slice(0, 6);

    return (
      <section className="space-y-2.5" aria-label="Real Search flyout interactive preview">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-[15.5px] font-semibold">Search flyout preview</h2>
            <p className="text-[12px] text-black/60 dark:text-white/60">
              Type in the bottom Search bar or toggle inline settings switches like the real flyout.
            </p>
          </div>
        </div>

        <div
          style={{
            backgroundImage: `url('${wallpaperUrl}')`,
            backgroundSize: "cover",
            backgroundPosition: "center",
          }}
          className="relative overflow-hidden rounded-[12px] border border-black/15 dark:border-white/15 pt-5 px-3 sm:px-6 pb-14 flex flex-col items-center justify-end"
        >
          {/* Exact #windows-taskbar-search-flyout */}
          <div className="w-full max-w-[396px] rounded-[14px] overflow-hidden flex flex-col text-[#111827] dark:text-white shadow-[0_18px_46px_rgba(0,0,0,0.34)]">
            {/* Upper Frosted Results List */}
            <div
              style={{
                backgroundColor: isGlobalLight
                  ? "rgba(235, 240, 248, 0.82)"
                  : "rgba(32, 35, 42, 0.84)",
                backdropFilter: "blur(36px) saturate(170%)",
                WebkitBackdropFilter: "blur(36px) saturate(170%)",
              }}
              className="p-2 space-y-0.5 max-h-[340px] overflow-y-auto sidebar-scroller"
            >
              {visibleItems.length === 0 ? (
                <div className="py-6 text-center text-[12.5px] text-black/60 dark:text-white/60">
                  No matching results for &ldquo;{searchQuery}&rdquo;
                </div>
              ) : (
                visibleItems.map((item) => {
                  const iconRenderer = item.startAppId
                    ? START_APP_ICONS[item.startAppId]
                    : undefined;
                  const checked =
                    item.toggleKey === "mobileMode"
                      ? mockMobileSetting
                      : item.toggleKey === "spatialGlass"
                        ? mockAcrylicSetting
                        : false;

                  return (
                    <div
                      key={item.id}
                      onClick={() => {
                        if (item.toggleKey === "mobileMode") setMockMobileSetting((v) => !v);
                        if (item.toggleKey === "spatialGlass") setMockAcrylicSetting((v) => !v);
                      }}
                      className="w-full min-h-[48px] px-3 py-2 rounded-[8px] flex items-center gap-3.5 text-left text-[#111827] dark:text-white hover:bg-black/[0.06] dark:hover:bg-white/[0.08] active:bg-black/[0.09] dark:active:bg-white/[0.12] transition-colors cursor-pointer group select-none"
                    >
                      <div className="w-5 h-5 flex items-center justify-center shrink-0">
                        {iconRenderer ? (
                          iconRenderer("w-5 h-5")
                        ) : (
                          <Search
                            className="w-[15px] h-[15px] text-black/75 dark:text-white/80"
                            strokeWidth={1.75}
                          />
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="search-result-title text-[13px] font-medium truncate leading-[1.3]">
                          {item.title}
                        </div>
                        <div className="text-[11.5px] font-normal text-black/60 dark:text-white/60 truncate leading-[1.25] mt-0.5">
                          {item.isHistory ? (
                            <>
                              Just now •{" "}
                              <span className="text-[#0057A2] dark:text-[#43AAE0] font-medium">
                                {item.subtitle}
                              </span>
                            </>
                          ) : (
                            <span
                              className={
                                item.isOpen
                                  ? "text-[#0057A2] dark:text-[#43AAE0] font-medium"
                                  : undefined
                              }
                            >
                              {item.subtitle}
                            </span>
                          )}
                        </div>
                      </div>

                      {item.isToggle && (
                        <button
                          type="button"
                          role="switch"
                          aria-checked={checked}
                          onClick={(e) => {
                            e.stopPropagation();
                            if (item.toggleKey === "mobileMode") setMockMobileSetting((v) => !v);
                            if (item.toggleKey === "spatialGlass") setMockAcrylicSetting((v) => !v);
                          }}
                          className="toggle-switch-btn shrink-0"
                        >
                          <span className="toggle-switch-thumb" />
                        </button>
                      )}
                    </div>
                  );
                })
              )}

              {/* Compact Show more / Clear all footer */}
              {filtered.length > 0 && (
                <div className="pt-1 pb-0.5 px-2.5 flex items-center justify-between text-[11px] text-black/55 dark:text-white/55 border-t border-black/[0.06] dark:border-white/[0.06] mt-1">
                  {filtered.length > 6 ? (
                    <button
                      type="button"
                      onClick={() => setShowAllSearch((v) => !v)}
                      className="text-[#005fb8] dark:text-[#4cc2ff] hover:underline font-medium cursor-pointer border-none bg-transparent"
                    >
                      {showAllSearch ? "Show less" : `Show more (${filtered.length})`}
                    </button>
                  ) : (
                    <span className="text-[#005fb8] dark:text-[#4cc2ff] font-medium">
                      Spotlight
                    </span>
                  )}
                  {!q && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery("Screenbox")}
                      className="hover:text-[#005fb8] dark:hover:text-[#4cc2ff] hover:underline font-medium cursor-pointer border-none bg-transparent"
                    >
                      Try &ldquo;Screenbox&rdquo;
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Bottom Search Input Strip */}
            <form
              onSubmit={(e) => e.preventDefault()}
              style={{
                backgroundColor: isGlobalLight
                  ? "rgba(255, 255, 255, 0.96)"
                  : "rgba(24, 26, 31, 0.96)",
              }}
              className="h-[46px] px-4 border-t border-black/[0.06] dark:border-white/[0.08] flex items-center gap-2.5 shrink-0"
            >
              <FluentSearchIcon className="w-[15px] h-[15px] text-[#374151] dark:text-white/85 shrink-0 pointer-events-none select-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setShowAllSearch(false);
                }}
                placeholder="Search"
                aria-label="Search flyout preview input"
                className="flex-1 min-w-0 !bg-transparent text-[13.5px] text-[#111827] dark:text-white placeholder-black/55 dark:placeholder-white/55 !outline-none focus:!outline-none !border-none !shadow-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label="Clear search"
                  className="w-5 h-5 rounded-full flex items-center justify-center hover:bg-black/10 dark:hover:bg-white/15 cursor-pointer border-none bg-transparent text-black/60 dark:text-white/70"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </form>
          </div>

          {/* Real Taskbar Search Pill Trigger at bottom */}
          <div
            style={{
              backgroundColor: isGlobalLight
                ? "rgba(226, 233, 243, 0.76)"
                : "rgba(28, 30, 36, 0.80)",
              backdropFilter: "blur(36px) saturate(165%)",
            }}
            className="absolute inset-x-0 bottom-0 h-11 px-3 flex items-center justify-center gap-1.5 text-[#111827] dark:text-white"
          >
            <div className="w-9 h-9 rounded-[6px] flex items-center justify-center">
              <img
                src="/assets/aistudio/image_3602759f.png"
                alt="Begin"
                className="w-5 h-5 object-contain"
              />
            </div>
            <div
              style={{
                backgroundColor: isGlobalLight
                  ? "rgba(255, 255, 255, 0.85)"
                  : "rgba(255, 255, 255, 0.14)",
              }}
              className="h-7 w-[160px] rounded-full flex items-center pl-2.5 pr-1 gap-2"
            >
              <img
                src="https://hebbkx1anhila5yf.public.blob.vercel-storage.com/Focused.png-C6h07cJuZkQ7qxr3AwmqXxINQya0tI.x-icon"
                alt=""
                className="w-3.5 h-3.5 object-contain"
              />
              <span className="text-[11.5px] font-medium truncate flex-1">
                {searchQuery || "Search here"}
              </span>
              <div className="w-[30px] h-[18px] rounded-full overflow-hidden shrink-0">
                <img
                  src="/__l5e/assets-v1/8a5b6632-d756-4612-9389-90cdf9883685/image_4ca107ee.png"
                  alt=""
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
            <div className="w-9 h-9 rounded-[6px] flex items-center justify-center">
              <img
                src="/assets/aistudio/new_taskview_b01f63c9.png"
                alt="Task view"
                className="w-4 h-4 object-contain"
              />
            </div>
          </div>
        </div>
      </section>
    );
  }

  // 4. REAL TASK VIEW COPY (TaskViewSwitcher.tsx)
  if (topicId === "basic-task-view") {
    const activeDesktop =
      desktops.find((d) => d.id === activeDesktopId) ??
      desktops[0] ??
      INITIAL_TASKVIEW_DESKTOPS[0]!;

    const handleAddDesktop = () => {
      if (desktops.length >= 3) return;
      const nextNum = desktops.length + 1;
      const nextDesk: PreviewDesktop = {
        id: `desktop-${nextNum}`,
        name: `Desktop ${nextNum}`,
        windows: [],
      };
      setDesktops((prev) => [...prev, nextDesk]);
      setActiveDesktopId(nextDesk.id);
    };

    const handleClosePreviewWindow = (winId: string) => {
      setDesktops((prev) =>
        prev.map((d) =>
          d.id === activeDesktop.id
            ? { ...d, windows: d.windows.filter((w) => w.id !== winId) }
            : d,
        ),
      );
    };

    const handleResetTaskView = () => {
      setDesktops(INITIAL_TASKVIEW_DESKTOPS);
      setActiveDesktopId("desktop-1");
      setActiveWinId("win-discover");
    };

    return (
      <section className="space-y-2.5" aria-label="Real Mission Controls interactive preview">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-[15.5px] font-semibold">
              Mission Controls & Virtual Desktops preview
            </h2>
            <p className="text-[12px] text-black/60 dark:text-white/60">
              Switch Spaces at the top, select floating Exposé thumbnails, or add and close
              desktops.
            </p>
          </div>
        </div>

        <div
          style={{
            backgroundImage: `url('${wallpaperUrl}')`,
            backgroundSize: "cover",
            backgroundPosition: "center",
          }}
          className="relative overflow-hidden rounded-[12px] border border-black/15 dark:border-white/15 text-[#111827] dark:text-white"
        >
          {/* Blurred Mission Controls Backdrop */}
          <div
            className={`w-full flex flex-col backdrop-blur-2xl ${
              isGlobalLight ? "bg-white/45" : "bg-[#0d1017]/58"
            }`}
          >
            {/* Top Strip: Spaces / Virtual Desktops */}
            <div
              className={`shrink-0 px-4 py-3 border-b backdrop-blur-2xl ${
                isGlobalLight
                  ? "bg-white/62 border-black/[0.08]"
                  : "bg-[#12151e]/68 border-white/[0.10]"
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="hidden sm:flex items-center gap-1.5 pt-1 shrink-0">
                  <span className="text-[11px] font-semibold opacity-80 mr-1">
                    {activeDesktop.name}
                  </span>
                  {activeDesktop.windows.length === 0 ? (
                    <button
                      type="button"
                      onClick={handleResetTaskView}
                      className={`h-7 px-2.5 rounded-full text-[11px] font-medium flex items-center gap-1 border transition-colors cursor-pointer ${
                        isGlobalLight
                          ? "bg-white/75 hover:bg-white text-[#111827] border-black/10"
                          : "bg-white/[0.08] hover:bg-white/[0.14] text-white border-white/10"
                      }`}
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>Restore</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() =>
                        setDesktops((prev) =>
                          prev.map((d) => (d.id === activeDesktop.id ? { ...d, windows: [] } : d)),
                        )
                      }
                      className={`h-7 px-2.5 rounded-full text-[11px] font-medium flex items-center gap-1 border transition-colors cursor-pointer ${
                        isGlobalLight
                          ? "bg-white/75 hover:bg-white text-[#111827] border-black/10"
                          : "bg-white/[0.08] hover:bg-white/[0.14] text-white border-white/10"
                      }`}
                    >
                      <Trash2 className="w-3 h-3" />
                      <span>Close all</span>
                    </button>
                  )}
                </div>

                <div className="flex-1 flex items-start gap-3 overflow-x-auto no-scrollbar justify-start sm:justify-center">
                  {desktops.map((desktop) => {
                    const isActiveDesk = desktop.id === activeDesktop.id;
                    return (
                      <div
                        key={desktop.id}
                        className="group/desk relative shrink-0 w-[134px] flex flex-col items-center gap-1"
                      >
                        <button
                          type="button"
                          onClick={() => setActiveDesktopId(desktop.id)}
                          style={{
                            backgroundImage: `url('${wallpaperUrl}')`,
                            backgroundSize: "cover",
                            backgroundPosition: "center",
                          }}
                          className={`relative w-full h-[74px] rounded-[7px] overflow-hidden cursor-pointer border transition-all duration-150 p-1.5 flex items-center justify-center gap-1 ${
                            isActiveDesk
                              ? isGlobalLight
                                ? "border-[#0078d4] ring-2 ring-[#0078d4] shadow-[0_6px_18px_rgba(0,120,212,0.28)]"
                                : "border-[#60cdff] ring-2 ring-[#60cdff] shadow-[0_6px_18px_rgba(96,205,255,0.24)]"
                              : isGlobalLight
                                ? "border-black/20 opacity-85 hover:opacity-100"
                                : "border-white/25 opacity-80 hover:opacity-100"
                          }`}
                        >
                          <div className="absolute inset-0 bg-black/15 pointer-events-none" />
                          <div className="relative z-[1] w-full h-full flex items-center justify-center gap-1 px-1">
                            {desktop.windows.slice(0, 3).map((w) => (
                              <div
                                key={w.id}
                                className={`flex-1 max-w-[40px] h-[44px] rounded-[4px] shadow-md border ${
                                  isGlobalLight
                                    ? "bg-white/90 border-black/10"
                                    : "bg-[#232731]/90 border-white/15"
                                }`}
                              />
                            ))}
                          </div>
                        </button>
                        {desktops.length > 1 && (
                          <button
                            type="button"
                            onClick={() => {
                              setDesktops((prev) => prev.filter((d) => d.id !== desktop.id));
                              if (isActiveDesk) setActiveDesktopId("desktop-1");
                            }}
                            aria-label={`Close ${desktop.name}`}
                            className="absolute -top-1.5 -left-1.5 w-5 h-5 rounded-full opacity-0 group-hover/desk:opacity-100 flex items-center justify-center bg-black/75 text-white hover:bg-[#c42b1c] transition-all cursor-pointer border border-white/20"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setActiveDesktopId(desktop.id)}
                          className="max-w-full cursor-pointer border-0 bg-transparent p-0 text-inherit"
                        >
                          <span
                            className={`text-[11.5px] truncate block ${
                              isActiveDesk ? "font-semibold" : "font-medium opacity-80"
                            }`}
                          >
                            {desktop.name}
                          </span>
                        </button>
                      </div>
                    );
                  })}
                </div>

                <div className="flex items-start gap-2 shrink-0">
                  {desktops.length < 3 && (
                    <div className="shrink-0 w-[108px] flex flex-col items-center gap-1">
                      <button
                        type="button"
                        onClick={handleAddDesktop}
                        aria-label="New desktop"
                        style={{
                          backgroundImage: `url('${wallpaperUrl}')`,
                          backgroundSize: "cover",
                          backgroundPosition: "center",
                        }}
                        className="relative w-full h-[74px] rounded-[7px] overflow-hidden border border-white/25 flex items-center justify-center transition-transform hover:scale-[1.03] cursor-pointer"
                      >
                        <div className="absolute inset-0 bg-black/25 pointer-events-none" />
                        <span className="relative z-[1] w-7 h-7 rounded-full bg-white/85 text-[#111827] flex items-center justify-center shadow">
                          <Plus className="w-4 h-4" />
                        </span>
                      </button>
                      <span className="text-[11.5px] font-medium opacity-75">New Space</span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Center Exposé Window Thumbnails */}
            <div className="px-4 sm:px-6 pt-5 pb-6 space-y-3">
              {activeDesktop.windows.length === 0 ? (
                <div className="py-6 flex items-center justify-center">
                  <div
                    className={`px-7 py-6 rounded-[12px] border text-center max-w-[320px] flex flex-col items-center gap-2.5 ${
                      isGlobalLight
                        ? "bg-white/80 border-black/10 shadow-[0_12px_32px_rgba(0,0,0,0.08)]"
                        : "bg-[#24272f]/80 border-white/10 shadow-[0_16px_40px_rgba(0,0,0,0.35)]"
                    }`}
                  >
                    <Layers className="w-7 h-7 opacity-65" />
                    <div className="space-y-0.5">
                      <p className="text-[13.5px] font-semibold">
                        No open windows on {activeDesktop.name}
                      </p>
                      <p className="text-[11.5px] opacity-65">
                        Restore demo windows or select another Space above.
                      </p>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 py-2 items-center">
                  {activeDesktop.windows.map((win, idx) => {
                    const isActive = win.id === activeWinId;
                    return (
                      <motion.div
                        key={win.id}
                        initial={reduceMotion ? false : { opacity: 0, scale: 1.05, y: 10 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        transition={
                          reduceMotion
                            ? { duration: 0 }
                            : { duration: 0.24, delay: idx * 0.03, ease: WINUI_EASE }
                        }
                        onClick={() => setActiveWinId(win.id)}
                        className="group relative flex flex-col items-center cursor-pointer"
                      >
                        <div
                          className={`relative w-full h-[126px] rounded-[8px] border overflow-hidden flex flex-col transition-all duration-150 ${
                            isActive
                              ? isGlobalLight
                                ? "border-[#0078d4] ring-2 ring-[#0078d4] shadow-[0_14px_34px_rgba(0,0,0,0.20)]"
                                : "border-[#60cdff] ring-2 ring-[#60cdff] shadow-[0_16px_38px_rgba(0,0,0,0.45)]"
                              : isGlobalLight
                                ? "border-black/15 hover:border-black/25 shadow-[0_10px_26px_rgba(0,0,0,0.14)]"
                                : "border-white/15 hover:border-white/30 shadow-[0_12px_28px_rgba(0,0,0,0.40)]"
                          } ${isGlobalLight ? "bg-[#f4f6f9]" : "bg-[#1c1f26]"}`}
                        >
                          <div
                            className={`h-5 px-2 border-b flex items-center justify-between text-[9px] ${
                              isGlobalLight
                                ? "bg-white/75 border-black/[0.06]"
                                : "bg-white/[0.04] border-white/[0.06]"
                            }`}
                          >
                            <span className="font-medium opacity-80 truncate">{win.title}</span>
                            <div className="flex items-center gap-1 opacity-45">
                              <span className="w-2 h-[1px] bg-current" />
                              <span className="w-1.5 h-1.5 border border-current" />
                              <span className="text-[8px]">✕</span>
                            </div>
                          </div>
                          <div className="flex-1 flex min-h-0">
                            <div
                              className={`w-10 p-1.5 space-y-1 border-r ${
                                isGlobalLight
                                  ? "bg-black/[0.025] border-black/[0.05]"
                                  : "bg-white/[0.025] border-white/[0.06]"
                              }`}
                            >
                              <div className="h-1.5 rounded bg-current opacity-25" />
                              <div className="h-1.5 rounded bg-current opacity-15" />
                              <div className="h-1.5 rounded bg-current opacity-15" />
                            </div>
                            <div className="flex-1 p-2 space-y-1.5">
                              <div className="h-2 w-2/3 rounded bg-current opacity-20" />
                              <div className="h-1.5 w-1/2 rounded bg-current opacity-12" />
                              <div className="h-6 rounded bg-current opacity-10 mt-1" />
                            </div>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleClosePreviewWindow(win.id);
                          }}
                          aria-label={`Close ${win.title}`}
                          className="absolute -top-2 -right-2 z-10 w-6 h-6 rounded-full opacity-0 group-hover:opacity-100 flex items-center justify-center bg-black/75 text-white hover:bg-[#c42b1c] transition-all cursor-pointer border border-white/20"
                        >
                          <X className="w-3 h-3" />
                        </button>

                        <div
                          className={`-mt-3 z-[2] max-w-[90%] h-6 px-2.5 rounded-full border shadow-md flex items-center gap-1.5 ${
                            isGlobalLight
                              ? "bg-white/95 border-black/10 text-[#111827]"
                              : "bg-[#232731]/95 border-white/15 text-white"
                          }`}
                        >
                          <StartMenuRouteIcon route={win.route} className="w-3.5 h-3.5 shrink-0" />
                          <span className="text-[11px] font-medium truncate">{win.title}</span>
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>
    );
  }

  // 5. REAL CONTROL CENTER COPY (#windows-control-center)
  const tileBaseClass =
    "cc-control-tile h-[64px] px-1.5 rounded-[8px] flex flex-col items-center justify-center gap-1.5 text-[11px] font-medium transition-colors cursor-pointer border-0 outline-none shadow-none no-underline";
  const coloredClass =
    "bg-[#0067b8] dark:bg-[#4cc2ff] text-white dark:text-[#0b1220] hover:opacity-95";
  const plainClass = ccLightMode
    ? "bg-black/[0.05] text-[#111827] hover:bg-black/[0.09]"
    : "bg-white/[0.08] text-white hover:bg-white/[0.14]";

  return (
    <section className="space-y-2.5" aria-label="Real Control Center interactive preview">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-[15.5px] font-semibold">Control center preview</h2>
          <p className="text-[12px] text-black/60 dark:text-white/60">
            Click tiles, Customize controls, or drag Brightness and Volume sliders just like the
            real tray flyout.
          </p>
        </div>
      </div>

      <div
        style={{
          backgroundImage: `url('${wallpaperUrl}')`,
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
        className={`relative overflow-hidden rounded-[12px] border border-black/15 dark:border-white/15 pt-5 px-3 sm:px-5 pb-14 flex flex-col items-end justify-end ${
          ccLightMode ? "text-[#111827]" : "text-white"
        }`}
      >
        {/* Mobile Preview Status Bar when Mobile Mode tile is active */}
        {ccMobileMode && (
          <div
            style={{
              backgroundColor: ccLightMode ? "rgba(226, 233, 243, 0.76)" : "rgba(28, 30, 36, 0.80)",
              backdropFilter: "blur(30px) saturate(160%)",
            }}
            className="absolute inset-x-0 top-0 h-8 px-4 flex items-center justify-between text-[11px] font-medium tabular-nums"
          >
            <span>09:41 AM</span>
            <div className="flex items-center gap-2">
              {ccAirplane ? <Plane className="w-3 h-3" /> : <Wifi className="w-3 h-3" />}
              {ccMuted ? <VolumeX className="w-3 h-3" /> : <Volume2 className="w-3 h-3" />}
            </div>
          </div>
        )}

        {/* Exact #windows-control-center */}
        <div
          style={{
            backgroundColor: ccLightMode ? "rgba(243, 243, 243, 0.76)" : "rgba(30, 32, 37, 0.76)",
            backdropFilter: "blur(42px) saturate(180%)",
            WebkitBackdropFilter: "blur(42px) saturate(180%)",
          }}
          className={`w-full max-w-[356px] rounded-[12px] border shadow-[0_16px_42px_rgba(0,0,0,0.28)] p-3.5 space-y-3 select-none ${
            ccLightMode ? "border-black/10 text-[#111827]" : "border-white/[0.12] text-white"
          } ${ccMobileMode ? "mt-6" : ""}`}
        >
          {ccCustomize ? (
            <div className="space-y-3">
              <div
                className={`flex items-center justify-between gap-2 pb-1 border-b ${
                  ccLightMode ? "border-black/[0.07]" : "border-white/[0.08]"
                }`}
              >
                <div className="flex items-center gap-1.5 min-w-0">
                  <Pencil className="w-3.5 h-3.5 opacity-80 shrink-0" />
                  <span className="text-[12px] font-semibold truncate">Customize controls</span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setCcTileIds(DEFAULT_CC_TILES)}
                    className={`h-6 px-2 rounded-[5px] bg-transparent text-[11px] font-medium inline-flex items-center gap-1 border cursor-pointer ${
                      ccLightMode
                        ? "border-black/10 hover:bg-black/[0.06]"
                        : "border-white/15 hover:bg-white/[0.08]"
                    }`}
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Reset</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setCcCustomize(false)}
                    className="h-6 px-2.5 rounded-[5px] bg-[#0067b8] dark:bg-[#4cc2ff] text-white dark:text-[#0b1220] text-[11px] font-semibold inline-flex items-center gap-1 border-none cursor-pointer"
                  >
                    <Check className="w-3 h-3" />
                    <span>Done</span>
                  </button>
                </div>
              </div>

              <div className="text-[10.5px] opacity-70">
                Use arrows to rearrange, or add and remove quick shortcuts.
              </div>

              <div className="grid grid-cols-3 gap-2 max-h-[210px] overflow-y-auto pr-0.5 no-scrollbar">
                {ccTileIds.map((id, idx) => {
                  const labelMap: Record<CcTileId, string> = {
                    theme: ccLightMode ? "Day" : "Night",
                    "night-light": "Night light",
                    "airplane-mode": "Airplane mode",
                    "energy-saver": "Energy saver",
                    "nearby-sharing": "Nearby sharing",
                    "touch-keyboard": "Touch keyboard",
                    "mobile-mode": "Mobile mode",
                    speedtest: "Speedtest",
                    "pc-settings": "Preferences",
                    customize: "Customize controls",
                    wifi: "Wi-Fi",
                    bluetooth: "Bluetooth",
                  };
                  return (
                    <div
                      key={id}
                      className={`h-[64px] p-1.5 rounded-[8px] flex flex-col items-center justify-between ${
                        ccLightMode ? "bg-black/[0.05]" : "bg-white/[0.08]"
                      }`}
                    >
                      <div className="w-full flex items-center justify-between">
                        <div className="flex items-center gap-0.5">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => {
                              setCcTileIds((prev) => {
                                const next = [...prev];
                                const a = next[idx - 1];
                                const b = next[idx];
                                if (a && b) {
                                  next[idx - 1] = b;
                                  next[idx] = a;
                                }
                                return next;
                              });
                            }}
                            aria-label="Move back"
                            className="w-4 h-4 rounded-[4px] flex items-center justify-center disabled:opacity-25 border-none bg-transparent text-inherit cursor-pointer"
                          >
                            <ChevronLeft className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === ccTileIds.length - 1}
                            onClick={() => {
                              setCcTileIds((prev) => {
                                const next = [...prev];
                                const a = next[idx];
                                const b = next[idx + 1];
                                if (a && b) {
                                  next[idx] = b;
                                  next[idx + 1] = a;
                                }
                                return next;
                              });
                            }}
                            aria-label="Move forward"
                            className="w-4 h-4 rounded-[4px] flex items-center justify-center disabled:opacity-25 border-none bg-transparent text-inherit cursor-pointer"
                          >
                            <ChevronRight className="w-3 h-3" />
                          </button>
                        </div>
                        {id !== "customize" && (
                          <button
                            type="button"
                            onClick={() =>
                              setCcTileIds((prev) => prev.filter((item) => item !== id))
                            }
                            aria-label={`Remove ${labelMap[id]}`}
                            className="w-4 h-4 rounded-[4px] flex items-center justify-center hover:bg-red-500/20 text-red-500 border-none bg-transparent cursor-pointer"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                      <span className="text-[10px] font-medium text-center line-clamp-1 px-0.5">
                        {labelMap[id]}
                      </span>
                    </div>
                  );
                })}
              </div>

              {EXTRA_CC_TILES.some((extra) => !ccTileIds.includes(extra.id)) && (
                <div
                  className={`pt-2 border-t space-y-1.5 ${
                    ccLightMode ? "border-black/[0.07]" : "border-white/[0.08]"
                  }`}
                >
                  <div className="text-[11px] font-semibold opacity-80">Add shortcuts</div>
                  <div className="flex flex-wrap gap-1.5">
                    {EXTRA_CC_TILES.filter((extra) => !ccTileIds.includes(extra.id)).map(
                      (extra) => (
                        <button
                          key={extra.id}
                          type="button"
                          onClick={() => setCcTileIds((prev) => [...prev, extra.id])}
                          className={`h-[26px] px-2 rounded-[6px] border-none text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer ${
                            ccLightMode
                              ? "bg-black/[0.05] hover:bg-black/[0.09] text-[#111827]"
                              : "bg-white/[0.08] hover:bg-white/[0.13] text-white"
                          }`}
                        >
                          <Plus className="w-3 h-3" />
                          <span>{extra.label}</span>
                        </button>
                      ),
                    )}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <>
              <div className="grid grid-cols-3 gap-2">
                {ccTileIds.map((id) => {
                  let label = "";
                  let icon: React.ReactNode = null;
                  let isColored = false;
                  let onClick = () => {};

                  switch (id) {
                    case "theme":
                      label = ccLightMode ? "Day" : "Night";
                      icon = ccLightMode ? (
                        <Sun className="w-4 h-4 shrink-0" />
                      ) : (
                        <Moon className="w-4 h-4 shrink-0" />
                      );
                      isColored = true;
                      onClick = () => setCcLightMode((v) => !v);
                      break;
                    case "night-light":
                      label = "Night light";
                      icon = <Sunset className="w-4 h-4 shrink-0" />;
                      isColored = ccNightLight;
                      onClick = () => setCcNightLight((v) => !v);
                      break;
                    case "airplane-mode":
                      label = "Airplane mode";
                      icon = <Plane className="w-4 h-4 shrink-0" />;
                      isColored = ccAirplane;
                      onClick = () => setCcAirplane((v) => !v);
                      break;
                    case "energy-saver":
                      label = "Energy saver";
                      icon = <Leaf className="w-4 h-4 shrink-0" />;
                      isColored = ccEnergySaver;
                      onClick = () => setCcEnergySaver((v) => !v);
                      break;
                    case "nearby-sharing":
                      label = "Nearby sharing";
                      icon = <Share2 className="w-4 h-4 shrink-0" />;
                      isColored = ccNearby;
                      onClick = () => setCcNearby((v) => !v);
                      break;
                    case "touch-keyboard":
                      label = "Touch keyboard";
                      icon = <Keyboard className="w-4 h-4 shrink-0" />;
                      isColored = ccTouchKb;
                      onClick = () => setCcTouchKb((v) => !v);
                      break;
                    case "mobile-mode":
                      label = "Mobile mode";
                      icon = <Smartphone className="w-4 h-4 shrink-0" />;
                      isColored = ccMobileMode;
                      onClick = () => setCcMobileMode((v) => !v);
                      break;
                    case "speedtest":
                      label = "Speedtest";
                      icon = <SpeedtestDefaultGauge className="w-5 h-5 shrink-0" />;
                      break;
                    case "pc-settings":
                      label = "Preferences";
                      icon = <SettingsIcon className="w-4 h-4 shrink-0" />;
                      break;
                    case "customize":
                      label = "Customize controls";
                      icon = <Pencil className="w-4 h-4 shrink-0" />;
                      onClick = () => setCcCustomize(true);
                      break;
                    case "wifi":
                      label = "Wi-Fi";
                      icon = <Wifi className="w-4 h-4 shrink-0" />;
                      isColored = ccWifi && !ccAirplane;
                      onClick = () => setCcWifi((v) => !v);
                      break;
                    case "bluetooth":
                      label = "Bluetooth";
                      icon = <Bluetooth className="w-4 h-4 shrink-0" />;
                      isColored = ccBluetooth && !ccAirplane;
                      onClick = () => setCcBluetooth((v) => !v);
                      break;
                  }

                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={onClick}
                      className={`${tileBaseClass} ${isColored ? coloredClass : plainClass}`}
                    >
                      {icon}
                      <span className="leading-[1.15] text-center line-clamp-2 max-w-full">
                        {label}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Exact Brightness & Volume Sliders */}
              <div
                className={`space-y-2.5 pt-1 border-t ${
                  ccLightMode ? "border-black/[0.07]" : "border-white/[0.08]"
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <div
                    className="w-7 h-7 rounded-[5px] flex items-center justify-center shrink-0"
                    aria-hidden="true"
                  >
                    <Sun className="w-4 h-4 opacity-85" />
                  </div>
                  <input
                    type="range"
                    min={20}
                    max={100}
                    value={ccBrightness}
                    onChange={(e) => setCcBrightness(Number(e.target.value))}
                    aria-label="Brightness"
                    className="flex-1 accent-[#0067b8] dark:accent-[#4cc2ff] cursor-pointer"
                  />
                  <span className="text-[11px] w-7 text-right tabular-nums">{ccBrightness}</span>
                </div>

                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setCcMuted((v) => !v)}
                    aria-label={ccMuted ? "Unmute" : "Mute"}
                    className="w-7 h-7 rounded-[5px] flex items-center justify-center hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer border-none bg-transparent text-inherit shrink-0"
                  >
                    {ccMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                  </button>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={ccMuted ? 0 : ccVolume}
                    onChange={(e) => {
                      setCcMuted(false);
                      setCcVolume(Number(e.target.value));
                    }}
                    aria-label="Volume"
                    className="flex-1 accent-[#0067b8] dark:accent-[#4cc2ff] cursor-pointer"
                  />
                  <span className="text-[11px] w-7 text-right tabular-nums">
                    {ccMuted ? 0 : ccVolume}
                  </span>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Exact Bottom Tray Bar */}
        <div
          style={{
            backgroundColor: ccLightMode ? "rgba(226, 233, 243, 0.76)" : "rgba(28, 30, 36, 0.80)",
            backdropFilter: "blur(36px) saturate(165%)",
          }}
          className="absolute inset-x-0 bottom-0 h-11 px-3 flex items-center justify-between"
        >
          {ccMobileMode ? (
            <div className="mx-auto flex items-center gap-6">
              <FluentSearchIcon className="w-5 h-5 opacity-85" />
              <img
                src="/assets/aistudio/image_3602759f.png"
                alt="Begin"
                className="w-5 h-5 object-contain"
              />
              <img
                src="/assets/aistudio/new_taskview_b01f63c9.png"
                alt="Task view"
                className="w-5 h-5 object-contain"
              />
            </div>
          ) : (
            <>
              <div className="hidden sm:flex items-center gap-2">
                <TaskbarWeatherIcon temp={25} condition="partly" isDay className="w-6 h-6" />
                <span className="text-[11.5px] font-medium tabular-nums">25°C</span>
              </div>
              <div className="flex items-center gap-1.5">
                <ChevronUp className="w-3.5 h-3.5 opacity-75" />
                <div
                  className={`h-[34px] px-2 rounded-[5px] flex items-center gap-2 ${
                    ccLightMode ? "bg-black/10" : "bg-white/[0.14]"
                  }`}
                >
                  {ccAirplane ? (
                    <Plane className="w-3.5 h-3.5" />
                  ) : (
                    <Wifi className="w-3.5 h-3.5" />
                  )}
                  {ccMuted ? (
                    <VolumeX className="w-3.5 h-3.5" />
                  ) : (
                    <Volume2 className="w-3.5 h-3.5" />
                  )}
                </div>
                <div className="px-1.5 text-right leading-[1.15] text-[10.5px] font-medium tabular-nums">
                  <div>09:41 AM</div>
                  <div className="opacity-75">11/28/2026</div>
                </div>
                <img
                  src="/assets/aistudio/direct_command_6240d59d.png"
                  alt="Direct Command"
                  className="w-4 h-4 object-contain"
                />
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
};
