import { useCallback, useEffect, useState } from "react";

export const DREAMSCENE_WALLPAPER_ID = "dreamscene-video";
export const DREAMSCENE_MAX_DURATION_SEC = 60;
export const DREAMSCENE_META_STORAGE_KEY = "sodium_dreamscene_meta_v1";
export const DREAMSCENE_UPDATED_EVENT = "sparkle:dreamscene-updated";

const DREAMSCENE_DB_NAME = "sodium_dreamscene_db";
const DREAMSCENE_STORE_NAME = "videos";
const DREAMSCENE_ACTIVE_KEY = "active";

export interface DreamSceneMetadata {
  name: string;
  durationSec: number;
  mimeType: string;
  sizeBytes: number;
  updatedAt: number;
}

export interface DreamSceneRecord extends DreamSceneMetadata {
  blob: Blob;
  objectUrl: string;
}

interface StoredDreamSceneEntry extends DreamSceneMetadata {
  blob: Blob;
}

let cachedRecord: DreamSceneRecord | null = null;
let loadPromise: Promise<DreamSceneRecord | null> | null = null;

function dispatchDreamSceneUpdated() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(DREAMSCENE_UPDATED_EVENT));
  }
}

function cleanVideoDisplayName(rawName: string): string {
  return (
    rawName
      .trim()
      .replace(/\.(mp4|webm|mov|m4v|ogv|ogg|mkv)$/i, "")
      .trim() || "DreamScene Video"
  );
}

