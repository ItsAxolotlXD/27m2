import { useEffect, useRef } from "react";

interface RubberBandOptions {
  /** Maximum visual overscroll offset in pixels (gentle & subtle by default). */
  maxOffset?: number;
  /** Disable animation when reduced motion is preferred. */
  disabled?: boolean;
}

/**
 * Adds a subtle macOS-style elastic rubber-band bounce when scrolling past
 * the very top or bottom edge of a scrollable container via wheel/trackpad or touch.
 * Manipulates transforms directly on the inner wrapper for 60fps smoothness.
 */
export function useRubberBandBounce<
  TScroll extends HTMLElement = HTMLDivElement,
  TInner extends HTMLElement = HTMLDivElement,
>(externalScrollRef?: React.RefObject<TScroll | null>, options: RubberBandOptions = {}) {
  const internalScrollRef = useRef<TScroll | null>(null);
  const scrollRef = externalScrollRef ?? internalScrollRef;
  const innerRef = useRef<TInner | null>(null);
  const maxOffset = options.maxOffset ?? 38;
  const disabled = Boolean(options.disabled);

  useEffect(() => {
    const scroller = scrollRef.current;
    if (!scroller || disabled) return;

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (prefersReducedMotion) return;

    let rawPull = 0;
    let releaseTimer: number | null = null;
    let touchStartY: number | null = null;
    let lastTouchY: number | null = null;

    const getInner = () => innerRef.current;

    const dampedOffset = (pull: number): number => {
      const sign = pull < 0 ? -1 : 1;
      const abs = Math.abs(pull);
      // Smooth asymptotic rubber-band curve capped cleanly under maxOffset
      return sign * maxOffset * (1 - Math.exp(-abs / (maxOffset * 2.8)));
    };

    const applyOffset = (pull: number, animateBack: boolean) => {
      const inner = getInner();
      if (!inner) return;
      if (animateBack) {
        inner.style.transition = "transform 420ms cubic-bezier(0.22, 1.18, 0.36, 1)";
        inner.style.transform = "translate3d(0, 0, 0)";
        window.setTimeout(() => {
          if (rawPull === 0 && inner) {
            inner.style.transition = "";
            inner.style.transform = "";
            inner.style.willChange = "";
          }
        }, 440);
      } else {
        const y = dampedOffset(pull);
        inner.style.willChange = "transform";
        inner.style.transition = "none";
        inner.style.transform = `translate3d(0, ${y.toFixed(2)}px, 0)`;
      }
    };

    const scheduleRelease = (delayMs = 110) => {
      if (releaseTimer !== null) window.clearTimeout(releaseTimer);
      releaseTimer = window.setTimeout(() => {
        rawPull = 0;
        applyOffset(0, true);
        releaseTimer = null;
      }, delayMs);
    };

    const onWheel = (e: WheelEvent) => {
      // Skip horizontal scrolls or zoom gestures
      if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      const dy = e.deltaY;
      if (dy === 0) return;

      const atTop = scroller.scrollTop <= 0.5;
      const atBottom =
        scroller.scrollHeight <= scroller.clientHeight + 1 ||
        scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 0.5;

      // Scroll up past top => pull content down (positive translateY)
      if (dy < 0 && atTop) {
        rawPull = Math.min(rawPull + Math.abs(dy) * 0.65, maxOffset * 6);
        applyOffset(rawPull, false);
        scheduleRelease(110);
        return;
      }

      // Scroll down past bottom => pull content up (negative translateY)
      if (dy > 0 && atBottom) {
        rawPull = Math.max(rawPull - Math.abs(dy) * 0.65, -maxOffset * 6);
        applyOffset(rawPull, false);
        scheduleRelease(110);
        return;
      }

      // If scrolling back into normal range while pulled, relax smoothly
      if (rawPull !== 0) {
        rawPull = 0;
        if (releaseTimer !== null) {
          window.clearTimeout(releaseTimer);
          releaseTimer = null;
        }
        applyOffset(0, true);
      }
    };

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length !== 1) return;
      touchStartY = e.touches[0].clientY;
      lastTouchY = touchStartY;
      if (releaseTimer !== null) {
        window.clearTimeout(releaseTimer);
        releaseTimer = null;
      }
    };

    const onTouchMove = (e: TouchEvent) => {
      if (touchStartY === null || lastTouchY === null || e.touches.length !== 1) return;
      const curY = e.touches[0].clientY;
      const moveDelta = curY - lastTouchY;
      lastTouchY = curY;

      const atTop = scroller.scrollTop <= 0.5;
      const atBottom =
        scroller.scrollHeight <= scroller.clientHeight + 1 ||
        scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 0.5;

      if ((moveDelta > 0 && atTop) || (moveDelta < 0 && atBottom) || rawPull !== 0) {
        rawPull = Math.max(-maxOffset * 5, Math.min(maxOffset * 5, rawPull + moveDelta * 0.9));
        applyOffset(rawPull, false);
      }
    };

    const onTouchEnd = () => {
      touchStartY = null;
      lastTouchY = null;
      if (rawPull !== 0) {
        rawPull = 0;
        applyOffset(0, true);
      }
    };

    scroller.addEventListener("wheel", onWheel, { passive: true });
    scroller.addEventListener("touchstart", onTouchStart, { passive: true });
    scroller.addEventListener("touchmove", onTouchMove, { passive: true });
    scroller.addEventListener("touchend", onTouchEnd, { passive: true });
    scroller.addEventListener("touchcancel", onTouchEnd, { passive: true });

    return () => {
      if (releaseTimer !== null) window.clearTimeout(releaseTimer);
      scroller.removeEventListener("wheel", onWheel);
      scroller.removeEventListener("touchstart", onTouchStart);
      scroller.removeEventListener("touchmove", onTouchMove);
      scroller.removeEventListener("touchend", onTouchEnd);
      scroller.removeEventListener("touchcancel", onTouchEnd);
      const inner = getInner();
      if (inner) {
        inner.style.transition = "";
        inner.style.transform = "";
        inner.style.willChange = "";
      }
    };
  }, [scrollRef, maxOffset, disabled]);

  return { scrollRef, innerRef };
}
