import React, { useCallback, useEffect, useMemo, useState } from "react";
import { AnimatePresence } from "motion/react";
import {
  Activity,
  Award,
  Calendar,
  Check,
  Clock,
  CloudSun,
  Gamepad2,
  Images,
  LayoutGrid,
  Lightbulb,
  Maximize2,
  Menu,
  Pin,
  PinOff,
  Search,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  StickyNote,
  Timer,
  Tv,
  X,
} from "@/sparkle/components/FluentRegularIcons";
import { useSettings } from "../hooks/useSettings";
import {
  getWindowMainContentSurfaceStyle,
  getWindowOverlaySidebarSurfaceStyle,
  getWindowSidebarSurfaceStyle,
} from "../components/WindowAppSidebar";
import {
  CALENDAR_STYLE_OPTIONS,
  CITY_WEATHER_DATA,
  CLOCK_MODE_OPTIONS,
  DEFAULT_WIDGETS_PREFS,
  WIDGET_CATALOG,
  WIDGET_SIZE_OPTIONS,
  WidgetPreviewCard,
  getDefaultWidgetSize,
  getWidgetSize,
  loadWidgetsPrefs,
  saveWidgetsPrefs,
  type WidgetCatalogEntry,
  type WidgetId,
  type WidgetSize,
  type WidgetsPreferences,
} from "../components/WindowsWidgetsBoard";
import { WindowsContextMenu, type WindowsContextMenuItem } from "../components/WindowsContextMenu";
import { pinWidgetToDesktop } from "../services/desktopStore";
import { setSodiumDragData } from "../utils/sodiumDragData";
import { showAppToast } from "../utils/toast";

interface AddWidgetsProps {
  navigate: (path: string, state?: unknown) => void;
  onClose?: () => void;
}

type CatalogSelection = "all" | WidgetId;

function renderWidgetGlyph(id: WidgetId, className = "w-4 h-4"): React.ReactNode {
  switch (id) {
    case "calendar":
      return <Calendar className={className} />;
    case "clock":
      return <Clock className={className} />;
    case "weather":
      return <CloudSun className={className} />;
    case "photos":
      return <Images className={className} />;
    case "tips":
      return <Lightbulb className={className} />;
    case "games":
      return <Gamepad2 className={className} />;
    case "countdown":
      return <Calendar className={className} />;
    case "daily-discovery":
      return <Sparkles className={className} />;
    case "daily-wonder":
      return <Tv className={className} />;
    case "events":
      return <Calendar className={className} />;
    case "focus-session":
      return <Timer className={className} />;
    case "notes":
      return <StickyNote className={className} />;
    case "phone-link":
      return <Smartphone className={className} />;
    case "sports":
      return <Award className={className} />;
    case "timer":
      return <Timer className={className} />;
    case "todays-moment":
      return <Sparkles className={className} />;
    case "watchlist":
    case "markets":
      return <Activity className={className} />;
    default:
      return <LayoutGrid className={className} />;
  }
}

