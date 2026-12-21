import { describe, expect, it } from "vitest";
import {
  matchNaturalLanguageIntents,
  resolveDynamicSearchPreview,
  type DynamicPreviewContext,
} from "../naturalLanguageSearch";

const BASE_CONTEXT: DynamicPreviewContext = {
  settings: {
    theme: "dark",
    spatialGlass: true,
    floatBar: true,
    mousePointerSize: 1,
  },
  pcQuick: {
    brightness: 82,
    soundVolume: 74,
    soundMuted: false,
    nightLight: false,
    bluetoothEnabled: true,
    airplaneMode: false,
    energySaver: true,
  },
  odion: {
    mobileHotspot: false,
    use24HourClock: false,
  },
  activeCityWeather: {
    id: "hanoi",
    city: "Hà Nội",
    temp: 24,
    condition: "cloudy",
    conditionLabel: "Partly cloudy",
    weatherCode: 2,
    isDay: true,
    daily: [{ high: 27, low: 20 }],
  },
};

describe("matchNaturalLanguageIntents", () => {
  it("matches user examples and expanded keywords to the right apps", () => {
    expect(matchNaturalLanguageIntents("set an alarm")[0]?.route).toBe("/clock");
    expect(matchNaturalLanguageIntents("what's the weather like")[0]?.route).toBe("/weather");
    expect(matchNaturalLanguageIntents("i want to watch tv")[0]?.route).toBe("/live-tv");
    expect(matchNaturalLanguageIntents("write a note")[0]?.route).toBe("/notepad");
    expect(matchNaturalLanguageIntents("play games")[0]?.route).toBe("/craftmine");
    expect(matchNaturalLanguageIntents("organize files")[0]?.route).toBe("/file-explorer");
    expect(matchNaturalLanguageIntents("give feedback")[0]?.route).toBe("/feedback");

    for (const kw of [
      "weather",
      "degree",
      "temp",
      "hot",
      "cold",
      "warm",
      "wind",
      "rain",
      "sun",
      "moon",
    ]) {
      expect(matchNaturalLanguageIntents(kw)[0]?.route).toBe("/weather");
    }
    for (const kw of [
      "clock",
      "time",
      "date",
      "day",
      "month",
      "year",
      "week",
      "minute",
      "hour",
      "seconds",
    ]) {
      expect(matchNaturalLanguageIntents(kw)[0]?.route).toBe("/clock");
    }
    for (const kw of [
      "brightness",
      "bright",
      "dim",
      "volume",
      "sound",
      "loud",
      "hear",
      "unclear",
      "clear",
    ]) {
      expect(matchNaturalLanguageIntents(kw)[0]?.route).toBe("/project-odion");
    }
    for (const kw of [
      "task",
      "cpu",
      "process",
      "performance",
      "services",
      "startup",
      "memory",
      "disk",
      "gpu",
    ]) {
      expect(matchNaturalLanguageIntents(kw)[0]?.route).toBe("/activity-monitor");
    }
    expect(matchNaturalLanguageIntents("photopea")[0]?.route).not.toBe("/weather");
    expect(
      matchNaturalLanguageIntents("floating taskbar").some((m) => m.route === "/activity-monitor"),
    ).toBe(false);
  });
});

