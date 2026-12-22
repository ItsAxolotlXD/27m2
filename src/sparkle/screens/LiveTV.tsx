import React, { useMemo, useRef, useState, useEffect } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Calendar, Plus, Tv } from "@/sparkle/components/FluentRegularIcons";
import { VideoPlayer } from "../components/VideoPlayer";
import { CategoryIcon } from "../components/CategoryIcon";
import { MacWatchShell } from "../components/MacWatchShell";
import { HeroCarousel } from "../components/HeroCarousel";
import { OnAirSlider } from "../components/OnAirSlider";
import type { Channel } from "../types";
import { SequentialSection } from "../components/SequentialSection";
import { useSettings } from "../hooks/useSettings";
import { useFavorites } from "../hooks/useFavorites";
import { EpgScheduleWidget } from "../components/EpgScheduleWidget";
import { showAppToast } from "../utils/toast";
import {
  WatchChannelContextMenu,
  type ChannelContextAction,
} from "../components/WatchChannelContextMenu";
import { EditChannelModal } from "../components/EditChannelModal";
import { AddCustomChannelModal } from "../components/AddCustomChannelModal";
import { useAppPreferences } from "../services/appPreferences";
import { slideUpVariant } from "../utils/animations";

interface LiveTVProps {
  currentChannel: Channel;
  onSelectChannel: (channel: Channel) => void;
  channels: Channel[];
  onOpenCustomStreamModal: () => void;
  searchQuery?: string | undefined;
  onSearchChange?: ((query: string) => void) | undefined;
  navigate?: ((route: string, state?: unknown) => void) | undefined;
  onUpdateChannel?:
    | ((channelId: string, updates: { name: string; streamUrl: string; logo?: string }) => void)
    | undefined;
  onRemoveChannel?: ((channelId: string) => void) | undefined;
  onAddChannel?: ((newChannel: Channel) => void) | undefined;
  routeState?:
    | {
        appCategory?: string;
        appSection?: string;
        openExplore?: boolean;
        openLivePlayer?: boolean;
        sectionNonce?: number;
      }
    | undefined;
}

