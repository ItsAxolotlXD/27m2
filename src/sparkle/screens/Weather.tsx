import React, { useContext, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { getTabSlideMotionProps } from "../utils/tabSlideTransition";
import useSWR from "swr";
import {
  ChevronDown,
  ChevronRight,
  ChevronUp,
  CloudSun,
  Compass,
  Droplets,
  ExternalLink,
  Eye,
  Gauge,
  Info,
  LocateFixed,
  Menu,
  PanelLeft,
  Pin,
  RotateCw,
  SearchSparkle,
  Settings,
  SlidersHorizontal,
  Sun,
  Sunrise,
  Sunset,
  Wind,
  X,
} from "@/sparkle/components/FluentRegularIcons";
import {
  DEFAULT_WEATHER_PLACES,
  DEFAULT_WEATHER_PREFS,
  formatTemperature,
  formatWindSpeed,
  getUvSeverityLabel,
  getWeatherConditionLabel,
  getWindCompass,
  loadWeatherAppPrefs,
  saveWeatherAppPrefs,
  searchWeatherPlaces,
  useRealtimeWeather,
  type WeatherAppPreferences,
  type WeatherPlace,
  type WeatherRefreshMs,
  type WeatherTempUnit,
} from "../hooks/useRealtimeWeather";
import { loadWidgetsPrefs } from "../components/WindowsWidgetsBoard";
import { Fluent3DWeatherIcon } from "../components/Fluent3DIcons";
import { WindowTitleBarPortalContext } from "../components/WindowFrame";
import { showAppToast } from "../utils/toast";
import { useSettings } from "../hooks/useSettings";

interface WeatherProps {
  navigate?: (path: string, state?: unknown) => void;
}

type ConditionsMetricMode = "temperature" | "precipitation" | "wind";

interface AirQualityData {
  usAqi: number;
  pm25: number;
  pm10: number;
}

interface PlaceMiniSummary {
  tempC: number;
  highC: number;
  lowC: number;
  weatherCode: number;
  conditionLabel: string;
  isDay: boolean;
  timezone: string;
}

async function fetchPlaceMiniSummary(place: WeatherPlace): Promise<PlaceMiniSummary> {
  const params = new URLSearchParams({
    latitude: String(place.latitude),
    longitude: String(place.longitude),
    current: "temperature_2m,weather_code,is_day",
    daily: "temperature_2m_max,temperature_2m_min",
    timezone: "auto",
    forecast_days: "1",
  });
  const res = await fetch(`https://api.open-meteo.com/v1/forecast?${params.toString()}`, {
    cache: "no-store",
  });
  if (!res.ok) throw new Error("Summary fetch failed");
  const json = (await res.json()) as {
    timezone: string;
    current: { temperature_2m: number; weather_code: number; is_day?: number };
    daily: { temperature_2m_max: number[]; temperature_2m_min: number[] };
  };
  const isDay = json.current.is_day !== 0;
  return {
    tempC: json.current.temperature_2m,
    highC: json.daily.temperature_2m_max[0] ?? json.current.temperature_2m,
    lowC: json.daily.temperature_2m_min[0] ?? json.current.temperature_2m,
    weatherCode: json.current.weather_code,
    conditionLabel: getWeatherConditionLabel(json.current.weather_code, isDay),
    isDay,
    timezone: json.timezone,
  };
}

async function fetchAirQuality(lat: number, lon: number): Promise<AirQualityData> {
  const params = new URLSearchParams({
    latitude: String(lat),
    longitude: String(lon),
    current: "us_aqi,pm2_5,pm10",
    timezone: "auto",
  });
  const res = await fetch(
    `https://air-quality-api.open-meteo.com/v1/air-quality?${params.toString()}`,
    { cache: "no-store" },
  );
  if (!res.ok) throw new Error("AQI fetch failed");
  const json = (await res.json()) as {
    current?: { us_aqi?: number; pm2_5?: number; pm10?: number };
  };
  return {
    usAqi: Math.round(json.current?.us_aqi ?? 42),
    pm25: Math.round((json.current?.pm2_5 ?? 10) * 10) / 10,
    pm10: Math.round((json.current?.pm10 ?? 18) * 10) / 10,
  };
}

function getAqiLabel(aqi: number): { label: string; summary: string } {
  if (aqi <= 50) {
    return {
      label: "Good",
      summary: `Air quality index is ${aqi}, which is satisfactory with little or no risk.`,
    };
  }
  if (aqi <= 100) {
    return {
      label: "Moderate",
      summary: `Air quality index is ${aqi}, which is acceptable for most people.`,
    };
  }
  if (aqi <= 150) {
    return {
      label: "Sensitive",
      summary: `Air quality index is ${aqi}. Sensitive groups may want to reduce outdoor exertion.`,
    };
  }
  if (aqi <= 200) {
    return {
      label: "Unhealthy",
      summary: `Air quality index is ${aqi}. Consider limiting prolonged outdoor activity.`,
    };
  }
  return {
    label: "Very Unhealthy",
    summary: `Air quality index is ${aqi}. Avoid heavy outdoor activity when possible.`,
  };
}

function getMoonPhaseInfo(date = new Date()): {
  name: string;
  illumination: number;
  phase: number;
} {
  // Known new moon epoch: 2000-01-06 18:14 UTC
  const synodicMonth = 29.53058867;
  const knownNewMoonMs = Date.UTC(2000, 0, 6, 18, 14, 0);
  const daysSince = (date.getTime() - knownNewMoonMs) / 86400000;
  const phase = ((daysSince % synodicMonth) + synodicMonth) % synodicMonth;
  const ratio = phase / synodicMonth;
  const illumination = Math.round(((1 - Math.cos(ratio * 2 * Math.PI)) / 2) * 100);

  let name = "Waxing Gibbous";
  if (ratio < 0.03 || ratio > 0.97) name = "New Moon";
  else if (ratio < 0.22) name = "Waxing Crescent";
  else if (ratio < 0.28) name = "First Quarter";
  else if (ratio < 0.47) name = "Waxing Gibbous";
  else if (ratio < 0.53) name = "Full Moon";
  else if (ratio < 0.72) name = "Waning Gibbous";
  else if (ratio < 0.78) name = "Last Quarter";
  else name = "Waning Crescent";

  return { name, illumination, phase: ratio };
}

function formatLocalClock(timeZone: string, epochMs = Date.now()): string {
  try {
    return new Date(epochMs).toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
      timeZone,
    });
  } catch {
    return "--:--";
  }
}

function parseMinutes(hhmm: string): number | null {
  const match = /^(\d{1,2}):(\d{2})$/.exec(hhmm.trim());
  if (!match) return null;
  return Number(match[1]) * 60 + Number(match[2]);
}

function getSkyGradient(code: number, isDay: boolean): React.CSSProperties {
  if (!isDay) {
    if (code >= 95) {
      return {
        backgroundImage:
          "linear-gradient(180deg, #0d1527 0%, #16223b 42%, #1d2d4a 78%, #162038 100%)",
      };
    }
    if (code >= 51 && code <= 86) {
      return {
        backgroundImage:
          "linear-gradient(180deg, #10192b 0%, #192842 46%, #243757 80%, #1c2942 100%)",
      };
    }
    return {
      backgroundImage:
        "linear-gradient(180deg, #0e172c 0%, #162544 45%, #233862 82%, #1b2a4d 100%)",
    };
  }
  if (code >= 95) {
    return {
      backgroundImage:
        "linear-gradient(180deg, #2b394e 0%, #3d506b 45%, #4b617d 78%, #34465e 100%)",
    };
  }
  if ((code >= 51 && code <= 86) || code === 45 || code === 48) {
    return {
      backgroundImage:
        "linear-gradient(180deg, #3c5470 0%, #4e6b8a 42%, #5c7b9c 78%, #3e5b7a 100%)",
    };
  }
  if (code === 3) {
    return {
      backgroundImage:
        "linear-gradient(180deg, #4b688a 0%, #5c7da4 36%, #3f6ea6 72%, #2f5b91 100%)",
    };
  }
  if (code === 2) {
    return {
      backgroundImage:
        "linear-gradient(180deg, #3b6ea5 0%, #2d6eb8 38%, #2266b8 72%, #1b5399 100%)",
    };
  }
  return {
    backgroundImage: "linear-gradient(180deg, #2166b5 0%, #1c70c9 40%, #2d84db 78%, #1e62ab 100%)",
  };
}

