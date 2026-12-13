import { beforeEach, describe, expect, it, vi } from "vitest";
import { START_APPS } from "../data/startApps";
import { getStartAppIdForRoute } from "../components/StartAppIcons";
import {
  DEFAULT_PHOTO_ALBUMS,
  DEFAULT_PHOTO_FOLDERS,
  DEFAULT_PHOTOS_ITEMS,
  formatPhotoDateLabel,
  formatStorageBytes,
  formatVideoDuration,
} from "./photosStorage";
import {
  DEFAULT_PHOTOS_PREFS,
  loadPhotosPreferences,
  PHOTOS_PREFS_KEY,
  savePhotosPreferences,
} from "../components/photos/PhotosDialogs";

describe("photosStorage helpers and defaults", () => {
  it("formats video durations cleanly", () => {
    expect(formatVideoDuration(undefined)).toBe("0:00");
    expect(formatVideoDuration(0)).toBe("0:00");
    expect(formatVideoDuration(9)).toBe("0:09");
    expect(formatVideoDuration(75)).toBe("1:15");
  });

  it("formats storage sizes cleanly across KB, MB, and GB", () => {
    expect(formatStorageBytes(0)).toBe("0 MB");
    expect(formatStorageBytes(5120)).toBe("5 KB");
    expect(formatStorageBytes(2.5 * 1024 * 1024)).toBe("2.5 MB");
    expect(formatStorageBytes(2.2 * 1024 * 1024 * 1024)).toBe("2.20 GB");
  });

  it("formats photo date labels in US long month format", () => {
    const label = formatPhotoDateLabel(new Date("2022-06-21T12:00:00Z"));
    expect(label).toContain("2022");
    expect(label).toContain("June");
  });

  it("provides separate WinUI 3 default folders, albums, photos, and videos without OneDrive", () => {
    expect(DEFAULT_PHOTO_FOLDERS.map((f) => f.id)).toEqual([
      "folder-desktop",
      "folder-downloads",
      "folder-icloud",
      "folder-pictures",
    ]);
    expect(DEFAULT_PHOTO_FOLDERS.some((f) => /onedrive/i.test(f.name))).toBe(false);
    expect(DEFAULT_PHOTOS_ITEMS.some((i) => (i.source as string) === "onedrive")).toBe(false);
    expect(DEFAULT_PHOTO_ALBUMS.some((a) => a.isShared)).toBe(true);
    expect(DEFAULT_PHOTO_ALBUMS.some((a) => !a.isShared)).toBe(true);
    expect(DEFAULT_PHOTOS_ITEMS.some((i) => i.type === "image")).toBe(true);
    expect(DEFAULT_PHOTOS_ITEMS.some((i) => i.type === "video")).toBe(true);
  });
});

describe("Photos app registration and separation from Photos (Legacy)", () => {
  it("registers app-photos separately from app-gallery", () => {
    const photosApp = START_APPS.find((app) => app.id === "app-photos");
    const galleryApp = START_APPS.find((app) => app.id === "app-gallery");
    expect(photosApp).toBeDefined();
    expect(galleryApp).toBeDefined();
    expect(photosApp?.label).toBe("Photos");
    expect(photosApp?.route).toBe("/photos");
    expect(galleryApp?.label).toBe("Photos (Legacy)");
    expect(galleryApp?.route).toBe("/gallery");
    expect(getStartAppIdForRoute("/photos")).toBe("app-photos");
    expect(getStartAppIdForRoute("/gallery")).toBe("app-gallery");
  });
});

describe("Photos preferences persistence", () => {
  beforeEach(() => {
    const store = new Map<string, string>();
    vi.stubGlobal("localStorage", {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => {
        store.set(key, value);
      },
      removeItem: (key: string) => {
        store.delete(key);
      },
    });
  });

  it("returns defaults when unset and round-trips saved preferences", () => {
    expect(loadPhotosPreferences()).toEqual(DEFAULT_PHOTOS_PREFS);
    savePhotosPreferences({
      themeOverride: "dark",
      layoutMode: "square",
      density: "compact",
      showBadges: false,
      autoPlayVideos: false,
    });
    expect(loadPhotosPreferences()).toEqual({
      themeOverride: "dark",
      layoutMode: "square",
      density: "compact",
      showBadges: false,
      autoPlayVideos: false,
    });
    localStorage.setItem(PHOTOS_PREFS_KEY, "{invalid json");
    expect(loadPhotosPreferences()).toEqual(DEFAULT_PHOTOS_PREFS);
  });
});
