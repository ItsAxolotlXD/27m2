import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { WindowsPowerTransitionScreen } from "./WindowsPowerTransitionScreen";

describe("WindowsPowerTransitionScreen", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("fades desktop out to black, fades in #1D0741 power screen with ring left of text, fades out to black, and invokes onFinish", () => {
    const onFinish = vi.fn();
    render(
      <WindowsPowerTransitionScreen
        mode="shutting-down"
        fadeToBlackDurationMs={400}
        blackHoldDurationMs={100}
        fadeInDurationMs={400}
        statusDurationMs={1000}
        fadeOutBlackDurationMs={400}
        blankDurationMs={500}
        onFinish={onFinish}
      />,
    );

    const screenEl = document.getElementById("windows-power-transition-screen");
    expect(screenEl).toHaveAttribute("data-power-phase", "fade-to-black");
    const blackLayer = screen.getByTestId("power-transition-black-layer");
    expect(blackLayer.className).toContain("power-screen-fade-in");
    expect(screen.queryByTestId("power-transition-content-layer")).toBeNull();

    // After fade-to-black finishes, holds briefly on pure black screen
    act(() => {
      vi.advanceTimersByTime(400);
    });
    expect(screenEl).toHaveAttribute("data-power-phase", "enter-black");
    expect(screen.queryByTestId("power-transition-content-layer")).toBeNull();

    // Fades in to #1D0741 power screen
    act(() => {
      vi.advanceTimersByTime(100);
    });
    expect(screenEl).toHaveAttribute("data-power-phase", "fade-in");
    const contentLayer = screen.getByTestId("power-transition-content-layer");
    expect(contentLayer.className).toContain("power-screen-fade-in");
    expect(contentLayer.style.backgroundColor).toBe("rgb(29, 7, 65)");

    // Active status screen: ring on left of text inside horizontal row
    act(() => {
      vi.advanceTimersByTime(400);
    });
    expect(screenEl).toHaveAttribute("data-power-phase", "status");
    expect(screenEl).toHaveAttribute("aria-label", "Shutting down");
    const row = screen.getByTestId("power-transition-row");
    expect(row.className).toContain("flex-row");
    const ringWrap = row.querySelector(".power-transition-ring") as HTMLElement;
    const labelEl = screen.getByText("Shutting down");
    expect(
      Boolean(ringWrap.compareDocumentPosition(labelEl) & Node.DOCUMENT_POSITION_FOLLOWING),
    ).toBe(true);

    // After status duration, fades out #1D0741 screen to black
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(screenEl).toHaveAttribute("data-power-phase", "fade-out-black");
    expect(screen.getByTestId("power-transition-content-layer").className).toContain(
      "power-screen-fade-out",
    );

    // After fade-out completes, remains blank black screen before onFinish
    act(() => {
      vi.advanceTimersByTime(400);
    });
    expect(screenEl).toHaveAttribute("data-power-phase", "blank");
    expect(screen.queryByTestId("power-transition-content-layer")).toBeNull();
    expect(screen.queryByText("Shutting down")).toBeNull();

    act(() => {
      vi.advanceTimersByTime(500);
    });
    expect(onFinish).toHaveBeenCalledTimes(1);
  });

  it("renders Restarting label with the same transition phases", () => {
    const onFinish = vi.fn();
    render(
      <WindowsPowerTransitionScreen
        mode="restarting"
        fadeToBlackDurationMs={200}
        blackHoldDurationMs={50}
        fadeInDurationMs={200}
        statusDurationMs={500}
        fadeOutBlackDurationMs={200}
        blankDurationMs={200}
        onFinish={onFinish}
      />,
    );

    act(() => {
      vi.advanceTimersByTime(450);
    });

    expect(document.getElementById("windows-power-transition-screen")).toHaveAttribute(
      "data-power-phase",
      "status",
    );
    expect(screen.getByText("Restarting")).toBeInTheDocument();
  });
});