function getCardBackdrop(code: number, isDay: boolean): React.CSSProperties {
  if (!isDay) {
    return {
      backgroundImage: "linear-gradient(135deg, #101727 0%, #1c2842 58%, #263452 100%)",
    };
  }
  if (code >= 95) {
    return {
      backgroundImage: "linear-gradient(135deg, #29364a 0%, #415570 60%, #506685 100%)",
    };
  }
  if ((code >= 51 && code <= 86) || code === 45 || code === 48) {
    return {
      backgroundImage: "linear-gradient(135deg, #3e5975 0%, #5c7996 56%, #7492ad 100%)",
    };
  }
  if (code === 3) {
    return {
      backgroundImage: "linear-gradient(135deg, #496c91 0%, #6d92b5 52%, #8fb1cf 100%)",
    };
  }
  if (code === 2) {
    return {
      backgroundImage: "linear-gradient(135deg, #4a76a3 0%, #7da0c2 52%, #a2bfd9 100%)",
    };
  }
  return {
    backgroundImage: "linear-gradient(135deg, #1d6bc2 0%, #3a8ae0 55%, #6aaef0 100%)",
  };
}

const FluentWeatherGraphic: React.FC<{
  code: number;
  isDay?: boolean;
  className?: string;
}> = ({ code, isDay = true, className = "w-7 h-7" }) => {
  const uid = React.useId().replace(/[^a-zA-Z0-9]/g, "");
  const isThunder = code >= 95;
  const isSnow = (code >= 71 && code <= 77) || code === 85 || code === 86;
  const isRain = (code >= 51 && code <= 67) || (code >= 80 && code <= 82);
  const isFog = code === 45 || code === 48;
  const isClear = code === 0;
  const isMostlyClear = code === 1 || code === 2;
  const showSunOrMoon = isClear || isMostlyClear;
  const showCloud = !isClear;

  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      <defs>
        <linearGradient
          id={`sun-${uid}`}
          x1="12"
          y1="8"
          x2="40"
          y2="36"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#FFE066" />
          <stop offset="55%" stopColor="#FFB020" />
          <stop offset="100%" stopColor="#F97316" />
        </linearGradient>
        <linearGradient
          id={`moon-${uid}`}
          x1="16"
          y1="10"
          x2="42"
          y2="38"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#FEF9C3" />
          <stop offset="100%" stopColor="#FACC15" />
        </linearGradient>
        <linearGradient
          id={`cloud-main-${uid}`}
          x1="16"
          y1="22"
          x2="48"
          y2="50"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="65%" stopColor="#E6EEF8" />
          <stop offset="100%" stopColor="#C3D4E8" />
        </linearGradient>
        <linearGradient
          id={`cloud-dark-${uid}`}
          x1="16"
          y1="20"
          x2="48"
          y2="50"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#CBD5E1" />
          <stop offset="100%" stopColor="#64748B" />
        </linearGradient>
      </defs>

      {showSunOrMoon &&
        (isDay ? (
          <circle
            cx={isClear ? 32 : 25}
            cy={isClear ? 32 : 24}
            r={isClear ? 16 : 12.5}
            fill={`url(#sun-${uid})`}
          />
        ) : (
          <path
            d={
              isClear
                ? "M37 15C28.7 15 22 21.7 22 30C22 38.3 28.7 45 37 45C40.4 45 43.5 43.9 46 42C39.8 41.3 35 36.1 35 29.7C35 24 38.9 19.2 44.2 17.8C42 16 39.6 15 37 15Z"
                : "M27 12C21.5 12 17 16.5 17 22C17 27.5 21.5 32 27 32C29.4 32 31.6 31.1 33.3 29.7C29 29.2 25.7 25.6 25.7 21.2C25.7 17.3 28.4 14 32.1 13.1C30.6 12.4 28.9 12 27 12Z"
            }
            fill={`url(#moon-${uid})`}
          />
        ))}

      {showCloud && (
        <path
          d="M19 47H46.5C51.7 47 56 42.7 56 37.5C56 32.6 52.3 28.6 47.6 28.1C45.8 22.3 40.4 18 34 18C26.7 18 20.6 23.4 19.7 30.5C15.3 31.2 12 35 12 39.6C12 43.7 15.1 47 19 47Z"
          fill={isThunder || code === 3 ? `url(#cloud-dark-${uid})` : `url(#cloud-main-${uid})`}
        />
      )}

      {isFog && (
        <g stroke="#E2E8F0" strokeWidth="3.2" strokeLinecap="round" opacity="0.92">
          <line x1="16" y1="51" x2="48" y2="51" />
          <line x1="21" y1="57" x2="43" y2="57" />
        </g>
      )}

      {(isRain || isThunder) && (
        <g stroke="#7DD3FC" strokeWidth="3.2" strokeLinecap="round">
          <line x1="24" y1="51" x2="21.5" y2="57.5" />
          <line x1="34" y1="51" x2="31.5" y2="57.5" />
          {!isThunder && <line x1="44" y1="51" x2="41.5" y2="57.5" />}
        </g>
      )}

      {isThunder && (
        <path d="M36 45L31 53.5H36.5L34.5 60.5L43 50.5H37.2L39.5 45H36Z" fill="#FACC15" />
      )}

      {isSnow && (
        <g fill="#F8FAFC">
          <circle cx="24" cy="54" r="2.2" />
          <circle cx="34" cy="56" r="2.2" />
          <circle cx="44" cy="54" r="2.2" />
        </g>
      )}
    </svg>
  );
};

const SidebarCityCard: React.FC<{
  place: WeatherPlace;
  isActive: boolean;
  isCurrentLocation?: boolean;
  tempUnit: WeatherTempUnit;
  canRemove: boolean;
  refreshMs: WeatherRefreshMs;
  onSelect: () => void;
  onRemove?: () => void;
}> = ({
  place,
  isActive,
  isCurrentLocation = false,
  tempUnit,
  canRemove,
  refreshMs,
  onSelect,
  onRemove,
}) => {
  const { data } = useSWR(
    ["weather-card-summary", place.id, place.latitude.toFixed(3), place.longitude.toFixed(3)],
    () => fetchPlaceMiniSummary(place),
    {
      refreshInterval: Math.max(refreshMs, 120000),
      revalidateOnFocus: false,
      dedupingInterval: 60000,
    },
  );

  const isDay = data?.isDay ?? true;
  const code = data?.weatherCode ?? 2;
  const localTime = data ? formatLocalClock(data.timezone) : "";

  return (
    <div className="group relative">
      <button
        type="button"
        data-weather-city-card="true"
        data-liquid-glass-ignore="true"
        onClick={onSelect}
        style={{ ...getCardBackdrop(code, isDay), borderRadius: "14px" }}
        className={`relative w-full overflow-hidden rounded-[14px] px-3.5 py-2.5 text-left text-white transition-all cursor-pointer border-0 flex flex-col justify-between min-h-[82px] ${
          isActive
            ? "ring-[1.5px] ring-white/75 shadow-[0_6px_18px_rgba(0,0,0,0.3)]"
            : "ring-1 ring-white/15 hover:ring-white/35 opacity-92 hover:opacity-100"
        }`}
      >
        {/* Soft atmospheric haze overlay inside card */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-45"
          style={{
            background: isDay
              ? "radial-gradient(ellipse at 72% 28%, rgba(255,255,255,0.48) 0%, rgba(255,255,255,0.06) 58%, transparent 100%)"
              : "radial-gradient(circle at 75% 25%, rgba(191,219,254,0.22) 0%, transparent 60%)",
          }}
        />
        {!isDay && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-50"
            style={{
              backgroundImage:
                "radial-gradient(1px 1px at 18% 28%, #fff 90%, transparent), radial-gradient(1px 1px at 42% 18%, #fff 90%, transparent), radial-gradient(1.2px 1.2px at 66% 36%, #fff 90%, transparent), radial-gradient(1px 1px at 84% 22%, #fff 90%, transparent), radial-gradient(1px 1px at 28% 62%, #fff 90%, transparent)",
            }}
          />
        )}

        <div className="relative z-10 flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="text-[14.5px] font-semibold leading-tight tracking-tight truncate drop-shadow-sm">
              {place.name}
            </div>
            <div className="text-[10.5px] font-medium text-white/80 leading-tight mt-0.5 tabular-nums truncate">
              {isCurrentLocation ? "My Location" : localTime || place.subtitle}
            </div>
          </div>
          <div className="text-[31px] font-extralight leading-none tracking-tight tabular-nums drop-shadow-sm">
            {data ? `${formatTemperature(data.tempC, tempUnit)}°` : "--°"}
          </div>
        </div>

        <div className="relative z-10 flex items-center justify-between gap-2 mt-2.5 text-[10.5px] font-medium text-white/90">
          <span className="truncate">{data?.conditionLabel ?? "Loading…"}</span>
          <span className="shrink-0 tabular-nums text-white/85">
            {data
              ? `H:${formatTemperature(data.highC, tempUnit)}° L:${formatTemperature(data.lowC, tempUnit)}°`
              : ""}
          </span>
        </div>
      </button>

      {canRemove && onRemove && (
        <button
          type="button"
          aria-label={`Remove ${place.name}`}
          onClick={(e) => {
            e.stopPropagation();
            onRemove();
          }}
          className="absolute -top-1.5 -right-1.5 z-20 w-5 h-5 rounded-full bg-black/75 hover:bg-black text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer border border-white/25"
        >
          <X className="w-2.5 h-2.5" />
        </button>
      )}
    </div>
  );
};

