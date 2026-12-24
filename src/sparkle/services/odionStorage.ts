import type { Session } from "@supabase/supabase-js";
import { getAccountLabel } from "./authSession";

export type OdionNavSection =
  | "home"
  | "system"
  | "network"
  | "personalization"
  | "personalization-desktop"
  | "personalization-lock-screen"
  | "personalization-dockbar"
  | "personalization-menubar"
  | "apps"
  | "accounts"
  | "datetime"
  | "accessibility"
  | "insider-program"
  | "about-sodium";

export type OdionDateFormat = "mdy" | "dmy" | "ymd";

export interface OdionSettingsState {
  brightness: number;
  soundVolume: number;
  soundMuted: boolean;
  energySaver: boolean;
  nightLight: boolean;
  mobileHotspot: boolean;
  airplaneMode: boolean;
  meteredConnection: boolean;
  bluetoothEnabled: boolean;
  deviceName: string;
  deviceModel: string;
  userName: string;
  userNameCustomized: boolean;
  userEmail: string;
  userAvatar: string;
  autoTime: boolean;
  autoTimeZone: boolean;
  timeZone: string;
  manualTimeOffsetMs: number;
  use24HourClock: boolean;
  showSecondsInClock: boolean;
  dateFormat: OdionDateFormat;
  topBarDateTimeFormat: string;
  lastTimeSyncAt: string;
}

export type OdionBluetoothCategoryId = "printers" | "mouse" | "keyboard" | "cameras" | "mobile";

export interface OdionBluetoothPeripheral {
  id: string;
  name: string;
  detail: string;
  connected: boolean;
}

export interface OdionBluetoothCategory {
  id: OdionBluetoothCategoryId;
  label: string;
  subtitle: string;
  items: OdionBluetoothPeripheral[];
}

export const PC_SETTINGS_STORAGE_KEY = "sparkle_pc_settings_v1";
export const ODION_STORAGE_KEY = "sparkle_project_odion_v1";
export const LOCK_BG_STORAGE_KEY = "sparkle_lock_bg_v1";
export const LOCK_SECURITY_STORAGE_KEY = "sparkle_lock_security_v1";
export const LOCK_PASSWORDS_STORAGE_KEY = "sparkle_lock_passwords_v1";

export type LockPinLength = 4 | 6 | 8;

export interface LockSecuritySettings {
  disableSignInScreen: boolean;
  pairedDesktopBackground: boolean;
  passwordHint: string;
  pin: string;
  pinHint: string;
  pinLength: LockPinLength;
}

export const DEFAULT_LOCK_SECURITY: LockSecuritySettings = {
  disableSignInScreen: false,
  pairedDesktopBackground: true,
  passwordHint: "",
  pin: "",
  pinHint: "",
  pinLength: 4,
};

export interface OdionTimeZoneOption {
  id: string;
  label: string;
}

export const ODION_TIME_ZONE_OPTIONS: OdionTimeZoneOption[] = [
  { id: "Pacific/Auckland", label: "(UTC+12:00) Auckland, Wellington" },
  { id: "Australia/Sydney", label: "(UTC+10:00) Canberra, Melbourne, Sydney" },
  { id: "Asia/Tokyo", label: "(UTC+09:00) Osaka, Sapporo, Tokyo" },
  { id: "Asia/Seoul", label: "(UTC+09:00) Seoul" },
  { id: "Asia/Singapore", label: "(UTC+08:00) Kuala Lumpur, Singapore" },
  { id: "Asia/Shanghai", label: "(UTC+08:00) Beijing, Chongqing, Hong Kong" },
  { id: "Asia/Ho_Chi_Minh", label: "(UTC+07:00) Hanoi, Ho Chi Minh City" },
  { id: "Asia/Bangkok", label: "(UTC+07:00) Bangkok, Jakarta" },
  { id: "Asia/Kolkata", label: "(UTC+05:30) Chennai, Kolkata, Mumbai" },
  { id: "Asia/Dubai", label: "(UTC+04:00) Abu Dhabi, Muscat" },
  { id: "Europe/Berlin", label: "(UTC+01:00) Berlin, Rome, Stockholm" },
  { id: "Europe/Paris", label: "(UTC+01:00) Brussels, Madrid, Paris" },
  { id: "Europe/London", label: "(UTC+00:00) Dublin, Edinburgh, London" },
  { id: "UTC", label: "(UTC+00:00) Coordinated Universal Time" },
  { id: "America/Sao_Paulo", label: "(UTC-03:00) Brasilia, Sao Paulo" },
  { id: "America/New_York", label: "(UTC-05:00) Eastern Time (US & Canada)" },
  { id: "America/Chicago", label: "(UTC-06:00) Central Time (US & Canada)" },
  { id: "America/Los_Angeles", label: "(UTC-08:00) Pacific Time (US & Canada)" },
];

