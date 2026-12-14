// @ts-nocheck -- ported as-is from the original Sparkle project, which was not written for this strict TypeScript setup.
import React, { useState, useEffect, useRef, useMemo } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "motion/react";
import {
  Plus,
  ChevronDown,
  RotateCw,
  Play,
  Pause,
  RotateCcw,
  SlidersHorizontal,
  Trash2,
  ArrowUpToLine,
  Maximize2,
  MapPin,
  Droplets,
  Wind,
  Sun,
  Calendar,
  Pin,
  Clock,
  Sparkles,
} from "@/sparkle/components/FluentRegularIcons";
import {
  useSettings,
  getTaskbarThicknessPx,
  MOBILE_TOP_BAR_HEIGHT_PX,
  MOBILE_TASKBAR_HEIGHT_PX,
  REIMAGINED_TOP_BAR_HEIGHT_PX,
} from "../hooks/useSettings";
import { pinWidgetToDesktop } from "../services/desktopStore";
import { setSodiumDragData } from "../utils/sodiumDragData";
import { Channel } from "../types";
import { galleryDB, GalleryMediaItem } from "../services/galleryStorage";
import { showAppToast } from "../utils/toast";
import { formatOsClockParts, loadOdionSettings } from "../services/odionStorage";
import {
  Fluent3DCraftmineIcon,
  Fluent3DDrawsIcon,
  Fluent3DPhotopeaIcon,
  Fluent3DHtmlWriterIcon,
  Fluent3DScreenbugIcon,
  Fluent3DCameraIcon,
  Fluent3DNotesIcon,
  Fluent3DNotepadIcon,
  Fluent3DGalleryIcon,
  Fluent3DWatchPreviewIcon,
} from "./Fluent3DIcons";
import { useCityWeather } from "../hooks/useCityWeather";
import { NotesQuickWidget, getActiveNotesWidgetPlainText } from "./NotesQuickWidget";
import { dispatchOpenInSlateboard } from "../utils/fileAssociations";
import { WindowsContextMenu, type WindowsContextMenuItem } from "./WindowsContextMenu";

export type WidgetId =
  | "calendar"
  | "weather"
  | "clock"
  | "notes"
  | "photos"
  | "markets"
  | "tips"
  | "games"
  | "phone-link"
  | "daily-wonder"
  | "daily-discovery"
  | "countdown"
  | "timer"
  | "focus-session"
  | "watchlist"
  | "sports"
  | "events"
  | "todays-moment";

export type CalendarSmallStyle = "red-header" | "minimal" | "month";

export interface CityWeather {
  id: string;
  city: string;
  temp: number;
  condition: "cloudy" | "sunny" | "rain";
  conditionLabel: string;
  summary: string;
  aqi: string;
  humidity: number;
  wind: string;
  hourly: Array<{ time: string; temp: number; rain: number }>;
  daily: Array<{
    day: string;
    icon: "rain" | "partly" | "sunny";
    high: number;
    low: number;
    rain: number;
  }>;
}

export const CITY_WEATHER_DATA: CityWeather[] = [
  {
    id: "hanoi",
    city: "Hà Nội",
    temp: 21,
    condition: "cloudy",
    conditionLabel: "Cloudy",
    summary: "Cool breeze tonight with scattered light clouds.",
    aqi: "Moderate air quality",
    humidity: 72,
    wind: "14 km/h E",
    hourly: [
      { time: "12 AM", temp: 20, rain: 15 },
      { time: "1 AM", temp: 20, rain: 18 },
      { time: "2 AM", temp: 19, rain: 20 },
      { time: "3 AM", temp: 19, rain: 22 },
      { time: "4 AM", temp: 19, rain: 25 },
    ],
    daily: [
      { day: "Fri", icon: "partly", high: 23, low: 18, rain: 18 },
      { day: "Sat", icon: "sunny", high: 25, low: 18, rain: 5 },
      { day: "Sun", icon: "sunny", high: 26, low: 19, rain: 4 },
      { day: "Mon", icon: "partly", high: 24, low: 19, rain: 20 },
      { day: "Tue", icon: "rain", high: 22, low: 17, rain: 55 },
    ],
  },
  {
    id: "hcmc",
    city: "TP. Hồ Chí Minh",
    temp: 32,
    condition: "sunny",
    conditionLabel: "Sunny",
    summary: "Warm and mostly sunny throughout the afternoon.",
    aqi: "Good air quality",
    humidity: 58,
    wind: "12 km/h SE",
    hourly: [
      { time: "12 AM", temp: 27, rain: 8 },
      { time: "1 AM", temp: 27, rain: 6 },
      { time: "2 AM", temp: 26, rain: 5 },
      { time: "3 AM", temp: 26, rain: 5 },
      { time: "4 AM", temp: 25, rain: 7 },
    ],
    daily: [
      { day: "Fri", icon: "sunny", high: 33, low: 25, rain: 10 },
      { day: "Sat", icon: "sunny", high: 34, low: 25, rain: 12 },
      { day: "Sun", icon: "partly", high: 32, low: 24, rain: 24 },
      { day: "Mon", icon: "rain", high: 31, low: 24, rain: 52 },
      { day: "Tue", icon: "partly", high: 32, low: 25, rain: 18 },
    ],
  },
  {
    id: "danang",
    city: "Đà Nẵng",
    temp: 25,
    condition: "rain",
    conditionLabel: "Light rain",
    summary: "Coastal showers tapering off by early morning.",
    aqi: "Good air quality",
    humidity: 81,
    wind: "19 km/h NE",
    hourly: [
      { time: "12 AM", temp: 24, rain: 62 },
      { time: "1 AM", temp: 24, rain: 58 },
      { time: "2 AM", temp: 23, rain: 45 },
      { time: "3 AM", temp: 23, rain: 36 },
      { time: "4 AM", temp: 23, rain: 30 },
    ],
    daily: [
      { day: "Fri", icon: "rain", high: 26, low: 22, rain: 65 },
      { day: "Sat", icon: "partly", high: 27, low: 22, rain: 28 },
      { day: "Sun", icon: "sunny", high: 29, low: 23, rain: 10 },
      { day: "Mon", icon: "sunny", high: 29, low: 23, rain: 8 },
      { day: "Tue", icon: "partly", high: 28, low: 22, rain: 22 },
    ],
  },
];

export type WidgetSize = "small" | "wide" | "large";

export const WIDGET_SIZE_OPTIONS: Array<{
  id: WidgetSize;
  label: string;
  shortLabel: string;
  dimensions: string;
}> = [
  { id: "small", label: "Small (2x2)", shortLabel: "Small", dimensions: "2x2" },
  { id: "wide", label: "Wide (2x4)", shortLabel: "Wide", dimensions: "2x4" },
  { id: "large", label: "Large (4x4)", shortLabel: "Large", dimensions: "4x4" },
];

export function getDefaultWidgetSize(id: WidgetId): WidgetSize {
  if (id === "photos") return "large";
  if (
    id === "weather" ||
    id === "markets" ||
    id === "daily-wonder" ||
    id === "notes" ||
    id === "calendar"
  )
    return "wide";
  return "small";
}

export function getWidgetSize(
  prefs: Pick<WidgetsPreferences, "widgetSizes">,
  id: WidgetId,
): WidgetSize {
  const saved = prefs.widgetSizes?.[id];
  if (saved === "small" || saved === "wide" || saved === "large") {
    return saved;
  }
  return getDefaultWidgetSize(id);
}

export function getWidgetShortLabel(id: WidgetId | string): string {
  switch (id) {
    case "calendar":
      return "Calendar";
    case "clock":
      return "Clock";
    case "games":
      return "Games";
    case "focus-session":
      return "Focus";
    case "events":
      return "Events";
    default:
      return WIDGET_CATALOG.find((c) => c.id === id)?.title || id;
  }
}

export interface WidgetsPreferences {
  enabledWidgets: WidgetId[];
  discoverEnabled: boolean;
  openOnHover: boolean;
  selectedCityId: string;
  newLookDiscover: boolean;
  clockMode?: "analog" | "digital";
  calendarSmallStyle?: CalendarSmallStyle;
  clockSeeded?: boolean;
  notesSeeded?: boolean;
  calendarSeeded?: boolean;
  layoutV2Seeded?: boolean;
  widgetSizes?: Partial<Record<WidgetId, WidgetSize>>;
  notificationsEnabled: {
    weatherAlerts: boolean;
    breakingNews: boolean;
    sportsScores: boolean;
  };
}

export const WIDGETS_STORAGE_KEY = "sparkle_widgets_board_v1";

const LEGACY_DEFAULT_ENABLED_WIDGETS: WidgetId[] = [
  "weather",
  "clock",
  "photos",
  "markets",
  "tips",
  "games",
  "phone-link",
  "daily-wonder",
  "daily-discovery",
];

export const DEFAULT_WIDGETS_PREFS: WidgetsPreferences = {
  enabledWidgets: ["calendar", "clock", "tips", "notes", "weather", "photos"],
  discoverEnabled: false,
  openOnHover: false,
  selectedCityId: "hanoi",
  newLookDiscover: false,
  clockMode: "analog",
  calendarSmallStyle: "red-header",
  clockSeeded: true,
  notesSeeded: true,
  calendarSeeded: true,
  layoutV2Seeded: true,
  widgetSizes: {
    calendar: "wide",
    clock: "small",
    tips: "small",
    notes: "wide",
    weather: "wide",
    photos: "large",
  },
  notificationsEnabled: {
    weatherAlerts: true,
    breakingNews: false,
    sportsScores: false,
  },
};

export function loadWidgetsPrefs(): WidgetsPreferences {
  try {
    const raw = localStorage.getItem(WIDGETS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      const rawEnabled: WidgetId[] = Array.isArray(parsed.enabledWidgets)
        ? [...parsed.enabledWidgets]
        : [...DEFAULT_WIDGETS_PREFS.enabledWidgets];
      const isExactLegacyDefault =
        !parsed.layoutV2Seeded &&
        rawEnabled.length === LEGACY_DEFAULT_ENABLED_WIDGETS.length &&
        LEGACY_DEFAULT_ENABLED_WIDGETS.every((w, i) => rawEnabled[i] === w);

      const enabledWidgets = isExactLegacyDefault
        ? [...DEFAULT_WIDGETS_PREFS.enabledWidgets]
        : rawEnabled;
      const clockMode = isExactLegacyDefault
        ? "analog"
        : parsed.clockMode === "digital"
          ? "digital"
          : "analog";

      let clockSeeded = Boolean(parsed.clockSeeded);
      if (!clockSeeded && !enabledWidgets.includes("clock")) {
        const weatherIdx = enabledWidgets.indexOf("weather");
        enabledWidgets.splice(weatherIdx >= 0 ? weatherIdx + 1 : 0, 0, "clock");
        clockSeeded = true;
      }

      let notesSeeded = Boolean(parsed.notesSeeded);
      if (parsed.layoutV2Seeded && !notesSeeded && !enabledWidgets.includes("notes")) {
        const tipsIdx = enabledWidgets.indexOf("tips");
        const insertIdx = tipsIdx >= 0 ? tipsIdx + 1 : Math.min(2, enabledWidgets.length);
        enabledWidgets.splice(insertIdx, 0, "notes");
        notesSeeded = true;
      }

      let calendarSeeded = Boolean(parsed.calendarSeeded);
      if (parsed.layoutV2Seeded && !calendarSeeded && !enabledWidgets.includes("calendar")) {
        enabledWidgets.unshift("calendar");
        calendarSeeded = true;
      }

      const calendarSmallStyle: CalendarSmallStyle =
        parsed.calendarSmallStyle === "minimal" || parsed.calendarSmallStyle === "month"
          ? parsed.calendarSmallStyle
          : "red-header";

      const rawSizes =
        parsed.widgetSizes && typeof parsed.widgetSizes === "object" ? parsed.widgetSizes : {};

      return {
        ...DEFAULT_WIDGETS_PREFS,
        ...parsed,
        selectedCityId: CITY_WEATHER_DATA.some((city) => city.id === parsed.selectedCityId)
          ? parsed.selectedCityId
          : "hanoi",
        clockMode,
        calendarSmallStyle,
        clockSeeded,
        notesSeeded: parsed.layoutV2Seeded ? true : notesSeeded,
        calendarSeeded: true,
        layoutV2Seeded: true,
        widgetSizes: {
          ...DEFAULT_WIDGETS_PREFS.widgetSizes,
          ...rawSizes,
        },
        enabledWidgets,
        notificationsEnabled: {
          ...DEFAULT_WIDGETS_PREFS.notificationsEnabled,
          ...(parsed.notificationsEnabled || {}),
        },
      };
    }
  } catch {}
  return DEFAULT_WIDGETS_PREFS;
}

export function saveWidgetsPrefs(prefs: WidgetsPreferences) {
  try {
    localStorage.setItem(WIDGETS_STORAGE_KEY, JSON.stringify(prefs));
    window.dispatchEvent(new CustomEvent("sparkle:widgets-prefs-changed", { detail: prefs }));
  } catch {}
}

export interface WidgetCatalogEntry {
  id: WidgetId;
  title: string;
  description: string;
  accentColor: string;
  size: "compact" | "wide";
}

