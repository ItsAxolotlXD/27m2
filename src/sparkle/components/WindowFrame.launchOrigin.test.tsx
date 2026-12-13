import React from "react";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NotesProvider } from "../context/NotesContext";
import { getStoredSettings, updateGlobalSetting } from "../hooks/useSettings";
import { WindowFrame } from "./WindowFrame";

const capturedMotionSectionProps: Array<Record<string, unknown>> = [];

vi.mock("motion/react", async () => {
  const actual = await vi.importActual<typeof import("motion/react")>("motion/react");
  const MotionSection = React.forwardRef<HTMLElement, Record<string, unknown>>((props, ref) => {
    capturedMotionSectionProps.push(props);
    const {
      initial: _initial,
      animate: _animate,
      exit: _exit,
      transition: _transition,
      onAnimationComplete: _onAnimationComplete,
      children,
      ...rest
    } = props;
    return React.createElement("section", { ...rest, ref }, children as React.ReactNode);
  });
  const motionProxy = new Proxy(actual.motion as unknown as Record<string, unknown>, {
    get(target, prop) {
      if (prop === "section") return MotionSection;
      return Reflect.get(target, prop);
    },
  });
  return {
    ...actual,
    motion: motionProxy,
  };
});

describe("WindowFrame launch-origin zoom open animation", () => {
  beforeEach(() => {
    capturedMotionSectionProps.length = 0;
    localStorage.clear();
    if (typeof window.PointerEvent === "undefined") {
      class MockPointerEvent extends MouseEvent {
        pointerId: number;
        constructor(type: string, params: PointerEventInit = {}) {
          super(type, params);
          this.pointerId = params.pointerId ?? 1;
        }
      }
      vi.stubGlobal("PointerEvent", MockPointerEvent);
    }
    Object.defineProperty(window, "innerWidth", {
      writable: true,
      configurable: true,
      value: 1280,
    });
    Object.defineProperty(window, "innerHeight", {
      writable: true,
      configurable: true,
      value: 800,
    });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("turns off animateWindows by default", () => {
    expect(getStoredSettings().animateWindows).toBe(false);
  });

  it("zooms quickly from the clicked icon position with responsive open & exit transitions when animateWindows is enabled", () => {
    updateGlobalSetting("animateWindows", true);
    render(
      <NotesProvider>
        <WindowFrame
          tab={{
            id: "tab-test-1",
            title: "Task Manager",
            route: "/task-manager",
            history: ["/task-manager"],
          }}
          windowState={{
            x: 140,
            y: 60,
            width: 800,
            height: 540,
            isMinimized: false,
            isMaximized: false,
            zIndex: 40,
            launchOrigin: { x: 240, y: 740 },
          }}
          isActive
          sidebarOffset={0}
          isRightSidebar={false}
          onFocus={() => {}}
          onClose={() => {}}
          onMinimize={() => {}}
          onToggleMaximize={() => {}}
          onUpdateBounds={() => {}}
        >
          <div>Body</div>
        </WindowFrame>
      </NotesProvider>,
    );

    const props = capturedMotionSectionProps[capturedMotionSectionProps.length - 1];
    expect(props).toBeDefined();

    const initial = props.initial as Record<string, unknown>;
    const animate = props.animate as Record<string, unknown>;
    const exit = props.exit as Record<string, unknown>;
    const transition = props.transition as Record<string, unknown>;

    // Target window center is (140 + 400 = 540, 60 + 270 = 330); icon center is (240, 740).
    expect(initial.x).toBe(240 - 540);
    expect(initial.y).toBe(740 - 330);
    expect(initial.scale).toBeLessThan(0.2);

    // Zero 3D Y/X rotation so windows are never mirrored backwards
    expect(initial.rotateY).toBeUndefined();
    expect(initial.rotateX).toBeUndefined();
    expect(animate.rotateY).toBeUndefined();
    expect(animate.x).toBe(0);
    expect(animate.y).toBe(0);
    expect(animate.scale).toBe(1);

    // Fast open duration and snappy exit animation
    expect(Number(transition.duration)).toBeLessThanOrEqual(0.25);
    expect(exit).toBeDefined();
    expect(Number((exit.transition as Record<string, unknown>).duration)).toBeLessThanOrEqual(0.18);
  });

  it("closes the app launch splash screen quickly and allows closing the window immediately while visible", () => {
    vi.useFakeTimers();
    const onClose = vi.fn();
    render(
      <NotesProvider>
        <WindowFrame
          tab={{
            id: "tab-test-splash",
            title: "Clock",
            route: "/clock",
            history: ["/clock"],
          }}
          windowState={{
            x: 100,
            y: 60,
            width: 820,
            height: 540,
            isMinimized: false,
            isMaximized: false,
            zIndex: 42,
          }}
          isActive
          sidebarOffset={0}
          isRightSidebar={false}
          onFocus={() => {}}
          onClose={onClose}
          onMinimize={() => {}}
          onToggleMaximize={() => {}}
          onUpdateBounds={() => {}}
        >
          <div>Clock Content</div>
        </WindowFrame>
      </NotesProvider>,
    );

    const splashOverlay = screen.getByLabelText("Loading Clock");
    expect(splashOverlay).toBeInTheDocument();
    expect(splashOverlay.querySelector(".animate-spin")).toBeNull();
    expect(screen.getByText("Clock Content")).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(750);
    });
    expect(screen.queryByLabelText("Loading Clock")).toBeNull();

    const closeButton = screen.getByRole("button", { name: "Close Clock" });
    const titleBar = closeButton.closest("div.z-\\[110\\]");
    expect(titleBar).not.toBeNull();

    fireEvent.click(closeButton);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("moves window via compositor translate3d on pointermove without mid-drag bound updates and commits once on pointerup", () => {
    const onUpdateBounds = vi.fn();
    render(
      <NotesProvider>
        <WindowFrame
          tab={{
            id: "tab-test-drag",
            title: "Clock",
            route: "/clock",
            history: ["/clock"],
          }}
          windowState={{
            x: 120,
            y: 80,
            width: 820,
            height: 540,
            isMinimized: false,
            isMaximized: false,
            zIndex: 42,
          }}
          isActive
          sidebarOffset={0}
          isRightSidebar={false}
          onFocus={() => {}}
          onClose={() => {}}
          onMinimize={() => {}}
          onToggleMaximize={() => {}}
          onUpdateBounds={onUpdateBounds}
        >
          <div>Drag Body</div>
        </WindowFrame>
      </NotesProvider>,
    );

    const closeButton = screen.getByRole("button", { name: "Close Clock" });
    const titleBar = closeButton.closest("div.z-\\[110\\]") as HTMLElement | null;
    const frameEl = titleBar?.closest("section") as HTMLElement | null;
    expect(frameEl).not.toBeNull();
    expect(titleBar).not.toBeNull();

    fireEvent.pointerDown(titleBar!, { button: 0, clientX: 200, clientY: 96, pointerId: 1 });
    fireEvent.pointerMove(window, { clientX: 260, clientY: 136, pointerId: 1 });
    fireEvent.pointerMove(window, { clientX: 310, clientY: 166, pointerId: 1 });

    expect(onUpdateBounds).not.toHaveBeenCalled();
    expect(frameEl!.style.transform).toBe("translate3d(110px, 70px, 0)");

    fireEvent.pointerUp(window, { clientX: 310, clientY: 166, pointerId: 1 });
    expect(onUpdateBounds).toHaveBeenCalledTimes(1);
    expect(onUpdateBounds).toHaveBeenCalledWith({
      x: 230,
      y: 150,
    });
    expect(frameEl!.style.transform).toBe("");
  });

  it("preserves live drag transform without flickering when re-rendered or crossing snap zones mid-drag", () => {
    const onUpdateBounds = vi.fn();
    const tab = {
      id: "tab-test-drag-stable",
      title: "Clock",
      route: "/clock",
      history: ["/clock"],
    };
    const windowState = {
      x: 120,
      y: 80,
      width: 820,
      height: 540,
      isMinimized: false,
      isMaximized: false,
      zIndex: 42,
    };
    const { rerender } = render(
      <NotesProvider>
        <WindowFrame
          tab={tab}
          windowState={windowState}
          isActive={false}
          sidebarOffset={0}
          isRightSidebar={false}
          onFocus={() => {}}
          onClose={() => {}}
          onMinimize={() => {}}
          onToggleMaximize={() => {}}
          onUpdateBounds={onUpdateBounds}
        >
          <div>Drag Body</div>
        </WindowFrame>
      </NotesProvider>,
    );

    const closeButton = screen.getByRole("button", { name: "Close Clock" });
    const titleBar = closeButton.closest("div.z-\\[110\\]") as HTMLElement;
    const frameEl = titleBar.closest("section") as HTMLElement;

    fireEvent.pointerDown(titleBar, { button: 0, clientX: 200, clientY: 96, pointerId: 1 });
    fireEvent.pointerMove(window, { clientX: 260, clientY: 136, pointerId: 1 });
    expect(frameEl.style.transform).toBe("translate3d(60px, 40px, 0)");

    // Simulate parent re-render mid-drag (e.g. zIndex/isActive update on focus)
    rerender(
      <NotesProvider>
        <WindowFrame
          tab={tab}
          windowState={{ ...windowState, zIndex: 55 }}
          isActive={true}
          sidebarOffset={0}
          isRightSidebar={false}
          onFocus={() => {}}
          onClose={() => {}}
          onMinimize={() => {}}
          onToggleMaximize={() => {}}
          onUpdateBounds={onUpdateBounds}
        >
          <div>Drag Body</div>
        </WindowFrame>
      </NotesProvider>,
    );
    expect(frameEl.style.transform).toBe("translate3d(60px, 40px, 0)");

    // Move into left snap zone and back out without dropping transform
    fireEvent.pointerMove(window, { clientX: 10, clientY: 160, pointerId: 1 });
    expect(document.querySelector('[data-aero-snap-preview="left"]')).not.toBeNull();
    expect(frameEl.style.transform).toBe("translate3d(-190px, 64px, 0)");

    fireEvent.pointerMove(window, { clientX: 250, clientY: 160, pointerId: 1 });
    expect(frameEl.style.transform).toBe("translate3d(50px, 64px, 0)");

    fireEvent.pointerUp(window, { clientX: 250, clientY: 160, pointerId: 1 });
    expect(onUpdateBounds).toHaveBeenCalledWith({ x: 170, y: 144 });
    expect(frameEl.style.transform).toBe("");
  });
});
