import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { NotesProvider } from "../context/NotesContext";
import { updateGlobalSetting } from "../hooks/useSettings";
import { START_APP_CATEGORIES } from "../data/startApps";
import { WindowsStartMenu } from "./WindowsStartMenu";
import { WindowsTaskbar } from "./WindowsTaskbar";

function renderStartMenu(overrides?: Partial<React.ComponentProps<typeof WindowsStartMenu>>) {
  const onClose = vi.fn();
  const onLaunchRoute = vi.fn();
  const onSelectChannel = vi.fn();
  const onLockScreen = vi.fn();
  const onRestartSystem = vi.fn();
  const onShutdownSystem = vi.fn();

  const utils = render(
    <NotesProvider>
      <WindowsStartMenu
        isOpen
        onClose={onClose}
        onLaunchRoute={onLaunchRoute}
        channels={[
          {
            id: "ch-1",
            name: "Sodium News Live",
            slug: "sodium-news-live",
            logo: "/favicon.ico",
            category: "News",
            url: "https://example.com/stream.m3u8",
          },
        ]}
        onSelectChannel={onSelectChannel}
        onLockScreen={onLockScreen}
        onRestartSystem={onRestartSystem}
        onShutdownSystem={onShutdownSystem}
        {...overrides}
      />
    </NotesProvider>,
  );

  return {
    ...utils,
    onClose,
    onLaunchRoute,
    onSelectChannel,
    onLockScreen,
    onRestartSystem,
    onShutdownSystem,
  };
}

