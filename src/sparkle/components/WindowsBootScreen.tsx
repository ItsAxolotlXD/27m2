import React, { useEffect, useRef, useState } from "react";
import { SpinningRing } from "./SpinningRing";

const BOOT_LOGO_SRC = "/assets/aistudio/image_3602759f.png";

interface WindowsBootScreenProps {
  bootDurationMs?: number;
  blankDurationMs?: number;
  ringSize?: number;
  showWatermark?: boolean;
  onFinish?: () => void;
}

export const WindowsBootScreen: React.FC<WindowsBootScreenProps> = ({
  bootDurationMs = 5000,
  blankDurationMs = 3000,
  ringSize = 28,
  onFinish,
}) => {
  const [phase, setPhase] = useState<"boot" | "blank" | "done">("boot");
  const onFinishRef = useRef(onFinish);
  onFinishRef.current = onFinish;

  useEffect(() => {
    setPhase("boot");
    let finishTimer: ReturnType<typeof setTimeout> | undefined;

    const blankTimer = setTimeout(() => {
      setPhase("blank");
      finishTimer = setTimeout(() => {
        setPhase("done");
        onFinishRef.current?.();
      }, blankDurationMs);
    }, bootDurationMs);

    return () => {
      clearTimeout(blankTimer);
      if (finishTimer) clearTimeout(finishTimer);
    };
  }, [bootDurationMs, blankDurationMs]);

  if (phase === "done") return null;

  if (phase === "blank") {
    return (
      <div
        id="windows-boot-screen"
        className="fixed inset-0 z-[100000] bg-black select-none cursor-none"
        aria-hidden="true"
      />
    );
  }

  return (
    <div
      id="windows-boot-screen"
      className="fixed inset-0 z-[100000] flex flex-col items-center justify-center select-none cursor-none bg-black text-white"
    >
      <div className="flex flex-col items-center justify-center gap-12 sm:gap-16 text-center px-6 max-w-md w-full">
        <div className="flex items-center justify-center">
          <img
            src={BOOT_LOGO_SRC}
            alt="Sodium"
            draggable={false}
            className="h-16 sm:h-20 md:h-24 w-auto max-w-[180px] sm:max-w-[220px] object-contain drop-shadow-md select-none pointer-events-none"
          />
        </div>

        <div className="boot-screen-ring flex flex-col items-center justify-center gap-3 text-center px-4">
          <SpinningRing
            size={ringSize}
            strokeWidth={4}
            ariaLabel="Starting Sodium"
            gifSrc="https://hebbkx1anhila5yf.public.blob.vercel-storage.com/Windows-loading-cargando-8ym4NtlEyLZ0JvqQtTys4tpdieYaS7.gif"
          />
        </div>
      </div>
    </div>
  );
};
