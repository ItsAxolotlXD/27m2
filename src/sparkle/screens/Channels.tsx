// @ts-nocheck -- ported as-is from the original Sparkle project, which was not written for this strict TypeScript setup.
import React, { useContext, useState } from "react";
import { Channel } from "../types";
import { ChannelCard } from "../components/ChannelCard";
import { CategoryIcon } from "../components/CategoryIcon";
import { DiscontinuedBanner } from "../components/DiscontinuedBanner";
import {
  Tag,
  Radio,
  Filter,
  Tv,
  CheckCircle2,
  Sparkles,
  Satellite,
  X,
} from "@/sparkle/components/FluentRegularIcons";
import { FluentSearchIcon } from "../components/FluentIcons";
import { SequentialSection } from "../components/SequentialSection";
import { useSettings } from "../hooks/useSettings";
import { motion } from "motion/react";
import { slideUpVariant } from "../utils/animations";
import { WatchSettingsView } from "../components/WatchSettingsView";
import { useAppPreferences } from "../services/appPreferences";
import { WindowTitleBarPortalContext } from "../components/WindowFrame";

interface ChannelsProps {
  channels: Channel[];
  onSelectChannel: (channel: Channel) => void;
  navigate: (route: string) => void;
  onOpenCustomStreamModal: () => void;
  searchQuery?: string;
  onSearchChange?: (query: string) => void;
  routeState?: { appSection?: string; sectionNonce?: number };
}