export const DEFAULT_ODION_SETTINGS: OdionSettingsState = {
  brightness: 82,
  soundVolume: 74,
  soundMuted: false,
  energySaver: true,
  nightLight: false,
  mobileHotspot: false,
  airplaneMode: false,
  meteredConnection: false,
  bluetoothEnabled: true,
  deviceName: "vm-w11-ssd",
  deviceModel: "Sodium 27 (Milestone 2)",
  userName: "Sodium User",
  userNameCustomized: false,
  userEmail: "Unregistered Account",
  userAvatar: "",
  autoTime: true,
  autoTimeZone: true,
  timeZone: "auto",
  manualTimeOffsetMs: 0,
  use24HourClock: false,
  showSecondsInClock: false,
  dateFormat: "mdy",
  topBarDateTimeFormat: "",
  lastTimeSyncAt: "",
};

export const DEFAULT_ODION_BLUETOOTH_CATEGORIES: OdionBluetoothCategory[] = [
  {
    id: "printers",
    label: "Printers / Scanners",
    subtitle: "Manage wireless printers and document scanners",
    items: [
      { id: "od-prt-1", name: "Sodium Virtual PDF Printer", detail: "Ready", connected: true },
      { id: "od-prt-2", name: "Brother MFC-L2750DW", detail: "Wireless LAN", connected: false },
    ],
  },
  {
    id: "mouse",
    label: "Mouse / Touchpad",
    subtitle: "Precision pointer, scroll direction, and battery status",
    items: [
      { id: "od-mse-1", name: "Surface Precision Mouse", detail: "Battery 92%", connected: true },
      {
        id: "od-mse-2",
        name: "Integrated Precision Touchpad",
        detail: "HID Device",
        connected: true,
      },
    ],
  },
  {
    id: "keyboard",
    label: "Keyboard",
    subtitle: "Wireless keyboards and input layouts",
    items: [
      { id: "od-kbd-1", name: "Keychron K2 Wireless", detail: "Battery 64%", connected: false },
      { id: "od-kbd-2", name: "Standard PS/2 Keyboard", detail: "Active", connected: true },
    ],
  },
  {
    id: "cameras",
    label: "Cameras",
    subtitle: "Connected webcams and imaging devices",
    items: [
      { id: "od-cam-1", name: "Integrated HD Webcam", detail: "1080p · Ready", connected: true },
    ],
  },
  {
    id: "mobile",
    label: "Mobile devices",
    subtitle: "Phone Link, nearby sync, and companion devices",
    items: [
      { id: "od-mob-1", name: "Pixel Companion", detail: "Nearby Share ready", connected: false },
    ],
  },
];

