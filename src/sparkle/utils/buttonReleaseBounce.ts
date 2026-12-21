const BUTTON_SELECTOR =
  'button:not([disabled]):not([aria-disabled="true"]):not([role="switch"]):not(.odion-winui-switch):not(.mac-oval-toggle):not([data-dock-mag-item="true"]):not([data-desktop-icon]):not([data-mobile-home-app]):not([data-window-frame]):not(.channel-card):not(.news-card):not(.hero-carousel-slide):not(.bg-transparent.p-0), [role="button"]:not([aria-disabled="true"]):not([role="switch"]):not([data-dock-mag-item="true"]):not([data-desktop-icon]):not([data-mobile-home-app]):not([data-window-frame]):not(.channel-card):not(.news-card):not(.hero-carousel-slide):not([data-odion-block])';

function findInteractiveButton(target: EventTarget | null): HTMLElement | null {
  if (!(target instanceof Element)) return null;
  const el = target.closest(BUTTON_SELECTOR);
  if (!(el instanceof HTMLElement)) return null;
  if (el.closest(".group\\/traffic")) return null;
  if (el.matches('a[role="button"], span[role="button"], p[role="button"], label[role="button"]')) {
    return null;
  }
  return el;
}

function shouldReduceMotion(): boolean {
  const root = document.documentElement;
  return (
    root.classList.contains("reduce-all-motion") || root.classList.contains("no-animate-controls")
  );
}

export function initButtonReleaseBounce(): void {
  if (typeof document === "undefined") return;

  let pressedEl: HTMLElement | null = null;
  const cleanupTimers = new WeakMap<HTMLElement, number>();

  const clearRelease = (el: HTMLElement) => {
    const existing = cleanupTimers.get(el);
    if (existing !== undefined) {
      window.clearTimeout(existing);
      cleanupTimers.delete(el);
    }
    delete el.dataset["btnReleasing"];
    el.style.removeProperty("--btn-release-from");
  };

  const triggerRelease = (el: HTMLElement) => {
    if (shouldReduceMotion() || !el.isConnected) return;

    const computedScale = window.getComputedStyle(el).scale;
    const fromVal =
      computedScale && computedScale !== "none" && computedScale !== "1" ? computedScale : "";

    clearRelease(el);
    if (fromVal) {
      el.style.setProperty("--btn-release-from", fromVal);
    }
    // Force reflow if re-triggered quickly on the same button
    void el.offsetWidth;
    el.dataset["btnReleasing"] = "true";

    const onEnd = () => {
      el.removeEventListener("animationend", onEnd);
      clearRelease(el);
    };
    el.addEventListener("animationend", onEnd, { once: true });
    const fallbackTimer = window.setTimeout(() => {
      el.removeEventListener("animationend", onEnd);
      clearRelease(el);
    }, 460);
    cleanupTimers.set(el, fallbackTimer);
  };

  document.addEventListener(
    "pointerdown",
    (e: PointerEvent) => {
      if (e.button !== 0 && e.pointerType === "mouse") return;
      const btn = findInteractiveButton(e.target);
      if (!btn || shouldReduceMotion()) return;
      clearRelease(btn);
      pressedEl = btn;
    },
    { capture: true, passive: true },
  );

  const handleRelease = () => {
    if (!pressedEl) return;
    const el = pressedEl;
    pressedEl = null;
    triggerRelease(el);
  };

  window.addEventListener("pointerup", handleRelease, { capture: true, passive: true });
  window.addEventListener("pointercancel", handleRelease, { capture: true, passive: true });
  window.addEventListener("blur", () => {
    if (pressedEl) {
      const el = pressedEl;
      pressedEl = null;
      clearRelease(el);
    }
  });
}
