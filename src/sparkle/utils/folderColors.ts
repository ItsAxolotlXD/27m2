import { useSyncExternalStore } from "react";

export type FolderColorId =
  | "default"
  | "blue"
  | "indigo"
  | "purple"
  | "pink"
  | "red"
  | "orange"
  | "yellow"
  | "green"
  | "teal"
  | "graphite";

export interface FolderColorPalette {
  id: FolderColorId;
  label: string;
  swatch: string;
  backStart: string;
  backEnd: string;
  frontStart: string;
  frontMid: string;
  frontEnd: string;
  highlight: string;
  foldOverlay: string;
}

export const FOLDER_COLOR_PRESETS: readonly FolderColorPalette[] = [
  {
    id: "default",
    label: "Default",
    swatch: "#F59E0B",
    backStart: "#F59E0B",
    backEnd: "#D97706",
    frontStart: "#FDE047",
    frontMid: "#FBBF24",
    frontEnd: "#F59E0B",
    highlight: "#FEF9C3",
    foldOverlay: "#B45309",
  },
  {
    id: "blue",
    label: "Blue",
    swatch: "#0EA5E9",
    backStart: "#38BDF8",
    backEnd: "#0284C7",
    frontStart: "#7DD3FC",
    frontMid: "#38BDF8",
    frontEnd: "#0369A1",
    highlight: "#E0F2FE",
    foldOverlay: "#0369A1",
  },
  {
    id: "indigo",
    label: "Indigo",
    swatch: "#6366F1",
    backStart: "#818CF8",
    backEnd: "#4338CA",
    frontStart: "#A5B4FC",
    frontMid: "#6366F1",
    frontEnd: "#3730A3",
    highlight: "#E0E7FF",
    foldOverlay: "#3730A3",
  },
  {
    id: "purple",
    label: "Purple",
    swatch: "#A855F7",
    backStart: "#C084FC",
    backEnd: "#7E22CE",
    frontStart: "#D8B4FE",
    frontMid: "#A855F7",
    frontEnd: "#6B21A8",
    highlight: "#F3E8FF",
    foldOverlay: "#6B21A8",
  },
  {
    id: "pink",
    label: "Pink",
    swatch: "#EC4899",
    backStart: "#F472B6",
    backEnd: "#BE185D",
    frontStart: "#FBCFE8",
    frontMid: "#F472B6",
    frontEnd: "#DB2777",
    highlight: "#FCE7F3",
    foldOverlay: "#9D174D",
  },
  {
    id: "red",
    label: "Red",
    swatch: "#EF4444",
    backStart: "#F87171",
    backEnd: "#B91C1C",
    frontStart: "#FCA5A5",
    frontMid: "#EF4444",
    frontEnd: "#B91C1C",
    highlight: "#FEE2E2",
    foldOverlay: "#991B1B",
  },
  {
    id: "orange",
    label: "Orange",
    swatch: "#F97316",
    backStart: "#FB923C",
    backEnd: "#C2410C",
    frontStart: "#FDBA74",
    frontMid: "#F97316",
    frontEnd: "#EA580C",
    highlight: "#FFEDD5",
    foldOverlay: "#9A3412",
  },
  {
    id: "yellow",
    label: "Yellow",
    swatch: "#EAB308",
    backStart: "#FACC15",
    backEnd: "#CA8A04",
    frontStart: "#FEF08A",
    frontMid: "#FACC15",
    frontEnd: "#EAB308",
    highlight: "#FEFCE8",
    foldOverlay: "#A16207",
  },
  {
    id: "green",
    label: "Green",
    swatch: "#22C55E",
    backStart: "#4ADE80",
    backEnd: "#15803D",
    frontStart: "#86EFAC",
    frontMid: "#22C55E",
    frontEnd: "#16A34A",
    highlight: "#DCFCE7",
    foldOverlay: "#166534",
  },
  {
    id: "teal",
    label: "Teal",
    swatch: "#14B8A6",
    backStart: "#2DD4BF",
    backEnd: "#0F766E",
    frontStart: "#5EEAD4",
    frontMid: "#14B8A6",
    frontEnd: "#0D9488",
    highlight: "#CCFBF1",
    foldOverlay: "#115E59",
  },
  {
    id: "graphite",
    label: "Graphite",
    swatch: "#64748B",
    backStart: "#94A3B8",
    backEnd: "#334155",
    frontStart: "#CBD5E1",
    frontMid: "#64748B",
    frontEnd: "#475569",
    highlight: "#F1F5F9",
    foldOverlay: "#1E293B",
  },
];

