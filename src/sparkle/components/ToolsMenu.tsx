// @ts-nocheck -- ported as-is from the original Sparkle project, which was not written for this strict TypeScript setup.
import React, { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  BookOpen,
  Sparkles,
  Search,
  Type,
  FileDown,
  Heart,
  ExternalLink,
  PlusCircle,
  UploadCloud,
  DownloadCloud,
  Minus,
  Plus,
  Check,
  Volume2,
  Wrench,
  FileText,
} from "@/sparkle/components/FluentRegularIcons";
import {
  FluentNotesIcon,
  FluentSearchIcon,
  FluentPhotosIcon,
  FluentGalleryIcon,
  FluentInkCanvasIcon,
  FluentScreenbugIcon,
  FluentVlcIcon,
  FluentPhotopeaIcon,
  FluentArrowUploadIcon,
  FluentCameraIcon,
  FluentHtmlWriterIcon,
  FluentNotepadIcon,
  FluentPcSettingsIcon,
  FluentFileExplorerIcon,
} from "./FluentIcons";
import { Channel, NewsArticle } from "../types";
import { useFavorites } from "../hooks/useFavorites";
import { useSettings } from "../hooks/useSettings";
import { useRevealEffect } from "../hooks/useRevealEffect";
import {
  contextMenuMotionProps,
  contextMenuUpMotionProps,
  flyoutPanelClassName,
  flyoutPanelStyle,
} from "./FlyoutDropdown";
import { parseM3UPlaylist, downloadPlaylistFile } from "../utils/m3uParser";

interface ToolsMenuProps {
  currentRoute: string;
  currentChannel?: Channel;
  channels: Channel[];
  isLightMode?: boolean;
  onNavigate: (route: string) => void;
  onOpenHelp: () => void;
  onOpenDiscord: () => void;
  onOpenFindWords: () => void;
  onOpenAddStream: () => void;
  onImportChannels: (newChannels: Channel[]) => void;
  fontSize: number;
  onChangeFontSize: (size: number) => void;
  onOpenOfficeTool?: (tool: string) => void;
  placement?: "top" | "bottom";
  isOpen?: boolean;
  onClose?: () => void;
  showTrigger?: boolean;
  className?: string;
}

