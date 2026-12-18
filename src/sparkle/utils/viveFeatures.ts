// @ts-nocheck -- ported as-is from the original Sparkle project, which was not written for this strict TypeScript setup.
import { SystemSettings } from "../hooks/useSettings";

export interface ViveFeatureDefinition {
  key: keyof SystemSettings;
  name: string;
  description: string;
}

export interface ViveFeature extends ViveFeatureDefinition {
  id: string;
}

const VIVE_FEATURE_DEFS: ViveFeatureDefinition[] = [
  {
    key: "nativeKeyboard",
    name: "Touch Keyboard",
    description: "Shows an on-screen keyboard when you focus a text field.",
  },
  {
    key: "useFlumojs",
    name: "Use Flumojs",
    description: "Render app emoji with Fluent 3D artwork from Fluent Deck.",
  },
  {
    key: "floatBar",
    name: "FloatBar",
    description:
      "Floats the SodiumOS Mode Dockbar with rounded corners and snaps it back to screen corners when a window is maximized.",
  },
  {
    key: "naturalLanguageSearchIndex",
    name: "Natural Language Searching",
    description:
      "Enables natural-language intent queries in Dockbar Search (e.g. 'set an alarm', 'what's the weather like', 'i want to watch tv', 'write a note', 'play games', 'organize files', 'give feedback').",
  },
  {
    key: "dynamicSearchPreviews",
    name: "Dynamic Search Previews",
    description:
      "Displays live interactive preview cards (weather forecasts, system settings sliders, and quick toggles) directly inside Dockbar Search.",
  },
  {
    key: "dockbarMagnification",
    name: "Dockbar Magnification",
    description:
      "Smoothly magnifies Dockbar icons as you hover across them, similar to macOS Dock magnification.",
  },
  {
    key: "dreamScene",
    name: "DreamScene",
    description:
      "Use a looping video file (under 1 minute) as an animated desktop background, inspired by Windows DreamScene.",
  },
  {
    key: "reimaginedDockbar",
    name: "Reimagined Dockbar Behavior",
    description:
      "Splits the Dockbar into a focused bottom app dock and a macOS-inspired top menu bar with app options, tools, system tray, date & time, and weather widgets.",
  },
  {
    key: "framedIcons",
    name: "Framed Icons",
    description:
      "Places all app icons inside macOS/iOS-style rounded frames and slightly enlarges icon size.",
  },
  {
    key: "liquidGlass",
    name: "Liquid Glass",
    description:
      "Turns buttons into pill shapes, adds thin fading glassmorphism shiny outlines around controls, inputs, and search boxes, and gently bounces buttons larger on hover.",
  },
];

const VIVE_IDS_STORAGE_KEY = "sparkle_vive_feature_ids_v1";

const FALLBACK_RANDOM_IDS: Record<string, string> = {
  nativeKeyboard: "71840295",
  useFlumojs: "84920156",
  floatBar: "61938472",
  naturalLanguageSearchIndex: "64829150",
  dynamicSearchPreviews: "51937482",
  dockbarMagnification: "54021988",
  dreamScene: "58291403",
  reimaginedDockbar: "67419283",
  framedIcons: "73910462",
  liquidGlass: "81542937",
};

function generateRandom8DigitId(existing: Set<string>): string {
  for (let i = 0; i < 50; i++) {
    const candidate = String(Math.floor(10000000 + Math.random() * 90000000));
    if (!existing.has(candidate)) {
      existing.add(candidate);
      return candidate;
    }
  }
  let fallback = 10000000;
  while (existing.has(String(fallback))) {
    fallback++;
  }
  const str = String(fallback);
  existing.add(str);
  return str;
}

function loadOrCreateViveFeatureIds(): Record<string, string> {
  if (typeof window === "undefined") {
    return { ...FALLBACK_RANDOM_IDS };
  }

  let stored: Record<string, string> = {};
  try {
    const raw = localStorage.getItem(VIVE_IDS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object") {
        stored = parsed;
      }
    }
  } catch {}

  const used = new Set<string>();
  const resolved: Record<string, string> = {};
  let changed = false;

  for (const def of VIVE_FEATURE_DEFS) {
    const k = String(def.key);
    const existingId = stored[k];
    if (typeof existingId === "string" && /^\d{8}$/.test(existingId) && !used.has(existingId)) {
      resolved[k] = existingId;
      used.add(existingId);
    } else {
      resolved[k] = generateRandom8DigitId(used);
      changed = true;
    }
  }

  if (changed) {
    try {
      localStorage.setItem(VIVE_IDS_STORAGE_KEY, JSON.stringify(resolved));
    } catch {}
  }

  return resolved;
}

const VIVE_FEATURE_IDS = loadOrCreateViveFeatureIds();

export const VIVE_FEATURES: ViveFeature[] = VIVE_FEATURE_DEFS.map((def) => ({
  ...def,
  id: VIVE_FEATURE_IDS[String(def.key)] || FALLBACK_RANDOM_IDS[String(def.key)],
}));

export function getViveFeatures(): ViveFeature[] {
  return VIVE_FEATURES;
}

export function getViveFeatureId(key: keyof SystemSettings): string | undefined {
  return VIVE_FEATURES.find((f) => f.key === key)?.id;
}

export function findViveFeatureById(id: string): ViveFeature | undefined {
  const cleanId = id.trim();
  return VIVE_FEATURES.find((f) => f.id === cleanId);
}