export const MACOS_DEFAULT_FOLDER_PALETTE: FolderColorPalette = FOLDER_COLOR_PRESETS[1]!;

export const FOLDER_COLORS_STORAGE_KEY = "sodium_folder_colors_v1";
export const FOLDER_COLORS_UPDATED_EVENT = "sodium:folder-colors-updated";

export function isValidFolderColorId(value: unknown): value is FolderColorId {
  return typeof value === "string" && FOLDER_COLOR_PRESETS.some((preset) => preset.id === value);
}

export function resolveFolderPalette(
  colorId: string | undefined,
  variant: "win11" | "macos" = "win11",
): FolderColorPalette {
  if (!colorId || colorId === "default") {
    return variant === "macos" ? MACOS_DEFAULT_FOLDER_PALETTE : FOLDER_COLOR_PRESETS[0]!;
  }
  return (
    FOLDER_COLOR_PRESETS.find((preset) => preset.id === colorId) ??
    (variant === "macos" ? MACOS_DEFAULT_FOLDER_PALETTE : FOLDER_COLOR_PRESETS[0]!)
  );
}

export type FolderColorMap = Record<string, FolderColorId>;

let cachedMap: FolderColorMap | null = null;
const listeners = new Set<() => void>();

function readFolderColorsFromStorage(): FolderColorMap {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(FOLDER_COLORS_STORAGE_KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
    const result: FolderColorMap = {};
    for (const [key, val] of Object.entries(parsed)) {
      if (isValidFolderColorId(val) && val !== "default") {
        result[key] = val;
      }
    }
    return result;
  } catch {
    return {};
  }
}

export function loadFolderColors(): FolderColorMap {
  if (!cachedMap) {
    cachedMap = readFolderColorsFromStorage();
  }
  return cachedMap;
}

export function getFolderColor(keys: Array<string | undefined>): FolderColorId {
  const map = loadFolderColors();
  for (const key of keys) {
    if (!key) continue;
    const found = map[key];
    if (found && isValidFolderColorId(found)) return found;
  }
  return "default";
}

function notifyListeners() {
  listeners.forEach((fn) => fn());
}

export function setFolderColor(keys: Array<string | undefined>, colorId: FolderColorId): void {
  const validKeys = keys.filter((k): k is string => Boolean(k && k.trim()));
  if (validKeys.length === 0) return;

  const current = loadFolderColors();
  const next: FolderColorMap = { ...current };
  for (const key of validKeys) {
    if (colorId === "default") {
      delete next[key];
    } else {
      next[key] = colorId;
    }
  }
  cachedMap = next;
  try {
    localStorage.setItem(FOLDER_COLORS_STORAGE_KEY, JSON.stringify(next));
    window.dispatchEvent(new CustomEvent(FOLDER_COLORS_UPDATED_EVENT));
  } catch {
    // ignore storage errors
  }
  notifyListeners();
}

const subscribeFolderColors = (fn: () => void) => {
  listeners.add(fn);
  const onExternal = () => {
    cachedMap = readFolderColorsFromStorage();
    fn();
  };
  const onStorage = (e: StorageEvent) => {
    if (e.key === FOLDER_COLORS_STORAGE_KEY) {
      cachedMap = readFolderColorsFromStorage();
      fn();
    }
  };
  if (typeof window !== "undefined") {
    window.addEventListener(FOLDER_COLORS_UPDATED_EVENT, onExternal);
    window.addEventListener("storage", onStorage);
  }
  return () => {
    listeners.delete(fn);
    if (typeof window !== "undefined") {
      window.removeEventListener(FOLDER_COLORS_UPDATED_EVENT, onExternal);
      window.removeEventListener("storage", onStorage);
    }
  };
};

const EMPTY_FOLDER_COLORS: FolderColorMap = {};

export function useFolderColors(): FolderColorMap {
  return useSyncExternalStore(subscribeFolderColors, loadFolderColors, () => EMPTY_FOLDER_COLORS);
}
