export interface LaunchOriginPoint {
  x: number;
  y: number;
}

interface StoredLaunchOrigin extends LaunchOriginPoint {
  ts: number;
}

const INTERACTIVE_ORIGIN_SELECTOR = [
  "button",
  "a",
  '[role="button"]',
  "[data-desktop-icon-item]",
  "[data-start-app]",
  "[data-pinned-tray-control]",
  "[data-control-center-item]",
].join(", ");

let latestLaunchOrigin: StoredLaunchOrigin | null = null;

export function recordLaunchOrigin(point: LaunchOriginPoint, now: number = Date.now()): void {
  if (!Number.isFinite(point.x) || !Number.isFinite(point.y)) return;
  latestLaunchOrigin = {
    x: point.x,
    y: point.y,
    ts: now,
  };
}

export function clearLaunchOrigin(): void {
  latestLaunchOrigin = null;
}

export function getFreshLaunchOrigin(
  maxAgeMs: number = 1200,
  now: number = Date.now(),
): LaunchOriginPoint | undefined {
  if (!latestLaunchOrigin) return undefined;
  if (now - latestLaunchOrigin.ts > maxAgeMs) {
    return undefined;
  }
  return { x: latestLaunchOrigin.x, y: latestLaunchOrigin.y };
}

export function resolveLaunchOriginFromTarget(
  target: EventTarget | null,
  fallbackClientPoint?: LaunchOriginPoint,
): LaunchOriginPoint | null {
  if (target && typeof Element !== "undefined" && target instanceof Element) {
    const interactiveEl = target.closest(INTERACTIVE_ORIGIN_SELECTOR);
    const rectTarget = interactiveEl ?? target;
    if (typeof rectTarget.getBoundingClientRect === "function") {
      const rect = rectTarget.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0 && interactiveEl) {
        return {
          x: rect.left + rect.width / 2,
          y: rect.top + rect.height / 2,
        };
      }
    }
  }

  if (
    fallbackClientPoint &&
    Number.isFinite(fallbackClientPoint.x) &&
    Number.isFinite(fallbackClientPoint.y) &&
    (fallbackClientPoint.x !== 0 || fallbackClientPoint.y !== 0)
  ) {
    return { x: fallbackClientPoint.x, y: fallbackClientPoint.y };
  }

  return null;
}

export function installLaunchOriginTracker(
  targetWindow: Window | undefined = typeof window !== "undefined" ? window : undefined,
): () => void {
  if (!targetWindow) return () => {};

  const handlePointerLike = (e: Event) => {
    const mouseLike = e as MouseEvent;
    const fallback =
      typeof mouseLike.clientX === "number" && typeof mouseLike.clientY === "number"
        ? { x: mouseLike.clientX, y: mouseLike.clientY }
        : undefined;
    const point = resolveLaunchOriginFromTarget(e.target, fallback);
    if (point) {
      recordLaunchOrigin(point);
    }
  };

  const handleKeyDown = (e: KeyboardEvent) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    const activeEl =
      e.target instanceof Element
        ? e.target
        : targetWindow.document?.activeElement instanceof Element
          ? targetWindow.document.activeElement
          : null;
    if (!activeEl) return;

    const interactiveEl = activeEl.closest(INTERACTIVE_ORIGIN_SELECTOR) ?? activeEl;
    const rect = interactiveEl.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      recordLaunchOrigin({
        x: rect.left + rect.width / 2,
        y: rect.top + rect.height / 2,
      });
    }
  };

  targetWindow.addEventListener("pointerdown", handlePointerLike, true);
  targetWindow.addEventListener("mousedown", handlePointerLike, true);
  targetWindow.addEventListener("click", handlePointerLike, true);
  targetWindow.addEventListener("dblclick", handlePointerLike, true);
  targetWindow.addEventListener("keydown", handleKeyDown, true);

  return () => {
    targetWindow.removeEventListener("pointerdown", handlePointerLike, true);
    targetWindow.removeEventListener("mousedown", handlePointerLike, true);
    targetWindow.removeEventListener("click", handlePointerLike, true);
    targetWindow.removeEventListener("dblclick", handlePointerLike, true);
    targetWindow.removeEventListener("keydown", handleKeyDown, true);
  };
}