export const WIDGET_CATALOG: WidgetCatalogEntry[] = [
  {
    id: "calendar",
    title: "Calendar",
    description: "iOS/macOS-style date card, full month grid, and daily weather.",
    accentColor: "#e11d48",
    size: "wide",
  },
  {
    id: "games",
    title: "Casual Games",
    description: "Quick-launch mini games & Sodium Play apps.",
    accentColor: "#8b5cf6",
    size: "compact",
  },
  {
    id: "clock",
    title: "Calendar and Clock",
    description: "Live Analog and Digital clock with date and local time.",
    accentColor: "#0078d4",
    size: "compact",
  },
  {
    id: "countdown",
    title: "Countdown",
    description: "Track days remaining until your important milestones.",
    accentColor: "#0078d4",
    size: "compact",
  },
  {
    id: "daily-discovery",
    title: "Daily Discovery",
    description: "Daily trivia, fun facts, and interactive quizzes.",
    accentColor: "#0ea5e9",
    size: "compact",
  },
  {
    id: "daily-wonder",
    title: "Daily Wonder",
    description: "Curated scenic clips & live TV highlights.",
    accentColor: "#6366f1",
    size: "wide",
  },
  {
    id: "events",
    title: "Events Near You",
    description: "Upcoming broadcast premieres & community events.",
    accentColor: "#f97316",
    size: "compact",
  },
  {
    id: "focus-session",
    title: "Focus session",
    description: "Stay in flow with a built-in Pomodoro focus timer.",
    accentColor: "#10b981",
    size: "compact",
  },
  {
    id: "notes",
    title: "Notes",
    description: "Jot down quick notes synced with Sodium Notes.",
    accentColor: "#f59e0b",
    size: "wide",
  },
  {
    id: "phone-link",
    title: "Phone Link",
    description: "Use your mobile device notifications and calls from PC.",
    accentColor: "#0284c7",
    size: "compact",
  },
  {
    id: "photos",
    title: "Photos",
    description: "Surface highlights from your Sodium Gallery.",
    accentColor: "#0078d4",
    size: "compact",
  },
  {
    id: "sports",
    title: "Sports",
    description: "Follow live scores and tournament standings.",
    accentColor: "#ec4899",
    size: "compact",
  },
  {
    id: "timer",
    title: "Timer",
    description: "Quick preset countdown timers right on your board.",
    accentColor: "#0078d4",
    size: "compact",
  },
  {
    id: "tips",
    title: "Tips",
    description: "Discover keyboard shortcuts and Sodium tips.",
    accentColor: "#f59e0b",
    size: "compact",
  },
  {
    id: "todays-moment",
    title: "Today's Moment",
    description: "Daily inspiration and calm reflection.",
    accentColor: "#a855f7",
    size: "compact",
  },
  {
    id: "watchlist",
    title: "Watchlist",
    description: "Monitor global indices, VN-Index, gold, and crypto.",
    accentColor: "#16a34a",
    size: "compact",
  },
  {
    id: "weather",
    title: "Weather",
    description: "Hourly & 5-day forecast for your selected city.",
    accentColor: "#f59e0b",
    size: "wide",
  },
  {
    id: "markets",
    title: "Markets",
    description: "At-a-glance S&P 500, DOW, and NASDAQ quotes.",
    accentColor: "#16a34a",
    size: "wide",
  },
];

// Crisp WinUI 3 / Fluent 3D Weather SVGs
export const FluentWeatherIcon: React.FC<{
  type: "cloudy" | "sunny" | "rain" | "partly";
  className?: string;
}> = ({ type, className = "w-11 h-11" }) => {
  if (type === "sunny") {
    return (
      <svg className={`${className} fluent-3d-icon shrink-0`} viewBox="0 0 48 48" fill="none">
        <defs>
          <radialGradient id="w_sun_core" cx="38%" cy="32%" r="65%">
            <stop offset="0%" stopColor="#FEF08A" />
            <stop offset="55%" stopColor="#F59E0B" />
            <stop offset="100%" stopColor="#EA580C" />
          </radialGradient>
        </defs>
        <circle cx="24" cy="24" r="15" fill="url(#w_sun_core)" />
      </svg>
    );
  }
  if (type === "rain") {
    return (
      <svg className={`${className} fluent-3d-icon shrink-0`} viewBox="0 0 48 48" fill="none">
        <defs>
          <linearGradient
            id="w_rain_cloud"
            x1="0"
            y1="8"
            x2="0"
            y2="34"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#E2E8F0" />
            <stop offset="100%" stopColor="#94A3B8" />
          </linearGradient>
          <radialGradient id="w_rain_sun" cx="40%" cy="40%" r="60%">
            <stop offset="0%" stopColor="#FDE047" />
            <stop offset="100%" stopColor="#F59E0B" />
          </radialGradient>
        </defs>
        <circle cx="31" cy="15" r="8" fill="url(#w_rain_sun)" />
        <path
          d="M15 33h19.5a7.5 7.5 0 0 0 1.4-14.87A10.5 10.5 0 0 0 15.6 16.5a8.5 8.5 0 0 0-.6 16.5Z"
          fill="url(#w_rain_cloud)"
        />
        <path
          d="M18 37l-2 5M25 37l-2 5M32 37l-2 5"
          stroke="#38BDF8"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
      </svg>
    );
  }
  if (type === "partly") {
    return (
      <svg className={`${className} fluent-3d-icon shrink-0`} viewBox="0 0 48 48" fill="none">
        <defs>
          <radialGradient id="w_partly_sun" cx="35%" cy="35%" r="65%">
            <stop offset="0%" stopColor="#FDE047" />
            <stop offset="100%" stopColor="#F59E0B" />
          </radialGradient>
          <linearGradient
            id="w_partly_cloud"
            x1="12"
            y1="16"
            x2="36"
            y2="36"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="100%" stopColor="#CBD5E1" />
          </linearGradient>
        </defs>
        <circle cx="30" cy="17" r="9.5" fill="url(#w_partly_sun)" />
        <path
          d="M14 35h19a7.5 7.5 0 0 0 1.3-14.88A10 10 0 0 0 15.1 19a8 8 0 0 0-1.1 16Z"
          fill="url(#w_partly_cloud)"
        />
      </svg>
    );
  }
  return (
    <svg className={`${className} fluent-3d-icon shrink-0`} viewBox="0 0 48 48" fill="none">
      <defs>
        <linearGradient
          id="w_cloud_back"
          x1="12"
          y1="10"
          x2="36"
          y2="36"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#F1F5F9" />
          <stop offset="60%" stopColor="#CBD5E1" />
          <stop offset="100%" stopColor="#94A3B8" />
        </linearGradient>
        <linearGradient
          id="w_cloud_front"
          x1="10"
          y1="18"
          x2="38"
          y2="38"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#BFD0E5" />
        </linearGradient>
      </defs>
      <path
        d="M15 34h20a8 8 0 0 0 1.4-15.87A11 11 0 0 0 15.5 16.4 9 9 0 0 0 15 34Z"
        fill="url(#w_cloud_back)"
      />
      <path
        d="M12 36h21a7 7 0 0 0 1.2-13.9A9.5 9.5 0 0 0 16 20.5a7.8 7.8 0 0 0-4 15.5Z"
        fill="url(#w_cloud_front)"
      />
    </svg>
  );
};

// Countdown Ring Component
export const CountdownRing: React.FC<{ daysLeft: number; totalDays?: number; size?: number }> = ({
  daysLeft,
  totalDays = 2000,
  size = 152,
}) => {
  const segments = 32;
  const activeCount = Math.max(
    2,
    Math.min(segments, Math.round(((totalDays - daysLeft) / totalDays) * segments) + 5),
  );
  const cx = size / 2;
  const cy = size / 2;
  const rInner = size * 0.34;
  const rOuter = size * 0.44;

  return (
    <div
      className="relative flex items-center justify-center"
      style={{ width: size, height: size }}
    >
      <svg className="w-full h-full fluent-3d-icon" viewBox={`0 0 ${size} ${size}`}>
        {Array.from({ length: segments }).map((_, i) => {
          const angle = ((i / segments) * 360 - 90) * (Math.PI / 180);
          const x1 = cx + Math.cos(angle) * rInner;
          const y1 = cy + Math.sin(angle) * rInner;
          const x2 = cx + Math.cos(angle) * rOuter;
          const y2 = cy + Math.sin(angle) * rOuter;
          const isLit = i < activeCount;
          return (
            <line
              key={i}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke={isLit ? "#0078D4" : "rgba(148,163,184,0.35)"}
              strokeWidth={4.2}
              strokeLinecap="round"
            />
          );
        })}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
        <span className="text-[18px] font-semibold tabular-nums tracking-tight">
          {daysLeft} days
        </span>
      </div>
    </div>
  );
};

export const CLOCK_MODE_OPTIONS: Array<{ id: "analog" | "digital"; label: string }> = [
  { id: "analog", label: "Analog" },
  { id: "digital", label: "Digital" },
];

function getSquircleEdgeRadius(angleRad: number, halfExtent: number, cornerRadius: number): number {
  const ax = Math.abs(Math.cos(angleRad));
  const ay = Math.abs(Math.sin(angleRad));
  const inner = Math.max(0, halfExtent - cornerRadius);

  if (ax > 1e-6 && (halfExtent / ax) * ay <= inner) {
    return halfExtent / ax;
  }
  if (ay > 1e-6 && (halfExtent / ay) * ax <= inner) {
    return halfExtent / ay;
  }

  const b = (ax + ay) * inner;
  const c = 2 * inner * inner - cornerRadius * cornerRadius;
  return b + Math.sqrt(Math.max(0, b * b - c));
}

// Shared Live Analog & Digital Squircle Clock Widget Face
export const ClockWidgetFace: React.FC<{
  mode: "analog" | "digital";
  now: Date;
  isLightMode: boolean;
  compact?: boolean;
  fullFace?: boolean;
}> = ({ mode, now, isLightMode, compact = false, fullFace = false }) => {
  const [clockPrefs, setClockPrefs] = useState(() => loadOdionSettings());

  useEffect(() => {
    const syncPrefs = () => setClockPrefs(loadOdionSettings());
    window.addEventListener("sparkle:pc-settings-updated", syncPrefs);
    window.addEventListener("storage", syncPrefs);
    return () => {
      window.removeEventListener("sparkle:pc-settings-updated", syncPrefs);
      window.removeEventListener("storage", syncPrefs);
    };
  }, []);

  const parts = formatOsClockParts(clockPrefs, now);
  const hours = parts.hours24;
  const minutes = parts.minutes;
  const seconds = parts.seconds;
  const ampm = parts.ampm;

  const secDeg = seconds * 6;
  const minDeg = minutes * 6 + seconds * 0.1;
  const hourDeg = (hours % 12) * 30 + minutes * 0.5;

  const dateLine = parts.longDate.replace(/,\s*\d{4}$/, "");
  const timeZoneName = parts.timeZone;
  const displayTime = clockPrefs.use24HourClock ? parts.timeWithoutPeriod : parts.hour12Text;

  const tickColorMajor = isLightMode ? "#4b5563" : "#e4e4e7";
  const tickColorMinor = isLightMode ? "#cbd5e1" : "rgba(255,255,255,0.24)";
  const handMainColor = isLightMode ? "#111827" : "#f8fafc";
  const secondHandColor = "#ff9500";

  const renderDialSvg = (sizeClassName: string) => {
    if (mode === "digital") {
      return (
        <svg
          viewBox="0 0 200 200"
          data-clock-face="digital"
          className={sizeClassName}
          aria-label={`Digital clock showing ${clockPrefs.use24HourClock ? parts.timeWithoutPeriod : `${parts.hour12Text} ${ampm}`}`}
        >
          {Array.from({ length: 60 }).map((_, idx) => {
            const angleRad = ((idx * 6 - 90) * Math.PI) / 180;
            const rOuter = getSquircleEdgeRadius(angleRad, 95.5, 24);
            const rInner = rOuter - 8.5;
            const isElapsed = idx <= seconds;
            const remainSpan = Math.max(1, 59 - seconds);
            const remainProgress = (idx - seconds) / remainSpan;
            const strokeColor = isElapsed
              ? isLightMode
                ? "#52525b"
                : "#f4f4f5"
              : isLightMode
                ? `rgba(113, 113, 122, ${(0.18 + remainProgress * 0.34).toFixed(2)})`
                : `rgba(255, 255, 255, ${(0.16 + remainProgress * 0.24).toFixed(2)})`;
            return (
              <line
                key={idx}
                data-clock-tick={isElapsed ? "active" : "muted"}
                x1={100 + Math.cos(angleRad) * rInner}
                y1={100 + Math.sin(angleRad) * rInner}
                x2={100 + Math.cos(angleRad) * rOuter}
                y2={100 + Math.sin(angleRad) * rOuter}
                stroke={strokeColor}
                strokeWidth="2.8"
                strokeLinecap="round"
              />
            );
          })}
          <text
            x="100"
            y={clockPrefs.use24HourClock ? "102" : "96"}
            textAnchor="middle"
            dominantBaseline="central"
            fill={isLightMode ? "#09090b" : "#ffffff"}
            fontSize={displayTime.length >= 5 ? "78" : "84"}
            fontWeight="700"
            letterSpacing="-1.5"
            style={{
              fontFamily:
                "'Barlow Condensed', 'DIN Condensed', 'Arial Narrow', system-ui, sans-serif",
              fontVariantNumeric: "tabular-nums",
            }}
          >
            {displayTime}
          </text>
          {!clockPrefs.use24HourClock && (
            <text
              x="100"
              y="148"
              textAnchor="middle"
              dominantBaseline="central"
              fill={isLightMode ? "#71717a" : "rgba(255,255,255,0.65)"}
              fontSize="14"
              fontWeight="700"
              letterSpacing="1.6"
            >
              {ampm}
            </text>
          )}
        </svg>
      );
    }

    return (
      <svg
        viewBox="0 0 200 200"
        data-clock-face="analog"
        className={sizeClassName}
        aria-label={`Analog clock showing ${clockPrefs.use24HourClock ? parts.timeWithoutPeriod : `${parts.hour12Text} ${ampm}`}`}
      >
        {Array.from({ length: 60 }).map((_, idx) => {
          const angleRad = ((idx * 6 - 90) * Math.PI) / 180;
          const isHourTick = idx % 5 === 0;
          const rOuter = getSquircleEdgeRadius(angleRad, 95.5, 24);
          const rInner = rOuter - (isHourTick ? 19 : 9.5);
          return (
            <line
              key={idx}
              data-clock-tick={isHourTick ? "hour" : "minute"}
              x1={100 + Math.cos(angleRad) * rInner}
              y1={100 + Math.sin(angleRad) * rInner}
              x2={100 + Math.cos(angleRad) * rOuter}
              y2={100 + Math.sin(angleRad) * rOuter}
              stroke={isHourTick ? tickColorMajor : tickColorMinor}
              strokeWidth={isHourTick ? 3.5 : 2.1}
              strokeLinecap="round"
            />
          );
        })}
        {[
          { label: "12", x: 100, y: 44 },
          { label: "3", x: 157, y: 101 },
          { label: "6", x: 100, y: 157 },
          { label: "9", x: 43, y: 101 },
        ].map((num) => (
          <text
            key={num.label}
            x={num.x}
            y={num.y}
            textAnchor="middle"
            dominantBaseline="central"
            fill={tickColorMajor}
            fontSize="27"
            fontWeight="600"
            style={{
              fontFamily: "'Segoe UI Variable Display', 'Be Vietnam Pro', system-ui, sans-serif",
            }}
          >
            {num.label}
          </text>
        ))}
        <line
          x1="100"
          y1="100"
          x2="100"
          y2="52"
          stroke={handMainColor}
          strokeWidth="8.5"
          strokeLinecap="round"
          transform={`rotate(${hourDeg} 100 100)`}
        />
        <line
          x1="100"
          y1="100"
          x2="100"
          y2="27"
          stroke={handMainColor}
          strokeWidth="7.5"
          strokeLinecap="round"
          transform={`rotate(${minDeg} 100 100)`}
        />
        <circle cx="100" cy="100" r="6.5" fill={handMainColor} />
        <line
          x1="100"
          y1="120"
          x2="100"
          y2="19"
          stroke={secondHandColor}
          strokeWidth="3.5"
          strokeLinecap="round"
          transform={`rotate(${secDeg} 100 100)`}
        />
        <circle cx="100" cy="100" r="3.8" fill={secondHandColor} />
      </svg>
    );
  };

  if (fullFace) {
    return (
      <div className="w-full h-full p-2.5 flex items-center justify-center">
        {renderDialSvg("w-full h-full")}
      </div>
    );
  }

  return (
    <div className={`flex items-center ${compact ? "gap-3 py-0" : "gap-3.5 py-0.5"}`}>
      <div
        className={`${compact ? "w-[104px] h-[104px]" : "w-[126px] h-[126px]"} rounded-[16px] p-1 shrink-0 flex items-center justify-center`}
        style={{
          backgroundColor: isLightMode ? "rgba(255,255,255,0.94)" : "rgba(255,255,255,0.06)",
          boxShadow: isLightMode
            ? "inset 0 0 0 1px rgba(0,0,0,0.05), 0 2px 8px rgba(0,0,0,0.06)"
            : "inset 0 0 0 1px rgba(255,255,255,0.08)",
        }}
      >
        {renderDialSvg("w-full h-full")}
      </div>

      <div className="min-w-0 flex-1 space-y-0.5">
        <div
          className={`${compact ? "text-[18px]" : "text-[22px]"} font-semibold tabular-nums leading-tight`}
        >
          {displayTime}{" "}
          {!clockPrefs.use24HourClock && <span className="text-[12px] font-semibold">{ampm}</span>}
        </div>
        <div className={`${compact ? "text-[12.5px]" : "text-[13.5px]"} font-medium truncate`}>
          {dateLine}
        </div>
        <div
          className="text-[11.5px] truncate"
          style={{
            color: isLightMode ? "rgba(17,24,39,0.58)" : "rgba(255,255,255,0.62)",
          }}
        >
          {timeZoneName}
        </div>
      </div>
    </div>
  );
};

