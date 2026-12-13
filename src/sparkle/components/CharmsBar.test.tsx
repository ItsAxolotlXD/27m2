import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { CharmsBar } from "./CharmsBar";
import { addClipboardItem } from "../utils/clipboardHistory";

describe("CharmsBar", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("reveals on right-edge, top-right corner, and bottom-right corner hover with dockbar glass styling and all 5 options", () => {
    const onOpenMissionControls = vi.fn();
    const onOpenBegin = vi.fn();
    const onOpenSearch = vi.fn();
    const onOpenSettings = vi.fn();

    render(
      <CharmsBar
        isEnabled={true}
        isDesktopRevealed={true}
        isLightMode={true}
        spatialGlass={true}
        animateDockFlyouts={false}
        isReimaginedDockbar={false}
        onOpenMissionControls={onOpenMissionControls}
        onOpenBegin={onOpenBegin}
        onOpenSearch={onOpenSearch}
        onOpenSettings={onOpenSettings}
      />,
    );

    expect(screen.queryByRole("navigation", { name: "Charms bar" })).toBeNull();

    fireEvent.mouseEnter(screen.getByTestId("charms-corner-top-right"));
    const rail = screen.getByRole("navigation", { name: "Charms bar" });
    expect(rail).toBeInTheDocument();
    expect(rail.style.backgroundColor).toBe("rgba(226, 233, 243, 0.4)");
    expect(rail.style.backdropFilter).toBe("blur(36px) saturate(165%)");

    const missionBtn = screen.getByRole("button", { name: "Mission Controls" });
    expect(missionBtn).toBeInTheDocument();
    const missionIcon = screen.getByTestId("charms-mission-control-icon");
    expect(missionIcon.tagName.toLowerCase()).toBe("svg");
    expect(missionBtn.contains(missionIcon)).toBe(true);
    expect(screen.getByRole("button", { name: "Clipboard" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Begin" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Search" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Settings" })).toBeInTheDocument();

    fireEvent.click(missionBtn);
    expect(onOpenMissionControls).toHaveBeenCalledTimes(1);

    fireEvent.mouseEnter(screen.getByTestId("charms-corner-bottom-right"));
    fireEvent.click(screen.getByRole("button", { name: "Begin" }));
    expect(onOpenBegin).toHaveBeenCalledTimes(1);

    fireEvent.mouseEnter(screen.getByTestId("charms-edge-hotspot"));
    fireEvent.click(screen.getByRole("button", { name: "Search" }));
    expect(onOpenSearch).toHaveBeenCalledTimes(1);

    fireEvent.mouseEnter(screen.getByTestId("charms-edge-hotspot"));
    fireEvent.click(screen.getByRole("button", { name: "Settings" }));
    expect(onOpenSettings).toHaveBeenCalledTimes(1);
  });

  it("opens the Windows 8-style Clipboard sidebar, supports pinning items, and preserves pinned items on Clear all", () => {
    addClipboardItem("Temporary copied note");
    addClipboardItem("Pinned reference link");

    render(
      <CharmsBar
        isEnabled={true}
        isDesktopRevealed={true}
        isLightMode={false}
        spatialGlass={true}
        animateDockFlyouts={false}
        isReimaginedDockbar={true}
        onOpenMissionControls={vi.fn()}
        onOpenBegin={vi.fn()}
        onOpenSearch={vi.fn()}
        onOpenSettings={vi.fn()}
      />,
    );

    fireEvent.mouseEnter(screen.getByTestId("charms-edge-hotspot"));
    fireEvent.click(screen.getByRole("button", { name: "Clipboard" }));

    const sidebar = screen.getByRole("complementary", { name: "Clipboard" });
    expect(sidebar).toBeInTheDocument();
    expect(sidebar.style.backgroundColor).toBe("rgba(28, 30, 36, 0.4)");
    expect(sidebar.style.backdropFilter).toBe("blur(36px) saturate(165%)");
    expect(screen.getByText("Temporary copied note")).toBeInTheDocument();
    expect(screen.getByText("Pinned reference link")).toBeInTheDocument();

    const pinButtons = screen.getAllByRole("button", { name: "Pin clipboard item" });
    // First item rendered in Recent is the newest one ("Pinned reference link")
    fireEvent.click(pinButtons[0]);

    expect(screen.getAllByText("Pinned").length).toBeGreaterThanOrEqual(1);
    expect(screen.getByRole("button", { name: "Unpin clipboard item" })).toBeInTheDocument();
    expect(screen.getByText("Kept on clear")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Clear all" }));

    expect(screen.queryByText("Temporary copied note")).toBeNull();
    expect(screen.getByText("Pinned reference link")).toBeInTheDocument();
  });

  it("renders nothing when disabled in Accessibility settings", () => {
    render(
      <CharmsBar
        isEnabled={false}
        isDesktopRevealed={true}
        isLightMode={true}
        spatialGlass={true}
        animateDockFlyouts={false}
        isReimaginedDockbar={false}
        onOpenMissionControls={vi.fn()}
        onOpenBegin={vi.fn()}
        onOpenSearch={vi.fn()}
        onOpenSettings={vi.fn()}
      />,
    );

    expect(screen.queryByTestId("charms-edge-hotspot")).toBeNull();
    expect(screen.queryByTestId("charms-corner-top-right")).toBeNull();
    expect(screen.queryByTestId("charms-corner-bottom-right")).toBeNull();
  });
});