export function loadOdionSettings(): OdionSettingsState {
  if (typeof window === "undefined") return { ...DEFAULT_ODION_SETTINGS };

  let merged: OdionSettingsState = { ...DEFAULT_ODION_SETTINGS };
  try {
    const rawPc = localStorage.getItem(PC_SETTINGS_STORAGE_KEY);
    if (rawPc) {
      const parsedPc = JSON.parse(rawPc) as Partial<OdionSettingsState>;
      const parsedUserName =
        typeof parsedPc.userName === "string" && parsedPc.userName.trim()
          ? parsedPc.userName.trim()
          : merged.userName;
      merged = {
        ...merged,
        brightness:
          typeof parsedPc.brightness === "number" ? parsedPc.brightness : merged.brightness,
        soundVolume:
          typeof parsedPc.soundVolume === "number" ? parsedPc.soundVolume : merged.soundVolume,
        soundMuted:
          typeof parsedPc.soundMuted === "boolean" ? parsedPc.soundMuted : merged.soundMuted,
        energySaver:
          typeof parsedPc.energySaver === "boolean" ? parsedPc.energySaver : merged.energySaver,
        nightLight:
          typeof parsedPc.nightLight === "boolean" ? parsedPc.nightLight : merged.nightLight,
        airplaneMode:
          typeof parsedPc.airplaneMode === "boolean" ? parsedPc.airplaneMode : merged.airplaneMode,
        meteredConnection:
          typeof parsedPc.meteredConnection === "boolean"
            ? parsedPc.meteredConnection
            : merged.meteredConnection,
        bluetoothEnabled:
          typeof parsedPc.bluetoothEnabled === "boolean"
            ? parsedPc.bluetoothEnabled
            : merged.bluetoothEnabled,
        deviceName:
          typeof parsedPc.deviceName === "string" && parsedPc.deviceName.trim()
            ? parsedPc.deviceName.trim()
            : merged.deviceName,
        deviceModel:
          typeof parsedPc.deviceModel === "string" && parsedPc.deviceModel.trim()
            ? parsedPc.deviceModel.trim() === "Sodium 27 (Milestone 1)"
              ? "Sodium 27 (Milestone 2)"
              : parsedPc.deviceModel.trim()
            : merged.deviceModel,
        userName: parsedUserName,
        userNameCustomized:
          typeof parsedPc.userNameCustomized === "boolean"
            ? parsedPc.userNameCustomized
            : parsedUserName !== DEFAULT_ODION_SETTINGS.userName,
        userEmail:
          typeof parsedPc.userEmail === "string" && parsedPc.userEmail.trim()
            ? parsedPc.userEmail.trim()
            : merged.userEmail,
        userAvatar: typeof parsedPc.userAvatar === "string" ? parsedPc.userAvatar.trim() : "",
        autoTimeZone:
          typeof parsedPc.autoTimeZone === "boolean" ? parsedPc.autoTimeZone : merged.autoTimeZone,
      };
    }
  } catch {
    // Ignore storage read errors
  }

  try {
    const rawOdion = localStorage.getItem(ODION_STORAGE_KEY);
    if (rawOdion) {
      const parsedOdion = JSON.parse(rawOdion) as Partial<OdionSettingsState>;
      if (typeof parsedOdion.mobileHotspot === "boolean") {
        merged.mobileHotspot = parsedOdion.mobileHotspot;
      }
      if (typeof parsedOdion.autoTime === "boolean") {
        merged.autoTime = parsedOdion.autoTime;
      }
      if (typeof parsedOdion.autoTimeZone === "boolean") {
        merged.autoTimeZone = parsedOdion.autoTimeZone;
      }
      if (typeof parsedOdion.timeZone === "string" && parsedOdion.timeZone.trim()) {
        merged.timeZone = parsedOdion.timeZone.trim();
      }
      if (
        typeof parsedOdion.manualTimeOffsetMs === "number" &&
        Number.isFinite(parsedOdion.manualTimeOffsetMs)
      ) {
        merged.manualTimeOffsetMs = parsedOdion.manualTimeOffsetMs;
      }
      if (typeof parsedOdion.use24HourClock === "boolean") {
        merged.use24HourClock = parsedOdion.use24HourClock;
      }
      if (typeof parsedOdion.showSecondsInClock === "boolean") {
        merged.showSecondsInClock = parsedOdion.showSecondsInClock;
      }
      if (
        parsedOdion.dateFormat === "mdy" ||
        parsedOdion.dateFormat === "dmy" ||
        parsedOdion.dateFormat === "ymd"
      ) {
        merged.dateFormat = parsedOdion.dateFormat;
      }
      if (typeof parsedOdion.topBarDateTimeFormat === "string") {
        merged.topBarDateTimeFormat = parsedOdion.topBarDateTimeFormat;
      }
      if (typeof parsedOdion.lastTimeSyncAt === "string") {
        merged.lastTimeSyncAt = parsedOdion.lastTimeSyncAt;
      }
    }
  } catch {
    // Ignore storage read errors
  }

  return merged;
}

