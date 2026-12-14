import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import {
  Check,
  Copy,
  Eraser,
  MoreHorizontal,
  MousePointer2,
  Pointer,
  ScanText,
  Search,
  X,
} from "@/sparkle/components/FluentRegularIcons";
import {
  FLOAT_BAR_BOTTOM_GAP_PX,
  getTaskbarThicknessPx,
  MOBILE_TOP_BAR_HEIGHT_PX,
  REIMAGINED_TOP_BAR_HEIGHT_PX,
  useSettings,
} from "../hooks/useSettings";
import { showAppToast } from "../utils/toast";
import { Fluent3DScreensightIcon } from "./Fluent3DIcons";
import { contextMenuMotionProps, flyoutPanelClassName, flyoutPanelStyle } from "./FlyoutDropdown";

export type ScreensightMode = "fullscreen" | "freeform" | "select";

export interface ScreensightRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface DetectedTextBlock {
  id: string;
  text: string;
  rect: ScreensightRect;
  fontSize?: number;
}

interface ScreensightOverlayProps {
  isOpen: boolean;
  onClose: () => void;
}

const SKIP_TAG_NAMES = new Set([
  "SCRIPT",
  "STYLE",
  "NOSCRIPT",
  "TEMPLATE",
  "SVG",
  "CANVAS",
  "VIDEO",
  "AUDIO",
  "HEAD",
]);

const MAX_COLLECTED_BLOCKS = 2500;

export function rectsIntersect(a: ScreensightRect, b: ScreensightRect): boolean {
  return !(
    a.left + a.width < b.left ||
    b.left + b.width < a.left ||
    a.top + a.height < b.top ||
    b.top + b.height < a.top
  );
}

export function pointInRect(x: number, y: number, rect: ScreensightRect, padding = 0): boolean {
  return (
    x >= rect.left - padding &&
    x <= rect.left + rect.width + padding &&
    y >= rect.top - padding &&
    y <= rect.top + rect.height + padding
  );
}

export function distanceToRect(x: number, y: number, rect: ScreensightRect): number {
  const dx = Math.max(rect.left - x, 0, x - (rect.left + rect.width));
  const dy = Math.max(rect.top - y, 0, y - (rect.top + rect.height));
  return Math.hypot(dx, dy);
}

export function findBlockAtPoint(
  blocks: readonly DetectedTextBlock[],
  x: number,
  y: number,
  maxDistance = 28,
): DetectedTextBlock | null {
  const exactMatches = blocks.filter((block) => pointInRect(x, y, block.rect, 4));
  if (exactMatches.length > 0) {
    return exactMatches.slice().sort((a, b) => {
      const areaA = a.rect.width * a.rect.height;
      const areaB = b.rect.width * b.rect.height;
      return areaA - areaB;
    })[0]!;
  }

  let best: DetectedTextBlock | null = null;
  let bestDist = maxDistance;
  for (const block of blocks) {
    const dist = distanceToRect(x, y, block.rect);
    if (dist <= bestDist) {
      bestDist = dist;
      best = block;
    }
  }
  return best;
}

function isElementVisible(el: HTMLElement, win: Window): boolean {
  if (el.closest('[data-screensight-overlay="true"]')) return false;
  if (el.closest('[aria-hidden="true"]')) return false;
  if (el.closest('[data-window-hidden="true"]')) return false;

  let curr: HTMLElement | null = el;
  while (curr && curr !== el.ownerDocument.body) {
    const style = win.getComputedStyle(curr);
    if (style.display === "none" || style.visibility === "hidden") return false;
    const opacity = Number.parseFloat(style.opacity || "1");
    if (!Number.isNaN(opacity) && opacity <= 0.02) return false;
    curr = curr.parentElement;
  }
  return true;
}

function clipRectToVisibleAncestors(
  rect: ScreensightRect,
  el: HTMLElement,
  win: Window,
): ScreensightRect | null {
  let left = rect.left;
  let top = rect.top;
  let right = rect.left + rect.width;
  let bottom = rect.top + rect.height;

  let curr: HTMLElement | null = el.parentElement;
  while (curr && curr !== el.ownerDocument.body) {
    const style = win.getComputedStyle(curr);
    const clipsX =
      style.overflowX === "hidden" ||
      style.overflowX === "clip" ||
      style.overflowX === "auto" ||
      style.overflowX === "scroll";
    const clipsY =
      style.overflowY === "hidden" ||
      style.overflowY === "clip" ||
      style.overflowY === "auto" ||
      style.overflowY === "scroll";

    if (clipsX || clipsY) {
      const cRect = curr.getBoundingClientRect();
      if (cRect.width > 0 && cRect.height > 0) {
        if (clipsX) {
          left = Math.max(left, cRect.left);
          right = Math.min(right, cRect.right);
        }
        if (clipsY) {
          top = Math.max(top, cRect.top);
          bottom = Math.min(bottom, cRect.bottom);
        }
        if (right - left < 2 || bottom - top < 2) {
          return null;
        }
      }
    }
    curr = curr.parentElement;
  }

  return {
    left,
    top,
    width: right - left,
    height: bottom - top,
  };
}

