import { describe, expect, it, beforeEach, vi } from "vitest";
import { render, cleanup, screen, fireEvent } from "@testing-library/react";
import { SparkleOOBE } from "./SparkleOOBE";
import { WINDOWS_WALLPAPERS } from "../constants/wallpapers";
import {
  DEFAULT_SETTINGS,
  resolveDesktopWallpaper,
  updateGlobalSetting,
} from "../hooks/useSettings";

describe("SparkleOOBE wallpaper synchronization", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.stubGlobal(
      "ResizeObserver",
      class {
        observe() {}
        unobserve() {}
        disconnect() {}
      },
    );
  });

  it("syncs the OOBE background wallpaper with the configured desktop wallpaper", () => {
    updateGlobalSetting("windowsWallpaper", "bubbly-glass-dark");
    const expectedUrl = resolveDesktopWallpaper({
      ...DEFAULT_SETTINGS,
      windowsWallpaper: "bubbly-glass-dark",
    }).image;

    render(<SparkleOOBE isOpen={true} onComplete={vi.fn()} navigate={vi.fn()} />);

    const root = document.getElementById("sparkle-oobe-root");
    expect(root).not.toBeNull();
    expect(root?.style.backgroundImage).toContain(expectedUrl);

    cleanup();

    updateGlobalSetting("windowsWallpaper", "bubbly-glass-light");
    const updatedUrl = resolveDesktopWallpaper({
      ...DEFAULT_SETTINGS,
      windowsWallpaper: "bubbly-glass-light",
    }).image;

    render(<SparkleOOBE isOpen={true} onComplete={vi.fn()} navigate={vi.fn()} />);

    const updatedRoot = document.getElementById("sparkle-oobe-root");
    expect(updatedRoot?.style.backgroundImage).toContain(updatedUrl);
  });

  it("starts on 'Choose a background for your desktop' with Bubbly Glass wallpapers and device import", () => {
    render(<SparkleOOBE isOpen={true} onComplete={vi.fn()} navigate={vi.fn()} />);

    expect(
      screen.getByRole("heading", { name: "Choose a background for your desktop" }),
    ).toBeTruthy();

    expect(WINDOWS_WALLPAPERS.some((w) => /waves/i.test(w.label) || /waves/i.test(w.id))).toBe(
      false,
    );

    const bubblyDark = WINDOWS_WALLPAPERS.find((w) => w.id === "bubbly-glass-dark");
    expect(bubblyDark).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: /Bubbly Glass Dark/i }));

    const root = document.getElementById("sparkle-oobe-root");
    expect(root?.style.backgroundImage).toContain(bubblyDark!.image);

    expect(screen.getByRole("button", { name: /Import image from device/i })).toBeTruthy();
  });

  it("completes the 'Just a moment...' step transition quickly (1.2s)", async () => {
    render(<SparkleOOBE isOpen={true} onComplete={vi.fn()} navigate={vi.fn()} />);

    fireEvent.click(screen.getByRole("button", { name: /^Next$/i }));

    expect(await screen.findByText("Just a moment...", {}, { timeout: 1000 })).toBeTruthy();
    expect(
      await screen.findByRole(
        "heading",
        { name: /Choose app theme preferences/i },
        { timeout: 2500 },
      ),
    ).toBeTruthy();
  });

  it("always switches to light mode when OOBE is open even if dark mode was active", () => {
    updateGlobalSetting("theme", "dark");
    expect(document.documentElement.classList.contains("dark")).toBe(true);

    render(<SparkleOOBE isOpen={true} onComplete={vi.fn()} navigate={vi.fn()} />);

    expect(document.documentElement.classList.contains("dark")).toBe(false);
    expect(document.documentElement.classList.contains("light-mode")).toBe(true);
    const saved = JSON.parse(localStorage.getItem("waves_system_settings") || "{}") as {
      theme?: string;
    };
    expect(saved.theme).toBe("light");
  });

  it("renders the OOBE setup window with 80% opacity backdrop blur and Day/Night mode labels", async () => {
    render(<SparkleOOBE isOpen={true} onComplete={vi.fn()} navigate={vi.fn()} />);

    const oobeWindow = document.querySelector('[data-oobe-window="true"]') as HTMLElement | null;
    expect(oobeWindow).not.toBeNull();
    expect(oobeWindow?.className).toContain("bg-white/80");
    expect(oobeWindow?.className).toContain("backdrop-blur-2xl");
    expect(oobeWindow?.style.backgroundColor).toBe("rgba(255, 255, 255, 0.8)");

    fireEvent.click(screen.getByRole("button", { name: /^Next$/i }));
    expect(await screen.findByText("Day mode", {}, { timeout: 2500 })).toBeTruthy();
    expect(screen.getByText("Night mode")).toBeTruthy();
  });
});
