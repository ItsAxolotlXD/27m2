import { useSyncExternalStore } from "react";
import { START_APPS, type StartAppDef } from "../data/startApps";

export const UNINSTALLED_APPS_STORAGE_KEY = "sparkle_uninstalled_apps_v1";
export const INSTALLED_APPS_CHANGED_EVENT = "sparkle:installed-apps-updated";

/** Protected core OS app IDs that cannot be uninstalled. */
export const PROTECTED_APP_IDS: ReadonlySet<string> = new Set([
  "app-system-settings",
  "app-project-odion",
  "app-flower",
]);

function readUninstalledAppIds(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(UNINSTALLED_APPS_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return Array.from(
      new Set(
        parsed.filter(
          (id): id is string =>
            typeof id === "string" && id.trim().length > 0 && !PROTECTED_APP_IDS.has(id),
        ),
      ),
    );
  } catch {
    return [];
  }
}

let cachedIds: string[] | null = null;
const listeners = new Set<() => void>();

function getSnapshot(): string[] {
  if (cachedIds === null) {
    cachedIds = readUninstalledAppIds();
  }
  return cachedIds;
}

function writeIds(nextIds: string[]): void {
  const sanitized = Array.from(new Set(nextIds.filter((id) => !PROTECTED_APP_IDS.has(id))));
  cachedIds = sanitized;
  if (typeof window !== "undefined") {
    try {
      localStorage.setItem(UNINSTALLED_APPS_STORAGE_KEY, JSON.stringify(sanitized));
      window.dispatchEvent(new CustomEvent(INSTALLED_APPS_CHANGED_EVENT));
    } catch {
      // Ignore storage errors
    }
  }
  listeners.forEach((fn) => fn());
}

if (typeof window !== "undefined") {
  window.addEventListener("storage", (e) => {
    if (e.key === UNINSTALLED_APPS_STORAGE_KEY || e.key === null) {
      cachedIds = readUninstalledAppIds();
      listeners.forEach((fn) => fn());
    }
  });
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useUninstalledAppIds(): string[] {
  return useSyncExternalStore(subscribe, getSnapshot, () => []);
}

export function getUninstalledAppIds(): string[] {
  return getSnapshot();
}

export function isAppUninstalled(appId: string, uninstalledIds?: readonly string[]): boolean {
  if (PROTECTED_APP_IDS.has(appId)) return false;
  const list = uninstalledIds ?? getSnapshot();
  return list.includes(appId);
}

export function uninstallApp(appId: string): void {
  if (PROTECTED_APP_IDS.has(appId)) return;
  const current = getSnapshot();
  if (current.includes(appId)) return;
  writeIds([...current, appId]);
}

export function reinstallApp(appId: string): void {
  const current = getSnapshot();
  if (!current.includes(appId)) return;
  writeIds(current.filter((id) => id !== appId));
}

export function resetInstalledApps(): void {
  writeIds([]);
}

export function isAppUninstallable(app: Pick<StartAppDef, "id">): boolean {
  return !PROTECTED_APP_IDS.has(app.id);
}

export function getOsAppCatalog(options?: { includeDevOnly?: boolean }): StartAppDef[] {
  const includeDevOnly = Boolean(options?.includeDevOnly);
  return START_APPS.filter((app) => !app.legacyHidden && (!app.devOnly || includeDevOnly));
}