function resolveRangeRects(range: Range, parentEl: HTMLElement, win: Window): ScreensightRect[] {
  const results: ScreensightRect[] = [];
  const clientRects =
    typeof range.getClientRects === "function" ? Array.from(range.getClientRects()) : [];
  if (clientRects.length > 0) {
    for (const r of clientRects) {
      if (r.width >= 2 && r.height >= 2) {
        const clipped = clipRectToVisibleAncestors(
          { left: r.left, top: r.top, width: r.width, height: r.height },
          parentEl,
          win,
        );
        if (clipped) results.push(clipped);
      }
    }
    if (results.length > 0) return results;
  }

  const rangeRect =
    typeof range.getBoundingClientRect === "function" ? range.getBoundingClientRect() : null;
  if (rangeRect && rangeRect.width >= 2 && rangeRect.height >= 2) {
    const clipped = clipRectToVisibleAncestors(
      {
        left: rangeRect.left,
        top: rangeRect.top,
        width: rangeRect.width,
        height: rangeRect.height,
      },
      parentEl,
      win,
    );
    return clipped ? [clipped] : [];
  }

  const elRect = parentEl.getBoundingClientRect();
  if (clientRects.length === 0 && elRect.width >= 2 && elRect.height >= 2) {
    const clipped = clipRectToVisibleAncestors(
      { left: elRect.left, top: elRect.top, width: elRect.width, height: elRect.height },
      parentEl,
      win,
    );
    return clipped ? [clipped] : [];
  }

  return [];
}

function resolveTextNodeLineRect(
  range: Range,
  parentEl: HTMLElement,
  win: Window,
): ScreensightRect | null {
  const rangeRect =
    typeof range.getBoundingClientRect === "function" ? range.getBoundingClientRect() : null;
  const clientRectsCount =
    typeof range.getClientRects === "function" ? range.getClientRects().length : 0;
  const elRect = parentEl.getBoundingClientRect();

  let rawRect: ScreensightRect | null = null;
  if (rangeRect && rangeRect.width >= 2 && rangeRect.height >= 2) {
    rawRect = {
      left: rangeRect.left,
      top: rangeRect.top,
      width: rangeRect.width,
      height: rangeRect.height,
    };
  } else if (clientRectsCount === 0 && elRect.width >= 2 && elRect.height >= 2) {
    rawRect = {
      left: elRect.left,
      top: elRect.top,
      width: elRect.width,
      height: elRect.height,
    };
  }

  if (!rawRect) return null;
  return clipRectToVisibleAncestors(rawRect, parentEl, win);
}

export function collectScreenTextBlocks(root?: ParentNode, doc?: Document): DetectedTextBlock[] {
  const targetDoc = doc ?? (typeof document !== "undefined" ? document : undefined);
  const targetRoot = root ?? targetDoc?.body;
  if (!targetDoc || !targetRoot) return [];

  const win = targetDoc.defaultView ?? (typeof window !== "undefined" ? window : undefined);
  if (!win) return [];

  const vw = win.innerWidth || 0;
  const vh = win.innerHeight || 0;
  const blocks: DetectedTextBlock[] = [];
  const seenKeys = new Set<string>();

  const pushBlock = (text: string, rect: DOMRect | ScreensightRect, fontSize?: number) => {
    const cleanText = text.replace(/\s+/g, " ").trim();
    if (!cleanText) return;
    if (rect.width < 2 || rect.height < 2) return;
    if (vw > 0 && vh > 0) {
      if (
        rect.left + rect.width < 0 ||
        rect.top + rect.height < 0 ||
        rect.left > vw ||
        rect.top > vh
      ) {
        return;
      }
    }
    const left = Math.round(rect.left);
    const top = Math.round(rect.top);
    const width = Math.round(rect.width);
    const height = Math.round(rect.height);
    const dedupeKey = `${Math.round(left / 4)}:${Math.round(top / 4)}:${cleanText}`;
    if (seenKeys.has(dedupeKey)) return;
    seenKeys.add(dedupeKey);
    blocks.push({
      id: `ss-blk-${blocks.length}-${left}-${top}`,
      text: cleanText,
      rect: { left, top, width, height },
      fontSize,
    });
  };

  const walker = targetDoc.createTreeWalker(
    targetRoot,
    NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT,
  );

  let current = walker.nextNode();
  while (current && blocks.length < MAX_COLLECTED_BLOCKS) {
    if (current.nodeType === Node.ELEMENT_NODE) {
      const el = current as HTMLElement;
      if (
        (el.tagName === "INPUT" || el.tagName === "TEXTAREA") &&
        !el.closest('[data-screensight-overlay="true"]') &&
        isElementVisible(el, win)
      ) {
        const inputEl = el as HTMLInputElement | HTMLTextAreaElement;
        const type = (inputEl.getAttribute("type") || "text").toLowerCase();
        if (type !== "password" && type !== "hidden" && inputEl.value.trim()) {
          const r = el.getBoundingClientRect();
          const clipped = clipRectToVisibleAncestors(
            { left: r.left, top: r.top, width: r.width, height: r.height },
            el,
            win,
          );
          if (clipped) {
            const fontSize = Number.parseFloat(win.getComputedStyle(el).fontSize || "13");
            pushBlock(inputEl.value, clipped, Number.isNaN(fontSize) ? undefined : fontSize);
          }
        }
      }
    } else if (current.nodeType === Node.TEXT_NODE) {
      const textNode = current as Text;
      const parentEl = textNode.parentElement;
      const raw = textNode.textContent?.replace(/\s+/g, " ").trim();
      if (
        parentEl &&
        raw &&
        !SKIP_TAG_NAMES.has(parentEl.tagName) &&
        isElementVisible(parentEl, win)
      ) {
        const range = targetDoc.createRange();
        range.selectNodeContents(textNode);
        const chosenRect = resolveTextNodeLineRect(range, parentEl, win);
        if (chosenRect) {
          const fontSize = Number.parseFloat(win.getComputedStyle(parentEl).fontSize || "13");
          pushBlock(raw, chosenRect, Number.isNaN(fontSize) ? undefined : fontSize);
        }
      }
    }
    current = walker.nextNode();
  }

  return blocks.sort((a, b) => {
    const rowDiff = Math.round(a.rect.top / 8) - Math.round(b.rect.top / 8);
    if (rowDiff !== 0) return rowDiff;
    return a.rect.left - b.rect.left;
  });
}

