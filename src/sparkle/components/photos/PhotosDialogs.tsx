import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  Check,
  Cloud,
  Download,
  Folder,
  FolderPlus,
  HardDrive,
  Image as ImageIcon,
  Monitor,
  Plus,
  RotateCcw,
  Trash2,
  Upload,
  Users,
  X,
} from "@/sparkle/components/FluentRegularIcons";
import { modalBackdropVariants, modalDialogVariants } from "../../utils/animations";
import {
  formatStorageBytes,
  type PhotoAlbum,
  type PhotoFolder,
} from "../../services/photosStorage";
import { WinUISelect } from "../WinUISelect";

export interface PhotosPreferences {
  themeOverride: "system" | "dark" | "light";
  layoutMode: "justified" | "square";
  density: "compact" | "comfortable" | "large";
  showBadges: boolean;
  autoPlayVideos: boolean;
}

export const PHOTOS_PREFS_KEY = "sodium_winui_photos_prefs_v1";

export const DEFAULT_PHOTOS_PREFS: PhotosPreferences = {
  themeOverride: "system",
  layoutMode: "justified",
  density: "comfortable",
  showBadges: true,
  autoPlayVideos: true,
};

export function loadPhotosPreferences(): PhotosPreferences {
  try {
    const raw = localStorage.getItem(PHOTOS_PREFS_KEY);
    if (!raw) return { ...DEFAULT_PHOTOS_PREFS };
    const parsed = JSON.parse(raw) as Partial<PhotosPreferences>;
    return {
      themeOverride:
        parsed.themeOverride === "dark" ||
        parsed.themeOverride === "light" ||
        parsed.themeOverride === "system"
          ? parsed.themeOverride
          : "system",
      layoutMode: parsed.layoutMode === "square" ? "square" : "justified",
      density:
        parsed.density === "compact" || parsed.density === "large" ? parsed.density : "comfortable",
      showBadges: parsed.showBadges !== false,
      autoPlayVideos: parsed.autoPlayVideos !== false,
    };
  } catch {
    return { ...DEFAULT_PHOTOS_PREFS };
  }
}