export interface CalendarGridCell {
  day: number;
  inMonth: boolean;
  isToday: boolean;
  key: string;
}

export function buildCalendarGridCells(now: Date): CalendarGridCell[] {
  const year = now.getFullYear();
  const month = now.getMonth();
  const todayDate = now.getDate();
  const firstDayOfMonth = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const daysInPrevMonth = new Date(year, month, 0).getDate();
  const totalCells = Math.ceil((firstDayOfMonth + daysInMonth) / 7) * 7;
  const cells: CalendarGridCell[] = [];

  for (let i = 0; i < totalCells; i++) {
    if (i < firstDayOfMonth) {
      const prevDay = daysInPrevMonth - (firstDayOfMonth - 1 - i);
      cells.push({ day: prevDay, inMonth: false, isToday: false, key: `prev-${prevDay}` });
    } else if (i < firstDayOfMonth + daysInMonth) {
      const curDay = i - firstDayOfMonth + 1;
      cells.push({
        day: curDay,
        inMonth: true,
        isToday: curDay === todayDate,
        key: `cur-${curDay}`,
      });
    } else {
      const nextDay = i - (firstDayOfMonth + daysInMonth) + 1;
      cells.push({ day: nextDay, inMonth: false, isToday: false, key: `next-${nextDay}` });
    }
  }
  return cells;
}

export const CALENDAR_STYLE_OPTIONS: Array<{ id: CalendarSmallStyle; label: string }> = [
  { id: "red-header", label: "Red Header" },
  { id: "minimal", label: "Minimal" },
  { id: "month", label: "Month Grid" },
];