export const Channels: React.FC<ChannelsProps> = ({
  channels,
  onSelectChannel,
  navigate,
  onOpenCustomStreamModal,
  searchQuery: externalSearchQuery,
  onSearchChange: externalOnSearchChange,
  routeState,
}) => {
  const { settings } = useSettings();
  const { isInsideWindowFrame } = useContext(WindowTitleBarPortalContext);
  const watchPrefs = useAppPreferences().watch;
  const [selectedGroup, setSelectedGroup] = useState<string>("All");
  const [internalSearchQuery, setInternalSearchQuery] = useState<string>("");

  const searchQuery = externalSearchQuery !== undefined ? externalSearchQuery : internalSearchQuery;
  const setSearchQuery = externalOnSearchChange || setInternalSearchQuery;

  const distinctCategories = Array.from(new Set(channels.map((c) => c.category)));
  const groups = ["All", ...distinctCategories];

  const filteredChannels = channels.filter((c) => {
    const matchesGroup = selectedGroup === "All" || c.category === selectedGroup;
    const matchesSearch =
      c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.tags?.some((t) => t.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesGroup && matchesSearch;
  });

  if (routeState?.appSection === "settings") {
    return <WatchSettingsView navigate={navigate} />;
  }

  let animIdx = 0;

  return (
    <div className="space-y-6 sm:space-y-8 pb-16">
      {/* Support Ceased Banner */}
      <DiscontinuedBanner navigate={navigate} />

      {/* Header */}
      <motion.div
        variants={slideUpVariant}
        initial="hidden"
        animate="visible"
        custom={animIdx++}
        className="flex flex-col sm:flex-row sm:items-center justify-between gap-4"
      >
        <div>
          <div className="flex items-center gap-2.5 text-xs text-[#E6005A] font-bold font-square uppercase tracking-wider mb-1">
            <CategoryIcon className="w-6 h-6 sm:w-6.5 sm:h-6.5 shrink-0" />
            <span>Broadcasting Infrastructure Directory</span>
          </div>
          <h1 className="text-3xl font-bold font-['Segoe_UI',_sans-serif] text-black dark:text-white tracking-tight">
            Television Channels Directory
          </h1>
          <p className="text-xs sm:text-sm text-black dark:text-[#9CA3AF] mt-1">
            National essential broadcast networks, entertainment, news, regional and international
            channels.
          </p>
        </div>

        <button
          onClick={onOpenCustomStreamModal}
          className="flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-[#4cc2ff] hover:bg-[#6bd0ff] text-black text-xs font-bold shadow-md shrink-0 cursor-pointer"
        >
          <Sparkles className="w-4 h-4" />
          <span>Import M3U8 Stream</span>
        </button>
      </motion.div>

      {/* Filter and Search Bar */}
      {(watchPrefs.showCategoryTabs || !isInsideWindowFrame) && (
        <motion.div
          variants={slideUpVariant}
          initial="hidden"
          animate="visible"
          custom={animIdx++}
          className="p-3.5 sm:p-4 rounded-[8px] bg-white dark:bg-[#38383d] border border-black/10 dark:border-white/10 flex flex-col md:flex-row items-center justify-between gap-3 sm:gap-4 shadow-xs"
        >
          {/* Groups */}
          {watchPrefs.showCategoryTabs && (
            <div className="flex items-center gap-1.5 overflow-x-auto w-full md:w-auto pb-1 md:pb-0 no-scrollbar">
              {groups.map((grp) => (
                <button
                  key={grp}
                  onClick={() => setSelectedGroup(grp)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                    selectedGroup === grp
                      ? "bg-[#4cc2ff] text-black shadow-md"
                      : "bg-black/5 dark:bg-white/5 text-[#4B5563] hover:text-[#111827] hover:bg-black/10 dark:text-[#A1A1AA] dark:hover:text-white border border-black/10 dark:border-white/10"
                  }`}
                >
                  {grp}
                </button>
              ))}
            </div>
          )}

          {/* Search matching TopBar search box (moved to centered titlebar when inside WindowFrame) */}
          {!isInsideWindowFrame && (
            <div
              id="channels-search-box"
              className="app-search-box group relative w-full md:w-80 h-8 flex items-center px-2.5 gap-2 transition-colors rounded-[6px]"
            >
              <FluentSearchIcon className="w-3.5 h-3.5 text-neutral-500 dark:text-neutral-300 shrink-0 pointer-events-none select-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search in Channels"
                className="w-full !bg-transparent text-[12.5px] text-[#18181b] dark:text-white placeholder:text-neutral-500 dark:placeholder:text-neutral-400 !outline-none !border-none !border-b-0 !shadow-none py-0 pr-5"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  title="Clear search"
                  className="absolute right-1.5 text-neutral-500 dark:text-neutral-300 hover:text-[#18181b] dark:hover:text-white p-0.5 rounded hover:bg-black/10 dark:hover:bg-white/10 transition-colors cursor-pointer border-none bg-transparent"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          )}
        </motion.div>
      )}

      {/* Grid of channels */}
      {filteredChannels.length <= 16 || !settings.loadPagesSequentially ? (
        <div
          className={
            watchPrefs.compactGrid
              ? "grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3"
              : "grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4"
          }
        >
          {filteredChannels.map((channel) => (
            <motion.div
              key={channel.id}
              variants={slideUpVariant}
              initial="hidden"
              animate="visible"
              custom={animIdx++}
            >
              <ChannelCard
                channel={channel}
                onSelect={(ch) => {
                  onSelectChannel(ch);
                  navigate(`/live-tv?channel=${ch.slug}`);
                }}
              />
            </motion.div>
          ))}
        </div>
      ) : (
        <div className="space-y-4">
          {/* Initial Section 0 (First 16 channels) */}
          <SequentialSection order={0} enabled={settings.loadPagesSequentially}>
            <div
              className={
                watchPrefs.compactGrid
                  ? "grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3"
                  : "grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4"
              }
            >
              {filteredChannels.slice(0, 16).map((channel) => (
                <motion.div
                  key={channel.id}
                  variants={slideUpVariant}
                  initial="hidden"
                  animate="visible"
                  custom={animIdx++}
                >
                  <ChannelCard
                    channel={channel}
                    onSelect={(ch) => {
                      onSelectChannel(ch);
                      navigate(`/live-tv?channel=${ch.slug}`);
                    }}
                  />
                </motion.div>
              ))}
            </div>
          </SequentialSection>

          {/* Section 1 (Next 16 channels) */}
          {filteredChannels.length > 16 && (
            <SequentialSection order={1} enabled={settings.loadPagesSequentially}>
              <div
                className={
                  watchPrefs.compactGrid
                    ? "grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3"
                    : "grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4"
                }
              >
                {filteredChannels.slice(16, 32).map((channel) => (
                  <motion.div
                    key={channel.id}
                    variants={slideUpVariant}
                    initial="hidden"
                    animate="visible"
                    custom={animIdx++}
                  >
                    <ChannelCard
                      channel={channel}
                      onSelect={(ch) => {
                        onSelectChannel(ch);
                        navigate(`/live-tv?channel=${ch.slug}`);
                      }}
                    />
                  </motion.div>
                ))}
              </div>
            </SequentialSection>
          )}

          {/* Section 2 (Remaining channels) */}
          {filteredChannels.length > 32 && (
            <SequentialSection order={2} enabled={settings.loadPagesSequentially}>
              <div
                className={
                  watchPrefs.compactGrid
                    ? "grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3"
                    : "grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4"
                }
              >
                {filteredChannels.slice(32).map((channel) => (
                  <motion.div
                    key={channel.id}
                    variants={slideUpVariant}
                    initial="hidden"
                    animate="visible"
                    custom={animIdx++}
                  >
                    <ChannelCard
                      channel={channel}
                      onSelect={(ch) => {
                        onSelectChannel(ch);
                        navigate(`/live-tv?channel=${ch.slug}`);
                      }}
                    />
                  </motion.div>
                ))}
              </div>
            </SequentialSection>
          )}
        </div>
      )}
    </div>
  );
};
