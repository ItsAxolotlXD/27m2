import React, { useMemo, useState } from "react";
import { motion } from "motion/react";
import { Sparkles, Tv } from "@/sparkle/components/FluentRegularIcons";
import type { Channel } from "../types";
import { ChannelCard } from "../components/ChannelCard";
import { DiscontinuedBanner } from "../components/DiscontinuedBanner";
import { MacWatchShell } from "../components/MacWatchShell";
import { SequentialSection } from "../components/SequentialSection";
import { useSettings } from "../hooks/useSettings";
import { useFavorites } from "../hooks/useFavorites";
import { slideUpVariant } from "../utils/animations";
import { useAppPreferences } from "../services/appPreferences";

interface ChannelsProps {
  channels: Channel[];
  onSelectChannel: (channel: Channel) => void;
  navigate: (route: string, state?: unknown) => void;
  onOpenCustomStreamModal: () => void;
  searchQuery?: string | undefined;
  onSearchChange?: ((query: string) => void) | undefined;
  routeState?: { appSection?: string; sectionNonce?: number } | undefined;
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
  const { favoriteChannelIds } = useFavorites();
  const watchPrefs = useAppPreferences().watch;

  const [selectedGroup, setSelectedGroup] = useState<string>("All");
  const [internalSearchQuery, setInternalSearchQuery] = useState<string>("");

  const searchQuery = externalSearchQuery !== undefined ? externalSearchQuery : internalSearchQuery;
  const setSearchQuery = externalOnSearchChange ?? setInternalSearchQuery;

  const groups = useMemo(
    () => ["All", ...Array.from(new Set(channels.map((c) => c.category)))],
    [channels],
  );

  const query = searchQuery.trim().toLowerCase();
  const filteredChannels = useMemo(
    () =>
      channels.filter((c) => {
        const matchesGroup = selectedGroup === "All" || c.category === selectedGroup;
        const matchesSearch =
          !query ||
          c.name.toLowerCase().includes(query) ||
          c.category.toLowerCase().includes(query) ||
          (c.tags?.some((t) => t.toLowerCase().includes(query)) ?? false);
        return matchesGroup && matchesSearch;
      }),
    [channels, selectedGroup, query],
  );

  const gridClass = watchPrefs.compactGrid
    ? "grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3"
    : "grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4";

  const toolbarActions = (
    <button
      type="button"
      data-watch-shiny-btn="true"
      onClick={onOpenCustomStreamModal}
      className="relative h-[32px] px-3 rounded-full mac-watch-toolbar-pill flex items-center gap-1.5 text-[12px] font-medium cursor-pointer shrink-0"
    >
      <Sparkles className="w-[14px] h-[14px]" />
      <span className="hidden sm:inline">Import M3U8</span>
    </button>
  );

  let animIdx = 0;

  return (
    <MacWatchShell
      activeSection="channels"
      title="Channels"
      subtitle={`${filteredChannels.length} available`}
      totalChannels={channels.length}
      favoritesCount={favoriteChannelIds.length}
      categories={groups}
      selectedCategory={selectedGroup}
      onSelectCategory={setSelectedGroup}
      searchQuery={searchQuery}
      onSearchChange={setSearchQuery}
      searchPlaceholder="Search channels"
      navigate={navigate}
      initialSettingsOpen={routeState?.appSection === "settings"}
      settingsNonce={routeState?.sectionNonce}
      toolbarActions={toolbarActions}
    >
      <div className="space-y-5 pb-10">
        <DiscontinuedBanner navigate={navigate} />

        {watchPrefs.showCategoryTabs && (
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
            {groups.map((grp) => {
              const isActive = selectedGroup === grp;
              return (
                <button
                  key={grp}
                  type="button"
                  data-watch-plain-btn="true"
                  onClick={() => setSelectedGroup(grp)}
                  className={`px-3.5 py-1.5 rounded-full text-[12px] font-medium whitespace-nowrap cursor-pointer border transition-colors ${
                    isActive
                      ? "bg-[#007aff] dark:bg-[#4cc2ff] text-white dark:text-black border-transparent"
                      : "bg-black/[0.04] dark:bg-white/[0.07] text-[#374151] dark:text-white/75 border-black/[0.06] dark:border-white/[0.08] hover:bg-black/[0.08] dark:hover:bg-white/[0.12]"
                  }`}
                >
                  {grp}
                </button>
              );
            })}
          </div>
        )}

        {filteredChannels.length === 0 ? (
          <div className="p-12 text-center rounded-[14px] bg-white dark:bg-white/[0.04] border border-black/[0.06] dark:border-white/[0.08] space-y-2">
            <Tv className="w-10 h-10 mx-auto opacity-35" />
            <p className="text-[14px] font-semibold">No channels found</p>
            <p className="text-[12px] opacity-55">Try a different search keyword or category.</p>
          </div>
        ) : filteredChannels.length <= 16 || !settings.loadPagesSequentially ? (
          <div className={gridClass}>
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
            <SequentialSection order={0} enabled={settings.loadPagesSequentially}>
              <div className={gridClass}>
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

            {filteredChannels.length > 16 && (
              <SequentialSection order={1} enabled={settings.loadPagesSequentially}>
                <div className={gridClass}>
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

            {filteredChannels.length > 32 && (
              <SequentialSection order={2} enabled={settings.loadPagesSequentially}>
                <div className={gridClass}>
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
    </MacWatchShell>
  );
};
