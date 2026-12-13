import React, { useState, useEffect } from "react";
import {
  useSettings,
  getTaskbarThicknessPx,
  FLOAT_BAR_BOTTOM_GAP_PX,
  MOBILE_TOP_BAR_HEIGHT_PX,
  REIMAGINED_TOP_BAR_HEIGHT_PX,
} from "../hooks/useSettings";

interface EvaluationWatermarkProps {
  className?: string;
  isTaskbarFloating?: boolean;
}

export const EvaluationWatermark: React.FC<EvaluationWatermarkProps> = ({
  className = "",
  isTaskbarFloating = false,
}) => {
  const { settings } = useSettings();
  const [isVisible, setIsVisible] = useState(true);
  const isMobileMode = Boolean(settings.windowsMode && settings.mobileMode);
  const isReimaginedDockbar = Boolean(
    settings.windowsMode && !isMobileMode && settings.reimaginedDockbar,
  );
  const taskbarLocation = isMobileMode ? "bottom" : settings.taskbarLocation || "bottom";
  const effectiveMenuBarHeight =
    isReimaginedDockbar && !settings.autoHideMenuBar ? REIMAGINED_TOP_BAR_HEIGHT_PX : 0;
  const isTaskDockAutoHidden = !isMobileMode && Boolean(settings.autoHideTaskDock);
  const taskbarThickness = getTaskbarThicknessPx(
    settings.taskbarScale,
    isTaskbarFloating,
    taskbarLocation,
  );
  const edgeOffset = isTaskDockAutoHidden
    ? 14
    : taskbarThickness + (isTaskbarFloating ? FLOAT_BAR_BOTTOM_GAP_PX : 0) + 8;

  // In SparkleOS Mode keep watermark permanently visible on desktop; otherwise 30s on/off cycle
  useEffect(() => {
    if (settings.windowsMode) {
      setIsVisible(true);
      return;
    }

    const interval = setInterval(() => {
      setIsVisible((prev) => !prev);
    }, 30000);

    return () => clearInterval(interval);
  }, [settings.windowsMode]);

  const effectiveVisible = settings.windowsMode ? true : isVisible;

  return (
    <div
      id="in-app-evaluation-watermark"
      aria-hidden="true"
      className={`fixed ${
        settings.windowsMode ? "" : "top-3 left-4 sm:top-4 sm:left-6"
      } z-0 pointer-events-none select-none text-left transition-opacity duration-1000 ease-in-out ${
        effectiveVisible ? "opacity-100" : "opacity-0"
      } text-white text-[11px] sm:text-[12px] leading-[1.35] font-normal tracking-normal ${className}`}
      style={{
        top: settings.windowsMode
          ? `${
              isMobileMode
                ? MOBILE_TOP_BAR_HEIGHT_PX + 8
                : taskbarLocation === "top"
                  ? effectiveMenuBarHeight + edgeOffset
                  : isReimaginedDockbar && effectiveMenuBarHeight > 0
                    ? effectiveMenuBarHeight + 8
                    : 14
            }px`
          : undefined,
        left: settings.windowsMode
          ? `${isMobileMode ? 12 : taskbarLocation === "left" ? edgeOffset + 4 : 18}px`
          : undefined,
        fontFamily: "'Segoe UI Variable Text', 'Segoe UI', system-ui, sans-serif",
        color: "#ffffff",
        textShadow: "none",
      }}
    >
      <div style={{ color: "#ffffff", textShadow: "none" }}>Sodium 27 Insider Preview</div>
      <div style={{ color: "#ffffff", textShadow: "none" }}>
        Evaluation copy. Build 27001_sod27M1.rs_prerelease.2701c
      </div>
    </div>
  );
};