export const AddWidgets: React.FC<AddWidgetsProps> = ({ navigate, onClose }) => {
  const { settings } = useSettings();
  const isLightMode = settings.theme === "light";

  const [prefs, setPrefs] = useState<WidgetsPreferences>(() => loadWidgetsPrefs());
  const [selectedId, setSelectedId] = useState<CatalogSelection>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [isMobileRailOpen, setIsMobileRailOpen] = useState(false);
  const [pickerContextMenu, setPickerContextMenu] = useState<{
    entry: WidgetCatalogEntry;
    x: number;
    y: number;
  } | null>(null);

  useEffect(() => {
    const sync = () => setPrefs(loadWidgetsPrefs());
    const handleStorage = (e: StorageEvent) => {
      if (!e.key || e.key === "sparkle_widgets_board_v1") {
        sync();
      }
    };
    window.addEventListener("sparkle:widgets-prefs-changed", sync);
    window.addEventListener("storage", handleStorage);
    return () => {
      window.removeEventListener("sparkle:widgets-prefs-changed", sync);
      window.removeEventListener("storage", handleStorage);
    };
  }, []);

  const updatePrefs = useCallback((updater: (prev: WidgetsPreferences) => WidgetsPreferences) => {
    setPrefs((prev) => {
      const next = updater(prev);
      saveWidgetsPrefs(next);
      return next;
    });
  }, []);

  const filteredCatalog = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return WIDGET_CATALOG;
    return WIDGET_CATALOG.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.id.toLowerCase().includes(q),
    );
  }, [searchQuery]);

  const selectedEntry: WidgetCatalogEntry | null = useMemo(() => {
    if (selectedId === "all") return null;
    return WIDGET_CATALOG.find((item) => item.id === selectedId) ?? null;
  }, [selectedId]);

  const selectedSize = selectedEntry ? getWidgetSize(prefs, selectedEntry.id) : "small";
  const isSelectedPinned = selectedEntry ? prefs.enabledWidgets.includes(selectedEntry.id) : false;

  const handleTogglePin = (widgetId: WidgetId) => {
    updatePrefs((prev) => {
      const exists = prev.enabledWidgets.includes(widgetId);
      const nextEnabled = exists
        ? prev.enabledWidgets.filter((id) => id !== widgetId)
        : [...prev.enabledWidgets, widgetId];
      return {
        ...prev,
        enabledWidgets: nextEnabled,
      };
    });
  };

  const handleSelectSize = (widgetId: WidgetId, size: WidgetSize) => {
    updatePrefs((prev) => ({
      ...prev,
      widgetSizes: {
        ...(prev.widgetSizes || {}),
        [widgetId]: size,
      },
    }));
  };

  const handlePinToDesktop = (entry: WidgetCatalogEntry) => {
    const w = typeof window !== "undefined" ? window.innerWidth : 1280;
    const h = typeof window !== "undefined" ? window.innerHeight - 64 : 720;
    pinWidgetToDesktop(entry.id, Math.round(w * 0.25), 96, w, h);
    showAppToast(`Added ${entry.title} to Desktop`, { appName: "Widgets picker" });
  };

  const openPickerContextMenu = (e: React.MouseEvent, entry: WidgetCatalogEntry) => {
    e.preventDefault();
    e.stopPropagation();
    setPickerContextMenu({ entry, x: e.clientX, y: e.clientY });
  };

  const getPickerContextMenuItems = (entry: WidgetCatalogEntry): WindowsContextMenuItem[] => {
    const isPinned = prefs.enabledWidgets.includes(entry.id);
    const currentSize = getWidgetSize(prefs, entry.id);
    const items: WindowsContextMenuItem[] = [
      {
        id: `picker-ctx-pin-${entry.id}`,
        label: isPinned ? "Unpin from Widgets pane" : "Pin to Widgets pane",
        icon: isPinned ? <PinOff className="w-5 h-5" /> : <Pin className="w-5 h-5" />,
        onSelect: () => handleTogglePin(entry.id),
      },
      {
        id: `picker-ctx-desktop-${entry.id}`,
        label: "Add to Desktop",
        icon: <LayoutGrid className="w-5 h-5" />,
        onSelect: () => handlePinToDesktop(entry),
      },
      {
        id: `picker-ctx-resize-${entry.id}`,
        label: "Resize",
        icon: <Maximize2 className="w-5 h-5" />,
        submenu: WIDGET_SIZE_OPTIONS.map((opt) => ({
          id: `picker-ctx-resize-${entry.id}-${opt.id}`,
          label: opt.label,
          checked: currentSize === opt.id,
          onSelect: () => handleSelectSize(entry.id, opt.id),
        })),
      },
    ];

    if (entry.id === "clock") {
      items.push({ id: "picker-ctx-clock-div", divider: true });
      for (const opt of CLOCK_MODE_OPTIONS) {
        items.push({
          id: `picker-ctx-clock-${opt.id}`,
          label: opt.label,
          checked: (prefs.clockMode || "analog") === opt.id,
          onSelect: () => updatePrefs((prev) => ({ ...prev, clockMode: opt.id })),
        });
      }
    }

    if (entry.id === "calendar") {
      items.push({ id: "picker-ctx-cal-div", divider: true });
      for (const opt of CALENDAR_STYLE_OPTIONS) {
        items.push({
          id: `picker-ctx-cal-${opt.id}`,
          label: opt.label,
          checked: (prefs.calendarSmallStyle || "red-header") === opt.id,
          onSelect: () => updatePrefs((prev) => ({ ...prev, calendarSmallStyle: opt.id })),
        });
      }
    }

    if (selectedId === "all") {
      items.push(
        { id: `picker-ctx-cust-div-${entry.id}`, divider: true },
        {
          id: `picker-ctx-customize-${entry.id}`,
          label: "Customize widget",
          icon: <SlidersHorizontal className="w-5 h-5" />,
          onSelect: () => setSelectedId(entry.id),
        },
      );
    }

    return items;
  };

  const handleResetDefaultLayout = () => {
    updatePrefs(() => ({
      ...DEFAULT_WIDGETS_PREFS,
      enabledWidgets: [...DEFAULT_WIDGETS_PREFS.enabledWidgets],
      widgetSizes: { ...DEFAULT_WIDGETS_PREFS.widgetSizes },
      notificationsEnabled: { ...DEFAULT_WIDGETS_PREFS.notificationsEnabled },
    }));
  };

  const handleDone = () => {
    if (onClose) {
      onClose();
    } else {
      navigate("/");
    }
  };

  const sidebarSurfaceStyle = getWindowSidebarSurfaceStyle(settings.theme);
  const overlaySidebarStyle = getWindowOverlaySidebarSurfaceStyle(settings.theme);
  const contentSurfaceStyle = getWindowMainContentSurfaceStyle(settings.theme);

  const previewFrameClass =
    selectedSize === "small"
      ? "w-[206px] h-[206px]"
      : selectedSize === "wide"
        ? "w-full max-w-[468px] h-[206px]"
        : "w-full max-w-[468px] h-[424px]";

  const sizeSummaryText =
    selectedSize === "small"
      ? "Occupies half a row (2x2) — pairs two widgets side by side."
      : selectedSize === "wide"
        ? "Spans one full row (2x4) — ideal for notes, weather, and timelines."
        : "Spans a tall square (4x4) — showcases photos, calendars, and rich previews.";

  const renderRailContent = (onPicked?: () => void) => (
    <div className="flex flex-col h-full min-h-0 px-2.5 pt-2.5 pb-3 gap-2">
      {/* Search Widgets box matching reference sidebar */}
      <div className="app-search-box relative flex items-center gap-2 px-2.5 h-[32px] rounded-[7px] shrink-0">
        <Search className="w-3.5 h-3.5 text-black/55 dark:text-white/60 shrink-0 pointer-events-none" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search Widgets"
          aria-label="Search widgets"
          className="flex-1 min-w-0 !bg-transparent text-[12.5px] text-[#111827] dark:text-white placeholder:text-black/45 dark:placeholder:text-white/45 !outline-none !border-none !shadow-none"
        />
        {searchQuery && (
          <button
            type="button"
            aria-label="Clear widget search"
            onClick={() => setSearchQuery("")}
            className="p-0.5 rounded hover:bg-black/10 dark:hover:bg-white/10 text-black/60 dark:text-white/60 cursor-pointer border-none bg-transparent"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* All Widgets + Category Items */}
      <div className="flex-1 min-h-0 overflow-y-auto pr-0.5 space-y-0.5">
        <button
          type="button"
          data-widget-catalog-item="all"
          aria-current={selectedId === "all" ? "true" : undefined}
          onClick={() => {
            setSelectedId("all");
            onPicked?.();
          }}
          className={`relative w-full h-8 px-2.5 rounded-[7px] flex items-center justify-between gap-2 text-left transition-colors cursor-pointer ${
            selectedId === "all"
              ? "bg-black/[0.08] dark:bg-white/[0.12] font-semibold text-[#111827] dark:text-white"
              : "bg-transparent hover:bg-black/[0.04] dark:hover:bg-white/[0.05] text-[#111827]/85 dark:text-white/85"
          }`}
        >
          <span className="flex items-center gap-2.5 min-w-0">
            <span className="w-5 h-5 rounded-[5px] bg-[#0078d4]/15 dark:bg-[#4cc2ff]/18 text-[#0078d4] dark:text-[#4cc2ff] flex items-center justify-center shrink-0">
              <LayoutGrid className="w-3.5 h-3.5" />
            </span>
            <span className="text-[12.5px] truncate">All Widgets</span>
          </span>
        </button>

        {filteredCatalog.length === 0 ? (
          <div className="px-3 py-6 text-center text-[12px] text-black/55 dark:text-white/55">
            No widgets match your search.
          </div>
        ) : (
          filteredCatalog.map((item) => {
            const isSelected = item.id === selectedId;
            const isPinned = prefs.enabledWidgets.includes(item.id);
            return (
              <button
                key={item.id}
                type="button"
                data-widget-catalog-item={item.id}
                aria-current={isSelected ? "true" : undefined}
                onClick={() => {
                  setSelectedId(item.id);
                  onPicked?.();
                }}
                className={`relative w-full h-8 px-2.5 rounded-[7px] flex items-center justify-between gap-2 text-left transition-colors cursor-pointer ${
                  isSelected
                    ? "bg-black/[0.08] dark:bg-white/[0.12] font-semibold text-[#111827] dark:text-white"
                    : "bg-transparent hover:bg-black/[0.04] dark:hover:bg-white/[0.05] text-[#111827]/85 dark:text-white/85"
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <span
                    className="w-5 h-5 rounded-[5px] flex items-center justify-center shrink-0"
                    style={{
                      backgroundColor: item.accentColor,
                      color: "#ffffff",
                    }}
                  >
                    {renderWidgetGlyph(item.id, "w-3 h-3")}
                  </span>
                  <span className="text-[12.5px] truncate">{item.title}</span>
                </span>
                {isPinned && (
                  <Check
                    aria-label="Pinned"
                    className="w-3.5 h-3.5 text-[#0078d4] dark:text-[#4cc2ff] shrink-0"
                  />
                )}
              </button>
            );
          })
        )}
      </div>

      <div className="pt-2 border-t border-black/[0.06] dark:border-white/[0.08] shrink-0">
        <button
          type="button"
          onClick={handleResetDefaultLayout}
          className="w-full h-7 px-2.5 rounded-[6px] border border-black/[0.08] dark:border-white/[0.1] bg-black/[0.025] dark:bg-white/[0.04] hover:bg-black/[0.055] dark:hover:bg-white/[0.08] text-[11.5px] font-medium text-[#111827] dark:text-white transition-colors cursor-pointer"
        >
          Reset default layout
        </button>
      </div>
    </div>
  );

  return (
    <div
      data-widgets-picker="true"
      className="w-full h-full flex overflow-hidden text-[#111827] dark:text-white select-none relative"
    >
      {/* Left Sidebar Rail */}
      <aside
        aria-label="Widgets picker catalog"
        data-unified-sidebar="true"
        style={sidebarSurfaceStyle}
        className="window-app-sidebar hidden md:flex flex-col w-[236px] h-full shrink-0 border-r border-black/[0.08] dark:border-white/[0.1]"
      >
        {renderRailContent()}
      </aside>

      {/* Mobile / narrow drawer */}
      {isMobileRailOpen && (
        <div className="md:hidden absolute inset-0 z-40 flex">
          <div
            onClick={() => setIsMobileRailOpen(false)}
            className="absolute inset-0 bg-black/35 backdrop-blur-[2px]"
          />
          <aside
            aria-label="Widgets picker drawer"
            data-unified-sidebar="true"
            style={overlaySidebarStyle}
            className="window-app-sidebar relative z-10 w-[236px] max-w-[85%] h-full border-r border-black/[0.08] dark:border-white/[0.1]"
          >
            {renderRailContent(() => setIsMobileRailOpen(false))}
          </aside>
        </div>
      )}

      {/* Main Right Gallery + Footer */}
      <div style={contentSurfaceStyle} className="flex-1 min-w-0 h-full flex flex-col">
        <div className="flex-1 min-h-0 overflow-y-auto px-5 py-4 sm:px-6 sm:py-5">
          {/* Mobile top header button */}
          <div className="md:hidden flex items-center gap-2 mb-3">
            <button
              type="button"
              aria-label="Open widgets list"
              onClick={() => setIsMobileRailOpen(true)}
              className="w-8 h-8 rounded-[6px] border border-black/10 dark:border-white/12 bg-black/[0.03] dark:bg-white/[0.05] flex items-center justify-center shrink-0 cursor-pointer"
            >
              <Menu className="w-4 h-4" />
            </button>
            <span className="text-[14px] font-semibold">
              {selectedEntry ? selectedEntry.title : "All Widgets"}
            </span>
          </div>

          {!selectedEntry ? (
            <div className="space-y-5">
              {/* macOS Sonoma-inspired What's New Hero Banner */}
              <div className="rounded-[14px] bg-black/[0.045] dark:bg-white/[0.06] p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
                <div className="space-y-1.5 max-w-[300px]">
                  <h1 className="text-[18px] font-semibold tracking-tight text-[#111827] dark:text-white">
                    What&apos;s New
                  </h1>
                  <p className="text-[12.5px] leading-relaxed text-black/68 dark:text-white/68">
                    Place widgets directly on the desktop — drag a widget from Widgets or browse the
                    Widgets picker gallery.
                  </p>
                </div>

                {/* Mini Desktop Preview Illustration matching reference */}
                <div
                  aria-hidden="true"
                  className="w-full max-w-[272px] h-[142px] rounded-[10px] overflow-hidden shadow-md relative shrink-0 self-end lg:self-auto"
                  style={{
                    background: "linear-gradient(135deg, #2563eb 0%, #3b82f6 55%, #1d4ed8 100%)",
                  }}
                >
                  {/* Mini menu bar */}
                  <div className="h-[14px] px-2 flex items-center justify-between bg-black/15">
                    <div className="flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-white/80" />
                      <span className="w-6 h-1 rounded-full bg-white/60" />
                    </div>
                    <div className="flex items-center gap-1">
                      <span className="w-2 h-1 rounded-full bg-white/65" />
                      <span className="w-4 h-1 rounded-full bg-white/65" />
                    </div>
                  </div>
                  {/* Floating mini desktop widget */}
                  <div className="m-2.5 w-[36px] h-[36px] rounded-[8px] bg-white/75 backdrop-blur-md shadow-sm flex items-center justify-center">
                    <span className="w-3.5 h-3.5 rounded-full border-2 border-[#0078d4]" />
                  </div>
                  {/* Mini dock at bottom */}
                  <div className="absolute bottom-2 left-1/2 -translate-x-1/2 px-2 py-1 rounded-[7px] bg-white/30 backdrop-blur-md flex items-center gap-1">
                    {["#facc15", "#38bdf8", "#f97316", "#22c55e", "#a855f7", "#ef4444"].map((c) => (
                      <span
                        key={c}
                        className="w-3 h-3 rounded-[3px]"
                        style={{ backgroundColor: c }}
                      />
                    ))}
                  </div>
                </div>
              </div>

              {/* Suggestions Live Widget Mosaic */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-[12px] font-medium text-black/60 dark:text-white/60">
                    {searchQuery.trim() ? "Matching Widgets" : "Suggestions"}
                  </h2>
                  <span className="text-[11px] text-black/50 dark:text-white/50">
                    {prefs.enabledWidgets.length} pinned to pane
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 items-stretch">
                  {filteredCatalog.map((item) => {
                    const isPinned = prefs.enabledWidgets.includes(item.id);
                    const previewSize: WidgetSize =
                      getDefaultWidgetSize(item.id) === "wide" ? "wide" : "small";
                    const spanCls = previewSize === "wide" ? "sm:col-span-2" : "";

                    return (
                      <div
                        key={item.id}
                        draggable
                        data-picker-card={item.id}
                        onContextMenu={(e) => openPickerContextMenu(e, item)}
                        onDragStart={(e) => {
                          e.dataTransfer.effectAllowed = "copyMove";
                          e.dataTransfer.setData("text/plain", `widget:${item.id}`);
                          setSodiumDragData(
                            e,
                            { kind: "widget", widgetId: item.id, title: item.title },
                            { preserveTextPlain: true },
                          );
                        }}
                        className={`${spanCls} group relative flex flex-col gap-1.5 cursor-grab active:cursor-grabbing`}
                      >
                        <div
                          onClick={() => setSelectedId(item.id)}
                          className="h-[188px] rounded-[20px] transition-transform duration-150 group-hover:scale-[1.01] cursor-pointer"
                        >
                          <WidgetPreviewCard widgetId={item.id} size={previewSize} prefs={prefs} />
                        </div>
                        <div className="px-1 flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => setSelectedId(item.id)}
                            className="text-[12px] font-medium text-[#111827] dark:text-white hover:underline cursor-pointer border-none bg-transparent truncate"
                          >
                            {item.title}
                          </button>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => handlePinToDesktop(item)}
                              className="h-5 px-2 rounded-[5px] text-[10.5px] font-medium bg-black/[0.06] dark:bg-white/[0.08] hover:bg-black/[0.11] dark:hover:bg-white/[0.14] cursor-pointer border-none"
                            >
                              Desktop
                            </button>
                            <button
                              type="button"
                              onClick={() => handleTogglePin(item.id)}
                              className={`h-5 px-2 rounded-[5px] text-[10.5px] font-medium cursor-pointer border-none ${
                                isPinned
                                  ? "bg-[#0078d4]/15 dark:bg-[#4cc2ff]/18 text-[#0067c0] dark:text-[#4cc2ff]"
                                  : "bg-[#0078d4] text-white"
                              }`}
                            >
                              {isPinned ? "Pinned" : "Pin"}
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : (
            <div className="max-w-[740px] mx-auto space-y-5">
              {/* Single Widget Header Row */}
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0">
                  <button
                    type="button"
                    onClick={() => setSelectedId("all")}
                    className="mb-1 text-[11.5px] font-medium text-[#0067c0] dark:text-[#4cc2ff] hover:underline cursor-pointer border-none bg-transparent p-0"
                  >
                    ← All Widgets
                  </button>
                  <h1 className="text-[22px] font-semibold tracking-tight leading-tight text-[#111827] dark:text-white">
                    {selectedEntry.title}
                  </h1>
                  <p className="mt-1 text-[13px] text-black/65 dark:text-white/65">
                    {selectedEntry.description}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handlePinToDesktop(selectedEntry)}
                    className="h-9 px-3.5 rounded-[7px] text-[12.5px] font-medium border border-black/12 dark:border-white/15 bg-white/75 dark:bg-white/[0.08] hover:bg-white dark:hover:bg-white/[0.14] text-[#111827] dark:text-white transition-colors cursor-pointer"
                  >
                    Add to Desktop
                  </button>
                  <button
                    type="button"
                    data-action="toggle-pin-widget"
                    onClick={() => handleTogglePin(selectedEntry.id)}
                    className={`h-9 px-4 rounded-[7px] text-[13px] font-medium inline-flex items-center gap-2 transition-colors cursor-pointer ${
                      isSelectedPinned
                        ? "border border-black/12 dark:border-white/15 bg-white/75 dark:bg-white/[0.08] hover:bg-white dark:hover:bg-white/[0.14] text-[#111827] dark:text-white"
                        : "bg-[#0078d4] dark:bg-[#4cc2ff] hover:bg-[#106ebe] dark:hover:bg-[#60ccff] text-white dark:text-[#0b0d12] shadow-sm"
                    }`}
                  >
                    {isSelectedPinned ? (
                      <>
                        <PinOff className="w-4 h-4" />
                        <span>Unpin</span>
                      </>
                    ) : (
                      <>
                        <Pin className="w-4 h-4" />
                        <span>Pin widget</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Size Segmented Picker */}
              <div className="p-3.5 rounded-[10px] border border-black/[0.06] dark:border-white/[0.08] bg-white/65 dark:bg-white/[0.04] flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-[13px] font-semibold">Widget size</div>
                  <div className="text-[12px] text-black/60 dark:text-white/60 mt-0.5">
                    {sizeSummaryText}
                  </div>
                </div>
                <div
                  role="radiogroup"
                  aria-label="Widget size"
                  className="inline-flex items-center p-1 rounded-[7px] bg-black/[0.04] dark:bg-white/[0.05] border border-black/[0.06] dark:border-white/[0.08] gap-1"
                >
                  {WIDGET_SIZE_OPTIONS.map((opt) => {
                    const active = selectedSize === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        data-size-option={opt.id}
                        onClick={() => handleSelectSize(selectedEntry.id, opt.id)}
                        className={`h-7 px-3 rounded-[5px] text-[12px] font-medium transition-colors cursor-pointer ${
                          active
                            ? "bg-white dark:bg-[#0078d4] text-[#111827] dark:text-white shadow-xs"
                            : "text-black/65 dark:text-white/65 hover:text-[#111827] dark:hover:text-white"
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Draggable Live Preview Stage */}
              <div
                className="rounded-[12px] border border-black/[0.07] dark:border-white/[0.09] p-6 sm:p-8 flex items-center justify-center min-h-[250px]"
                style={{
                  background: isLightMode
                    ? "radial-gradient(circle at 20% 20%, rgba(0, 120, 212, 0.12), rgba(243, 246, 250, 0.88) 65%)"
                    : "radial-gradient(circle at 20% 20%, rgba(76, 194, 255, 0.12), rgba(20, 23, 29, 0.85) 68%)",
                }}
              >
                <div
                  draggable
                  onContextMenu={(e) => openPickerContextMenu(e, selectedEntry)}
                  onDragStart={(e) => {
                    e.dataTransfer.effectAllowed = "copyMove";
                    e.dataTransfer.setData("text/plain", `widget:${selectedEntry.id}`);
                    setSodiumDragData(
                      e,
                      {
                        kind: "widget",
                        widgetId: selectedEntry.id,
                        title: selectedEntry.title,
                      },
                      { preserveTextPlain: true },
                    );
                  }}
                  data-preview-widget={selectedEntry.id}
                  data-preview-size={selectedSize}
                  className={`${previewFrameClass} transition-all duration-200 cursor-grab active:cursor-grabbing`}
                >
                  <WidgetPreviewCard
                    widgetId={selectedEntry.id}
                    size={selectedSize}
                    prefs={prefs}
                  />
                </div>
              </div>

              {/* Contextual Settings for Calendar / Clock / Weather */}
              {selectedEntry.id === "calendar" && (
                <div className="p-3.5 rounded-[10px] border border-black/[0.06] dark:border-white/[0.08] bg-white/65 dark:bg-white/[0.04] flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="text-[13px] font-semibold">Small card style</div>
                    <div className="text-[12px] text-black/60 dark:text-white/60">
                      Choose between Red Header, Minimal date badge, or compact Month Grid when
                      sized Small (2x2).
                    </div>
                  </div>
                  <div className="inline-flex items-center p-1 rounded-[7px] bg-black/[0.04] dark:bg-white/[0.05] border border-black/[0.06] dark:border-white/[0.08] gap-1">
                    {CALENDAR_STYLE_OPTIONS.map((opt) => {
                      const active = (prefs.calendarSmallStyle || "red-header") === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() =>
                            updatePrefs((prev) => ({
                              ...prev,
                              calendarSmallStyle: opt.id,
                            }))
                          }
                          className={`h-7 px-3 rounded-[5px] text-[12px] font-medium transition-colors cursor-pointer ${
                            active
                              ? "bg-white dark:bg-[#0078d4] text-[#111827] dark:text-white shadow-xs"
                              : "text-black/65 dark:text-white/65 hover:text-[#111827] dark:hover:text-white"
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {selectedEntry.id === "clock" && (
                <div className="p-3.5 rounded-[10px] border border-black/[0.06] dark:border-white/[0.08] bg-white/65 dark:bg-white/[0.04] flex items-center justify-between gap-3">
                  <div>
                    <div className="text-[13px] font-semibold">Clock face style</div>
                    <div className="text-[12px] text-black/60 dark:text-white/60">
                      Switch between Analog dial and Digital readout on the widgets pane.
                    </div>
                  </div>
                  <div className="inline-flex items-center p-1 rounded-[7px] bg-black/[0.04] dark:bg-white/[0.05] border border-black/[0.06] dark:border-white/[0.08] gap-1">
                    {(["analog", "digital"] as const).map((mode) => {
                      const active = (prefs.clockMode || "analog") === mode;
                      return (
                        <button
                          key={mode}
                          type="button"
                          onClick={() =>
                            updatePrefs((prev) => ({
                              ...prev,
                              clockMode: mode,
                            }))
                          }
                          className={`h-7 px-3 rounded-[5px] text-[12px] font-medium capitalize transition-colors cursor-pointer ${
                            active
                              ? "bg-white dark:bg-[#0078d4] text-[#111827] dark:text-white shadow-xs"
                              : "text-black/65 dark:text-white/65 hover:text-[#111827] dark:hover:text-white"
                          }`}
                        >
                          {mode}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {selectedEntry.id === "weather" && (
                <div className="p-3.5 rounded-[10px] border border-black/[0.06] dark:border-white/[0.08] bg-white/65 dark:bg-white/[0.04] flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="text-[13px] font-semibold">Weather location</div>
                    <div className="text-[12px] text-black/60 dark:text-white/60">
                      Choose the default city displayed inside your Weather widget.
                    </div>
                  </div>
                  <select
                    aria-label="Select weather city"
                    value={prefs.selectedCityId}
                    onChange={(e) =>
                      updatePrefs((prev) => ({
                        ...prev,
                        selectedCityId: e.target.value,
                      }))
                    }
                    className="h-8 px-2.5 rounded-[6px] border border-black/12 dark:border-white/14 bg-white dark:bg-[#232731] text-[12.5px] font-medium text-[#111827] dark:text-white outline-none cursor-pointer"
                  >
                    {CITY_WEATHER_DATA.map((city) => (
                      <option key={city.id} value={city.id}>
                        {city.city}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Bottom Sticky Footer Bar matching reference */}
        <div className="h-[48px] px-5 border-t border-black/[0.06] dark:border-white/[0.08] bg-white/45 dark:bg-black/20 backdrop-blur-xl flex items-center justify-between gap-3 shrink-0">
          <span className="text-[12px] text-black/65 dark:text-white/65 truncate">
            Drag a widget to place it on the desktop or pin it to your Widgets pane.
          </span>
          <button
            type="button"
            onClick={handleDone}
            className="h-[28px] px-5 rounded-[6px] bg-[#0078d4] dark:bg-[#0a84ff] hover:brightness-110 text-[12.5px] font-medium cursor-pointer border-none shrink-0"
            style={{ color: "#ffffff" }}
          >
            Done
          </button>
        </div>
      </div>

      <AnimatePresence>
        {pickerContextMenu && (
          <WindowsContextMenu
            key={`picker-ctx-${pickerContextMenu.entry.id}-${pickerContextMenu.x}-${pickerContextMenu.y}`}
            x={pickerContextMenu.x}
            y={pickerContextMenu.y}
            ariaLabel="Widget picker context menu"
            items={getPickerContextMenuItems(pickerContextMenu.entry)}
            onClose={() => setPickerContextMenu(null)}
          />
        )}
      </AnimatePresence>
    </div>
  );
};
