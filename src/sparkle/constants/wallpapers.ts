// @ts-nocheck -- ported as-is from the original Sparkle project, which was not written for this strict TypeScript setup.
export interface WallpaperOption {
  id: string;
  label: string;
  mode: "light" | "dark";
  image: string;
  accent: string;
  taskbarBg: string;
  isDefault?: boolean;
  isSpotlight?: boolean;
  isCustom?: boolean;
}

export interface CustomWallpaperRecord {
  dataUrl: string;
  name: string;
}

export const DEFAULT_WALLPAPER_ID = "sodium-default-light";
export const DEFAULT_DARK_WALLPAPER_ID = "sodium-default-dark";
export const CUSTOM_WALLPAPER_ID = "custom-imported-wallpaper";
export const DREAMSCENE_WALLPAPER_ID = "dreamscene-video";
export const SPOTLIGHT_COLLECTION_THEME_ID = "spotlight-collection";
export const CUSTOM_WALLPAPER_STORAGE_KEY = "sodium_custom_wallpaper";

export const WINDOWS_WALLPAPERS: WallpaperOption[] = [
  {
    id: "sodium-default-light",
    label: "Sodium Day",
    mode: "light",
    image: "/assets/aistudio/image_c5e1a8d9.png",
    accent: "#0067b8",
    taskbarBg: "bg-white/85",
    isDefault: true,
  },
  {
    id: "sodium-default-dark",
    label: "Sodium Night",
    mode: "dark",
    image: "/__l5e/assets-v1/6d43bd8b-5d34-4864-98e6-d54db09872d0/dark_0d3ad39a.jpg",
    accent: "#4cc2ff",
    taskbarBg: "bg-[#1c2026]/90",
  },
  {
    id: "bubbly-glass-light",
    label: "Bubbly Glass Light",
    mode: "light",
    image: "/assets/aistudio/image_349ae455.png?v=2",
    accent: "#0067b8",
    taskbarBg: "bg-white/85",
  },
  {
    id: "bubbly-glass-dark",
    label: "Bubbly Glass Dark",
    mode: "dark",
    image: "/assets/aistudio/image_43fa9567.png",
    accent: "#4cc2ff",
    taskbarBg: "bg-[#1c2026]/90",
  },
  {
    id: SPOTLIGHT_COLLECTION_THEME_ID,
    label: "Spotlight Collection",
    mode: "dark",
    image:
      "https://windows10spotlight.com/wp-content/uploads/2026/11/cd1c7235eb2abeed54f1175115966672.jpg",
    accent: "#4cc2ff",
    taskbarBg: "bg-[#1c2026]/90",
    isSpotlight: true,
  },
];

export const readCustomWallpaper = (): CustomWallpaperRecord | null => {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(CUSTOM_WALLPAPER_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CustomWallpaperRecord>;
    if (typeof parsed.dataUrl === "string" && parsed.dataUrl.length > 0) {
      return {
        dataUrl: parsed.dataUrl,
        name:
          typeof parsed.name === "string" && parsed.name.trim()
            ? parsed.name.trim()
            : "Custom Wallpaper",
      };
    }
  } catch {
    // ignore storage errors
  }
  return null;
};

export const saveCustomWallpaper = (
  dataUrl: string,
  name: string,
): CustomWallpaperRecord | null => {
  if (typeof window === "undefined") return null;
  try {
    const cleanedName =
      name
        .trim()
        .replace(/\.(png|jpe?g|webp|gif|bmp|avif|svg)$/i, "")
        .trim() || "Custom Wallpaper";
    const record: CustomWallpaperRecord = {
      dataUrl,
      name: cleanedName,
    };
    localStorage.setItem(CUSTOM_WALLPAPER_STORAGE_KEY, JSON.stringify(record));
    window.dispatchEvent(new CustomEvent("sparkle:custom-wallpaper-updated"));
    return record;
  } catch {
    return null;
  }
};

export const clearCustomWallpaper = (): void => {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(CUSTOM_WALLPAPER_STORAGE_KEY);
    window.dispatchEvent(new CustomEvent("sparkle:custom-wallpaper-updated"));
  } catch {
    // ignore storage errors
  }
};

export const buildCustomWallpaperOption = (
  record: CustomWallpaperRecord,
  mode: "light" | "dark" = "light",
): WallpaperOption => ({
  id: CUSTOM_WALLPAPER_ID,
  label: record.name || "Custom Wallpaper",
  mode,
  image: record.dataUrl,
  accent: mode === "light" ? "#0067b8" : "#4cc2ff",
  taskbarBg: mode === "light" ? "bg-white/85" : "bg-[#1c2026]/90",
  isCustom: true,
});

export const importImageFileAsDataUrl = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Failed to read image file"));
    reader.onload = () => {
      const rawDataUrl = typeof reader.result === "string" ? reader.result : "";
      if (!rawDataUrl) {
        reject(new Error("Empty image data"));
        return;
      }
      // Keep smaller files lossless; downscale very large images so localStorage never overflows
      if (rawDataUrl.length <= 1_800_000 || typeof document === "undefined") {
        resolve(rawDataUrl);
        return;
      }
      const img = new Image();
      img.onload = () => {
        try {
          const maxDim = 2560;
          const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
          const canvas = document.createElement("canvas");
          canvas.width = Math.max(1, Math.round(img.width * scale));
          canvas.height = Math.max(1, Math.round(img.height * scale));
          const ctx = canvas.getContext("2d");
          if (!ctx) {
            resolve(rawDataUrl);
            return;
          }
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          const compressed = canvas.toDataURL("image/jpeg", 0.86);
          resolve(compressed || rawDataUrl);
        } catch {
          resolve(rawDataUrl);
        }
      };
      img.onerror = () => resolve(rawDataUrl);
      img.src = rawDataUrl;
    };
    reader.readAsDataURL(file);
  });
};

export const getWallpaperById = (
  id?: string | null,
  mode: "light" | "dark" = "light",
): WallpaperOption => {
  if (id === CUSTOM_WALLPAPER_ID) {
    const custom = readCustomWallpaper();
    if (custom) {
      return buildCustomWallpaperOption(custom, mode);
    }
  }
  return WINDOWS_WALLPAPERS.find((w) => w.id === id) || WINDOWS_WALLPAPERS[0];
};

export const getWallpaperForMode = (
  currentWallpaperId: string | undefined | null,
  mode: "light" | "dark",
): string => {
  if (currentWallpaperId === SPOTLIGHT_COLLECTION_THEME_ID) {
    return SPOTLIGHT_COLLECTION_THEME_ID;
  }
  if (currentWallpaperId === DREAMSCENE_WALLPAPER_ID) {
    return DREAMSCENE_WALLPAPER_ID;
  }
  if (currentWallpaperId === CUSTOM_WALLPAPER_ID && readCustomWallpaper()) {
    return CUSTOM_WALLPAPER_ID;
  }
  const current = getWallpaperById(currentWallpaperId, mode);
  const baseFamily = current.id.replace(/-(light|dark)$/, "");
  const candidateId = `${baseFamily}-${mode}`;
  if (WINDOWS_WALLPAPERS.some((w) => w.id === candidateId)) {
    return candidateId;
  }
  return mode === "dark" ? DEFAULT_DARK_WALLPAPER_ID : DEFAULT_WALLPAPER_ID;
};
