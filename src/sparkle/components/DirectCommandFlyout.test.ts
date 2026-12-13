import { describe, expect, it } from "vitest";
import { resolveLegacyLaunchTarget } from "./DirectCommandFlyout";

describe("resolveLegacyLaunchTarget (/launch-legacy)", () => {
  it("resolves photos variants to /gallery (Photos (Legacy))", () => {
    expect(resolveLegacyLaunchTarget("photos")).toEqual({
      kind: "route",
      route: "/gallery",
      label: "Photos (Legacy)",
    });
    expect(resolveLegacyLaunchTarget("/photos")).toEqual({
      kind: "route",
      route: "/gallery",
      label: "Photos (Legacy)",
    });
    expect(resolveLegacyLaunchTarget("Photos (Legacy)")).toEqual({
      kind: "route",
      route: "/gallery",
      label: "Photos (Legacy)",
    });
  });

  it("returns null for removed legacy Settings targets", () => {
    expect(resolveLegacyLaunchTarget("settings-1")).toBeNull();
    expect(resolveLegacyLaunchTarget("settings-2")).toBeNull();
    expect(resolveLegacyLaunchTarget("pc-settings")).toBeNull();
  });

  it("resolves spotlight variants to /search (Spotlight Search)", () => {
    expect(resolveLegacyLaunchTarget("spotlight")).toEqual({
      kind: "route",
      route: "/search",
      label: "Spotlight Search",
    });
    expect(resolveLegacyLaunchTarget("Spotlight Search")).toEqual({
      kind: "route",
      route: "/search",
      label: "Spotlight Search",
    });
  });

  it("resolves discord to external Discord invite URL", () => {
    expect(resolveLegacyLaunchTarget("discord")).toEqual({
      kind: "external",
      url: "https://discord.gg/wcdjaDDayK",
      label: "Discord",
    });
  });

  it("returns null for empty or unrecognized targets", () => {
    expect(resolveLegacyLaunchTarget("")).toBeNull();
    expect(resolveLegacyLaunchTarget("unknown-app")).toBeNull();
  });
});