const WindCompassDial: React.FC<{
  speedLabel: string;
  unitLabel: string;
  directionDeg: number;
}> = ({ speedLabel, unitLabel, directionDeg }) => (
  <svg viewBox="0 0 112 112" className="w-[104px] h-[104px] mx-auto" aria-hidden="true">
    {/* Outer tick ring */}
    {Array.from({ length: 36 }).map((_, i) => {
      const angle = (i * 10 * Math.PI) / 180;
      const major = i % 9 === 0;
      const r1 = major ? 42 : 45;
      const r2 = 49;
      return (
        <line
          key={i}
          x1={56 + r1 * Math.cos(angle)}
          y1={56 + r1 * Math.sin(angle)}
          x2={56 + r2 * Math.cos(angle)}
          y2={56 + r2 * Math.sin(angle)}
          stroke="rgba(255,255,255,0.45)"
          strokeWidth={major ? 1.6 : 1}
          strokeLinecap="round"
        />
      );
    })}

    {/* Cardinal labels */}
    <text
      x="56"
      y="20"
      textAnchor="middle"
      fill="rgba(255,255,255,0.72)"
      fontSize="9"
      fontWeight="600"
    >
      N
    </text>
    <text
      x="93"
      y="59.5"
      textAnchor="middle"
      fill="rgba(255,255,255,0.72)"
      fontSize="9"
      fontWeight="600"
    >
      E
    </text>
    <text
      x="56"
      y="99"
      textAnchor="middle"
      fill="rgba(255,255,255,0.72)"
      fontSize="9"
      fontWeight="600"
    >
      S
    </text>
    <text
      x="19"
      y="59.5"
      textAnchor="middle"
      fill="rgba(255,255,255,0.72)"
      fontSize="9"
      fontWeight="600"
    >
      W
    </text>

    {/* Direction arrow rotated to wind direction */}
    <g transform={`rotate(${directionDeg} 56 56)`}>
      <line x1="56" y1="14" x2="56" y2="94" stroke="rgba(255,255,255,0.38)" strokeWidth="1.4" />
      <polygon points="56,11 52,20 60,20" fill="#ffffff" />
      <circle cx="56" cy="95" r="3" fill="none" stroke="#ffffff" strokeWidth="1.5" />
    </g>

    {/* Center pill readout */}
    <circle cx="56" cy="56" r="21" fill="rgba(15, 23, 42, 0.25)" />
    <text x="56" y="54" textAnchor="middle" fill="#ffffff" fontSize="16" fontWeight="500">
      {speedLabel}
    </text>
    <text
      x="56"
      y="65"
      textAnchor="middle"
      fill="rgba(255,255,255,0.78)"
      fontSize="8.5"
      fontWeight="500"
    >
      {unitLabel}
    </text>
  </svg>
);

const MoonDisc: React.FC<{ phase: number }> = ({ phase }) => {
  const uid = React.useId().replace(/[^a-zA-Z0-9]/g, "");
  // Approximate lit side using simple overlapping ellipse terminator
  const waxing = phase <= 0.5;
  const illum = (1 - Math.cos(phase * 2 * Math.PI)) / 2;
  const shadowRx = Math.abs(1 - 2 * illum) * 44;

  return (
    <svg viewBox="0 0 100 100" className="w-[88px] h-[88px] mx-auto drop-shadow" aria-hidden="true">
      <defs>
        <radialGradient id={`moon-surf-${uid}`} cx="38%" cy="35%" r="65%">
          <stop offset="0%" stopColor="#f1f5f9" />
          <stop offset="55%" stopColor="#cbd5e1" />
          <stop offset="100%" stopColor="#94a3b8" />
        </radialGradient>
        <clipPath id={`moon-clip-${uid}`}>
          <circle cx="50" cy="50" r="44" />
        </clipPath>
      </defs>
      <circle cx="50" cy="50" r="44" fill="rgba(15,23,42,0.45)" />
      <g clipPath={`url(#moon-clip-${uid})`}>
        <circle cx="50" cy="50" r="44" fill={`url(#moon-surf-${uid})`} />
        {/* subtle craters */}
        <circle cx="36" cy="36" r="8" fill="rgba(100,116,139,0.22)" />
        <circle cx="62" cy="44" r="6" fill="rgba(100,116,139,0.18)" />
        <circle cx="48" cy="64" r="10" fill="rgba(100,116,139,0.16)" />
        <circle cx="68" cy="68" r="5" fill="rgba(100,116,139,0.2)" />
        {/* phase shadow */}
        {illum < 0.98 && (
          <>
            <rect x={waxing ? 6 : 50} y="6" width="44" height="88" fill="rgba(12, 24, 48, 0.72)" />
            <ellipse
              cx="50"
              cy="50"
              rx={shadowRx}
              ry="44"
              fill={illum > 0.5 ? `url(#moon-surf-${uid})` : "rgba(12, 24, 48, 0.72)"}
            />
          </>
        )}
      </g>
      <circle cx="50" cy="50" r="44" fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="1" />
    </svg>
  );
};

const SunArcGraphic: React.FC<{ sunrise: string; sunset: string; timeIso: string }> = ({
  sunrise,
  sunset,
  timeIso,
}) => {
  const sr = parseMinutes(sunrise) ?? 360;
  const ss = parseMinutes(sunset) ?? 1080;
  const nowMin = parseMinutes(timeIso.slice(11, 16)) ?? 720;
  const t = Math.max(0, Math.min(1, (nowMin - sr) / Math.max(1, ss - sr)));
  const x = 10 + t * 140;
  const y = 40 - Math.sin(t * Math.PI) * 28;
  const isUp = nowMin >= sr && nowMin <= ss;

  return (
    <svg viewBox="0 0 160 56" className="w-full h-[50px]" aria-hidden="true">
      <line x1="4" y1="40" x2="156" y2="40" stroke="rgba(255,255,255,0.35)" strokeWidth="1" />
      <path
        d="M 10 40 Q 80 -16 150 40"
        fill="none"
        stroke="rgba(255,255,255,0.35)"
        strokeWidth="2"
        strokeDasharray="3 3"
      />
      {isUp && (
        <>
          <circle cx={x} cy={y} r="7" fill="rgba(255,255,255,0.25)" />
          <circle cx={x} cy={y} r="3.5" fill="#ffffff" />
        </>
      )}
    </svg>
  );
};

const WeatherToggle: React.FC<{ checked: boolean; onChange: () => void; ariaLabel: string }> = ({
  checked,
  onChange,
  ariaLabel,
}) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={ariaLabel}
    onClick={onChange}
    className={`relative inline-flex items-center w-[42px] h-[22px] rounded-full transition-colors cursor-pointer shrink-0 border ${
      checked ? "bg-[#4CC2FF] border-transparent" : "bg-white/[0.12] border-white/40"
    }`}
  >
    <span
      className={`inline-block w-[14px] h-[14px] rounded-full transition-transform ${
        checked ? "translate-x-[23px] bg-[#001829]" : "translate-x-[3px] bg-white/80"
      }`}
    />
  </button>
);

