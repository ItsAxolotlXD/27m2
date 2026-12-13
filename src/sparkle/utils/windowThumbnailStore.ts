export interface WindowThumbnailSnapshot {
  tabId: string;
  node: HTMLElement;
  width: number;
  height: number;
  capturedAt: number;
}

const thumbnailCache = new Map<string, WindowThumbnailSnapshot>();

const ATTRIBUTES_TO_STRIP = [
  "id",
  "name",
  "data-window-frame",
  "data-window-id",
  "data-window-active",
  "data-window-minimized",
  "data-window-interacting",
  "data-window-snapped",
];

function sanitizeClonedTree(origRoot: HTMLElement, clonedRoot: HTMLElement) {
  const origElements = [origRoot, ...Array.from(origRoot.querySelectorAll<HTMLElement>("*"))];
  const clonedElements = [clonedRoot, ...Array.from(clonedRoot.querySelectorAll<HTMLElement>("*"))];

  const len = Math.min(origElements.length, clonedElements.length);
  for (let i = 0; i < len; i++) {
    const orig = origElements[i];
    const cloned = clonedElements[i];

    ATTRIBUTES_TO_STRIP.forEach((attr) => {
      if (cloned.hasAttribute(attr)) {
        cloned.removeAttribute(attr);
      }
    });

    if (orig.scrollTop > 0) {
      cloned.dataset.thumbScrollTop = String(orig.scrollTop);
    }
    if (orig.scrollLeft > 0) {
      cloned.dataset.thumbScrollLeft = String(orig.scrollLeft);
    }

    if (
      cloned instanceof HTMLButtonElement ||
      cloned instanceof HTMLAnchorElement ||
      cloned instanceof HTMLInputElement ||
      cloned instanceof HTMLTextAreaElement ||
      cloned instanceof HTMLSelectElement
    ) {
      cloned.tabIndex = -1;
    }

    if (orig instanceof HTMLInputElement && cloned instanceof HTMLInputElement) {
      cloned.value = orig.value;
      cloned.checked = orig.checked;
    } else if (orig instanceof HTMLTextAreaElement && cloned instanceof HTMLTextAreaElement) {
      cloned.value = orig.value;
      cloned.textContent = orig.value;
    } else if (orig instanceof HTMLSelectElement && cloned instanceof HTMLSelectElement) {
      cloned.selectedIndex = orig.selectedIndex;
    } else if (orig instanceof HTMLCanvasElement && cloned instanceof HTMLCanvasElement) {
      cloned.width = orig.width;
      cloned.height = orig.height;
      try {
        const ctx = cloned.getContext("2d");
        if (ctx && orig.width > 0 && orig.height > 0) {
          ctx.drawImage(orig, 0, 0);
        }
      } catch {
        // Ignore cross-origin or WebGL buffers without preserveDrawingBuffer
      }
    } else if (orig instanceof HTMLVideoElement && cloned instanceof HTMLVideoElement) {
      const replacement = document.createElement("canvas");
      const vw = orig.videoWidth || orig.clientWidth || 320;
      const vh = orig.videoHeight || orig.clientHeight || 180;
      replacement.width = Math.max(1, vw);
      replacement.height = Math.max(1, vh);
      replacement.className = cloned.className;
      replacement.setAttribute("style", cloned.getAttribute("style") || "");
      replacement.style.backgroundColor = "#0f1115";
      try {
        const ctx = replacement.getContext("2d");
        if (ctx && orig.readyState >= 2) {
          ctx.drawImage(orig, 0, 0, replacement.width, replacement.height);
        }
      } catch {
        // Ignore tainted video frame
      }
      cloned.replaceWith(replacement);
    } else if (orig instanceof HTMLIFrameElement && cloned instanceof HTMLIFrameElement) {
      const src = cloned.getAttribute("src");
      if (src) {
        const placeholder = document.createElement("div");
        placeholder.className = cloned.className;
        placeholder.setAttribute("style", cloned.getAttribute("style") || "");
        placeholder.style.display = "flex";
        placeholder.style.alignItems = "center";
        placeholder.style.justifyContent = "center";
        placeholder.style.backgroundColor = "rgba(20, 24, 30, 0.9)";
        placeholder.style.color = "rgba(255, 255, 255, 0.72)";
        placeholder.style.fontSize = "13px";
        placeholder.style.fontWeight = "500";
        placeholder.textContent = orig.title || "Embedded app view";
        cloned.replaceWith(placeholder);
      }
    }
  }

  clonedRoot.style.pointerEvents = "none";
  clonedRoot.style.userSelect = "none";
  clonedRoot.setAttribute("aria-hidden", "true");
  clonedRoot.setAttribute("inert", "");
}

export function captureWindowThumbnail(tabId: string): WindowThumbnailSnapshot | null {
  if (typeof document === "undefined" || !tabId) return null;

  const wrapper = document.querySelector<HTMLElement>(`[data-window-id="${tabId}"]`);
  if (!wrapper) return thumbnailCache.get(tabId) ?? null;

  const frameEl = wrapper.querySelector<HTMLElement>(".windows-mica-frame");
  if (!frameEl) return thumbnailCache.get(tabId) ?? null;

  if (frameEl.dataset.windowMinimized === "true") {
    return thumbnailCache.get(tabId) ?? null;
  }

  const width = frameEl.offsetWidth || Math.round(frameEl.getBoundingClientRect().width);
  const height = frameEl.offsetHeight || Math.round(frameEl.getBoundingClientRect().height);
  if (width < 40 || height < 40) {
    return thumbnailCache.get(tabId) ?? null;
  }

  const clonedNode = frameEl.cloneNode(true) as HTMLElement;
  sanitizeClonedTree(frameEl, clonedNode);

  const snapshot: WindowThumbnailSnapshot = {
    tabId,
    node: clonedNode,
    width,
    height,
    capturedAt: Date.now(),
  };
  thumbnailCache.set(tabId, snapshot);
  return snapshot;
}

export function captureAllVisibleWindowThumbnails(tabIds: string[]): void {
  tabIds.forEach((id) => {
    captureWindowThumbnail(id);
  });
}

export function getWindowThumbnail(tabId: string): WindowThumbnailSnapshot | null {
  return thumbnailCache.get(tabId) ?? null;
}

export function deleteWindowThumbnail(tabId: string): void {
  thumbnailCache.delete(tabId);
}

export function clearWindowThumbnails(): void {
  thumbnailCache.clear();
}