export function formatDreamSceneDuration(durationSec: number): string {
  const safe = Math.max(0, Math.round(Number.isFinite(durationSec) ? durationSec : 0));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${String(secs).padStart(2, "0")}`;
}

export function readDreamSceneMetadata(): DreamSceneMetadata | null {
  if (cachedRecord) {
    return {
      name: cachedRecord.name,
      durationSec: cachedRecord.durationSec,
      mimeType: cachedRecord.mimeType,
      sizeBytes: cachedRecord.sizeBytes,
      updatedAt: cachedRecord.updatedAt,
    };
  }
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(DREAMSCENE_META_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<DreamSceneMetadata>;
    if (typeof parsed.name === "string" && typeof parsed.durationSec === "number") {
      return {
        name: parsed.name,
        durationSec: parsed.durationSec,
        mimeType: typeof parsed.mimeType === "string" ? parsed.mimeType : "video/mp4",
        sizeBytes: typeof parsed.sizeBytes === "number" ? parsed.sizeBytes : 0,
        updatedAt: typeof parsed.updatedAt === "number" ? parsed.updatedAt : Date.now(),
      };
    }
  } catch {
    // ignore storage errors
  }
  return null;
}

export function hasDreamSceneVideo(): boolean {
  return Boolean(cachedRecord || readDreamSceneMetadata());
}

function openDreamSceneDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === "undefined") return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(DREAMSCENE_DB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(DREAMSCENE_STORE_NAME)) {
          db.createObjectStore(DREAMSCENE_STORE_NAME);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

function createManagedObjectUrl(blob: Blob): string {
  if (typeof URL !== "undefined" && typeof URL.createObjectURL === "function") {
    return URL.createObjectURL(blob);
  }
  return "";
}

function revokeManagedObjectUrl(url: string) {
  if (url && typeof URL !== "undefined" && typeof URL.revokeObjectURL === "function") {
    try {
      URL.revokeObjectURL(url);
    } catch {
      // ignore revoke errors
    }
  }
}

export async function loadDreamSceneVideo(): Promise<DreamSceneRecord | null> {
  if (cachedRecord) return cachedRecord;
  if (loadPromise) return loadPromise;

  loadPromise = (async () => {
    const db = await openDreamSceneDb();
    if (!db) return cachedRecord;
    return new Promise<DreamSceneRecord | null>((resolve) => {
      try {
        const tx = db.transaction(DREAMSCENE_STORE_NAME, "readonly");
        const store = tx.objectStore(DREAMSCENE_STORE_NAME);
        const req = store.get(DREAMSCENE_ACTIVE_KEY);
        req.onsuccess = () => {
          const entry = req.result as StoredDreamSceneEntry | undefined;
          if (entry && entry.blob instanceof Blob) {
            const objectUrl = createManagedObjectUrl(entry.blob);
            cachedRecord = {
              name: entry.name || "DreamScene Video",
              durationSec: Number(entry.durationSec) || 0,
              mimeType: entry.mimeType || entry.blob.type || "video/mp4",
              sizeBytes: entry.sizeBytes || entry.blob.size,
              updatedAt: entry.updatedAt || Date.now(),
              blob: entry.blob,
              objectUrl,
            };
            resolve(cachedRecord);
          } else {
            resolve(null);
          }
        };
        req.onerror = () => resolve(null);
      } catch {
        resolve(null);
      }
    });
  })().finally(() => {
    loadPromise = null;
  });

  return loadPromise;
}

export function probeVideoDuration(file: File): Promise<number> {
  if (
    typeof document === "undefined" ||
    typeof URL === "undefined" ||
    typeof URL.createObjectURL !== "function"
  ) {
    return Promise.resolve(0);
  }
  return new Promise((resolve, reject) => {
    const video = document.createElement("video");
    const tempUrl = URL.createObjectURL(file);
    let settled = false;

    const cleanup = () => {
      video.removeAttribute("src");
      try {
        video.load();
      } catch {
        // ignore in jsdom
      }
      URL.revokeObjectURL(tempUrl);
    };

    const timeout = window.setTimeout(() => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(new Error("Could not read video duration. Please try an MP4 or WebM file."));
    }, 8000);

    video.preload = "metadata";
    video.muted = true;
    video.playsInline = true;

    video.onloadedmetadata = () => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timeout);
      const duration = video.duration;
      cleanup();
      if (!Number.isFinite(duration) || duration <= 0) {
        reject(new Error("Could not determine video length."));
        return;
      }
      resolve(duration);
    };

    video.onerror = () => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timeout);
      cleanup();
      reject(new Error("Unsupported or corrupted video file."));
    };

    video.src = tempUrl;
  });
}

export async function saveDreamSceneVideo(
  file: Blob,
  metadata: { name: string; durationSec: number; mimeType?: string },
): Promise<DreamSceneRecord> {
  if (metadata.durationSec > DREAMSCENE_MAX_DURATION_SEC) {
    throw new Error(
      `DreamScene videos must be under 1 minute (${DREAMSCENE_MAX_DURATION_SEC}s max).`,
    );
  }

  const entry: StoredDreamSceneEntry = {
    name: cleanVideoDisplayName(metadata.name),
    durationSec: Number(metadata.durationSec.toFixed(1)),
    mimeType: metadata.mimeType || file.type || "video/mp4",
    sizeBytes: file.size,
    updatedAt: Date.now(),
    blob: file,
  };

  const db = await openDreamSceneDb();
  if (db) {
    await new Promise<void>((resolve, reject) => {
      try {
        const tx = db.transaction(DREAMSCENE_STORE_NAME, "readwrite");
        tx.objectStore(DREAMSCENE_STORE_NAME).put(entry, DREAMSCENE_ACTIVE_KEY);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error || new Error("Failed to store DreamScene video"));
      } catch (err) {
        reject(err);
      }
    });
  }

  if (cachedRecord?.objectUrl) {
    revokeManagedObjectUrl(cachedRecord.objectUrl);
  }

  const objectUrl = createManagedObjectUrl(file);
  cachedRecord = {
    ...entry,
    objectUrl,
  };

  try {
    const metaOnly: DreamSceneMetadata = {
      name: entry.name,
      durationSec: entry.durationSec,
      mimeType: entry.mimeType,
      sizeBytes: entry.sizeBytes,
      updatedAt: entry.updatedAt,
    };
    localStorage.setItem(DREAMSCENE_META_STORAGE_KEY, JSON.stringify(metaOnly));
  } catch {
    // ignore storage quota issues for metadata
  }

  dispatchDreamSceneUpdated();
  return cachedRecord;
}

export async function importDreamSceneVideoFile(
  file: File,
  knownDurationSec?: number,
): Promise<{ ok: true; record: DreamSceneRecord } | { ok: false; error: string }> {
  const isVideoMime = Boolean(file.type && file.type.startsWith("video/"));
  const isVideoExt = /\.(mp4|webm|mov|m4v|ogv|ogg|mkv)$/i.test(file.name);
  if (!isVideoMime && !isVideoExt) {
    return { ok: false, error: "Please select a valid video file (MP4, WebM, or MOV)." };
  }

  let durationSec: number;
  try {
    durationSec =
      typeof knownDurationSec === "number" && Number.isFinite(knownDurationSec)
        ? knownDurationSec
        : await probeVideoDuration(file);
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Could not inspect video file.",
    };
  }

  if (durationSec > DREAMSCENE_MAX_DURATION_SEC) {
    return {
      ok: false,
      error: `Video is ${formatDreamSceneDuration(durationSec)} long. DreamScene supports videos under 1 minute (60s max).`,
    };
  }

  try {
    const record = await saveDreamSceneVideo(file, {
      name: file.name,
      durationSec,
      mimeType: file.type || "video/mp4",
    });
    return { ok: true, record };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to save DreamScene video.",
    };
  }
}

export async function clearDreamSceneVideo(): Promise<void> {
  if (cachedRecord?.objectUrl) {
    revokeManagedObjectUrl(cachedRecord.objectUrl);
  }
  cachedRecord = null;
  try {
    localStorage.removeItem(DREAMSCENE_META_STORAGE_KEY);
  } catch {
    // ignore
  }
  const db = await openDreamSceneDb();
  if (db) {
    await new Promise<void>((resolve) => {
      try {
        const tx = db.transaction(DREAMSCENE_STORE_NAME, "readwrite");
        tx.objectStore(DREAMSCENE_STORE_NAME).delete(DREAMSCENE_ACTIVE_KEY);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      } catch {
        resolve();
      }
    });
  }
  dispatchDreamSceneUpdated();
}

export function useDreamSceneVideo(): {
  record: DreamSceneRecord | null;
  isLoading: boolean;
  refresh: () => void;
} {
  const [record, setRecord] = useState<DreamSceneRecord | null>(() => cachedRecord);
  const [isLoading, setIsLoading] = useState<boolean>(() => !cachedRecord && hasDreamSceneVideo());

  const refresh = useCallback(() => {
    setIsLoading(true);
    void loadDreamSceneVideo()
      .then((loaded) => {
        setRecord(loaded);
      })
      .finally(() => {
        setIsLoading(false);
      });
  }, []);

  useEffect(() => {
    refresh();
    const handleUpdate = () => {
      setRecord(cachedRecord);
      if (!cachedRecord && hasDreamSceneVideo()) {
        refresh();
      }
    };
    window.addEventListener(DREAMSCENE_UPDATED_EVENT, handleUpdate);
    return () => {
      window.removeEventListener(DREAMSCENE_UPDATED_EVENT, handleUpdate);
    };
  }, [refresh]);

  return { record, isLoading, refresh };
}
