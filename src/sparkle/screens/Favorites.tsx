// @ts-nocheck -- ported as-is from the original Sparkle project, which was not written for this strict TypeScript setup.
import React from "react";
import { Tv, Heart } from "@/sparkle/components/FluentRegularIcons";
import { Channel } from "../types";
import { ChannelCard } from "../components/ChannelCard";
import { CategoryIcon } from "../components/CategoryIcon";
import { useFavorites } from "../hooks/useFavorites";
import { FluentDeleteIcon } from "../components/FluentIcons";
import { motion } from "motion/react";
import { slideUpVariant } from "../utils/animations";
import { WatchSettingsView } from "../components/WatchSettingsView";
import { useAppPreferences } from "../services/appPreferences";

interface FavoritesProps {
  channels: Channel[];
  onSelectChannel: (channel: Channel) => void;
  navigate: (route: string) => void;
  searchQuery?: string;
  onSearchChange?: (query: string) => void;
  routeState?: { appSection?: string; sectionNonce?: number };
}

export const Favorites: React.FC<FavoritesProps> = ({
  channels,
  onSelectChannel,
  navigate,
  searchQuery,
  routeState,
}) => {
  const watchPrefs = useAppPreferences().watch;
  const { favoriteChannelIds, clearAllFavorites } = useFavorites();

  const query = (searchQuery || "").trim().toLowerCase();
  const favoriteChannels = channels.filter((c) => {
    const isFav = favoriteChannelIds.includes(c.id);
    const matchesSearch =
      !query || c.name.toLowerCase().includes(query) || c.category.toLowerCase().includes(query);
    return isFav && matchesSearch;
  });

  if (routeState?.appSection === "settings") {
    return <WatchSettingsView navigate={navigate} />;
  }

  let animIdx = 0;

  return (
    <div className="space-y-8 pb-16">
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
            <span>Saved Content</span>
          </div>
          <h1 className="text-3xl font-bold font-square text-[#111827] dark:text-white tracking-tight">
            Favorites
          </h1>
          <p className="text-xs sm:text-sm text-[#6B7280] dark:text-[#9CA3AF] mt-1">
            All television channels you have favorited for quick access.
          </p>
        </div>

        {favoriteChannels.length > 0 && (
          <button
            onClick={() => {
              if (window.confirm("Are you sure you want to clear all favorites?")) {
                clearAllFavorites();
              }
            }}
            className="flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#F3F4F6] hover:bg-red-50 text-[#6B7280] hover:text-red-600 border border-[#E5E7EB] dark:bg-[#27121d] dark:hover:bg-[#FF2020]/20 dark:text-[#A1A1AA] dark:hover:text-[#FF4D4D] dark:border-white/10 text-xs font-semibold transition-colors shrink-0 cursor-pointer"
          >
            <FluentDeleteIcon className="w-3.5 h-3.5" />
            <span>Clear All</span>
          </button>
        )}
      </motion.div>

      {/* Channel Count Label */}
      <motion.div
        variants={slideUpVariant}
        initial="hidden"
        animate="visible"
        custom={animIdx++}
        className="inline-flex items-center gap-2 py-1.5 px-3.5 rounded-full bg-black/[0.04] dark:bg-white/[0.06] border border-black/10 dark:border-white/10 text-xs font-semibold text-[#111827] dark:text-white"
      >
        <Tv className="w-3.5 h-3.5 text-[#4cc2ff]" />
        <span>Favorite Channels ({favoriteChannels.length})</span>
      </motion.div>

      {/* Channels List */}
      <div>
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
            className="text-center py-16 p-8 rounded-[30px] bg-white dark:bg-[#38383d] border border-[#e5e5e5] dark:border-[#2D2D35]"
          >
            <div className="w-16 h-16 rounded-full bg-black/5 dark:bg-[#28282d] flex items-center justify-center text-[#A1A1AA] mx-auto mb-4">
              <Heart className="w-8 h-8" />
            </div>
            <h3 className="text-lg font-bold text-[#111827] dark:text-white mb-2">
              No favorite channels yet
            </h3>
            <p className="text-xs text-[#9CA3AF] max-w-md mx-auto mb-6">
              Click the heart icon on any television channel to save it to your quick access list.
            </p>
            <button
              onClick={() => navigate("/live-tv")}
              className="px-6 py-2.5 rounded-full bg-gradient-purple-active text-white text-xs font-bold shadow-lg glow-purple"
            >
              Explore Live TV
            </button>
          </motion.div>
        )}
      </div>
    </div>
  );
};
