import React, { useEffect, useState } from "react";
import {
  Activity,
  Clock,
  CornerDownLeft,
  ExternalLink,
  Lock,
  MoreHorizontal,
  MousePointer2,
  Power,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Volume2,
  Wifi,
} from "@/sparkle/components/FluentRegularIcons";
import { formatOsClockParts, getEffectiveOsNow } from "../services/odionStorage";
import type {
  DynamicActionPreviewData,
  DynamicClockPreviewData,
  DynamicPowerPreviewData,
  DynamicSearchPreview,
  DynamicTaskManagerPreviewData,
  DynamicWeatherPreviewData,
} from "../utils/naturalLanguageSearch";

interface TaskbarSearchPreviewCardProps {
  preview: DynamicSearchPreview;
  isLightMode: boolean;
  weatherIcon?: React.ReactNode;
  onExecuteCta: (preview: DynamicSearchPreview) => void;
  onExecutePowerAction?: (action: "shutdown" | "restart" | "lock") => void;
  onSliderChange: (actionTarget: DynamicActionPreviewData["actionTarget"], value: number) => void;
  onToggleChange: (actionTarget: DynamicActionPreviewData["actionTarget"]) => void;
  onOpenSettingsSection: (section: string) => void;
}

function getIsoWeekNumber(date: Date): number {
  const utc = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = utc.getUTCDay() || 7;
  utc.setUTCDate(utc.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(utc.getUTCFullYear(), 0, 1));
  return Math.ceil(((utc.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
}

function formatCompactUptime(seconds: number): string {
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${hrs}:${pad(mins)}:${pad(secs)}`;
}

const WeatherPreviewCard: React.FC<{
  preview: DynamicWeatherPreviewData;
  weatherIcon?: React.ReactNode;
  onExecuteCta: (preview: DynamicSearchPreview) => void;
}> = ({ preview, weatherIcon, onExecuteCta }) => {
  const [unit, setUnit] = useState<"F" | "C">(preview.defaultUnit);

  useEffect(() => {
    setUnit(preview.defaultUnit);
  }, [preview.id, preview.defaultUnit]);

  const temp = unit === "F" ? preview.tempF : preview.tempC;
  const high = unit === "F" ? preview.highF : preview.highC;
  const low = unit === "F" ? preview.lowF : preview.lowC;

  return (
    <div
      data-testid="dynamic-search-preview-weather"
      className="mb-1.5 rounded-[10px] bg-white/85 dark:bg-white/[0.06] border border-black/[0.06] dark:border-white/[0.08] overflow-hidden select-none"
    >
      <div className="px-3.5 pt-2.5 pb-2 flex items-center justify-between gap-2 border-b border-black/[0.05] dark:border-white/[0.06]">
        <div className="min-w-0">
          <div className="text-[12.5px] font-medium text-[#111827] dark:text-white truncate">
            {preview.cityName} Weather
          </div>
          <div className="text-[11px] text-black/55 dark:text-white/60 truncate">
            {preview.topSubtitle}
          </div>
        </div>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onExecuteCta(preview);
          }}
          title="Open Weather app"
          aria-label="Open Weather app"
          className="w-7 h-7 rounded-[6px] flex items-center justify-center hover:bg-black/[0.06] dark:hover:bg-white/[0.08] text-black/65 dark:text-white/75 cursor-pointer border-none bg-transparent shrink-0"
        >
          <ExternalLink className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="px-4 py-3.5 flex items-center justify-between gap-4">
        <div className="min-w-0">
          <div className="text-[13px] font-semibold text-[#111827] dark:text-white leading-tight">
            {preview.cityName} · {preview.localHourLabel}
          </div>
          <div className="mt-1 flex items-center gap-1.5 text-[11.5px]">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setUnit("F");
              }}
              aria-pressed={unit === "F"}
              className={`px-1 py-0.5 rounded-[4px] cursor-pointer border-none bg-transparent transition-colors ${
                unit === "F"
                  ? "font-bold text-[#111827] dark:text-white"
                  : "font-normal text-black/50 dark:text-white/50 hover:text-black dark:hover:text-white"
              }`}
            >
              F°
            </button>
            <span className="text-black/25 dark:text-white/25">|</span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setUnit("C");
              }}
              aria-pressed={unit === "C"}
              className={`px-1 py-0.5 rounded-[4px] cursor-pointer border-none bg-transparent transition-colors ${
                unit === "C"
                  ? "font-bold text-[#111827] dark:text-white"
                  : "font-normal text-black/50 dark:text-white/50 hover:text-black dark:hover:text-white"
              }`}
            >
              C°
            </button>
          </div>

          <div className="mt-2 flex items-center gap-3">
            <span
              data-testid="dynamic-weather-temp"
              className="text-[42px] font-semibold tracking-tight text-[#111827] dark:text-white leading-none"
            >
              {temp}°
            </span>
            <div className="flex flex-col text-[12px] leading-snug text-black/75 dark:text-white/75">
              <span>
                H {high}° &nbsp; L {low}°
              </span>
              <span className="font-medium text-[#111827] dark:text-white/90">
                {preview.conditionLabel}
              </span>
            </div>
          </div>
        </div>

        {weatherIcon}
      </div>
    </div>
  );
};

const ClockPreviewCard: React.FC<{
  preview: DynamicClockPreviewData;
  onExecuteCta: (preview: DynamicSearchPreview) => void;
  onOpenSettingsSection: (section: string) => void;
}> = ({ preview, onExecuteCta, onOpenSettingsSection }) => {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const parts = formatOsClockParts(preview.odionClock, now);
  const effectiveNow = getEffectiveOsNow(preview.odionClock, now);
  const weekNumber = getIsoWeekNumber(effectiveNow);
  const pad2 = (n: number) => String(n).padStart(2, "0");
  const displayClock = preview.odionClock.use24HourClock
    ? `${pad2(parts.hours24)}:${pad2(parts.minutes)}:${pad2(parts.seconds)}`
    : `${parts.hours24 % 12 || 12}:${pad2(parts.minutes)}:${pad2(parts.seconds)}`;

  const secDeg = parts.seconds * 6;
  const minDeg = parts.minutes * 6 + parts.seconds * 0.1;
  const hourDeg = ((parts.hours24 % 12) + parts.minutes / 60) * 30;

  return (
    <div
      data-testid="dynamic-search-preview-clock"
      className="mb-1.5 rounded-[10px] bg-white/85 dark:bg-white/[0.06] border border-black/[0.06] dark:border-white/[0.08] overflow-hidden select-none"
    >
      <div className="px-3.5 pt-2.5 pb-2 flex items-center justify-between gap-2 border-b border-black/[0.05] dark:border-white/[0.06]">
        <div className="min-w-0">
          <div className="text-[12.5px] font-medium text-[#111827] dark:text-white truncate">
            {preview.topTitle}
          </div>
          <div className="text-[11px] text-black/55 dark:text-white/60 truncate">
            {preview.topSubtitle} · {parts.timeZone}
          </div>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onOpenSettingsSection(preview.settingsSection);
            }}
            title="Date & time settings"
            aria-label="Date and time settings"
            className="w-7 h-7 rounded-[6px] flex items-center justify-center hover:bg-black/[0.06] dark:hover:bg-white/[0.08] text-black/65 dark:text-white/75 cursor-pointer border-none bg-transparent"
          >
            <MoreHorizontal className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onExecuteCta(preview);
            }}
            title="Open Calendar and Clock app"
            aria-label="Open Calendar and Clock app"
            className="w-7 h-7 rounded-[6px] flex items-center justify-center hover:bg-black/[0.06] dark:hover:bg-white/[0.08] text-black/65 dark:text-white/75 cursor-pointer border-none bg-transparent"
          >
            <ExternalLink className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className="px-4 py-3.5 flex items-center justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-baseline gap-2">
            <span
              data-testid="dynamic-clock-time"
              className="text-[36px] font-semibold tracking-tight text-[#111827] dark:text-white leading-none tabular-nums"
            >
              {displayClock}
            </span>
            {!preview.odionClock.use24HourClock && (
              <span className="text-[13px] font-semibold text-[#005fb8] dark:text-[#60cdff]">
                {parts.ampm}
              </span>
            )}
          </div>
          <div
            data-testid="dynamic-clock-date"
            className="mt-2 text-[12.5px] font-medium text-[#111827] dark:text-white/90 truncate"
          >
            {parts.longDate}
          </div>
          <div className="mt-0.5 flex items-center gap-2 text-[11.5px] text-black/60 dark:text-white/65">
            <span>{parts.shortDate}</span>
            <span>·</span>
            <span>Week {weekNumber}</span>
          </div>
        </div>

        <svg viewBox="0 0 64 64" className="w-16 h-16 shrink-0" aria-hidden="true">
          <circle
            cx="32"
            cy="32"
            r="28"
            className="fill-black/[0.04] dark:fill-white/[0.07] stroke-black/15 dark:stroke-white/20"
            strokeWidth="2"
          />
          {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((deg) => (
            <line
              key={deg}
              x1="32"
              y1="7"
              x2="32"
              y2={deg % 90 === 0 ? "11" : "9"}
              transform={`rotate(${deg} 32 32)`}
              className="stroke-black/40 dark:stroke-white/45"
              strokeWidth={deg % 90 === 0 ? "2" : "1.2"}
              strokeLinecap="round"
            />
          ))}
          <line
            x1="32"
            y1="32"
            x2="32"
            y2="18"
            transform={`rotate(${hourDeg} 32 32)`}
            className="stroke-[#111827] dark:stroke-white"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
          <line
            x1="32"
            y1="32"
            x2="32"
            y2="12"
            transform={`rotate(${minDeg} 32 32)`}
            className="stroke-[#111827] dark:stroke-white/90"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <line
            x1="32"
            y1="36"
            x2="32"
            y2="11"
            transform={`rotate(${secDeg} 32 32)`}
            className="stroke-[#0067b8] dark:stroke-[#4cc2ff]"
            strokeWidth="1.3"
            strokeLinecap="round"
          />
          <circle cx="32" cy="32" r="2.6" className="fill-[#0067b8] dark:fill-[#4cc2ff]" />
        </svg>
      </div>
    </div>
  );
};

const TaskManagerPreviewCard: React.FC<{
  preview: DynamicTaskManagerPreviewData;
  onExecuteCta: (preview: DynamicSearchPreview) => void;
}> = ({ preview, onExecuteCta }) => {
  const stats = [
    {
      label: "CPU",
      value: `${preview.cpuPercent.toFixed(1)}%`,
      pct: Math.min(100, Math.max(0, preview.cpuPercent)),
      barCls: "bg-[#0067b8] dark:bg-[#4cc2ff]",
    },
    {
      label: "Memory",
      value: `${preview.memoryUsedGb.toFixed(1)}/${preview.memoryTotalGb} GB (${Math.round(preview.memoryPercent)}%)`,
      pct: Math.min(100, Math.max(0, preview.memoryPercent)),
      barCls: "bg-[#7c3aed] dark:bg-[#a78bfa]",
    },
    {
      label: "Disk",
      value: `${Math.round(preview.diskPercent)}%`,
      pct: Math.min(100, Math.max(0, preview.diskPercent)),
      barCls: "bg-[#059669] dark:bg-[#34d399]",
    },
    {
      label: "GPU",
      value: `${preview.gpuPercent.toFixed(1)}%`,
      pct: Math.min(100, Math.max(0, preview.gpuPercent)),
      barCls: "bg-[#d97706] dark:bg-[#fbbf24]",
    },
  ];

  return (
    <div
      data-testid="dynamic-search-preview-task-manager"
      className="mb-1.5 rounded-[10px] bg-white/85 dark:bg-white/[0.06] border border-black/[0.06] dark:border-white/[0.08] overflow-hidden select-none"
    >
      <div className="px-3.5 pt-2.5 pb-2 flex items-center justify-between gap-2 border-b border-black/[0.05] dark:border-white/[0.06]">
        <div className="flex items-center gap-2 min-w-0">
          <Activity className="w-4 h-4 text-[#005fb8] dark:text-[#4cc2ff] shrink-0" />
          <div className="min-w-0">
            <div className="text-[12.5px] font-medium text-[#111827] dark:text-white truncate">
              {preview.topTitle}
            </div>
            <div className="text-[11px] text-black/55 dark:text-white/60 truncate">
              {preview.processCount} processes · Uptime {formatCompactUptime(preview.uptimeSeconds)}
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onExecuteCta(preview);
          }}
          title="Open Task Monitor"
          aria-label="Open Task Monitor"
          className="w-7 h-7 rounded-[6px] flex items-center justify-center hover:bg-black/[0.06] dark:hover:bg-white/[0.08] text-black/65 dark:text-white/75 cursor-pointer border-none bg-transparent shrink-0"
        >
          <ExternalLink className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="px-3.5 py-2.5 grid grid-cols-2 gap-2.5">
        {stats.map((stat) => (
          <div
            key={stat.label}
            className="rounded-[7px] bg-black/[0.035] dark:bg-white/[0.045] px-2.5 py-2"
          >
            <div className="flex items-center justify-between gap-1 text-[11px]">
              <span className="font-semibold text-[#111827] dark:text-white">{stat.label}</span>
              <span className="text-black/65 dark:text-white/70 tabular-nums truncate">
                {stat.value}
              </span>
            </div>
            <div className="mt-1.5 w-full h-[4px] rounded-full bg-black/10 dark:bg-white/15 overflow-hidden">
              <div
                className={`h-full rounded-full ${stat.barCls} transition-[width] duration-200`}
                style={{ width: `${Math.max(4, stat.pct)}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

const PowerPreviewCard: React.FC<{
  preview: DynamicPowerPreviewData;
  onExecutePowerAction?: (action: "shutdown" | "restart" | "lock") => void;
}> = ({ preview, onExecutePowerAction }) => {
  const renderIcon = () => {
    if (preview.mode === "restart") {
      return <RotateCcw className="w-4 h-4 text-[#111827] dark:text-white" />;
    }
    if (preview.mode === "lock") {
      return <Lock className="w-4 h-4 text-[#111827] dark:text-white" />;
    }
    return <Power className="w-4 h-4 text-[#111827] dark:text-white" />;
  };

  return (
    <div
      data-testid="dynamic-search-preview-power"
      className="mb-1.5 rounded-[10px] bg-white/85 dark:bg-white/[0.06] border border-black/[0.06] dark:border-white/[0.08] p-2.5 select-none"
    >
      <div className="flex items-center justify-between gap-2.5 px-1">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="w-[3px] h-5 rounded-full bg-[#005fb8] dark:bg-[#4cc2ff] shrink-0" />
          <span className="w-6 h-6 flex items-center justify-center shrink-0">{renderIcon()}</span>
          <div className="min-w-0">
            <div className="text-[13px] font-medium text-[#111827] dark:text-white truncate leading-tight">
              {preview.title}
            </div>
            <div className="mt-0.5 flex items-center gap-1.5 text-[11px] font-medium text-[#005fb8] dark:text-[#60cdff]">
              <span className="inline-flex items-center justify-center w-3.5 h-3.5 rounded-[3px] bg-[#005fb8]/15 dark:bg-[#4cc2ff]/20">
                <Sparkles className="w-2.5 h-2.5" />
              </span>
              <span>{preview.badgeLabel}</span>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onExecutePowerAction?.(preview.primaryAction);
          }}
          className="px-2.5 h-7 rounded-[6px] text-[12px] font-medium bg-[#0067b8] dark:bg-[#4cc2ff] text-white dark:text-[#0b1220] hover:opacity-90 cursor-pointer border-none shrink-0"
        >
          {preview.ctaLabel}
        </button>
      </div>

      <div className="mt-2 rounded-[8px] bg-black/[0.04] dark:bg-white/[0.045] px-3 py-2 flex items-center justify-between gap-2 flex-wrap">
        <span className="text-[11.5px] text-black/65 dark:text-white/70">{preview.subtitle}</span>
        {preview.mode === "power" && (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onExecutePowerAction?.("lock");
              }}
              className="px-2 py-1 rounded-[5px] text-[11.5px] font-medium bg-black/[0.06] dark:bg-white/[0.08] hover:bg-black/[0.1] dark:hover:bg-white/[0.14] text-[#111827] dark:text-white cursor-pointer border-none flex items-center gap-1"
            >
              <Lock className="w-3 h-3" />
              <span>Lock</span>
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onExecutePowerAction?.("restart");
              }}
              className="px-2 py-1 rounded-[5px] text-[11.5px] font-medium bg-black/[0.06] dark:bg-white/[0.08] hover:bg-black/[0.1] dark:hover:bg-white/[0.14] text-[#111827] dark:text-white cursor-pointer border-none flex items-center gap-1"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Restart</span>
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onExecutePowerAction?.("shutdown");
              }}
              className="px-2 py-1 rounded-[5px] text-[11.5px] font-medium bg-black/[0.06] dark:bg-white/[0.08] hover:bg-black/[0.1] dark:hover:bg-white/[0.14] text-[#111827] dark:text-white cursor-pointer border-none flex items-center gap-1"
            >
              <Power className="w-3 h-3" />
              <span>Shut down</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

