import React, { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowLeft,
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  Film,
  FolderPlus,
  Heart,
  Image as ImageIcon,
  Info,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  SlidersHorizontal,
  Trash2,
  X,
  ZoomIn,
  ZoomOut,
} from "@/sparkle/components/FluentRegularIcons";
import {
  formatStorageBytes,
  photosDB,
  type PhotoAdjustments,
  type PhotoAlbum,
  type PhotoFolder,
  type PhotoMediaItem,
} from "../../services/photosStorage";
import { showAppToast } from "../../utils/toast";

interface PhotosLightboxProps {
  item: PhotoMediaItem | null;
  items: PhotoMediaItem[];
  folders: PhotoFolder[];
  albums: PhotoAlbum[];
  autoPlayVideos: boolean;
  onClose: () => void;
  onSelectItem: (item: PhotoMediaItem) => void;
  onToggleFavorite: (id: string) => void;
  onAddToAlbum: (id: string) => void;
  onDeleteItem: (id: string) => void;
  onDownloadItem: (item: PhotoMediaItem) => void;
}

const DEFAULT_ADJUSTMENTS: PhotoAdjustments = {
  brightness: 100,
  contrast: 100,
  saturate: 100,
  warmth: 0,
};

export const PhotosLightbox: React.FC<PhotosLightboxProps> = ({
  item,
  items,
  folders,
  albums,
  autoPlayVideos,
  onClose,
  onSelectItem,
  onToggleFavorite,
  onAddToAlbum,
  onDeleteItem,
  onDownloadItem,
}) => {
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [showInfo, setShowInfo] = useState(false);
  const [showAdjust, setShowAdjust] = useState(false);
  const [slideshowPlaying, setSlideshowPlaying] = useState(false);
  const [adjustments, setAdjustments] = useState<PhotoAdjustments>(DEFAULT_ADJUSTMENTS);
  const [editTitle, setEditTitle] = useState("");
  const [editDesc, setEditDesc] = useState("");
  const [imageError, setImageError] = useState(false);
  const [savingCopy, setSavingCopy] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);

  const currentIndex = useMemo(() => {
    if (!item) return -1;
    return items.findIndex((it) => it.id === item.id);
  }, [item, items]);

  useEffect(() => {
    if (!item) {
      setSlideshowPlaying(false);
      return;
    }
    setZoom(1);
    setRotation(0);
    setImageError(false);
    setAdjustments(item.adjustments ?? { ...DEFAULT_ADJUSTMENTS });
    setEditTitle(item.title);
    setEditDesc(item.description ?? "");
  }, [item?.id]);

  useEffect(() => {
    if (!item || !slideshowPlaying || items.length <= 1) return;
    const timer = window.setInterval(() => {
      const idx = items.findIndex((it) => it.id === item.id);
      const next = items[(idx + 1) % items.length];
      if (next) onSelectItem(next);
    }, 3600);
    return () => window.clearInterval(timer);
  }, [item, items, slideshowPlaying, onSelectItem]);

  useEffect(() => {
    if (!item) return;
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;

      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      } else if (e.key === "ArrowLeft" && items.length > 1) {
        e.preventDefault();
        const prevIdx = (currentIndex - 1 + items.length) % items.length;
        const prev = items[prevIdx];
        if (prev) onSelectItem(prev);
      } else if (e.key === "ArrowRight" && items.length > 1) {
        e.preventDefault();
        const nextIdx = (currentIndex + 1) % items.length;
        const next = items[nextIdx];
        if (next) onSelectItem(next);
      } else if (e.key === "+" || e.key === "=") {
        setZoom((z) => Math.min(4, Number((z + 0.25).toFixed(2))));
      } else if (e.key === "-") {
        setZoom((z) => Math.max(0.5, Number((z - 0.25).toFixed(2))));
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [item, items, currentIndex, onClose, onSelectItem]);

  const filterCss = `brightness(${adjustments.brightness}%) contrast(${adjustments.contrast}%) saturate(${adjustments.saturate}%) sepia(${adjustments.warmth}%)`;

  const handleSaveDetails = async () => {
    if (!item) return;
    await photosDB.updateItemDetails(item.id, {
      title: editTitle.trim() || item.title,
      description: editDesc.trim(),
      adjustments,
    });
    showAppToast({ title: "Photos", message: "Saved photo details & adjustments." });
  };

  const handleSaveEditedCopy = async () => {
    if (!item || item.type !== "image" || !imgRef.current) return;
    setSavingCopy(true);
    try {
      const img = imgRef.current;
      const w = img.naturalWidth || item.dimensions.width || 1280;
      const h = img.naturalHeight || item.dimensions.height || 720;
      const normalizedRot = ((rotation % 360) + 360) % 360;
      const swap = normalizedRot === 90 || normalizedRot === 270;

      const canvas = document.createElement("canvas");
      canvas.width = swap ? h : w;
      canvas.height = swap ? w : h;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Canvas context unavailable");

      ctx.filter = filterCss;
      ctx.translate(canvas.width / 2, canvas.height / 2);
      ctx.rotate((normalizedRot * Math.PI) / 180);
      ctx.drawImage(img, -w / 2, -h / 2, w, h);

      const blob = await new Promise<Blob | null>((res) =>
        canvas.toBlob((b) => res(b), "image/png"),
      );
      if (!blob) throw new Error("Could not export edited image");
      const file = new File([blob], `${item.title} (Edited).png`, { type: "image/png" });
      const [created] = await photosDB.importFiles([file], {
        folderId: item.folderId ?? null,
      });
      if (created) {
        onSelectItem(created);
        setRotation(0);
        setAdjustments({ ...DEFAULT_ADJUSTMENTS });
        showAppToast({ title: "Photos", message: "Saved edited copy to library." });
      }
    } catch {
      await photosDB.updateItemDetails(item.id, { adjustments });
      showAppToast({
        title: "Photos",
        message: "Applied non-destructive adjustments to this photo.",
      });
    } finally {
      setSavingCopy(false);
    }
  };

  const handleCaptureVideoFrame = async () => {
    if (!item || item.type !== "video" || !videoRef.current) return;
    const video = videoRef.current;
    try {
      const w = video.videoWidth || item.dimensions.width || 1280;
      const h = video.videoHeight || item.dimensions.height || 720;
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Canvas unavailable");
      ctx.drawImage(video, 0, 0, w, h);
      const blob = await new Promise<Blob | null>((res) =>
        canvas.toBlob((b) => res(b), "image/jpeg", 0.92),
      );
      if (!blob) throw new Error("Frame capture blocked by CORS");
      const file = new File([blob], `${item.title} - Frame.jpg`, { type: "image/jpeg" });
      await photosDB.importFiles([file], { folderId: item.folderId ?? null });
      showAppToast({ title: "Photos", message: "Saved video frame to Photos library." });
    } catch {
      showAppToast({
        title: "Photos",
        message: "Frame capture works on locally imported videos.",
      });
    }
  };

  const folderName = folders.find((f) => f.id === item?.folderId)?.name ?? "All Photos";
  const itemAlbums = albums.filter((a) => item?.albumIds?.includes(a.id));

  return (
    <AnimatePresence>
      {item && (
        <motion.div
          key="winui-photos-lightbox"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="absolute inset-0 z-40 bg-[#121417]/97 text-[#f3f3f3] flex flex-col select-none"
        >
          {/* Top Viewer Bar */}
          <div className="h-12 px-3 flex items-center justify-between gap-2 border-b border-white/[0.08] bg-[#1a1d21]/90 backdrop-blur-xl shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              <button
                type="button"
                onClick={onClose}
                className="h-8 px-2.5 rounded-[6px] flex items-center gap-1.5 text-[12.5px] hover:bg-white/[0.09] transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span className="hidden sm:inline">Back</span>
              </button>
              <div className="h-4 w-[1px] bg-white/10" />
              <div className="truncate text-[13px] font-medium text-white/95">{item.title}</div>
            </div>

            {/* Center/Right Controls */}
            <div className="flex items-center gap-1">
              {item.type === "image" && (
                <>
                  <button
                    type="button"
                    onClick={() => setZoom((z) => Math.max(0.5, Number((z - 0.25).toFixed(2))))}
                    title="Zoom out"
                    className="w-8 h-8 rounded-[6px] flex items-center justify-center hover:bg-white/[0.09] cursor-pointer"
                  >
                    <ZoomOut className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setZoom(1)}
                    title="Reset zoom"
                    className="h-8 px-2 rounded-[6px] text-[12px] tabular-nums hover:bg-white/[0.09] cursor-pointer"
                  >
                    {Math.round(zoom * 100)}%
                  </button>
                  <button
                    type="button"
                    onClick={() => setZoom((z) => Math.min(4, Number((z + 0.25).toFixed(2))))}
                    title="Zoom in"
                    className="w-8 h-8 rounded-[6px] flex items-center justify-center hover:bg-white/[0.09] cursor-pointer"
                  >
                    <ZoomIn className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setRotation((r) => (r + 90) % 360)}
                    title="Rotate 90°"
                    className="w-8 h-8 rounded-[6px] flex items-center justify-center hover:bg-white/[0.09] cursor-pointer"
                  >
                    <RotateCw className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowAdjust((prev) => !prev);
                      setShowInfo(false);
                    }}
                    title="Adjust image"
                    className={`h-8 px-2.5 rounded-[6px] flex items-center gap-1.5 text-[12px] transition-colors cursor-pointer ${
                      showAdjust ? "bg-[#4cc2ff]/20 text-[#4cc2ff]" : "hover:bg-white/[0.09]"
                    }`}
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5" />
                    <span className="hidden md:inline">Edit</span>
                  </button>
                </>
              )}

              {item.type === "video" && (
                <button
                  type="button"
                  onClick={() => void handleCaptureVideoFrame()}
                  title="Save video frame as photo"
                  className="h-8 px-2.5 rounded-[6px] flex items-center gap-1.5 text-[12px] hover:bg-white/[0.09] cursor-pointer"
                >
                  <Camera className="w-3.5 h-3.5" />
                  <span className="hidden md:inline">Save frame</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setSlideshowPlaying((p) => !p)}
                title={slideshowPlaying ? "Pause slideshow" : "Start slideshow"}
                className={`w-8 h-8 rounded-[6px] flex items-center justify-center transition-colors cursor-pointer ${
                  slideshowPlaying ? "bg-[#4cc2ff]/20 text-[#4cc2ff]" : "hover:bg-white/[0.09]"
                }`}
              >
                {slideshowPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              </button>

              <button
                type="button"
                onClick={() => onToggleFavorite(item.id)}
                title={item.isFavorite ? "Remove from Favorites" : "Favorite"}
                className="w-8 h-8 rounded-[6px] flex items-center justify-center hover:bg-white/[0.09] cursor-pointer"
              >
                <Heart
                  className={`w-4 h-4 transition-colors ${
                    item.isFavorite ? "fill-rose-500 text-rose-500" : "text-white/90"
                  }`}
                />
              </button>

              <button
                type="button"
                onClick={() => onAddToAlbum(item.id)}
                title="Add to album"
                className="w-8 h-8 rounded-[6px] flex items-center justify-center hover:bg-white/[0.09] cursor-pointer"
              >
                <FolderPlus className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => {
                  setShowInfo((prev) => !prev);
                  setShowAdjust(false);
                }}
                title="File info"
                className={`w-8 h-8 rounded-[6px] flex items-center justify-center transition-colors cursor-pointer ${
                  showInfo ? "bg-[#4cc2ff]/20 text-[#4cc2ff]" : "hover:bg-white/[0.09]"
                }`}
              >
                <Info className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => onDownloadItem(item)}
                title="Download"
                className="w-8 h-8 rounded-[6px] flex items-center justify-center hover:bg-white/[0.09] cursor-pointer"
              >
                <Download className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => onDeleteItem(item.id)}
                title="Delete"
                className="w-8 h-8 rounded-[6px] flex items-center justify-center hover:bg-rose-500/20 text-rose-300 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Stage + Side Panels */}
          <div className="flex-1 min-h-0 flex overflow-hidden relative">
            {/* Media Viewport */}
            <div className="flex-1 relative flex items-center justify-center overflow-hidden p-4 sm:p-8">
              {items.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      const prev = items[(currentIndex - 1 + items.length) % items.length];
                      if (prev) onSelectItem(prev);
                    }}
                    aria-label="Previous item"
                    className="absolute left-3 z-10 w-10 h-10 rounded-full bg-black/45 hover:bg-black/70 border border-white/10 backdrop-blur-md flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const next = items[(currentIndex + 1) % items.length];
                      if (next) onSelectItem(next);
                    }}
                    aria-label="Next item"
                    className="absolute right-3 z-10 w-10 h-10 rounded-full bg-black/45 hover:bg-black/70 border border-white/10 backdrop-blur-md flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </>
              )}

              {item.type === "video" ? (
                <video
                  ref={videoRef}
                  key={item.id}
                  src={item.url}
                  poster={item.thumbnailUrl}
                  controls
                  autoPlay={autoPlayVideos}
                  playsInline
                  crossOrigin="anonymous"
                  className="max-w-full max-h-full rounded-[8px] shadow-2xl bg-black"
                />
              ) : !imageError ? (
                <img
                  ref={imgRef}
                  key={item.id}
                  src={item.url}
                  alt={item.title}
                  referrerPolicy="no-referrer"
                  crossOrigin="anonymous"
                  onError={() => setImageError(true)}
                  className="max-w-full max-h-full object-contain rounded-[4px] shadow-2xl transition-transform duration-150"
                  style={{
                    transform: `scale(${zoom}) rotate(${rotation}deg)`,
                    filter: filterCss,
                  }}
                />
              ) : (
                <div className="w-full max-w-lg aspect-video rounded-[10px] bg-gradient-to-br from-[#1d4ed8]/40 via-[#0284c7]/30 to-[#0f172a] border border-white/10 flex flex-col items-center justify-center gap-3 p-6 text-center">
                  <ImageIcon className="w-12 h-12 text-[#4cc2ff]" />
                  <div className="text-[14px] font-medium">{item.title}</div>
                  <div className="text-[12px] text-white/60">
                    Preview unavailable offline for remote asset
                  </div>
                </div>
              )}
            </div>

            {/* Adjustments Sidebar */}
            <AnimatePresence>
              {showAdjust && item.type === "image" && (
                <motion.aside
                  initial={{ width: 0, opacity: 0 }}
                  animate={{ width: 290, opacity: 1 }}
                  exit={{ width: 0, opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  className="h-full border-l border-white/[0.08] bg-[#1c1f24]/95 backdrop-blur-xl overflow-hidden shrink-0"
                >
                  <div className="w-[290px] h-full p-4 flex flex-col justify-between overflow-y-auto">
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <h3 className="text-[14px] font-semibold">Adjust image</h3>
                        <button
                          type="button"
                          onClick={() => {
                            setAdjustments({ ...DEFAULT_ADJUSTMENTS });
                            setRotation(0);
                          }}
                          className="text-[12px] text-[#4cc2ff] hover:underline flex items-center gap-1 cursor-pointer"
                        >
                          <RotateCcw className="w-3 h-3" />
                          <span>Reset</span>
                        </button>
                      </div>

                      {(
                        [
                          {
                            key: "brightness",
                            label: "Brightness",
                            min: 50,
                            max: 150,
                            suffix: "%",
                          },
                          { key: "contrast", label: "Contrast", min: 50, max: 150, suffix: "%" },
                          { key: "saturate", label: "Color", min: 0, max: 200, suffix: "%" },
                          { key: "warmth", label: "Warmth", min: 0, max: 100, suffix: "%" },
                        ] as const
                      ).map((ctrl) => (
                        <div key={ctrl.key} className="space-y-1.5">
                          <div className="flex items-center justify-between text-[12px]">
                            <span className="text-white/80">{ctrl.label}</span>
                            <span className="tabular-nums text-white/60">
                              {adjustments[ctrl.key]}
                              {ctrl.suffix}
                            </span>
                          </div>
                          <input
                            type="range"
                            min={ctrl.min}
                            max={ctrl.max}
                            value={adjustments[ctrl.key]}
                            onChange={(e) =>
                              setAdjustments((prev) => ({
                                ...prev,
                                [ctrl.key]: Number(e.target.value),
                              }))
                            }
                            className="w-full accent-[#4cc2ff] cursor-pointer"
                          />
                        </div>
                      ))}
                    </div>

                    <div className="space-y-2 pt-4 border-t border-white/[0.08]">
                      <button
                        type="button"
                        disabled={savingCopy}
                        onClick={() => void handleSaveEditedCopy()}
                        className="w-full h-8.5 rounded-[6px] text-[12.5px] font-semibold bg-[#4cc2ff] hover:bg-[#3cb7f6] text-[#091521] disabled:opacity-50 flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>{savingCopy ? "Saving..." : "Save as copy"}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleSaveDetails()}
                        className="w-full h-8.5 rounded-[6px] text-[12.5px] font-medium bg-white/[0.08] hover:bg-white/[0.13] cursor-pointer"
                      >
                        Apply to original
                      </button>
                    </div>
                  </div>
                </motion.aside>
              )}
            </AnimatePresence>

            {/* Info Sidebar */}
            <AnimatePresence>
              {showInfo && (
                <motion.aside
                  initial={{ width: 0, opacity: 0 }}
                  animate={{ width: 300, opacity: 1 }}
                  exit={{ width: 0, opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  className="h-full border-l border-white/[0.08] bg-[#1c1f24]/95 backdrop-blur-xl overflow-hidden shrink-0"
                >
                  <div className="w-[300px] h-full p-4 overflow-y-auto space-y-4 text-[12.5px]">
                    <div className="flex items-center justify-between">
                      <h3 className="text-[14px] font-semibold">File info</h3>
                      <button
                        type="button"
                        onClick={() => setShowInfo(false)}
                        className="p-1 rounded-[5px] hover:bg-white/10 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[11.5px] text-white/60 block">Title</label>
                      <input
                        type="text"
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                        className="w-full h-8 px-2.5 rounded-[5px] bg-black/30 border border-white/10 outline-none focus:border-[#4cc2ff]"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[11.5px] text-white/60 block">Description</label>
                      <textarea
                        rows={2}
                        value={editDesc}
                        onChange={(e) => setEditDesc(e.target.value)}
                        className="w-full p-2.5 rounded-[5px] bg-black/30 border border-white/10 outline-none focus:border-[#4cc2ff] resize-none"
                      />
                    </div>

                    <button
                      type="button"
                      onClick={() => void handleSaveDetails()}
                      className="w-full h-8 rounded-[5px] bg-[#4cc2ff] hover:bg-[#3cb7f6] text-[#091521] font-semibold cursor-pointer"
                    >
                      Save info
                    </button>

                    <div className="h-[1px] bg-white/[0.08]" />

                    <dl className="space-y-2.5">
                      <div className="flex justify-between gap-2">
                        <dt className="text-white/55">Date</dt>
                        <dd className="text-right">{item.dateLabel}</dd>
                      </div>
                      <div className="flex justify-between gap-2">
                        <dt className="text-white/55">Dimensions</dt>
                        <dd className="text-right tabular-nums">
                          {item.dimensions.width} × {item.dimensions.height}
                        </dd>
                      </div>
                      <div className="flex justify-between gap-2">
                        <dt className="text-white/55">Size</dt>
                        <dd className="text-right tabular-nums">{formatStorageBytes(item.size)}</dd>
                      </div>
                      <div className="flex justify-between gap-2">
                        <dt className="text-white/55">Type</dt>
                        <dd className="text-right">{item.mimeType}</dd>
                      </div>
                      <div className="flex justify-between gap-2">
                        <dt className="text-white/55">Source</dt>
                        <dd className="text-right capitalize">{item.source}</dd>
                      </div>
                      <div className="flex justify-between gap-2">
                        <dt className="text-white/55">Folder</dt>
                        <dd className="text-right truncate">{folderName}</dd>
                      </div>
                      {itemAlbums.length > 0 && (
                        <div className="flex justify-between gap-2">
                          <dt className="text-white/55">Albums</dt>
                          <dd className="text-right truncate">
                            {itemAlbums.map((a) => a.name).join(", ")}
                          </dd>
                        </div>
                      )}
                    </dl>
                  </div>
                </motion.aside>
              )}
            </AnimatePresence>
          </div>

          {/* Bottom Filmstrip */}
          {items.length > 1 && (
            <div className="h-16 px-4 border-t border-white/[0.08] bg-[#171a1e]/95 flex items-center gap-1.5 overflow-x-auto shrink-0">
              {items.map((entry) => {
                const active = entry.id === item.id;
                const thumb = entry.thumbnailUrl || entry.url;
                return (
                  <button
                    key={entry.id}
                    type="button"
                    onClick={() => onSelectItem(entry)}
                    className={`relative h-11 w-14 rounded-[5px] overflow-hidden shrink-0 transition-all cursor-pointer ${
                      active
                        ? "ring-2 ring-[#4cc2ff] scale-105 opacity-100"
                        : "opacity-55 hover:opacity-90"
                    }`}
                  >
                    {entry.type === "video" && !entry.thumbnailUrl ? (
                      <div className="w-full h-full bg-slate-800 flex items-center justify-center">
                        <Film className="w-4 h-4 text-[#4cc2ff]" />
                      </div>
                    ) : (
                      <img
                        src={thumb}
                        alt={entry.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    )}
                    {entry.type === "video" && (
                      <span className="absolute bottom-0.5 right-0.5 w-3.5 h-3.5 rounded-full bg-black/70 flex items-center justify-center">
                        <Play className="w-2 h-2 fill-white text-white" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
};