export function findScreenTextMatches(
  query: string,
  root?: ParentNode,
  doc?: Document,
): DetectedTextBlock[] {
  const cleanQuery = query.trim().toLowerCase();
  if (!cleanQuery) return [];

  const targetDoc = doc ?? (typeof document !== "undefined" ? document : undefined);
  const targetRoot = root ?? targetDoc?.body;
  if (!targetDoc || !targetRoot) return [];

  const win = targetDoc.defaultView ?? (typeof window !== "undefined" ? window : undefined);
  if (!win) return [];

  const vw = win.innerWidth || 0;
  const vh = win.innerHeight || 0;
  const matches: DetectedTextBlock[] = [];
  const seenKeys = new Set<string>();

  const pushMatch = (text: string, rect: ScreensightRect, fontSize?: number) => {
    const trimmed = text.replace(/\s+/g, " ").trim();
    if (!trimmed) return;
    if (rect.width < 2 || rect.height < 2) return;
    if (vw > 0 && vh > 0) {
      if (
        rect.left + rect.width < 0 ||
        rect.top + rect.height < 0 ||
        rect.left > vw ||
        rect.top > vh
      ) {
        return;
      }
    }
    const left = Math.round(rect.left);
    const top = Math.round(rect.top);
    const width = Math.round(rect.width);
    const height = Math.round(rect.height);
    const key = `${Math.round(left / 3)}:${Math.round(top / 3)}:${trimmed.toLowerCase()}`;
    if (seenKeys.has(key)) return;
    seenKeys.add(key);
    matches.push({
      id: `ss-match-${matches.length}-${left}-${top}`,
      text: trimmed,
      rect: { left, top, width, height },
      fontSize,
    });
  };

  const walker = targetDoc.createTreeWalker(
    targetRoot,
    NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT,
  );

  let current = walker.nextNode();
  while (current && matches.length < MAX_COLLECTED_BLOCKS) {
    if (current.nodeType === Node.ELEMENT_NODE) {
      const el = current as HTMLElement;
      if (
        (el.tagName === "INPUT" || el.tagName === "TEXTAREA") &&
        !el.closest('[data-screensight-overlay="true"]') &&
        isElementVisible(el, win)
      ) {
        const inputEl = el as HTMLInputElement | HTMLTextAreaElement;
        const type = (inputEl.getAttribute("type") || "text").toLowerCase();
        if (
          type !== "password" &&
          type !== "hidden" &&
          inputEl.value.toLowerCase().includes(cleanQuery)
        ) {
          const r = el.getBoundingClientRect();
          const clipped = clipRectToVisibleAncestors(
            { left: r.left, top: r.top, width: r.width, height: r.height },
            el,
            win,
          );
          if (clipped) {
            const fontSize = Number.parseFloat(win.getComputedStyle(el).fontSize || "13");
            pushMatch(inputEl.value, clipped, Number.isNaN(fontSize) ? undefined : fontSize);
          }
        }
      }
    } else if (current.nodeType === Node.TEXT_NODE) {
      const textNode = current as Text;
      const parentEl = textNode.parentElement;
      const rawText = textNode.textContent ?? "";
      const lowerText = rawText.toLowerCase();
      if (
        parentEl &&
        rawText.trim() &&
        !SKIP_TAG_NAMES.has(parentEl.tagName) &&
        lowerText.includes(cleanQuery) &&
        isElementVisible(parentEl, win)
      ) {
        const fontSize = Number.parseFloat(win.getComputedStyle(parentEl).fontSize || "13");
        let searchFrom = 0;
        while (searchFrom <= lowerText.length - cleanQuery.length) {
          const idx = lowerText.indexOf(cleanQuery, searchFrom);
          if (idx === -1) break;
          const matchSlice = rawText.slice(idx, idx + cleanQuery.length);
          const range = targetDoc.createRange();
          range.setStart(textNode, idx);
          range.setEnd(textNode, idx + cleanQuery.length);
          const rects = resolveRangeRects(range, parentEl, win);
          for (const rect of rects) {
            pushMatch(matchSlice, rect, Number.isNaN(fontSize) ? undefined : fontSize);
          }
          searchFrom = idx + Math.max(1, cleanQuery.length);
        }
      }
    }
    current = walker.nextNode();
  }

  return matches.sort((a, b) => {
    const rowDiff = Math.round(a.rect.top / 8) - Math.round(b.rect.top / 8);
    if (rowDiff !== 0) return rowDiff;
    return a.rect.left - b.rect.left;
  });
}

const MODE_OPTIONS: ReadonlyArray<{
  id: ScreensightMode;
  label: string;
  description: string;
}> = [
  {
    id: "fullscreen",
    label: "Full-screen detection",
    description: "Detect everything on screen",
  },
  {
    id: "freeform",
    label: "Freeform detection",
    description: "Drag an area to detect",
  },
  {
    id: "select",
    label: "Select to detect",
    description: "Select and click a position to detect",
  },
];

