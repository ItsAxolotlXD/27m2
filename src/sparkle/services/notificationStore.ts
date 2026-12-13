import { useSyncExternalStore } from "react";
import type { AppToastDetail, AppToastSource } from "../utils/toast";

export interface SystemNotificationItem {
  id: string;
  appName: string;
  source?: AppToastSource;
  title: string;
  body: string;
  timestamp: number;
  route?: string;
}

const DEFAULT_NOTIFICATIONS: SystemNotificationItem[] = [
  {
    id: "notif-insider-welcome",
    appName: "Preferences",
    source: "settings",
    title: "Windows Insider Program",
    body: "You're set up for Insider Preview builds. Click to manage your preferences.",
    timestamp: Date.now() - 1000 * 60 * 12,
    route: "/project-odion",
  },
];

let notifications: SystemNotificationItem[] = [...DEFAULT_NOTIFICATIONS];
const listeners = new Set<() => void>();
let listenerAttached = false;

function emit() {
  listeners.forEach((l) => l());
}

function formatNotificationText(text: string): string {
  const trimmedText = text.trim();
  const enableMatch = trimmedText.match(/^Enable\s+(.+)$/i);
  if (enableMatch?.[1]) return `Enabled "${enableMatch[1].trim()}"`;

  const disableMatch = trimmedText.match(/^Disable\s+(.+)$/i);
  if (disableMatch?.[1]) return `Disabled "${disableMatch[1].trim()}"`;

  const changeMatch = trimmedText.match(/^Changed\s+(.+?)\s+to\s+(.+)$/i);
  if (changeMatch?.[1] && changeMatch[2]) {
    return `Changed "${changeMatch[1].trim()}" to "${changeMatch[2].trim()}"`;
  }

  const switchMatch = trimmedText.match(/^Switched to\s+(.+)$/i);
  if (switchMatch?.[1]) return `Switched to "${switchMatch[1].trim()}"`;

  return trimmedText;
}

const SOURCE_LABELS: Record<AppToastSource, string> = {
  settings: "Preferences",
  search: "Search",
  sidebar: "Sidebar",
  "live-tv": "Live TV",
  gallery: "Photos (Legacy)",
  camera: "Camera",
};

function attachWindowToastListener() {
  if (listenerAttached || typeof window === "undefined") return;
  listenerAttached = true;

  window.addEventListener("app:show-toast", (event: Event) => {
    const detail = (event as CustomEvent<AppToastDetail>).detail;
    if (!detail) return;

    const rawMessage =
      typeof detail.message === "string"
        ? detail.message
        : detail.message && typeof detail.message === "object"
          ? String((detail.message as { message?: unknown }).message ?? "")
          : "";

    let titleText = typeof detail.title === "string" ? detail.title : undefined;
    let descText = typeof detail.description === "string" ? detail.description : undefined;

    if (!titleText) {
      if (rawMessage.includes("\n")) {
        const parts = rawMessage.split("\n");
        titleText = parts[0];
        descText = descText || parts.slice(1).join("\n");
      } else {
        titleText = rawMessage;
      }
    } else if (!descText && rawMessage && rawMessage !== titleText) {
      descText = rawMessage;
    }

    const appName =
      (detail.source ? SOURCE_LABELS[detail.source] : undefined) ?? detail.appName ?? "System";
    const combinedBody = formatNotificationText(
      [titleText, descText].filter(Boolean).join(" — ") || rawMessage || "",
    );

    if (!combinedBody && !titleText) return;

    const item: SystemNotificationItem = {
      id: `notif-${detail.id ?? Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      appName,
      ...(detail.source ? { source: detail.source } : {}),
      title: detail.title && descText ? detail.title : appName,
      body: combinedBody,
      timestamp: Date.now(),
    };

    notifications = [item, ...notifications].slice(0, 20);
    emit();
  });
}

function subscribe(listener: () => void) {
  attachWindowToastListener();
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot(): SystemNotificationItem[] {
  return notifications;
}

export function ensureNotificationListener() {
  attachWindowToastListener();
}

export function useNotifications(): SystemNotificationItem[] {
  attachWindowToastListener();
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}

export const notificationActions = {
  dismiss(id: string) {
    notifications = notifications.filter((n) => n.id !== id);
    emit();
  },
  clearAll() {
    notifications = [];
    emit();
  },
};
