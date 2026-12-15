import React, { useEffect, useRef, useState } from "react";
import { SpinningRing } from "./SpinningRing";

export type PowerTransitionPhase =
  "fade-to-black" | "enter-black" | "fade-in" | "status" | "fade-out-black" | "blank" | "done";

interface WindowsPowerTransitionScreenProps {
  mode: "restarting" | "shutting-down" | "ending";
  fadeToBlackDurationMs?: number;
  blackHoldDurationMs?: number;
  fadeInDurationMs?: number;
  statusDurationMs?: number;
  fadeOutBlackDurationMs?: number;
  blankDurationMs?: number;
  ringSize?: number;
  onFinish?: () => void;
}

export const WindowsPowerTransitionScreen: React.FC<WindowsPowerTransitionScreenProps> = ({
  mode,
  fadeToBlackDurationMs = 300,
  blackHoldDurationMs = 80,
  fadeInDurationMs = 300,
  statusDurationMs = 5000,
  fadeOutBlackDurationMs = 300,
  blankDurationMs = 3000,
  ringSize = 28,
  onFinish,
}) => {
  const [phase, setPhase] = useState<PowerTransitionPhase>("fade-to-black");
  const onFinishRef = useRef(onFinish);
  onFinishRef.current = onFinish;

  useEffect(() => {
    setPhase("fade-to-black");
    const timers: ReturnType<typeof setTimeout>[] = [];

    const schedule = (fn: () => void, delayMs: number) => {
      const id = setTimeout(fn, delayMs);
      timers.push(id);
      return id;
    };

    const tEnterBlack = fadeToBlackDurationMs;
    const tFadeIn = tEnterBlack + blackHoldDurationMs;
    const tStatus = tFadeIn + fadeInDurationMs;
    const tFadeOutBlack = tStatus + statusDurationMs;
    const tBlank = tFadeOutBlack + fadeOutBlackDurationMs;
    const tDone = tBlank + blankDurationMs;

    schedule(() => setPhase("enter-black"), tEnterBlack);
    schedule(() => setPhase("fade-in"), tFadeIn);
    schedule(() => setPhase("status"), tStatus);
    schedule(() => setPhase("fade-out-black"), tFadeOutBlack);
    schedule(() => setPhase("blank"), tBlank);
    schedule(() => {
      setPhase("done");
      onFinishRef.current?.();
    }, tDone);

    return () => {
      timers.forEach((id) => clearTimeout(id));
    };
  }, [
    mode,
    fadeToBlackDurationMs,
    blackHoldDurationMs,
    fadeInDurationMs,
    statusDurationMs,
    fadeOutBlackDurationMs,
    blankDurationMs,
  ]);

  if (phase === "done") return null;

  const label =
    mode === "restarting"
      ? "Restarting"
      : mode === "shutting-down"
        ? "Shutting down"
        : "Ending session";

  const showPowerContent = phase === "fade-in" || phase === "status" || phase === "fade-out-black";

  return (
    <div
      id="windows-power-transition-screen"
      data-power-phase={phase}
      role={showPowerContent ? "status" : undefined}
      aria-live={showPowerContent ? "polite" : undefined}
      aria-label={showPowerContent ? label : undefined}
      aria-hidden={!showPowerContent ? true : undefined}
      className="fixed inset-0 z-[2147483647] select-none cursor-none"
    >
      {/* Black screen curtain: fades desktop out to #000000, then stays #000000 underneath */}
      <div
        data-testid="power-transition-black-layer"
        className={`absolute inset-0 bg-black pointer-events-none ${
          phase === "fade-to-black" ? "power-screen-fade-in" : ""
        }`}
        style={{
          backgroundColor: "#000000",
          ...(phase === "fade-to-black" ? { animationDuration: `${fadeToBlackDurationMs}ms` } : {}),
        }}
        aria-hidden="true"
      />

      {/* #1D0741 Power Screen: fades in from black, holds status, then fades out to black */}
      {showPowerContent && (
        <div
          data-testid="power-transition-content-layer"
          className={`absolute inset-0 flex items-center justify-center bg-[#1D0741] text-white ${
            phase === "fade-in"
              ? "power-screen-fade-in"
              : phase === "fade-out-black"
                ? "power-screen-fade-out"
                : ""
          }`}
          style={{
            backgroundColor: "#1D0741",
            color: "#ffffff",
            fontFamily:
              "'Segoe UI Variable Display', 'Segoe UI Variable Text', 'Segoe UI', 'Be Vietnam Pro', system-ui, sans-serif",
            ...(phase === "fade-in"
              ? { animationDuration: `${fadeInDurationMs}ms` }
              : phase === "fade-out-black"
                ? { animationDuration: `${fadeOutBlackDurationMs}ms` }
                : {}),
          }}
        >
          <div
            data-testid="power-transition-row"
            className="flex flex-row items-center justify-center gap-3.5 px-6"
          >
            <div className="power-transition-ring flex items-center justify-center shrink-0">
              <SpinningRing
                size={ringSize}
                strokeWidth={4}
                ariaLabel={label}
                gifSrc="https://hebbkx1anhila5yf.public.blob.vercel-storage.com/Windows-loading-cargando-8ym4NtlEyLZ0JvqQtTys4tpdieYaS7.gif"
              />
            </div>
            <div className="text-[20px] sm:text-[22px] font-normal tracking-wide text-white leading-tight">
              {label}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
