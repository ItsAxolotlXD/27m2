import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { updateGlobalSetting } from "../hooks/useSettings";
import {
  DEFAULT_WIDGETS_PREFS,
  WIDGETS_STORAGE_KEY,
  WindowsWidgetsBoard,
} from "./WindowsWidgetsBoard";

const getActiveContextMenu = (name = "Widget context menu") => {
  const menus = screen.getAllByRole("menu", { name });
  const active = menus.find((m) => m.closest(".pointer-events-auto"));
  expect(active).toBeDefined();
  return active!;
};

describe("WindowsWidgetsBoard macOS-style widgets pane", () => {
  beforeEach(() => {
    localStorage.clear();
    updateGlobalSetting("theme", "dark");
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        json: async () => ({}),
      }),
    );
  });

  it("renders a 2-widgets-per-row pane with Calendar (wide 2x4), Clock (analog 2x2), Tips (2x2), Notes (2x4), Weather (2x4), and Photos (4x4) with white shadowless iOS/macOS labels underneath and no ... buttons", () => {
    updateGlobalSetting("theme", "light");
    render(
      <WindowsWidgetsBoard
        isOpen
        onClose={() => {}}
        onLaunchRoute={() => {}}
        channels={[]}
        onSelectChannel={() => {}}
      />,
    );

    const pane = document.getElementById("windows-widgets-board");
    expect(pane).not.toBeNull();
    expect(pane?.getAttribute("data-widgets-pane")).toBe("macos");
    expect(pane?.style.backgroundColor).toBe("transparent");

    const backdropShell = document.querySelector(
      '[data-widgets-pane-backdrop="true"]',
    ) as HTMLElement | null;
    expect(backdropShell).not.toBeNull();
    expect(backdropShell?.style.backgroundColor).toBe("transparent");
    expect(backdropShell?.style.backdropFilter).toContain("blur(");
    expect(backdropShell?.style.opacity).not.toBe("0");
    expect(backdropShell?.style.bottom).toBe("0px");
    expect(backdropShell?.style.width).toBe("380px");
    expect(backdropShell?.style.maxWidth).toBe("100vw");

    const grid = screen.getByTestId("pinned-widgets-grid");
    expect(grid.className).toContain("sm:grid-cols-4");
    expect(grid.className).toContain("grid-flow-dense");
    expect(grid.className).toContain("auto-rows-[106px]");

    // No Discover tab, Settings tab, splash screen overlay, or ... widget option buttons
    expect(screen.queryByRole("button", { name: /^Discover$/i })).toBeNull();
    expect(screen.queryByRole("button", { name: /^Settings$/i })).toBeNull();
    expect(screen.queryByRole("button", { name: "Widget options" })).toBeNull();
    expect(screen.queryByText(/Loading Widgets/i)).toBeNull();
    expect(document.body.textContent).not.toContain("Update blogs");
    expect(document.body.textContent).not.toContain("Feed");

    // Verify exact default order, sizes, analog clock face, and white shadowless labels even in light mode
    expect(DEFAULT_WIDGETS_PREFS.clockMode).toBe("analog");
    const cards = Array.from(grid.querySelectorAll("[data-widget-id]")) as HTMLElement[];
    expect(cards.map((c) => c.getAttribute("data-widget-id"))).toEqual([
      "calendar",
      "clock",
      "tips",
      "notes",
      "weather",
      "photos",
    ]);
    expect(cards.map((c) => c.getAttribute("data-widget-size"))).toEqual([
      "wide",
      "small",
      "small",
      "wide",
      "wide",
      "large",
    ]);
    expect(cards[0].className).toContain("col-span-2 sm:col-span-4 row-span-2");
    expect(cards[1].className).toContain("col-span-2 row-span-2");
    expect(cards[2].className).toContain("col-span-2 row-span-2");
    expect(cards[3].className).toContain("col-span-2 sm:col-span-4 row-span-2");
    expect(cards[4].className).toContain("col-span-2 sm:col-span-4 row-span-2");
    expect(cards[5].className).toContain("col-span-2 sm:col-span-4 row-span-4");

    const labelEls = cards.map((c) => c.querySelector("[data-widget-label='true']") as HTMLElement);
    expect(labelEls.map((el) => el.textContent?.trim())).toEqual([
      "Calendar",
      "Clock",
      "Tips",
      "Notes",
      "Weather",
      "Photos",
    ]);
    for (const labelEl of labelEls) {
      expect(labelEl.className).not.toContain("text-white");
      expect(labelEl.style.color).toBe("rgb(255, 255, 255)");
      expect(labelEl.style.textShadow).toBe("none");
      expect(labelEl.style.filter).toBe("none");
    }
  });

  it("lets users write basic plain-text notes inside the Notes widget and open them in Slateboard via right-click menu", () => {
    const onLaunchRoute = vi.fn();
    const onClose = vi.fn();
    render(
      <WindowsWidgetsBoard
        isOpen
        onClose={onClose}
        onLaunchRoute={onLaunchRoute}
        channels={[]}
        onSelectChannel={() => {}}
      />,
    );

    const grid = screen.getByTestId("pinned-widgets-grid");
    const notesCard = grid.querySelector("[data-widget-id='notes']") as HTMLElement;
    expect(notesCard).not.toBeNull();
    const notesSurface = notesCard.querySelector("[data-notes-widget='true']") as HTMLElement;
    expect(notesSurface.className).toContain("border-0");

    // Verify no title input, no recent notes list, no Open Notes link, no date stamp
    expect(within(notesCard).queryByLabelText("Quick note title")).toBeNull();
    expect(within(notesCard).queryByText(/Recent notes/i)).toBeNull();
    expect(within(notesCard).queryByText(/Open Notes/i)).toBeNull();

    const newNoteBtn = within(notesCard).getByRole("button", { name: "New quick note" });
    fireEvent.click(newNoteBtn);

    const bodyTextarea = within(notesCard).getByLabelText(
      "Quick note content",
    ) as HTMLTextAreaElement;

    fireEvent.change(bodyTextarea, { target: { value: "Milk\nCoffee beans" } });

    const savedNotes = JSON.parse(localStorage.getItem("vone_notes_multi_v1") || "[]");
    expect(savedNotes[0]?.content).toContain("Milk");
    expect(savedNotes[0]?.content).toContain("Coffee beans");

    // Right-click Notes -> Open in Slateboard
    fireEvent.contextMenu(notesCard, { clientX: 120, clientY: 360 });
    const menu = getActiveContextMenu();
    const openSlateboardItem = within(menu).getByRole("menuitem", {
      name: /Open in Slateboard/i,
    });
    fireEvent.click(openSlateboardItem);

    const pendingOpen = JSON.parse(localStorage.getItem("sparkle_notepad_open_entry_v1") || "{}");
    expect(pendingOpen.name).toBe("Quick Note.txt");
    expect(pendingOpen.textContent).toBe("Milk\nCoffee beans");
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onLaunchRoute).toHaveBeenCalledWith("/notepad");
  });

  it("lets users resize any widget via right-click -> Resize to Small (2x2), Wide (2x4), or Large (4x4)", () => {
    render(
      <WindowsWidgetsBoard
        isOpen
        onClose={() => {}}
        onLaunchRoute={() => {}}
        channels={[]}
        onSelectChannel={() => {}}
      />,
    );

    const grid = screen.getByTestId("pinned-widgets-grid");
    const tipsCard = grid.querySelector("[data-widget-id='tips']") as HTMLElement;
    expect(tipsCard.getAttribute("data-widget-size")).toBe("small");

    fireEvent.contextMenu(tipsCard, { clientX: 220, clientY: 220 });
    fireEvent.click(within(getActiveContextMenu()).getByRole("menuitem", { name: /Resize/i }));
    fireEvent.click(
      within(getActiveContextMenu("Widget context menu submenu")).getByRole("menuitem", {
        name: "Wide (2x4)",
      }),
    );

    expect(tipsCard.getAttribute("data-widget-size")).toBe("wide");
    expect(tipsCard.className).toContain("sm:col-span-4 row-span-2");

    fireEvent.contextMenu(tipsCard, { clientX: 220, clientY: 220 });
    fireEvent.click(within(getActiveContextMenu()).getByRole("menuitem", { name: /Resize/i }));
    fireEvent.click(
      within(getActiveContextMenu("Widget context menu submenu")).getByRole("menuitem", {
        name: "Large (4x4)",
      }),
    );

    expect(tipsCard.getAttribute("data-widget-size")).toBe("large");
    expect(tipsCard.className).toContain("sm:col-span-4 row-span-4");

    const stored = JSON.parse(localStorage.getItem(WIDGETS_STORAGE_KEY) || "{}");
    expect(stored.widgetSizes?.tips).toBe("large");
  });

  it("opens Widgets picker as a dedicated window route instead of an inline flyout dialog", () => {
    const onClose = vi.fn();
    const onLaunchRoute = vi.fn();

    render(
      <WindowsWidgetsBoard
        isOpen
        onClose={onClose}
        onLaunchRoute={onLaunchRoute}
        channels={[]}
        onSelectChannel={() => {}}
      />,
    );

    const addBtn = document.getElementById("btn-widgets-add") as HTMLElement;
    expect(addBtn).not.toBeNull();
    expect(addBtn.textContent).toContain("Widgets picker");
    fireEvent.click(addBtn);

    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onLaunchRoute).toHaveBeenCalledWith("/add-widgets");
  });

  it("lets users unpin a widget directly from the widget right-click menu", () => {
    localStorage.setItem(
      WIDGETS_STORAGE_KEY,
      JSON.stringify({
        enabledWidgets: ["weather", "clock"],
        weatherUnit: "C",
        selectedCityId: "seattle",
        clockMode: "digital",
      }),
    );

    render(
      <WindowsWidgetsBoard
        isOpen
        onClose={() => {}}
        onLaunchRoute={() => {}}
        channels={[]}
        onSelectChannel={() => {}}
      />,
    );

    const grid = screen.getByTestId("pinned-widgets-grid");
    expect(grid.querySelectorAll("[data-widget-id]").length).toBe(2);

    const clockCard = grid.querySelector("[data-widget-id='clock']") as HTMLElement | null;
    expect(clockCard).not.toBeNull();

    fireEvent.contextMenu(clockCard!, { clientX: 120, clientY: 220 });
    const unpinBtn = within(getActiveContextMenu()).getByRole("menuitem", { name: "Unpin widget" });
    fireEvent.click(unpinBtn);

    expect(grid.querySelectorAll("[data-widget-id]").length).toBe(1);
    expect(grid.querySelector("[data-widget-id='clock']")).toBeNull();
  });

  it("renders the widget right-click menu using desktop context menu design/dimensions and enlarged widget text", () => {
    render(
      <WindowsWidgetsBoard
        isOpen
        onClose={() => {}}
        onLaunchRoute={() => {}}
        channels={[]}
        onSelectChannel={() => {}}
      />,
    );

    const grid = screen.getByTestId("pinned-widgets-grid");
    const tipsCard = grid.querySelector("[data-widget-id='tips']") as HTMLElement;
    const notesCard = grid.querySelector("[data-widget-id='notes']") as HTMLElement;

    expect(screen.queryByRole("button", { name: "Widget options" })).toBeNull();

    // Enlarged typography on widget cards
    const notesTextarea = within(notesCard).getByLabelText("Quick note content");
    expect(notesTextarea.className).toContain("text-[14px]");
    const tipHeading = within(tipsCard).getByText("Use clipboard history");
    expect(tipHeading.className).toContain("text-[14px]");

    // Right-click menu matches desktop context menu width, item height, and font size
    fireEvent.contextMenu(tipsCard, { clientX: 220, clientY: 220 });
    const actionsMenu = getActiveContextMenu();
    expect(actionsMenu.className).toContain("w-[228px]");
    expect(actionsMenu.className).toContain("p-1.5");
    expect(actionsMenu.className).toContain("fluent-context-menu");

    const unpinItem = within(actionsMenu).getByRole("menuitem", { name: "Unpin widget" });
    expect(unpinItem.className).toContain("h-[36px]");
    expect(unpinItem.className).toContain("text-[13px]");
  });

  it("renders the updated iOS/macOS Fantastical-style Calendar widget and allows switching small card styles via right-click", () => {
    render(
      <WindowsWidgetsBoard
        isOpen
        onClose={() => {}}
        onLaunchRoute={() => {}}
        channels={[]}
        onSelectChannel={() => {}}
      />,
    );

    const grid = screen.getByTestId("pinned-widgets-grid");
    const calCard = grid.querySelector("[data-widget-id='calendar']") as HTMLElement;
    expect(calCard).not.toBeNull();
    expect(calCard.querySelector("[data-calendar-widget='wide']")).not.toBeNull();

    // Resize calendar to Small (2x2) -> shows Red Header style by default with oversized date & weekday
    fireEvent.contextMenu(calCard, { clientX: 120, clientY: 120 });
    fireEvent.click(within(getActiveContextMenu()).getByRole("menuitem", { name: /Resize/i }));
    fireEvent.click(
      within(getActiveContextMenu("Widget context menu submenu")).getByRole("menuitem", {
        name: "Small (2x2)",
      }),
    );
    const redHeaderCard = calCard.querySelector(
      "[data-calendar-widget='red-header']",
    ) as HTMLElement;
    expect(redHeaderCard).not.toBeNull();
    expect(redHeaderCard.innerHTML).toContain("text-[88px]");
    expect(redHeaderCard.innerHTML).toContain("text-[20px]");

    // Switch small style to Month Grid via right-click menu
    fireEvent.contextMenu(calCard, { clientX: 120, clientY: 120 });
    fireEvent.click(within(getActiveContextMenu()).getByRole("menuitem", { name: "Month Grid" }));
    expect(calCard.querySelector("[data-calendar-widget='month']")).not.toBeNull();
  });

  it("renders updated squircle Analog and Digital Clock widgets filling the square card with 60 perimeter ticks", () => {
    render(
      <WindowsWidgetsBoard
        isOpen
        onClose={() => {}}
        onLaunchRoute={() => {}}
        channels={[]}
        onSelectChannel={() => {}}
      />,
    );

    const grid = screen.getByTestId("pinned-widgets-grid");
    const clockCard = grid.querySelector("[data-widget-id='clock']") as HTMLElement;
    expect(clockCard).not.toBeNull();

    const clockSurface = clockCard.querySelector("[data-clock-widget='analog']") as HTMLElement;
    expect(clockSurface).not.toBeNull();
    expect(clockSurface.className).toContain("p-0");

    // Analog squircle face fills widget (w-full h-full, 60 perimeter ticks, 12/3/6/9)
    const analogFace = clockCard.querySelector("[data-clock-face='analog']") as SVGElement;
    expect(analogFace).not.toBeNull();
    expect(analogFace.getAttribute("class")).toContain("w-full h-full");
    expect(analogFace.querySelectorAll("[data-clock-tick]").length).toBe(60);
    expect(analogFace.textContent).toContain("12");
    expect(analogFace.textContent).toContain("3");
    expect(analogFace.textContent).toContain("6");
    expect(analogFace.textContent).toContain("9");

    // Switch Clock mode to Digital via right-click menu
    fireEvent.contextMenu(clockCard, { clientX: 120, clientY: 220 });
    fireEvent.click(within(getActiveContextMenu()).getByRole("menuitem", { name: "Digital" }));

    const digitalFace = clockCard.querySelector("[data-clock-face='digital']") as SVGElement;
    expect(digitalFace).not.toBeNull();
    expect(digitalFace.querySelectorAll("[data-clock-tick]").length).toBe(60);
    expect(digitalFace.textContent).toMatch(/\d{1,2}:\d{2}/);
  });

  it("opens a right-click context menu on widgets in the pane with Move to top, Pin to desktop, Resize, Slateboard, and Unpin without closing the board", () => {
    const onClose = vi.fn();
    const onLaunchRoute = vi.fn();
    render(
      <WindowsWidgetsBoard
        isOpen
        onClose={onClose}
        onLaunchRoute={onLaunchRoute}
        channels={[]}
        onSelectChannel={() => {}}
      />,
    );

    const grid = screen.getByTestId("pinned-widgets-grid");
    const clockCard = grid.querySelector("[data-widget-id='clock']") as HTMLElement;
    const tipsCard = grid.querySelector("[data-widget-id='tips']") as HTMLElement;
    const notesCard = grid.querySelector("[data-widget-id='notes']") as HTMLElement;

    // Right-click Clock widget -> Move to top
    fireEvent.contextMenu(clockCard, { clientX: 120, clientY: 220 });
    const clockMenu = getActiveContextMenu();
    expect(within(clockMenu).getByRole("menuitem", { name: "Move to top" })).toBeInTheDocument();
    expect(within(clockMenu).getByRole("menuitem", { name: "Pin to desktop" })).toBeInTheDocument();
    expect(within(clockMenu).getByRole("menuitem", { name: "Resize" })).toBeInTheDocument();
    fireEvent.click(within(clockMenu).getByRole("menuitem", { name: "Move to top" }));

    expect(onClose).not.toHaveBeenCalled();
    const storedAfterMove = JSON.parse(localStorage.getItem(WIDGETS_STORAGE_KEY) || "{}");
    expect(storedAfterMove.enabledWidgets[0]).toBe("clock");

    // Right-click Tips widget -> Resize via submenu -> Wide (2x4)
    fireEvent.contextMenu(tipsCard, { clientX: 220, clientY: 220 });
    fireEvent.click(within(getActiveContextMenu()).getByRole("menuitem", { name: "Resize" }));
    fireEvent.click(
      within(getActiveContextMenu("Widget context menu submenu")).getByRole("menuitem", {
        name: "Wide (2x4)",
      }),
    );
    expect(tipsCard.getAttribute("data-widget-size")).toBe("wide");
    expect(onClose).not.toHaveBeenCalled();

    // Right-click Notes widget -> Open in Slateboard
    fireEvent.contextMenu(notesCard, { clientX: 120, clientY: 360 });
    fireEvent.click(
      within(getActiveContextMenu()).getByRole("menuitem", { name: "Open in Slateboard" }),
    );
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onLaunchRoute).toHaveBeenCalledWith("/notepad");
  });
});