export function savePhotosPreferences(prefs: PhotosPreferences): void {
  try {
    localStorage.setItem(PHOTOS_PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage errors
  }
}

interface PhotosPromptDialogProps {
  open: boolean;
  title: string;
  subtitle?: string;
  initialValue?: string;
  placeholder?: string;
  confirmLabel?: string;
  onCancel: () => void;
  onConfirm: (value: string) => void;
}

export const PhotosPromptDialog: React.FC<PhotosPromptDialogProps> = ({
  open,
  title,
  subtitle,
  initialValue = "",
  placeholder = "Enter name...",
  confirmLabel = "Save",
  onCancel,
  onConfirm,
}) => {
  const [value, setValue] = useState(initialValue);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setValue(initialValue);
      setTimeout(() => {
        inputRef.current?.focus();
        inputRef.current?.select();
      }, 40);
    }
  }, [open, initialValue]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = value.trim();
    if (!trimmed) return;
    onConfirm(trimmed);
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          variants={modalBackdropVariants}
          initial="initial"
          animate="animate"
          exit="exit"
          onClick={onCancel}
          className="fixed inset-0 z-[10060] bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4"
        >
          <motion.div
            variants={modalDialogVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[390px] rounded-[10px] bg-white/95 dark:bg-[#24272c]/95 backdrop-blur-2xl border border-black/10 dark:border-white/[0.1] shadow-2xl overflow-hidden text-[#18181b] dark:text-[#f3f3f3]"
          >
            <form onSubmit={submit} className="p-5 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-[15px] font-semibold leading-tight">{title}</h3>
                  {subtitle && (
                    <p className="text-[12px] text-neutral-500 dark:text-neutral-400 mt-1">
                      {subtitle}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={onCancel}
                  className="p-1.5 rounded-[5px] hover:bg-black/5 dark:hover:bg-white/10 text-neutral-500 dark:text-neutral-300 cursor-pointer"
                  aria-label="Close"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <input
                ref={inputRef}
                type="text"
                value={value}
                onChange={(e) => setValue(e.target.value)}
                placeholder={placeholder}
                className="w-full h-9 px-3 rounded-[6px] text-[13px] bg-black/[0.04] dark:bg-black/30 border border-black/15 dark:border-white/15 border-b-2 focus:border-b-[#0067b8] dark:focus:border-b-[#4cc2ff] outline-none"
              />

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={onCancel}
                  className="h-8 px-4 rounded-[5px] text-[12.5px] font-medium bg-black/[0.05] hover:bg-black/[0.09] dark:bg-white/[0.08] dark:hover:bg-white/[0.13] transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!value.trim()}
                  className="h-8 px-4 rounded-[5px] text-[12.5px] font-semibold bg-[#0067b8] hover:bg-[#005aa0] dark:bg-[#4cc2ff] dark:hover:bg-[#38b6f7] text-white dark:text-[#0b1724] disabled:opacity-40 transition-colors cursor-pointer"
                >
                  {confirmLabel}
                </button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

interface MoveFolderDialogProps {
  open: boolean;
  folders: PhotoFolder[];
  itemCount: number;
  onClose: () => void;
  onSelectFolder: (folderId: string | null) => void;
  onCreateFolder: (name: string) => Promise<PhotoFolder>;
}

export const PhotosMoveFolderDialog: React.FC<MoveFolderDialogProps> = ({
  open,
  folders,
  itemCount,
  onClose,
  onSelectFolder,
  onCreateFolder,
}) => {
  const [newName, setNewName] = useState("");
  const [creating, setCreating] = useState(false);

  const renderFolderIcon = (iconType: PhotoFolder["iconType"]) => {
    switch (iconType) {
      case "desktop":
        return <Monitor className="w-4 h-4 text-[#0078d4] dark:text-[#4cc2ff]" />;
      case "downloads":
        return <Download className="w-4 h-4 text-emerald-500" />;
      case "icloud":
        return <Cloud className="w-4 h-4 text-sky-400" />;
      case "pictures":
        return <ImageIcon className="w-4 h-4 text-[#0078d4] dark:text-[#4cc2ff]" />;
      default:
        return <Folder className="w-4 h-4 text-amber-500" />;
    }
  };

  const handleCreate = async () => {
    const trimmed = newName.trim();
    if (!trimmed) return;
    setCreating(true);
    try {
      const folder = await onCreateFolder(trimmed);
      setNewName("");
      onSelectFolder(folder.id);
    } finally {
      setCreating(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          variants={modalBackdropVariants}
          initial="initial"
          animate="animate"
          exit="exit"
          onClick={onClose}
          className="fixed inset-0 z-[10060] bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4"
        >
          <motion.div
            variants={modalDialogVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[420px] rounded-[10px] bg-white/95 dark:bg-[#24272c]/95 backdrop-blur-2xl border border-black/10 dark:border-white/[0.1] shadow-2xl overflow-hidden text-[#18181b] dark:text-[#f3f3f3]"
          >
            <div className="px-5 py-4 border-b border-black/[0.06] dark:border-white/[0.08] flex items-center justify-between">
              <div>
                <h3 className="text-[15px] font-semibold">Move to folder</h3>
                <p className="text-[12px] text-neutral-500 dark:text-neutral-400">
                  Choose a folder for {itemCount} selected {itemCount === 1 ? "item" : "items"}
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="p-1.5 rounded-[5px] hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 max-h-[260px] overflow-y-auto space-y-1">
              <button
                type="button"
                onClick={() => onSelectFolder(null)}
                className="w-full px-3 py-2 rounded-[6px] flex items-center gap-2.5 text-[13px] hover:bg-black/5 dark:hover:bg-white/[0.08] text-left cursor-pointer"
              >
                <HardDrive className="w-4 h-4 text-neutral-500" />
                <span>All Photos (Unassigned)</span>
              </button>
              {folders.map((folder) => (
                <button
                  key={folder.id}
                  type="button"
                  onClick={() => onSelectFolder(folder.id)}
                  className="w-full px-3 py-2 rounded-[6px] flex items-center gap-2.5 text-[13px] hover:bg-black/5 dark:hover:bg-white/[0.08] text-left cursor-pointer"
                >
                  {renderFolderIcon(folder.iconType)}
                  <span className="truncate">{folder.name}</span>
                </button>
              ))}
            </div>

            <div className="px-4 py-3 border-t border-black/[0.06] dark:border-white/[0.08] bg-black/[0.02] dark:bg-white/[0.02] flex items-center gap-2">
              <input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    void handleCreate();
                  }
                }}
                placeholder="New folder name..."
                className="flex-1 h-8 px-2.5 rounded-[5px] text-[12.5px] bg-white dark:bg-black/30 border border-black/15 dark:border-white/15 outline-none"
              />
              <button
                type="button"
                disabled={!newName.trim() || creating}
                onClick={() => void handleCreate()}
                className="h-8 px-3 rounded-[5px] text-[12px] font-medium bg-[#0067b8] dark:bg-[#4cc2ff] text-white dark:text-[#0b1724] disabled:opacity-40 flex items-center gap-1.5 cursor-pointer"
              >
                <FolderPlus className="w-3.5 h-3.5" />
                <span>Create & Move</span>
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

interface AddAlbumDialogProps {
  open: boolean;
  albums: PhotoAlbum[];
  itemCount: number;
  onClose: () => void;
  onSelectAlbum: (albumId: string) => void;
  onCreateAlbum: (name: string, isShared: boolean) => Promise<PhotoAlbum>;
}

export const PhotosAddAlbumDialog: React.FC<AddAlbumDialogProps> = ({
  open,
  albums,
  itemCount,
  onClose,
  onSelectAlbum,
  onCreateAlbum,
}) => {
  const [newName, setNewName] = useState("");
  const [isShared, setIsShared] = useState(false);

  const handleCreate = async () => {
    const trimmed = newName.trim();
    if (!trimmed) return;
    const album = await onCreateAlbum(trimmed, isShared);
    setNewName("");
    onSelectAlbum(album.id);
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          variants={modalBackdropVariants}
          initial="initial"
          animate="animate"
          exit="exit"
          onClick={onClose}
          className="fixed inset-0 z-[10060] bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4"
        >
          <motion.div
            variants={modalDialogVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[420px] rounded-[10px] bg-white/95 dark:bg-[#24272c]/95 backdrop-blur-2xl border border-black/10 dark:border-white/[0.1] shadow-2xl overflow-hidden text-[#18181b] dark:text-[#f3f3f3]"
          >
            <div className="px-5 py-4 border-b border-black/[0.06] dark:border-white/[0.08] flex items-center justify-between">
              <div>
                <h3 className="text-[15px] font-semibold">Add to album</h3>
                <p className="text-[12px] text-neutral-500 dark:text-neutral-400">
                  Add {itemCount} {itemCount === 1 ? "item" : "items"} to an album
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="p-1.5 rounded-[5px] hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 max-h-[240px] overflow-y-auto space-y-1">
              {albums.map((album) => (
                <button
                  key={album.id}
                  type="button"
                  onClick={() => onSelectAlbum(album.id)}
                  className="w-full px-3 py-2 rounded-[6px] flex items-center justify-between text-[13px] hover:bg-black/5 dark:hover:bg-white/[0.08] text-left cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    {album.isShared ? (
                      <Users className="w-4 h-4 text-sky-500 shrink-0" />
                    ) : (
                      <ImageIcon className="w-4 h-4 text-[#0078d4] dark:text-[#4cc2ff] shrink-0" />
                    )}
                    <span className="truncate">{album.name}</span>
                  </div>
                  <span className="text-[11px] text-neutral-500 dark:text-neutral-400 shrink-0">
                    {album.isShared ? "Shared" : "My Album"}
                  </span>
                </button>
              ))}
            </div>

            <div className="px-4 py-3 border-t border-black/[0.06] dark:border-white/[0.08] bg-black/[0.02] dark:bg-white/[0.02] space-y-2.5">
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      void handleCreate();
                    }
                  }}
                  placeholder="Create new album..."
                  className="flex-1 h-8 px-2.5 rounded-[5px] text-[12.5px] bg-white dark:bg-black/30 border border-black/15 dark:border-white/15 outline-none"
                />
                <button
                  type="button"
                  disabled={!newName.trim()}
                  onClick={() => void handleCreate()}
                  className="h-8 px-3 rounded-[5px] text-[12px] font-medium bg-[#0067b8] dark:bg-[#4cc2ff] text-white dark:text-[#0b1724] disabled:opacity-40 flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add</span>
                </button>
              </div>
              <label className="flex items-center gap-2 text-[12px] text-neutral-600 dark:text-neutral-300 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={isShared}
                  onChange={(e) => setIsShared(e.target.checked)}
                  className="rounded accent-[#0067b8] dark:accent-[#4cc2ff]"
                />
                <span>Make this a Shared Album</span>
              </label>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

interface PhotosSettingsDialogProps {
  open: boolean;
  prefs: PhotosPreferences;
  onUpdatePrefs: (next: PhotosPreferences) => void;
  totalPhotosCount: number;
  totalVideosCount: number;
  photosBytes: number;
  videosBytes: number;
  onImportFiles: () => void;
  onRestoreSamples: () => void;
  onClearAll: () => void;
  onClose: () => void;
}

export const PhotosSettingsDialog: React.FC<PhotosSettingsDialogProps> = ({
  open,
  prefs,
  onUpdatePrefs,
  totalPhotosCount,
  totalVideosCount,
  photosBytes,
  videosBytes,
  onImportFiles,
  onRestoreSamples,
  onClearAll,
  onClose,
}) => {
  const totalBytes = photosBytes + videosBytes;
  const quotaBytes = 5 * 1024 * 1024 * 1024;
  const pct = Math.min(100, Math.max(1, (totalBytes / quotaBytes) * 100));

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          variants={modalBackdropVariants}
          initial="initial"
          animate="animate"
          exit="exit"
          onClick={onClose}
          className="fixed inset-0 z-[10060] bg-black/55 backdrop-blur-[2px] flex items-center justify-center p-4"
        >
          <motion.div
            variants={modalDialogVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[540px] max-h-[85vh] flex flex-col rounded-[10px] bg-[#f8f9fa]/95 dark:bg-[#202328]/95 backdrop-blur-2xl border border-black/10 dark:border-white/[0.1] shadow-2xl overflow-hidden text-[#18181b] dark:text-[#f3f3f3]"
          >
            <div className="px-6 py-4 border-b border-black/[0.06] dark:border-white/[0.08] flex items-center justify-between">
              <div>
                <h2 className="text-[17px] font-semibold">Photos settings</h2>
                <p className="text-[12px] text-neutral-500 dark:text-neutral-400">
                  Personalization, viewing preferences, and local media storage
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="p-1.5 rounded-[6px] hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
                aria-label="Close settings"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-4 text-[13px]">
              {/* Storage summary card */}
              <div className="p-4 rounded-[8px] bg-white dark:bg-white/[0.04] border border-black/[0.07] dark:border-white/[0.07] space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 font-medium">
                    <Cloud className="w-4 h-4 text-[#0078d4] dark:text-[#4cc2ff]" />
                    <span>Photos Library Storage</span>
                  </div>
                  <span className="text-[12px] tabular-nums text-neutral-500 dark:text-neutral-400">
                    {formatStorageBytes(totalBytes)} of 5 GB
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#0078d4] dark:bg-[#4cc2ff] transition-all"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-[12px] text-neutral-500 dark:text-neutral-400 tabular-nums">
                  <span>
                    {totalPhotosCount} photos ({formatStorageBytes(photosBytes)})
                  </span>
                  <span>
                    {totalVideosCount} videos ({formatStorageBytes(videosBytes)})
                  </span>
                </div>
              </div>

              {/* Appearance & Grid */}
              <div className="rounded-[8px] bg-white dark:bg-white/[0.04] border border-black/[0.07] dark:border-white/[0.07] divide-y divide-black/[0.06] dark:divide-white/[0.06]">
                <div className="px-4 py-3 flex items-center justify-between gap-4">
                  <div>
                    <div className="font-medium">App theme</div>
                    <div className="text-[11.5px] text-neutral-500 dark:text-neutral-400">
                      Choose Day, Night, or match Sodium system mode
                    </div>
                  </div>
                  <WinUISelect
                    value={prefs.themeOverride}
                    onChange={(e) =>
                      onUpdatePrefs({
                        ...prefs,
                        themeOverride: e.target.value as PhotosPreferences["themeOverride"],
                      })
                    }
                    className="w-36 h-8 text-[12.5px]"
                    aria-label="App theme"
                  >
                    <option value="system">System default</option>
                    <option value="dark">Night</option>
                    <option value="light">Day</option>
                  </WinUISelect>
                </div>

                <div className="px-4 py-3 flex items-center justify-between gap-4">
                  <div>
                    <div className="font-medium">Grid layout</div>
                    <div className="text-[11.5px] text-neutral-500 dark:text-neutral-400">
                      Justified preserves original photo aspect ratios
                    </div>
                  </div>
                  <WinUISelect
                    value={prefs.layoutMode}
                    onChange={(e) =>
                      onUpdatePrefs({
                        ...prefs,
                        layoutMode: e.target.value as PhotosPreferences["layoutMode"],
                      })
                    }
                    className="w-36 h-8 text-[12.5px]"
                    aria-label="Grid layout"
                  >
                    <option value="justified">Justified (WinUI)</option>
                    <option value="square">Square grid</option>
                  </WinUISelect>
                </div>

                <div className="px-4 py-3 flex items-center justify-between gap-4">
                  <div>
                    <div className="font-medium">Thumbnail size</div>
                    <div className="text-[11.5px] text-neutral-500 dark:text-neutral-400">
                      Control how densely thumbnails appear in rows
                    </div>
                  </div>
                  <WinUISelect
                    value={prefs.density}
                    onChange={(e) =>
                      onUpdatePrefs({
                        ...prefs,
                        density: e.target.value as PhotosPreferences["density"],
                      })
                    }
                    className="w-36 h-8 text-[12.5px]"
                    aria-label="Thumbnail size"
                  >
                    <option value="compact">Compact</option>
                    <option value="comfortable">Comfortable</option>
                    <option value="large">Large</option>
                  </WinUISelect>
                </div>

                <label className="px-4 py-3 flex items-center justify-between gap-4 cursor-pointer">
                  <div>
                    <div className="font-medium">Show source & video badges</div>
                    <div className="text-[11.5px] text-neutral-500 dark:text-neutral-400">
                      Display cloud source and video duration badges on tiles
                    </div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={prefs.showBadges}
                    onClick={() => onUpdatePrefs({ ...prefs, showBadges: !prefs.showBadges })}
                    className={`w-10 h-5 rounded-full p-0.5 transition-colors cursor-pointer ${
                      prefs.showBadges
                        ? "bg-[#0067b8] dark:bg-[#4cc2ff]"
                        : "bg-black/20 dark:bg-white/20"
                    }`}
                  >
                    <span
                      className={`block w-4 h-4 rounded-full bg-white dark:bg-[#111317] transition-transform ${
                        prefs.showBadges ? "translate-x-5" : "translate-x-0"
                      }`}
                    />
                  </button>
                </label>

                <label className="px-4 py-3 flex items-center justify-between gap-4 cursor-pointer">
                  <div>
                    <div className="font-medium">Auto-play videos in viewer</div>
                    <div className="text-[11.5px] text-neutral-500 dark:text-neutral-400">
                      Start video playback automatically when opened
                    </div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={prefs.autoPlayVideos}
                    onClick={() =>
                      onUpdatePrefs({ ...prefs, autoPlayVideos: !prefs.autoPlayVideos })
                    }
                    className={`w-10 h-5 rounded-full p-0.5 transition-colors cursor-pointer ${
                      prefs.autoPlayVideos
                        ? "bg-[#0067b8] dark:bg-[#4cc2ff]"
                        : "bg-black/20 dark:bg-white/20"
                    }`}
                  >
                    <span
                      className={`block w-4 h-4 rounded-full bg-white dark:bg-[#111317] transition-transform ${
                        prefs.autoPlayVideos ? "translate-x-5" : "translate-x-0"
                      }`}
                    />
                  </button>
                </label>
              </div>

              {/* Library actions */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onImportFiles();
                  }}
                  className="h-8 px-3.5 rounded-[6px] text-[12.5px] font-medium bg-[#0067b8] hover:bg-[#005aa0] dark:bg-[#4cc2ff] dark:hover:bg-[#3cb7f6] text-white dark:text-[#0b1724] flex items-center gap-1.5 cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Import Photos & Videos</span>
                </button>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={onRestoreSamples}
                    className="h-8 px-3 rounded-[6px] text-[12.5px] font-medium bg-black/[0.05] hover:bg-black/[0.09] dark:bg-white/[0.08] dark:hover:bg-white/[0.13] flex items-center gap-1.5 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Restore Samples</span>
                  </button>
                  <button
                    type="button"
                    onClick={onClearAll}
                    className="h-8 px-3 rounded-[6px] text-[12.5px] font-medium text-rose-600 dark:text-rose-400 bg-rose-500/10 hover:bg-rose-500/15 flex items-center gap-1.5 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Clear Library</span>
                  </button>
                </div>
              </div>
            </div>

            <div className="px-6 py-3 border-t border-black/[0.06] dark:border-white/[0.08] flex justify-end">
              <button
                type="button"
                onClick={onClose}
                className="h-8 px-5 rounded-[6px] text-[12.5px] font-medium bg-black/[0.06] hover:bg-black/[0.1] dark:bg-white/[0.08] dark:hover:bg-white/[0.14] flex items-center gap-1.5 cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Done</span>
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
