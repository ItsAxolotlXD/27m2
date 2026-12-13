import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { START_APPS } from "../data/startApps";
import { updateGlobalSetting } from "../hooks/useSettings";
import { getStartAppIdForRoute } from "./StartAppIcons";
import { getAppGroup, getAppLaunchRoute } from "../utils/windowInstances";
import {
  ScreensightOverlay,
  collectScreenTextBlocks,
  findBlockAtPoint,
  findScreenTextMatches,
  rectsIntersect,
} from "./ScreensightOverlay";

describe("ScreensightOverlay", () => {
  beforeEach(() => {
    document.body.innerHTML = "";
    Object.defineProperty(window, "innerWidth", { value: 1280, configurable: true });
    Object.defineProperty(window, "innerHeight", { value: 800, configurable: true });
    Object.defineProperty(window, "requestAnimationFrame", {
      value: (cb: FrameRequestCallback) => {
        cb(0);
        return 1;
      },
      configurable: true,
    });
    Object.defineProperty(window, "cancelAnimationFrame", {
      value: () => {},
      configurable: true,
    });
  });

  it("registers Screensight in Start menu, icons, and route helpers", () => {
    const entry = START_APPS.find((app) => app.id === "app-screensight");
    expect(entry).toBeDefined();
    expect(entry?.label).toBe("Screensight");
    expect(entry?.route).toBe("/screensight");
    expect(entry?.legacyHidden).toBeFalsy();

    expect(getStartAppIdForRoute("/screensight")).toBe("app-screensight");
    expect(getAppGroup("/screensight")).toBe("screensight");
    expect(getAppLaunchRoute("/screensight")).toBe("/screensight");
  });

  it("extracts visible screen text blocks and live word matches while ignoring hidden nodes and Screensight overlay elements", () => {
    const visibleEl = document.createElement("p");
    visibleEl.textContent = "Hello Sodium OS";
    visibleEl.getBoundingClientRect = () =>
      ({ left: 100, top: 120, width: 140, height: 22, right: 240, bottom: 142 }) as DOMRect;

    const hiddenEl = document.createElement("p");
    hiddenEl.style.display = "none";
    hiddenEl.textContent = "Hidden Secret Text";
    hiddenEl.getBoundingClientRect = () =>
      ({ left: 100, top: 160, width: 140, height: 22, right: 240, bottom: 182 }) as DOMRect;

    const overlayEl = document.createElement("div");
    overlayEl.setAttribute("data-screensight-overlay", "true");
    const overlayText = document.createElement("span");
    overlayText.textContent = "Find on screen";
    overlayText.getBoundingClientRect = () =>
      ({ left: 400, top: 20, width: 100, height: 20, right: 500, bottom: 40 }) as DOMRect;
    overlayEl.appendChild(overlayText);

    document.body.append(visibleEl, hiddenEl, overlayEl);

    const blocks = collectScreenTextBlocks(document.body, document);
    expect(blocks).toHaveLength(1);
    expect(blocks[0]?.text).toBe("Hello Sodium OS");
    expect(blocks[0]?.rect).toEqual({ left: 100, top: 120, width: 140, height: 22 });

    const wordMatches = findScreenTextMatches("sodium", document.body, document);
    expect(wordMatches).toHaveLength(1);
    expect(wordMatches[0]?.text).toBe("Sodium");
  });

  it("matches freeform area intersections and point-click targets accurately", () => {
    const blocks = [
      { id: "b1", text: "Top headline", rect: { left: 40, top: 60, width: 180, height: 28 } },
      { id: "b2", text: "Bottom footer", rect: { left: 500, top: 620, width: 140, height: 20 } },
    ];

    const freeformArea = { left: 20, top: 40, width: 220, height: 80 };
    expect(rectsIntersect(blocks[0]!.rect, freeformArea)).toBe(true);
    expect(rectsIntersect(blocks[1]!.rect, freeformArea)).toBe(false);

    expect(findBlockAtPoint(blocks, 100, 74)?.id).toBe("b1");
    expect(findBlockAtPoint(blocks, 510, 625)?.id).toBe("b2");
    expect(findBlockAtPoint(blocks, 900, 400)).toBeNull();
  });

  it("renders outline-only highlights, borderless Find on screen input, OS-synced menu, live search, copy, and clear selection", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText },
      configurable: true,
    });

    const host = document.createElement("div");
    const sample1 = document.createElement("p");
    sample1.textContent = "Windows 11 Insider Preview";
    sample1.getBoundingClientRect = () =>
      ({ left: 80, top: 180, width: 220, height: 24, right: 300, bottom: 204 }) as DOMRect;

    const sample2 = document.createElement("p");
    sample2.textContent = "Sodium Settings App";
    sample2.getBoundingClientRect = () =>
      ({ left: 80, top: 230, width: 180, height: 24, right: 260, bottom: 254 }) as DOMRect;

    host.append(sample1, sample2);
    document.body.appendChild(host);

    const onClose = vi.fn();
    render(<ScreensightOverlay isOpen={true} onClose={onClose} />);

    // Find on screen container uses 10% white in dark mode and #E1E1E1 in light mode; input & placeholder have no background, border, outline, or underline
    const searchInput = screen.getByPlaceholderText("Find on screen") as HTMLInputElement;
    const findBox = document.getElementById("screensight-find-box");
    const toolbar = document.getElementById("screensight-toolbar");
    expect(toolbar?.style.backgroundColor).toBe("rgba(34, 34, 38, 0.68)");
    expect(searchInput.className).toContain("bg-transparent");
    expect(searchInput.className).toContain("border-0");
    expect(searchInput.className).toContain("outline-none");
    expect(searchInput.className).toContain("no-underline");
    expect(findBox?.className).toContain("bg-white/10");
    expect(findBox?.className).toContain("border-0");

    await waitFor(() => {
      expect(screen.getAllByTestId("screensight-text-block")).toHaveLength(2);
    });

    // Selection highlight boxes use outline-only transparent background
    const initialBlocks = screen.getAllByTestId("screensight-text-block");
    expect(initialBlocks[0]!.className).toContain("bg-transparent");

    // Add dynamic screen text and verify live "Find on screen" finds it immediately
    const dynamicEl = document.createElement("p");
    dynamicEl.textContent = "Dynamic Clock Widget";
    dynamicEl.getBoundingClientRect = () =>
      ({ left: 320, top: 300, width: 170, height: 22, right: 490, bottom: 322 }) as DOMRect;
    host.appendChild(dynamicEl);

    fireEvent.change(searchInput, { target: { value: "Clock" } });
    await waitFor(() => {
      expect(screen.getAllByTestId("screensight-text-block")).toHaveLength(1);
    });

    const matchedBlock = screen.getAllByTestId("screensight-text-block")[0]!;
    expect(matchedBlock.className).toContain("bg-transparent");
    fireEvent.click(matchedBlock);

    // Open "..." menu and verify OS context menu styling & blur setup
    fireEvent.click(screen.getByRole("button", { name: "More detection options" }));
    const menu = screen.getByRole("menu", { name: "Screensight options" });
    expect(menu.className).toContain("fluent-context-menu");
    expect(menu.className).toContain("winui-flyout-surface");
    const wrapper = menu.closest(".fluent-context-menu-wrapper") as HTMLElement | null;
    expect(wrapper?.getAttribute("data-windows-context-menu")).toBe("true");
    expect(wrapper?.style.overflow).not.toBe("clip");

    expect(screen.getByText("Full-screen detection")).toBeTruthy();
    expect(screen.getByText("Freeform detection")).toBeTruthy();
    expect(screen.getByText("Select to detect")).toBeTruthy();
    expect(screen.getByRole("menuitem", { name: /Copy/ })).toBeTruthy();
    expect(screen.getByRole("menuitem", { name: "Clear selection" })).toBeTruthy();

    // Copy matched text
    fireEvent.click(screen.getByRole("menuitem", { name: /Copy/ }));
    expect(writeText).toHaveBeenCalledWith("Clock");

    // Re-open "..." menu and test Clear selection + mode switching
    fireEvent.click(screen.getByRole("button", { name: "More detection options" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "Clear selection" }));
    expect(searchInput.value).toBe("");
    expect(screen.getAllByTestId("screensight-text-block").length).toBeGreaterThanOrEqual(2);

    fireEvent.click(screen.getByRole("button", { name: "More detection options" }));
    fireEvent.click(screen.getByRole("menuitemradio", { name: /Freeform detection/i }));
    expect(screen.getByRole("region", { name: "Freeform detection capture area" })).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "More detection options" }));
    fireEvent.click(screen.getByRole("menuitemradio", { name: /Select to detect/i }));
    expect(screen.getByRole("region", { name: "Select to detect capture area" })).toBeTruthy();

    // Close button closes overlay
    fireEvent.click(screen.getByRole("button", { name: "Close Screensight" }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("renders light mode Screensight toolbar with 0.68 context-menu opacity and #E1E1E1 borderless Find on screen box", () => {
    updateGlobalSetting("theme", "light");

    try {
      render(<ScreensightOverlay isOpen={true} onClose={vi.fn()} />);

      const toolbar = document.getElementById("screensight-toolbar");
      const findBox = document.getElementById("screensight-find-box");
      const searchInput = screen.getByPlaceholderText("Find on screen") as HTMLInputElement;

      expect(toolbar?.style.backgroundColor).toBe("rgba(252, 252, 254, 0.68)");
      expect(findBox?.className).toContain("bg-[#E1E1E1]");
      expect(findBox?.style.backgroundColor).toBe("rgb(225, 225, 225)");
      expect(findBox?.style.opacity).toBe("1");
      expect(findBox?.className).toContain("border-0");
      expect(searchInput.className).toContain("bg-transparent");
      expect(searchInput.className).toContain("border-0");
      expect(searchInput.className).toContain("no-underline");
    } finally {
      updateGlobalSetting("theme", "dark");
    }
  });
});
