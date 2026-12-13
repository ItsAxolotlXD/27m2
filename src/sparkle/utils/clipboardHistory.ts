// In-app clipboard history manager for Waves Community
export interface ClipboardItem {
  id: string;
  text: string;
  timestamp: number;
  pinned?: boolean;
}

const STORAGE_KEY = "waves_clipboard_history";
const MAX_ITEMS = 30;

const persistClipboardItems = (items: ClipboardItem[]) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    window.dispatchEvent(new CustomEvent("waves_clipboard_updated"));
  } catch {}
};

export const getClipboardHistory = (): ClipboardItem[] => {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed
        .filter((item) => item && typeof item.text === "string" && item.text.trim().length > 0)
        .map((item) => ({
          id: String(item.id || `${item.timestamp || Date.now()}`),
          text: item.text,
          timestamp: Number(item.timestamp) || Date.now(),
          pinned: Boolean(item.pinned),
        }));
    }
  } catch {}
  return [];
};

export const addClipboardItem = (text: string): ClipboardItem[] => {
  if (!text || !text.trim()) return getClipboardHistory();
  const trimmed = text.trim();
  const current = getClipboardHistory();

  const existing = current.find((item) => item.text === trimmed);
  const filtered = current.filter((item) => item.text !== trimmed);
  const newItem: ClipboardItem = {
    id: existing?.id || `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    text: trimmed,
    timestamp: Date.now(),
    pinned: Boolean(existing?.pinned),
  };

  const merged = [newItem, ...filtered];
  const pinnedItems = merged.filter((item) => item.pinned);
  const unpinnedLimit = Math.max(0, MAX_ITEMS - pinnedItems.length);
  const unpinnedItems = merged.filter((item) => !item.pinned).slice(0, unpinnedLimit);
  const updated = [...pinnedItems, ...unpinnedItems].sort((a, b) => {
    if (Boolean(a.pinned) !== Boolean(b.pinned)) return a.pinned ? -1 : 1;
    return b.timestamp - a.timestamp;
  });

  persistClipboardItems(updated);
  return updated;
};

export const togglePinClipboardItem = (id: string): ClipboardItem[] => {
  const current = getClipboardHistory();
  const updated = current.map((item) =>
    item.id === id ? { ...item, pinned: !item.pinned } : item,
  );
  persistClipboardItems(updated);
  return updated;
};

export const removeClipboardItem = (id: string): ClipboardItem[] => {
  const current = getClipboardHistory();
  const updated = current.filter((item) => item.id !== id);
  persistClipboardItems(updated);
  return updated;
};

export const clearClipboardHistory = (includePinned = false): ClipboardItem[] => {
  const current = getClipboardHistory();
  const remaining = includePinned ? [] : current.filter((item) => Boolean(item.pinned));
  if (remaining.length === 0) {
    try {
      localStorage.removeItem(STORAGE_KEY);
      window.dispatchEvent(new CustomEvent("waves_clipboard_updated"));
    } catch {}
    return [];
  }
  persistClipboardItems(remaining);
  return remaining;
};

// Global listener to capture copy & cut events inside the application
if (typeof window !== "undefined") {
  const captureSelection = () => {
    try {
      setTimeout(() => {
        const selectedText = window.getSelection()?.toString();
        if (selectedText && selectedText.trim().length > 0) {
          addClipboardItem(selectedText);
        }
      }, 30);
    } catch {}
  };
  document.addEventListener("copy", captureSelection);
  document.addEventListener("cut", captureSelection);
}