export const ToolsMenu: React.FC<ToolsMenuProps> = ({
  currentRoute,
  currentChannel,
  channels,
  isLightMode,
  onNavigate,
  onOpenHelp,
  onOpenDiscord,
  onOpenFindWords,
  onOpenAddStream,
  onImportChannels,
  fontSize,
  onChangeFontSize,
  onOpenOfficeTool,
  placement = "top",
  isOpen: externalIsOpen,
  onClose,
  showTrigger = true,
  className,
}) => {
  const [internalOpen, setInternalOpen] = useState(false);
  const isControlled = externalIsOpen !== undefined;
  const isOpen = isControlled ? externalIsOpen : internalOpen;

  const setIsOpen = (next: boolean | ((prev: boolean) => boolean)) => {
    if (isControlled) {
      const nextVal = typeof next === "function" ? next(externalIsOpen!) : next;
      if (!nextVal && onClose) onClose();
    } else {
      setInternalOpen(next);
    }
  };

  const [copiedToast, setCopiedToast] = useState<string | null>(null);
  const [exportingDocx, setExportingDocx] = useState(false);
  const closeTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const revealProps = useRevealEffect();

  const isRelevant = true; // Always available on all pages

  const handleTriggerClick = () => {
    setIsOpen((prev) => !prev);
  };

  useEffect(() => {
    const handleToggleTools = () => {
      setIsOpen((prev) => !prev);
    };
    window.addEventListener("vone:toggle-tools", handleToggleTools);
    window.addEventListener("vplay:toggle-tools", handleToggleTools);
    return () => {
      window.removeEventListener("vone:toggle-tools", handleToggleTools);
      window.removeEventListener("vplay:toggle-tools", handleToggleTools);
    };
  }, []);

  const { isChannelFavorite, toggleFavoriteChannel } = useFavorites();
  const isFav = currentChannel ? isChannelFavorite(currentChannel.id) : false;

  const { settings } = useSettings();

  // Determine current active section & whether Tools is relevant for this page
  const isLiveTV =
    currentRoute.startsWith("/live-tv") ||
    currentRoute.startsWith("/channels") ||
    currentRoute.startsWith("/test");
  const isOther = !isLiveTV;

  const handleMouseEnter = () => {
    if (!isRelevant || !showTrigger) return;
    if (closeTimeoutRef.current) {
      clearTimeout(closeTimeoutRef.current);
      closeTimeoutRef.current = null;
    }
    setIsOpen(true);
  };

  const handleMouseLeave = () => {
    if (!isRelevant || !showTrigger) return;
    closeTimeoutRef.current = setTimeout(() => {
      setIsOpen(false);
    }, 200);
  };

  const showToast = (msg: string) => {
    setCopiedToast(msg);
    setTimeout(() => setCopiedToast(null), 2500);
  };

  // Handler for Export M3U8
  const handleExportM3U8 = () => {
    try {
      downloadPlaylistFile(channels, "v_one_playlist.m3u8");
      showToast(`Exported ${channels.length} channels to .m3u8!`);
    } catch (e) {
      console.error(e);
      showToast("Failed to export channels playlist.");
    }
    setIsOpen(false);
  };

  // Handler for Import M3U File
  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      if (!content) return;
      try {
        const parsed = parseM3UPlaylist(content);
        if (parsed.length === 0) {
          showToast("No valid channels found in file.");
          return;
        }
        const fullChannels: Channel[] = parsed.map((p, idx) => ({
          id: p.id || `m3u-file-${Date.now()}-${idx}`,
          name: p.name || `Channel ${idx + 1}`,
          shortName: p.name || `Channel ${idx + 1}`,
          slug: p.slug || `m3u-file-ch-${idx + 1}`,
          logo:
            p.logo ||
            "https://images.unsplash.com/photo-1594909122845-11baa439b7bf?w=200&auto=format&fit=crop&q=80",
          category: p.category || "Special",
          quality: p.quality || "HD",
          streamUrl: p.streamUrl || "",
          isLive: true,
          description: p.description || "Channel loaded from M3U file.",
          currentProgram: p.currentProgram || {
            title: p.name || "Live Broadcast",
            startTime: "00:00",
            endTime: "24:00",
            progress: 50,
            description: "Live broadcast.",
          },
        }));
        onImportChannels(fullChannels);
        showToast(`Loaded ${fullChannels.length} channels from file!`);
      } catch (err) {
        showToast("Failed to parse playlist file.");
      }
    };
    reader.readAsText(file);
    if (fileInputRef.current) fileInputRef.current.value = "";
    setIsOpen(false);
  };

  return (
    <div
      className={`relative pointer-events-auto cursor-default ${
        !isRelevant ? "opacity-30 pointer-events-none grayscale" : ""
      }`}
      onMouseEnter={showTrigger ? handleMouseEnter : undefined}
      onMouseLeave={showTrigger ? handleMouseLeave : undefined}
    >
      {/* Hidden M3U File Input */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".m3u,.m3u8,text/plain"
        className="hidden"
        onChange={handleFileInputChange}
      />

      {/* Tools Trigger Button with Tools icon (Fluent button style) */}
      {showTrigger && (
        <button
          id="btn-top-tools-menu"
          type="button"
          disabled={!isRelevant}
          onClick={handleTriggerClick}
          className={`fluent-reveal-item w-9 h-9 rounded-md flex items-center justify-center transition-colors cursor-default relative text-neutral-800 dark:text-neutral-200 hover:bg-black/5 dark:hover:bg-white/10 active:bg-black/10 dark:active:bg-white/5 ${
            isOpen ? "bg-black/10 dark:bg-white/10" : ""
          }`}
          title={isRelevant ? "Tools & Utilities (Sodium Tools)" : "No tools available"}
          aria-label="Sodium Tools Menu"
          aria-expanded={isOpen}
          {...revealProps}
        >
          <Settings2 className="w-5 h-5" aria-hidden="true" />
        </button>
      )}

      {/* Fluent Menu Flyout (Context Menu) - Unified Acrylic Blur & Fluent Design */}
      <AnimatePresence>
        {isOpen && isRelevant && (
          <div
            className={`${
              showTrigger
                ? placement === "bottom"
                  ? "absolute right-0 bottom-full mb-2"
                  : "absolute right-0 mt-1.5"
                : "relative"
            } z-50 pointer-events-auto`}
          >
            <motion.div
              id="vplay-tools-dropdown-card"
              {...(settings.reduceAllMotion || settings.animateContextualMenus === false
                ? {
                    initial: { opacity: 1 },
                    animate: { opacity: 1 },
                    exit: { opacity: 0, transition: { duration: 0 } },
                  }
                : settings.winUIDropdownMenus !== false
                  ? placement === "bottom"
                    ? contextMenuUpMotionProps
                    : contextMenuMotionProps
                  : {
                      initial: { opacity: 0, y: placement === "bottom" ? 14 : -14 },
                      animate: { opacity: 1, y: 0 },
                      exit: { opacity: 0, y: placement === "bottom" ? 10 : -10 },
                      transition: { duration: 0.32, ease: [0.16, 1, 0.3, 1] },
                    })}
              className={`w-[280px] max-w-[calc(100vw-24px)] select-none cursor-default overflow-hidden ${flyoutPanelClassName} ${className || ""}`}
              style={flyoutPanelStyle}
            >
              {/* Context Menu Header */}
              <div className="px-2.5 py-1.5 flex items-center justify-between border-b border-black/[0.08] dark:border-white/[0.08] mb-1">
                <div className="flex items-center gap-2">
                  <Wrench className="w-3.5 h-3.5 text-[#4cc2ff]" />
                  <span className="font-semibold text-xs tracking-tight text-[#1b1b1b] dark:text-[#f3f3f3]">
                    Tools & Utilities
                  </span>
                </div>
                <span className="text-[10px] font-medium px-1.5 py-0.5 rounded-[3px] bg-black/5 dark:bg-white/10 text-neutral-600 dark:text-neutral-400">
                  {isLiveTV ? "Live TV" : "System"}
                </span>
              </div>

              {/* Menu Items for HOME & OTHER PAGES */}
              {isOther && (
                <div className="space-y-0.5">
                  <button
                    id="tool-home-help"
                    type="button"
                    onClick={() => {
                      setIsOpen(false);
                      onOpenHelp();
                    }}
                    className="fluent-reveal-item w-full h-[34px] px-2.5 rounded-[4px] flex items-center justify-between text-[13px] font-normal transition-colors text-left cursor-default text-[#1b1b1b] dark:text-[#f3f3f3] hover:bg-black/5 dark:hover:bg-white/[0.08] active:bg-black/10 dark:active:bg-white/[0.05]"
                    {...revealProps}
                  >
                    <div className="flex items-center gap-2.5 truncate">
                      <BookOpen className="w-4 h-4 text-[#555555] dark:text-[#cccccc] shrink-0" />
                      <span className="truncate">Help & Shortcuts</span>
                    </div>
                    <span className="text-[10px] font-mono text-neutral-400 dark:text-neutral-500">
                      F1
                    </span>
                  </button>

                  <button
                    id="tool-home-discord"
                    type="button"
                    onClick={() => {
                      setIsOpen(false);
                      onOpenDiscord();
                    }}
                    className="fluent-reveal-item w-full h-[34px] px-2.5 rounded-[4px] flex items-center justify-between text-[13px] font-normal transition-colors text-left cursor-default text-[#1b1b1b] dark:text-[#f3f3f3] hover:bg-black/5 dark:hover:bg-white/[0.08] active:bg-black/10 dark:active:bg-white/[0.05]"
                    {...revealProps}
                  >
                    <div className="flex items-center gap-2.5 truncate">
                      <svg
                        className="w-4 h-4 fill-current text-[#5865F2] shrink-0"
                        viewBox="0 0 24 24"
                      >
                        <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994.021-.041.001-.09-.041-.106a13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.929 1.793 8.18 1.793 12.061 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.893.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.078.078 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.028zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z" />
                      </svg>
                      <span className="truncate">Discord Community</span>
                    </div>
                    <span className="text-[10px] px-1.5 py-0.5 rounded-[2px] bg-[#5865F2]/10 text-[#5865F2] font-medium">
                      Join
                    </span>
                  </button>

                  <div className="my-1 mx-1 h-[1px] bg-black/[0.08] dark:bg-white/[0.08]" />

                  <button
                    id="tool-home-add-stream"
                    type="button"
                    onClick={() => {
                      setIsOpen(false);
                      onOpenAddStream();
                    }}
                    className="fluent-reveal-item w-full h-[34px] px-2.5 rounded-[4px] flex items-center justify-between text-[13px] font-normal transition-colors text-left cursor-default text-[#1b1b1b] dark:text-[#f3f3f3] hover:bg-black/5 dark:hover:bg-white/[0.08] active:bg-black/10 dark:active:bg-white/[0.05]"
                    {...revealProps}
                  >
                    <div className="flex items-center gap-2.5 truncate">
                      <PlusCircle className="w-4 h-4 text-[#4cc2ff] shrink-0" />
                      <span className="truncate">Add Stream</span>
                    </div>
                    <span className="text-[10px] font-mono text-neutral-400 dark:text-neutral-500">
                      +URL
                    </span>
                  </button>

                  <button
                    id="tool-home-import-m3u"
                    type="button"
                    onClick={() => {
                      fileInputRef.current?.click();
                    }}
                    className="fluent-reveal-item w-full h-[34px] px-2.5 rounded-[4px] flex items-center justify-between text-[13px] font-normal transition-colors text-left cursor-default text-[#1b1b1b] dark:text-[#f3f3f3] hover:bg-black/5 dark:hover:bg-white/[0.08] active:bg-black/10 dark:active:bg-white/[0.05]"
                    {...revealProps}
                  >
                    <div className="flex items-center gap-2.5 truncate">
                      <FluentArrowUploadIcon className="w-4 h-4 text-[#555555] dark:text-[#cccccc] shrink-0" />
                      <span className="truncate">Import Playlist</span>
                    </div>
                    <span className="text-[10px] font-mono text-neutral-400 dark:text-neutral-500">
                      .m3u
                    </span>
                  </button>

                  <button
                    id="tool-home-export-m3u"
                    type="button"
                    onClick={handleExportM3U8}
                    className="fluent-reveal-item w-full h-[34px] px-2.5 rounded-[4px] flex items-center justify-between text-[13px] font-normal transition-colors text-left cursor-default text-[#1b1b1b] dark:text-[#f3f3f3] hover:bg-black/5 dark:hover:bg-white/[0.08] active:bg-black/10 dark:active:bg-white/[0.05]"
                    {...revealProps}
                  >
                    <div className="flex items-center gap-2.5 truncate">
                      <DownloadCloud className="w-4 h-4 text-[#555555] dark:text-[#cccccc] shrink-0" />
                      <span className="truncate">Export Playlist</span>
                    </div>
                    <span className="text-[10px] font-mono text-neutral-400 dark:text-neutral-500">
                      .m3u8
                    </span>
                  </button>
                </div>
              )}

              {/* Menu Items for LIVE TV */}
              {isLiveTV && (
                <div className="space-y-0.5">
                  {/* 1. Add / Remove Favorite */}
                  {currentChannel && (
                    <button
                      id="tool-tv-toggle-favorite"
                      type="button"
                      onClick={() => {
                        toggleFavoriteChannel(currentChannel.id);
                        showToast(
                          isFav
                            ? `Removed ${currentChannel.name} from favorites`
                            : `Added ${currentChannel.name} to favorites`,
                        );
                      }}
                      className="fluent-reveal-item w-full h-[34px] px-2.5 rounded-[4px] flex items-center justify-between text-[13px] font-normal transition-colors text-left cursor-default text-[#1b1b1b] dark:text-[#f3f3f3] hover:bg-black/5 dark:hover:bg-white/[0.08] active:bg-black/10 dark:active:bg-white/[0.05]"
                      {...revealProps}
                    >
                      <div className="flex items-center gap-2.5 truncate">
                        <Heart
                          className={`w-4 h-4 ${isFav ? "text-[#e81123] fill-current" : "text-[#555555] dark:text-[#cccccc]"}`}
                        />
                        <span className="truncate">
                          {isFav ? "Remove from Favorites" : "Add to Favorites"}
                        </span>
                      </div>
                      {isFav && <span className="text-[10px] text-[#e81123] font-medium">★</span>}
                    </button>
                  )}

                  {/* 2. Open Original Stream */}
                  {currentChannel && (
                    <button
                      id="tool-tv-open-stream"
                      type="button"
                      onClick={() => {
                        window.open(currentChannel.streamUrl, "_blank", "noopener,noreferrer");
                        setIsOpen(false);
                      }}
                      className="fluent-reveal-item w-full h-[34px] px-2.5 rounded-[4px] flex items-center justify-between text-[13px] font-normal transition-colors text-left cursor-default text-[#1b1b1b] dark:text-[#f3f3f3] hover:bg-black/5 dark:hover:bg-white/[0.08] active:bg-black/10 dark:active:bg-white/[0.05]"
                      {...revealProps}
                    >
                      <div className="flex items-center gap-2.5 truncate">
                        <ExternalLink className="w-4 h-4 text-[#555555] dark:text-[#cccccc] shrink-0" />
                        <span className="truncate">Open Source Stream</span>
                      </div>
                      <span className="text-[10px] font-mono text-neutral-400 dark:text-neutral-500">
                        M3U8
                      </span>
                    </button>
                  )}

                  <div className="my-1 mx-1 h-[1px] bg-black/[0.08] dark:bg-white/[0.08]" />

                  {/* 3. Add stream */}
                  <button
                    id="tool-tv-add-stream"
                    type="button"
                    onClick={() => {
                      setIsOpen(false);
                      onOpenAddStream();
                    }}
                    className="fluent-reveal-item w-full h-[34px] px-2.5 rounded-[4px] flex items-center justify-between text-[13px] font-normal transition-colors text-left cursor-default text-[#1b1b1b] dark:text-[#f3f3f3] hover:bg-black/5 dark:hover:bg-white/[0.08] active:bg-black/10 dark:active:bg-white/[0.05]"
                    {...revealProps}
                  >
                    <div className="flex items-center gap-2.5 truncate">
                      <PlusCircle className="w-4 h-4 text-[#4cc2ff] shrink-0" />
                      <span className="truncate">Add Channel</span>
                    </div>
                    <span className="text-[10px] font-mono text-neutral-400 dark:text-neutral-500">
                      +URL
                    </span>
                  </button>

                  {/* 4. Import m3u/m3u8 */}
                  <button
                    id="tool-tv-import-m3u"
                    type="button"
                    onClick={() => {
                      fileInputRef.current?.click();
                    }}
                    className="fluent-reveal-item w-full h-[34px] px-2.5 rounded-[4px] flex items-center justify-between text-[13px] font-normal transition-colors text-left cursor-default text-[#1b1b1b] dark:text-[#f3f3f3] hover:bg-black/5 dark:hover:bg-white/[0.08] active:bg-black/10 dark:active:bg-white/[0.05]"
                    {...revealProps}
                  >
                    <div className="flex items-center gap-2.5 truncate">
                      <FluentArrowUploadIcon className="w-4 h-4 text-[#555555] dark:text-[#cccccc] shrink-0" />
                      <span className="truncate">Import Playlist (.m3u)</span>
                    </div>
                    <span className="text-[10px] font-mono text-neutral-400 dark:text-neutral-500">
                      Import
                    </span>
                  </button>

                  {/* 5. Export m3u/m3u8 */}
                  <button
                    id="tool-tv-export-m3u"
                    type="button"
                    onClick={handleExportM3U8}
                    className="fluent-reveal-item w-full h-[34px] px-2.5 rounded-[4px] flex items-center justify-between text-[13px] font-normal transition-colors text-left cursor-default text-[#1b1b1b] dark:text-[#f3f3f3] hover:bg-black/5 dark:hover:bg-white/[0.08] active:bg-black/10 dark:active:bg-white/[0.05]"
                    {...revealProps}
                  >
                    <div className="flex items-center gap-2.5 truncate">
                      <DownloadCloud className="w-4 h-4 text-[#555555] dark:text-[#cccccc] shrink-0" />
                      <span className="truncate">Export Playlist (.m3u)</span>
                    </div>
                    <span className="text-[10px] font-mono text-neutral-400 dark:text-neutral-500">
                      Export
                    </span>
                  </button>
                </div>
              )}

              {/* Notes Tool Section */}
              <div className="my-1 mx-1 h-[1px] bg-black/[0.08] dark:bg-white/[0.08]" />

              <div className="px-2.5 py-0.5 text-[10px] font-semibold text-neutral-400 dark:text-neutral-500 uppercase tracking-wider flex items-center justify-between">
                <span>Ứng dụng</span>
                <span className="text-[9px] text-[#4cc2ff] font-semibold tracking-wide">
                  SODIUM
                </span>
              </div>

              <div className="space-y-0.5">
                {/* Photos (WinUI 3) */}
                <button
                  id="tool-photos"
                  type="button"
                  onClick={() => {
                    setIsOpen(false);
                    onNavigate("/photos");
                  }}
                  className="fluent-reveal-item w-full h-[34px] px-2.5 rounded-[4px] flex items-center justify-between text-[13px] font-normal transition-colors text-left cursor-default text-[#1b1b1b] dark:text-[#f3f3f3] hover:bg-black/5 dark:hover:bg-white/[0.08] active:bg-black/10 dark:active:bg-white/[0.05]"
                  {...revealProps}
                >
                  <div className="flex items-center gap-2.5 truncate">
                    <FluentPhotosIcon className="w-4 h-4 text-[#111827] dark:text-white shrink-0" />
                    <span className="truncate">Photos</span>
                  </div>
                  <span className="text-[10px] px-1.5 py-0.5 rounded-[2px] bg-black/5 dark:bg-white/10 text-neutral-600 dark:text-neutral-300 font-medium">
                    WinUI 3
                  </span>
                </button>

                {/* Draws */}
                <button
                  id="tool-draws"
                  type="button"
                  onClick={() => {
                    setIsOpen(false);
                    onNavigate("/draws");
                  }}
                  className="fluent-reveal-item w-full h-[34px] px-2.5 rounded-[4px] flex items-center justify-between text-[13px] font-normal transition-colors text-left cursor-default text-[#1b1b1b] dark:text-[#f3f3f3] hover:bg-black/5 dark:hover:bg-white/[0.08] active:bg-black/10 dark:active:bg-white/[0.05]"
                  {...revealProps}
                >
                  <div className="flex items-center gap-2.5 truncate">
                    <FluentInkCanvasIcon className="w-4 h-4 shrink-0" />
                    <span className="truncate">Ink Canvas</span>
                  </div>
                  <span className="text-[10px] px-1.5 py-0.5 rounded-[2px] bg-black/5 dark:bg-white/10 text-neutral-600 dark:text-neutral-300 font-medium">
                    Vẽ Paint
                  </span>
                </button>

                {/* Notes */}
                <button
                  id="tool-notes"
                  type="button"
                  onClick={() => {
                    setIsOpen(false);
                    onNavigate("/notes");
                  }}
                  className="fluent-reveal-item w-full h-[34px] px-2.5 rounded-[4px] flex items-center justify-between text-[13px] font-normal transition-colors text-left cursor-default text-[#1b1b1b] dark:text-[#f3f3f3] hover:bg-black/5 dark:hover:bg-white/[0.08] active:bg-black/10 dark:active:bg-white/[0.05]"
                  {...revealProps}
                >
                  <div className="flex items-center gap-2.5 truncate">
                    <FluentNotesIcon className="w-4 h-4 text-[#111827] dark:text-white shrink-0" />
                    <span className="truncate">Notes</span>
                  </div>
                  <span className="text-[10px] px-1.5 py-0.5 rounded-[2px] bg-black/5 dark:bg-white/10 text-neutral-600 dark:text-neutral-300 font-medium">
                    Ghi chú
                  </span>
                </button>

                {/* Screenbox */}
                <button
                  id="tool-screenbox"
                  type="button"
                  onClick={() => {
                    setIsOpen(false);
                    onNavigate("/screenbox");
                  }}
                  className="fluent-reveal-item w-full h-[34px] px-2.5 rounded-[4px] flex items-center justify-between text-[13px] font-normal transition-colors text-left cursor-default text-[#1b1b1b] dark:text-[#f3f3f3] hover:bg-black/5 dark:hover:bg-white/[0.08] active:bg-black/10 dark:active:bg-white/[0.05]"
                  {...revealProps}
                >
                  <div className="flex items-center gap-2.5 truncate">
                    <FluentScreenbugIcon className="w-4 h-4 shrink-0" />
                    <span className="truncate">Screenbox</span>
                  </div>
                  <span className="text-[10px] px-1.5 py-0.5 rounded-[2px] bg-black/5 dark:bg-white/10 text-neutral-600 dark:text-neutral-300 font-medium">
                    Media player
                  </span>
                </button>

                {/* Camera */}
                <button
                  id="tool-camera"
                  type="button"
                  onClick={() => {
                    setIsOpen(false);
                    onNavigate("/camera");
                  }}
                  className="fluent-reveal-item w-full h-[34px] px-2.5 rounded-[4px] flex items-center justify-between text-[13px] font-normal transition-colors text-left cursor-default text-[#1b1b1b] dark:text-[#f3f3f3] hover:bg-black/5 dark:hover:bg-white/[0.08] active:bg-black/10 dark:active:bg-white/[0.05]"
                  {...revealProps}
                >
                  <div className="flex items-center gap-2.5 truncate">
                    <FluentCameraIcon className="w-4 h-4 shrink-0 text-black dark:text-white" />
                    <span className="truncate">Camera</span>
                  </div>
                  <span className="text-[10px] px-1.5 py-0.5 rounded-[2px] bg-black/5 dark:bg-white/10 text-neutral-600 dark:text-neutral-300 font-medium">
                    Insider
                  </span>
                </button>

                {/* Photopea Web Tool */}
                <button
                  id="tool-photopea"
                  type="button"
                  onClick={() => {
                    setIsOpen(false);
                    onNavigate("/photopea");
                  }}
                  className="fluent-reveal-item w-full h-[34px] px-2.5 rounded-[4px] flex items-center justify-between text-[13px] font-normal transition-colors text-left cursor-default text-[#1b1b1b] dark:text-[#f3f3f3] hover:bg-black/5 dark:hover:bg-white/[0.08] active:bg-black/10 dark:active:bg-white/[0.05]"
                  {...revealProps}
                >
                  <div className="flex items-center gap-2.5 truncate">
                    <FluentPhotopeaIcon className="w-4 h-4 shrink-0" />
                    <span className="truncate">Photopea</span>
                  </div>
                  <span className="text-[10px] px-1.5 py-0.5 rounded-[2px] bg-black/5 dark:bg-white/10 text-neutral-600 dark:text-neutral-300 font-medium">
                    Photo editor
                  </span>
                </button>

                {/* Flow Explorer */}
                <button
                  id="tool-file-explorer"
                  type="button"
                  onClick={() => {
                    setIsOpen(false);
                    onNavigate("/file-explorer");
                  }}
                  className="fluent-reveal-item w-full h-[34px] px-2.5 rounded-[4px] flex items-center justify-between text-[13px] font-normal transition-colors text-left cursor-default text-[#1b1b1b] dark:text-[#f3f3f3] hover:bg-black/5 dark:hover:bg-white/[0.08] active:bg-black/10 dark:active:bg-white/[0.05]"
                  {...revealProps}
                >
                  <div className="flex items-center gap-2.5 truncate">
                    <FluentFileExplorerIcon className="w-4 h-4 shrink-0 text-[#111827] dark:text-white" />
                    <span className="truncate">Flow Explorer</span>
                  </div>
                  <span className="text-[10px] px-1.5 py-0.5 rounded-[2px] bg-black/5 dark:bg-white/10 text-neutral-600 dark:text-neutral-300 font-medium">
                    WinUI 3
                  </span>
                </button>

                {/* Slateboard */}
                <button
                  id="tool-notepad"
                  type="button"
                  onClick={() => {
                    setIsOpen(false);
                    onNavigate("/notepad");
                  }}
                  className="fluent-reveal-item w-full h-[34px] px-2.5 rounded-[4px] flex items-center justify-between text-[13px] font-normal transition-colors text-left cursor-default text-[#1b1b1b] dark:text-[#f3f3f3] hover:bg-black/5 dark:hover:bg-white/[0.08] active:bg-black/10 dark:active:bg-white/[0.05]"
                  {...revealProps}
                >
                  <div className="flex items-center gap-2.5 truncate">
                    <FluentNotepadIcon className="w-4 h-4 shrink-0 text-[#111827] dark:text-white" />
                    <span className="truncate">Slateboard</span>
                  </div>
                  <span className="text-[10px] px-1.5 py-0.5 rounded-[2px] bg-black/5 dark:bg-white/10 text-neutral-600 dark:text-neutral-300 font-medium">
                    WinUI 3
                  </span>
                </button>

                {/* HTML Writer */}
                <button
                  id="tool-html-writer"
                  type="button"
                  onClick={() => {
                    setIsOpen(false);
                    onNavigate("/html-writer");
                  }}
                  className="fluent-reveal-item w-full h-[34px] px-2.5 rounded-[4px] flex items-center justify-between text-[13px] font-normal transition-colors text-left cursor-default text-[#1b1b1b] dark:text-[#f3f3f3] hover:bg-black/5 dark:hover:bg-white/[0.08] active:bg-black/10 dark:active:bg-white/[0.05]"
                  {...revealProps}
                >
                  <div className="flex items-center gap-2.5 truncate">
                    <FluentHtmlWriterIcon className="w-4 h-4 shrink-0 text-[#111827] dark:text-white" />
                    <span className="truncate">HTML Writer</span>
                  </div>
                  <span className="text-[10px] px-1.5 py-0.5 rounded-[2px] bg-black/5 dark:bg-white/10 text-neutral-600 dark:text-neutral-300 font-medium">
                    WinUI 3
                  </span>
                </button>

                {/* Preferences */}
                <button
                  id="tool-pc-settings"
                  type="button"
                  onClick={() => {
                    setIsOpen(false);
                    onNavigate("/project-odion");
                  }}
                  className="fluent-reveal-item w-full h-[34px] px-2.5 rounded-[4px] flex items-center justify-between text-[13px] font-normal transition-colors text-left cursor-default text-[#1b1b1b] dark:text-[#f3f3f3] hover:bg-black/5 dark:hover:bg-white/[0.08] active:bg-black/10 dark:active:bg-white/[0.05]"
                  {...revealProps}
                >
                  <div className="flex items-center gap-2.5 truncate">
                    <FluentPcSettingsIcon className="w-4 h-4 shrink-0 text-[#111827] dark:text-white" />
                    <span className="truncate">Preferences</span>
                  </div>
                  <span className="text-[10px] px-1.5 py-0.5 rounded-[2px] bg-black/5 dark:bg-white/10 text-neutral-600 dark:text-neutral-300 font-medium">
                    System
                  </span>
                </button>
              </div>

              {/* Quick feedback toast inside flyout */}
              {copiedToast && (
                <div className="mt-1.5 p-1.5 rounded-[4px] bg-[#4cc2ff]/15 border border-[#4cc2ff]/30 text-center text-xs font-medium text-[#4cc2ff] flex items-center justify-center gap-1.5">
                  <Check className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{copiedToast}</span>
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
