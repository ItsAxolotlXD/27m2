import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { WIDGETS_STORAGE_KEY } from "../components/WindowsWidgetsBoard";
import { AddWidgets } from "./AddWidgets";

describe("Widgets picker window", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        json: async () => ({}),
      }),
    );
  });

  it("renders All Widgets What's New gallery by default, supports Done, and allows resizing and pinning", () => {
    const onClose = vi.fn();
    render(<AddWidgets navigate={() => {}} onClose={onClose} />);

    expect(screen.getByRole("heading", { name: "What's New" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Suggestions" })).toBeInTheDocument();

    // Select Watchlist widget (unpinned by default)
    const watchlistItem = document.querySelector(
      "[data-widget-catalog-item='watchlist']",
    ) as HTMLElement;
    expect(watchlistItem).not.toBeNull();
    fireEvent.click(watchlistItem);

    expect(screen.getByRole("heading", { name: "Watchlist" })).toBeInTheDocument();

    // Switch preview size to Large (4x4)
    fireEvent.click(screen.getByRole("radio", { name: "Large (4x4)" }));
    const previewStage = document.querySelector("[data-preview-widget='watchlist']") as HTMLElement;
    expect(previewStage.getAttribute("data-preview-size")).toBe("large");

    // Pin Watchlist widget and persist size + pinned list
    fireEvent.click(screen.getByRole("button", { name: /Pin widget/i }));
    const stored = JSON.parse(localStorage.getItem(WIDGETS_STORAGE_KEY) || "{}");
    expect(stored.enabledWidgets).toContain("watchlist");
    expect(stored.widgetSizes?.watchlist).toBe("large");

    // Button flips to Unpin
    expect(screen.getByRole("button", { name: /Unpin/i })).toBeInTheDocument();

    // Done button triggers onClose
    fireEvent.click(screen.getByRole("button", { name: "Done" }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("opens a right-click context menu on widget picker cards and preview stage", () => {
    render(<AddWidgets navigate={() => {}} onClose={() => {}} />);

    const getActiveMenu = () => {
      const menus = screen.getAllByRole("menu", { name: "Widget picker context menu" });
      const active = menus.find((m) => m.closest(".pointer-events-auto"));
      expect(active).toBeDefined();
      return active!;
    };

    // Right-click Watchlist card in Suggestions grid -> Pin to Widgets pane
    const watchlistCard = document.querySelector("[data-picker-card='watchlist']") as HTMLElement;
    expect(watchlistCard).not.toBeNull();
    fireEvent.contextMenu(watchlistCard, { clientX: 200, clientY: 260 });

    const menu = getActiveMenu();
    fireEvent.click(within(menu).getByRole("menuitem", { name: "Pin to Widgets pane" }));
    let stored = JSON.parse(localStorage.getItem(WIDGETS_STORAGE_KEY) || "{}");
    expect(stored.enabledWidgets).toContain("watchlist");

    // Right-click Clock card -> Customize widget -> opens Clock detail preview
    const clockCard = document.querySelector("[data-picker-card='clock']") as HTMLElement;
    fireEvent.contextMenu(clockCard, { clientX: 240, clientY: 280 });
    const clockMenu = getActiveMenu();
    fireEvent.click(within(clockMenu).getByRole("menuitem", { name: "Customize widget" }));

    const previewStage = document.querySelector("[data-preview-widget='clock']") as HTMLElement;
    expect(previewStage).not.toBeNull();

    // Right-click Clock preview stage -> switch to Digital
    fireEvent.contextMenu(previewStage, { clientX: 320, clientY: 320 });
    const previewMenu = getActiveMenu();
    fireEvent.click(within(previewMenu).getByRole("menuitem", { name: "Digital" }));
    stored = JSON.parse(localStorage.getItem(WIDGETS_STORAGE_KEY) || "{}");
    expect(stored.clockMode).toBe("digital");
  });
});