export function saveOdionSettings(next: OdionSettingsState): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(
      ODION_STORAGE_KEY,
      JSON.stringify({
        mobileHotspot: next.mobileHotspot,
        autoTime: next.autoTime,
        autoTimeZone: next.autoTimeZone,
        timeZone: next.timeZone,
        manualTimeOffsetMs: next.manualTimeOffsetMs,
        use24HourClock: next.use24HourClock,
        showSecondsInClock: next.showSecondsInClock,
        dateFormat: next.dateFormat,
        topBarDateTimeFormat: next.topBarDateTimeFormat,
        lastTimeSyncAt: next.lastTimeSyncAt,
      }),
    );
  } catch {
    // Ignore storage write errors
  }

  try {
    const rawPc = localStorage.getItem(PC_SETTINGS_STORAGE_KEY);
    const existingPc = rawPc ? (JSON.parse(rawPc) as Record<string, unknown>) : {};
    const mergedPc = {
      ...existingPc,
      brightness: next.brightness,
      soundVolume: next.soundVolume,
      soundMuted: next.soundMuted,
      energySaver: next.energySaver,
      nightLight: next.nightLight,
      airplaneMode: next.airplaneMode,
      meteredConnection: next.meteredConnection,
      bluetoothEnabled: next.bluetoothEnabled,
      deviceName: next.deviceName,
      deviceModel: next.deviceModel,
      userName: next.userName,
      userNameCustomized: next.userNameCustomized,
      userEmail: next.userEmail,
      userAvatar: next.userAvatar,
      autoTimeZone: next.autoTimeZone,
    };
    localStorage.setItem(PC_SETTINGS_STORAGE_KEY, JSON.stringify(mergedPc));
    window.dispatchEvent(
      new CustomEvent("sparkle:pc-settings-updated", {
        detail: { source: "project-odion" },
      }),
    );
  } catch {
    // Ignore storage write errors
  }
}

export function getResolvedSystemTimeZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  } catch {
    return "UTC";
  }
}

export function getEffectiveOdionTimeZone(
  state: Pick<OdionSettingsState, "autoTimeZone" | "timeZone">,
): string {
  if (!state.autoTimeZone && state.timeZone && state.timeZone !== "auto") {
    return state.timeZone;
  }
  return getResolvedSystemTimeZone();
}

export function getEffectiveOsNow(
  state: Pick<OdionSettingsState, "autoTime" | "manualTimeOffsetMs">,
  baseDate: Date = new Date(),
): Date {
  if (!state.autoTime && Number.isFinite(state.manualTimeOffsetMs)) {
    return new Date(baseDate.getTime() + state.manualTimeOffsetMs);
  }
  return baseDate;
}

export interface OsClockParts {
  time: string;
  timeWithSeconds: string;
  timeWithoutPeriod: string;
  hour12Text: string;
  hours24: number;
  minutes: number;
  seconds: number;
  ampm: "AM" | "PM";
  shortDate: string;
  compactDate: string;
  weekdayShort: string;
  longDate: string;
  timeZone: string;
  isoDateInput: string;
  isoTimeInput: string;
}

