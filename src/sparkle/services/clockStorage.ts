export type ClockNavTab =
  | "calendar"
  | "reminders"
  | "events"
  | "focus"
  | "timer"
  | "alarm"
  | "stopwatch"
  | "world-clock"
  | "settings";

export interface ClockPreferences {
  themeOverride: "system" | "light" | "dark";
  hourFormat: "12h" | "24h";
  soundEnabled: boolean;
  showSecondsInWorldClock: boolean;
  defaultFocusMinutes: number;
}

export interface WorldCityDef {
  id: string;
  name: string;
  country: string;
  timeZone: string;
  lon: number;
  lat: number;
  isLocal?: boolean;
}

export interface ClockTimerItem {
  id: string;
  label: string;
  totalSeconds: number;
  remainingSeconds: number;
  running: boolean;
  lastUpdatedAt: number;
}

export interface ClockAlarmItem {
  id: string;
  hour: number;
  minute: number;
  label: string;
  /** 0 = Sun ... 6 = Sat. Empty array = One time / Every day behavior (fires once or daily). */
  days: number[];
  enabled: boolean;
  sound: string;
  snoozedUntil?: number;
}

export interface FocusTaskItem {
  id: string;
  title: string;
  completed: boolean;
}

export interface FocusSessionState {
  durationMinutes: number;
  skipBreaks: boolean;
  dailyGoalMinutes: number;
  completedMinutesToday: number;
  completedDateKey: string;
  streakDays: number;
  tasks: FocusTaskItem[];
}

export type ReminderPriority = "low" | "normal" | "high";

export interface ClockReminderItem {
  id: string;
  title: string;
  notes?: string;
  dueDate: string; // YYYY-MM-DD
  dueTime?: string; // HH:mm
  priority: ReminderPriority;
  category: string;
  completed: boolean;
  createdAt: number;
}

export type CalendarEventCategory = "Work" | "Personal" | "Sodium" | "Holiday";

export interface ClockCalendarEventItem {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  allDay?: boolean;
  location?: string;
  category: CalendarEventCategory;
  description?: string;
}

