import { describe, expect, it } from "vitest";
import {
  computeSolarTerminatorSvgPath,
  doesAlarmMatchMinute,
  formatAlarmTime,
  formatStopwatchMs,
  formatTimerSeconds,
  formatWorldClockCity,
  getDefaultCalendarEvents,
  getDefaultReminders,
  getDefaultWorldCities,
  getMonthCalendarGrid,
  getTodayDateKey,
  loadCalendarEvents,
  loadReminders,
  projectLonLatToMap,
  saveCalendarEvents,
  saveReminders,
  type ClockAlarmItem,
  type WorldCityDef,
} from "./clockStorage";
import { START_APPS } from "../data/startApps";
import { getStartAppIdForRoute } from "../components/StartAppIcons";
import { isWindowSidebarExcludedRoute } from "../components/WindowFrame";
import { getAppGroup, getAppLaunchRoute } from "../utils/windowInstances";

describe("clockStorage & Clock OS integration", () => {
  it("formats world clock city times and relative offsets accurately", () => {
    // 2026-12-01 06:43:00 UTC
    const date = new Date("2026-12-01T06:43:00Z");
    const ny: WorldCityDef = {
      id: "ny",
      name: "New York",
      country: "United States",
      timeZone: "America/New_York",
      lon: -74.01,
      lat: 40.71,
    };
    const localBkk: WorldCityDef = {
      id: "local",
      name: "Local time",
      country: "Asia/Bangkok",
      timeZone: "Asia/Bangkok",
      lon: 106.7,
      lat: 10.82,
      isLocal: true,
    };
    const beijing: WorldCityDef = {
      id: "beijing",
      name: "Beijing",
      country: "China",
      timeZone: "Asia/Shanghai",
      lon: 116.41,
      lat: 39.9,
    };

    const nyFmt = formatWorldClockCity(ny, date, "Asia/Bangkok", "12h");
    expect(nyFmt.timeMain).toBe("1:43");
    expect(nyFmt.meridiem).toBe("AM");
    expect(nyFmt.diffText).toBe("-12 hrs");
    expect(nyFmt.isDaylight).toBe(false);

    const localFmt = formatWorldClockCity(localBkk, date, "Asia/Bangkok", "12h");
    expect(localFmt.timeMain).toBe("1:43");
    expect(localFmt.meridiem).toBe("PM");
    expect(localFmt.diffText).toBe("");
    expect(localFmt.isDaylight).toBe(true);

    const bjFmt = formatWorldClockCity(beijing, date, "Asia/Bangkok", "24h", true);
    expect(bjFmt.timeMain).toBe("14:43:00");
    expect(bjFmt.meridiem).toBe("");
    expect(bjFmt.diffText).toBe("+1 hr");
  });

  it("formats timer seconds and stopwatch milliseconds cleanly", () => {
    expect(formatTimerSeconds(0)).toBe("00:00:00");
    expect(formatTimerSeconds(3661)).toBe("01:01:01");

    expect(formatStopwatchMs(0)).toEqual({ main: "00:00:00", centiseconds: ".00" });
    expect(formatStopwatchMs(65430)).toEqual({ main: "00:01:05", centiseconds: ".43" });
  });

  it("matches alarms by enabled status, hour, minute, and weekday", () => {
    const alarm: ClockAlarmItem = {
      id: "a1",
      hour: 7,
      minute: 30,
      label: "Morning",
      days: [1, 2, 3, 4, 5],
      enabled: true,
      sound: "Chimes",
    };

    // Tuesday 2026-12-01 07:30 local
    const tueMorning = new Date(2026, 11, 1, 7, 30, 0);
    expect(doesAlarmMatchMinute(alarm, tueMorning)).toBe(true);

    // Sunday 2026-11-29 07:30 local
    const sunMorning = new Date(2026, 10, 29, 7, 30, 0);
    expect(doesAlarmMatchMinute(alarm, sunMorning)).toBe(false);

    expect(formatAlarmTime(19, 5, "12h")).toEqual({ time: "7:05", meridiem: "PM" });
    expect(formatAlarmTime(19, 5, "24h")).toEqual({ time: "19:05", meridiem: "" });
  });

  it("projects coordinates and generates valid solar night terminator path", () => {
    const pt = projectLonLatToMap(0, 11, 1000, 420);
    expect(pt.x).toBe(500);
    expect(pt.y).toBeCloseTo(210, 1);

    const path = computeSolarTerminatorSvgPath(new Date("2026-12-01T06:43:00Z"), 1000, 420);
    expect(path.startsWith("M 0 ")).toBe(true);
    expect(path.endsWith(" Z")).toBe(true);

    const defaults = getDefaultWorldCities();
    expect(defaults.some((c) => c.isLocal)).toBe(true);
  });

  it("registers Calendar and Clock app in Start menu, window framing, and route matching", () => {
    const entry = START_APPS.find((a) => a.id === "app-clock");
    expect(entry).toBeDefined();
    expect(entry?.label).toBe("Calendar and Clock");
    expect(entry?.route).toBe("/clock");

    expect(getStartAppIdForRoute("/clock")).toBe("app-clock");
    expect(isWindowSidebarExcludedRoute("/clock")).toBe(true);
    expect(getAppGroup("/clock")).toBe("clock");
    expect(getAppLaunchRoute("/clock")).toBe("/clock");
  });

  it("builds a 42-cell month calendar grid and persists reminders and calendar events", () => {
    localStorage.clear();
    const grid = getMonthCalendarGrid(2026, 11); // December 2026
    expect(grid).toHaveLength(42);
    expect(grid.filter((c) => c.isCurrentMonth)).toHaveLength(31);
    expect(grid.find((c) => c.dateKey === "2026-12-01")?.isCurrentMonth).toBe(true);

    const defaultsReminders = getDefaultReminders(new Date("2026-12-01T09:00:00"));
    expect(defaultsReminders.length).toBeGreaterThan(0);
    saveReminders([
      {
        id: "rem-custom-1",
        title: "Verify release checklist",
        notes: "",
        dueDate: getTodayDateKey(new Date("2026-12-01T09:00:00")),
        dueTime: "10:30",
        priority: "high",
        category: "Work",
        completed: false,
      },
    ]);
    expect(loadReminders()).toHaveLength(1);
    expect(loadReminders()[0]?.title).toBe("Verify release checklist");

    const defaultEvents = getDefaultCalendarEvents(new Date("2026-12-01T09:00:00"));
    expect(defaultEvents.length).toBeGreaterThan(0);
    saveCalendarEvents([
      {
        id: "evt-custom-1",
        title: "WinUI 3 Design Review",
        dateKey: "2026-12-05",
        startTime: "14:00",
        endTime: "15:00",
        allDay: false,
        location: "Studio A",
        category: "Work",
        description: "Review calendar layout",
      },
    ]);
    expect(loadCalendarEvents()).toHaveLength(1);
    expect(loadCalendarEvents()[0]?.location).toBe("Studio A");
  });
});
