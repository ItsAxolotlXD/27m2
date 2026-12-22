import React, { useRef, useState, useEffect } from "react";
import { ChevronLeft, ChevronRight } from "@/sparkle/components/FluentRegularIcons";
import { motion } from "motion/react";
import { Channel } from "../types";
import { CategoryIcon } from "./CategoryIcon";
import { SpinningRing } from "./SpinningRing";
import { useIsMobile } from "../hooks/useIsMobile";

interface OnAirSliderProps {
  channels: Channel[];
  onSelectChannel: (channel: Channel) => void;
  navigate: (route: string) => void;
  instantLoad?: boolean;
  variant?: "default" | "explore";
  skipNavigate?: boolean;
}

export const OnAirSlider: React.FC<OnAirSliderProps> = ({
  channels,
  onSelectChannel,
  navigate,
  instantLoad = false,
  variant = "default",
  skipNavigate = false,
}) => {
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const [isScrolling, setIsScrolling] = useState(false);
  const isMobile = useIsMobile();
  const [selectedChannelId, setSelectedChannelId] = useState<string | null>(null);
  const isExplore = variant === "explore";

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (scrollContainerRef.current && !scrollContainerRef.current.contains(e.target as Node)) {
        setSelectedChannelId(null);
      }
    };
    document.addEventListener("pointerdown", handleOutsideClick);
    return () => document.removeEventListener("pointerdown", handleOutsideClick);
  }, []);

  // 3-second loading state on tab load before displaying channel logos (skipped when instantLoad)
  const [isLoading, setIsLoading] = useState(!instantLoad);

  useEffect(() => {
    if (instantLoad) {
      setIsLoading(false);
      return;
    }
    const timer = setTimeout(() => {
      setIsLoading(false);
    }, 3000);
    return () => clearTimeout(timer);
  }, [instantLoad]);

  // Hàm cuộn mượt mà có gia tốc animation (smooth kinetic easeInOutCubic scroll)
  const animatedScroll = (distance: number, duration: number = 600) => {
    const container = scrollContainerRef.current;
    if (!container || isScrolling) return;

    setIsScrolling(true);
    const start = container.scrollLeft;
    const startTime = performance.now();

    const easeInOutCubic = (t: number) =>
      t < 0.5 ? 4 * t * t * t : (t - 1) * (2 * t - 2) * (2 * t - 2) + 1;

    const step = (currentTime: number) => {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const ease = easeInOutCubic(progress);

      container.scrollLeft = start + distance * ease;

      if (progress < 1) {
        requestAnimationFrame(step);
      } else {
        setIsScrolling(false);
      }
    };

    requestAnimationFrame(step);
  };

  const scroll = (direction: "left" | "right") => {
    const offset = direction === "left" ? -460 : 460;
    animatedScroll(offset, 650);
  };

  return (
    <section className="w-full">
      {/* Header with Title & Slider Controls */}
      <div className={`flex items-center justify-between ${isExplore ? "mb-3.5" : "mb-4"}`}>
        <h2
          className={`${
            isExplore ? "text-[19px] sm:text-[21px]" : "text-xl md:text-2xl"
          } font-bold font-square tracking-tight text-[#111827] dark:text-white flex items-center gap-2.5 sm:gap-3`}
        >
          <CategoryIcon
            className={
              isExplore ? "w-7 h-7 sm:w-8 sm:h-8 shrink-0" : "w-8 h-8 sm:w-9 sm:h-9 shrink-0"
            }
          />
          <span>Đề xuất cho bạn</span>
        </h2>

        <div className="flex items-center gap-1.5">
          <button
            id="slider-prev-btn"
            onClick={() => scroll("left")}
            className={
              isExplore
                ? "fluent-reveal-item w-8 h-8 rounded-full flex items-center justify-center text-[#374151] dark:text-white/80 hover:text-black dark:hover:text-white bg-black/[0.06] dark:bg-white/[0.1] hover:bg-black/[0.11] dark:hover:bg-white/[0.18] border border-black/[0.08] dark:border-white/[0.12] transition-colors cursor-pointer"
                : "fluent-reveal-item w-7 h-7 rounded-[4px] flex items-center justify-center text-[#6b7280] dark:text-[#a1a1aa] hover:text-black dark:hover:text-white bg-black/5 dark:bg-white/10 hover:bg-black/10 dark:hover:bg-white/15 transition-colors cursor-default"
            }
            aria-label="Cuộn sang trái"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            id="slider-next-btn"
            onClick={() => scroll("right")}
            className={
              isExplore
                ? "fluent-reveal-item w-8 h-8 rounded-full flex items-center justify-center text-[#374151] dark:text-white/80 hover:text-black dark:hover:text-white bg-black/[0.06] dark:bg-white/[0.1] hover:bg-black/[0.11] dark:hover:bg-white/[0.18] border border-black/[0.08] dark:border-white/[0.12] transition-colors cursor-pointer"
                : "fluent-reveal-item w-7 h-7 rounded-[4px] flex items-center justify-center text-[#6b7280] dark:text-[#a1a1aa] hover:text-black dark:hover:text-white bg-black/5 dark:bg-white/10 hover:bg-black/10 dark:hover:bg-white/15 transition-colors cursor-default"
            }
            aria-label="Cuộn sang phải"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Horizontal Cards Scroll với hiệu ứng lướt mượt mà */}
      <div
        ref={scrollContainerRef}
        className={`flex ${
          isExplore ? "gap-3" : "gap-2.5 sm:gap-3"
        } overflow-x-auto pb-3 pt-1 no-scrollbar scroll-smooth reveal-group`}
      >
        {channels.map((ch) => {
          const isSelected = selectedChannelId === ch.id;
          const launchChannel = () => {
            onSelectChannel(ch);
            if (!skipNavigate) {
              navigate(`/live-tv?channel=${ch.slug}`);
            }
          };
          return (
            <div
              key={`${ch.id}-${isLoading ? "loading" : "loaded"}`}
              id={`recommended-channel-${ch.id}`}
              data-recommended-card="true"
              data-selected={isSelected ? "true" : "false"}
              role="button"
              tabIndex={0}
              onClick={(e) => {
                if (isExplore || isMobile) {
                  e.stopPropagation();
                  launchChannel();
                } else {
                  e.stopPropagation();
                  setSelectedChannelId(ch.id);
                }
              }}
              onDoubleClick={(e) => {
                if (!isExplore && !isMobile) {
                  e.stopPropagation();
                  launchChannel();
                }
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  launchChannel();
                } else if (e.key === " ") {
                  e.preventDefault();
                  if (isExplore || isMobile) {
                    launchChannel();
                  } else {
                    setSelectedChannelId(ch.id);
                  }
                }
              }}
              className={
                isExplore
                  ? `fluent-reveal-item onair-card channel-card min-w-[96px] sm:min-w-[106px] md:min-w-[114px] h-[52px] sm:h-[56px] shrink-0 rounded-[12px] p-2.5 flex items-center justify-center cursor-pointer group select-none transition-all shadow-xs bg-white/85 dark:bg-[#232326] hover:bg-white dark:hover:bg-[#2d2d32] border border-black/[0.08] dark:border-white/[0.13] hover:border-black/20 dark:hover:border-white/28 ${!isLoading ? "slide-up-refresh" : ""}`
                  : `fluent-reveal-item onair-card banner-card channel-card min-w-[84px] sm:min-w-[96px] md:min-w-[108px] h-[46px] sm:h-[50px] md:h-[54px] shrink-0 rounded-[6px] sm:rounded-[8px] p-2 flex items-center justify-center cursor-default group select-none transition-all shadow-xs bg-white dark:bg-[#2c3037] hover:bg-black/[0.02] dark:hover:bg-[#363b43] ${
                      isSelected
                        ? "is-selected border-[3px] border-[#d91a9c] dark:border-[#4cc2ff]"
                        : "border-[3px] border-black/[0.08] dark:border-white/[0.08]"
                    } ${!isLoading ? "slide-up-refresh" : ""}`
              }
              title={isExplore || isMobile ? ch.name : `${ch.name} — Nhấp để chọn, nhấp đúp để mở`}
              aria-label={ch.name}
              aria-selected={isSelected}
            >
              <div className="w-full h-full flex items-center justify-center">
                {isLoading ? (
                  <SpinningRing size={22} strokeWidth={3} />
                ) : (
                  <img
                    src={ch.logo}
                    alt={ch.name}
                    referrerPolicy="no-referrer"
                    className={`${
                      ch.category === "Kênh địa phương" ||
                      ch.category === "Kênh phát thanh" ||
                      ch.category === "Kênh HTV"
                        ? "max-h-7 sm:max-h-8 md:max-h-9 max-w-[92%] scale-110"
                        : "max-h-6 sm:max-h-7 md:max-h-7.5 max-w-[82%]"
                    } w-auto object-contain filter drop-shadow-sm transition-transform duration-300 group-hover:scale-105`}
                    onError={(e) => {
                      (e.target as HTMLElement).style.display = "none";
                    }}
                  />
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};