export const WORLD_CITY_CATALOG: readonly WorldCityDef[] = [
  {
    id: "ny",
    name: "New York",
    country: "United States",
    timeZone: "America/New_York",
    lon: -74.01,
    lat: 40.71,
  },
  {
    id: "la",
    name: "Los Angeles",
    country: "United States",
    timeZone: "America/Los_Angeles",
    lon: -118.24,
    lat: 34.05,
  },
  {
    id: "chicago",
    name: "Chicago",
    country: "United States",
    timeZone: "America/Chicago",
    lon: -87.63,
    lat: 41.88,
  },
  {
    id: "toronto",
    name: "Toronto",
    country: "Canada",
    timeZone: "America/Toronto",
    lon: -79.38,
    lat: 43.65,
  },
  {
    id: "mexico",
    name: "Mexico City",
    country: "Mexico",
    timeZone: "America/Mexico_City",
    lon: -99.13,
    lat: 19.43,
  },
  {
    id: "sao-paulo",
    name: "São Paulo",
    country: "Brazil",
    timeZone: "America/Sao_Paulo",
    lon: -46.63,
    lat: -23.55,
  },
  {
    id: "london",
    name: "London",
    country: "United Kingdom",
    timeZone: "Europe/London",
    lon: -0.13,
    lat: 51.51,
  },
  {
    id: "paris",
    name: "Paris",
    country: "France",
    timeZone: "Europe/Paris",
    lon: 2.35,
    lat: 48.86,
  },
  {
    id: "berlin",
    name: "Berlin",
    country: "Germany",
    timeZone: "Europe/Berlin",
    lon: 13.4,
    lat: 52.52,
  },
  {
    id: "madrid",
    name: "Madrid",
    country: "Spain",
    timeZone: "Europe/Madrid",
    lon: -3.7,
    lat: 40.42,
  },
  { id: "rome", name: "Rome", country: "Italy", timeZone: "Europe/Rome", lon: 12.5, lat: 41.9 },
  {
    id: "moscow",
    name: "Moscow",
    country: "Russia",
    timeZone: "Europe/Moscow",
    lon: 37.62,
    lat: 55.76,
  },
  {
    id: "istanbul",
    name: "Istanbul",
    country: "Turkey",
    timeZone: "Europe/Istanbul",
    lon: 28.98,
    lat: 41.01,
  },
  {
    id: "cairo",
    name: "Cairo",
    country: "Egypt",
    timeZone: "Africa/Cairo",
    lon: 31.24,
    lat: 30.04,
  },
  { id: "dubai", name: "Dubai", country: "UAE", timeZone: "Asia/Dubai", lon: 55.27, lat: 25.2 },
  {
    id: "mumbai",
    name: "Mumbai",
    country: "India",
    timeZone: "Asia/Kolkata",
    lon: 72.88,
    lat: 19.08,
  },
  {
    id: "bangkok",
    name: "Bangkok",
    country: "Thailand",
    timeZone: "Asia/Bangkok",
    lon: 100.5,
    lat: 13.76,
  },
  {
    id: "hcmc",
    name: "Ho Chi Minh City",
    country: "Vietnam",
    timeZone: "Asia/Ho_Chi_Minh",
    lon: 106.7,
    lat: 10.82,
  },
  {
    id: "hanoi",
    name: "Hanoi",
    country: "Vietnam",
    timeZone: "Asia/Bangkok",
    lon: 105.83,
    lat: 21.03,
  },
  {
    id: "singapore",
    name: "Singapore",
    country: "Singapore",
    timeZone: "Asia/Singapore",
    lon: 103.82,
    lat: 1.35,
  },
  {
    id: "beijing",
    name: "Beijing",
    country: "China",
    timeZone: "Asia/Shanghai",
    lon: 116.41,
    lat: 39.9,
  },
  {
    id: "hongkong",
    name: "Hong Kong",
    country: "China",
    timeZone: "Asia/Hong_Kong",
    lon: 114.17,
    lat: 22.32,
  },
  {
    id: "taipei",
    name: "Taipei",
    country: "Taiwan",
    timeZone: "Asia/Taipei",
    lon: 121.57,
    lat: 25.03,
  },
  {
    id: "seoul",
    name: "Seoul",
    country: "South Korea",
    timeZone: "Asia/Seoul",
    lon: 126.98,
    lat: 37.57,
  },
  { id: "tokyo", name: "Tokyo", country: "Japan", timeZone: "Asia/Tokyo", lon: 139.69, lat: 35.69 },
  {
    id: "sydney",
    name: "Sydney",
    country: "Australia",
    timeZone: "Australia/Sydney",
    lon: 151.21,
    lat: -33.87,
  },
  {
    id: "auckland",
    name: "Auckland",
    country: "New Zealand",
    timeZone: "Pacific/Auckland",
    lon: 174.76,
    lat: -36.85,
  },
];

const PREFS_KEY = "sodium_clock_prefs_v1";
const CITIES_KEY = "sodium_clock_world_cities_v1";
const TIMERS_KEY = "sodium_clock_timers_v1";
const ALARMS_KEY = "sodium_clock_alarms_v1";
const FOCUS_KEY = "sodium_clock_focus_v1";
const REMINDERS_KEY = "sodium_clock_reminders_v1";
const EVENTS_KEY = "sodium_clock_events_v1";

export const DEFAULT_CLOCK_PREFS: ClockPreferences = {
  themeOverride: "system",
  hourFormat: "12h",
  soundEnabled: true,
  showSecondsInWorldClock: false,
  defaultFocusMinutes: 30,
};

export function getLocalTimeZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  } catch {
    return "UTC";
  }
}

export function getTodayDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function toDateKey(date: Date): string {
  return getTodayDateKey(date);
}

export function addDaysToDateKey(dateKey: string, deltaDays: number): string {
  const [y, m, d] = dateKey.split("-").map(Number);
  const dt = new Date(y || 2026, (m || 1) - 1, (d || 1) + deltaDays);
  return getTodayDateKey(dt);
}

export interface CalendarGridCell {
  date: Date;
  dateKey: string;
  day: number;
  isCurrentMonth: boolean;
}

/** Builds a 6x7 (42-day) Sunday-first WinUI 3 CalendarView month grid. */
export function getMonthCalendarGrid(year: number, monthIndex: number): CalendarGridCell[] {
  const firstOfMonth = new Date(year, monthIndex, 1);
  const startWeekday = firstOfMonth.getDay();
  const gridStart = new Date(year, monthIndex, 1 - startWeekday);
  const cells: CalendarGridCell[] = [];
  for (let i = 0; i < 42; i++) {
    const dt = new Date(gridStart.getFullYear(), gridStart.getMonth(), gridStart.getDate() + i);
    cells.push({
      date: dt,
      dateKey: getTodayDateKey(dt),
      day: dt.getDate(),
      isCurrentMonth: dt.getFullYear() === year && dt.getMonth() === monthIndex,
    });
  }
  return cells;
}

