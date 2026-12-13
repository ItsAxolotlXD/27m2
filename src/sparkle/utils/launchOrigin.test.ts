import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  clearLaunchOrigin,
  getFreshLaunchOrigin,
  installLaunchOriginTracker,
  recordLaunchOrigin,
  resolveLaunchOriginFromTarget,
} from "./launchOrigin";

describe("launchOrigin", () => {
  beforeEach(() => {
    clearLaunchOrigin();
  });

  afterEach(() => {
    clearLaunchOrigin();
    vi.restoreAllMocks();
  });

  it("keeps recorded origin non-destructively within freshness window and expires afterward", () => {
    recordLaunchOrigin({ x: 320, y: 760 }, 1000);

    expect(getFreshLaunchOrigin(1200, 1200)).toEqual({ x: 320, y: 760 });
    expect(getFreshLaunchOrigin(1200, 1500)).toEqual({ x: 320, y: 760 });
    expect(getFreshLaunchOrigin(1200, 2300)).toBeUndefined();
  });

  it("resolves the center coordinates of the closest interactive icon button", () => {
    const button = document.createElement("button");
    const span = document.createElement("span");
    button.appendChild(span);
    document.body.appendChild(button);

    vi.spyOn(button, "getBoundingClientRect").mockReturnValue({
      left: 100,
      top: 700,
      width: 48,
      height: 44,
      right: 148,
      bottom: 744,
      x: 100,
      y: 700,
      toJSON: () => ({}),
    });

    expect(resolveLaunchOriginFromTarget(span, { x: 112, y: 710 })).toEqual({
      x: 124,
      y: 722,
    });

    button.remove();
  });

  it("tracks desktop icon double clicks and cleans up listeners", () => {
    const icon = document.createElement("div");
    icon.setAttribute("data-desktop-icon-item", "true");
    document.body.appendChild(icon);

    vi.spyOn(icon, "getBoundingClientRect").mockReturnValue({
      left: 40,
      top: 80,
      width: 80,
      height: 90,
      right: 120,
      bottom: 170,
      x: 40,
      y: 80,
      toJSON: () => ({}),
    });

    const cleanup = installLaunchOriginTracker(window);
    icon.dispatchEvent(new MouseEvent("dblclick", { bubbles: true, clientX: 55, clientY: 95 }));
    expect(getFreshLaunchOrigin()).toEqual({ x: 80, y: 125 });

    clearLaunchOrigin();
    cleanup();
    icon.dispatchEvent(new MouseEvent("dblclick", { bubbles: true, clientX: 55, clientY: 95 }));
    expect(getFreshLaunchOrigin()).toBeUndefined();

    icon.remove();
  });
});