export const LiveTV: React.FC<LiveTVProps> = ({
  currentChannel,
  onSelectChannel,
  channels,
  onOpenCustomStreamModal,
  searchQuery: externalSearchQuery,
  onSearchChange: externalOnSearchChange,
  navigate = () => {},
  onUpdateChannel,
  onRemoveChannel,
  onAddChannel,
  routeState,
}) => {
  const { settings } = useSettings();
  const { favoriteChannelIds } = useFavorites();
  const watchPrefs = useAppPreferences().watch;

  const hasInitialChannelQuery =
    typeof window !== "undefined" &&
    Boolean(new URLSearchParams(window.location.search).get("channel"));

  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [internalSearchQuery, setInternalSearchQuery] = useState<string>("");
  const [isTheaterMode, setIsTheaterMode] = useState(false);
  const [isEpgSidebarOpen, setIsEpgSidebarOpen] = useState(false);
  const [isExploreOpen, setIsExploreOpen] = useState<boolean>(
    () =>
      !hasInitialChannelQuery &&
      !routeState?.appCategory &&
      !routeState?.openLivePlayer &&
      routeState?.appSection !== "settings",
  );

  const searchQuery = externalSearchQuery !== undefined ? externalSearchQuery : internalSearchQuery;
  const setSearchQuery = externalOnSearchChange ?? setInternalSearchQuery;

  useEffect(() => {
    if (routeState?.openExplore) {
      setIsExploreOpen(true);
      return;
    }
    if (routeState?.openLivePlayer) {
      setIsExploreOpen(false);
      return;
    }
    if (routeState?.appCategory) {
      setSelectedCategory(routeState.appCategory);
      setIsExploreOpen(false);
      return;
    }
    if (routeState?.appSection === "settings") {
      setIsExploreOpen(false);
    }
  }, [
    routeState?.appCategory,
    routeState?.appSection,
    routeState?.openExplore,
    routeState?.openLivePlayer,
    routeState?.sectionNonce,
  ]);

  const [contextMenu, setContextMenu] = useState<{ channel: Channel; x: number; y: number } | null>(
    null,
  );
  const [editingChannel, setEditingChannel] = useState<Channel | null>(null);
  const [isAddCustomModalOpen, setIsAddCustomModalOpen] = useState(false);

  const longPressTimer = useRef<number | null>(null);
  const longPressTriggered = useRef(false);
  const LONG_PRESS_MS = 500;

  const clearLongPress = () => {
    if (longPressTimer.current !== null) {
      window.clearTimeout(longPressTimer.current);
      longPressTimer.current = null;
    }
  };

  const handleTouchStart = (channel: Channel, e: React.TouchEvent) => {
    const touch = e.touches[0];
    if (!touch) return;
    longPressTriggered.current = false;
    const { clientX, clientY } = touch;
    clearLongPress();
    longPressTimer.current = window.setTimeout(() => {
      longPressTriggered.current = true;
      if (navigator.vibrate) navigator.vibrate(10);
      setContextMenu({ channel, x: clientX, y: clientY });
    }, LONG_PRESS_MS);
  };

  const handleContextAction = (action: ChannelContextAction) => {
    if (!contextMenu) return;
    const targetChannel = contextMenu.channel;
    if (action === "edit") {
      setEditingChannel(targetChannel);
    } else if (action === "remove") {
      if (onRemoveChannel) {
        onRemoveChannel(targetChannel.id);
      }
      showAppToast(`Removed channel "${targetChannel.name}"`, { source: "live-tv" });
    }
  };

  const handleSaveEdit = (
    channelId: string,
    updates: { name: string; streamUrl: string; logo?: string },
  ) => {
    if (onUpdateChannel) {
      onUpdateChannel(channelId, updates);
    }
    showAppToast(`Updated channel info for "${updates.name}"`, { source: "live-tv" });
  };

  const handleAddCustomChannel = (newChannel: Channel) => {
    if (onAddChannel) {
      onAddChannel(newChannel);
    }
    setSelectedCategory(newChannel.category);
    onSelectChannel(newChannel);
    showAppToast(`Added custom channel "${newChannel.name}"`, { source: "live-tv" });
  };

  const distinctCategories = useMemo(
    () => Array.from(new Set(channels.map((c) => c.category))),
    [channels],
  );

  const categoryTabs = useMemo(() => ["All", ...distinctCategories], [distinctCategories]);

  const query = searchQuery.trim().toLowerCase();
  const filteredChannels = useMemo(
    () =>
      channels.filter((c) => {
        const matchesCat = selectedCategory === "All" || c.category === selectedCategory;
        const matchesSearch =
          !query ||
          c.name.toLowerCase().includes(query) ||
          c.category.toLowerCase().includes(query) ||
          (c.channelNumber !== undefined && String(c.channelNumber).includes(query)) ||
          (c.tags?.some((t) => t.toLowerCase().includes(query)) ?? false);
        return matchesCat && matchesSearch;
      }),
    [channels, selectedCategory, query],
  );

  const groupedCategories = useMemo(
    () =>
      distinctCategories
        .map((category) => ({
          category,
          channels: filteredChannels.filter((c) => c.category === category),
        }))
        .filter((group) => group.channels.length > 0),
    [distinctCategories, filteredChannels],
  );

  const handleSelectChannel = (channel: Channel) => {
    showAppToast(`Switched to ${channel.name}`, { source: "live-tv" });
    onSelectChannel(channel);
  };

  const handleNextChannel = () => {
    const currentIndex = channels.findIndex((c) => c.id === currentChannel.id);
    if (currentIndex !== -1 && channels.length > 0) {
      const next = channels[(currentIndex + 1) % channels.length];
      if (next) handleSelectChannel(next);
    }
  };

  const handlePrevChannel = () => {
    const currentIndex = channels.findIndex((c) => c.id === currentChannel.id);
    if (currentIndex !== -1 && channels.length > 0) {
      const prev = channels[(currentIndex - 1 + channels.length) % channels.length];
      if (prev) handleSelectChannel(prev);
    }
  };

  const handleRandomChannel = () => {
    const pool = channels.filter((c) => c.id !== currentChannel.id);
    if (pool.length > 0) {
      const rand = pool[Math.floor(Math.random() * pool.length)];
      if (rand) handleSelectChannel(rand);
    }
  };

  const isLightMode = settings.theme === "light";

  const epgOverlay = (
    <AnimatePresence>
      {isEpgSidebarOpen && (
        <div className="absolute inset-0 z-50 overflow-hidden">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={() => setIsEpgSidebarOpen(false)}
            className={`absolute inset-0 backdrop-blur-[2px] ${
              isLightMode ? "bg-black/18" : "bg-black/50"
            }`}
          />
          <motion.div
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", damping: 28, stiffness: 280 }}
            data-epg-theme={isLightMode ? "light" : "dark"}
            className="epg-drawer-sheet absolute top-0 right-0 h-full w-full sm:w-[420px] max-w-[95%] flex flex-col z-10 overflow-hidden"
          >
            <EpgScheduleWidget
              currentChannel={currentChannel}
              isSidebarMode={true}
              onClose={() => setIsEpgSidebarOpen(false)}
              className="h-full"
            />
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );

  const toolbarActions = (
    <>
      {watchPrefs.showEpgSchedule && (
        <button
          id="btn-livetv-open-epg-sidebar"
          type="button"
          data-watch-shiny-btn="true"
          onClick={() => setIsEpgSidebarOpen(true)}
          title="Schedule (EPG)"
          className="relative h-[32px] px-3 rounded-full mac-watch-toolbar-pill flex items-center gap-1.5 text-[12px] font-medium cursor-pointer shrink-0"
        >
          <Calendar className="w-[14px] h-[14px]" />
          <span className="hidden sm:inline">Schedule</span>
        </button>
      )}
      <button
        id="btn-livetv-add-custom-channel"
        type="button"
        data-watch-shiny-btn="true"
        onClick={() => setIsAddCustomModalOpen(true)}
        title="Add custom channel"
        aria-label="Add custom channel"
        className="relative h-[32px] px-3 rounded-full mac-watch-toolbar-pill flex items-center gap-1.5 text-[12px] font-medium cursor-pointer shrink-0"
      >
        <Plus className="w-[14px] h-[14px]" />
        <span className="hidden sm:inline">Add</span>
      </button>
    </>
  );

  const handleSelectChannelFromExplore = (channel: Channel) => {
    setIsExploreOpen(false);
    handleSelectChannel(channel);
  };

  const exploreContent = (
    <div id="tv-explore-view" className="flex flex-col gap-5 sm:gap-7 pb-8 pt-1">
      <div className="w-full">
        <HeroCarousel
          instantLoad
          variant="explore"
          channels={channels}
          onSelectChannel={handleSelectChannelFromExplore}
          navigate={navigate}
        />
      </div>
      <div className="w-full px-1 sm:px-2">
        <OnAirSlider
          instantLoad
          variant="explore"
          skipNavigate
          channels={channels}
          onSelectChannel={handleSelectChannelFromExplore}
          navigate={navigate}
        />
      </div>
    </div>
  );

  let animIdx = 0;

  return (
    <MacWatchShell
      activeSection={isExploreOpen ? "explore" : "live-tv"}
      title={isExploreOpen ? "Explore" : currentChannel.name}
      subtitle={isExploreOpen ? "Featured" : currentChannel.category}
      isLive={!isExploreOpen}
      totalChannels={channels.length}
      favoritesCount={favoriteChannelIds.length}
      categories={categoryTabs}
      selectedCategory={isExploreOpen ? undefined : selectedCategory}
      onSelectCategory={(cat) => {
        setIsExploreOpen(false);
        setSelectedCategory(cat);
      }}
      searchQuery={searchQuery}
      onSearchChange={(q) => {
        setSearchQuery(q);
        if (q.trim().length > 0) setIsExploreOpen(false);
      }}
      searchPlaceholder="Search channels"
      navigate={navigate}
      onOpenEpg={watchPrefs.showEpgSchedule ? () => setIsEpgSidebarOpen(true) : undefined}
      initialSettingsOpen={routeState?.appSection === "settings"}
      settingsNonce={routeState?.sectionNonce}
      toolbarActions={toolbarActions}
      overlay={epgOverlay}
      isExploreActive={isExploreOpen}
      onSelectExplore={() => setIsExploreOpen(true)}
      onSelectLiveTv={() => setIsExploreOpen(false)}
      exploreContent={exploreContent}
    >
      <div className="space-y-5 sm:space-y-7 pb-10">
        {/* Video Player Section */}
        <motion.div
          variants={slideUpVariant}
          initial="hidden"
          animate="visible"
          custom={animIdx++}
          className="w-full rounded-[14px] overflow-hidden shadow-[0_8px_28px_rgba(0,0,0,0.18)]"
        >
          <VideoPlayer
            channel={currentChannel}
            onOpenCustomStreamModal={onOpenCustomStreamModal}
            isTheaterMode={isTheaterMode}
            onToggleTheaterMode={() => setIsTheaterMode((prev) => !prev)}
            onNextChannel={handleNextChannel}
            onPrevChannel={handlePrevChannel}
            onRandomChannel={handleRandomChannel}
            onOpenEpg={
              watchPrefs.showEpgSchedule ? () => setIsEpgSidebarOpen((prev) => !prev) : undefined
            }
          />
        </motion.div>

        {/* Channel Filter Tabs & Grids */}
        <motion.div
          variants={slideUpVariant}
          initial="hidden"
          animate="visible"
          custom={animIdx++}
          className="space-y-6"
        >
          {watchPrefs.showCategoryTabs && (
            <div
              id="livetv-category-tabs"
              className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar"
            >
              {categoryTabs.map((cat, idx) => {
                const isActive = selectedCategory === cat;
                return (
                  <button
                    key={cat}
                    id={cat === "All" ? "livetv-cat-btn-all" : `livetv-cat-btn-${idx}`}
                    type="button"
                    data-watch-plain-btn="true"
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-3.5 py-1.5 rounded-full text-[12px] font-medium whitespace-nowrap cursor-pointer border transition-colors ${
                      isActive
                        ? "bg-[#007aff] dark:bg-[#4cc2ff] text-white dark:text-black border-transparent"
                        : "bg-black/[0.04] dark:bg-white/[0.07] text-[#374151] dark:text-white/75 border-black/[0.06] dark:border-white/[0.08] hover:bg-black/[0.08] dark:hover:bg-white/[0.12]"
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          )}

          {filteredChannels.length === 0 ? (
            <div className="p-12 text-center rounded-[14px] bg-white dark:bg-white/[0.04] border border-black/[0.06] dark:border-white/[0.08] space-y-3">
              <Tv className="w-10 h-10 mx-auto opacity-35" />
              <p className="text-[14px] font-semibold">No channels found</p>
              <p className="text-[12px] opacity-55">
                {query
                  ? `No television channels matching "${query}".`
                  : "Try selecting a different category."}
              </p>
              {query && (
                <button
                  type="button"
                  data-watch-plain-btn="true"
                  onClick={() => setSearchQuery("")}
                  className="px-4 py-1.5 rounded-full text-[12px] font-semibold bg-[#007aff] dark:bg-[#4cc2ff] text-white dark:text-black border-0 cursor-pointer"
                >
                  Clear Search
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-7">
              {groupedCategories.map((group, groupIdx) => (
                <SequentialSection
                  key={group.category}
                  order={groupIdx}
                  enabled={settings.loadPagesSequentially}
                >
                  <section className="space-y-3">
                    <div className="livetv-category-divider flex items-center justify-between border-b border-black/[0.06] dark:border-white/[0.08] pb-2">
                      <div className="flex items-center gap-2">
                        <CategoryIcon className="w-5 h-5 shrink-0" />
                        <h3 className="text-[14px] font-semibold tracking-tight">
                          {group.category}
                        </h3>
                        {watchPrefs.showChannelBadges && (
                          <span className="text-[11px] font-medium opacity-50 tabular-nums">
                            {group.channels.length}
                          </span>
                        )}
                      </div>
                    </div>

                    <div
                      className={
                        watchPrefs.compactGrid
                          ? "grid grid-cols-4 md:grid-cols-8 gap-2 sm:gap-2.5"
                          : "grid grid-cols-3 md:grid-cols-6 gap-2.5 sm:gap-3.5"
                      }
                    >
                      {group.channels.map((ch) => {
                        const isSelected = ch.id === currentChannel.id;

                        return (
                          <div
                            key={ch.id}
                            id={`livetv-channel-card-${ch.id}`}
                            onContextMenu={(e) => {
                              e.preventDefault();
                              clearLongPress();
                              setContextMenu({ channel: ch, x: e.clientX, y: e.clientY });
                            }}
                            onTouchStart={(e) => handleTouchStart(ch, e)}
                            onTouchMove={clearLongPress}
                            onTouchEnd={clearLongPress}
                            onTouchCancel={clearLongPress}
                            onClick={() => {
                              if (longPressTriggered.current) {
                                longPressTriggered.current = false;
                                return;
                              }
                              handleSelectChannel(ch);
                            }}
                            className={`onair-card channel-card group relative w-full aspect-[136/78] rounded-[10px] transition-all cursor-pointer overflow-hidden flex items-center justify-center p-1.5 sm:p-2.5 select-none bg-white dark:bg-[#2c2c32] border shadow-xs ${
                              isSelected
                                ? "border-[#007aff] dark:border-[#4cc2ff] ring-2 ring-[#007aff]/30 dark:ring-[#4cc2ff]/35"
                                : "border-black/[0.07] dark:border-white/[0.09] hover:border-black/20 dark:hover:border-white/25"
                            }`}
                            title={ch.name}
                          >
                            <div className="w-full h-full flex items-center justify-center p-1 relative">
                              <img
                                src={ch.logo}
                                alt={ch.name}
                                loading="lazy"
                                decoding="async"
                                referrerPolicy="no-referrer"
                                className={`${
                                  ch.category === "Kênh địa phương" ||
                                  ch.category === "Kênh phát thanh" ||
                                  ch.category === "Kênh HTV"
                                    ? "max-h-[78%] max-w-[92%] scale-110"
                                    : ch.category === "Kênh VTV"
                                      ? "max-h-[56%] max-w-[80%]"
                                      : "max-h-[58%] max-w-[82%]"
                                } w-auto h-auto object-contain filter drop-shadow-sm select-none pointer-events-none transition-transform`}
                                onError={(e) => {
                                  (e.target as HTMLElement).style.display = "none";
                                }}
                              />
                              {watchPrefs.showChannelBadges && ch.channelNumber && (
                                <span className="absolute top-1 left-1.5 text-[9px] font-semibold tabular-nums text-black/45 dark:text-white/45 pointer-events-none">
                                  {String(ch.channelNumber).padStart(2, "0")}
                                </span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </section>
                </SequentialSection>
              ))}
            </div>
          )}
        </motion.div>
      </div>

      {/* Channel Context Menu */}
      <AnimatePresence>
        {contextMenu && (
          <WatchChannelContextMenu
            key={`${contextMenu.channel.id}-${contextMenu.x}-${contextMenu.y}`}
            x={contextMenu.x}
            y={contextMenu.y}
            channel={contextMenu.channel}
            onAction={handleContextAction}
            onClose={() => setContextMenu(null)}
          />
        )}
      </AnimatePresence>

      {/* Edit Channel URL Modal */}
      <EditChannelModal
        isOpen={!!editingChannel}
        channel={editingChannel}
        onSave={handleSaveEdit}
        onClose={() => setEditingChannel(null)}
      />

      {/* Add Custom Channel Modal */}
      <AddCustomChannelModal
        isOpen={isAddCustomModalOpen}
        existingCategories={distinctCategories}
        initialCategory={
          selectedCategory !== "All" ? selectedCategory : distinctCategories[0] || "Kênh tùy chỉnh"
        }
        onAdd={handleAddCustomChannel}
        onClose={() => setIsAddCustomModalOpen(false)}
      />
    </MacWatchShell>
  );
};