export function inferLocalCityCoords(
  timeZone: string,
  date: Date = new Date(),
): { lon: number; lat: number } {
  const matched = WORLD_CITY_CATALOG.find((c) => c.timeZone === timeZone);
  if (matched) return { lon: matched.lon, lat: matched.lat };
  const offsetMin = getTimeZoneOffsetMinutes(timeZone, date);
  const lon = Math.max(-165, Math.min(165, (offsetMin / 60) * 15));
  return { lon, lat: 20 };
}

export function getDefaultWorldCities(now: Date = new Date()): WorldCityDef[] {
  const localTz = getLocalTimeZone();
  const localCoords = inferLocalCityCoords(localTz, now);
  return [
    {
      id: "ny",
      name: "New York",
      country: "United States",
      timeZone: "America/New_York",
      lon: -74.01,
      lat: 40.71,
    },
    {
      id: "moscow",
      name: "Moscow",
      country: "Russia",
      timeZone: "Europe/Moscow",
      lon: 37.62,
      lat: 55.76,
    },
    {
      id: "local",
      name: "Local time",
      country: localTz,
      timeZone: localTz,
      lon: localCoords.lon,
      lat: localCoords.lat,
      isLocal: true,
    },
    {
      id: "beijing",
      name: "Beijing",
      country: "China",
      timeZone: "Asia/Shanghai",
      lon: 116.41,
      lat: 39.9,
    },
  ];
}

export const DEFAULT_TIMERS: ClockTimerItem[] = [
  {
    id: "timer-focus-break",
    label: "Quick Break",
    totalSeconds: 300,
    remainingSeconds: 300,
    running: false,
    lastUpdatedAt: 0,
  },
  {
    id: "timer-coffee",
    label: "Pour Over Coffee",
    totalSeconds: 180,
    remainingSeconds: 180,
    running: false,
    lastUpdatedAt: 0,
  },
  {
    id: "timer-study",
    label: "Reading Sprint",
    totalSeconds: 900,
    remainingSeconds: 900,
    running: false,
    lastUpdatedAt: 0,
  },
];

export const DEFAULT_ALARMS: ClockAlarmItem[] = [
  {
    id: "alarm-morning",
    hour: 7,
    minute: 0,
    label: "Morning Wakeup",
    days: [1, 2, 3, 4, 5],
    enabled: true,
    sound: "Chimes",
  },
  {
    id: "alarm-standup",
    hour: 9,
    minute: 30,
    label: "Daily Standup",
    days: [1, 2, 3, 4, 5],
    enabled: false,
    sound: "Xylophone",
  },
  {
    id: "alarm-weekend",
    hour: 8,
    minute: 30,
    label: "Weekend Coffee",
    days: [0, 6],
    enabled: false,
    sound: "Ascending",
  },
];

export function getDefaultFocusState(now: Date = new Date()): FocusSessionState {
  return {
    durationMinutes: 30,
    skipBreaks: false,
    dailyGoalMinutes: 60,
    completedMinutesToday: 15,
    completedDateKey: getTodayDateKey(now),
    streakDays: 3,
    tasks: [
      { id: "task-1", title: "Review project milestones", completed: false },
      { id: "task-2", title: "Draft release summary notes", completed: true },
    ],
  };
}

export function loadClockPreferences(): ClockPreferences {
  if (typeof window === "undefined") return DEFAULT_CLOCK_PREFS;
  try {
    const raw = window.localStorage.getItem(PREFS_KEY);
    if (!raw) return DEFAULT_CLOCK_PREFS;
    return { ...DEFAULT_CLOCK_PREFS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_CLOCK_PREFS;
  }
}

export function saveClockPreferences(prefs: ClockPreferences): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {}
}

export function loadWorldCities(): WorldCityDef[] {
  if (typeof window === "undefined") return getDefaultWorldCities();
  try {
    const raw = window.localStorage.getItem(CITIES_KEY);
    if (!raw) return getDefaultWorldCities();
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) return parsed;
  } catch {}
  return getDefaultWorldCities();
}

export function saveWorldCities(cities: WorldCityDef[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(CITIES_KEY, JSON.stringify(cities));
  } catch {}
}

