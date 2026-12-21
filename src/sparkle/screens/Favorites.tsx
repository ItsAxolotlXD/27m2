import React, { useMemo, useState } from "react";
import { motion } from "motion/react";
import { Heart } from "@/sparkle/components/FluentRegularIcons";
import type { Channel } from "../types";
import { ChannelCard } from "../components/ChannelCard";
import { MacWatchShell } from "../components/MacWatchShell";
import { useFavorites } from "../hooks/useFavorites";
import { FluentDeleteIcon } from "../components/FluentIcons";
import { slideUpVariant } from "../utils/animations";
import { useAppPreferences } from "../services/appPreferences";

interface FavoritesProps {
  channels: Channel[];
  onSelectChannel: (channel: Channel) => void;
  navigate: (route: string, state?: unknown) => void;
  searchQuery?: string | undefined;
  onSearchChange?: ((query: string) => void) | undefined;
  routeState?: { appSection?: string; sectionNonce?: number } | undefined;
}

export const Favorites: React.FC<FavoritesProps> = ({
  channels,
  onSelectChannel,
  navigate,
  searchQuery: externalSearchQuery,
  onSearchChange: externalOnSearchChange,
  routeState,
}) => {
  const watchPrefs = useAppPreferences().watch;
  const { favoriteChannelIds, clearAllFavorites } = useFavorites();
  const [internalSearchQuery, setInternalSearchQuery] = useState<string>("");

  const searchQuery = externalSearchQuery !== undefined ? externalSearchQuery : internalSearchQuery;
  const setSearchQuery = externalOnSearchChange ?? setInternalSearchQuery;

  const query = searchQuery.trim().toLowerCase();
  const favoriteChannels = useMemo(
    () =>
      channels.filter((c) => {
        const isFav = favoriteChannelIds.includes(c.id);
        const matchesSearch =
          !query ||
          c.name.toLowerCase().includes(query) ||
          c.category.toLowerCase().includes(query);
        return isFav && matchesSearch;
      }),
    [channels, favoriteChannelIds, query],
  );

  const toolbarActions =
    favoriteChannels.length > 0 ? (
      <button
        type="button"
        data-watch-shiny-btn="true"
        onClick={() => {
          clearAllFavorites();
        }}
        className="relative h-[32px] px-3 rounded-full mac-watch-toolbar-pill flex items-center gap-1.5 text-[12px] font-medium cursor-pointer shrink-0"
      >
        <FluentDeleteIcon className="w-3.5 h-3.5" />
        <span className="hidden sm:inline">Clear All</span>
      </button>
    ) : undefined;

  let animIdx = 0;

  return (
    <MacWatchShell
      activeSection="favorites"
      title="Favorites"
      subtitle={`${favoriteChannels.length} saved`}
      totalChannels={channels.length}
      favoritesCount={favoriteChannelIds.length}
      searchQuery={searchQuery}
      onSearchChange={setSearchQuery}
      searchPlaceholder="Search favorites"
      navigate={navigate}
      initialSettingsOpen={routeState?.appSection === "settings"}
      settingsNonce={routeState?.sectionNonce}
      toolbarActions={toolbarActions}
    >
      <div className="pb-10">
        {favoriteChannels.length > 0 ? (
          <div
            className={
              watchPrefs.compactGrid
                ? "grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3"
                : "grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4"
            }
          >
            {favoriteChannels.map((channel) => (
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
          <motion.div
            variants={slideUpVariant}
            initial="hidden"
            animate="visible"
            custom={animIdx++}
            className="text-center py-16 px-8 rounded-[16px] bg-white dark:bg-white/[0.04] border border-black/[0.06] dark:border-white/[0.08]"
          >
            <div className="w-14 h-14 rounded-full bg-black/[0.05] dark:bg-white/[0.08] flex items-center justify-center opacity-50 mx-auto mb-4">
              <Heart className="w-7 h-7" />
            </div>
            <h3 className="text-[16px] font-semibold mb-1.5">No favorite channels yet</h3>
            <p className="text-[12.5px] opacity-55 max-w-md mx-auto mb-6">
              Click the heart icon on any television channel to save it to your quick access list.
            </p>
            <button
              type="button"
              data-watch-plain-btn="true"
              onClick={() => navigate("/live-tv")}
              className="px-5 py-2 rounded-full bg-[#007aff] dark:bg-[#4cc2ff] text-white dark:text-black text-[12.5px] font-semibold border-0 cursor-pointer hover:opacity-90 transition-opacity"
            >
              Explore Live TV
            </button>
          </motion.div>
        )}
      </div>
    </MacWatchShell>
  );
};