export function formatOsClockParts(
  state: Pick<
    OdionSettingsState,
    | "autoTime"
    | "manualTimeOffsetMs"
    | "autoTimeZone"
    | "timeZone"
    | "use24HourClock"
    | "showSecondsInClock"
    | "dateFormat"
  >,
  baseDate: Date = new Date(),
): OsClockParts {
  const effectiveNow = getEffectiveOsNow(state, baseDate);
  const requestedTz = getEffectiveOdionTimeZone(state);

  let safeTz = requestedTz;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: requestedTz }).format(effectiveNow);
  } catch {
    safeTz = getResolvedSystemTimeZone();
  }

  const numericParts = new Intl.DateTimeFormat("en-US", {
    timeZone: safeTz,
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).formatToParts(effectiveNow);

  const partVal = (type: Intl.DateTimeFormatPartTypes, fallback: string) =>
    numericParts.find((p) => p.type === type)?.value ?? fallback;

  const year = Number(partVal("year", String(effectiveNow.getFullYear())));
  const month = Number(partVal("month", String(effectiveNow.getMonth() + 1)));
  const day = Number(partVal("day", String(effectiveNow.getDate())));
  let hours24 = Number(partVal("hour", String(effectiveNow.getHours())));
  if (hours24 === 24) hours24 = 0;
  const minutes = Number(partVal("minute", String(effectiveNow.getMinutes())));
  const seconds = Number(partVal("second", String(effectiveNow.getSeconds())));

  const pad2 = (n: number) => String(n).padStart(2, "0");
  const ampm: "AM" | "PM" = hours24 >= 12 ? "PM" : "AM";
  const hours12 = hours24 % 12 || 12;
  const minStr = pad2(minutes);
  const secStr = pad2(seconds);

  const timeWithoutPeriod = state.use24HourClock
    ? `${pad2(hours24)}:${minStr}`
    : `${hours12}:${minStr}`;
  const timeWithSeconds = state.use24HourClock
    ? `${pad2(hours24)}:${minStr}:${secStr}`
    : `${hours12}:${minStr}:${secStr} ${ampm}`;
  const timeNoSeconds = state.use24HourClock
    ? `${pad2(hours24)}:${minStr}`
    : `${hours12}:${minStr} ${ampm}`;
  const time = state.showSecondsInClock ? timeWithSeconds : timeNoSeconds;

  const shortDate =
    state.dateFormat === "dmy"
      ? `${day}/${month}/${year}`
      : state.dateFormat === "ymd"
        ? `${year}-${pad2(month)}-${pad2(day)}`
        : `${month}/${day}/${year}`;
  const compactDate =
    state.dateFormat === "dmy"
      ? `${day}/${month}`
      : state.dateFormat === "ymd"
        ? `${pad2(month)}-${pad2(day)}`
        : `${month}/${day}`;

  const weekdayShort = new Intl.DateTimeFormat("en-US", {
    timeZone: safeTz,
    weekday: "short",
    month: "short",
    day: "numeric",
  }).format(effectiveNow);

  const longDate = new Intl.DateTimeFormat("en-US", {
    timeZone: safeTz,
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(effectiveNow);

  return {
    time,
    timeWithSeconds,
    timeWithoutPeriod,
    hour12Text: `${pad2(hours12)}:${minStr}`,
    hours24,
    minutes,
    seconds,
    ampm,
    shortDate,
    compactDate,
    weekdayShort,
    longDate,
    timeZone: safeTz,
    isoDateInput: `${year}-${pad2(month)}-${pad2(day)}`,
    isoTimeInput: `${pad2(hours24)}:${minStr}`,
  };
}

export const DEFAULT_TOP_BAR_DATE_TIME_FORMAT = "h:mm AM/PM - mm d";

export function formatCustomOsDateTime(
  state: Pick<
    OdionSettingsState,
    | "autoTime"
    | "manualTimeOffsetMs"
    | "autoTimeZone"
    | "timeZone"
    | "use24HourClock"
    | "showSecondsInClock"
    | "dateFormat"
    | "topBarDateTimeFormat"
  >,
  customPattern?: string,
  baseDate: Date = new Date(),
): string {
  const effectiveNow = getEffectiveOsNow(state, baseDate);
  const parts = formatOsClockParts(state, baseDate);
  const safeTz = parts.timeZone;

  const trimmedPattern = (customPattern ?? state.topBarDateTimeFormat ?? "").trim();
  const activePattern = trimmedPattern
    ? trimmedPattern
    : state.use24HourClock
      ? state.showSecondsInClock
        ? "HH:mm:ss - MMM d"
        : "HH:mm - MMM d"
      : state.showSecondsInClock
        ? "h:mm:ss AM/PM - MMM d"
        : "h:mm AM/PM - MMM d";

  const numericParts = new Intl.DateTimeFormat("en-US", {
    timeZone: safeTz,
    year: "numeric",
    month: "numeric",
    day: "numeric",
  }).formatToParts(effectiveNow);
  const getNumPart = (type: Intl.DateTimeFormatPartTypes, fallback: number) =>
    Number(numericParts.find((p) => p.type === type)?.value ?? fallback);

  const year = getNumPart("year", effectiveNow.getFullYear());
  const month = getNumPart("month", effectiveNow.getMonth() + 1);
  const day = getNumPart("day", effectiveNow.getDate());
  const pad2 = (n: number) => String(n).padStart(2, "0");
  const hours12 = parts.hours24 % 12 || 12;

  const monthShort = new Intl.DateTimeFormat("en-US", {
    timeZone: safeTz,
    month: "short",
  }).format(effectiveNow);
  const monthLong = new Intl.DateTimeFormat("en-US", {
    timeZone: safeTz,
    month: "long",
  }).format(effectiveNow);
  const weekdayShortOnly = new Intl.DateTimeFormat("en-US", {
    timeZone: safeTz,
    weekday: "short",
  }).format(effectiveNow);
  const weekdayLongOnly = new Intl.DateTimeFormat("en-US", {
    timeZone: safeTz,
    weekday: "long",
  }).format(effectiveNow);

  const tokenRegex =
    /\[([^\]]+)\]|AM\/PM|am\/pm|yyyy|yy|MMMM|MMM|MM|M|dddd|ddd|dd|d|HH|H|hh|h|mm|m|ss|s|A|a/g;

  let out = "";
  let lastIndex = 0;
  for (const match of activePattern.matchAll(tokenRegex)) {
    const idx = match.index ?? 0;
    if (idx > lastIndex) {
      out += activePattern.slice(lastIndex, idx);
    }
    const token = match[0];
    const escaped = match[1];
    const prevChar = idx > 0 ? activePattern[idx - 1] : "";
    const nextChar = activePattern[idx + token.length] || "";

    if (escaped !== undefined) {
      out += escaped;
    } else {
      switch (token) {
        case "AM/PM":
        case "A":
          out += parts.ampm;
          break;
        case "am/pm":
        case "a":
          out += parts.ampm.toLowerCase();
          break;
        case "yyyy":
          out += String(year);
          break;
        case "yy":
          out += String(year).slice(-2);
          break;
        case "MMMM":
          out += monthLong;
          break;
        case "MMM":
          out += monthShort;
          break;
        case "MM":
          out += pad2(month);
          break;
        case "M":
          out += String(month);
          break;
        case "dddd":
          out += weekdayLongOnly;
          break;
        case "ddd":
          out += weekdayShortOnly;
          break;
        case "dd":
          out += pad2(day);
          break;
        case "d":
          out += String(day);
          break;
        case "HH":
          out += pad2(parts.hours24);
          break;
        case "H":
          out += String(parts.hours24);
          break;
        case "hh":
          out += pad2(hours12);
          break;
        case "h":
          out += String(hours12);
          break;
        case "mm":
          if (prevChar === ":" || nextChar === ":") {
            out += pad2(parts.minutes);
          } else if (prevChar === "/" || nextChar === "/") {
            out += pad2(month);
          } else {
            out += monthShort;
          }
          break;
        case "m":
          if (prevChar === ":" || nextChar === ":") {
            out += String(parts.minutes);
          } else {
            out += String(month);
          }
          break;
        case "ss":
          out += pad2(parts.seconds);
          break;
        case "s":
          out += String(parts.seconds);
          break;
        default:
          out += token;
      }
    }
    lastIndex = idx + token.length;
  }
  if (lastIndex < activePattern.length) {
    out += activePattern.slice(lastIndex);
  }
  return out;
}

export function computeManualOffsetMs(
  isoDateInput: string,
  isoTimeInput: string,
  timeZone: string,
  baseDate: Date = new Date(),
): number | null {
  const dateMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDateInput.trim());
  const timeMatch = /^(\d{2}):(\d{2})$/.exec(isoTimeInput.trim());
  if (!dateMatch || !timeMatch) return null;

  const year = Number(dateMatch[1]);
  const month = Number(dateMatch[2]);
  const day = Number(dateMatch[3]);
  const hour = Number(timeMatch[1]);
  const minute = Number(timeMatch[2]);
  if (
    !Number.isFinite(year) ||
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > 31 ||
    hour < 0 ||
    hour > 23 ||
    minute < 0 ||
    minute > 59
  ) {
    return null;
  }

  const targetAsUtc = Date.UTC(year, month - 1, day, hour, minute, 0, 0);
  let safeTz = timeZone;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: safeTz }).format(baseDate);
  } catch {
    safeTz = getResolvedSystemTimeZone();
  }

  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: safeTz,
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(new Date(targetAsUtc));

  const p = (t: Intl.DateTimeFormatPartTypes, fb: number) =>
    Number(parts.find((item) => item.type === t)?.value ?? fb);
  let gh = p("hour", hour);
  if (gh === 24) gh = 0;
  const guessInTzAsUtc = Date.UTC(
    p("year", year),
    p("month", month) - 1,
    p("day", day),
    gh,
    p("minute", minute),
    0,
    0,
  );
  const offsetAtTargetMs = guessInTzAsUtc - targetAsUtc;
  const targetEpochMs = targetAsUtc - offsetAtTargetMs;
  return targetEpochMs - baseDate.getTime();
}