export function loadTimers(): ClockTimerItem[] {
  if (typeof window === "undefined") return DEFAULT_TIMERS;
  try {
    const raw = window.localStorage.getItem(TIMERS_KEY);
    if (!raw) return DEFAULT_TIMERS;
    const parsed = JSON.parse(raw) as ClockTimerItem[];
    if (Array.isArray(parsed) && parsed.length > 0) {
      const now = Date.now();
      return parsed.map((t) => {
        if (!t.running || !t.lastUpdatedAt) return t;
        const elapsedSec = Math.max(0, Math.floor((now - t.lastUpdatedAt) / 1000));
        const nextRem = Math.max(0, t.remainingSeconds - elapsedSec);
        return {
          ...t,
          remainingSeconds: nextRem,
          running: nextRem > 0 ? t.running : false,
          lastUpdatedAt: now,
        };
      });
    }
  } catch {}
  return DEFAULT_TIMERS;
}

export function saveTimers(timers: ClockTimerItem[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(TIMERS_KEY, JSON.stringify(timers));
  } catch {}
}

export function loadAlarms(): ClockAlarmItem[] {
  if (typeof window === "undefined") return DEFAULT_ALARMS;
  try {
    const raw = window.localStorage.getItem(ALARMS_KEY);
    if (!raw) return DEFAULT_ALARMS;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed;
  } catch {}
  return DEFAULT_ALARMS;
}

export function saveAlarms(alarms: ClockAlarmItem[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(ALARMS_KEY, JSON.stringify(alarms));
  } catch {}
}

export function loadFocusState(): FocusSessionState {
  const fallback = getDefaultFocusState();
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(FOCUS_KEY);
    if (!raw) return fallback;
    const parsed = { ...fallback, ...JSON.parse(raw) } as FocusSessionState;
    const todayKey = getTodayDateKey();
    if (parsed.completedDateKey !== todayKey) {
      return {
        ...parsed,
        completedDateKey: todayKey,
        completedMinutesToday: 0,
      };
    }
    return parsed;
  } catch {
    return fallback;
  }
}

export function saveFocusState(state: FocusSessionState): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(FOCUS_KEY, JSON.stringify(state));
  } catch {}
}

export function getDefaultReminders(now: Date = new Date()): ClockReminderItem[] {
  const today = getTodayDateKey(now);
  const tomorrow = addDaysToDateKey(today, 1);
  const inThreeDays = addDaysToDateKey(today, 3);
  return [
    {
      id: "rem-release-notes",
      title: "Review Sodium 27M1 release checklist",
      notes: "Double-check Dockbar & Preferences shortcuts before Insider flight.",
      dueDate: today,
      dueTime: "16:00",
      priority: "high",
      category: "Sodium",
      completed: false,
      createdAt: now.getTime() - 3600000,
    },
    {
      id: "rem-sync-backups",
      title: "Back up Slateboard & Notes notebooks",
      notes: "Export weekly project drafts into Documents.",
      dueDate: tomorrow,
      dueTime: "10:30",
      priority: "normal",
      category: "Work",
      completed: false,
      createdAt: now.getTime() - 7200000,
    },
    {
      id: "rem-evening-walk",
      title: "Evening walk & screen break",
      dueDate: inThreeDays,
      dueTime: "18:30",
      priority: "low",
      category: "Personal",
      completed: true,
      createdAt: now.getTime() - 86400000,
    },
  ];
}

export function loadReminders(): ClockReminderItem[] {
  const fallback = getDefaultReminders();
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(REMINDERS_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed;
  } catch {}
  return fallback;
}

export function saveReminders(items: ClockReminderItem[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(REMINDERS_KEY, JSON.stringify(items));
  } catch {}
}

export function getDefaultCalendarEvents(now: Date = new Date()): ClockCalendarEventItem[] {
  const today = getTodayDateKey(now);
  const tomorrow = addDaysToDateKey(today, 1);
  const nextWeek = addDaysToDateKey(today, 5);
  return [
    {
      id: "evt-design-sync",
      title: "WinUI 3 Shell Design Sync",
      date: today,
      startTime: "10:00",
      endTime: "11:00",
      allDay: false,
      location: "Sodium Studio · Room 4",
      category: "Sodium",
      description:
        "Align Acrylic surface tokens across Calendar and Clock, Dockbar, and Preferences.",
    },
    {
      id: "evt-deep-work",
      title: "Afternoon Focus & Build Review",
      date: tomorrow,
      startTime: "14:00",
      endTime: "15:30",
      allDay: false,
      location: "Desk workspace",
      category: "Work",
      description: "Audit notifications, quick settings layout, and keyboard shortcuts.",
    },
    {
      id: "evt-weekend-day",
      title: "Creative Showcase Day",
      date: nextWeek,
      startTime: "09:00",
      endTime: "17:00",
      allDay: true,
      location: "Ho Chi Minh City",
      category: "Personal",
      description: "Full-day media demo and photography walkthrough.",
    },
  ];
}