export const CalendarWidgetFace: React.FC<{
  size: WidgetSize;
  now: Date;
  smallStyle?: CalendarSmallStyle;
  isLightMode: boolean;
  activeWeather?: CityWeather;
  isPreview?: boolean;
  headerMenu?: React.ReactNode;
  onOpenCalendar?: () => void;
  compactDesktop?: boolean;
}> = ({
  size,
  now,
  smallStyle = "red-header",
  isLightMode,
  activeWeather,
  isPreview = false,
  headerMenu,
  onOpenCalendar,
  compactDesktop = false,
}) => {
  const monthUpper = now.toLocaleDateString("en-US", { month: "long" }).toUpperCase();
  const weekdayName = now.toLocaleDateString("en-US", { weekday: "long" });
  const dayNumber = now.getDate();
  const yearNumber = now.getFullYear();
  const todayWeekday = now.getDay();
  const monthIdx = now.getMonth();
  const cells = useMemo(
    () => buildCalendarGridCells(new Date(yearNumber, monthIdx, dayNumber)),
    [yearNumber, monthIdx, dayNumber],
  );

  const mutedTextColor = isLightMode ? "rgba(17, 24, 39, 0.56)" : "rgba(255, 255, 255, 0.58)";
  const weekdayRedColor = isLightMode ? "#e11d48" : "#fb7185";
  const activeWeekdayBlueColor = isLightMode ? "#2563eb" : "#60a5fa";
  const todayHigh = activeWeather?.daily[0]?.high ?? activeWeather?.temp ?? 25;
  const todayLow = activeWeather?.daily[0]?.low ?? Math.max(10, (activeWeather?.temp ?? 25) - 5);

  const surfaceBaseCls = compactDesktop
    ? "h-full flex rounded-[20px] overflow-hidden border-0 bg-white/95 dark:bg-[#1e222b]/90 relative transition-all"
    : "rounded-[20px] overflow-hidden border-0 bg-white/88 dark:bg-[#1e222b]/88 backdrop-blur-2xl shadow-[0_12px_32px_rgba(0,0,0,0.18),0_2px_8px_rgba(0,0,0,0.08)] dark:shadow-[0_14px_36px_rgba(0,0,0,0.45)] h-full flex relative transition-all";

  if (size === "small") {
    if (smallStyle === "month") {
      return (
        <div
          data-widget-size={size}
          data-calendar-widget="month"
          className={`${surfaceBaseCls} flex-col ${compactDesktop ? "p-2.5" : "p-3.5"}`}
        >
          <div
            className={`flex items-center justify-between gap-1 ${compactDesktop ? "mb-1" : "mb-1.5"}`}
          >
            <button
              type="button"
              onClick={() => !isPreview && onOpenCalendar?.()}
              className="flex items-baseline gap-1.5 text-left cursor-pointer border-none bg-transparent p-0 min-w-0"
            >
              <span
                className={`${compactDesktop ? "text-[10.5px]" : "text-[12px]"} font-bold tracking-[0.04em] uppercase truncate`}
              >
                {monthUpper}
              </span>
              <span
                className={`${compactDesktop ? "text-[10.5px]" : "text-[12px]"} font-bold tabular-nums`}
                style={{ color: weekdayRedColor }}
              >
                {yearNumber}
              </span>
            </button>
            {headerMenu}
          </div>
          <div
            onClick={() => !isPreview && onOpenCalendar?.()}
            className="flex-1 min-h-0 flex flex-col justify-center cursor-pointer"
          >
            <div
              className={`grid grid-cols-7 gap-0.5 text-center ${compactDesktop ? "text-[8.5px] mb-0.5" : "text-[10px] mb-1"} font-bold`}
            >
              {["S", "M", "T", "W", "T", "F", "S"].map((d, idx) => (
                <span
                  key={`${d}-${idx}`}
                  style={{ color: idx === todayWeekday ? activeWeekdayBlueColor : mutedTextColor }}
                >
                  {d}
                </span>
              ))}
            </div>
            <div
              className={`grid grid-cols-7 gap-y-0.5 gap-x-0.5 text-center ${compactDesktop ? "text-[9.5px]" : "text-[11px]"} font-medium tabular-nums`}
            >
              {cells.map((cell) => (
                <span
                  key={cell.key}
                  className={`${compactDesktop ? "h-[15px] w-[15px]" : "h-[19px] w-[19px]"} mx-auto flex items-center justify-center rounded-[5px] ${
                    cell.isToday
                      ? "bg-[#2563eb] dark:bg-[#0a84ff] text-white font-bold shadow-xs"
                      : cell.inMonth
                        ? ""
                        : "opacity-30"
                  }`}
                >
                  {cell.day}
                </span>
              ))}
            </div>
          </div>
        </div>
      );
    }

    if (smallStyle === "minimal") {
      return (
        <div
          data-widget-size={size}
          data-calendar-widget="minimal"
          className={`${surfaceBaseCls} flex-col ${compactDesktop ? "p-2.5" : "p-3.5"}`}
        >
          {headerMenu && <div className="absolute top-2.5 right-2.5 z-20">{headerMenu}</div>}
          <button
            type="button"
            onClick={() => !isPreview && onOpenCalendar?.()}
            className="flex-1 flex flex-col items-center justify-center text-center cursor-pointer border-none bg-transparent p-0"
          >
            <span
              className={`${compactDesktop ? "text-[11px]" : "text-[13px]"} font-bold tracking-[0.06em] uppercase`}
              style={{ color: mutedTextColor }}
            >
              {monthUpper}
            </span>
            <span
              className={`${compactDesktop ? "text-[14.5px]" : "text-[18px]"} font-semibold leading-tight mt-0.5`}
              style={{ color: weekdayRedColor }}
            >
              {weekdayName}
            </span>
            <span
              className={`${compactDesktop ? "text-[58px] mt-1" : "text-[74px] mt-1.5"} font-normal leading-[0.9] tracking-tight tabular-nums`}
            >
              {dayNumber}
            </span>
          </button>
        </div>
      );
    }

    // Default Apple / Fantastical Red-Header Small (2x2)
    return (
      <div
        data-widget-size={size}
        data-calendar-widget="red-header"
        className={`${surfaceBaseCls} flex-col`}
      >
        <div
          className={`${compactDesktop ? "rounded-t-[20px] h-[28px] px-2.5" : "rounded-t-[20px] h-[36px] px-3.5"} flex items-center justify-between gap-2 shrink-0`}
          style={{
            background: "linear-gradient(180deg, #E34234 0%, #CD2B1F 100%)",
          }}
        >
          <span
            className={`${compactDesktop ? "text-[11.5px]" : "text-[13.5px]"} font-bold tracking-[0.06em] uppercase truncate`}
            style={{
              color: "#ffffff",
              textShadow: "0 1px 1px rgba(0,0,0,0.16)",
            }}
          >
            {monthUpper}
          </span>
          {headerMenu && <div className="text-white shrink-0">{headerMenu}</div>}
        </div>
        <button
          type="button"
          onClick={() => !isPreview && onOpenCalendar?.()}
          className="flex-1 min-h-0 flex flex-col items-center justify-center px-2 pt-0.5 pb-1.5 text-center cursor-pointer border-none bg-transparent"
        >
          <span
            className={`${compactDesktop ? "text-[64px]" : "text-[88px]"} font-semibold leading-[0.86] tracking-[-0.04em] tabular-nums`}
          >
            {dayNumber}
          </span>
          <span
            className={`${compactDesktop ? "text-[15px] mt-1" : "text-[20px] mt-1.5"} font-semibold leading-tight opacity-90`}
          >
            {weekdayName}
          </span>
        </button>
      </div>
    );
  }

  if (size === "wide") {
    return (
      <div
        data-widget-size={size}
        data-calendar-widget="wide"
        className={`${surfaceBaseCls} flex-row items-stretch gap-3 p-3.5 sm:p-4`}
      >
        {headerMenu && <div className="absolute top-2.5 right-2.5 z-20">{headerMenu}</div>}
        <button
          type="button"
          onClick={() => !isPreview && onOpenCalendar?.()}
          className="w-[37%] min-w-[126px] flex flex-col justify-between py-0.5 text-left cursor-pointer border-none bg-transparent p-0"
        >
          <div>
            <div
              className="text-[12.5px] font-bold uppercase tracking-[0.05em] truncate"
              style={{ color: mutedTextColor }}
            >
              {monthUpper}
            </div>
            <div
              className="text-[16.5px] font-semibold leading-tight mt-0.5 truncate"
              style={{ color: weekdayRedColor }}
            >
              {weekdayName}
            </div>
            <div className="text-[54px] font-normal leading-[0.95] tracking-tight tabular-nums mt-1.5">
              {dayNumber}
            </div>
          </div>

          {activeWeather && (
            <div className="flex items-center gap-1.5 pt-1">
              <FluentWeatherIcon type={activeWeather.condition} className="w-5 h-5" />
              <span className="text-[13px] font-semibold tabular-nums">{todayHigh}°</span>
              <span className="text-[12px] tabular-nums" style={{ color: mutedTextColor }}>
                /{todayLow}°
              </span>
            </div>
          )}
        </button>

        <div
          onClick={() => !isPreview && onOpenCalendar?.()}
          className={`flex-1 min-w-0 ${headerMenu ? "pr-6" : ""} flex flex-col justify-center cursor-pointer`}
        >
          <div className="grid grid-cols-7 gap-0.5 text-center text-[11px] font-bold mb-1">
            {["S", "M", "T", "W", "T", "F", "S"].map((d, idx) => (
              <span
                key={`${d}-${idx}`}
                style={{ color: idx === todayWeekday ? activeWeekdayBlueColor : mutedTextColor }}
              >
                {d}
              </span>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-y-0.5 gap-x-0.5 text-center text-[12px] font-medium tabular-nums">
            {cells.map((cell) => (
              <span
                key={cell.key}
                className={`h-[22px] w-[22px] mx-auto flex items-center justify-center rounded-[6px] ${
                  cell.isToday
                    ? "bg-[#2563eb] dark:bg-[#0a84ff] text-white font-bold shadow-xs"
                    : cell.inMonth
                      ? ""
                      : "opacity-30"
                }`}
              >
                {cell.day}
              </span>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // Large (4x4)
  return (
    <div
      data-widget-size={size}
      data-calendar-widget="large"
      className={`${surfaceBaseCls} flex-col p-4 justify-between`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-baseline gap-2 min-w-0">
          <span className="text-[18px] font-bold tracking-[0.04em] uppercase truncate">
            {monthUpper}
          </span>
          <span className="text-[18px] font-bold tabular-nums" style={{ color: weekdayRedColor }}>
            {yearNumber}
          </span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {activeWeather && (
            <div className="flex items-center gap-1.5 text-[12.5px] font-semibold tabular-nums">
              <FluentWeatherIcon type={activeWeather.condition} className="w-5 h-5" />
              <span>{activeWeather.temp}°C</span>
            </div>
          )}
          {headerMenu}
        </div>
      </div>

      <div
        onClick={() => !isPreview && onOpenCalendar?.()}
        className="flex-1 flex flex-col justify-center py-2 cursor-pointer"
      >
        <div className="grid grid-cols-7 gap-1 text-center text-[12px] font-bold mb-2">
          {["S", "M", "T", "W", "T", "F", "S"].map((d, idx) => (
            <span
              key={`${d}-${idx}`}
              style={{ color: idx === todayWeekday ? activeWeekdayBlueColor : mutedTextColor }}
            >
              {d}
            </span>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-y-1.5 gap-x-1 text-center text-[13.5px] font-medium tabular-nums">
          {cells.map((cell) => (
            <span
              key={cell.key}
              className={`h-8 w-8 mx-auto flex items-center justify-center rounded-[8px] ${
                cell.isToday
                  ? "bg-[#2563eb] dark:bg-[#0a84ff] text-white font-bold shadow-xs"
                  : cell.inMonth
                    ? ""
                    : "opacity-30"
              }`}
            >
              {cell.day}
            </span>
          ))}
        </div>
      </div>

      <div className="pt-2.5 border-t border-black/[0.06] dark:border-white/[0.08] flex items-center justify-between gap-2">
        <span className="text-[12.5px] font-medium" style={{ color: mutedTextColor }}>
          {weekdayName}, {now.toLocaleDateString("en-US", { month: "short" })} {dayNumber}
        </span>
        {!isPreview && onOpenCalendar && (
          <button
            type="button"
            onClick={onOpenCalendar}
            className="text-[13px] font-medium hover:underline cursor-pointer border-none bg-transparent"
            style={{ color: isLightMode ? "#0067c0" : "#4cc2ff" }}
          >
            Open Calendar
          </button>
        )}
      </div>
    </div>
  );
};

export const getWidgetSpanClass = (size: WidgetSize, isExpanded = false): string => {
  if (size === "large") {
    return "col-span-2 sm:col-span-4 row-span-4";
  }
  if (size === "wide") {
    return isExpanded
      ? "col-span-2 sm:col-span-4 row-span-3"
      : "col-span-2 sm:col-span-4 row-span-2";
  }
  return "col-span-1 sm:col-span-2 row-span-2";
};

interface WidgetPreviewCardProps {
  widgetId: WidgetId;
  size: WidgetSize;
  prefs?: WidgetsPreferences;
}

interface InternalWidgetRendererProps {
  id: WidgetId;
  size: WidgetSize;
  prefs: WidgetsPreferences;
  updatePrefs: (updater: (prev: WidgetsPreferences) => WidgetsPreferences) => void;
  activeWeather: CityWeather;
  galleryPhotos: GalleryMediaItem[];
  photoIdx: number;
  setPhotoIdx: React.Dispatch<React.SetStateAction<number>>;
  clockNow: Date;
  isLightMode: boolean;
  isPreview: boolean;
  isCityPickerOpen: boolean;
  setIsCityPickerOpen: React.Dispatch<React.SetStateAction<boolean>>;
  showFullForecast: boolean;
  setShowFullForecast: React.Dispatch<React.SetStateAction<boolean>>;
  showExpandedMarkets: boolean;
  setShowExpandedMarkets: React.Dispatch<React.SetStateAction<boolean>>;
  tipIndex: number;
  setTipIndex: React.Dispatch<React.SetStateAction<number>>;
  gamesPage: 0 | 1;
  setGamesPage: React.Dispatch<React.SetStateAction<0 | 1>>;
  quizExpanded: boolean;
  setQuizExpanded: React.Dispatch<React.SetStateAction<boolean>>;
  quizChoice: number | null;
  setQuizChoice: React.Dispatch<React.SetStateAction<number | null>>;
  countdownEventIdx: number;
  setCountdownEventIdx: React.Dispatch<React.SetStateAction<number>>;
  timerSeconds: number;
  timerRunning: boolean;
  setTimerSeconds: React.Dispatch<React.SetStateAction<number>>;
  setTimerRunning: React.Dispatch<React.SetStateAction<boolean>>;
  focusSeconds: number;
  focusRunning: boolean;
  setFocusSeconds: React.Dispatch<React.SetStateAction<number>>;
  setFocusRunning: React.Dispatch<React.SetStateAction<boolean>>;
  onLaunchRoute: (route: string, state?: any) => void;
  onClose: () => void;
}

const TIPS_LIST = [
  {
    title: "Use clipboard history",
    body: "Select Sodium key + V to view your clipboard history and paste from it.",
  },
  {
    title: "Quick Direct Command",
    body: "Press Ctrl + Shift + R or click the terminal icon in the tray to run /vivetool or theme commands.",
  },
  {
    title: "Pin windows & layouts",
    body: "Drag Dockbar icons to reorder them, or right-click the desktop to switch wallpapers and themes.",
  },
];

const COUNTDOWN_MILESTONES = [
  { label: "First day of school", days: 1365, color: "#f59e0b" },
  { label: "Off work", days: 3, color: "#0ea5e9" },
  { label: "Lunch", days: 1, color: "#10b981" },
  { label: "Leave for vacation", days: 42, color: "#22c55e" },
  { label: "Volunteer event", days: 19, color: "#ef4444" },
];

const SPORTS_FEED = [
  {
    badge: "Live · 68'",
    title: "Arsenal 2 - 1 Chelsea",
    sub: "Emirates Stadium, London",
    stat: "MD 12",
  },
  {
    badge: "Final",
    title: "Liverpool 3 - 0 Aston Villa",
    sub: "Anfield",
    stat: "FT",
  },
];

const formatTimer = (secs: number) => {
  const m = Math.floor(secs / 60)
    .toString()
    .padStart(2, "0");
  const s = (secs % 60).toString().padStart(2, "0");
  return `${m}:${s}`;
};

const renderWidgetCardSurface = ({
  id,
  size,
  prefs,
  updatePrefs,
  activeWeather,
  galleryPhotos,
  photoIdx,
  setPhotoIdx,
  clockNow,
  isLightMode,
  isPreview,
  isCityPickerOpen,
  setIsCityPickerOpen,
  showFullForecast,
  setShowFullForecast,
  showExpandedMarkets,
  setShowExpandedMarkets,
  tipIndex,
  setTipIndex,
  gamesPage,
  setGamesPage,
  quizExpanded,
  setQuizExpanded,
  quizChoice,
  setQuizChoice,
  countdownEventIdx,
  setCountdownEventIdx,
  timerSeconds,
  timerRunning,
  setTimerSeconds,
  setTimerRunning,
  focusSeconds,
  focusRunning,
  setFocusSeconds,
  setFocusRunning,
  onLaunchRoute,
  onClose,
}: InternalWidgetRendererProps): React.ReactNode => {
  const isSmall = size === "small";
  const isLarge = size === "large";

  // Translucent macOS-inspired floating widget card surface (no outer outline)
  const cardSurfaceClass =
    "rounded-[20px] border-0 bg-white/80 dark:bg-[#1e222b]/80 backdrop-blur-2xl shadow-[0_12px_32px_rgba(0,0,0,0.18),0_2px_8px_rgba(0,0,0,0.08)] dark:shadow-[0_14px_36px_rgba(0,0,0,0.45)] transition-all";

  const linkTextStyle: React.CSSProperties = {
    color: isLightMode ? "#0067c0" : "#4cc2ff",
  };

  const mutedTextStyle: React.CSSProperties = {
    color: isLightMode ? "rgba(17, 24, 39, 0.65)" : "rgba(255, 255, 255, 0.68)",
  };

  switch (id) {
    case "weather": {
      const showHourlyBlock = isLarge || (size === "wide" && showFullForecast);
      return (
        <div
          key="weather"
          data-widget-size={size}
          className={`${cardSurfaceClass} h-full ${isSmall ? "p-3.5" : "p-4"} flex flex-col justify-between`}
        >
          <div className="min-h-0 flex-1 flex flex-col">
            <div className="flex items-center justify-between gap-2 mb-2 relative">
              <button
                type="button"
                onClick={() => !isPreview && setIsCityPickerOpen((v) => !v)}
                className="flex items-center gap-1.5 text-[14px] font-medium hover:bg-black/[0.05] dark:hover:bg-white/[0.08] px-2 py-1 -ml-2 rounded-[6px] transition-colors cursor-pointer border-none bg-transparent min-w-0"
              >
                <span className="w-4 h-4 rounded-full bg-amber-400/20 flex items-center justify-center shrink-0">
                  <MapPin className="w-3 h-3" style={{ color: "#f59e0b" }} />
                </span>
                <span className="truncate">{activeWeather.city}</span>
                {!isPreview && <ChevronDown className="w-3.5 h-3.5 opacity-60 shrink-0" />}
              </button>

              <AnimatePresence>
                {isCityPickerOpen && !isPreview && (
                  <motion.div
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    className="absolute left-0 top-8 w-[190px] rounded-[8px] border border-black/10 dark:border-white/12 bg-white/95 dark:bg-[#25282e]/95 backdrop-blur-2xl p-1 shadow-xl z-40"
                  >
                    {CITY_WEATHER_DATA.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => {
                          updatePrefs((p) => ({ ...p, selectedCityId: c.id }));
                          setIsCityPickerOpen(false);
                        }}
                        className="w-full h-8 px-2.5 rounded-[5px] flex items-center justify-between text-[13px] hover:bg-black/[0.06] dark:hover:bg-white/[0.08] cursor-pointer border-none bg-transparent"
                      >
                        <span>{c.city}</span>
                        <span className="tabular-nums font-medium">{c.temp}°C</span>
                      </button>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {isSmall ? (
              <div className="flex-1 flex flex-col justify-between">
                <div className="flex items-center gap-2.5">
                  <FluentWeatherIcon type={activeWeather.condition} className="w-10 h-10" />
                  <div className="min-w-0">
                    <div className="flex items-start leading-none">
                      <span className="text-[30px] font-light tabular-nums tracking-tight">
                        {activeWeather.temp}
                      </span>
                      <span className="text-[13px] font-medium mt-0.5 ml-0.5">°C</span>
                    </div>
                    <div className="text-[12.5px] font-medium mt-0.5 truncate">
                      {activeWeather.conditionLabel}
                    </div>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-1 pt-2 border-t border-black/[0.06] dark:border-white/[0.08] text-center">
                  {activeWeather.daily.slice(0, 3).map((d) => (
                    <div key={d.day} className="flex flex-col items-center gap-0.5">
                      <span className="text-[11.5px]" style={mutedTextStyle}>
                        {d.day}
                      </span>
                      <FluentWeatherIcon type={d.icon} className="w-4 h-4" />
                      <span className="text-[11.5px] font-semibold tabular-nums">{d.high}°</span>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <>
                <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                  <div className="flex items-center gap-3 min-w-0 sm:w-[44%]">
                    <FluentWeatherIcon
                      type={activeWeather.condition}
                      className={isLarge ? "w-14 h-14" : "w-12 h-12"}
                    />
                    <div className="min-w-0">
                      <div className="flex items-start leading-none">
                        <span
                          className={`${isLarge ? "text-[42px]" : "text-[36px]"} font-light tabular-nums tracking-tight`}
                        >
                          {activeWeather.temp}
                        </span>
                        <span className="text-[14px] font-medium mt-1 ml-0.5">°C</span>
                      </div>
                      <p
                        className="text-[12.5px] leading-snug mt-1 line-clamp-2"
                        style={mutedTextStyle}
                      >
                        {activeWeather.summary}
                      </p>
                    </div>
                  </div>

                  <div className="flex-1 grid grid-cols-5 gap-1 text-center py-1.5 sm:border-l sm:border-black/[0.06] sm:dark:border-white/[0.08] sm:pl-3">
                    {activeWeather.daily.map((d) => (
                      <div key={d.day} className="flex flex-col items-center gap-1">
                        <span className="text-[12px] font-medium">{d.day}</span>
                        <FluentWeatherIcon type={d.icon} className="w-6 h-6" />
                        <div className="flex flex-col leading-tight tabular-nums">
                          <span className="text-[12.5px] font-semibold">{d.high}°</span>
                          <span className="text-[11.5px]" style={mutedTextStyle}>
                            {d.low}°
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {showHourlyBlock && (
                  <div className="mt-3 pt-3 border-t border-black/[0.06] dark:border-white/[0.08] space-y-3">
                    <div className="grid grid-cols-5 gap-1 text-center">
                      {activeWeather.hourly.map((h) => (
                        <div key={h.time} className="flex flex-col items-center gap-1">
                          <span className="text-[11.5px]" style={mutedTextStyle}>
                            {h.time}
                          </span>
                          <span className="text-[13px] font-semibold tabular-nums">{h.temp}°</span>
                          <span
                            className="inline-flex items-center gap-0.5 text-[11.5px] tabular-nums"
                            style={mutedTextStyle}
                          >
                            <Droplets
                              className="w-2.5 h-2.5 fluent-3d-icon"
                              style={{ color: "#0284c7" }}
                            />
                            {h.rain}%
                          </span>
                        </div>
                      ))}
                    </div>
                    <div className="pt-2 border-t border-black/[0.06] dark:border-white/[0.08] flex flex-wrap items-center justify-between gap-3 text-[12.5px]">
                      <span className="flex items-center gap-1.5 tabular-nums">
                        <Wind className="w-3.5 h-3.5" style={mutedTextStyle} />
                        {activeWeather.wind}
                      </span>
                      <span className="flex items-center gap-1.5 tabular-nums">
                        <Droplets className="w-3.5 h-3.5" style={mutedTextStyle} />
                        {activeWeather.humidity}%
                      </span>
                      <span className="flex items-center gap-1.5">
                        <Sun className="w-3.5 h-3.5" style={mutedTextStyle} />
                        {activeWeather.aqi}
                      </span>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>

          <div className="mt-2 pt-1 flex items-center justify-between shrink-0">
            {size === "wide" ? (
              <button
                type="button"
                onClick={() => !isPreview && setShowFullForecast((v) => !v)}
                className="text-[13px] font-medium hover:underline cursor-pointer border-none bg-transparent"
                style={linkTextStyle}
              >
                {showFullForecast ? "Hide hourly forecast" : "Hourly forecast"}
              </button>
            ) : (
              <span className="text-[12px] tabular-nums" style={mutedTextStyle}>
                {isSmall ? `Humidity ${activeWeather.humidity}%` : "5-day & hourly outlook"}
              </span>
            )}
            {!isPreview && (
              <button
                type="button"
                onClick={() => {
                  onLaunchRoute("/weather");
                  onClose();
                }}
                className="text-[13px] font-medium hover:underline cursor-pointer border-none bg-transparent"
                style={linkTextStyle}
              >
                Open Weather
              </button>
            )}
          </div>
        </div>
      );
    }

    case "photos": {
      const currentPhoto = galleryPhotos[photoIdx % Math.max(1, galleryPhotos.length)];
      const imgSrc =
        currentPhoto?.thumbnailUrl ||
        currentPhoto?.url ||
        "/__l5e/assets-v1/2c108608-55cb-41a9-a59b-78aae9df8baa/04-Pink_Orange_LM-4K_2ba4977f.png";
      return (
        <div
          key="photos"
          data-widget-size={size}
          className={`${cardSurfaceClass} h-full relative flex flex-col justify-between group`}
        >
          {/* Separate clipped backdrop wrapper so the '...' context menu is never clipped */}
          <div className="absolute inset-0 overflow-hidden rounded-[20px] pointer-events-none">
            <img
              src={imgSrc}
              alt={currentPhoto?.title || "Gallery photo highlight"}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-black/50 via-black/15 to-black/75" />
          </div>

          <div
            className={`relative z-20 ${isLarge ? "p-4" : "p-3.5"} flex items-center justify-between`}
          >
            <div className="flex items-center gap-2">
              <Fluent3DGalleryIcon className="w-4.5 h-4.5" />
              <span className="text-[14px] font-medium" style={{ color: "#ffffff" }}>
                Photos
              </span>
            </div>
            <div className="flex items-center gap-1">
              {galleryPhotos.length > 1 && !isPreview && (
                <button
                  type="button"
                  onClick={() => setPhotoIdx((i) => (i + 1) % galleryPhotos.length)}
                  className="h-6 px-2.5 rounded-[5px] bg-white/15 hover:bg-white/25 text-[12px] cursor-pointer border-none"
                  style={{ color: "#ffffff" }}
                >
                  Next
                </button>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              if (isPreview) return;
              onLaunchRoute("/photos");
              onClose();
            }}
            className={`relative z-10 ${isLarge ? "p-5" : "p-3.5"} text-left cursor-pointer border-none bg-transparent w-full`}
          >
            <p
              className={`${isLarge ? "text-[16px]" : "text-[13.5px]"} font-medium leading-snug line-clamp-2`}
              style={{ color: "#ffffff" }}
            >
              {currentPhoto ? currentPhoto.title : "Browse your saved photos and memories."}
            </p>
            <span
              className="inline-block mt-1 text-[12.5px] underline"
              style={{ color: "#93c5fd" }}
            >
              Open Photos
            </span>
          </button>
        </div>
      );
    }

    case "markets": {
      const showExtended = isLarge || (size === "wide" && showExpandedMarkets);
      const topQuotes = [
        { name: "S&P 500", change: "+0.07%", price: "7,329.04", up: true },
        { name: "DOW", change: "-1.11%", price: "50,198.17", up: false },
        { name: "NASDAQ", change: "-0.18%", price: "24,385.99", up: false },
      ];
      return (
        <div
          key="markets"
          data-widget-size={size}
          className={`${cardSurfaceClass} h-full ${isSmall ? "p-3.5" : "p-4"} flex flex-col justify-between`}
        >
          <div>
            <div className="flex items-center justify-between mb-2.5">
              <div className="flex items-center gap-2">
                <svg className="w-4 h-4 fluent-3d-icon" viewBox="0 0 20 20" fill="none">
                  <path
                    d="M3 14L8 9L11.5 12L17 6"
                    stroke="#16A34A"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M13 6H17V10"
                    stroke="#16A34A"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                <span className="text-[14px] font-medium">Markets</span>
              </div>
            </div>

            {isSmall ? (
              <div className="space-y-2">
                {topQuotes.map((m) => (
                  <div key={m.name} className="flex items-center justify-between text-[12.5px]">
                    <span className="font-semibold truncate">{m.name}</span>
                    <div className="flex items-center gap-2 tabular-nums">
                      <span>{m.price}</span>
                      <span
                        className="font-semibold"
                        style={{
                          color: m.up
                            ? isLightMode
                              ? "#15803d"
                              : "#4ade80"
                            : isLightMode
                              ? "#c42b1c"
                              : "#fb7185",
                        }}
                      >
                        {m.change}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <>
                <div className="grid grid-cols-3 gap-2">
                  {topQuotes.map((m) => (
                    <div key={m.name} className="space-y-0.5">
                      <div className="text-[13px] font-semibold truncate">{m.name}</div>
                      <div
                        className="text-[13px] font-semibold tabular-nums"
                        style={{
                          color: m.up
                            ? isLightMode
                              ? "#15803d"
                              : "#4ade80"
                            : isLightMode
                              ? "#c42b1c"
                              : "#fb7185",
                        }}
                      >
                        {m.change}
                      </div>
                      <div className="text-[13px] font-medium tabular-nums">{m.price}</div>
                    </div>
                  ))}
                </div>

                {showExtended && (
                  <div className="mt-3 pt-2.5 border-t border-black/[0.06] dark:border-white/[0.08] space-y-2 text-[13px]">
                    {[
                      { name: "VN-INDEX", change: "+0.84%", price: "1,284.50" },
                      { name: "GOLD", change: "+0.42%", price: "2,695.10" },
                      { name: "BTC/USD", change: "+1.65%", price: "92,410.00" },
                    ].map((row) => (
                      <div
                        key={row.name}
                        className="flex items-center justify-between tabular-nums"
                      >
                        <span className="font-medium">{row.name}</span>
                        <div className="flex items-center gap-3">
                          <span style={{ color: isLightMode ? "#15803d" : "#4ade80" }}>
                            {row.change}
                          </span>
                          <span className="font-semibold">{row.price}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>

          {size === "wide" ? (
            <button
              type="button"
              onClick={() => !isPreview && setShowExpandedMarkets((v) => !v)}
              className="mt-2 text-[13px] font-medium hover:underline cursor-pointer border-none bg-transparent text-left"
              style={linkTextStyle}
            >
              {showExpandedMarkets ? "Show less" : "See more in Markets"}
            </button>
          ) : (
            <span className="text-[12px]" style={mutedTextStyle}>
              Global indices snapshot
            </span>
          )}
        </div>
      );
    }

    case "tips": {
      const currentTip = TIPS_LIST[tipIndex % TIPS_LIST.length];
      return (
        <div
          key="tips"
          data-widget-size={size}
          className={`${cardSurfaceClass} h-full ${isSmall ? "p-3.5" : "p-4"} flex flex-col justify-between`}
        >
          <div className="min-h-0">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <svg className="w-4 h-4 fluent-3d-icon shrink-0" viewBox="0 0 20 20" fill="none">
                  <path
                    d="M10 2.5a5 5 0 0 0-3.2 8.85c.56.47.95 1.12 1.07 1.85h4.26c.12-.73.51-1.38 1.07-1.85A5 5 0 0 0 10 2.5Z"
                    fill="#FBBF24"
                  />
                  <rect x="7.8" y="14.5" width="4.4" height="2.5" rx="1" fill="#94A3B8" />
                </svg>
                <span className="text-[14px] font-medium">Tips</span>
              </div>
            </div>

            <div className="min-w-0">
              <h4 className="text-[14px] font-semibold leading-snug">{currentTip.title}</h4>
              <p
                className={`text-[13px] mt-1 leading-relaxed ${isSmall ? "line-clamp-3" : ""}`}
                style={mutedTextStyle}
              >
                {currentTip.body}
              </p>
            </div>

            {isLarge && (
              <div className="mt-4 pt-3 border-t border-black/[0.06] dark:border-white/[0.08] space-y-2.5">
                {TIPS_LIST.map((tip, idx) => (
                  <div
                    key={tip.title}
                    className={`rounded-[10px] p-2.5 border ${
                      idx === tipIndex % TIPS_LIST.length
                        ? "border-[#0078d4]/40 bg-[#0078d4]/8 dark:bg-[#4cc2ff]/10"
                        : "border-black/[0.06] dark:border-white/[0.08] bg-black/[0.02] dark:bg-white/[0.03]"
                    }`}
                  >
                    <div className="text-[13px] font-semibold">{tip.title}</div>
                    <div className="text-[12px] mt-0.5 line-clamp-2" style={mutedTextStyle}>
                      {tip.body}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => !isPreview && setTipIndex((i) => (i + 1) % TIPS_LIST.length)}
            className="mt-2 text-[13px] font-medium hover:underline cursor-pointer border-none bg-transparent text-left shrink-0"
            style={linkTextStyle}
          >
            Next tip
          </button>
        </div>
      );
    }

    case "games": {
      const iconCls = isSmall ? "w-5 h-5" : "w-8 h-8";
      const pageZeroTiles = [
        {
          label: "Craftmine",
          bg: "linear-gradient(135deg,#22c55e,#15803d)",
          route: "/craftmine",
          icon: <Fluent3DCraftmineIcon className={iconCls} />,
        },
        {
          label: "Ink Canvas",
          bg: "linear-gradient(135deg,#06b6d4,#2563eb)",
          route: "/draws",
          icon: <Fluent3DDrawsIcon className={iconCls} />,
        },
        {
          label: "Photopea",
          bg: "linear-gradient(135deg,#10b981,#0f766e)",
          route: "/photopea",
          icon: <Fluent3DPhotopeaIcon className={iconCls} />,
        },
        {
          label: "HTML Writer",
          bg: "linear-gradient(135deg,#6366f1,#4338ca)",
          route: "/html-writer",
          icon: <Fluent3DHtmlWriterIcon className={iconCls} />,
        },
        {
          label: "Screenbox",
          bg: "linear-gradient(135deg,#f97316,#dc2626)",
          route: "/screenbox",
          icon: <Fluent3DScreenbugIcon className={iconCls} />,
        },
        {
          label: "Camera",
          bg: "linear-gradient(135deg,#3b82f6,#1d4ed8)",
          route: "/camera",
          icon: <Fluent3DCameraIcon className={iconCls} />,
        },
      ];
      const pageOneTiles = [
        {
          label: "Watch TV",
          bg: "linear-gradient(135deg,#ec4899,#be185d)",
          route: "/live-tv",
          icon: <Fluent3DWatchPreviewIcon className={iconCls} />,
        },
        {
          label: "Notes",
          bg: "linear-gradient(135deg,#0ea5e9,#0369a1)",
          route: "/notes",
          icon: <Fluent3DNotesIcon className={iconCls} />,
        },
        {
          label: "Photos",
          bg: "linear-gradient(135deg,#8b5cf6,#6d28d9)",
          route: "/photos",
          icon: <Fluent3DGalleryIcon className={iconCls} />,
        },
        {
          label: "Clock",
          bg: "linear-gradient(135deg,#0284c7,#0369a1)",
          route: "/clock",
          icon: (
            <Clock
              className={`${isSmall ? "w-5 h-5" : "w-6 h-6"} fluent-3d-icon`}
              style={{ color: "#fff" }}
            />
          ),
        },
        {
          label: "Channels",
          bg: "linear-gradient(135deg,#f59e0b,#d97706)",
          route: "/channels",
          icon: (
            <Sparkles
              className={`${isSmall ? "w-5 h-5" : "w-6 h-6"} fluent-3d-icon`}
              style={{ color: "#fff" }}
            />
          ),
        },
        {
          label: "WinUI 3",
          bg: "linear-gradient(135deg,#3b82f6,#1e40af)",
          route: "/winui-3",
          icon: (
            <SlidersHorizontal
              className={`${isSmall ? "w-5 h-5" : "w-6 h-6"} fluent-3d-icon`}
              style={{ color: "#fff" }}
            />
          ),
        },
      ];
      const tiles = gamesPage === 0 ? pageZeroTiles : pageOneTiles;

      return (
        <div
          key="games"
          data-widget-size={size}
          className={`${cardSurfaceClass} h-full ${isSmall ? "p-3.5" : "p-4"} flex flex-col justify-between`}
        >
          <div>
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <svg className="w-4 h-4 fluent-3d-icon" viewBox="0 0 20 20" fill="none">
                  <rect x="3" y="4" width="6" height="12" rx="1.5" fill="#3B82F6" />
                  <rect x="11" y="4" width="6" height="12" rx="1.5" fill="#EC4899" />
                </svg>
                <span className="text-[14px] font-medium">Casual Games</span>
              </div>
            </div>

            <div
              className={`grid ${size === "wide" ? "grid-cols-6 gap-2" : "grid-cols-3 gap-1.5"}`}
            >
              {tiles.map((t) => (
                <button
                  key={t.label}
                  type="button"
                  onClick={() => {
                    if (isPreview) return;
                    onLaunchRoute(t.route);
                    onClose();
                  }}
                  title={t.label}
                  style={{ background: t.bg }}
                  className={`${
                    isSmall ? "h-[48px]" : isLarge ? "aspect-square" : "h-[78px]"
                  } rounded-[10px] flex flex-col items-center justify-center gap-0.5 p-1 hover:scale-[1.03] active:scale-[0.97] transition-transform cursor-pointer border border-black/10 dark:border-white/10 shadow-xs overflow-hidden`}
                >
                  {t.icon}
                  <span
                    className="text-[10.5px] font-medium truncate w-full text-center"
                    style={{ color: "#ffffff" }}
                  >
                    {t.label}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="mt-2 flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              {[0, 1].map((p) => (
                <button
                  key={p}
                  type="button"
                  aria-label={`Games page ${p + 1}`}
                  onClick={() => !isPreview && setGamesPage(p as 0 | 1)}
                  className={`w-1.5 h-1.5 rounded-full cursor-pointer border-none transition-colors ${
                    gamesPage === p
                      ? "bg-[#0078d4] dark:bg-[#4cc2ff]"
                      : "bg-black/25 dark:bg-white/25"
                  }`}
                />
              ))}
            </div>
            {!isPreview && (
              <button
                type="button"
                onClick={() => {
                  onLaunchRoute("/craftmine");
                  onClose();
                }}
                className="text-[13px] font-medium hover:underline cursor-pointer border-none bg-transparent"
                style={linkTextStyle}
              >
                Explore games
              </button>
            )}
          </div>
        </div>
      );
    }

    case "phone-link":
      return (
        <div
          key="phone-link"
          data-widget-size={size}
          className={`${cardSurfaceClass} h-full ${isSmall ? "p-3.5" : "p-4"} flex flex-col justify-between`}
        >
          <div className="flex items-center justify-between mb-1.5">
            <div className="flex items-center gap-2">
              <svg className="w-4 h-4 fluent-3d-icon" viewBox="0 0 20 20" fill="none">
                <rect x="5" y="2" width="10" height="16" rx="2" fill="#0284C7" />
                <rect x="6.5" y="4" width="7" height="10.5" rx="1" fill="#BAE6FD" />
              </svg>
              <span className="text-[14px] font-medium">Phone Link</span>
            </div>
          </div>
          <div>
            <h4 className="text-[14px] font-semibold">Mobile device sync</h4>
            <p
              className={`mt-1 text-[13px] leading-relaxed ${isSmall ? "line-clamp-3" : ""}`}
              style={mutedTextStyle}
            >
              Make calls, reply to messages, and view phone notifications right on your desktop.
            </p>
          </div>
          {!isPreview ? (
            <button
              type="button"
              onClick={() => {
                onLaunchRoute("/project-odion");
                onClose();
              }}
              className="mt-2 text-[13px] font-medium hover:underline cursor-pointer border-none bg-transparent text-left"
              style={linkTextStyle}
            >
              Manage device link
            </button>
          ) : (
            <span className="text-[12px]" style={mutedTextStyle}>
              Connected via Sodium Account
            </span>
          )}
        </div>
      );

    case "daily-wonder":
      return (
        <div
          key="daily-wonder"
          data-widget-size={size}
          className={`${cardSurfaceClass} h-full ${isSmall ? "p-3.5" : "p-4"} flex flex-col justify-between`}
        >
          <div>
            <div className="flex items-center justify-between mb-2.5">
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded-[4px] bg-[#6366f1] flex items-center justify-center">
                  <Play
                    className="w-2.5 h-2.5 fluent-3d-icon"
                    style={{ color: "#fff", fill: "#fff" }}
                  />
                </div>
                <span className="text-[14px] font-medium">Daily Wonder</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                if (isPreview) return;
                onLaunchRoute("/live-tv");
                onClose();
              }}
              className={`flex ${isSmall ? "flex-col items-start gap-2" : "items-center gap-3.5"} text-left cursor-pointer border-none bg-transparent w-full group`}
            >
              <img
                src="/banners/vietnam_today.jpg"
                alt="Daily Wonder stream"
                referrerPolicy="no-referrer"
                className={`${
                  isSmall ? "w-full h-[64px]" : isLarge ? "w-full h-[180px]" : "w-[104px] h-[68px]"
                } rounded-[10px] object-cover shrink-0 border border-black/10 dark:border-white/10`}
              />
              <div className="min-w-0 flex-1">
                <div className="text-[12px] font-medium" style={mutedTextStyle}>
                  Sodium Live TV
                </div>
                <div className="text-[13.5px] font-semibold leading-snug line-clamp-2 group-hover:underline">
                  Vietnam&apos;s scenic broadcasts and live cultural programming
                </div>
              </div>
            </button>
          </div>

          {!isPreview && (
            <button
              type="button"
              onClick={() => {
                onLaunchRoute("/live-tv");
                onClose();
              }}
              className="mt-2 text-[13px] font-medium hover:underline cursor-pointer border-none bg-transparent text-left"
              style={linkTextStyle}
            >
              Watch live streams
            </button>
          )}
        </div>
      );

    case "daily-discovery":
      return (
        <div
          key="daily-discovery"
          data-widget-size={size}
          className={`${cardSurfaceClass} h-full ${isSmall ? "p-3.5" : "p-4"} flex flex-col justify-between`}
        >
          <div>
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <div
                  className="w-4 h-4 rounded-[4px] bg-[#0ea5e9] flex items-center justify-center text-[10px] font-bold"
                  style={{ color: "#fff" }}
                >
                  ?
                </div>
                <span className="text-[14px] font-medium">Daily Discovery</span>
              </div>
            </div>

            <p className="text-[13.5px] font-semibold leading-snug line-clamp-3">
              Which Vietnamese national channel broadcasts Thời sự 19h daily?
            </p>

            {(quizExpanded || isLarge) && (
              <div className="mt-2.5 grid grid-cols-3 gap-1.5">
                {["VTV1", "VTV3", "HTV7"].map((opt, idx) => {
                  const picked = quizChoice === idx;
                  const isCorrect = idx === 0;
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => !isPreview && setQuizChoice(idx)}
                      className={`h-7 rounded-[6px] text-[12.5px] font-medium border cursor-pointer transition-colors ${
                        picked
                          ? isCorrect
                            ? "bg-emerald-500/20 border-emerald-500"
                            : "bg-rose-500/20 border-rose-500"
                          : "bg-black/[0.04] dark:bg-white/[0.06] border-black/10 dark:border-white/10 hover:bg-black/[0.08]"
                      }`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {!isLarge && (
            <button
              type="button"
              onClick={() => !isPreview && setQuizExpanded((v) => !v)}
              className="mt-2 text-[13px] font-medium hover:underline cursor-pointer border-none bg-transparent text-left"
              style={linkTextStyle}
            >
              {quizExpanded ? "Hide quiz" : "Take the quiz"}
            </button>
          )}
        </div>
      );

    case "countdown": {
      const activeMilestone = COUNTDOWN_MILESTONES[countdownEventIdx % COUNTDOWN_MILESTONES.length];
      return (
        <div
          key="countdown"
          data-widget-size={size}
          className={`${cardSurfaceClass} h-full ${isSmall ? "p-3.5" : "p-4"} flex flex-col justify-between`}
        >
          <div className="flex items-center justify-between mb-1">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 fluent-3d-icon" style={{ color: "#0078d4" }} />
              <span className="text-[14px] font-medium">Countdown</span>
            </div>
          </div>

          <div
            className={`flex ${size === "wide" ? "flex-row items-center gap-4" : "flex-col items-center"} py-0.5`}
          >
            <CountdownRing
              daysLeft={activeMilestone.days}
              size={isSmall ? 88 : isLarge ? 160 : 108}
            />
            <div
              className={`${isSmall ? "mt-1.5 flex items-center justify-center gap-1" : "mt-2 flex flex-wrap justify-center gap-1"}`}
            >
              {(isSmall ? [activeMilestone] : COUNTDOWN_MILESTONES).map((m, idx) => (
                <button
                  key={m.label}
                  type="button"
                  onClick={() =>
                    !isPreview &&
                    setCountdownEventIdx(
                      isSmall ? (countdownEventIdx + 1) % COUNTDOWN_MILESTONES.length : idx,
                    )
                  }
                  className={`px-2 py-0.5 rounded-[6px] text-[11.5px] border transition-colors cursor-pointer flex items-center gap-1 ${
                    isSmall || countdownEventIdx === idx
                      ? "bg-black/[0.08] dark:bg-white/[0.14] border-black/20 dark:border-white/25 font-semibold"
                      : "bg-black/[0.03] dark:bg-white/[0.05] border-black/[0.06] dark:border-white/[0.08]"
                  }`}
                >
                  <span className="truncate max-w-[140px]">{m.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      );
    }

    case "timer":
      return (
        <div
          key="timer"
          data-widget-size={size}
          className={`${cardSurfaceClass} h-full ${isSmall ? "p-3.5" : "p-4"} flex flex-col justify-between`}
        >
          <div className="flex items-center justify-between mb-1">
            <span className="text-[14px] font-medium">Timer</span>
          </div>
          <div className="text-center py-1">
            <div
              className={`${isLarge ? "text-[46px]" : "text-[36px]"} font-light tabular-nums tracking-tight`}
            >
              {formatTimer(timerSeconds)}
            </div>
            <div className="mt-2.5 flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => !isPreview && setTimerRunning((r) => !r)}
                className="fluent-btn-primary h-7 px-3 rounded-[6px] bg-[#0078d4] text-[13px] font-medium flex items-center gap-1 cursor-pointer border-none"
                style={{ color: "#ffffff" }}
              >
                {timerRunning ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                <span>{timerRunning ? "Pause" : "Start"}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  if (isPreview) return;
                  setTimerRunning(false);
                  setTimerSeconds(300);
                }}
                className="h-7 px-2.5 rounded-[6px] bg-black/[0.06] dark:bg-white/[0.08] text-[13px] flex items-center gap-1 cursor-pointer border-none"
              >
                <RotateCcw className="w-3 h-3" />
                <span>5m</span>
              </button>
            </div>
          </div>
        </div>
      );

    case "focus-session":
      return (
        <div
          key="focus-session"
          data-widget-size={size}
          className={`${cardSurfaceClass} h-full ${isSmall ? "p-3.5" : "p-4"} flex flex-col justify-between`}
        >
          <div className="flex items-center justify-between mb-1">
            <span className="text-[14px] font-medium">Focus session</span>
          </div>
          <div className="text-center py-1">
            <div className={`${isLarge ? "text-[44px]" : "text-[34px]"} font-light tabular-nums`}>
              {formatTimer(focusSeconds)}
            </div>
            <div className="text-[12.5px] mt-0.5" style={mutedTextStyle}>
              Deep work · 25 min block
            </div>
            <div className="mt-2.5 flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => !isPreview && setFocusRunning((r) => !r)}
                className="fluent-btn-primary h-7 px-3 rounded-[6px] bg-[#0078d4] text-[13px] font-medium cursor-pointer border-none"
                style={{ color: "#ffffff" }}
              >
                {focusRunning ? "Pause focus" : "Start focus"}
              </button>
              <button
                type="button"
                onClick={() => {
                  if (isPreview) return;
                  setFocusRunning(false);
                  setFocusSeconds(1500);
                }}
                className="h-7 px-2.5 rounded-[6px] bg-black/[0.06] dark:bg-white/[0.08] text-[13px] cursor-pointer border-none"
              >
                Reset
              </button>
            </div>
          </div>
        </div>
      );

    case "watchlist":
      return (
        <div
          key="watchlist"
          data-widget-size={size}
          className={`${cardSurfaceClass} h-full ${isSmall ? "p-3.5" : "p-4"} flex flex-col justify-between`}
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-[14px] font-medium">Watchlist</span>
          </div>
          <div className="space-y-2 text-[13px] tabular-nums">
            {[
              { symbol: "MSFT", price: "428.15", pct: "+1.24%" },
              { symbol: "NVDA", price: "142.80", pct: "+2.38%" },
              { symbol: "VN30", price: "1,346.20", pct: "+0.61%" },
              ...(isLarge
                ? [
                    { symbol: "AAPL", price: "234.10", pct: "+0.92%" },
                    { symbol: "BTC", price: "92,410", pct: "+1.65%" },
                  ]
                : []),
            ].map((s) => (
              <div key={s.symbol} className="flex items-center justify-between">
                <span className="font-semibold">{s.symbol}</span>
                <div className="flex items-center gap-2.5">
                  <span>{s.price}</span>
                  <span style={{ color: isLightMode ? "#15803d" : "#4ade80" }}>{s.pct}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      );

    case "sports":
      return (
        <div
          key="sports"
          data-widget-size={size}
          className={`${cardSurfaceClass} h-full ${isSmall ? "p-3.5" : "p-4"} flex flex-col justify-between`}
        >
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[14px] font-medium">Sports</span>
          </div>
          <div className="space-y-2 text-[13px]">
            {SPORTS_FEED.map((ev) => (
              <div
                key={ev.title}
                className="py-1 border-b last:border-b-0 border-black/[0.06] dark:border-white/[0.08]"
              >
                <div
                  className="text-[11.5px] font-semibold"
                  style={{ color: ev.badge.startsWith("Live") ? "#e11d48" : undefined }}
                >
                  {ev.badge}
                </div>
                <div className="font-medium truncate">{ev.title}</div>
              </div>
            ))}
          </div>
        </div>
      );

    case "events":
      return (
        <div
          key="events"
          data-widget-size={size}
          className={`${cardSurfaceClass} h-full ${isSmall ? "p-3.5" : "p-4"} flex flex-col justify-between`}
        >
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[14px] font-medium">Events Near You</span>
          </div>
          <div className="space-y-1.5 text-[13px]">
            <div className="font-semibold">ASIAD 2026 Broadcast Special</div>
            <p className="text-[12.5px] line-clamp-3" style={mutedTextStyle}>
              Live coverage across VTV & HTV sports channels.
            </p>
            {!isPreview && (
              <button
                type="button"
                onClick={() => {
                  onLaunchRoute("/live-tv");
                  onClose();
                }}
                className="text-[13px] font-medium hover:underline cursor-pointer border-none bg-transparent"
                style={linkTextStyle}
              >
                Watch live coverage
              </button>
            )}
          </div>
        </div>
      );

    case "todays-moment":
      return (
        <div
          key="todays-moment"
          data-widget-size={size}
          className={`${cardSurfaceClass} h-full ${isSmall ? "p-3.5" : "p-4"} flex flex-col justify-between`}
        >
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[14px] font-medium">Today&apos;s Moment</span>
          </div>
          <p className={`${isLarge ? "text-[17px]" : "text-[13.5px]"} leading-relaxed italic`}>
            &ldquo;Simplicity is about subtracting the obvious and adding the meaningful.&rdquo;
          </p>
          <span className="text-[12px] mt-1.5" style={mutedTextStyle}>
            Build 27001 · Sodium Design Note
          </span>
        </div>
      );

    case "calendar":
      return (
        <CalendarWidgetFace
          key="calendar"
          size={size}
          now={clockNow}
          smallStyle={prefs.calendarSmallStyle || "red-header"}
          isLightMode={isLightMode}
          activeWeather={activeWeather}
          isPreview={isPreview}
          onOpenCalendar={() => {
            onLaunchRoute("/clock", { appSection: "calendar" });
            onClose();
          }}
        />
      );

    case "clock": {
      const mode = prefs.clockMode === "digital" ? "digital" : "analog";
      const monthUpper = clockNow.toLocaleDateString("en-US", { month: "long" }).toUpperCase();
      const yearNum = clockNow.getFullYear();
      const todayWeekday = clockNow.getDay();
      const clockCalendarCells = buildCalendarGridCells(clockNow);

      if (isSmall) {
        return (
          <div
            key="clock"
            data-widget-size={size}
            data-clock-widget={mode}
            className="rounded-[20px] border-0 bg-white/95 dark:bg-[#1c1f26]/95 backdrop-blur-2xl shadow-[0_12px_32px_rgba(0,0,0,0.18),0_2px_8px_rgba(0,0,0,0.08)] dark:shadow-[0_14px_36px_rgba(0,0,0,0.45)] h-full relative p-0 flex items-center justify-center transition-all"
          >
            <button
              type="button"
              onClick={() => {
                if (!isPreview) {
                  onLaunchRoute("/clock");
                  onClose();
                }
              }}
              aria-label={`Open Clock (${mode})`}
              className="w-full h-full flex items-center justify-center cursor-pointer border-none bg-transparent p-0"
            >
              <ClockWidgetFace mode={mode} now={clockNow} isLightMode={isLightMode} fullFace />
            </button>
          </div>
        );
      }

      return (
        <div
          key="clock"
          data-widget-size={size}
          data-clock-widget={mode}
          className={`${cardSurfaceClass} h-full p-4 flex flex-col justify-between`}
        >
          <div className="flex items-center justify-between gap-1.5 mb-1.5">
            <div className="flex items-center gap-1.5 min-w-0">
              <Clock className="w-4 h-4 fluent-3d-icon shrink-0" style={{ color: "#0078d4" }} />
              <span className="text-[13.5px] font-medium truncate">Calendar and Clock</span>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <div className="flex items-center p-0.5 rounded-[6px] bg-black/[0.06] dark:bg-white/[0.08]">
                {CLOCK_MODE_OPTIONS.map((opt) => {
                  const active = mode === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => updatePrefs((p) => ({ ...p, clockMode: opt.id }))}
                      className={`px-1.5 py-0.5 rounded-[4px] text-[11px] font-medium transition-colors cursor-pointer border-none whitespace-nowrap ${
                        active
                          ? "bg-white dark:bg-white/[0.16] shadow-xs font-semibold"
                          : "bg-transparent opacity-70 hover:opacity-100"
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {isLarge ? (
            <div className="flex-1 flex flex-col justify-between gap-2.5 pt-1">
              <ClockWidgetFace mode={mode} now={clockNow} isLightMode={isLightMode} />
              <div className="pt-2.5 border-t border-black/[0.06] dark:border-white/[0.08]">
                <div className="flex items-baseline gap-1.5 mb-1.5">
                  <span className="text-[12px] font-bold tracking-[0.04em] uppercase">
                    {monthUpper}
                  </span>
                  <span
                    className="text-[12px] font-bold tabular-nums"
                    style={{ color: isLightMode ? "#e11d48" : "#fb7185" }}
                  >
                    {yearNum}
                  </span>
                </div>
                <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-bold mb-1">
                  {["S", "M", "T", "W", "T", "F", "S"].map((d, idx) => (
                    <span
                      key={`${d}-${idx}`}
                      style={{
                        color:
                          idx === todayWeekday
                            ? isLightMode
                              ? "#2563eb"
                              : "#60a5fa"
                            : isLightMode
                              ? "rgba(17,24,39,0.55)"
                              : "rgba(255,255,255,0.55)",
                      }}
                    >
                      {d}
                    </span>
                  ))}
                </div>
                <div className="grid grid-cols-7 gap-y-0.5 gap-x-1 text-center text-[12px] font-medium tabular-nums">
                  {clockCalendarCells.map((cell) => (
                    <span
                      key={cell.key}
                      className={`h-6 w-6 mx-auto flex items-center justify-center rounded-[6px] ${
                        cell.isToday
                          ? "bg-[#2563eb] dark:bg-[#0a84ff] text-white font-bold shadow-xs"
                          : cell.inMonth
                            ? ""
                            : "opacity-30"
                      }`}
                    >
                      {cell.day}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <ClockWidgetFace mode={mode} now={clockNow} isLightMode={isLightMode} />
          )}
        </div>
      );
    }

    case "notes":
      return <NotesQuickWidget key="notes" size={size} isPreview={isPreview} />;

    default:
      return null;
  }
};

export const WidgetPreviewCard: React.FC<WidgetPreviewCardProps> = ({
  widgetId,
  size,
  prefs: externalPrefs,
}) => {
  const { settings } = useSettings();
  const isLightMode = settings.theme === "light";
  const [localPrefs, setLocalPrefs] = useState<WidgetsPreferences>(() => loadWidgetsPrefs());
  const effectivePrefs = externalPrefs ?? localPrefs;
  const { data: liveCityWeather } = useCityWeather(effectivePrefs.selectedCityId);
  const [clockNow, setClockNow] = useState(() => new Date());
  const [tipIndex, setTipIndex] = useState(0);
  const [gamesPage, setGamesPage] = useState<0 | 1>(0);
  const [quizExpanded, setQuizExpanded] = useState(false);
  const [quizChoice, setQuizChoice] = useState<number | null>(null);
  const [countdownEventIdx, setCountdownEventIdx] = useState(0);
  const [timerSeconds, setTimerSeconds] = useState(300);
  const [timerRunning, setTimerRunning] = useState(false);
  const [focusSeconds, setFocusSeconds] = useState(1500);
  const [focusRunning, setFocusRunning] = useState(false);
  const [showFullForecast, setShowFullForecast] = useState(false);
  const [showExpandedMarkets, setShowExpandedMarkets] = useState(false);
  const [isCityPickerOpen, setIsCityPickerOpen] = useState(false);
  const [photoIdx, setPhotoIdx] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => setClockNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const activeWeather = useMemo(() => {
    const selected =
      CITY_WEATHER_DATA.find((city) => city.id === effectivePrefs.selectedCityId) ||
      CITY_WEATHER_DATA.find((city) => city.id === "hanoi")!;
    return liveCityWeather ? { ...selected, ...liveCityWeather } : selected;
  }, [effectivePrefs.selectedCityId, liveCityWeather]);

  return (
    <div className="w-full h-full select-none text-[#111827] dark:text-white">
      {renderWidgetCardSurface({
        id: widgetId,
        size,
        prefs: effectivePrefs,
        updatePrefs: (updater) => {
          setLocalPrefs((prev) => {
            const next = updater(prev);
            saveWidgetsPrefs(next);
            return next;
          });
        },
        activeWeather,
        galleryPhotos: [],
        photoIdx,
        setPhotoIdx,
        clockNow,
        isLightMode,
        isPreview: true,
        isCityPickerOpen,
        setIsCityPickerOpen,
        showFullForecast,
        setShowFullForecast,
        showExpandedMarkets,
        setShowExpandedMarkets,
        tipIndex,
        setTipIndex,
        gamesPage,
        setGamesPage,
        quizExpanded,
        setQuizExpanded,
        quizChoice,
        setQuizChoice,
        countdownEventIdx,
        setCountdownEventIdx,
        timerSeconds,
        timerRunning,
        setTimerSeconds,
        setTimerRunning,
        focusSeconds,
        focusRunning,
        setFocusSeconds,
        setFocusRunning,
        onLaunchRoute: () => {},
        onClose: () => {},
      })}
    </div>
  );
};

interface WindowsWidgetsBoardProps {
  isOpen: boolean;
  onClose: () => void;
  onLaunchRoute: (route: string, state?: any) => void;
  channels: Channel[];
  onSelectChannel: (channel: Channel) => void;
  taskbarBottomGap?: number;
  isTaskbarFloating?: boolean;
}

export const WindowsWidgetsBoard: React.FC<WindowsWidgetsBoardProps> = ({
  isOpen,
  onClose,
  onLaunchRoute,
  taskbarBottomGap = 0,
  isTaskbarFloating = false,
}) => {
  const { settings } = useSettings();
  const isLightMode = settings.theme === "light";
  const isMobileMode = Boolean(settings.mobileMode);
  const isReimaginedDockbar = !isMobileMode && Boolean(settings.reimaginedDockbar);
  const taskbarLocation = isMobileMode ? "bottom" : settings.taskbarLocation || "bottom";
  const taskbarThickness = isMobileMode
    ? MOBILE_TASKBAR_HEIGHT_PX
    : getTaskbarThicknessPx(settings.taskbarScale, isTaskbarFloating, taskbarLocation);

  const [prefs, setPrefs] = useState<WidgetsPreferences>(() => loadWidgetsPrefs());
  const { data: liveCityWeather } = useCityWeather(prefs.selectedCityId);

  // Interactive widget states
  const [widgetContextMenu, setWidgetContextMenu] = useState<{
    id: WidgetId;
    x: number;
    y: number;
  } | null>(null);
  const [isCityPickerOpen, setIsCityPickerOpen] = useState(false);
  const [showFullForecast, setShowFullForecast] = useState(false);
  const [showExpandedMarkets, setShowExpandedMarkets] = useState(false);
  const [tipIndex, setTipIndex] = useState(0);
  const [gamesPage, setGamesPage] = useState<0 | 1>(0);
  const [quizExpanded, setQuizExpanded] = useState(false);
  const [quizChoice, setQuizChoice] = useState<number | null>(null);
  const [countdownEventIdx, setCountdownEventIdx] = useState(0);
  const [timerSeconds, setTimerSeconds] = useState(300);
  const [timerRunning, setTimerRunning] = useState(false);
  const [focusSeconds, setFocusSeconds] = useState(1500);
  const [focusRunning, setFocusRunning] = useState(false);

  // Gallery photos for Photos widget
  const [galleryPhotos, setGalleryPhotos] = useState<GalleryMediaItem[]>([]);
  const [photoIdx, setPhotoIdx] = useState(0);
  const [draggingWidgetId, setDraggingWidgetId] = useState<WidgetId | null>(null);
  const [dragOverWidgetId, setDragOverWidgetId] = useState<WidgetId | null>(null);
  const [clockNow, setClockNow] = useState(() => new Date());

  const boardRef = useRef<HTMLDivElement>(null);

  const updatePrefs = (updater: (prev: WidgetsPreferences) => WidgetsPreferences) => {
    setPrefs((prev) => {
      const next = updater(prev);
      saveWidgetsPrefs(next);
      return next;
    });
  };

  // Sync prefs if updated from Add widgets window or Desktop Clock widget
  useEffect(() => {
    const onPrefsChanged = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      if (detail) setPrefs(detail);
      else setPrefs(loadWidgetsPrefs());
    };
    window.addEventListener("sparkle:widgets-prefs-changed", onPrefsChanged);
    return () => window.removeEventListener("sparkle:widgets-prefs-changed", onPrefsChanged);
  }, []);

  // Live 1-second clock tick while pane is open
  useEffect(() => {
    if (!isOpen) return;
    setClockNow(new Date());
    const id = window.setInterval(() => setClockNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, [isOpen]);

  // Load real photos from Gallery IndexedDB when pane opens
  useEffect(() => {
    if (!isOpen) return;
    galleryDB
      .getAll()
      .then((items) => {
        setGalleryPhotos(items.filter((i) => i.type === "image"));
      })
      .catch(() => {});
  }, [isOpen]);

  // Timer & Focus session ticks
  useEffect(() => {
    if (!timerRunning) return;
    const t = setInterval(() => {
      setTimerSeconds((s) => {
        if (s <= 1) {
          setTimerRunning(false);
          showAppToast("Timer completed!", "success");
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [timerRunning]);

  useEffect(() => {
    if (!focusRunning) return;
    const t = setInterval(() => {
      setFocusSeconds((s) => {
        if (s <= 1) {
          setFocusRunning(false);
          showAppToast("Focus session complete — take a break!", "success");
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [focusRunning]);

  // Clear transient context menu when pane closes
  useEffect(() => {
    if (!isOpen) {
      setWidgetContextMenu(null);
    }
  }, [isOpen]);

  // Outside click & Escape handling
  useEffect(() => {
    if (!isOpen) return;
    const handleMouseDown = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (
        target.closest("#btn-taskbar-weather") ||
        target.closest("[data-windows-context-menu]") ||
        (isMobileMode && target.closest("#btn-taskbar-clock-tray"))
      ) {
        return;
      }
      if (boardRef.current && !boardRef.current.contains(target)) {
        onClose();
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (widgetContextMenu) {
          setWidgetContextMenu(null);
        } else {
          onClose();
        }
      }
    };
    document.addEventListener("mousedown", handleMouseDown);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleMouseDown);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, widgetContextMenu, onClose, isMobileMode]);

  const activeWeather = useMemo(() => {
    const selected =
      CITY_WEATHER_DATA.find((city) => city.id === prefs.selectedCityId) ||
      CITY_WEATHER_DATA.find((city) => city.id === "hanoi")!;
    return liveCityWeather ? { ...selected, ...liveCityWeather } : selected;
  }, [prefs.selectedCityId, liveCityWeather]);

  const removeWidget = (id: WidgetId) => {
    updatePrefs((p) => ({
      ...p,
      enabledWidgets: p.enabledWidgets.filter((w) => w !== id),
    }));
    showAppToast("Widget unpinned", "info");
  };

  const pinWidgetToTop = (id: WidgetId) => {
    updatePrefs((p) => ({
      ...p,
      enabledWidgets: [id, ...p.enabledWidgets.filter((w) => w !== id)],
    }));
    showAppToast("Moved widget to top", "success");
  };

  const resizeWidget = (id: WidgetId, nextSize: WidgetSize) => {
    updatePrefs((p) => ({
      ...p,
      widgetSizes: {
        ...(p.widgetSizes || {}),
        [id]: nextSize,
      },
    }));
  };

  const pinWidgetOutToDesktop = (id: WidgetId) => {
    const entry = WIDGET_CATALOG.find((c) => c.id === id);
    const boardWidth = boardRef.current?.getBoundingClientRect().right ?? 860;
    const defaultX =
      typeof window !== "undefined" && boardWidth + 320 < window.innerWidth
        ? boardWidth + 160
        : 220;
    pinWidgetToDesktop(
      id,
      defaultX,
      140,
      typeof window !== "undefined" ? window.innerWidth : 1280,
      typeof window !== "undefined" ? window.innerHeight - 64 : 720,
    );
    showAppToast(`Pinned ${entry?.title || id} widget to Desktop`, { appName: "Widgets" });
  };

  const reorderWidgets = (sourceId: WidgetId, targetId: WidgetId) => {
    if (sourceId === targetId) return;
    updatePrefs((p) => {
      const list = [...p.enabledWidgets];
      const fromIdx = list.indexOf(sourceId);
      const toIdx = list.indexOf(targetId);
      if (fromIdx === -1 || toIdx === -1) return p;
      list.splice(fromIdx, 1);
      list.splice(toIdx, 0, sourceId);
      return { ...p, enabledWidgets: list };
    });
  };

  const openAddWidgetsWindow = () => {
    onClose();
    onLaunchRoute("/add-widgets");
  };

  const openNotesWidgetInSlateboard = () => {
    const { id: noteId, text } = getActiveNotesWidgetPlainText();
    dispatchOpenInSlateboard({
      id: noteId ? `notes-widget-${noteId}` : "notes-widget-quick",
      name: "Quick Note.txt",
      textContent: text,
      fileExtension: "txt",
    });
    onClose();
    onLaunchRoute("/notepad");
  };

  const cardSurfaceClass =
    "rounded-[20px] border-0 bg-white/80 dark:bg-[#1e222b]/80 backdrop-blur-2xl shadow-[0_12px_32px_rgba(0,0,0,0.18),0_2px_8px_rgba(0,0,0,0.08)] dark:shadow-[0_14px_36px_rgba(0,0,0,0.45)] transition-all";

  const boardZoom = isMobileMode ? 0.92 : 0.86;

  const getWidgetContextMenuItems = (id: WidgetId): WindowsContextMenuItem[] => {
    const currentSize = getWidgetSize(prefs, id);
    const items: WindowsContextMenuItem[] = [
      {
        id: `ctx-move-top-${id}`,
        label: "Move to top",
        icon: <ArrowUpToLine className="w-5 h-5" />,
        onSelect: () => pinWidgetToTop(id),
      },
      {
        id: `ctx-pin-desktop-${id}`,
        label: "Pin to desktop",
        icon: <Pin className="w-5 h-5" />,
        onSelect: () => pinWidgetOutToDesktop(id),
      },
      {
        id: `ctx-resize-${id}`,
        label: "Resize",
        icon: <Maximize2 className="w-5 h-5" />,
        submenu: WIDGET_SIZE_OPTIONS.map((opt) => ({
          id: `ctx-resize-${id}-${opt.id}`,
          label: opt.label,
          checked: currentSize === opt.id,
          onSelect: () => resizeWidget(id, opt.id),
        })),
      },
    ];

    if (id === "clock") {
      items.push({ id: `ctx-clock-div-${id}`, divider: true });
      for (const opt of CLOCK_MODE_OPTIONS) {
        items.push({
          id: `ctx-clock-mode-${opt.id}`,
          label: opt.label,
          checked: (prefs.clockMode || "analog") === opt.id,
          onSelect: () => updatePrefs((p) => ({ ...p, clockMode: opt.id })),
        });
      }
    }

    if (id === "calendar" && currentSize === "small") {
      items.push({ id: `ctx-cal-div-${id}`, divider: true });
      for (const opt of CALENDAR_STYLE_OPTIONS) {
        items.push({
          id: `ctx-cal-style-${opt.id}`,
          label: opt.label,
          checked: (prefs.calendarSmallStyle || "red-header") === opt.id,
          onSelect: () => updatePrefs((p) => ({ ...p, calendarSmallStyle: opt.id })),
        });
      }
    }

    if (id === "notes") {
      items.push({
        id: "ctx-notes-slateboard",
        label: "Open in Slateboard",
        icon: <Fluent3DNotepadIcon className="w-5 h-5" />,
        onSelect: openNotesWidgetInSlateboard,
      });
    }

    items.push(
      {
        id: `ctx-refresh-${id}`,
        label: "Refresh",
        icon: <RotateCw className="w-5 h-5" />,
        onSelect: () => showAppToast("Widget refreshed", "info"),
      },
      { id: `ctx-unpin-div-${id}`, divider: true },
      {
        id: `ctx-unpin-${id}`,
        label: "Unpin widget",
        icon: <Trash2 className="w-5 h-5" />,
        danger: true,
        onSelect: () => removeWidget(id),
      },
    );

    return items;
  };

  const isRightAlignedPane =
    !isMobileMode && (taskbarLocation === "right" || taskbarLocation === "left");

  return createPortal(
    <>
      <AnimatePresence>
        {isOpen && (
          <motion.div
            key="windows-widgets-dashboard-portal"
            data-widgets-pane-backdrop="true"
            initial={
              settings.reduceAllMotion || settings.animateDockFlyouts === false
                ? false
                : isRightAlignedPane
                  ? { x: "calc(100% + 96px)" }
                  : { x: "calc(-100% - 96px)" }
            }
            animate={{
              x: 0,
              y: 0,
              transition:
                settings.reduceAllMotion || settings.animateDockFlyouts === false
                  ? { duration: 0 }
                  : { duration: 0.28, ease: [0.16, 1, 0.3, 1] },
            }}
            exit={
              settings.reduceAllMotion || settings.animateDockFlyouts === false
                ? undefined
                : isRightAlignedPane
                  ? {
                      x: "calc(100% + 96px)",
                      transition: { duration: 0.22, ease: [0.4, 0, 1, 1] },
                    }
                  : {
                      x: "calc(-100% - 96px)",
                      transition: { duration: 0.22, ease: [0.4, 0, 1, 1] },
                    }
            }
            style={{
              position: "fixed",
              left: isMobileMode ? "0px" : isRightAlignedPane ? undefined : "0px",
              right: isMobileMode
                ? undefined
                : taskbarLocation === "right"
                  ? `${taskbarThickness + taskbarBottomGap}px`
                  : taskbarLocation === "left"
                    ? "0px"
                    : undefined,
              bottom: "0px",
              top: isMobileMode
                ? `${MOBILE_TOP_BAR_HEIGHT_PX}px`
                : isReimaginedDockbar
                  ? `${
                      (settings.autoHideMenuBar ? 0 : REIMAGINED_TOP_BAR_HEIGHT_PX) +
                      (taskbarLocation === "top" ? taskbarThickness + taskbarBottomGap : 0)
                    }px`
                  : taskbarLocation === "top"
                    ? `${taskbarThickness + taskbarBottomGap}px`
                    : "0px",
              width: isMobileMode ? "100vw" : "380px",
              maxWidth: isMobileMode
                ? "100vw"
                : taskbarLocation === "left" || taskbarLocation === "right"
                  ? `calc(100vw - ${taskbarThickness + taskbarBottomGap}px)`
                  : "100vw",
              zIndex: 8995,
              backgroundColor: "transparent",
              backdropFilter:
                settings.spatialGlass !== false ? "blur(32px) saturate(150%)" : "none",
              WebkitBackdropFilter:
                settings.spatialGlass !== false ? "blur(32px) saturate(150%)" : "none",
            }}
            className="pointer-events-auto flex flex-col overflow-y-auto overflow-x-hidden no-scrollbar"
          >
            {/* Floating macOS-style transparent Widgets Pane (pinned widgets only, max 2 small widgets per row) */}
            <div
              ref={boardRef}
              id="windows-widgets-board"
              data-widgets-pane="macos"
              onMouseDown={() => {
                if (widgetContextMenu) {
                  setWidgetContextMenu(null);
                }
              }}
              style={{
                backgroundColor: "transparent",
                zoom: boardZoom,
                paddingBottom: `${
                  isMobileMode
                    ? MOBILE_TASKBAR_HEIGHT_PX + 20
                    : taskbarLocation === "bottom"
                      ? taskbarThickness + taskbarBottomGap + 24
                      : 20
                }px`,
              }}
              className="relative w-full min-h-full flex flex-col gap-3 select-none text-[#111827] dark:text-white px-3.5 pt-3"
            >
              {prefs.enabledWidgets.length === 0 ? (
                <div
                  className={`${cardSurfaceClass} p-6 text-center space-y-3 max-w-[360px] ${
                    taskbarLocation === "right" ? "ml-auto" : ""
                  }`}
                >
                  <p className="text-[14.5px] font-medium">No pinned widgets yet.</p>
                  <button
                    type="button"
                    id="btn-widgets-add"
                    onClick={openAddWidgetsWindow}
                    className="fluent-btn-primary h-9 px-4 rounded-[8px] bg-[#0078d4] text-[13.5px] font-medium cursor-pointer border-none inline-flex items-center gap-1.5"
                    style={{ color: "#ffffff" }}
                  >
                    <Plus className="w-4 h-4" />
                    <span>Widgets picker</span>
                  </button>
                </div>
              ) : (
                <>
                  <div
                    data-testid="pinned-widgets-grid"
                    className="grid grid-cols-2 sm:grid-cols-4 grid-flow-dense gap-3 auto-rows-[106px] items-stretch"
                  >
                    {prefs.enabledWidgets.map((wId) => {
                      const catTitle = WIDGET_CATALOG.find((c) => c.id === wId)?.title || wId;
                      const shortLabel = getWidgetShortLabel(wId);
                      const isDragging = draggingWidgetId === wId;
                      const isDragTarget = dragOverWidgetId === wId && draggingWidgetId !== wId;
                      const widgetSize = getWidgetSize(prefs, wId);
                      const isExpanded =
                        (wId === "weather" && widgetSize === "wide" && showFullForecast) ||
                        (wId === "markets" && widgetSize === "wide" && showExpandedMarkets);
                      const spanClass = getWidgetSpanClass(widgetSize, isExpanded);
                      const hasOpenPopup = wId === "weather" && isCityPickerOpen;
                      return (
                        <div
                          key={wId}
                          data-widget-id={wId}
                          data-widget-size={widgetSize}
                          draggable
                          onContextMenu={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            setWidgetContextMenu({ id: wId, x: e.clientX, y: e.clientY });
                          }}
                          onDragStart={(e) => {
                            const targetEl = e.target as HTMLElement | null;
                            if (
                              targetEl?.closest("input, textarea, select, [contenteditable='true']")
                            ) {
                              e.preventDefault();
                              return;
                            }
                            e.dataTransfer.effectAllowed = "copyMove";
                            e.dataTransfer.setData("text/plain", `widget:${wId}`);
                            setSodiumDragData(
                              e,
                              { kind: "widget", widgetId: wId, title: catTitle },
                              { preserveTextPlain: true },
                            );
                            setDraggingWidgetId(wId);
                            setDragOverWidgetId(null);
                          }}
                          onDragOver={(e) => {
                            if (!draggingWidgetId || draggingWidgetId === wId) return;
                            e.preventDefault();
                            e.stopPropagation();
                            e.dataTransfer.dropEffect = "move";
                            if (dragOverWidgetId !== wId) {
                              setDragOverWidgetId(wId);
                            }
                          }}
                          onDragLeave={(e) => {
                            if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                              setDragOverWidgetId((prev) => (prev === wId ? null : prev));
                            }
                          }}
                          onDrop={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            const droppedRaw = e.dataTransfer.getData("text/plain");
                            const sourceId =
                              draggingWidgetId ||
                              (droppedRaw.startsWith("widget:")
                                ? (droppedRaw.replace("widget:", "") as WidgetId)
                                : null);
                            if (sourceId && sourceId !== wId) {
                              reorderWidgets(sourceId, wId);
                            }
                            setDraggingWidgetId(null);
                            setDragOverWidgetId(null);
                          }}
                          onDragEnd={() => {
                            setDraggingWidgetId(null);
                            setDragOverWidgetId(null);
                          }}
                          className={`${spanClass} relative h-full flex flex-col transition-all cursor-grab active:cursor-grabbing ${
                            hasOpenPopup ? "z-30" : ""
                          } ${isDragging ? "opacity-45 scale-[0.98]" : ""}`}
                        >
                          <div
                            className={`flex-1 min-h-0 rounded-[20px] ${
                              isDragTarget
                                ? "ring-2 ring-[#0078d4] dark:ring-[#4cc2ff] scale-[1.01]"
                                : ""
                            }`}
                          >
                            {renderWidgetCardSurface({
                              id: wId,
                              size: widgetSize,
                              prefs,
                              updatePrefs,
                              activeWeather,
                              galleryPhotos,
                              photoIdx,
                              setPhotoIdx,
                              clockNow,
                              isLightMode,
                              isPreview: false,
                              isCityPickerOpen,
                              setIsCityPickerOpen,
                              showFullForecast,
                              setShowFullForecast,
                              showExpandedMarkets,
                              setShowExpandedMarkets,
                              tipIndex,
                              setTipIndex,
                              gamesPage,
                              setGamesPage,
                              quizExpanded,
                              setQuizExpanded,
                              quizChoice,
                              setQuizChoice,
                              countdownEventIdx,
                              setCountdownEventIdx,
                              timerSeconds,
                              timerRunning,
                              setTimerSeconds,
                              setTimerRunning,
                              focusSeconds,
                              focusRunning,
                              setFocusSeconds,
                              setFocusRunning,
                              onLaunchRoute,
                              onClose,
                            })}
                          </div>
                          <div
                            data-widget-label="true"
                            style={{
                              color: "#ffffff",
                              textShadow: "none",
                              filter: "none",
                            }}
                            className="pt-1.5 pb-0.5 w-full text-[12px] leading-[1.2] font-medium text-center truncate px-1 pointer-events-none select-none shrink-0"
                          >
                            {shortLabel}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="flex justify-center pt-0.5">
                    <button
                      type="button"
                      id="btn-widgets-add"
                      onClick={openAddWidgetsWindow}
                      className="h-9 px-4 rounded-[10px] border border-white/50 dark:border-white/[0.14] bg-white/75 dark:bg-[#1e222b]/75 hover:bg-white/90 dark:hover:bg-[#272c38]/90 backdrop-blur-2xl shadow-md text-[13px] font-medium cursor-pointer inline-flex items-center gap-1.5 transition-colors"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Widgets picker</span>
                    </button>
                  </div>
                </>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      <AnimatePresence>
        {isOpen && widgetContextMenu && (
          <WindowsContextMenu
            key={`board-widget-ctx-${widgetContextMenu.id}-${widgetContextMenu.x}-${widgetContextMenu.y}`}
            x={widgetContextMenu.x}
            y={widgetContextMenu.y}
            ariaLabel="Widget context menu"
            items={getWidgetContextMenuItems(widgetContextMenu.id)}
            onClose={() => setWidgetContextMenu(null)}
          />
        )}
      </AnimatePresence>
    </>,
    document.body,
  );
};