const ActionPreviewCard: React.FC<{
  preview: DynamicActionPreviewData;
  isLightMode: boolean;
  onExecuteCta: (preview: DynamicSearchPreview) => void;
  onSliderChange: (actionTarget: DynamicActionPreviewData["actionTarget"], value: number) => void;
  onToggleChange: (actionTarget: DynamicActionPreviewData["actionTarget"]) => void;
  onOpenSettingsSection: (section: string) => void;
}> = ({ preview, onExecuteCta, onSliderChange, onToggleChange, onOpenSettingsSection }) => {
  const renderIcon = () => {
    if (preview.actionTarget === "mousePointerSize") {
      return <MousePointer2 className="w-4 h-4 text-[#111827] dark:text-white" />;
    }
    if (preview.actionTarget === "soundVolume") {
      return <Volume2 className="w-4 h-4 text-[#111827] dark:text-white" />;
    }
    if (preview.actionTarget === "use24HourClock") {
      return <Clock className="w-4 h-4 text-[#111827] dark:text-white" />;
    }
    if (
      preview.actionTarget === "brightness" ||
      preview.actionTarget === "nightLight" ||
      preview.actionTarget === "theme"
    ) {
      return <Sun className="w-4 h-4 text-[#111827] dark:text-white" />;
    }
    if (
      preview.actionTarget === "bluetooth" ||
      preview.actionTarget === "airplaneMode" ||
      preview.actionTarget === "mobileHotspot"
    ) {
      return <Wifi className="w-4 h-4 text-[#111827] dark:text-white" />;
    }
    return <SlidersHorizontal className="w-4 h-4 text-[#111827] dark:text-white" />;
  };

  const min = preview.min ?? 0;
  const max = preview.max ?? 100;
  const currentVal = preview.value ?? min;
  const pct = max > min ? Math.max(0, Math.min(100, ((currentVal - min) / (max - min)) * 100)) : 0;

  return (
    <div
      data-testid="dynamic-search-preview-action"
      className="mb-1.5 rounded-[10px] bg-white/85 dark:bg-white/[0.06] border border-black/[0.06] dark:border-white/[0.08] p-2.5 select-none"
    >
      <div className="flex items-center justify-between gap-2.5 px-1">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="w-[3px] h-5 rounded-full bg-[#005fb8] dark:bg-[#4cc2ff] shrink-0" />
          <span className="w-6 h-6 flex items-center justify-center shrink-0">{renderIcon()}</span>
          <div className="min-w-0">
            <div className="text-[13px] font-medium text-[#111827] dark:text-white truncate leading-tight">
              {preview.title}
            </div>
            <div className="mt-0.5 flex items-center gap-1.5 text-[11px] font-medium text-[#005fb8] dark:text-[#60cdff]">
              <span className="inline-flex items-center justify-center w-3.5 h-3.5 rounded-[3px] bg-[#005fb8]/15 dark:bg-[#4cc2ff]/20">
                <Sparkles className="w-2.5 h-2.5" />
              </span>
              <span>{preview.badgeLabel}</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onOpenSettingsSection(preview.settingsSection);
            }}
            title="Open in Settings"
            aria-label="Open in Settings"
            className="w-7 h-7 rounded-[6px] flex items-center justify-center hover:bg-black/[0.06] dark:hover:bg-white/[0.08] text-black/60 dark:text-white/70 cursor-pointer border-none bg-transparent"
          >
            <MoreHorizontal className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onExecuteCta(preview);
            }}
            title={preview.ctaLabel}
            aria-label={`Apply ${preview.title}`}
            className="w-7 h-7 rounded-[6px] flex items-center justify-center hover:bg-black/[0.06] dark:hover:bg-white/[0.08] text-black/60 dark:text-white/70 cursor-pointer border-none bg-transparent"
          >
            <CornerDownLeft className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className="mt-2.5 rounded-[8px] bg-black/[0.04] dark:bg-white/[0.045] px-3.5 py-3">
        {preview.controlType === "slider" ? (
          <div>
            <div className="flex items-center justify-between text-[12px] font-medium text-[#111827] dark:text-white/90 mb-2">
              <span>{preview.controlLabel}</span>
              <span className="text-black/60 dark:text-white/65 tabular-nums">
                {currentVal}
                {preview.unitSuffix || ""}
              </span>
            </div>
            <div
              className="relative flex items-center w-full h-6"
              data-testid="search-action-odion-slider"
              onClick={(e) => e.stopPropagation()}
              onMouseDown={(e) => e.stopPropagation()}
              onPointerDown={(e) => e.stopPropagation()}
            >
              <div className="w-full h-[4px] rounded-full bg-black/15 dark:bg-white/25 overflow-hidden pointer-events-none">
                <div
                  className="h-full rounded-full bg-[#0067b8] dark:bg-[#4cc2ff] transition-[width] duration-75"
                  style={{ width: `${pct}%` }}
                />
              </div>
              <div
                aria-hidden="true"
                data-testid="search-action-odion-slider-thumb"
                className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-[18px] h-[18px] rounded-full bg-white dark:bg-[#2b2f37] border border-black/20 dark:border-white/30 shadow-sm flex items-center justify-center pointer-events-none transition-[left] duration-75"
                style={{ left: `${pct}%` }}
              >
                <span className="w-[10px] h-[10px] rounded-full bg-[#0067b8] dark:bg-[#4cc2ff]" />
              </div>
              <input
                type="range"
                aria-label={preview.controlLabel}
                min={min}
                max={max}
                step={preview.step ?? 1}
                value={currentVal}
                onClick={(e) => e.stopPropagation()}
                onMouseDown={(e) => e.stopPropagation()}
                onPointerDown={(e) => e.stopPropagation()}
                onChange={(e) => {
                  e.stopPropagation();
                  onSliderChange(preview.actionTarget, Number(e.target.value));
                }}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              />
            </div>
          </div>
        ) : (
          <div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-[12px] text-[#111827] dark:text-white/90">
                {preview.controlLabel}
              </span>
              <button
                type="button"
                role="switch"
                aria-label={preview.title}
                aria-checked={Boolean(preview.checked)}
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleChange(preview.actionTarget);
                }}
                className="toggle-switch-btn shrink-0"
              >
                <span className="toggle-switch-thumb" />
              </button>
            </div>
            {preview.secondarySlider &&
              (() => {
                const sec = preview.secondarySlider;
                const secMin = sec.min;
                const secMax = sec.max;
                const secVal = Math.max(secMin, Math.min(secMax, sec.value));
                const secPct =
                  secMax > secMin
                    ? Math.max(0, Math.min(100, ((secVal - secMin) / (secMax - secMin)) * 100))
                    : 0;
                return (
                  <div className="mt-3 pt-2.5 border-t border-black/10 dark:border-white/10">
                    <div className="flex items-center justify-between text-[12px] font-medium text-[#111827] dark:text-white/90 mb-2">
                      <span>{sec.label}</span>
                      <span className="text-black/60 dark:text-white/65 tabular-nums">
                        {secVal}
                        {sec.unitSuffix || ""} ({(secVal / 100).toFixed(2)}×)
                      </span>
                    </div>
                    <div
                      className="relative flex items-center w-full h-6"
                      data-testid="search-action-odion-slider"
                      onClick={(e) => e.stopPropagation()}
                      onMouseDown={(e) => e.stopPropagation()}
                      onPointerDown={(e) => e.stopPropagation()}
                    >
                      <div className="w-full h-[4px] rounded-full bg-black/15 dark:bg-white/25 overflow-hidden pointer-events-none">
                        <div
                          className="h-full rounded-full bg-[#0067b8] dark:bg-[#4cc2ff] transition-[width] duration-75"
                          style={{ width: `${secPct}%` }}
                        />
                      </div>
                      <div
                        aria-hidden="true"
                        data-testid="search-action-odion-slider-thumb"
                        className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-[18px] h-[18px] rounded-full bg-white dark:bg-[#2b2f37] border border-black/20 dark:border-white/30 shadow-sm flex items-center justify-center pointer-events-none transition-[left] duration-75"
                        style={{ left: `${secPct}%` }}
                      >
                        <span className="w-[10px] h-[10px] rounded-full bg-[#0067b8] dark:bg-[#4cc2ff]" />
                      </div>
                      <input
                        type="range"
                        aria-label={sec.label}
                        min={secMin}
                        max={secMax}
                        step={sec.step ?? 1}
                        value={secVal}
                        onClick={(e) => e.stopPropagation()}
                        onMouseDown={(e) => e.stopPropagation()}
                        onPointerDown={(e) => e.stopPropagation()}
                        onChange={(e) => {
                          e.stopPropagation();
                          onSliderChange(sec.actionTarget, Number(e.target.value));
                        }}
                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                      />
                    </div>
                  </div>
                );
              })()}
          </div>
        )}
      </div>
    </div>
  );
};