export function loadCalendarEvents(): ClockCalendarEventItem[] {
  const fallback = getDefaultCalendarEvents();
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(EVENTS_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed;
  } catch {}
  return fallback;
}

export function saveCalendarEvents(events: ClockCalendarEventItem[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(EVENTS_KEY, JSON.stringify(events));
  } catch {}
}

/** Returns exact UTC offset in minutes for an IANA timezone at the given Date. */
export function getTimeZoneOffsetMinutes(timeZone: string, date: Date): number {
  try {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone,
      hour12: false,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    }).formatToParts(date);

    const map: Record<string, number> = {};
    for (const p of parts) {
      if (p.type !== "literal") map[p.type] = Number(p.value);
    }
    const hour = map.hour === 24 ? 0 : map.hour;
    const asUtc = Date.UTC(map.year, map.month - 1, map.day, hour, map.minute, map.second);
    const utcNow = Date.UTC(
      date.getUTCFullYear(),
      date.getUTCMonth(),
      date.getUTCDate(),
      date.getUTCHours(),
      date.getUTCMinutes(),
      date.getUTCSeconds(),
    );
    return Math.round((asUtc - utcNow) / 60000);
  } catch {
    return -date.getTimezoneOffset();
  }
}

export interface FormattedWorldCity {
  timeMain: string;
  meridiem: string;
  dateText: string;
  diffText: string;
  fullRightLabel: string;
  isDaylight: boolean;
  hour24: number;
}

export function formatWorldClockCity(
  city: WorldCityDef,
  baseDate: Date,
  localTimeZone: string,
  hourFormat: "12h" | "24h",
  showSeconds = false,
): FormattedWorldCity {
  const tz = city.isLocal ? localTimeZone : city.timeZone;
  let hour24 = baseDate.getHours();
  let minute = baseDate.getMinutes();
  let second = baseDate.getSeconds();
  let month = baseDate.getMonth() + 1;
  let day = baseDate.getDate();
  let year = baseDate.getFullYear();

  try {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: tz,
      hour12: false,
      year: "numeric",
      month: "numeric",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    }).formatToParts(baseDate);
    const map: Record<string, number> = {};
    for (const p of parts) {
      if (p.type !== "literal") map[p.type] = Number(p.value);
    }
    hour24 = map.hour === 24 ? 0 : map.hour;
    minute = map.minute;
    second = map.second;
    month = map.month;
    day = map.day;
    year = map.year;
  } catch {}

  const pad2 = (n: number) => String(n).padStart(2, "0");
  const secSuffix = showSeconds ? `:${pad2(second)}` : "";

  let timeMain: string;
  let meridiem = "";
  if (hourFormat === "24h") {
    timeMain = `${pad2(hour24)}:${pad2(minute)}${secSuffix}`;
  } else {
    meridiem = hour24 >= 12 ? "PM" : "AM";
    const h12 = hour24 % 12 || 12;
    timeMain = `${h12}:${pad2(minute)}${secSuffix}`;
  }

  const dateText = `${month}/${day}/${year}`;

  const localOffsetMin = getTimeZoneOffsetMinutes(localTimeZone, baseDate);
  const cityOffsetMin = getTimeZoneOffsetMinutes(tz, baseDate);
  const diffMin = cityOffsetMin - localOffsetMin;

  let diffText = "";
  if (!city.isLocal && diffMin !== 0) {
    const sign = diffMin > 0 ? "+" : "-";
    const absMin = Math.abs(diffMin);
    if (absMin % 60 === 0) {
      const hrs = absMin / 60;
      diffText = `${sign}${hrs} ${hrs === 1 ? "hr" : "hrs"}`;
    } else {
      const hrs = Math.floor(absMin / 60);
      const mins = absMin % 60;
      diffText = hrs > 0 ? `${sign}${hrs}h ${mins}m` : `${sign}${mins} mins`;
    }
  }

  const fullRightLabel = diffText ? `${dateText}, ${diffText}` : dateText;
  const isDaylight = hour24 >= 6 && hour24 < 18;

  return {
    timeMain,
    meridiem,
    dateText,
    diffText,
    fullRightLabel,
    isDaylight,
    hour24,
  };
}

