import { fireEvent, render, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { NotesProvider } from "../context/NotesContext";
import { updateGlobalSetting } from "../hooks/useSettings";
import { WindowsTaskbar } from "./WindowsTaskbar";

const noop = () => {};

function renderTaskbar() {
  return render(
    <NotesProvider>
      <WindowsTaskbar
        tabs={[]}
        activeTabId=""
        windowStates={{}}
        isStartMenuOpen={false}
        onToggleStartMenu={noop}
        onCloseStartMenu={noop}
        isDirectCommandOpen={false}
        onToggleDirectCommand={noop}
        onCloseDirectCommand={noop}
        onTaskbarWindowClick={noop}
        onLaunchRoute={noop}
        onLaunchNewWindow={noop}
        onCreateNewWindow={noop}
        onCloseWindow={noop}
        onMinimizeWindow={noop}
        onToggleMaximizeWindow={noop}
        onDuplicateWindow={noop}
        onShowDesktop={noop}
        channels={[]}
        onSelectChannel={noop}
      />
    </NotesProvider>,
  );
}

describe("WindowsTaskbar Mobile mode date-time tray", () => {
  beforeEach(() => {
    localStorage.clear();
    Object.defineProperty(window, "matchMedia", {
      writable: true,
      value: vi.fn().mockImplementation((query: string) => ({
        matches: false,
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    });
    vi.stubGlobal(
      "ResizeObserver",
      class {
        observe() {}
        unobserve() {}
        disconnect() {}
      },
    );
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        json: async () => ({}),
      }),
    );
  });

  it("opens and toggles Widgets when clicking the date-time tray in Mobile mode", async () => {
    updateGlobalSetting("mobileMode", true);
    renderTaskbar();

    const clockTray = document.getElementById("btn-taskbar-clock-tray");
    expect(clockTray).not.toBeNull();
    expect(clockTray?.getAttribute("aria-expanded")).toBe("false");
    expect(document.getElementById("windows-widgets-board")).toBeNull();

    fireEvent.mouseDown(clockTray!);
    fireEvent.click(clockTray!);

    await waitFor(() => {
      expect(document.getElementById("windows-widgets-board")).not.toBeNull();
    });
    expect(clockTray?.getAttribute("aria-expanded")).toBe("true");
    expect(document.body.textContent).not.toContain("Customize controls");

    // Clicking the date-time tray again closes Widgets cleanly
    fireEvent.mouseDown(clockTray!);
    fireEvent.click(clockTray!);

    await waitFor(() => {
      expect(document.getElementById("windows-widgets-board")).toBeNull();
    });
    expect(clockTray?.getAttribute("aria-expanded")).toBe("false");
  });

  it("opens Notification Center instead of Quick Settings or Widgets on desktop date-time tray", async () => {
    updateGlobalSetting("mobileMode", false);
    renderTaskbar();

    const clockTray = document.getElementById("btn-taskbar-clock-tray");
    expect(clockTray).not.toBeNull();

    fireEvent.mouseDown(clockTray!);
    fireEvent.click(clockTray!);

    await waitFor(() => {
      expect(document.getElementById("windows-notification-center")).not.toBeNull();
      expect(document.body.textContent).toContain("Notifications");
      expect(document.body.textContent).toContain("Clear all");
    });
    expect(document.getElementById("windows-control-center")).toBeNull();
    expect(document.getElementById("windows-widgets-board")).toBeNull();
  });

  it("renders refreshed search icon (96642006) in Mobile mode taskbar search button", () => {
    updateGlobalSetting("mobileMode", true);
    updateGlobalSetting("refreshedSearchIcon", true);
    renderTaskbar();

    const searchBtn = document.getElementById("windows-taskbar-search-btn");
    expect(searchBtn).not.toBeNull();
    const img = searchBtn?.querySelector("img");
    expect(img).not.toBeNull();
    expect(img?.getAttribute("src")).toContain(".x-icon");

    updateGlobalSetting("refreshedSearchIcon", true);
  });
});
