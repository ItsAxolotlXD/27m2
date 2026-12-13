import { describe, expect, it } from "vitest";
import { findViveFeatureById, getViveFeatureId, getViveFeatures } from "./viveFeatures";
import { DEFAULT_SETTINGS } from "../hooks/useSettings";

describe("Vive Features registry & defaults", () => {
  it("registers all 5 active Vive features with unique 8-digit IDs", () => {
    const features = getViveFeatures();
    expect(features.map((f) => f.key)).toEqual([
      "nativeKeyboard",
      "useFlumojs",
      "floatBar",
      "naturalLanguageSearchIndex",
      "dynamicSearchPreviews",
    ]);

    const ids = features.map((f) => f.id);
    for (const id of ids) {
      expect(id).toMatch(/^\d{8}$/);
      expect(findViveFeatureById(id)).toBeDefined();
    }
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("excludes retired features from the Vive Features list", () => {
    const retiredKeys = [
      "tabbedSparkle",
      "refreshedSearchIcon",
      "dynamicSidebarIcons",
      "animatedBootScreen",
      "startLayoutConcept",
      "winUIDropdownMenus",
      "updatedFluentIcons",
      "discoverFunctional",
    ] as const;

    for (const key of retiredKeys) {
      expect(getViveFeatureId(key)).toBeUndefined();
    }
  });

  it("keeps graduated features enabled by default and retired ungraduated features disabled", () => {
    expect(DEFAULT_SETTINGS.refreshedSearchIcon).toBe(true);
    expect(DEFAULT_SETTINGS.startLayoutConcept).toBe(true);
    expect(DEFAULT_SETTINGS.winUIDropdownMenus).toBe(true);
    expect(DEFAULT_SETTINGS.updatedFluentIcons).toBe(true);

    expect(DEFAULT_SETTINGS.tabbedSparkle).toBe(false);
    expect(DEFAULT_SETTINGS.dynamicSidebarIcons).toBe(false);
    expect(DEFAULT_SETTINGS.animatedBootScreen).toBe(false);
    expect(DEFAULT_SETTINGS.discoverFunctional).toBe(false);
  });
});

describe("Natural Language Searching Vive feature", () => {
  it("is registered with an 8-digit ID", () => {
    const id = getViveFeatureId("naturalLanguageSearchIndex");
    expect(id).toMatch(/^\d{8}$/);
    expect(findViveFeatureById(id ?? "")?.name).toBe("Natural Language Searching");
  });

  it("is enabled by default", () => {
    expect(DEFAULT_SETTINGS.naturalLanguageSearchIndex).toBe(true);
  });
});

describe("Dynamic Search Previews Vive feature", () => {
  it("is registered with an 8-digit ID", () => {
    const id = getViveFeatureId("dynamicSearchPreviews");
    expect(id).toMatch(/^\d{8}$/);
    expect(findViveFeatureById(id ?? "")?.name).toBe("Dynamic Search Previews");
  });

  it("is enabled by default", () => {
    expect(DEFAULT_SETTINGS.dynamicSearchPreviews).toBe(true);
  });
});