describe("WindowsStartMenu", () => {
  beforeEach(() => {
    localStorage.clear();
    updateGlobalSetting("mobileMode", false);
    updateGlobalSetting("reduceAllMotion", true);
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

  it("renders narrower borderless Start Menu layout with Type here to search, 4-col Pinned, Show all folder, 3-card For you, and footer", () => {
    renderStartMenu();

    const dialog = document.getElementById("windows-start-menu")!;
    expect(dialog).not.toBeNull();
    expect(dialog.getAttribute("aria-label")).toBe("Begin Menu");
    expect(dialog.className).toContain("max-w-[580px]");
    expect(dialog.className).toContain("border-0");
    expect(dialog.className).toContain("outline-none");
    expect(dialog.style.backgroundColor).toBe("rgba(226, 233, 243, 0.4)");
    expect(dialog.style.backdropFilter).toBe("blur(36px) saturate(165%)");

    expect(screen.getByPlaceholderText("Type here to search")).toBeInTheDocument();

    const pinnedRegion = screen.getByRole("region", { name: "Pinned" });
    expect(pinnedRegion.querySelector(".grid.grid-cols-4")).not.toBeNull();
    expect(pinnedRegion.textContent).not.toContain("All apps");
    expect(pinnedRegion.textContent).not.toContain("Sodium Apps");
    expect(within(pinnedRegion).getByRole("button", { name: "Show all" })).toBeInTheDocument();
    expect(
      within(pinnedRegion).getByRole("button", { name: "Featured Watch" }),
    ).toBeInTheDocument();

    const forYouRegion = screen.getByRole("region", { name: "For you" });
    expect(within(forYouRegion).getByRole("button", { name: "View more" })).toBeInTheDocument();
    const forYouGrid = forYouRegion.querySelector(".grid.grid-cols-3");
    expect(forYouGrid).not.toBeNull();
    expect(forYouGrid!.querySelectorAll(":scope > button").length).toBe(3);

    const footer = screen.getByLabelText("Begin menu footer");
    expect(within(footer).getByRole("button", { name: "Preferences" })).toBeInTheDocument();
    expect(within(footer).getByRole("button", { name: "Power" })).toBeInTheDocument();
  }, 15000);

  it("opens All apps from Show all big folder, switches between A-Z and Categories, and launches Craftmine", () => {
    const { onLaunchRoute, onClose } = renderStartMenu();

    fireEvent.click(screen.getByRole("button", { name: "Show all" }));
    const allAppsRegion = screen.getByRole("region", { name: "All apps" });
    expect(within(allAppsRegion).getByRole("button", { name: "Calculator" })).toBeInTheDocument();

    fireEvent.click(within(allAppsRegion).getByRole("button", { name: "Categories" }));
    for (const category of START_APP_CATEGORIES) {
      expect(within(allAppsRegion).getByRole("button", { name: category })).toBeInTheDocument();
    }

    const gamesBtn = within(allAppsRegion).getByRole("button", { name: "Games" });
    expect(gamesBtn).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(gamesBtn);
    expect(gamesBtn).toHaveAttribute("aria-expanded", "true");

    fireEvent.click(within(allAppsRegion).getByRole("button", { name: "Craftmine" }));
    expect(onLaunchRoute).toHaveBeenCalledWith("/craftmine", undefined);
    expect(onClose).toHaveBeenCalled();
  }, 15000);

  it("closes Start Menu and opens Search Menu when clicking Type here to search, and opens Power menu", () => {
    const onOpenSearch = vi.fn();
    const dispatchSpy = vi.spyOn(window, "dispatchEvent");
    const { onLaunchRoute, onClose, onRestartSystem } = renderStartMenu({ onOpenSearch });

    const searchInput = screen.getByPlaceholderText("Type here to search");
    fireEvent.click(searchInput);
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onOpenSearch).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole("button", { name: "Power" }));
    const powerMenu = screen.getByRole("menu", { name: "Power" });
    expect(within(powerMenu).getByRole("menuitem", { name: "Lock session" })).toBeInTheDocument();
    expect(within(powerMenu).getByRole("menuitem", { name: "Shut down" })).toBeInTheDocument();

    fireEvent.click(within(powerMenu).getByRole("menuitem", { name: "Restart session" }));
    expect(onClose).toHaveBeenCalledTimes(2);
    expect(onRestartSystem).toHaveBeenCalled();
    expect(onLaunchRoute).not.toHaveBeenCalled();

    dispatchSpy.mockRestore();
  });

  it("dispatches focus-topbar-search event when no onOpenSearch callback is passed", () => {
    const onFocusSearch = vi.fn();
    window.addEventListener("vplay:focus-topbar-search", onFocusSearch);
    const { onClose } = renderStartMenu();

    fireEvent.click(screen.getByPlaceholderText("Type here to search"));
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onFocusSearch).toHaveBeenCalledTimes(1);

    window.removeEventListener("vplay:focus-topbar-search", onFocusSearch);
  });

  it("recommends a random VTV channel on the Start Menu Watch card and launches it when clicked", () => {
    const vtvChannels = [
      {
        id: "htv7",
        name: "HTV7 HD",
        slug: "htv7",
        logo: "/logos/htv7.png",
        category: "Kênh địa phương",
        url: "https://example.com/htv7.m3u8",
      },
      {
        id: "vtv1",
        name: "VTV1 HD",
        slug: "vtv1",
        logo: "/favicon.ico",
        category: "Kênh VTV",
        url: "https://example.com/vtv1.m3u8",
      },
      {
        id: "vtv3",
        name: "VTV3 HD",
        slug: "vtv3",
        logo: "/favicon.ico",
        category: "Kênh VTV",
        url: "https://example.com/vtv3.m3u8",
      },
      {
        id: "vtv9",
        name: "VTV9 HD",
        slug: "vtv9",
        logo: "/favicon.ico",
        category: "Kênh VTV",
        url: "https://example.com/vtv9.m3u8",
      },
    ];

    const { onSelectChannel, onLaunchRoute, onClose } = renderStartMenu({
      channels: vtvChannels,
    });

    const watchCard = screen.getByRole("button", { name: "Featured Watch" });
    const pickedId = watchCard.getAttribute("data-featured-channel-id");
    expect(["vtv1", "vtv3", "vtv9"]).toContain(pickedId);
    expect(watchCard.textContent).toBe("Watch");
    const logoBox = watchCard.querySelector(".bg-white\\/75");
    expect(logoBox).not.toBeNull();
    expect(logoBox?.className).toContain("dark:bg-white/[0.06]");
    expect(logoBox?.querySelector("img")).not.toBeNull();

    fireEvent.click(watchCard);
    expect(onSelectChannel).toHaveBeenCalledWith(expect.objectContaining({ id: pickedId }));
    expect(onLaunchRoute).toHaveBeenCalledWith(`/live-tv?channel=${pickedId}`);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("morphs from Start Menu into Search Menu with width and height transition when clicking Type here to search", async () => {
    updateGlobalSetting("reduceAllMotion", false);
    const noop = () => {};
    const onClose = vi.fn();

    render(
      <NotesProvider>
        <WindowsStartMenu
          isOpen
          onClose={onClose}
          onLaunchRoute={noop}
          channels={[]}
          onSelectChannel={noop}
        />
        <WindowsTaskbar
          tabs={[]}
          activeTabId=""
          windowStates={{}}
          isStartMenuOpen
          onToggleStartMenu={noop}
          onCloseStartMenu={onClose}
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

    fireEvent.click(screen.getByPlaceholderText("Type here to search"));
    await waitFor(() => {
      const searchFlyout = document.getElementById("windows-taskbar-search-flyout");
      expect(searchFlyout).not.toBeNull();
      expect(searchFlyout?.getAttribute("data-morph-from-start")).toBe("true");
      expect(Number(searchFlyout?.getAttribute("data-morph-source-width"))).toBeGreaterThan(396);
      expect(Number(searchFlyout?.getAttribute("data-morph-source-height"))).toBeGreaterThan(400);
    });
  });
});
