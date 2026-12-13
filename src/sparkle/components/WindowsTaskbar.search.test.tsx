import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { NotesProvider } from "../context/NotesContext";
import { updateGlobalSetting } from "../hooks/useSettings";
import { WindowsTaskbar } from "./WindowsTaskbar";

const noop = () => {};

function renderTaskbar(
  onLaunchRoute = vi.fn(),
  powerCallbacks?: {
    onShutdownSystem?: () => void;
    onRestartSystem?: () => void;
    onLockScreen?: () => void;
  },
) {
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
        onLaunchRoute={onLaunchRoute}
        onLaunchNewWindow={noop}
        onCreateNewWindow={noop}
        onCloseWindow={noop}
        onMinimizeWindow={noop}
        onToggleMaximizeWindow={noop}
        onDuplicateWindow={noop}
        onShowDesktop={noop}
        onShutdownSystem={powerCallbacks?.onShutdownSystem}
        onRestartSystem={powerCallbacks?.onRestartSystem}
        onLockScreen={powerCallbacks?.onLockScreen}
        channels={[]}
        onSelectChannel={noop}
      />
    </NotesProvider>,
  );
}

describe("WindowsTaskbar Start Search UI, NaturalLanguageSearchIndex & DynamicSearchPreviews", () => {
  beforeEach(() => {
    localStorage.clear();
    updateGlobalSetting("mobileMode", false);
    updateGlobalSetting("reimaginedDockbar", false);
    updateGlobalSetting("dockbarMagnification", false);
    updateGlobalSetting("dockbarMagnificationScale", 1.5);
    updateGlobalSetting("naturalLanguageSearchIndex", true);
    updateGlobalSetting("dynamicSearchPreviews", true);
    updateGlobalSetting("searchResultActions", true);
    updateGlobalSetting("searchResultApps", true);
    updateGlobalSetting("searchResultFiles", true);
    updateGlobalSetting("searchResultFolders", true);
    updateGlobalSetting("searchResultSettings", true);
    updateGlobalSetting("searchResultWeb", true);
    updateGlobalSetting("searchHistoryEnabled", true);
    updateGlobalSetting("mousePointerSize", 1);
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

  it("renders floating search box with icon controls and omits Suggested label", () => {
    renderTaskbar();
    const taskbarInput = screen.getByPlaceholderText("Search here");
    fireEvent.focus(taskbarInput);

    const flyout = document.getElementById("windows-taskbar-search-flyout");
    expect(flyout).not.toBeNull();
    expect(flyout?.textContent).not.toContain("Suggested");
    expect(flyout?.textContent).not.toContain("Clear all");

    const flyoutBox = document.getElementById("windows-flyout-search-box");
    expect(flyoutBox).not.toBeNull();
    expect(flyoutBox?.className).toContain("app-search-box");

    const shuffleBtn = screen.getByRole("button", { name: "Shuffle suggestions" });
    const filterBtn = screen.getByRole("button", { name: "Filter search results" });
    const recentBtn = screen.getByRole("button", { name: "Show recent searches" });
    const clearBtn = screen.getByRole("button", { name: "Clear all recent searches" });
    expect(flyoutBox?.contains(shuffleBtn)).toBe(true);
    expect(flyoutBox?.contains(filterBtn)).toBe(true);
    expect(flyoutBox?.contains(recentBtn)).toBe(true);
    expect(flyoutBox?.contains(clearBtn)).toBe(true);
    expect(flyoutBox?.className).toContain("h-[38px]");
    expect(flyoutBox?.className).toContain("app-search-box--no-underline");
    expect(flyoutBox?.className).toContain("!outline-none");

    const searchIcon = screen.getByTestId("flyout-search-icon");
    expect(searchIcon.tagName.toLowerCase()).toBe("svg");
    expect(searchIcon.getAttribute("class")).toContain("w-[16px]");
    expect(searchIcon.getAttribute("class")).toContain("h-[16px]");

    const scrollPanel = screen.getByTestId("search-results-height-panel");
    expect(scrollPanel.className).toContain("overflow-y-auto");
    expect(scrollPanel.className).toContain("search-menu-scroller");

    // Refresh button appears to the left of Filter, and Filter sits adjacent to clock rewind
    expect(
      Boolean(shuffleBtn.compareDocumentPosition(filterBtn) & Node.DOCUMENT_POSITION_FOLLOWING),
    ).toBe(true);
    expect(
      Boolean(filterBtn.compareDocumentPosition(recentBtn) & Node.DOCUMENT_POSITION_FOLLOWING),
    ).toBe(true);
  });

  it("groups Search Menu results by category and filters via the Filter menu", () => {
    renderTaskbar();
    const taskbarInput = screen.getByPlaceholderText("Search here");
    fireEvent.focus(taskbarInput);

    const flyout = document.getElementById("windows-taskbar-search-flyout") as HTMLElement;
    const flyoutInput = screen.getByPlaceholderText("Search");

    // Empty suggestions are grouped into Apps / Files / Folders sections
    expect(flyout.querySelector('[data-search-category="Apps"]')).not.toBeNull();
    expect(flyout.querySelector('[data-search-category="Files"]')).not.toBeNull();
    expect(flyout.querySelector('[data-search-category="Folders"]')).not.toBeNull();

    // Searching yields categorized sections including Search the web with white headings in dark mode
    fireEvent.change(flyoutInput, { target: { value: "note" } });
    expect(flyout.querySelector('[data-search-category="Actions"]')).not.toBeNull();
    expect(flyout.querySelector('[data-search-category="Apps"]')).not.toBeNull();
    expect(flyout.querySelector('[data-search-category="Search the web"]')).not.toBeNull();
    const categoryHeading = flyout.querySelector(
      '[data-search-category="Apps"] [data-search-category-heading="true"]',
    );
    expect(categoryHeading?.className).toContain("dark:text-[#ffffff]");

    // Open Filter menu and test every category
    const filterBtn = screen.getByRole("button", { name: "Filter search results" });
    fireEvent.click(filterBtn);
    const menu = screen.getByRole("menu", { name: "Filter search categories" });
    expect(menu).toBeInTheDocument();
    for (const label of [
      "All results",
      "Actions",
      "Apps",
      "Files",
      "Folders",
      "Settings",
      "Search the web",
    ]) {
      expect(screen.getByRole("menuitemradio", { name: label })).toBeInTheDocument();
    }

    fireEvent.click(screen.getByRole("menuitemradio", { name: "Settings" }));
    fireEvent.change(flyoutInput, { target: { value: "night light" } });
    expect(flyout.querySelector('[data-search-category="Settings"]')).not.toBeNull();
    expect(flyout.querySelector('[data-search-category="Apps"]')).toBeNull();
    expect(flyout.querySelector('[data-search-category="Search the web"]')).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Filter search results" }));
    fireEvent.click(screen.getByRole("menuitemradio", { name: "Folders" }));
    fireEvent.change(flyoutInput, { target: { value: "documents" } });
    expect(flyout.querySelector('[data-search-category="Folders"]')).not.toBeNull();
    expect(flyout.querySelector('[data-search-category="Settings"]')).toBeNull();
  });

  it("matches natural-language intents when NaturalLanguageSearchIndex is enabled", () => {
    const onLaunchRoute = vi.fn();
    renderTaskbar(onLaunchRoute);

    const taskbarInput = screen.getByPlaceholderText("Search here");
    fireEvent.focus(taskbarInput);

    const flyoutInput = screen.getByPlaceholderText("Search");
    fireEvent.change(flyoutInput, { target: { value: "set an alarm" } });

    const clockResult = screen.getByTitle("Calendar and Clock");
    expect(clockResult).toBeInTheDocument();
    fireEvent.click(clockResult);
    expect(onLaunchRoute).toHaveBeenCalledWith("/clock");
  });

  it("displays interactive weather, clock, task manager, brightness, and volume cards", () => {
    const onLaunchRoute = vi.fn();
    renderTaskbar(onLaunchRoute);
    const taskbarInput = screen.getByPlaceholderText("Search here");
    fireEvent.focus(taskbarInput);

    const flyoutInput = screen.getByPlaceholderText("Search");
    fireEvent.change(flyoutInput, { target: { value: "weather in San Diego" } });

    expect(screen.getByTestId("dynamic-search-preview-weather")).toBeInTheDocument();
    expect(screen.getByTestId("dynamic-weather-temp").textContent).toBe("66°");
    fireEvent.click(screen.getByRole("button", { name: "C°" }));
    expect(screen.getByTestId("dynamic-weather-temp").textContent).toBe("19°");

    fireEvent.change(flyoutInput, { target: { value: "seconds" } });
    expect(screen.getByTestId("dynamic-search-preview-clock")).toBeInTheDocument();
    expect(screen.getByTestId("dynamic-clock-time")).toBeInTheDocument();
    expect(screen.getByTestId("dynamic-clock-date")).toBeInTheDocument();

    fireEvent.change(flyoutInput, { target: { value: "cpu" } });
    expect(screen.getByTestId("dynamic-search-preview-task-manager")).toBeInTheDocument();

    fireEvent.change(flyoutInput, { target: { value: "dim" } });
    expect(screen.getByRole("slider", { name: "Brightness" })).toBeInTheDocument();

    fireEvent.change(flyoutInput, { target: { value: "loud" } });
    expect(screen.getByRole("slider", { name: "Master volume" })).toBeInTheDocument();

    fireEvent.change(flyoutInput, { target: { value: "make cursor bigger" } });
    expect(screen.getByTestId("dynamic-search-preview-action")).toBeInTheDocument();
    expect(screen.getByTestId("search-action-odion-slider")).toBeInTheDocument();
    expect(screen.getByTestId("search-action-odion-slider-thumb")).toBeInTheDocument();
    expect(screen.getByTestId("search-results-height-panel")).toBeInTheDocument();
    const slider = screen.getByRole("slider", { name: "Mouse pointer size" }) as HTMLInputElement;
    expect(slider.value).toBe("1");

    fireEvent.click(screen.getByRole("button", { name: "Increase" }));
    expect(
      (screen.getByRole("slider", { name: "Mouse pointer size" }) as HTMLInputElement).value,
    ).toBe("2");
  });

  it("performs shutdown, restart, and lock actions directly from the Search Menu", () => {
    const onShutdownSystem = vi.fn();
    const onRestartSystem = vi.fn();
    const onLockScreen = vi.fn();
    renderTaskbar(vi.fn(), { onShutdownSystem, onRestartSystem, onLockScreen });

    const taskbarInput = screen.getByPlaceholderText("Search here");
    fireEvent.focus(taskbarInput);
    const flyoutInput = screen.getByPlaceholderText("Search");

    fireEvent.change(flyoutInput, { target: { value: "shutdown" } });
    const powerCard = screen.getByTestId("dynamic-search-preview-power");
    expect(powerCard).toBeInTheDocument();
    fireEvent.click(powerCard.querySelector("button") as HTMLButtonElement);
    expect(onShutdownSystem).toHaveBeenCalledTimes(1);

    fireEvent.focus(taskbarInput);
    fireEvent.change(screen.getByPlaceholderText("Search"), { target: { value: "restart" } });
    fireEvent.click(
      screen
        .getByTestId("dynamic-search-preview-power")
        .querySelector("button") as HTMLButtonElement,
    );
    expect(onRestartSystem).toHaveBeenCalledTimes(1);

    fireEvent.focus(taskbarInput);
    fireEvent.change(screen.getByPlaceholderText("Search"), { target: { value: "lock" } });
    fireEvent.click(
      screen
        .getByTestId("dynamic-search-preview-power")
        .querySelector("button") as HTMLButtonElement,
    );
    expect(onLockScreen).toHaveBeenCalledTimes(1);
  });

  it("respects Accessibility search category toggles and search history clearing", () => {
    localStorage.setItem(
      "vone_search_history",
      JSON.stringify([{ query: "Clock", subtitle: "Open", timestamp: Date.now() }]),
    );
    renderTaskbar();

    const taskbarInput = screen.getByPlaceholderText("Search here");
    fireEvent.focus(taskbarInput);

    const flyout = document.getElementById("windows-taskbar-search-flyout") as HTMLElement;
    const flyoutInput = screen.getByPlaceholderText("Search");

    fireEvent.change(flyoutInput, { target: { value: "note" } });
    expect(flyout.querySelector('[data-search-category="Apps"]')).not.toBeNull();
    expect(flyout.querySelector('[data-search-category="Search the web"]')).not.toBeNull();

    act(() => {
      updateGlobalSetting("searchResultApps", false);
      updateGlobalSetting("searchResultWeb", false);
    });
    expect(flyout.querySelector('[data-search-category="Apps"]')).toBeNull();
    expect(flyout.querySelector('[data-search-category="Search the web"]')).toBeNull();

    // Clearing search history from Accessibility updates live Search Menu state
    act(() => {
      localStorage.setItem("vone_search_history", JSON.stringify([]));
      window.dispatchEvent(new CustomEvent("sparkle:search-history-cleared"));
    });

    fireEvent.change(flyoutInput, { target: { value: "" } });
    fireEvent.click(screen.getByRole("button", { name: "Show recent searches" }));
    expect(screen.getByText("No recent searches yet")).toBeInTheDocument();
  });

  it("finds and launches Sound Memos from Search UI by name or voice intent", () => {
    const onLaunchRoute = vi.fn();
    renderTaskbar(onLaunchRoute);

    const taskbarInput = screen.getByPlaceholderText("Search here");
    fireEvent.focus(taskbarInput);

    const flyoutInput = screen.getByPlaceholderText("Search");
    fireEvent.change(flyoutInput, { target: { value: "sound memos" } });

    const soundMemosBtn = screen.getByTitle("Sound Memos");
    expect(soundMemosBtn).toBeInTheDocument();
    fireEvent.click(soundMemosBtn);
    expect(onLaunchRoute).toHaveBeenCalledWith("/sound-memos");
  });

  it("shows Dockbar magnification action for magnify, magnifying, magnification, zoom, and scale keywords", () => {
    renderTaskbar();
    const taskbarInput = screen.getByPlaceholderText("Search here");
    fireEvent.focus(taskbarInput);

    const flyout = document.getElementById("windows-taskbar-search-flyout") as HTMLElement;
    const flyoutInput = screen.getByPlaceholderText("Search");

    for (const kw of ["magnify", "magnifying", "magnification", "zoom", "scale"]) {
      fireEvent.change(flyoutInput, { target: { value: kw } });
      expect(screen.getByTestId("dynamic-search-preview-action")).toBeInTheDocument();
      expect(screen.getByRole("switch", { name: "Dockbar magnification" })).toBeInTheDocument();
      expect(flyout.querySelector('[data-search-category="Actions"]')).not.toBeNull();
      expect(screen.getByTitle("Dockbar magnification")).toBeInTheDocument();
    }

    const toggleSwitch = screen.getByRole("switch", { name: "Dockbar magnification" });
    expect(toggleSwitch.getAttribute("aria-checked")).toBe("false");
    fireEvent.click(toggleSwitch);

    const magSlider = screen.getByRole("slider", {
      name: "Magnification size",
    }) as HTMLInputElement;
    expect(magSlider).toBeInTheDocument();
    expect(magSlider.min).toBe("115");
    expect(magSlider.max).toBe("200");
    fireEvent.change(magSlider, { target: { value: "185" } });

    const saved = JSON.parse(localStorage.getItem("waves_system_settings") || "{}") as {
      dockbarMagnification?: boolean;
      dockbarMagnificationScale?: number;
    };
    expect(saved.dockbarMagnification).toBe(true);
    expect(saved.dockbarMagnificationScale).toBe(1.85);
  });
});