export const Weather: React.FC<WeatherProps> = ({ navigate }) => {
  const { settings } = useSettings();
  const { isInsideWindowFrame, isCompactWindow } = useContext(WindowTitleBarPortalContext);

  const [prefs, setPrefs] = useState<WeatherAppPreferences>(() =>
    loadWeatherAppPrefs(loadWidgetsPrefs().selectedCityId),
  );
  const [activePlace, setActivePlace] = useState<WeatherPlace>(() => {
    const initial = loadWeatherAppPrefs(loadWidgetsPrefs().selectedCityId);
    return (
      initial.savedPlaces.find((p) => p.id === initial.selectedPlaceId) ??
      initial.savedPlaces[0] ??
      DEFAULT_WEATHER_PLACES[0]!
    );
  });

  const [selectedDayIndex, setSelectedDayIndex] = useState(0);
  const [conditionsMode, setConditionsMode] = useState<ConditionsMetricMode>("temperature");
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<WeatherPlace[]>([]);
  const [isSearching, setIsSearching] = useState(false);

  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isMobileDrawerOpen, setIsMobileDrawerOpen] = useState(false);
  const [isSettingsView, setIsSettingsView] = useState(false);
  const [moreSettingsExpanded, setMoreSettingsExpanded] = useState(false);
  const [aboutExpanded, setAboutExpanded] = useState(true);
  const [isLocating, setIsLocating] = useState(false);

  const hourlyScrollerRef = useRef<HTMLDivElement>(null);

  const { data, error, isLoading, isValidating, mutate } = useRealtimeWeather(
    activePlace,
    prefs.refreshMs,
  );

  const { data: aqiData } = useSWR<AirQualityData>(
    ["weather-aqi", activePlace.latitude.toFixed(3), activePlace.longitude.toFixed(3)],
    () => fetchAirQuality(activePlace.latitude, activePlace.longitude),
    {
      refreshInterval: Math.max(prefs.refreshMs, 300000),
      revalidateOnFocus: false,
      dedupingInterval: 120000,
    },
  );

  const updatePrefs = (updater: (prev: WeatherAppPreferences) => WeatherAppPreferences) => {
    setPrefs((prev) => {
      const next = updater(prev);
      saveWeatherAppPrefs(next);
      return next;
    });
  };

  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (trimmed.length < 2) {
      setSearchResults([]);
      setIsSearching(false);
      return;
    }

    const controller = new AbortController();
    setIsSearching(true);
    const timer = window.setTimeout(async () => {
      try {
        const results = await searchWeatherPlaces(trimmed, controller.signal);
        setSearchResults(results);
      } catch {
        if (!controller.signal.aborted) {
          setSearchResults([]);
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsSearching(false);
        }
      }
    }, 260);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [searchQuery]);

  const isPlaceSaved = useMemo(
    () => prefs.savedPlaces.some((p) => p.id === activePlace.id),
    [prefs.savedPlaces, activePlace.id],
  );

  const handleSelectPlace = (place: WeatherPlace) => {
    setActivePlace(place);
    setSelectedDayIndex(0);
    setIsSettingsView(false);
    setSearchQuery("");
    setSearchResults([]);
    setIsMobileDrawerOpen(false);
    if (prefs.savedPlaces.some((p) => p.id === place.id)) {
      updatePrefs((prev) => ({ ...prev, selectedPlaceId: place.id }));
    }
  };

  const handleTogglePinPlace = (place: WeatherPlace) => {
    updatePrefs((prev) => {
      const exists = prev.savedPlaces.some((p) => p.id === place.id);
      if (exists) {
        if (prev.savedPlaces.length <= 1) {
          showAppToast("Keep at least one pinned location.");
          return prev;
        }
        const filtered = prev.savedPlaces.filter((p) => p.id !== place.id);
        const nextSelected =
          prev.selectedPlaceId === place.id ? (filtered[0]?.id ?? "hanoi") : prev.selectedPlaceId;
        if (activePlace.id === place.id && filtered[0]) {
          setActivePlace(filtered[0]);
        }
        return {
          ...prev,
          savedPlaces: filtered,
          selectedPlaceId: nextSelected,
        };
      }
      return {
        ...prev,
        selectedPlaceId: place.id,
        savedPlaces: [...prev.savedPlaces, place],
      };
    });
  };

  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) {
      showAppToast("Geolocation is not supported in this browser.");
      return;
    }
    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Math.round(pos.coords.latitude * 1000) / 1000;
        const lon = Math.round(pos.coords.longitude * 1000) / 1000;
        const gpsPlace: WeatherPlace = {
          id: `gps-${lat}-${lon}`,
          name: "Current Location",
          subtitle: `${lat.toFixed(2)}°, ${lon.toFixed(2)}°`,
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
        };
        setActivePlace(gpsPlace);
        setSelectedDayIndex(0);
        setIsSettingsView(false);
        setIsMobileDrawerOpen(false);
        setIsLocating(false);
      },
      () => {
        setIsLocating(false);
        showAppToast("Could not access device location.");
      },
      { enableHighAccuracy: false, timeout: 8000 },
    );
  };

  const selectedDay = data?.daily[selectedDayIndex] ?? data?.daily[0];
  const todaySummary = data?.daily[0];

  const displayedHourly = useMemo(() => {
    if (!data) return [];
    if (selectedDayIndex === 0 || !selectedDay) {
      const nowIdx = Math.max(
        0,
        data.hourly.findIndex((h) => h.hourLabel === "Now"),
      );
      return data.hourly.slice(nowIdx, nowIdx + 24);
    }
    return data.hourly.filter((h) => h.dayDateKey === selectedDay.dateKey);
  }, [data, selectedDayIndex, selectedDay]);

  const weeklyRange = useMemo(() => {
    if (!data?.daily.length) return { min: 0, max: 30 };
    const min = Math.min(...data.daily.map((d) => d.lowC));
    const max = Math.max(...data.daily.map((d) => d.highC));
    return { min, max: Math.max(max, min + 1) };
  }, [data]);

  const moonInfo = useMemo(() => getMoonPhaseInfo(), []);
  const skyStyle = data
    ? getSkyGradient(data.current.weatherCode, data.current.isDay)
    : getSkyGradient(2, true);
  const effectiveIsDay = data?.current.isDay ?? true;

  const sidebarPlaces = useMemo(() => {
    const list = [...prefs.savedPlaces];
    if (activePlace.id.startsWith("gps-") && !list.some((p) => p.id === activePlace.id)) {
      list.unshift(activePlace);
    }
    return list;
  }, [prefs.savedPlaces, activePlace]);

  const aqiValue = aqiData?.usAqi ?? 40;
  const aqiMeta = getAqiLabel(aqiValue);
  const aqiPercent = Math.max(2, Math.min(98, (aqiValue / 300) * 100));
  const uvPercent = data ? Math.max(3, Math.min(97, (data.current.uvIndex / 11) * 100)) : 20;

  const effectiveCompact = isInsideWindowFrame ? Boolean(isCompactWindow) : false;

  const renderSidebarContent = (isDrawer = false) => (
    <div className="flex flex-col h-full min-h-0">
      {/* Top header row with drag region for macOS traffic lights + sidebar toggle */}
      <div
        data-window-drag-region={isInsideWindowFrame && !isDrawer ? "true" : undefined}
        className={`h-[44px] px-3 flex items-center justify-end shrink-0 ${
          isInsideWindowFrame && !isDrawer ? "pl-[74px]" : "justify-between"
        }`}
      >
        {(isDrawer || !isInsideWindowFrame) && (
          <div className="flex items-center gap-2 min-w-0">
            <Fluent3DWeatherIcon className="w-4 h-4 shrink-0" />
            <span className="text-[13px] font-semibold text-white truncate">Weather</span>
          </div>
        )}
        <button
          type="button"
          onClick={() => {
            if (isDrawer) setIsMobileDrawerOpen(false);
            else setIsSidebarCollapsed(true);
          }}
          aria-label="Hide sidebar"
          title="Hide sidebar"
          className="w-7 h-7 rounded-[7px] flex items-center justify-center text-white/80 hover:text-white hover:bg-white/12 transition-colors cursor-pointer border-0 bg-transparent shrink-0"
        >
          {isDrawer ? <X className="w-4 h-4" /> : <PanelLeft className="w-4 h-4" />}
        </button>
      </div>

      {/* Menubar-style Search capsule */}
      <div className="px-3 pb-2.5 shrink-0">
        <div className="menubar-search-capsule menubar-search-capsule-on-dark h-[30px] pl-3 pr-2.5 rounded-full flex items-center gap-2">
          <SearchSparkle className="w-[15px] h-[15px] text-white/85 shrink-0 opacity-90" />
          <input
            type="text"
            value={searchQuery}
            spellCheck={false}
            autoCapitalize="off"
            autoComplete="off"
            autoCorrect="off"
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape" && searchQuery) {
                e.stopPropagation();
                setSearchQuery("");
                setSearchResults([]);
              }
            }}
            placeholder="Search places"
            aria-label="Search locations"
            className="w-full bg-transparent border-0 outline-none text-[12px] text-white placeholder:text-white/65"
          />
          {searchQuery && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => {
                setSearchQuery("");
                setSearchResults([]);
              }}
              className="w-4 h-4 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer border-0 shrink-0 text-white"
            >
              <X className="w-2.5 h-2.5" />
            </button>
          )}
        </div>

        {/* Live geocoding search dropdown */}
        {searchQuery.trim().length >= 2 && (
          <div className="mt-1.5 rounded-[12px] bg-[#162238]/92 backdrop-blur-2xl border border-white/15 shadow-2xl overflow-hidden max-h-[240px] overflow-y-auto p-1 text-white">
            {isSearching ? (
              <div className="px-2.5 py-3 text-[12px] text-white/65 text-center">
                Searching places…
              </div>
            ) : searchResults.length === 0 ? (
              <div className="px-2.5 py-3 text-[12px] text-white/65 text-center">
                No matching places
              </div>
            ) : (
              searchResults.map((place) => {
                const saved = prefs.savedPlaces.some((p) => p.id === place.id);
                return (
                  <div
                    key={place.id}
                    className="flex items-center justify-between gap-1.5 px-2.5 py-1.5 rounded-[8px] hover:bg-white/12 transition-colors"
                  >
                    <button
                      type="button"
                      onClick={() => handleSelectPlace(place)}
                      className="flex-1 text-left min-w-0 cursor-pointer border-0 bg-transparent text-white"
                    >
                      <div className="text-[12.5px] font-medium truncate">{place.name}</div>
                      <div className="text-[10.5px] text-white/65 truncate">{place.subtitle}</div>
                    </button>
                    <button
                      type="button"
                      aria-label={saved ? `Unpin ${place.name}` : `Pin ${place.name}`}
                      onClick={() => handleTogglePinPlace(place)}
                      className={`w-6 h-6 rounded-[6px] flex items-center justify-center cursor-pointer transition-colors shrink-0 border-0 ${
                        saved
                          ? "bg-[#4CC2FF]/25 text-[#9ce0ff]"
                          : "bg-transparent text-white/65 hover:text-white hover:bg-white/12"
                      }`}
                    >
                      <Pin className="w-3 h-3" />
                    </button>
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>

      {/* Stacked atmospheric city cards matching macOS Weather */}
      <div className="flex-1 min-h-0 overflow-y-auto px-3 pb-3 space-y-2.5">
        {sidebarPlaces.map((place) => {
          const isCurrentLoc = place.id.startsWith("gps-");
          return (
            <SidebarCityCard
              key={place.id}
              place={place}
              isActive={!isSettingsView && place.id === activePlace.id}
              isCurrentLocation={isCurrentLoc}
              tempUnit={prefs.tempUnit}
              refreshMs={prefs.refreshMs}
              canRemove={!isCurrentLoc && prefs.savedPlaces.length > 1}
              onSelect={() => handleSelectPlace(place)}
              onRemove={() => handleTogglePinPlace(place)}
            />
          );
        })}
      </div>

      {/* Subtle footer actions: GPS & Settings */}
      <div className="px-3 py-2 border-t border-white/10 flex items-center justify-between gap-2 shrink-0">
        <button
          type="button"
          onClick={handleUseCurrentLocation}
          disabled={isLocating}
          className="h-7 px-2.5 rounded-full bg-white/10 hover:bg-white/18 text-white/90 text-[11.5px] font-medium flex items-center gap-1.5 cursor-pointer border-0 transition-colors disabled:opacity-50"
        >
          <LocateFixed className={`w-3.5 h-3.5 ${isLocating ? "animate-spin" : ""}`} />
          <span>My Location</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setIsSettingsView((v) => !v);
            if (isDrawer) setIsMobileDrawerOpen(false);
          }}
          aria-label="Weather settings"
          title="Settings"
          className={`w-7 h-7 rounded-full flex items-center justify-center cursor-pointer border-0 transition-colors ${
            isSettingsView
              ? "bg-white/25 text-white"
              : "bg-white/10 hover:bg-white/18 text-white/85"
          }`}
        >
          <Settings className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );

  const weatherCardClass =
    "rounded-[14px] bg-[#0b182e]/22 border border-white/[0.12] backdrop-blur-md p-3.5";

  return (
    <div
      id="winui-weather-app"
      style={skyStyle}
      className="relative w-full h-full min-h-0 flex overflow-hidden select-none text-white"
    >
      {/* Subtle full-canvas atmospheric cloud wisps matching macOS Weather */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div
          className="absolute -top-24 left-[18%] w-[680px] h-[240px] rounded-full blur-3xl opacity-45"
          style={{
            background: effectiveIsDay
              ? "linear-gradient(90deg, rgba(255,255,255,0.42), rgba(226,238,255,0.18), rgba(255,255,255,0.28))"
              : "linear-gradient(90deg, rgba(148,163,184,0.14), rgba(191,219,254,0.1), transparent)",
          }}
        />
        <div
          className="absolute top-[10%] right-[-8%] w-[460px] h-[200px] rounded-full blur-3xl opacity-35"
          style={{
            background: effectiveIsDay
              ? "radial-gradient(circle, rgba(255,255,255,0.45) 0%, transparent 72%)"
              : "radial-gradient(circle, rgba(96,165,250,0.14) 0%, transparent 70%)",
          }}
        />
      </div>

      {/* Left Translucent Sidebar */}
      {!effectiveCompact && !isSidebarCollapsed && (
        <aside
          id="winui-weather-sidebar"
          aria-label="Saved locations"
          style={{
            backgroundColor: "rgba(0, 0, 0, 0.6)",
            WebkitBackdropFilter: "blur(10px) saturate(150%)",
            backdropFilter: "blur(10px) saturate(150%)",
          }}
          className={`${
            isInsideWindowFrame ? "flex" : "hidden md:flex"
          } relative z-20 w-[248px] shrink-0 h-full flex-col border-r border-white/[0.1] text-white`}
        >
          {renderSidebarContent(false)}
        </aside>
      )}

      {/* Mobile / Compact Overlay Sidebar Drawer */}
      <AnimatePresence>
        {isMobileDrawerOpen && (
          <div
            className={`${isInsideWindowFrame ? "" : "md:hidden "}absolute inset-0 z-[150] flex`}
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
              onClick={() => setIsMobileDrawerOpen(false)}
              className="absolute inset-0 bg-black/45 backdrop-blur-[2px]"
            />
            <motion.aside
              id="winui-weather-sidebar"
              aria-label="Saved locations"
              initial={{ x: -264 }}
              animate={{ x: 0 }}
              exit={{ x: -264 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              style={{
                backgroundColor: "rgba(0, 0, 0, 0.6)",
                WebkitBackdropFilter: "blur(10px) saturate(150%)",
                backdropFilter: "blur(10px) saturate(150%)",
              }}
              className="relative z-10 w-[248px] max-w-[84%] h-full flex flex-col border-r border-white/[0.1] text-white"
            >
              {renderSidebarContent(true)}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Right Main Atmospheric Canvas */}
      <div
        id="winui-weather-forecast-pane"
        className="relative z-10 flex-1 min-w-0 min-h-0 flex flex-col overflow-hidden text-white"
      >
        {/* Top drag bar & subtle window controls */}
        <div
          data-window-drag-region={isInsideWindowFrame ? "true" : undefined}
          className={`h-[40px] px-3.5 flex items-center justify-between gap-2 shrink-0 ${
            isInsideWindowFrame && (effectiveCompact || isSidebarCollapsed) ? "pl-[76px]" : ""
          }`}
        >
          <div className="flex items-center gap-1.5">
            {(isSidebarCollapsed || effectiveCompact) && (
              <button
                type="button"
                onClick={() => {
                  if (effectiveCompact) setIsMobileDrawerOpen(true);
                  else setIsSidebarCollapsed(false);
                }}
                aria-label="Show sidebar"
                title="Show sidebar"
                className="w-7 h-7 rounded-[7px] flex items-center justify-center bg-white/10 hover:bg-white/20 text-white cursor-pointer border-0 transition-colors"
              >
                <PanelLeft className="w-4 h-4" />
              </button>
            )}
            {!isInsideWindowFrame && (
              <button
                type="button"
                onClick={() => setIsMobileDrawerOpen(true)}
                aria-label="Open locations"
                className="md:hidden w-7 h-7 rounded-[7px] flex items-center justify-center bg-white/10 hover:bg-white/20 text-white cursor-pointer border-0"
              >
                <Menu className="w-4 h-4" />
              </button>
            )}
          </div>

          {!isSettingsView && (
            <div className="flex items-center gap-1.5">
              {!activePlace.id.startsWith("gps-") && (
                <button
                  type="button"
                  onClick={() => handleTogglePinPlace(activePlace)}
                  aria-label={isPlaceSaved ? "Unpin location" : "Pin location"}
                  title={isPlaceSaved ? "Unpin location" : "Pin location"}
                  className={`w-7 h-7 rounded-full flex items-center justify-center cursor-pointer border-0 transition-colors ${
                    isPlaceSaved
                      ? "bg-white/22 text-white"
                      : "bg-white/10 hover:bg-white/20 text-white/85"
                  }`}
                >
                  <Pin className="w-3.5 h-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={() => void mutate()}
                aria-label="Refresh weather"
                title="Refresh weather"
                className="w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 text-white/90 flex items-center justify-center cursor-pointer border-0 transition-colors"
              >
                <RotateCw className={`w-3.5 h-3.5 ${isValidating ? "animate-spin" : ""}`} />
              </button>
            </div>
          )}
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 min-h-0 overflow-y-auto px-4 sm:px-7 pb-7">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={isSettingsView ? "settings" : activePlace.id}
              {...getTabSlideMotionProps(
                settings.reduceAllMotion || settings.animateControls === false,
              )}
            >
              {isSettingsView ? (
                /* SETTINGS PAGE */
                <div className="max-w-[720px] mx-auto space-y-5 pt-2">
                  <div className="flex items-center justify-between gap-3">
                    <h2 className="text-[20px] font-semibold tracking-tight">Settings</h2>
                    <button
                      type="button"
                      onClick={() => setIsSettingsView(false)}
                      className="h-8 px-3.5 rounded-full bg-white/14 hover:bg-white/22 text-[12.5px] font-medium cursor-pointer border-0 text-white transition-colors"
                    >
                      Done
                    </button>
                  </div>

                  <div className="space-y-2.5">
                    <div
                      className={`${weatherCardClass} flex flex-wrap items-center justify-between gap-4`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <Fluent3DWeatherIcon className="w-6 h-6 shrink-0" />
                        <div className="min-w-0">
                          <div className="text-[13.5px] font-medium">Temperature unit</div>
                          <div className="text-[11.5px] text-white/75">
                            Choose Celsius (°C) or Fahrenheit (°F)
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {(
                          [
                            ["C", "°C"],
                            ["F", "°F"],
                          ] as const
                        ).map(([unitKey, label]) => {
                          const active = prefs.tempUnit === unitKey;
                          return (
                            <button
                              key={unitKey}
                              type="button"
                              onClick={() => updatePrefs((p) => ({ ...p, tempUnit: unitKey }))}
                              className={`h-8 px-4 rounded-full border-0 text-[12.5px] font-medium cursor-pointer transition-colors ${
                                active
                                  ? "bg-white text-[#0b182e] font-semibold"
                                  : "bg-white/12 hover:bg-white/20 text-white"
                              }`}
                            >
                              {label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div
                      className={`${weatherCardClass} flex flex-wrap items-center justify-between gap-4`}
                    >
                      <div>
                        <div className="text-[13.5px] font-medium">Real-time sync interval</div>
                        <div className="text-[11.5px] text-white/75">
                          How frequently live conditions update automatically
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {([30000, 60000, 120000] as WeatherRefreshMs[]).map((ms) => {
                          const active = prefs.refreshMs === ms;
                          return (
                            <button
                              key={ms}
                              type="button"
                              onClick={() => updatePrefs((p) => ({ ...p, refreshMs: ms }))}
                              className={`h-8 px-3.5 rounded-full border-0 text-[12.5px] font-medium tabular-nums cursor-pointer transition-colors ${
                                active
                                  ? "bg-white text-[#0b182e] font-semibold"
                                  : "bg-white/12 hover:bg-white/20 text-white"
                              }`}
                            >
                              {ms === 30000 ? "30s" : ms === 60000 ? "1m" : "2m"}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="rounded-[14px] bg-[#0b182e]/22 border border-white/[0.12] backdrop-blur-md overflow-hidden">
                      <button
                        type="button"
                        onClick={() => setMoreSettingsExpanded((v) => !v)}
                        className="w-full px-4 py-3.5 flex items-center justify-between gap-4 hover:bg-white/[0.06] cursor-pointer border-0 bg-transparent text-left text-white"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <SlidersHorizontal className="w-4 h-4 shrink-0" />
                          <div>
                            <div className="text-[13.5px] font-medium">Units & display options</div>
                            <div className="text-[11.5px] text-white/75">
                              Wind & visibility units and hourly forecast panel
                            </div>
                          </div>
                        </div>
                        <ChevronRight
                          className={`w-4 h-4 transition-transform shrink-0 ${
                            moreSettingsExpanded ? "rotate-90" : ""
                          }`}
                        />
                      </button>

                      <AnimatePresence>
                        {moreSettingsExpanded && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: "auto", opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            className="overflow-hidden border-t border-white/[0.1]"
                          >
                            <div className="px-4 py-3 space-y-3 text-[12.5px]">
                              <div className="flex items-center justify-between gap-4">
                                <span>Use metric wind & visibility (km/h · km)</span>
                                <WeatherToggle
                                  checked={prefs.windUnit === "kmh"}
                                  onChange={() =>
                                    updatePrefs((p) => ({
                                      ...p,
                                      windUnit: p.windUnit === "kmh" ? "mph" : "kmh",
                                    }))
                                  }
                                  ariaLabel="Use metric wind and visibility units"
                                />
                              </div>
                              <div className="flex items-center justify-between gap-4">
                                <span>Show Conditions hourly card</span>
                                <WeatherToggle
                                  checked={prefs.showHourlyPanel}
                                  onChange={() =>
                                    updatePrefs((p) => ({
                                      ...p,
                                      showHourlyPanel: !p.showHourlyPanel,
                                    }))
                                  }
                                  ariaLabel="Show Conditions hourly card"
                                />
                              </div>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>

                    <div className="rounded-[14px] bg-[#0b182e]/22 border border-white/[0.12] backdrop-blur-md overflow-hidden divide-y divide-white/[0.1]">
                      <button
                        type="button"
                        onClick={() => setAboutExpanded((v) => !v)}
                        className="w-full px-4 py-3.5 flex items-center justify-between gap-4 hover:bg-white/[0.06] cursor-pointer border-0 bg-transparent text-left text-white"
                      >
                        <div className="flex items-center gap-3">
                          <Info className="w-4 h-4 shrink-0" />
                          <div>
                            <div className="text-[13.5px] font-medium">About Weather</div>
                            <div className="text-[11.5px] text-white/75">
                              Live Open-Meteo Forecast & Air Quality Feed
                            </div>
                          </div>
                        </div>
                        {aboutExpanded ? (
                          <ChevronUp className="w-4 h-4 shrink-0" />
                        ) : (
                          <ChevronDown className="w-4 h-4 shrink-0" />
                        )}
                      </button>
                      {aboutExpanded && (
                        <>
                          {[
                            {
                              label: "Open System Preferences",
                              action: () => navigate?.("/system-settings"),
                            },
                            {
                              label: "Restore default locations & settings",
                              action: () => {
                                updatePrefs(() => DEFAULT_WEATHER_PREFS);
                                setActivePlace(DEFAULT_WEATHER_PLACES[0]!);
                                showAppToast("Weather settings restored to defaults", {
                                  appName: "Weather",
                                });
                              },
                            },
                          ].map((row) => (
                            <button
                              key={row.label}
                              type="button"
                              onClick={row.action}
                              className="w-full px-11 py-3 flex items-center justify-between text-[13px] hover:bg-white/[0.06] cursor-pointer border-0 bg-transparent text-left text-white"
                            >
                              <span>{row.label}</span>
                              <ExternalLink className="w-3.5 h-3.5 opacity-70" />
                            </button>
                          ))}
                        </>
                      )}
                    </div>
                  </div>
                </div>
              ) : (
                /* MACOS WEATHER FORECAST VIEW */
                <div className="max-w-[920px] mx-auto flex flex-col gap-5">
                  {error && (
                    <div
                      role="alert"
                      className="rounded-[12px] px-3.5 py-2.5 bg-red-950/55 border border-red-300/35 backdrop-blur-md flex items-center justify-between gap-3 text-[12.5px]"
                    >
                      <span>Unable to sync live weather right now.</span>
                      <button
                        type="button"
                        onClick={() => void mutate()}
                        className="px-2.5 py-1 rounded-[6px] bg-white/18 hover:bg-white/28 font-semibold cursor-pointer border-0 text-white"
                      >
                        Retry
                      </button>
                    </div>
                  )}

                  {isLoading && !data ? (
                    <div className="flex flex-col items-center gap-4 pt-6 pb-8">
                      <div className="h-4 w-24 rounded bg-white/20" />
                      <div className="h-8 w-44 rounded bg-white/20" />
                      <div className="h-16 w-28 rounded bg-white/20" />
                      <div className="w-full grid grid-cols-1 lg:grid-cols-[1fr_1.12fr] gap-3.5 mt-4">
                        <div className="h-48 rounded-[14px] bg-white/14" />
                        <div className="h-48 rounded-[14px] bg-white/14" />
                      </div>
                    </div>
                  ) : data ? (
                    <>
                      {/* Centered Hero matching image 2 */}
                      <section
                        aria-label="Current weather"
                        className="flex flex-col items-center text-center pt-1 pb-2"
                      >
                        <div className="text-[10.5px] font-semibold uppercase tracking-[0.14em] text-white/85">
                          {activePlace.id.startsWith("gps-")
                            ? "MY LOCATION"
                            : activePlace.subtitle || "CURRENT LOCATION"}
                        </div>
                        <h1 className="text-[31px] sm:text-[34px] font-normal tracking-tight leading-tight mt-0.5 drop-shadow-sm">
                          {activePlace.name}
                        </h1>
                        <div className="text-[74px] sm:text-[84px] font-extralight leading-none tracking-[-0.03em] tabular-nums pl-4 drop-shadow-sm">
                          {formatTemperature(data.current.tempC, prefs.tempUnit)}°
                        </div>
                        <div className="text-[17px] font-medium leading-snug mt-0.5 drop-shadow-sm">
                          {data.current.conditionLabel}
                        </div>
                        {todaySummary && (
                          <div className="text-[14.5px] font-medium text-white/95 tabular-nums mt-0.5 flex items-center gap-2.5 drop-shadow-sm">
                            <span>H:{formatTemperature(todaySummary.highC, prefs.tempUnit)}°</span>
                            <span>L:{formatTemperature(todaySummary.lowC, prefs.tempUnit)}°</span>
                          </div>
                        )}
                      </section>

                      {/* 2-Column macOS Bento Grid */}
                      <div className="grid grid-cols-1 lg:grid-cols-[1fr_1.12fr] gap-3.5 items-start">
                        {/* LEFT COLUMN: Air Quality, Wind + Moon, Sunset + UV, Feels Like + Visibility/Pressure */}
                        <div className="flex flex-col gap-3.5">
                          {/* Air Quality Card */}
                          <section aria-label="Air quality" className={weatherCardClass}>
                            <div className="flex items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-[0.06em] text-white/70 mb-1.5">
                              <Wind className="w-3 h-3" />
                              <span>Air Quality</span>
                            </div>
                            <div className="text-[23px] font-medium leading-tight tabular-nums">
                              {aqiValue}
                            </div>
                            <div className="text-[13px] font-medium text-white/95 mb-2.5">
                              {aqiMeta.label}
                              {aqiData ? (
                                <span className="ml-2 text-[11px] font-normal text-white/70 tabular-nums">
                                  PM2.5: {aqiData.pm25} µg/m³
                                </span>
                              ) : null}
                            </div>

                            {/* Rainbow AQI spectrum bar */}
                            <div className="relative h-[5px] w-full rounded-full overflow-visible bg-gradient-to-r from-[#38bdf8] via-[#4ade80] via-[#facc15] via-[#f97316] to-[#dc2626] mb-3">
                              <span
                                style={{ left: `${aqiPercent}%` }}
                                className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-[9px] h-[9px] rounded-full bg-white ring-2 ring-[#0b182e]/60 shadow"
                              />
                            </div>

                            <p className="text-[11.5px] leading-snug text-white/85">
                              {aqiMeta.summary}
                            </p>
                          </section>

                          {/* Wind + Moon Phase 2-up */}
                          <div className="grid grid-cols-2 gap-3.5">
                            <section
                              aria-label="Wind"
                              className={`${weatherCardClass} flex flex-col justify-between min-h-[168px]`}
                            >
                              <div className="flex items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-[0.06em] text-white/70">
                                <Compass className="w-3 h-3" />
                                <span>Wind</span>
                              </div>
                              <div className="my-1">
                                <WindCompassDial
                                  speedLabel={String(
                                    prefs.windUnit === "mph"
                                      ? Math.round(data.current.windKmh * 0.621371)
                                      : Math.round(data.current.windKmh),
                                  )}
                                  unitLabel={prefs.windUnit === "mph" ? "mph" : "km/h"}
                                  directionDeg={data.current.windDirectionDeg}
                                />
                              </div>
                              <div className="text-[11px] font-medium text-white/85 text-center tabular-nums">
                                {formatWindSpeed(data.current.windKmh, prefs.windUnit)}{" "}
                                {getWindCompass(data.current.windDirectionDeg)}
                              </div>
                            </section>

                            <section
                              aria-label="Moon phase"
                              className={`${weatherCardClass} flex flex-col justify-between min-h-[168px]`}
                            >
                              <div className="text-[10.5px] font-semibold uppercase tracking-[0.06em] text-white/70 truncate">
                                {moonInfo.name}
                              </div>
                              <div className="my-1">
                                <MoonDisc phase={moonInfo.phase} />
                              </div>
                              <div className="text-[11px] font-medium text-white/85 text-center tabular-nums">
                                Illumination: {moonInfo.illumination}%
                              </div>
                            </section>
                          </div>

                          {/* Sunset + UV Index 2-up */}
                          <div className="grid grid-cols-2 gap-3.5">
                            <section
                              aria-label="Sunset"
                              className={`${weatherCardClass} flex flex-col justify-between min-h-[146px]`}
                            >
                              <div className="flex items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-[0.06em] text-white/70">
                                {effectiveIsDay ? (
                                  <Sunset className="w-3 h-3" />
                                ) : (
                                  <Sunrise className="w-3 h-3" />
                                )}
                                <span>{effectiveIsDay ? "Sunset" : "Sunrise"}</span>
                              </div>
                              <div className="text-[24px] font-normal leading-tight tabular-nums mt-0.5">
                                {effectiveIsDay
                                  ? (todaySummary?.sunsetTime ?? "--:--")
                                  : (todaySummary?.sunriseTime ?? "--:--")}
                              </div>
                              <SunArcGraphic
                                sunrise={todaySummary?.sunriseTime ?? "06:00"}
                                sunset={todaySummary?.sunsetTime ?? "18:00"}
                                timeIso={data.current.timeIso}
                              />
                              <div className="text-[11px] text-white/80 tabular-nums">
                                {effectiveIsDay
                                  ? `Sunrise: ${todaySummary?.sunriseTime ?? "--:--"}`
                                  : `Sunset: ${todaySummary?.sunsetTime ?? "--:--"}`}
                              </div>
                            </section>

                            <section
                              aria-label="UV index"
                              className={`${weatherCardClass} flex flex-col justify-between min-h-[146px]`}
                            >
                              <div className="flex items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-[0.06em] text-white/70">
                                <Sun className="w-3 h-3" />
                                <span>UV Index</span>
                              </div>
                              <div>
                                <div className="text-[26px] font-normal leading-none tabular-nums">
                                  {Math.round(data.current.uvIndex)}
                                </div>
                                <div className="text-[13.5px] font-medium mt-0.5">
                                  {getUvSeverityLabel(data.current.uvIndex)}
                                </div>
                              </div>
                              <div className="relative h-[5px] w-full rounded-full bg-gradient-to-r from-[#22c55e] via-[#eab308] via-[#f97316] to-[#c026d3] my-1.5">
                                <span
                                  style={{ left: `${uvPercent}%` }}
                                  className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-[9px] h-[9px] rounded-full bg-white ring-2 ring-[#0b182e]/60 shadow"
                                />
                              </div>
                              <div className="text-[11px] text-white/80 leading-snug">
                                Max today: {Math.round(todaySummary?.uvMax ?? data.current.uvIndex)}
                              </div>
                            </section>
                          </div>

                          {/* Feels Like + Humidity/Visibility/Pressure 2-up */}
                          <div className="grid grid-cols-2 gap-3.5">
                            <section aria-label="Feels like" className={weatherCardClass}>
                              <div className="text-[10.5px] font-semibold uppercase tracking-[0.06em] text-white/70 mb-1">
                                Feels Like
                              </div>
                              <div className="text-[24px] font-normal tabular-nums leading-tight">
                                {formatTemperature(data.current.feelsLikeC, prefs.tempUnit)}°
                              </div>
                              <div className="text-[11px] text-white/80 mt-2 tabular-nums">
                                Humidity: {data.current.humidity}% · Dew:{" "}
                                {formatTemperature(data.current.dewPointC, prefs.tempUnit)}°
                              </div>
                            </section>

                            <section
                              aria-label="Visibility and pressure"
                              className={weatherCardClass}
                            >
                              <div className="flex items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-[0.06em] text-white/70 mb-1">
                                <Eye className="w-3 h-3" />
                                <span>Visibility</span>
                              </div>
                              <div className="text-[24px] font-normal tabular-nums leading-tight">
                                {prefs.windUnit === "mph"
                                  ? `${(data.current.visibilityKm * 0.621371).toFixed(1)} mi`
                                  : `${data.current.visibilityKm.toFixed(1)} km`}
                              </div>
                              <div className="text-[11px] text-white/80 mt-2 tabular-nums flex items-center gap-1">
                                <Gauge className="w-3 h-3 shrink-0" />
                                <span>{Math.round(data.current.pressureHpa)} hPa</span>
                              </div>
                            </section>
                          </div>
                        </div>

                        {/* RIGHT COLUMN: Conditions (Hourly) + Daily Forecast */}
                        <div className="flex flex-col gap-3.5">
                          {prefs.showHourlyPanel && (
                            <section
                              aria-label="Conditions hourly forecast"
                              className={weatherCardClass}
                            >
                              <div className="flex items-start justify-between gap-2 mb-3">
                                <div>
                                  <div className="text-[14.5px] font-semibold leading-tight">
                                    Conditions
                                  </div>
                                  <div className="text-[11px] text-white/75 mt-0.5">
                                    {conditionsMode === "temperature"
                                      ? `Temperature (°${prefs.tempUnit})`
                                      : conditionsMode === "precipitation"
                                        ? "Precipitation (%)"
                                        : `Wind (${prefs.windUnit === "mph" ? "mph" : "km/h"})`}
                                    {selectedDay && !selectedDay.isToday
                                      ? ` · ${selectedDay.dayLabel}`
                                      : ""}
                                  </div>
                                </div>

                                {/* Segmented metric switcher matching image 2 */}
                                <div className="inline-flex items-center p-0.5 rounded-full bg-white/[0.12] border border-white/[0.12]">
                                  {(
                                    [
                                      { id: "temperature", icon: CloudSun, label: "Temperature" },
                                      {
                                        id: "precipitation",
                                        icon: Droplets,
                                        label: "Precipitation",
                                      },
                                      { id: "wind", icon: Wind, label: "Wind" },
                                    ] as const
                                  ).map((tab) => {
                                    const Icon = tab.icon;
                                    const active = conditionsMode === tab.id;
                                    return (
                                      <button
                                        key={tab.id}
                                        type="button"
                                        aria-label={tab.label}
                                        title={tab.label}
                                        onClick={() => setConditionsMode(tab.id)}
                                        className={`w-8 h-6 rounded-full flex items-center justify-center cursor-pointer border-0 transition-colors ${
                                          active
                                            ? "bg-white/28 text-white shadow-sm"
                                            : "bg-transparent text-white/70 hover:text-white"
                                        }`}
                                      >
                                        <Icon className="w-3.5 h-3.5" />
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>

                              <div
                                ref={hourlyScrollerRef}
                                className="flex items-stretch overflow-x-auto gap-2 pb-1 no-scrollbar scroll-smooth"
                              >
                                {displayedHourly.length === 0 ? (
                                  <div className="w-full py-6 text-center text-[12px] text-white/70">
                                    Hourly detail unavailable for this day.
                                  </div>
                                ) : (
                                  displayedHourly.map((slot) => {
                                    const slotValue =
                                      conditionsMode === "temperature"
                                        ? `${formatTemperature(slot.tempC, prefs.tempUnit)}°`
                                        : conditionsMode === "precipitation"
                                          ? `${slot.precipProb}%`
                                          : `${
                                              prefs.windUnit === "mph"
                                                ? Math.round(data.current.windKmh * 0.621371)
                                                : Math.round(data.current.windKmh)
                                            }`;
                                    return (
                                      <div
                                        key={slot.timeIso}
                                        className="shrink-0 w-[56px] py-1.5 rounded-[10px] hover:bg-white/[0.08] transition-colors flex flex-col items-center justify-between gap-2 text-center"
                                      >
                                        <span className="text-[11px] font-medium text-white/90 tabular-nums">
                                          {slot.hourLabel}
                                        </span>
                                        <FluentWeatherGraphic
                                          code={slot.weatherCode}
                                          isDay={slot.isDay}
                                          className="w-7 h-7"
                                        />
                                        <span className="text-[13.5px] font-semibold tabular-nums leading-none">
                                          {slotValue}
                                        </span>
                                      </div>
                                    );
                                  })
                                )}
                              </div>
                            </section>
                          )}

                          {/* Daily Forecast Card with Gradient Temperature Range Bars */}
                          <section aria-label="Daily forecast" className={weatherCardClass}>
                            <div className="flex items-center justify-between text-[10.5px] font-semibold uppercase tracking-[0.06em] text-white/70 pb-2 border-b border-white/[0.1]">
                              <span>{data.daily.length}-Day Forecast</span>
                              <span className="tabular-nums font-medium">
                                {data.timezoneAbbreviation || "Local"}
                              </span>
                            </div>

                            <div className="divide-y divide-white/[0.08]">
                              {data.daily.map((day, idx) => {
                                const isSelected = idx === selectedDayIndex;
                                const span = Math.max(1, weeklyRange.max - weeklyRange.min);
                                const barLeft = ((day.lowC - weeklyRange.min) / span) * 100;
                                const barWidth = Math.max(8, ((day.highC - day.lowC) / span) * 100);
                                const currentDotPct = day.isToday
                                  ? Math.max(
                                      0,
                                      Math.min(
                                        100,
                                        ((data.current.tempC - weeklyRange.min) / span) * 100,
                                      ),
                                    )
                                  : null;

                                return (
                                  <button
                                    key={day.dateKey}
                                    type="button"
                                    onClick={() => setSelectedDayIndex(idx)}
                                    className={`w-full py-2.5 px-1.5 -mx-1.5 rounded-[9px] flex items-center gap-3 text-left transition-colors cursor-pointer border-0 ${
                                      isSelected
                                        ? "bg-white/[0.12]"
                                        : "bg-transparent hover:bg-white/[0.06]"
                                    }`}
                                  >
                                    <span className="w-[62px] text-[13.5px] font-medium text-white shrink-0">
                                      {day.isToday ? "Today" : day.dayLabel.split(" ")[0]}
                                    </span>

                                    <div className="w-[38px] flex flex-col items-center justify-center shrink-0">
                                      <FluentWeatherGraphic
                                        code={day.weatherCode}
                                        isDay={true}
                                        className="w-6 h-6"
                                      />
                                      {day.precipProbMax >= 15 && (
                                        <span className="text-[9.5px] font-semibold text-[#7dd3fc] tabular-nums leading-none -mt-0.5">
                                          {day.precipProbMax}%
                                        </span>
                                      )}
                                    </div>

                                    <span className="w-[30px] text-right text-[13.5px] font-medium text-white/65 tabular-nums shrink-0">
                                      {formatTemperature(day.lowC, prefs.tempUnit)}°
                                    </span>

                                    <div className="relative flex-1 h-[4.5px] rounded-full bg-black/25">
                                      <div
                                        style={{
                                          left: `${barLeft}%`,
                                          width: `${Math.min(100 - barLeft, barWidth)}%`,
                                          backgroundImage:
                                            "linear-gradient(90deg, #93c5fd 0%, #fde047 52%, #fb923c 100%)",
                                        }}
                                        className="absolute top-0 bottom-0 rounded-full"
                                      />
                                      {currentDotPct !== null && (
                                        <span
                                          style={{ left: `${currentDotPct}%` }}
                                          className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-[8px] h-[8px] rounded-full bg-white ring-2 ring-[#0b182e]/50 shadow"
                                        />
                                      )}
                                    </div>

                                    <span className="w-[30px] text-right text-[13.5px] font-medium text-white tabular-nums shrink-0">
                                      {formatTemperature(day.highC, prefs.tempUnit)}°
                                    </span>
                                  </button>
                                );
                              })}
                            </div>
                          </section>
                        </div>
                      </div>
                    </>
                  ) : null}
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
};

export default Weather;