export const ScreensightOverlay: React.FC<ScreensightOverlayProps> = ({ isOpen, onClose }) => {
  const { settings } = useSettings();
  const isLight = settings.theme === "light";
  const reduceMotion = Boolean(settings.reduceAllMotion);
  const isMobileMode = Boolean(settings.windowsMode && settings.mobileMode);
  const isReimaginedDockbar = Boolean(
    settings.windowsMode && !isMobileMode && settings.reimaginedDockbar !== false,
  );
  const taskbarLocation = isMobileMode ? "bottom" : settings.taskbarLocation || "bottom";
  const isTaskbarFloating = Boolean(settings.floatBar);
  const menuBarHeight = isMobileMode
    ? MOBILE_TOP_BAR_HEIGHT_PX
    : isReimaginedDockbar && !settings.autoHideMenuBar
      ? REIMAGINED_TOP_BAR_HEIGHT_PX
      : 0;
  const topDockHeight =
    !isMobileMode && settings.windowsMode && taskbarLocation === "top" && !settings.autoHideTaskDock
      ? getTaskbarThicknessPx(settings.taskbarScale, isTaskbarFloating, "top") +
        (isTaskbarFloating ? FLOAT_BAR_BOTTOM_GAP_PX : 0)
      : 0;
  const toolbarTopOffset =
    menuBarHeight + topDockHeight > 0 ? menuBarHeight + topDockHeight + 10 : 14;

  const [mode, setMode] = useState<ScreensightMode>("fullscreen");
  const [blocks, setBlocks] = useState<DetectedTextBlock[]>([]);
  const [searchMatches, setSearchMatches] = useState<DetectedTextBlock[]>([]);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());
  const [searchQuery, setSearchQuery] = useState("");
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  // Freeform marquee state
  const dragStartRef = useRef<{ x: number; y: number } | null>(null);
  const [dragRect, setDragRect] = useState<ScreensightRect | null>(null);
  const [capturedAreaRect, setCapturedAreaRect] = useState<ScreensightRect | null>(null);

  // Select-to-detect click pulse indicator
  const [clickPulse, setClickPulse] = useState<{ x: number; y: number; key: number } | null>(null);

  const menuContainerRef = useRef<HTMLDivElement>(null);
  const menuPanelRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [menuPos, setMenuPos] = useState<{ top: number; right: number }>({ top: 68, right: 24 });

  const updateMenuPosition = useCallback(() => {
    const anchor = menuContainerRef.current;
    if (!anchor || typeof window === "undefined") return;
    const rect = anchor.getBoundingClientRect();
    if (rect.width === 0 && rect.height === 0) return;
    const vw = window.innerWidth || 1280;
    const right = Math.max(8, Math.min(vw - rect.right, vw - 280));
    const top = Math.max(8, rect.bottom + 8);
    setMenuPos({ top, right });
  }, []);

  useLayoutEffect(() => {
    if (!isMenuOpen) return;
    updateMenuPosition();
    window.addEventListener("resize", updateMenuPosition);
    return () => window.removeEventListener("resize", updateMenuPosition);
  }, [isMenuOpen, updateMenuPosition]);

  const runFullScan = useCallback(() => {
    const collected = collectScreenTextBlocks();
    setBlocks(collected);
  }, []);

  // Initialize detection whenever Screensight opens (plus post-Start-Menu settle rescan)
  useEffect(() => {
    if (!isOpen) {
      setIsMenuOpen(false);
      setSearchQuery("");
      setSearchMatches([]);
      setSelectedIds(new Set());
      setDragRect(null);
      setCapturedAreaRect(null);
      dragStartRef.current = null;
      return;
    }

    setMode("fullscreen");
    setSelectedIds(new Set());
    setCapturedAreaRect(null);
    setDragRect(null);

    const frameId = window.requestAnimationFrame(() => {
      runFullScan();
    });
    const settleTimer = window.setTimeout(() => {
      runFullScan();
    }, 320);
    return () => {
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(settleTimer);
    };
  }, [isOpen, runFullScan]);

  // Keep full-screen scan synced on resize when in fullscreen mode
  useEffect(() => {
    if (!isOpen || mode !== "fullscreen") return;
    const handleResize = () => runFullScan();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, [isOpen, mode, runFullScan]);

  const normalizedQuery = searchQuery.trim().toLowerCase();

  // Live "Find on screen": freshly scan DOM text nodes and compute exact word/phrase match outlines
  useEffect(() => {
    if (!isOpen) return;
    if (!normalizedQuery) {
      setSearchMatches([]);
      return;
    }
    const matches = findScreenTextMatches(normalizedQuery);
    setSearchMatches(matches);
  }, [isOpen, normalizedQuery]);

  // Close ... menu when clicking outside
  useEffect(() => {
    if (!isMenuOpen) return;
    const handlePointerDown = (e: PointerEvent) => {
      const target = e.target as Node | null;
      if (menuContainerRef.current?.contains(target) || menuPanelRef.current?.contains(target)) {
        return;
      }
      setIsMenuOpen(false);
    };
    document.addEventListener("pointerdown", handlePointerDown);
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, [isMenuOpen]);

  const visibleBlocks = useMemo(() => {
    if (normalizedQuery) return searchMatches;
    return blocks;
  }, [blocks, normalizedQuery, searchMatches]);

  const copyBlocks = useCallback(
    async (explicitBlocks?: DetectedTextBlock[]) => {
      const sourceBlocks =
        explicitBlocks ??
        (selectedIds.size > 0 ? visibleBlocks.filter((b) => selectedIds.has(b.id)) : visibleBlocks);

      if (sourceBlocks.length === 0) {
        showAppToast("No detected text selected to copy.", {
          appName: "Screensight",
          source: "search",
        });
        return;
      }

      const textToCopy = sourceBlocks.map((b) => b.text).join("\n");
      try {
        if (navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText(textToCopy);
        }
      } catch {
        // Clipboard permission might be restricted in headless contexts; toast still confirms action
      }
      showAppToast(
        `Copied ${sourceBlocks.length} text ${sourceBlocks.length === 1 ? "block" : "blocks"}`,
        {
          appName: "Screensight",
          source: "search",
        },
      );
    },
    [selectedIds, visibleBlocks],
  );

  const handleClearSelection = useCallback(() => {
    setSelectedIds(new Set());
    setSearchQuery("");
    setSearchMatches([]);
    setDragRect(null);
    setCapturedAreaRect(null);
    if (mode !== "fullscreen") {
      setBlocks([]);
    }
    setIsMenuOpen(false);
  }, [mode]);

  const handleSelectMode = useCallback(
    (nextMode: ScreensightMode) => {
      setMode(nextMode);
      setIsMenuOpen(false);
      setSelectedIds(new Set());
      setDragRect(null);
      setCapturedAreaRect(null);
      setClickPulse(null);
      if (nextMode === "fullscreen") {
        runFullScan();
      } else {
        setBlocks([]);
      }
    },
    [runFullScan],
  );

  // Keyboard shortcuts: Esc and Ctrl+C
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        if (isMenuOpen) {
          setIsMenuOpen(false);
          return;
        }
        if (selectedIds.size > 0 || searchQuery || dragRect || capturedAreaRect) {
          handleClearSelection();
          return;
        }
        onClose();
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "c") {
        const active = document.activeElement;
        const isTypingInSearch = active === searchInputRef.current && Boolean(searchQuery);
        if (isTypingInSearch) return;
        const nativeSelection = window.getSelection()?.toString();
        if (nativeSelection) return;
        if (selectedIds.size > 0 || visibleBlocks.length > 0) {
          e.preventDefault();
          void copyBlocks();
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    isOpen,
    isMenuOpen,
    selectedIds.size,
    searchQuery,
    dragRect,
    capturedAreaRect,
    visibleBlocks.length,
    handleClearSelection,
    onClose,
    copyBlocks,
  ]);

  const toggleBlockSelection = (blockId: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(blockId)) {
        next.delete(blockId);
      } else {
        next.add(blockId);
      }
      return next;
    });
  };

  // Freeform drag handlers
  const handleFreeformPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || mode !== "freeform") return;
    if (isMenuOpen) {
      setIsMenuOpen(false);
      return;
    }
    e.currentTarget.setPointerCapture?.(e.pointerId);
    dragStartRef.current = { x: e.clientX, y: e.clientY };
    setDragRect({ left: e.clientX, top: e.clientY, width: 0, height: 0 });
  };

  const handleFreeformPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (mode !== "freeform" || !dragStartRef.current) return;
    const start = dragStartRef.current;
    const left = Math.min(start.x, e.clientX);
    const top = Math.min(start.y, e.clientY);
    const width = Math.abs(e.clientX - start.x);
    const height = Math.abs(e.clientY - start.y);
    setDragRect({ left, top, width, height });
  };

  const handleFreeformPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (mode !== "freeform" || !dragStartRef.current) return;
    const start = dragStartRef.current;
    dragStartRef.current = null;
    e.currentTarget.releasePointerCapture?.(e.pointerId);

    const rect: ScreensightRect = {
      left: Math.min(start.x, e.clientX),
      top: Math.min(start.y, e.clientY),
      width: Math.abs(e.clientX - start.x),
      height: Math.abs(e.clientY - start.y),
    };
    setDragRect(null);

    if (rect.width < 6 || rect.height < 6) {
      return;
    }

    const allBlocks = collectScreenTextBlocks();
    const matched = allBlocks.filter((b) => rectsIntersect(b.rect, rect));
    setCapturedAreaRect(rect);
    setBlocks(matched);
    setSelectedIds(new Set(matched.map((b) => b.id)));
  };

  // Select-to-detect click handler
  const handleSelectPositionClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (mode !== "select") return;
    if (isMenuOpen) {
      setIsMenuOpen(false);
      return;
    }
    const { clientX, clientY } = e;
    setClickPulse({ x: clientX, y: clientY, key: Date.now() });

    const allBlocks = collectScreenTextBlocks();
    const hit = findBlockAtPoint(allBlocks, clientX, clientY, 28);
    if (!hit) {
      showAppToast("No text found at that position", {
        appName: "Screensight",
        source: "search",
      });
      return;
    }

    setBlocks((prev) => {
      const exists = prev.some(
        (b) =>
          b.id === hit.id ||
          (b.text === hit.text && b.rect.left === hit.rect.left && b.rect.top === hit.rect.top),
      );
      if (exists) return prev;
      return [...prev, hit];
    });
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(hit.id)) {
        next.delete(hit.id);
      } else {
        next.add(hit.id);
      }
      return next;
    });
  };

  if (typeof document === "undefined") return null;

  const ActiveModeIcon =
    mode === "fullscreen" ? ScanText : mode === "freeform" ? MousePointer2 : Pointer;
  const activeModeMeta = MODE_OPTIONS.find((m) => m.id === mode) ?? MODE_OPTIONS[0]!;
  const hasCopyableText =
    selectedIds.size > 0
      ? visibleBlocks.some((b) => selectedIds.has(b.id))
      : visibleBlocks.length > 0;

  // Match WindowsTaskbar top-edge slide animation curve & offset
  const toolbarTransition = reduceMotion
    ? { duration: 0 }
    : { duration: 0.48, ease: [0.22, 1, 0.36, 1] as const };

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <div
          key="screensight-root"
          data-screensight-overlay="true"
          aria-label="Screensight"
          className="fixed inset-0 pointer-events-none z-[2147483580] select-none"
        >
          {/* Capture layer for Freeform and Select modes */}
          {mode === "freeform" && (
            <div
              role="region"
              aria-label="Freeform detection capture area"
              onPointerDown={handleFreeformPointerDown}
              onPointerMove={handleFreeformPointerMove}
              onPointerUp={handleFreeformPointerUp}
              onPointerCancel={() => {
                dragStartRef.current = null;
                setDragRect(null);
              }}
              className="fixed inset-0 pointer-events-auto cursor-crosshair bg-transparent"
            />
          )}

          {mode === "select" && (
            <div
              role="region"
              aria-label="Select to detect capture area"
              onClick={handleSelectPositionClick}
              className="fixed inset-0 pointer-events-auto cursor-pointer bg-transparent"
            />
          )}

          {/* Subtle screen rim glow in Full-screen mode */}
          {mode === "fullscreen" && (
            <motion.div
              aria-hidden="true"
              initial={reduceMotion ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={reduceMotion ? undefined : { opacity: 0 }}
              transition={{ duration: reduceMotion ? 0 : 0.28 }}
              className="fixed inset-0 pointer-events-none"
              style={{
                boxShadow: isLight
                  ? "inset 0 0 0 2px rgba(0, 120, 212, 0.22), inset 0 0 42px rgba(56, 189, 248, 0.08)"
                  : "inset 0 0 0 2px rgba(96, 205, 255, 0.24), inset 0 0 46px rgba(56, 189, 248, 0.1)",
              }}
            />
          )}

          {/* Active freeform drag marquee */}
          {dragRect && dragRect.width >= 2 && dragRect.height >= 2 && (
            <div
              aria-hidden="true"
              className="fixed pointer-events-none rounded-[6px] border-[1.5px] border-[#0078d4] dark:border-[#60cdff] bg-[#0078d4]/[0.08] dark:bg-[#60cdff]/[0.1]"
              style={{
                left: dragRect.left,
                top: dragRect.top,
                width: dragRect.width,
                height: dragRect.height,
              }}
            />
          )}

          {/* Captured freeform area frame */}
          {mode === "freeform" && capturedAreaRect && !dragRect && (
            <div
              aria-hidden="true"
              className="fixed pointer-events-none rounded-[8px] border border-dashed border-[#0078d4]/70 dark:border-[#60cdff]/70 bg-transparent"
              style={{
                left: capturedAreaRect.left,
                top: capturedAreaRect.top,
                width: capturedAreaRect.width,
                height: capturedAreaRect.height,
              }}
            />
          )}

          {/* Select-to-detect click pulse */}
          <AnimatePresence>
            {clickPulse && mode === "select" && (
              <motion.span
                key={clickPulse.key}
                aria-hidden="true"
                initial={reduceMotion ? { opacity: 0.7, scale: 1 } : { opacity: 0.9, scale: 0.4 }}
                animate={{ opacity: 0, scale: 1.9 }}
                exit={{ opacity: 0 }}
                transition={{ duration: reduceMotion ? 0 : 0.45, ease: [0.16, 1, 0.3, 1] }}
                onAnimationComplete={() => setClickPulse(null)}
                className="fixed pointer-events-none w-8 h-8 -ml-4 -mt-4 rounded-full border-2 border-[#0078d4] dark:border-[#60cdff]"
                style={{ left: clickPulse.x, top: clickPulse.y }}
              />
            )}
          </AnimatePresence>

          {/* Detected on-screen text block highlights (outline-only, transparent fill so text stays clear) */}
          <div className="fixed inset-0 pointer-events-none z-[2147483590]">
            {visibleBlocks.map((block) => {
              const isSelected = selectedIds.has(block.id);
              const isSearchMatch = Boolean(normalizedQuery);
              return (
                <button
                  key={block.id}
                  type="button"
                  data-testid="screensight-text-block"
                  title={block.text}
                  aria-pressed={isSelected}
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleBlockSelection(block.id);
                  }}
                  onDoubleClick={(e) => {
                    e.stopPropagation();
                    void copyBlocks([block]);
                  }}
                  style={{
                    left: Math.max(0, block.rect.left - 3),
                    top: Math.max(0, block.rect.top - 2),
                    width: block.rect.width + 6,
                    height: block.rect.height + 4,
                  }}
                  className={`fixed pointer-events-auto rounded-[5px] bg-transparent transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0078d4] dark:focus-visible:ring-[#60cdff] ${
                    isSelected && isSearchMatch
                      ? "border-2 border-[#0078d4] dark:border-[#60cdff] ring-2 ring-amber-400/75"
                      : isSelected
                        ? "border-2 border-[#0078d4] dark:border-[#60cdff]"
                        : isSearchMatch
                          ? "border-2 border-amber-500 dark:border-amber-300 hover:border-amber-400"
                          : "border border-[#0078d4]/45 dark:border-[#60cdff]/45 hover:border-[#0078d4] dark:hover:border-[#60cdff]"
                  }`}
                >
                  <span className="sr-only">{block.text}</span>
                </button>
              );
            })}
          </div>

          {/* Top-Center WinUI 3 Floating Pill Toolbar with Taskbar-matched slide animation */}
          <motion.div
            initial={reduceMotion ? false : { y: -88, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={reduceMotion ? undefined : { y: -88, opacity: 0 }}
            transition={toolbarTransition}
            style={{ top: `${toolbarTopOffset}px` }}
            className="fixed left-1/2 -translate-x-1/2 z-[2147483610] pointer-events-auto flex flex-col items-center gap-2"
          >
            <div
              id="screensight-toolbar"
              className={`relative h-[46px] px-2 rounded-full flex items-center gap-1.5 border transition-colors ${
                isLight
                  ? "bg-[#fcfcfe]/[0.68] border-black/[0.08] text-[#111827] shadow-[0_10px_32px_rgba(15,23,42,0.16)]"
                  : "bg-[#222226]/[0.68] border-white/[0.12] text-white shadow-[0_12px_36px_rgba(0,0,0,0.48)]"
              }`}
              style={{
                backgroundColor: isLight ? "rgba(252, 252, 254, 0.68)" : "rgba(34, 34, 38, 0.68)",
                backdropFilter: "blur(40px) saturate(180%)",
                WebkitBackdropFilter: "blur(40px) saturate(180%)",
              }}
            >
              {/* Left Screensight App Badge with subtle Fluent accent halo */}
              <button
                type="button"
                onClick={() => {
                  if (mode === "fullscreen") {
                    runFullScan();
                  } else {
                    handleSelectMode("fullscreen");
                  }
                }}
                title="Screensight — Rescan screen"
                aria-label="Screensight scan screen"
                className="relative w-8 h-8 rounded-full flex items-center justify-center hover:bg-black/[0.05] dark:hover:bg-white/[0.08] transition-colors cursor-pointer shrink-0"
              >
                <span
                  aria-hidden="true"
                  className="absolute inset-0 rounded-full bg-gradient-to-tr from-[#38bdf8]/40 via-[#818cf8]/30 to-[#f472b6]/30 blur-[6px] pointer-events-none"
                />
                <Fluent3DScreensightIcon className="relative w-[22px] h-[22px]" />
              </button>

              {/* Find on screen box (#E1E1E1 100% opacity in light mode, 10% white in dark mode) with backgroundless & underline-free input/placeholder */}
              <div
                id="screensight-find-box"
                style={{
                  backgroundColor: isLight ? "#E1E1E1" : "rgba(255, 255, 255, 0.1)",
                  backgroundImage: "none",
                  opacity: 1,
                  backdropFilter: "none",
                  WebkitBackdropFilter: "none",
                }}
                className={`h-8 px-2.5 rounded-full flex items-center gap-2 w-[195px] sm:w-[240px] border-0 outline-none shadow-none ring-0 ${
                  isLight ? "bg-[#E1E1E1]" : "bg-white/10"
                }`}
              >
                <Search
                  className={`w-3.5 h-3.5 shrink-0 ${
                    isLight ? "text-neutral-600" : "text-neutral-300"
                  }`}
                />
                <input
                  id="screensight-find-input"
                  ref={searchInputRef}
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key !== "Escape") {
                      e.stopPropagation();
                    }
                  }}
                  placeholder="Find on screen"
                  aria-label="Find on screen"
                  style={{
                    backgroundColor: "transparent",
                    backgroundImage: "none",
                    border: "none",
                    outline: "none",
                    boxShadow: "none",
                    textDecoration: "none",
                  }}
                  className={`w-full bg-transparent border-0 outline-none ring-0 shadow-none no-underline select-text text-[13px] ${
                    isLight
                      ? "text-[#111827] placeholder:text-neutral-600"
                      : "text-white placeholder:text-neutral-400"
                  }`}
                />
                {searchQuery && (
                  <span className="text-[11px] tabular-nums text-neutral-500 dark:text-neutral-400 shrink-0">
                    {visibleBlocks.length}
                  </span>
                )}
                {searchQuery && (
                  <button
                    type="button"
                    aria-label="Clear search"
                    onClick={() => setSearchQuery("")}
                    className="w-4 h-4 rounded-full flex items-center justify-center hover:bg-black/10 dark:hover:bg-white/15 cursor-pointer shrink-0"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>

              {/* Active Detection Mode Quick Button */}
              <button
                type="button"
                onClick={() => setIsMenuOpen((prev) => !prev)}
                title={`${activeModeMeta.label} (${activeModeMeta.description})`}
                aria-label={`Active mode: ${activeModeMeta.label}`}
                className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
                  isLight
                    ? "hover:bg-black/[0.06] text-[#005fb8]"
                    : "hover:bg-white/[0.09] text-[#60cdff]"
                }`}
              >
                <ActiveModeIcon className="w-4 h-4" />
              </button>

              {/* 3-dot More Menu Button (...) synced with OS WindowsContextMenu */}
              <div ref={menuContainerRef} className="relative flex items-center shrink-0">
                <button
                  type="button"
                  aria-label="More detection options"
                  aria-haspopup="menu"
                  aria-expanded={isMenuOpen}
                  onClick={() => setIsMenuOpen((prev) => !prev)}
                  className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                    isMenuOpen
                      ? "bg-black/[0.08] dark:bg-white/[0.12]"
                      : "hover:bg-black/[0.06] dark:hover:bg-white/[0.09]"
                  }`}
                >
                  <MoreHorizontal className="w-4 h-4" />
                </button>
              </div>

              <span
                aria-hidden="true"
                className="w-px h-5 bg-black/[0.08] dark:bg-white/[0.1] mx-0.5 shrink-0"
              />

              {/* Close Screensight pill button */}
              <button
                type="button"
                aria-label="Close Screensight"
                onClick={onClose}
                className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-black/[0.06] dark:hover:bg-white/[0.1] transition-colors cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </motion.div>

          {/* Portaled 3-dot More Menu outside the toolbar pill so backdrop-filter blurs desktop/windows */}
          <AnimatePresence>
            {isMenuOpen && (
              <div
                ref={menuPanelRef}
                data-windows-context-menu="true"
                style={{
                  position: "fixed",
                  top: menuPos.top,
                  right: menuPos.right,
                  zIndex: 2147483625,
                }}
                className="fluent-context-menu-wrapper pointer-events-auto"
              >
                <motion.div
                  role="menu"
                  aria-label="Screensight options"
                  {...(reduceMotion || settings.animateContextualMenus === false
                    ? {
                        initial: { opacity: 1 },
                        animate: { opacity: 1 },
                        exit: { opacity: 0, transition: { duration: 0 } },
                      }
                    : contextMenuMotionProps)}
                  className={`w-[272px] p-1.5 ${flyoutPanelClassName} fluent-context-menu shadow-none`}
                  style={flyoutPanelStyle}
                >
                  <div className="w-full flex flex-col space-y-0.5">
                    {MODE_OPTIONS.map((option) => {
                      const isActive = mode === option.id;
                      const Icon =
                        option.id === "fullscreen"
                          ? ScanText
                          : option.id === "freeform"
                            ? MousePointer2
                            : Pointer;

                      return (
                        <button
                          key={option.id}
                          type="button"
                          role="menuitemradio"
                          aria-checked={isActive}
                          data-winui-dropdown-item={isActive ? "true" : undefined}
                          data-selected={isActive ? "true" : undefined}
                          onClick={() => handleSelectMode(option.id)}
                          className={`w-full min-h-[36px] px-3 py-1.5 rounded-[6px] flex items-center gap-3 text-[13px] font-medium text-left outline-none transition-colors cursor-pointer hover:bg-black/[0.05] dark:hover:bg-white/[0.08] focus-visible:bg-black/[0.05] dark:focus-visible:bg-white/[0.08] active:bg-black/[0.08] dark:active:bg-white/[0.12] ${
                            isActive ? "bg-black/[0.04] dark:bg-white/[0.07]" : ""
                          }`}
                        >
                          <span className="w-5 h-5 shrink-0 flex items-center justify-center text-black dark:text-white [&_svg]:w-5 [&_svg]:h-5">
                            <Icon className="w-5 h-5" />
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="truncate leading-tight">{option.label}</div>
                            <div className="text-[11px] font-normal text-neutral-500 dark:text-neutral-400 truncate leading-tight mt-0.5">
                              {option.description}
                            </div>
                          </div>
                          {isActive && (
                            <Check className="w-4 h-4 shrink-0 text-[#005fb8] dark:text-[#4cc2ff] winui-classic-check" />
                          )}
                        </button>
                      );
                    })}

                    <div role="separator" className="h-px bg-black/10 dark:bg-white/10 my-1 mx-1" />

                    <button
                      type="button"
                      role="menuitem"
                      disabled={!hasCopyableText}
                      onClick={() => {
                        void copyBlocks();
                        setIsMenuOpen(false);
                      }}
                      className={`w-full h-[36px] px-3 rounded-[6px] flex items-center gap-3 text-[13px] font-medium text-left outline-none transition-colors ${
                        hasCopyableText
                          ? "cursor-pointer hover:bg-black/[0.05] dark:hover:bg-white/[0.08] focus-visible:bg-black/[0.05] dark:focus-visible:bg-white/[0.08] active:bg-black/[0.08] dark:active:bg-white/[0.12]"
                          : "opacity-45 cursor-not-allowed text-neutral-500 dark:text-neutral-400"
                      }`}
                    >
                      <span className="w-5 h-5 shrink-0 flex items-center justify-center text-black dark:text-white">
                        <Copy className="w-5 h-5" />
                      </span>
                      <span className="truncate flex-1">Copy</span>
                      {selectedIds.size > 0 && (
                        <span className="text-[11px] font-normal tabular-nums text-neutral-500 dark:text-neutral-400">
                          {selectedIds.size}
                        </span>
                      )}
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      onClick={handleClearSelection}
                      className="w-full h-[36px] px-3 rounded-[6px] flex items-center gap-3 text-[13px] font-medium text-left outline-none transition-colors cursor-pointer hover:bg-black/[0.05] dark:hover:bg-white/[0.08] focus-visible:bg-black/[0.05] dark:focus-visible:bg-white/[0.08] active:bg-black/[0.08] dark:active:bg-white/[0.12]"
                    >
                      <span className="w-5 h-5 shrink-0 flex items-center justify-center text-black dark:text-white">
                        <Eraser className="w-5 h-5" />
                      </span>
                      <span className="truncate flex-1">Clear selection</span>
                    </button>
                  </div>
                </motion.div>
              </div>
            )}
          </AnimatePresence>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
};
