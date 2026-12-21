import React, { useState, useEffect, useRef, useCallback, useMemo } from "react";
import {
  Calendar,
  RefreshCw,
  Radio,
  AlertCircle,
  ChevronDown,
  ChevronUp,
  SearchSparkle,
  Tv,
  X,
} from "@/sparkle/components/FluentRegularIcons";
import type { Channel } from "../types";
import { fetchChannelEpgGuide, type EpgGuideResponse } from "../services/epgService";
import { useSettings } from "../hooks/useSettings";
import { useRubberBandBounce } from "../hooks/useRubberBandBounce";
import { SpinningRing } from "./SpinningRing";

interface EpgScheduleWidgetProps {
  currentChannel: Channel;
  className?: string | undefined;
  onClose?: (() => void) | undefined;
  isSidebarMode?: boolean | undefined;
}

const DAY_NAMES = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"] as const;

export const EpgScheduleWidget: React.FC<EpgScheduleWidgetProps> = ({
  currentChannel,
  className = "",
  onClose,
  isSidebarMode = false,
}) => {
  const { settings } = useSettings();
  const isLightMode = settings.theme === "light";

  const [guideData, setGuideData] = useState<EpgGuideResponse | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedDate, setSelectedDate] = useState<string>("");
  const [filterQuery, setFilterQuery] = useState<string>("");
  const [expandedProgramId, setExpandedProgramId] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);

  const listScrollRef = useRef<HTMLDivElement>(null);
  const listBounceRef = useRef<HTMLDivElement>(null);
  const liveProgramRef = useRef<HTMLDivElement>(null);
  const pollIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const prevChannelIdRef = useRef<string>(currentChannel.id);

  useRubberBandBounce({
    scrollRef: listScrollRef,
    contentRef: listBounceRef,
    disabled: settings.reduceAllMotion,
  });

  // Reset selected date when switching to a different channel
  useEffect(() => {
    if (prevChannelIdRef.current !== currentChannel.id) {
      prevChannelIdRef.current = currentChannel.id;
      setSelectedDate("");
      setExpandedProgramId(null);
      setFilterQuery("");
    }
  }, [currentChannel.id]);

  // Fetch EPG for current channel and date
  const loadEpg = useCallback(
    async (isManualRefresh = false) => {
      if (isManualRefresh) setIsRefreshing(true);
      else setIsLoading(true);
      setError(null);

      try {
        const data = await fetchChannelEpgGuide(
          currentChannel,
          selectedDate || undefined,
          isManualRefresh,
        );
        setGuideData(data);
        if (!selectedDate && data.dates.length > 0) {
          const todayStr = new Date().toISOString().slice(0, 10);
          const match = data.dates.find((d) => d === todayStr) ?? data.dates[0];
          if (match) {
            setSelectedDate(match);
          }
        }
      } catch (err: unknown) {
        console.warn("Lỗi tải lịch phát sóng từ epg.io.vn:", err);
        setError("Không thể tải lịch phát sóng từ epg.io.vn. Vui lòng thử lại.");
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [currentChannel, selectedDate],
  );

  // Load when currentChannel changes or selectedDate changes
  useEffect(() => {
    void loadEpg(false);
  }, [loadEpg]);

  // Background auto-refresh every 3 minutes for daily real-time accuracy
  useEffect(() => {
    pollIntervalRef.current = setInterval(
      () => {
        void loadEpg(true);
      },
      3 * 60 * 1000,
    );

    return () => {
      if (pollIntervalRef.current) {
        clearInterval(pollIntervalRef.current);
      }
    };
  }, [loadEpg]);

  // Filter programs by selected date and search text
  const displayedPrograms = useMemo(() => {
    if (!guideData?.programs) return [];
    let list = guideData.programs;

    if (selectedDate) {
      list = list.filter((p) => p.start.startsWith(selectedDate));
    }

    const q = filterQuery.trim().toLowerCase();
    if (q) {
      list = list.filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          p.startTimeText.includes(q),
      );
    }

    return list;
  }, [guideData, selectedDate, filterQuery]);

  // Find currently live program
  const liveProgram = useMemo(() => {
    return displayedPrograms.find((p) => p.isLive) ?? guideData?.programs.find((p) => p.isLive);
  }, [displayedPrograms, guideData]);

  // Scroll to current live program
  const scrollToLive = useCallback(() => {
    if (liveProgramRef.current && listScrollRef.current) {
      liveProgramRef.current.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, []);

  // Auto-scroll on initial load when live program is ready
  useEffect(() => {
    if (!isLoading && liveProgram) {
      const t = setTimeout(scrollToLive, 350);
      return () => clearTimeout(t);
    }
    return undefined;
  }, [isLoading, liveProgram?.id, scrollToLive]);

  const formatDateLabel = (dateStr: string): string => {
    try {
      const todayStr = new Date().toISOString().slice(0, 10);
      const d = new Date(dateStr);
      const dayName = DAY_NAMES[d.getDay()] ?? "";
      const day = String(d.getDate()).padStart(2, "0");
      const month = String(d.getMonth() + 1).padStart(2, "0");

      if (dateStr === todayStr) {
        return `Hôm nay (${day}/${month})`;
      }
      return `${dayName} ${day}/${month}`;
    } catch {
      return dateStr;
    }
  };

  return (
    <div
      id="epg-schedule-widget"
      data-epg-theme={isLightMode ? "light" : "dark"}
      className={`flex flex-col h-full min-h-0 select-none ${
        isLightMode ? "text-[#1d1d1f]" : "text-[#f5f5f7]"
      } ${
        isSidebarMode
          ? "bg-transparent border-0 shadow-none"
          : `rounded-2xl overflow-hidden border shadow-sm ${
              isLightMode ? "bg-white/90 border-black/[0.08]" : "bg-[#1c1c1e]/90 border-white/[0.1]"
            } ${className}`
      }`}
    >
      {/* macOS Sheet Header */}
      <div
        className={`shrink-0 px-3.5 pt-3.5 pb-3 border-b ${
          isLightMode ? "border-black/[0.07] bg-white/45" : "border-white/[0.08] bg-white/[0.025]"
        }`}
      >
        {/* Top Row: Channel title & circular glass actions */}
        <div className="flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className={`w-8 h-8 rounded-[9px] flex items-center justify-center shrink-0 overflow-hidden border ${
                isLightMode
                  ? "bg-white/85 border-black/[0.08] shadow-[0_1px_2px_rgba(15,23,42,0.06)]"
                  : "bg-white/[0.08] border-white/[0.1]"
              }`}
            >
              {currentChannel.logo ? (
                <img
                  src={currentChannel.logo}
                  alt={currentChannel.name}
                  className="w-6 h-6 object-contain"
                />
              ) : (
                <Calendar
                  className={`w-4 h-4 ${isLightMode ? "text-[#007aff]" : "text-[#4cc2ff]"}`}
                />
              )}
            </div>
            <div className="min-w-0">
              <h3
                className={`text-[14px] font-semibold tracking-[-0.015em] leading-tight truncate ${
                  isLightMode ? "text-[#1d1d1f]" : "text-white"
                }`}
              >
                Lịch phát sóng
              </h3>
              <p
                className={`text-[11.5px] leading-tight truncate mt-0.5 ${
                  isLightMode ? "text-[#1d1d1f]/55" : "text-white/55"
                }`}
              >
                {currentChannel.name}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {liveProgram && (
              <button
                type="button"
                data-epg-shiny-btn="true"
                onClick={scrollToLive}
                title="Cuộn tới chương trình đang phát"
                className={`epg-toolbar-pill h-[30px] px-2.5 rounded-full text-[11px] font-semibold flex items-center gap-1.5 cursor-pointer transition-colors ${
                  isLightMode
                    ? "!text-[#007aff] !bg-[#007aff]/[0.1] !border-[#007aff]/20 hover:!bg-[#007aff]/[0.16]"
                    : "!text-[#4cc2ff] !bg-[#0a84ff]/[0.18] !border-[#4cc2ff]/25 hover:!bg-[#0a84ff]/[0.28]"
                }`}
              >
                <Radio className="w-3 h-3 animate-pulse" />
                <span className="hidden sm:inline">Đang phát</span>
              </button>
            )}

            <button
              type="button"
              data-epg-shiny-btn="true"
              onClick={() => void loadEpg(true)}
              disabled={isRefreshing || isLoading}
              title="Làm mới lịch phát sóng"
              aria-label="Làm mới lịch phát sóng"
              className={`epg-toolbar-pill w-[30px] h-[30px] rounded-full flex items-center justify-center cursor-pointer transition-colors disabled:opacity-50 ${
                isRefreshing ? (isLightMode ? "!text-[#007aff]" : "!text-[#4cc2ff]") : ""
              }`}
            >
              <RefreshCw className={`w-[14px] h-[14px] ${isRefreshing ? "animate-spin" : ""}`} />
            </button>

            {isSidebarMode && onClose && (
              <button
                type="button"
                data-epg-shiny-btn="true"
                onClick={onClose}
                title="Đóng lịch phát sóng"
                aria-label="Đóng lịch phát sóng"
                className="epg-toolbar-pill w-[30px] h-[30px] rounded-full flex items-center justify-center cursor-pointer transition-colors"
              >
                <X className="w-[14px] h-[14px]" />
              </button>
            )}
          </div>
        </div>

        {/* macOS Capsule Search Field */}
        <div className="mt-2.5">
          <div className="menubar-search-capsule epg-search-capsule h-[32px] pl-3 pr-2 rounded-full flex items-center gap-2 relative">
            <SearchSparkle
              className={`w-[14px] h-[14px] shrink-0 opacity-85 pointer-events-none ${
                isLightMode ? "text-[#1d1d1f]/65" : "text-white/75"
              }`}
            />
            <input
              type="text"
              value={filterQuery}
              onChange={(e) => setFilterQuery(e.target.value)}
              placeholder="Tìm chương trình..."
              className={`w-full flex-1 min-w-0 !bg-transparent text-[12.5px] !outline-none !border-0 !shadow-none py-0 ${
                isLightMode
                  ? "text-[#1d1d1f] placeholder:text-[#1d1d1f]/45"
                  : "text-white placeholder:text-white/45"
              }`}
            />
            {filterQuery && (
              <button
                type="button"
                data-epg-plain-btn="true"
                onClick={() => setFilterQuery("")}
                className={`w-5 h-5 rounded-full flex items-center justify-center cursor-pointer border-0 bg-transparent transition-colors ${
                  isLightMode
                    ? "text-[#1d1d1f]/45 hover:text-[#1d1d1f] hover:bg-black/[0.06]"
                    : "text-white/50 hover:text-white hover:bg-white/[0.1]"
                }`}
                title="Xóa tìm kiếm"
                aria-label="Xóa tìm kiếm"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>
        </div>

        {/* Date Tabs Filter Strip */}
        <div className="mt-2.5 flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          {guideData?.dates && guideData.dates.length > 0 ? (
            guideData.dates.map((dateStr) => {
              const isSelected = selectedDate === dateStr;
              return (
                <button
                  key={dateStr}
                  type="button"
                  data-epg-plain-btn="true"
                  onClick={() => setSelectedDate(dateStr)}
                  className={`px-3 py-1 rounded-full text-[11.5px] font-medium whitespace-nowrap transition-colors cursor-pointer shrink-0 border ${
                    isSelected
                      ? isLightMode
                        ? "bg-[#007aff] border-[#007aff] text-white shadow-[0_1px_4px_rgba(0,122,255,0.3)]"
                        : "bg-[#0a84ff] border-[#4cc2ff]/30 text-white shadow-[0_1px_6px_rgba(10,132,255,0.38)]"
                      : isLightMode
                        ? "bg-black/[0.045] border-black/[0.05] text-[#1d1d1f]/75 hover:bg-black/[0.08] hover:text-[#1d1d1f]"
                        : "bg-white/[0.07] border-white/[0.06] text-white/75 hover:bg-white/[0.12] hover:text-white"
                  }`}
                >
                  {formatDateLabel(dateStr)}
                </button>
              );
            })
          ) : (
            <span
              className={`text-[11.5px] font-medium px-1 ${
                isLightMode ? "text-[#1d1d1f]/50" : "text-white/50"
              }`}
            >
              Hôm nay
            </span>
          )}
        </div>
      </div>

      {/* Program Schedule List */}
      <div
        ref={listScrollRef}
        className="flex-1 min-h-0 overflow-y-auto overscroll-y-contain no-scrollbar"
      >
        <div ref={listBounceRef} className="p-3 space-y-2">
          {isLoading ? (
            <div className="h-64 flex flex-col items-center justify-center gap-3">
              <SpinningRing size={34} strokeWidth={3} />
              <p className={`text-[12.5px] ${isLightMode ? "text-[#1d1d1f]/55" : "text-white/55"}`}>
                Đang tải lịch phát sóng...
              </p>
            </div>
          ) : error ? (
            <div
              className={`h-56 p-5 rounded-[14px] border flex flex-col items-center justify-center text-center gap-2.5 ${
                isLightMode
                  ? "bg-white/80 border-black/[0.06]"
                  : "bg-white/[0.05] border-white/[0.08]"
              }`}
            >
              <AlertCircle className="w-8 h-8 text-amber-500/85" />
              <p
                className={`text-[12.5px] font-medium max-w-[260px] ${
                  isLightMode ? "text-[#1d1d1f]" : "text-white"
                }`}
              >
                {error}
              </p>
              <button
                type="button"
                data-epg-plain-btn="true"
                onClick={() => void loadEpg(true)}
                className={`mt-1 px-4 py-1.5 rounded-full text-[12px] font-semibold text-white transition-colors cursor-pointer border-0 ${
                  isLightMode
                    ? "bg-[#007aff] hover:bg-[#006be0]"
                    : "bg-[#0a84ff] hover:bg-[#2292ff]"
                }`}
              >
                Thử lại
              </button>
            </div>
          ) : displayedPrograms.length === 0 ? (
            <div
              className={`h-56 p-5 rounded-[14px] border flex flex-col items-center justify-center text-center gap-2.5 ${
                isLightMode
                  ? "bg-white/80 border-black/[0.06]"
                  : "bg-white/[0.05] border-white/[0.08]"
              }`}
            >
              <Tv className={`w-8 h-8 ${isLightMode ? "text-[#1d1d1f]/30" : "text-white/30"}`} />
              <p
                className={`text-[12.5px] font-medium ${
                  isLightMode ? "text-[#1d1d1f]/75" : "text-white/75"
                }`}
              >
                Chưa có dữ liệu lịch phát sóng cho ngày này
              </p>
            </div>
          ) : (
            displayedPrograms.map((program) => {
              const isLive = program.isLive;
              const isExpanded = expandedProgramId === program.id;

              return (
                <div
                  key={program.id}
                  ref={isLive ? liveProgramRef : undefined}
                  className={`relative rounded-[13px] border p-3 text-left transition-colors ${
                    isLive
                      ? isLightMode
                        ? "bg-[#007aff]/[0.085] border-[#007aff]/30 shadow-[0_2px_10px_rgba(0,122,255,0.08)]"
                        : "bg-[#0a84ff]/[0.16] border-[#4cc2ff]/35 shadow-[0_2px_12px_rgba(10,132,255,0.16)]"
                      : program.isPast
                        ? isLightMode
                          ? "bg-black/[0.025] border-black/[0.045] opacity-60 hover:opacity-90"
                          : "bg-white/[0.03] border-white/[0.05] opacity-60 hover:opacity-90"
                        : isLightMode
                          ? "bg-white/90 border-black/[0.06] hover:bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]"
                          : "bg-white/[0.055] border-white/[0.08] hover:bg-white/[0.09]"
                  }`}
                >
                  {/* Top Row: Start time & Status badge */}
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <div className="flex items-baseline gap-1.5">
                      <span
                        className={`text-[15px] font-semibold tracking-[-0.02em] tabular-nums ${
                          isLive
                            ? isLightMode
                              ? "text-[#007aff]"
                              : "text-[#4cc2ff]"
                            : isLightMode
                              ? "text-[#1d1d1f]"
                              : "text-white"
                        }`}
                      >
                        {program.startTimeText}
                      </span>
                      <span
                        className={`text-[11px] font-medium tabular-nums ${
                          isLightMode ? "text-[#1d1d1f]/45" : "text-white/45"
                        }`}
                      >
                        {program.durationMinutes}p
                      </span>
                    </div>

                    {isLive && (
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-semibold flex items-center gap-1.5 shrink-0 ${
                          isLightMode ? "bg-[#007aff] text-white" : "bg-[#0a84ff] text-white"
                        }`}
                      >
                        <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                        Đang phát
                      </span>
                    )}
                    {program.isUpcoming && (
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-medium shrink-0 ${
                          isLightMode
                            ? "bg-black/[0.06] text-[#1d1d1f]/65"
                            : "bg-white/[0.1] text-white/70"
                        }`}
                      >
                        Sắp phát
                      </span>
                    )}
                  </div>

                  {/* Live Progress Bar */}
                  {isLive && (
                    <div
                      className={`w-full h-[3px] rounded-full overflow-hidden my-2 ${
                        isLightMode ? "bg-[#007aff]/15" : "bg-white/15"
                      }`}
                    >
                      <div
                        className={`h-full transition-all duration-1000 ease-linear rounded-full ${
                          isLightMode ? "bg-[#007aff]" : "bg-[#4cc2ff]"
                        }`}
                        style={{ width: `${program.progress}%` }}
                      />
                    </div>
                  )}

                  {/* Main Content: Title & Thumbnail */}
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="min-w-0 flex-1">
                      <h4
                        className={`text-[13px] font-semibold leading-snug line-clamp-2 ${
                          isLive
                            ? isLightMode
                              ? "text-[#0062cc]"
                              : "text-[#8bd7ff]"
                            : isLightMode
                              ? "text-[#1d1d1f]"
                              : "text-white/95"
                        }`}
                      >
                        {program.title}
                      </h4>

                      {program.description && (
                        <p
                          className={`text-[11.5px] mt-1 leading-relaxed ${
                            isLightMode ? "text-[#1d1d1f]/60" : "text-white/55"
                          } ${isExpanded ? "" : "line-clamp-2"}`}
                        >
                          {program.description}
                        </p>
                      )}
                    </div>

                    {program.thumbnail && (
                      <img
                        src={program.thumbnail}
                        alt={program.title}
                        loading="lazy"
                        className={`w-14 h-9 object-cover rounded-[8px] shrink-0 border ${
                          isLightMode
                            ? "bg-black/[0.04] border-black/[0.06]"
                            : "bg-white/[0.06] border-white/[0.08]"
                        }`}
                        onError={(e) => {
                          (e.currentTarget as HTMLElement).style.display = "none";
                        }}
                      />
                    )}
                  </div>

                  {/* Expand / Collapse description toggle */}
                  {program.description && program.description.length > 75 && (
                    <button
                      type="button"
                      data-epg-plain-btn="true"
                      onClick={() => setExpandedProgramId(isExpanded ? null : program.id)}
                      className={`mt-1.5 text-[11px] font-medium bg-transparent border-0 p-0 flex items-center gap-0.5 cursor-pointer hover:underline ${
                        isLightMode ? "text-[#007aff]" : "text-[#4cc2ff]"
                      }`}
                    >
                      <span>{isExpanded ? "Thu gọn" : "Chi tiết"}</span>
                      {isExpanded ? (
                        <ChevronUp className="w-3 h-3" />
                      ) : (
                        <ChevronDown className="w-3 h-3" />
                      )}
                    </button>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
