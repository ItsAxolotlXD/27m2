import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { contextMenuMotionProps, contextMenuUpMotionProps } from "../components/FlyoutDropdown";
import { FLUENT_REGULAR_ICON_LIST } from "../data/fluentRegularCatalog";
import WinUI3 from "./WinUI3";

describe("WinUI 3 Fluent Icons catalog & Context menu animation", () => {
  it("loads all 2,937 Fluent regular icons, splits them into A-Z category tabs, and filters by search", async () => {
    expect(FLUENT_REGULAR_ICON_LIST.length).toBe(2937);

    render(<WinUI3 />);

    // Home tab renders first and mounts only the active tab
    expect(document.getElementById("section-home")).not.toBeNull();
    expect(document.getElementById("section-iconography")).toBeNull();
    expect(document.getElementById("section-weather")).toBeNull();

    // Switch to Fluent Icons tab
    fireEvent.click(screen.getByRole("tab", { name: /^Fluent Icons$/i }));

    expect(
      await screen.findByRole("button", { name: /Fluent Regular \(2937\)/i }),
    ).toBeInTheDocument();

    // Verify A-Z category tabs are rendered and filter icons by starting letter
    const letterATab = screen.getByRole("tab", { name: /Category A \(/i });
    const letterBTab = screen.getByRole("tab", { name: /Category B \(/i });
    expect(letterATab).toHaveAttribute("aria-selected", "true");
    expect(screen.getByText(/Nhóm chữ cái A/i)).toBeInTheDocument();

    fireEvent.click(letterBTab);
    expect(letterBTab).toHaveAttribute("aria-selected", "true");
    expect(screen.getByText(/Nhóm chữ cái B/i)).toBeInTheDocument();

    const searchInput = screen.getByPlaceholderText("Tìm biểu tượng (copy, home, settings...)...");
    fireEvent.change(searchInput, { target: { value: "AirplaneTakeOff24Regular" } });

    await waitFor(() => {
      expect(screen.getByText("Airplane Take Off")).toBeInTheDocument();
      expect(screen.getByText("AirplaneTakeOff24Regular")).toBeInTheDocument();
    });
  }, 30000);

  it("configures context menus with Begin/Search-style slide open and close animations", () => {
    expect(contextMenuMotionProps.initial.y).toBe("-100%");
    expect(contextMenuMotionProps.animate.y).toBe("0%");
    expect(contextMenuMotionProps.exit.y).toBe("-100%");
    expect(contextMenuMotionProps.initial.clipPath).toBe("inset(100% 0% 0% 0% round 8px)");
    expect(contextMenuMotionProps.animate.clipPath).toBe("inset(0% 0% 0% 0% round 8px)");
    expect(contextMenuMotionProps.exit.clipPath).toBe("inset(100% 0% 0% 0% round 8px)");
    expect(contextMenuMotionProps.animate.transition.duration).toBe(0.34);
    expect(contextMenuMotionProps.exit.transition.duration).toBe(0.26);

    expect(contextMenuUpMotionProps.initial.y).toBe("100%");
    expect(contextMenuUpMotionProps.animate.y).toBe("0%");
    expect(contextMenuUpMotionProps.exit.y).toBe("100%");
    expect(contextMenuUpMotionProps.initial.clipPath).toBe("inset(0% 0% 100% 0% round 8px)");
    expect(contextMenuUpMotionProps.animate.clipPath).toBe("inset(0% 0% 0% 0% round 8px)");
    expect(contextMenuUpMotionProps.exit.clipPath).toBe("inset(0% 0% 100% 0% round 8px)");
    expect(contextMenuUpMotionProps.animate.transition.duration).toBe(0.34);
    expect(contextMenuUpMotionProps.exit.transition.duration).toBe(0.26);
  });

  it("removes Discover (app-home) from Begin apps and app icons", async () => {
    const { START_APPS } = await import("../data/startApps");
    const { START_APP_ICONS } = await import("../components/StartAppIcons");
    expect(START_APPS.some((a) => a.id === "app-home" || a.label === "Discover")).toBe(false);
    expect("app-home" in START_APP_ICONS).toBe(false);
  });

  it("renders the Weather tab displaying all Dockbar weather icons with filtering", () => {
    render(<WinUI3 />);

    fireEvent.click(screen.getByRole("tab", { name: /^Weather$/i }));

    const weatherSection = document.getElementById("section-weather") as HTMLElement;
    expect(weatherSection).not.toBeNull();
    expect(weatherSection.querySelectorAll("button[data-weather-variant]").length).toBe(38);

    fireEvent.click(screen.getByRole("button", { name: /Nắng & Đêm \(7\)/i }));
    expect(weatherSection.querySelectorAll("button[data-weather-variant]").length).toBe(7);

    fireEvent.click(screen.getByRole("button", { name: /Mây & Sương mù \(9\)/i }));
    expect(weatherSection.querySelectorAll("button[data-weather-variant]").length).toBe(9);
    expect(weatherSection.textContent).toContain("Wind");

    fireEvent.click(screen.getByRole("button", { name: /Mưa & Dông \(12\)/i }));
    expect(weatherSection.querySelectorAll("button[data-weather-variant]").length).toBe(12);
    expect(weatherSection.textContent).toContain("Thunderstorms");
    expect(weatherSection.textContent).toContain("Drizzle");

    fireEvent.click(screen.getByRole("button", { name: /Tuyết & Băng giá \(10\)/i }));
    expect(weatherSection.querySelectorAll("button[data-weather-variant]").length).toBe(10);
    expect(weatherSection.textContent).toContain("Freezing Rain");
    expect(weatherSection.textContent).toContain("Frigid");
    expect(weatherSection.textContent).toContain("Cold");
  }, 30000);
});