export function readLockBackgroundId(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return localStorage.getItem(LOCK_BG_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function writeLockBackgroundId(wallpaperId: string | null): void {
  if (typeof window === "undefined") return;
  try {
    if (wallpaperId) {
      localStorage.setItem(LOCK_BG_STORAGE_KEY, wallpaperId);
    } else {
      localStorage.removeItem(LOCK_BG_STORAGE_KEY);
    }
    window.dispatchEvent(
      new CustomEvent("sparkle:pc-settings-updated", {
        detail: { source: "lock-bg" },
      }),
    );
  } catch {
    // ignore storage errors
  }
}

export function readLockSecuritySettings(): LockSecuritySettings {
  if (typeof window === "undefined") return { ...DEFAULT_LOCK_SECURITY };
  try {
    const raw = localStorage.getItem(LOCK_SECURITY_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_LOCK_SECURITY };
    const parsed = JSON.parse(raw) as Partial<LockSecuritySettings>;
    const pinLength: LockPinLength =
      parsed.pinLength === 6 || parsed.pinLength === 8 ? parsed.pinLength : 4;
    return {
      disableSignInScreen: Boolean(parsed.disableSignInScreen),
      pairedDesktopBackground:
        typeof parsed.pairedDesktopBackground === "boolean" ? parsed.pairedDesktopBackground : true,
      passwordHint: typeof parsed.passwordHint === "string" ? parsed.passwordHint : "",
      pin: typeof parsed.pin === "string" ? parsed.pin : "",
      pinHint: typeof parsed.pinHint === "string" ? parsed.pinHint : "",
      pinLength,
    };
  } catch {
    return { ...DEFAULT_LOCK_SECURITY };
  }
}

export function writeLockSecuritySettings(
  patch: Partial<LockSecuritySettings>,
): LockSecuritySettings {
  const next: LockSecuritySettings = {
    ...readLockSecuritySettings(),
    ...patch,
  };
  if (typeof window !== "undefined") {
    try {
      localStorage.setItem(LOCK_SECURITY_STORAGE_KEY, JSON.stringify(next));
      window.dispatchEvent(
        new CustomEvent("sparkle:pc-settings-updated", {
          detail: { source: "lock-security" },
        }),
      );
    } catch {
      // ignore storage errors
    }
  }
  return next;
}

export function readPrimaryLockPassword(): string {
  if (typeof window === "undefined") return "";
  try {
    const raw = localStorage.getItem(LOCK_PASSWORDS_STORAGE_KEY);
    if (!raw) return "";
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    return typeof parsed?.["primary"] === "string" ? parsed["primary"] : "";
  } catch {
    return "";
  }
}

export function writePrimaryLockPassword(password: string): void {
  if (typeof window === "undefined") return;
  try {
    let map: Record<string, string> = {};
    const raw = localStorage.getItem(LOCK_PASSWORDS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as unknown;
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        map = { ...(parsed as Record<string, string>) };
      }
    }
    if (password) {
      map["primary"] = password;
    } else {
      delete map["primary"];
    }
    localStorage.setItem(LOCK_PASSWORDS_STORAGE_KEY, JSON.stringify(map));
    window.dispatchEvent(
      new CustomEvent("sparkle:pc-settings-updated", {
        detail: { source: "lock-password" },
      }),
    );
  } catch {
    // ignore storage errors
  }
}

export function resolveAccountProfile(
  session: Session | null,
  localProfile?: {
    userName?: string;
    userNameCustomized?: boolean;
    userEmail?: string;
    userAvatar?: string;
  },
): { displayName: string; email: string; avatarUrl: string } {
  const authLabel = getAccountLabel(session);
  const meta = session?.user?.user_metadata as Record<string, unknown> | undefined;
  const rawAuthAvatar = meta?.["avatar_url"] ?? meta?.["picture"];
  const authAvatar = typeof rawAuthAvatar === "string" ? rawAuthAvatar.trim() : "";

  const cleanLocalName = localProfile?.userName?.trim() || "";
  const isCustomName = Boolean(
    localProfile?.userNameCustomized ||
    (cleanLocalName && cleanLocalName !== DEFAULT_ODION_SETTINGS.userName),
  );

  const displayName =
    isCustomName && cleanLocalName
      ? cleanLocalName
      : authLabel || cleanLocalName || DEFAULT_ODION_SETTINGS.userName;
  const email =
    session?.user?.email ||
    (localProfile?.userEmail?.trim() && localProfile.userEmail.trim() !== "sonhuyc2kl@gmail.com"
      ? localProfile.userEmail.trim()
      : DEFAULT_ODION_SETTINGS.userEmail);
  const avatarUrl = localProfile?.userAvatar?.trim() || authAvatar;

  return { displayName, email, avatarUrl };
}

export function normalizeOdionSection(section?: string): OdionNavSection | null {
  if (!section) return null;
  const s = section.toLowerCase().trim();
  if (s === "home") return "home";
  if (s === "system") return "system";
  if (s === "network" || s === "network-and-connection") return "network";
  if (s === "personalization") return "personalization";
  if (s === "personalization-desktop") return "personalization-desktop";
  if (s === "personalization-lock-screen") return "personalization-lock-screen";
  if (s === "personalization-dockbar") return "personalization-dockbar";
  if (s === "personalization-menubar") return "personalization-menubar";
  if (s === "apps" || s === "apps-and-features") return "apps";
  if (s === "accounts" || s === "account") return "accounts";
  if (s === "datetime" || s === "date-and-time" || s === "time") return "datetime";
  if (s === "accessibility") return "accessibility";
  if (
    s === "insider-program" ||
    s === "insider" ||
    s === "vive" ||
    s === "vive-features" ||
    s === "canary"
  )
    return "insider-program";
  if (s === "about-sodium" || s === "about") return "about-sodium";
  return null;
}