export const TaskbarSearchPreviewCard: React.FC<TaskbarSearchPreviewCardProps> = ({
  preview,
  isLightMode,
  weatherIcon,
  onExecuteCta,
  onExecutePowerAction,
  onSliderChange,
  onToggleChange,
  onOpenSettingsSection,
}) => {
  if (preview.kind === "weather") {
    return (
      <WeatherPreviewCard preview={preview} weatherIcon={weatherIcon} onExecuteCta={onExecuteCta} />
    );
  }
  if (preview.kind === "clock") {
    return (
      <ClockPreviewCard
        preview={preview}
        onExecuteCta={onExecuteCta}
        onOpenSettingsSection={onOpenSettingsSection}
      />
    );
  }
  if (preview.kind === "task-manager") {
    return <TaskManagerPreviewCard preview={preview} onExecuteCta={onExecuteCta} />;
  }
  if (preview.kind === "power") {
    return <PowerPreviewCard preview={preview} onExecutePowerAction={onExecutePowerAction} />;
  }
  return (
    <ActionPreviewCard
      preview={preview}
      isLightMode={isLightMode}
      onExecuteCta={onExecuteCta}
      onSliderChange={onSliderChange}
      onToggleChange={onToggleChange}
      onOpenSettingsSection={onOpenSettingsSection}
    />
  );
};
