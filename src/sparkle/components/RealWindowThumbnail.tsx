import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { StartMenuRouteIcon } from "./StartAppIcons";

interface RealWindowThumbnailProps {
  windowId: string;
  route: string;
  title: string;
  isLightMode: boolean;
  liveRefreshMs?: number;
  roundedClass?: string;
}

function escapeAttrValue(val: string): string {
  if (typeof CSS !== "undefined" && typeof CSS.escape === "function") {
    return CSS.escape(val);
  }
  return val.replace(/["\\]/g, "\\$&");
}

function buildClonedWindowTree(source: HTMLElement, isLightMode: boolean): HTMLElement {
  const clone = source.cloneNode(true) as HTMLElement;

  // Strip interactive/duplicate attributes from cloned DOM
  clone.removeAttribute("id");
  clone.style.pointerEvents = "none";
  clone.style.userSelect = "none";
  clone.style.boxShadow = "none";

  clone.querySelectorAll<HTMLElement>("[id], [tabindex]").forEach((el) => {
    el.removeAttribute("id");
    if (el.hasAttribute("tabindex")) el.setAttribute("tabindex", "-1");
  });

  // Remove resize handles or snap overlays inside clones if present
  clone
    .querySelectorAll("[data-window-resize], [data-aero-snap-preview]")
    .forEach((el) => el.remove());

  // Sync form field values and checked states
  const origInputs = source.querySelectorAll("input, textarea, select");
  const cloneInputs = clone.querySelectorAll("input, textarea, select");
  origInputs.forEach((origEl, idx) => {
    const cloneEl = cloneInputs[idx];
    if (!cloneEl) return;
    if (origEl instanceof HTMLInputElement && cloneEl instanceof HTMLInputElement) {
      cloneEl.value = origEl.value;
      if (origEl.type === "checkbox" || origEl.type === "radio") {
        cloneEl.checked = origEl.checked;
        if (origEl.checked) cloneEl.setAttribute("checked", "");
        else cloneEl.removeAttribute("checked");
      }
    } else if (origEl instanceof HTMLTextAreaElement && cloneEl instanceof HTMLTextAreaElement) {
      cloneEl.value = origEl.value;
      cloneEl.textContent = origEl.value;
    } else if (origEl instanceof HTMLSelectElement && cloneEl instanceof HTMLSelectElement) {
      cloneEl.selectedIndex = origEl.selectedIndex;
    }
  });

  // Copy canvas pixel buffers (e.g. Ink Canvas, Craftmine, charts)
  const origCanvases = source.querySelectorAll("canvas");
  const cloneCanvases = clone.querySelectorAll("canvas");
  origCanvases.forEach((origCanvas, idx) => {
    const cloneCanvas = cloneCanvases[idx];
    if (!cloneCanvas || origCanvas.width === 0 || origCanvas.height === 0) return;
    try {
      cloneCanvas.width = origCanvas.width;
      cloneCanvas.height = origCanvas.height;
      const ctx = cloneCanvas.getContext("2d");
      if (ctx) {
        ctx.drawImage(origCanvas, 0, 0);
      }
    } catch {}
  });

  // Replace live <video> nodes with captured frame snapshots so audio/streams don't duplicate
  const origVideos = source.querySelectorAll("video");
  const cloneVideos = clone.querySelectorAll("video");
  origVideos.forEach((origVideo, idx) => {
    const cloneVideo = cloneVideos[idx];
    if (!cloneVideo || !cloneVideo.parentNode) return;
    const posterCanvas = document.createElement("canvas");
    posterCanvas.className = cloneVideo.className;
    posterCanvas.style.cssText = cloneVideo.style.cssText;
    const vw = origVideo.videoWidth || origVideo.clientWidth || 320;
    const vh = origVideo.videoHeight || origVideo.clientHeight || 180;
    posterCanvas.width = vw;
    posterCanvas.height = vh;
    try {
      const ctx = posterCanvas.getContext("2d");
      if (ctx && origVideo.readyState >= 2) {
        ctx.drawImage(origVideo, 0, 0, vw, vh);
      } else if (ctx) {
        ctx.fillStyle = "#111827";
        ctx.fillRect(0, 0, vw, vh);
      }
    } catch {}
    cloneVideo.parentNode.replaceChild(posterCanvas, cloneVideo);
  });

  // Replace external <iframe> elements with clean neutral surface to avoid double-loading iframes
  clone.querySelectorAll("iframe").forEach((iframeEl) => {
    const placeholder = document.createElement("div");
    placeholder.className = iframeEl.className;
    placeholder.style.cssText = iframeEl.style.cssText;
    placeholder.style.display = "flex";
    placeholder.style.alignItems = "center";
    placeholder.style.justifyContent = "center";
    placeholder.style.background = isLightMode ? "#eef2f7" : "#1f242d";
    placeholder.style.color = isLightMode ? "#475569" : "#94a3b8";
    placeholder.style.fontSize = "14px";
    placeholder.style.fontWeight = "500";
    placeholder.textContent = iframeEl.getAttribute("title") || "Embedded Workspace";
    iframeEl.parentNode?.replaceChild(placeholder, iframeEl);
  });

  return clone;
}

function syncScrollOffsets(source: HTMLElement, clone: HTMLElement) {
  const origEls = source.querySelectorAll("*");
  const cloneEls = clone.querySelectorAll("*");
  origEls.forEach((origEl, idx) => {
    if (origEl.scrollTop > 0 || origEl.scrollLeft > 0) {
      const target = cloneEls[idx];
      if (target) {
        target.scrollTop = origEl.scrollTop;
        target.scrollLeft = origEl.scrollLeft;
      }
    }
  });
}

export const RealWindowThumbnail: React.FC<RealWindowThumbnailProps> = React.memo(
  ({
    windowId,
    route,
    title,
    isLightMode,
    liveRefreshMs = 650,
    roundedClass = "rounded-[8px]",
  }) => {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const mountRef = useRef<HTMLDivElement | null>(null);
    const [slotSize, setSlotSize] = useState<{ width: number; height: number }>({
      width: 280,
      height: 180,
    });
    const [origSize, setOrigSize] = useState<{ width: number; height: number } | null>(null);

    useLayoutEffect(() => {
      const el = containerRef.current;
      if (!el) return;
      const update = () => {
        const rect = el.getBoundingClientRect();
        if (rect.width > 10 && rect.height > 10) {
          setSlotSize({ width: rect.width, height: rect.height });
        }
      };
      update();
      if (typeof ResizeObserver !== "undefined") {
        const ro = new ResizeObserver(update);
        ro.observe(el);
        return () => ro.disconnect();
      }
      return undefined;
    }, []);

    useEffect(() => {
      let cancelled = false;
      let frameId: number | null = null;

      const capture = () => {
        if (cancelled) return;
        const selector = `[data-window-id="${escapeAttrValue(windowId)}"] .windows-mica-frame`;
        const source = document.querySelector<HTMLElement>(selector);
        const mount = mountRef.current;
        if (!source || !mount) {
          setOrigSize(null);
          return;
        }

        const origW = Math.max(200, source.offsetWidth || source.clientWidth || 960);
        const origH = Math.max(160, source.offsetHeight || source.clientHeight || 620);
        setOrigSize((prev) =>
          prev && prev.width === origW && prev.height === origH
            ? prev
            : { width: origW, height: origH },
        );

        const clone = buildClonedWindowTree(source, isLightMode);
        mount.replaceChildren(clone);
        syncScrollOffsets(source, clone);
      };

      // Capture on next animation frame so layout/contentVisibility changes settle first
      frameId = window.requestAnimationFrame(() => {
        capture();
      });

      const intervalId =
        liveRefreshMs > 0
          ? window.setInterval(() => {
              capture();
            }, liveRefreshMs)
          : null;

      return () => {
        cancelled = true;
        if (frameId !== null) window.cancelAnimationFrame(frameId);
        if (intervalId !== null) window.clearInterval(intervalId);
      };
    }, [windowId, route, isLightMode, liveRefreshMs]);

    const scale = origSize
      ? Math.max(0.03, Math.min(slotSize.width / origSize.width, slotSize.height / origSize.height))
      : 1;
    const scaledWidth = origSize ? Math.round(origSize.width * scale) : slotSize.width;
    const scaledHeight = origSize ? Math.round(origSize.height * scale) : slotSize.height;

    return (
      <div
        ref={containerRef}
        className="relative w-full h-full flex items-center justify-center overflow-hidden pointer-events-none select-none"
      >
        {!origSize && (
          <div
            className={`w-full h-full ${roundedClass} flex flex-col items-center justify-center gap-2 ${
              isLightMode ? "bg-white/85 text-black/75" : "bg-[#24272e]/90 text-white/80"
            }`}
          >
            <StartMenuRouteIcon route={route} className="w-10 h-10" />
            <span className="text-[11.5px] font-medium truncate max-w-[85%]">{title}</span>
          </div>
        )}
        <div
          style={{
            width: `${scaledWidth}px`,
            height: `${scaledHeight}px`,
            display: origSize ? "block" : "none",
          }}
          className={`relative overflow-hidden ${roundedClass} shadow-[0_8px_24px_rgba(0,0,0,0.28)] border ${
            isLightMode ? "border-black/10" : "border-white/12"
          }`}
        >
          <div
            ref={mountRef}
            aria-hidden="true"
            style={{
              width: origSize ? `${origSize.width}px` : "100%",
              height: origSize ? `${origSize.height}px` : "100%",
              transform: `scale(${scale})`,
              transformOrigin: "top left",
            }}
            className="pointer-events-none select-none overflow-hidden"
          />
        </div>
      </div>
    );
  },
);

RealWindowThumbnail.displayName = "RealWindowThumbnail";