describe("resolveDynamicSearchPreview", () => {
  it("builds a weather preview card for San Diego queries, active city, and expanded weather keywords", () => {
    const sanDiego = resolveDynamicSearchPreview("weather in San Diego", BASE_CONTEXT);
    expect(sanDiego?.kind).toBe("weather");
    if (sanDiego?.kind === "weather") {
      expect(sanDiego.cityName).toBe("San Diego");
      expect(sanDiego.tempF).toBe(66);
      expect(sanDiego.ctaLabel).toBe("Open");
    }

    const active = resolveDynamicSearchPreview("what's the weather like", BASE_CONTEXT);
    expect(active?.kind).toBe("weather");
    if (active?.kind === "weather") {
      expect(active.cityName).toBe("Hà Nội");
      expect(active.tempC).toBe(24);
    }

    for (const kw of ["degree", "temp", "hot", "cold", "warm", "wind", "rain", "sun", "moon"]) {
      expect(resolveDynamicSearchPreview(kw, BASE_CONTEXT)?.kind).toBe("weather");
    }
    expect(resolveDynamicSearchPreview("photopea", BASE_CONTEXT)).toBeNull();
  });

  it("builds a clock preview card for clock/time/date keywords", () => {
    for (const kw of [
      "clock",
      "time",
      "date",
      "day",
      "month",
      "year",
      "week",
      "minute",
      "hour",
      "seconds",
    ]) {
      const preview = resolveDynamicSearchPreview(kw, BASE_CONTEXT);
      expect(preview?.kind).toBe("clock");
    }
  });

  it("builds interactive action previews for cursor size, brightness, volume, and toggles", () => {
    const cursor = resolveDynamicSearchPreview("make cursor bigger", BASE_CONTEXT);
    expect(cursor?.kind).toBe("action");
    if (cursor?.kind === "action") {
      expect(cursor.title).toBe("Increase mouse cursor size");
      expect(cursor.controlType).toBe("slider");
      expect(cursor.ctaLabel).toBe("Increase");
    }

    const nightLight = resolveDynamicSearchPreview("turn on night light", BASE_CONTEXT);
    expect(nightLight?.kind).toBe("action");
    if (nightLight?.kind === "action") {
      expect(nightLight.title).toBe("Night light");
      expect(nightLight.controlType).toBe("toggle");
      expect(nightLight.ctaLabel).toBe("Turn on");
    }

    for (const kw of ["brightness", "bright", "dim"]) {
      const p = resolveDynamicSearchPreview(kw, BASE_CONTEXT);
      expect(p?.kind).toBe("action");
      if (p?.kind === "action") expect(p.actionTarget).toBe("brightness");
    }

    for (const kw of ["volume", "sound", "loud", "hear", "unclear", "clear"]) {
      const p = resolveDynamicSearchPreview(kw, BASE_CONTEXT);
      expect(p?.kind).toBe("action");
      if (p?.kind === "action") expect(p.actionTarget).toBe("soundVolume");
    }
  });

  it("builds task manager and power preview cards for respective keywords", () => {
    for (const kw of [
      "task",
      "cpu",
      "process",
      "performance",
      "services",
      "startup",
      "memory",
      "disk",
      "gpu",
    ]) {
      expect(resolveDynamicSearchPreview(kw, BASE_CONTEXT)?.kind).toBe("task-manager");
    }

    const shutdown = resolveDynamicSearchPreview("shutdown", BASE_CONTEXT);
    expect(shutdown?.kind).toBe("power");
    if (shutdown?.kind === "power") expect(shutdown.primaryAction).toBe("shutdown");

    const restart = resolveDynamicSearchPreview("restart", BASE_CONTEXT);
    expect(restart?.kind).toBe("power");
    if (restart?.kind === "power") expect(restart.primaryAction).toBe("restart");

    const lock = resolveDynamicSearchPreview("lock", BASE_CONTEXT);
    expect(lock?.kind).toBe("power");
    if (lock?.kind === "power") expect(lock.primaryAction).toBe("lock");

    const power = resolveDynamicSearchPreview("power", BASE_CONTEXT);
    expect(power?.kind).toBe("power");
    if (power?.kind === "power") expect(power.mode).toBe("power");
  });

  it("matches magnify, magnifying, magnification, zoom, and scale to Dockbar magnification action", () => {
    for (const kw of ["magnify", "magnifying", "magnification", "zoom", "scale"]) {
      const intents = matchNaturalLanguageIntents(kw);
      expect(intents[0]?.aspectId).toBe("flag-dockbar-magnification");
      expect(intents[0]?.title).toBe("Dockbar magnification");

      const preview = resolveDynamicSearchPreview(kw, BASE_CONTEXT);
      expect(preview?.kind).toBe("action");
      if (preview?.kind === "action") {
        expect(preview.title).toBe("Dockbar magnification");
        expect(preview.actionTarget).toBe("dockbarMagnification");
        expect(preview.controlType).toBe("toggle");
        expect(preview.settingsSection).toBe("personalization");
        expect(preview.secondarySlider).toEqual({
          label: "Magnification size",
          value: 150,
          min: 115,
          max: 200,
          step: 1,
          unitSuffix: "%",
          actionTarget: "dockbarMagnificationScale",
        });
      }
    }
  });
});