export function formatTimerSeconds(totalSec: number): string {
  const safe = Math.max(0, Math.floor(totalSec));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  const p = (n: number) => String(n).padStart(2, "0");
  return `${p(hrs)}:${p(mins)}:${p(secs)}`;
}

export function formatStopwatchMs(ms: number): { main: string; centiseconds: string } {
  const safe = Math.max(0, Math.floor(ms));
  const totalSec = Math.floor(safe / 1000);
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  const cs = Math.floor((safe % 1000) / 10);
  const p = (n: number) => String(n).padStart(2, "0");
  return {
    main: `${p(hrs)}:${p(mins)}:${p(secs)}`,
    centiseconds: `.${p(cs)}`,
  };
}

export function formatAlarmTime(
  hour24: number,
  minute: number,
  hourFormat: "12h" | "24h",
): { time: string; meridiem: string } {
  const pad2 = (n: number) => String(n).padStart(2, "0");
  if (hourFormat === "24h") {
    return { time: `${pad2(hour24)}:${pad2(minute)}`, meridiem: "" };
  }
  const meridiem = hour24 >= 12 ? "PM" : "AM";
  const h12 = hour24 % 12 || 12;
  return { time: `${h12}:${pad2(minute)}`, meridiem };
}

export function doesAlarmMatchMinute(alarm: ClockAlarmItem, now: Date): boolean {
  if (!alarm.enabled) return false;
  if (alarm.hour !== now.getHours() || alarm.minute !== now.getMinutes()) return false;
  if (alarm.days.length === 0) return true;
  return alarm.days.includes(now.getDay());
}

/** Projects geographic (lon, lat) onto our custom equirectangular map viewBox (1000 x 420). */
export function projectLonLatToMap(
  lon: number,
  lat: number,
  width = 1000,
  height = 420,
): { x: number; y: number } {
  const clampedLon = Math.max(-180, Math.min(180, lon));
  const clampedLat = Math.max(-60, Math.min(82, lat));
  const x = ((clampedLon + 180) / 360) * width;
  const y = ((82 - clampedLat) / 142) * height;
  return { x, y };
}

/** Generates a smooth SVG path representing Earth's night-side terminator shadow for a given UTC Date. */
export function computeSolarTerminatorSvgPath(date: Date, width = 1000, height = 420): string {
  const utcHours = date.getUTCHours() + date.getUTCMinutes() / 60 + date.getUTCSeconds() / 3600;
  // Subsolar longitude moves 15 deg per hour from 0 at 12:00 UTC
  const sunLon = (12 - utcHours) * 15;
  // Approximate solar declination by day of year (-23.44 .. +23.44 deg)
  const startOfYear = Date.UTC(date.getUTCFullYear(), 0, 0);
  const dayOfYear = Math.floor((date.getTime() - startOfYear) / 86400000);
  const declRad = ((-23.44 * Math.PI) / 180) * Math.cos(((2 * Math.PI) / 365) * (dayOfYear + 10));

  const points: Array<{ x: number; y: number }> = [];
  const tanDecl =
    Math.abs(Math.tan(declRad)) < 0.01 ? 0.01 * (declRad >= 0 ? 1 : -1) : Math.tan(declRad);

  for (let i = 0; i <= 72; i++) {
    const lon = -180 + (i / 72) * 360;
    const dLonRad = ((lon - sunLon) * Math.PI) / 180;
    const latRad = Math.atan(-Math.cos(dLonRad) / tanDecl);
    const latDeg = (latRad * 180) / Math.PI;
    points.push(projectLonLatToMap(lon, latDeg, width, height));
  }

  // Shade the winter/night pole hemisphere cleanly
  const shadeBottom = declRad >= 0;
  const startEdgeY = shadeBottom ? height : 0;
  const dParts = [`M 0 ${startEdgeY}`];
  for (const pt of points) {
    dParts.push(`L ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`);
  }
  dParts.push(`L ${width} ${startEdgeY} Z`);
  return dParts.join(" ");
}

/** Plays a soft Fluent chime using Web Audio API; fails silently if unavailable. */
export function playClockChime(): void {
  if (typeof window === "undefined") return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const notes = [587.33, 880, 1174.66];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now + idx * 0.14);
      gain.gain.setValueAtTime(0.0001, now + idx * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.14, now + idx * 0.14 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.14 + 0.55);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.14);
      osc.stop(now + idx * 0.14 + 0.6);
    });
    window.setTimeout(() => {
      void ctx.close().catch(() => {});
    }, 1500);
  } catch {}
}
