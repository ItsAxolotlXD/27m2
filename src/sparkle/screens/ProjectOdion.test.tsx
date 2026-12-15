import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import type { Session } from "@supabase/supabase-js";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ProjectOdion } from "./ProjectOdion";
import { START_APPS } from "../data/startApps";
import { getStartAppIdForRoute } from "../components/StartAppIcons";
import { WindowFrame, isWindowSidebarExcludedRoute } from "../components/WindowFrame";
import {
  WindowAppSidebar,
  getWindowFrameSurfaceStyle,
  getWindowMainContentSurfaceStyle,
  getWindowSidebarSurfaceStyle,
  getWindowStandaloneSidebarSurfaceStyle,
} from "../components/WindowAppSidebar";
import { WindowsContextMenu } from "../components/WindowsContextMenu";
import { getAppGroup, getAppLaunchRoute, isSingleInstanceApp } from "../utils/windowInstances";
import {
  PC_SETTINGS_STORAGE_KEY,
  loadOdionSettings,
  resolveAccountProfile,
} from "../services/odionStorage";
import { UNINSTALLED_APPS_STORAGE_KEY, resetInstalledApps } from "../services/appInstallStore";
import { getViveFeatures } from "../utils/viveFeatures";
import {
  DEFAULT_SETTINGS,
  resolveDynamicThemeForDate,
  updateGlobalSetting,
  updateMultipleSettings,
} from "../hooks/useSettings";
import { EvaluationWatermark } from "../components/EvaluationWatermark";
import { WindowsBootScreen } from "../components/WindowsBootScreen";
import {
  CUSTOM_WALLPAPER_ID,
  DREAMSCENE_WALLPAPER_ID,
  WINDOWS_WALLPAPERS,
  saveCustomWallpaper,
} from "../constants/wallpapers";
import {
  clearDreamSceneVideo,
  importDreamSceneVideoFile,
  loadDreamSceneVideo,
} from "../services/dreamSceneStorage";

describe("ProjectOdion", () => {
  beforeEach(() => {
    localStorage.clear();
    updateMultipleSettings(DEFAULT_SETTINGS);
    resetInstalledApps();
    if (typeof globalThis.ResizeObserver === "undefined") {
      globalThis.ResizeObserver = class {
        observe() {}
        unobserve() {}
        disconnect() {}
      };
    }
  });

  it("registers Preferences in Start menu, window framing, and route helpers without legacy Settings", () => {
    const entry = START_APPS.find((app) => app.id === "app-project-odion");
    expect(entry).toBeDefined();
    expect(entry?.label).toBe("Preferences");
    expect(entry?.route).toBe("/project-odion");
    expect(entry?.legacyHidden).toBeFalsy();

    expect(START_APPS.find((app) => app.id === "app-settings")).toBeUndefined();
    expect(START_APPS.find((app) => app.id === "app-pc-settings")).toBeUndefined();

    expect(getStartAppIdForRoute("/project-odion")).toBe("app-project-odion");
    expect(isWindowSidebarExcludedRoute("/project-odion")).toBe(false);
    expect(isWindowSidebarExcludedRoute("/feedback")).toBe(false);
    expect(getAppGroup("/project-odion")).toBe("project-odion");
    expect(getAppLaunchRoute("/project-odion")).toBe("/project-odion");
    expect(isSingleInstanceApp("/project-odion")).toBe(true);
  });

  it("synchronizes window frame, sidebar, and main content surfaces with WinUI 3 Gallery", () => {
    expect(getWindowFrameSurfaceStyle("dark").backgroundColor).toBe("rgba(30, 33, 38, 0.9)");
    expect(getWindowFrameSurfaceStyle("light").backgroundColor).toBe("rgba(243, 243, 243, 0.8)");
    expect(getWindowSidebarSurfaceStyle("dark").backgroundColor).toBe("rgba(22, 25, 30, 0.5)");
    expect(getWindowSidebarSurfaceStyle("light").backgroundColor).toBe("transparent");
    expect(getWindowStandaloneSidebarSurfaceStyle("dark").backgroundColor).toBe(
      "rgba(26, 29, 34, 0.95)",
    );
    expect(getWindowStandaloneSidebarSurfaceStyle("light").backgroundColor).toBe(
      "rgba(243, 243, 243, 0.8)",
    );
    expect(getWindowMainContentSurfaceStyle("dark").backgroundColor).toBe(
      "rgba(255, 255, 255, 0.025)",
    );
    expect(getWindowMainContentSurfaceStyle("light").backgroundColor).toBe(
      "rgba(255, 255, 255, 0.35)",
    );
  });

  it("renders Settings (Legacy 2) Home layout and supports renaming the PC", async () => {
    const navigate = vi.fn();
    render(<ProjectOdion navigate={navigate} />);

    expect(screen.getByText("Recommended settings")).toBeTruthy();
    expect(screen.getByText("Personalize your device")).toBeTruthy();
    expect(screen.getByText("Bluetooth devices")).toBeTruthy();
    expect(screen.getByText("Cloud storage")).toBeTruthy();
    expect(screen.getByText("Sodium Workspace Apps")).toBeTruthy();
    expect(screen.getByRole("combobox", { name: "Color mode" })).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Rename" }));
    const pcNameInput = await screen.findByLabelText("New PC name");
    fireEvent.change(pcNameInput, { target: { value: "sodium-workstation" } });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    expect(await screen.findByText("sodium-workstation")).toBeTruthy();
    const saved = JSON.parse(localStorage.getItem(PC_SETTINGS_STORAGE_KEY) || "{}") as {
      deviceName?: string;
    };
    expect(saved.deviceName).toBe("sodium-workstation");
  }, 15000);

  it("navigates to System, renders borderless white 10% opacity blocks in dark mode, and persists settings", async () => {
    updateGlobalSetting("theme", "dark");
    const navigate = vi.fn();
    const { container } = render(<ProjectOdion navigate={navigate} />);

    const expectedSections = [
      "Home",
      "System",
      "Network and connection",
      "Personalization",
      "Apps and Features",
      "Accounts",
      "Date and time",
      "Accessibility",
      "Insider Program",
      "About Sodium",
    ];
    for (const label of expectedSections) {
      expect(screen.getByRole("button", { name: label })).toBeTruthy();
    }

    fireEvent.click(screen.getByRole("button", { name: "System" }));
    const brightnessSlider = await screen.findByRole("slider", { name: "Display brightness" });
    expect(brightnessSlider).toBeTruthy();
    expect(screen.getByRole("slider", { name: "Sound output volume" })).toBeTruthy();
    const energySaverSwitch = screen.getByRole("switch", { name: "Energy saver" });
    expect(energySaverSwitch).toBeTruthy();
    const nightLightSwitch = screen.getByRole("switch", { name: "Night light" });
    expect(nightLightSwitch).toBeTruthy();
    expect(nightLightSwitch).toHaveClass("odion-winui-switch");
    expect(nightLightSwitch.querySelector(".odion-winui-switch-thumb")).toBeTruthy();
    expect(container.querySelector("svg[data-fui-icon]")).toBeTruthy();

    const energySaverBlock = energySaverSwitch.closest('[data-odion-block="true"]');
    const nightLightBlock = nightLightSwitch.closest('[data-odion-block="true"]');
    expect(energySaverBlock).toBeTruthy();
    expect(nightLightBlock).toBeTruthy();
    expect(energySaverBlock).not.toBe(nightLightBlock);
    expect(energySaverBlock?.getAttribute("data-odion-setting")).toBe("energy-saver");
    expect(nightLightBlock?.getAttribute("data-odion-setting")).toBe("night-light");

    const blocks = container.querySelectorAll('[data-odion-block="true"]');
    expect(blocks.length).toBeGreaterThanOrEqual(3);
    blocks.forEach((el) => {
      const style = (el as HTMLElement).style;
      expect(style.backgroundColor).toBe("rgba(255, 255, 255, 0.1)");
      expect(style.borderStyle === "none" || style.border === "none").toBe(true);
      expect(style.outlineStyle === "none" || style.outline === "none").toBe(true);
    });

    fireEvent.change(brightnessSlider, { target: { value: "65" } });
    fireEvent.click(screen.getByRole("switch", { name: "Night light" }));
    const savedPc = JSON.parse(localStorage.getItem(PC_SETTINGS_STORAGE_KEY) || "{}") as {
      brightness?: number;
      nightLight?: boolean;
    };
    expect(savedPc.brightness).toBe(65);
    expect(savedPc.nightLight).toBe(true);
  }, 15000);

  it("navigates to Network and connection and displays banner, toggles, and Bluetooth categories", async () => {
    const navigate = vi.fn();
    render(<ProjectOdion navigate={navigate} />);

    fireEvent.click(screen.getByRole("button", { name: "Network and connection" }));
    expect(await screen.findByText("Network connection")).toBeTruthy();
    expect(screen.getByText("You are all connected!")).toBeTruthy();
    const hotspotSwitch = screen.getByRole("switch", { name: "Mobile hotspot" });
    const airplaneSwitch = screen.getByRole("switch", { name: "Airplane mode" });
    const meteredSwitch = screen.getByRole("switch", { name: "Metered connection" });
    expect(hotspotSwitch).toBeTruthy();
    expect(airplaneSwitch).toBeTruthy();
    expect(meteredSwitch).toBeTruthy();

    const hotspotBlock = hotspotSwitch.closest('[data-odion-block="true"]');
    const airplaneBlock = airplaneSwitch.closest('[data-odion-block="true"]');
    const meteredBlock = meteredSwitch.closest('[data-odion-block="true"]');
    expect(hotspotBlock).toBeTruthy();
    expect(airplaneBlock).toBeTruthy();
    expect(meteredBlock).toBeTruthy();
    expect(new Set([hotspotBlock, airplaneBlock, meteredBlock]).size).toBe(3);

    expect(screen.getByText("Bluetooth devices")).toBeTruthy();
    for (const deviceCat of [
      "Printers / Scanners",
      "Mouse / Touchpad",
      "Keyboard",
      "Cameras",
      "Mobile devices",
    ]) {
      expect(screen.getByText(deviceCat)).toBeTruthy();
    }

    fireEvent.click(screen.getByText("Keyboard"));
    expect(screen.getByText("Keychron K2 Wireless")).toBeTruthy();
  }, 15000);

  it("lists OS apps in Apps and Features and supports uninstalling and reinstalling apps", async () => {
    const navigate = vi.fn();
    render(<ProjectOdion navigate={navigate} />);

    fireEvent.click(screen.getByRole("button", { name: "Apps and Features" }));
    expect(await screen.findByRole("heading", { name: "Apps and Features" })).toBeTruthy();

    const uninstallNotepad = await screen.findByRole("button", {
      name: "Uninstall Notes (text editor)",
    });
    expect(uninstallNotepad).toBeTruthy();

    const uninstallOdion = screen.getByRole("button", {
      name: "Uninstall Preferences",
    }) as HTMLButtonElement;
    expect(uninstallOdion.disabled).toBe(true);

    fireEvent.click(uninstallNotepad);
    const stored = JSON.parse(
      localStorage.getItem(UNINSTALLED_APPS_STORAGE_KEY) || "[]",
    ) as string[];
    expect(stored).toContain("app-notepad");
    expect(await screen.findByRole("button", { name: "Reinstall" })).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Reinstall" }));
    const afterReinstall = JSON.parse(
      localStorage.getItem(UNINSTALLED_APPS_STORAGE_KEY) || "[]",
    ) as string[];
    expect(afterReinstall).not.toContain("app-notepad");
  }, 15000);

  it("allows renaming the running account and updating its profile picture in Accounts", async () => {
    const navigate = vi.fn();
    render(<ProjectOdion navigate={navigate} />);

    fireEvent.click(screen.getByRole("button", { name: "Accounts" }));
    expect(await screen.findByRole("heading", { name: "Accounts" })).toBeTruthy();

    const nameInput = screen.getByLabelText("Display name");
    fireEvent.change(nameInput, { target: { value: "Alex Sodium" } });
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));

    expect(await screen.findByText("Alex Sodium")).toBeTruthy();
    const loaded = loadOdionSettings();
    expect(loaded.userName).toBe("Alex Sodium");
    expect(loaded.userNameCustomized).toBe(true);

    // Custom display name overrides auth metadata label for running account
    const fakeSession = {
      user: {
        email: "alex@example.com",
        user_metadata: { display_name: "Original Auth Name" },
      },
    } as unknown as Session;
    expect(resolveAccountProfile(fakeSession, loaded).displayName).toBe("Alex Sodium");

    const fileInput = screen.getByLabelText("Change profile picture");
    const fakeFile = new File(["avatar-bytes"], "avatar.png", { type: "image/png" });
    fireEvent.change(fileInput, { target: { files: [fakeFile] } });

    await waitFor(() => {
      expect(loadOdionSettings().userAvatar).toMatch(/^data:image\/png;base64,/);
    });
  }, 15000);

  const selectWinUIOption = async (comboboxName: string, optionLabel: string | RegExp) => {
    fireEvent.click(screen.getByRole("combobox", { name: comboboxName }));
    const option = await screen.findByRole("option", { name: optionLabel });
    fireEvent.click(option);
  };

  it("shows Personalization categories on separate pages", async () => {
    const categories = [
      {
        route: "personalization",
        title: "Personalization",
        hidden: ["Themes", "Lock screen", "Dockbar", "Menubar"],
      },
      {
        route: "personalization-desktop",
        title: "Desktop",
        hidden: ["Lock screen", "Dockbar", "Menubar"],
      },
      {
        route: "personalization-lock-screen",
        title: "Lock screen",
        hidden: ["Themes", "Dockbar", "Menubar"],
      },
      {
        route: "personalization-dockbar",
        title: "Dockbar",
        hidden: ["Themes", "Lock screen", "Menubar"],
      },
      {
        route: "personalization-menubar",
        title: "Menubar",
        hidden: ["Themes", "Lock screen", "Dockbar"],
      },
    ];

    for (const category of categories) {
      const { unmount } = render(
        <ProjectOdion navigate={vi.fn()} routeState={{ appSection: category.route }} />,
      );
      expect(
        await screen.findByRole("heading", { name: category.title, level: 1 }),
      ).toBeInTheDocument();
      for (const hiddenHeading of category.hidden) {
        expect(screen.queryByRole("heading", { name: hiddenHeading })).toBeNull();
      }
      unmount();
    }
  });

  it.skip("legacy combined Personalization layout coverage before settings were split into pages", async () => {
    updateGlobalSetting("theme", "dark");
    const navigate = vi.fn();
    const { container } = render(<ProjectOdion navigate={navigate} />);

    fireEvent.click(screen.getByRole("button", { name: "Personalization" }));
    expect(await screen.findByRole("heading", { name: "Personalization" })).toBeTruthy();
    expect(screen.queryByText("Under construction")).toBeNull();

    expect(screen.queryByRole("heading", { name: "Themes" })).toBeNull();
    expect(
      screen.getByRole("navigation", { name: "Personalization settings" }),
    ).toBeInTheDocument();
    for (const category of ["Desktop", "Lock screen", "Dockbar", "Menubar"]) {
      expect(screen.getByRole("button", { name: new RegExp(category) })).toBeInTheDocument();
    }
    fireEvent.click(screen.getByRole("button", { name: /Desktop/ }));
    expect(await screen.findByRole("heading", { name: "Themes" })).toBeTruthy();
    expect(screen.queryByRole("heading", { name: "Dockbar" })).toBeNull();
    expect(screen.queryByRole("heading", { name: "Lock screen" })).toBeNull();
    expect(screen.queryByRole("heading", { name: "Spotlight collection" })).toBeNull();

    // Dark mode option dividers should be thin 0.5px #1D1D1D
    const darkDividers = Array.from(
      container.querySelectorAll('[data-odion-block="true"] > div'),
    ).filter((el) => (el as HTMLElement).style.borderTop !== "");
    expect(darkDividers.length).toBeGreaterThan(0);
    expect(
      darkDividers.every(
        (el) =>
          (el as HTMLElement).style.borderTopWidth === "0.5px" &&
          ["#1d1d1d", "rgb(29, 29, 29)"].includes(
            (el as HTMLElement).style.borderTopColor.toLowerCase(),
          ),
      ),
    ).toBe(true);

    fireEvent.click(screen.getByRole("button", { name: "Back to Personalization" }));
    fireEvent.click(screen.getByRole("button", { name: /Lock screen/ }));
    expect(await screen.findByRole("heading", { name: "Lock screen" })).toBeInTheDocument();
    expect(
      screen.getByRole("combobox", { name: "Lock screen clock font style" }),
    ).toHaveDisplayValue("Default");
    expect(screen.getByRole("switch", { name: "Lock screen widgets" })).toBeInTheDocument();
    expect(screen.getByRole("switch", { name: "Weather widget" })).toBeInTheDocument();
    expect(screen.getByRole("switch", { name: "Trending widget" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Back to Personalization" }));
    fireEvent.click(screen.getByRole("button", { name: /Dockbar/ }));
    expect(await screen.findByRole("heading", { name: "Dockbar" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Menubar" })).toBeNull();

    // Dockbar appearance and Dockbar icons blocks match Accessibility grouped-block layout
    const taskbarAppearanceBlock = screen
      .getByRole("heading", { name: "Dockbar appearance" })
      .closest('[data-odion-block="true"]') as HTMLElement;
    expect(taskbarAppearanceBlock).toBeTruthy();
    expect(
      within(taskbarAppearanceBlock).getByText(
        "Customize Dockbar floating style, auto-hide, and screen position",
      ),
    ).toBeInTheDocument();
    expect(taskbarAppearanceBlock.querySelectorAll(".pl-11").length).toBe(4);

    // Dockbar icons block renders header description + indented icons without row descriptions
    const taskbarIconsBlock = screen
      .getByRole("heading", { name: "Dockbar icons" })
      .closest('[data-odion-block="true"]') as HTMLElement;
    expect(taskbarIconsBlock).toBeTruthy();
    expect(
      within(taskbarIconsBlock).getByText("Choose which items appear on the Dockbar"),
    ).toBeInTheDocument();
    expect(taskbarIconsBlock.querySelectorAll(".pl-11").length).toBe(4);
    expect(taskbarIconsBlock.querySelectorAll("img").length).toBe(3);
    expect(taskbarIconsBlock.querySelectorAll("svg.fluent-3d-icon").length).toBe(1);
    expect(screen.queryByText("Choose how Search appears on your Dockbar")).toBeNull();
    expect(screen.queryByText("Switch between open windows and virtual desktops")).toBeNull();
    expect(
      screen.queryByText("Display weather icon and forecast details on the Dockbar"),
    ).toBeNull();
    expect(screen.queryByText("Quick launcher button next to the system clock")).toBeNull();

    // Select a static theme card and verify wallpaper + mode sync
    fireEvent.click(screen.getByRole("button", { name: "Bubbly Glass Dark" }));
    await waitFor(() => {
      const saved = JSON.parse(localStorage.getItem("waves_system_settings") || "{}") as {
        windowsWallpaper?: string;
        theme?: string;
      };
      expect(saved.windowsWallpaper).toBe("bubbly-glass-dark");
      expect(saved.theme).toBe("dark");
    });

    // Enable Dynamic Themes and verify schedule pickers appear & persist
    const dynamicToggle = screen.getByRole("switch", { name: "Dynamic Themes" });
    fireEvent.click(dynamicToggle);
    const lightTimeInput = await screen.findByLabelText("Day mode starts at");
    const darkTimeInput = screen.getByLabelText("Night mode starts at");
    fireEvent.change(lightTimeInput, { target: { value: "06:30" } });
    fireEvent.change(darkTimeInput, { target: { value: "20:00" } });
    await waitFor(() => {
      const saved = JSON.parse(localStorage.getItem("waves_system_settings") || "{}") as {
        dynamicThemesEnabled?: boolean;
        dynamicThemesLightTime?: string;
        dynamicThemesDarkTime?: string;
      };
      expect(saved.dynamicThemesEnabled).toBe(true);
      expect(saved.dynamicThemesLightTime).toBe("06:30");
      expect(saved.dynamicThemesDarkTime).toBe("20:00");
    });

    // Import image from device button is available
    expect(screen.getByRole("button", { name: /Import image from device/i })).toBeInTheDocument();

    // Selecting Spotlight Collection shows Block 2 (Spotlight collection)
    fireEvent.click(screen.getByRole("button", { name: "Spotlight Collection" }));
    expect(await screen.findByRole("heading", { name: "Spotlight collection" })).toBeTruthy();
    expect(screen.getByText("Choose spotlight background")).toBeTruthy();
    fireEvent.click(
      screen.getByRole("button", { name: /Autumn forest lake reflections in the morning mist/i }),
    );
    await selectWinUIOption("Change picture every", "5 minutes");
    await selectWinUIOption("Apply spotlight to", "Lock Wallpaper");

    // Color mode Day updates divider color to whitish-gray (#e6e8ec)
    await selectWinUIOption("Choose your mode", "Day");
    await waitFor(() => {
      const lightDividers = Array.from(
        container.querySelectorAll('[data-odion-block="true"] > div'),
      ).filter((el) => (el as HTMLElement).style.borderTop !== "");
      expect(lightDividers.length).toBeGreaterThan(0);
      expect(
        lightDividers.every((el) =>
          ["#e6e8ec", "rgb(230, 232, 236)"].includes(
            (el as HTMLElement).style.borderTopColor.toLowerCase(),
          ),
        ),
      ).toBe(true);
    });

    // Dockbar appearance previews + toggles (Dockbar alignment removed)
    expect(screen.queryByRole("group", { name: "Dockbar alignment" })).toBeNull();
    fireEvent.click(screen.getByRole("switch", { name: "Floating Dockbar" }));
    fireEvent.click(screen.getByRole("switch", { name: "Auto-hide Dockbar" }));
    fireEvent.click(screen.getByRole("checkbox", { name: "Smart Auto-hide" }));
    fireEvent.click(screen.getByRole("switch", { name: "Overlay window" }));
    await waitFor(() => {
      const saved = JSON.parse(localStorage.getItem("waves_system_settings") || "{}") as {
        dockbarOverlayWindow?: boolean;
        smartAutoHideTaskDock?: boolean;
      };
      expect(saved.dockbarOverlayWindow).toBe(true);
      expect(saved.smartAutoHideTaskDock).toBe(true);
    });
    fireEvent.click(
      within(screen.getByRole("group", { name: "Dockbar location" })).getByRole("button", {
        name: "Top",
      }),
    );

    // Search toggle syncs with Search dropdown in Taskbar icons
    const searchToggle = screen.getByRole("switch", { name: "Search" });
    fireEvent.click(searchToggle);
    expect(
      (
        JSON.parse(localStorage.getItem("waves_system_settings") || "{}") as {
          taskbarSearchStyle?: string;
        }
      ).taskbarSearchStyle,
    ).toBe("hide");
    fireEvent.click(screen.getByRole("switch", { name: "Search" }));
    expect(
      (
        JSON.parse(localStorage.getItem("waves_system_settings") || "{}") as {
          taskbarSearchStyle?: string;
        }
      ).taskbarSearchStyle,
    ).toBe("box");

    // Taskbar icons dropdowns
    await selectWinUIOption("Search", "Search icon");
    await selectWinUIOption("Mission controls", "Hide");
    await selectWinUIOption("Widgets", "Icon only");
    await selectWinUIOption("Direct Command", "Hide");

    // Dockbar magnification toggle & size slider in Personalization (enabled by default with Reimagined Dockbar)
    const persMagSwitch = screen.getByRole("switch", { name: "Dockbar magnification" });
    expect(persMagSwitch.getAttribute("aria-checked")).toBe("true");
    fireEvent.click(persMagSwitch);
    expect(persMagSwitch.getAttribute("aria-checked")).toBe("false");
    fireEvent.click(persMagSwitch);
    expect(persMagSwitch.getAttribute("aria-checked")).toBe("true");
    fireEvent.change(screen.getByRole("slider", { name: "Magnification size" }), {
      target: { value: "180" },
    });

    // Menubar settings are on their own page.
    fireEvent.click(screen.getByRole("button", { name: "Back to Personalization" }));
    fireEvent.click(screen.getByRole("button", { name: /Menubar/ }));
    expect(await screen.findByRole("heading", { name: "Menubar" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Dockbar" })).toBeNull();
    fireEvent.click(screen.getByRole("switch", { name: "Auto-hide Menubar" }));
    await selectWinUIOption("Menubar Search", "Hide");
    await selectWinUIOption("App title", "Hide");
    await selectWinUIOption("Menubar Widgets", "Icon only");
    await selectWinUIOption("Tray icons", "Hide");
    await selectWinUIOption("Date and time", "Hide");
    await selectWinUIOption("User profile", "Hide");

    await waitFor(() => {
      const saved = JSON.parse(localStorage.getItem("waves_system_settings") || "{}") as {
        theme?: string;
        windowsWallpaper?: string;
        spotlightInterval?: string;
        spotlightTarget?: string;
        floatBar?: boolean;
        autoHideTaskDock?: boolean;
        taskbarLocation?: string;
        taskbarSearchStyle?: string;
        taskbarTaskView?: boolean;
        taskbarWidgetsStyle?: string;
        taskbarDirectCommand?: boolean;
        dockbarMagnification?: boolean;
        dockbarMagnificationScale?: number;
        autoHideMenuBar?: boolean;
        menuBarSearch?: boolean;
        menuBarAppTitle?: boolean;
        menuBarWidgetsStyle?: string;
        menuBarTrayIcons?: boolean;
        menuBarDateTime?: boolean;
        menuBarUserProfile?: boolean;
      };
      expect(saved.theme).toBe("light");
      expect(saved.windowsWallpaper).toBe("spotlight-collection");
      expect(saved.spotlightInterval).toBe("5m");
      expect(saved.spotlightTarget).toBe("lock");
      expect(saved.floatBar).toBe(false);
      expect(saved.autoHideTaskDock).toBe(true);
      expect(saved.taskbarLocation).toBe("top");
      expect(saved.taskbarSearchStyle).toBe("button");
      expect(saved.taskbarTaskView).toBe(false);
      expect(saved.taskbarWidgetsStyle).toBe("icon");
      expect(saved.taskbarDirectCommand).toBe(false);
      expect(saved.dockbarMagnification).toBe(true);
      expect(saved.dockbarMagnificationScale).toBe(1.8);
      expect(saved.autoHideMenuBar).toBe(true);
      expect(saved.menuBarSearch).toBe(false);
      expect(saved.menuBarAppTitle).toBe(false);
      expect(saved.menuBarWidgetsStyle).toBe("icon");
      expect(saved.menuBarTrayIcons).toBe(false);
      expect(saved.menuBarDateTime).toBe(false);
      expect(saved.menuBarUserProfile).toBe(false);
    });

    // Reset to defaults is available from the Personalization overview.
    fireEvent.click(screen.getByRole("button", { name: "Back to Personalization" }));
    fireEvent.click(screen.getByRole("button", { name: "Reset to defaults" }));
    await waitFor(() => {
      const saved = JSON.parse(localStorage.getItem("waves_system_settings") || "{}") as {
        theme?: string;
        windowsWallpaper?: string;
        spotlightInterval?: string;
        spotlightTarget?: string;
        floatBar?: boolean;
        autoHideTaskDock?: boolean;
        taskbarLocation?: string;
        taskbarSearchStyle?: string;
        taskbarTaskView?: boolean;
        taskbarWidgetsStyle?: string;
        taskbarDirectCommand?: boolean;
        dockbarMagnification?: boolean;
        dockbarMagnificationScale?: number;
        autoHideMenuBar?: boolean;
        menuBarSearch?: boolean;
        menuBarAppTitle?: boolean;
        menuBarWidgetsStyle?: string;
        menuBarTrayIcons?: boolean;
        menuBarDateTime?: boolean;
        menuBarUserProfile?: boolean;
      };
      expect(saved.theme).toBe("light");
      expect(saved.windowsWallpaper).toBe("sodium-default-light");
      expect(saved.spotlightInterval).toBe("1m");
      expect(saved.spotlightTarget).toBe("both");
      expect(saved.floatBar).toBe(true);
      expect(saved.autoHideTaskDock).toBe(false);
      expect(saved.taskbarLocation).toBe("bottom");
      expect(saved.taskbarSearchStyle).toBe("box");
      expect(saved.taskbarTaskView).toBe(true);
      expect(saved.taskbarWidgetsStyle).toBe("details");
      expect(saved.taskbarDirectCommand).toBe(true);
      expect(saved.dockbarMagnification).toBe(true);
      expect(saved.dockbarMagnificationScale).toBe(2);
      expect(saved.autoHideMenuBar).toBe(false);
      expect(saved.menuBarSearch).toBe(true);
      expect(saved.menuBarAppTitle).toBe(true);
      expect(saved.menuBarWidgetsStyle).toBe("details");
      expect(saved.menuBarTrayIcons).toBe(true);
      expect(saved.menuBarDateTime).toBe(true);
      expect(saved.menuBarUserProfile).toBe(true);
    });
    expect(screen.queryByRole("heading", { name: "Spotlight collection" })).toBeNull();
  }, 15000);

  it("renders working Date and time controls, formats clock parts, and applies manual time & sync", async () => {
    const navigate = vi.fn();
    render(<ProjectOdion navigate={navigate} />);

    fireEvent.click(screen.getByRole("button", { name: "Date and time" }));
    expect(await screen.findByRole("heading", { name: "Date and time" })).toBeTruthy();
    expect(screen.queryByText("Under construction")).toBeNull();
    expect(screen.getByTestId("odion-datetime-live-clock")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Open Calendar and Clock app" }));
    expect(navigate).toHaveBeenCalledWith("/clock");

    // Disable automatic time zone and select Asia/Tokyo
    fireEvent.click(screen.getByRole("switch", { name: "Set time zone automatically" }));
    const tzSelect = screen.getByRole("combobox", {
      name: "Time zone",
    }) as HTMLButtonElement;
    expect(tzSelect.disabled).toBe(false);
    await selectWinUIOption("Time zone", /\(UTC\+09:00\) Osaka, Sapporo, Tokyo/);

    // Clock & date formatting controls
    fireEvent.click(screen.getByRole("switch", { name: "Use 24-hour clock format" }));
    fireEvent.click(screen.getByRole("switch", { name: "Show seconds in Dockbar clock" }));
    await selectWinUIOption("Short date format", /YYYY-MM-DD/);

    const formattedState = loadOdionSettings();
    expect(formattedState.autoTimeZone).toBe(false);
    expect(formattedState.timeZone).toBe("Asia/Tokyo");
    expect(formattedState.use24HourClock).toBe(true);
    expect(formattedState.showSecondsInClock).toBe(true);
    expect(formattedState.dateFormat).toBe("ymd");

    // Manual date & time adjustment
    fireEvent.click(screen.getByRole("switch", { name: "Set time automatically" }));
    fireEvent.change(screen.getByLabelText("Manual date"), { target: { value: "2028-05-10" } });
    fireEvent.change(screen.getByLabelText("Manual time"), { target: { value: "14:30" } });
    fireEvent.click(screen.getByRole("button", { name: "Change" }));

    const manualState = loadOdionSettings();
    expect(manualState.autoTime).toBe(false);
    expect(manualState.manualTimeOffsetMs).not.toBe(0);

    // Sync now restores automatic time
    fireEvent.click(screen.getByRole("button", { name: "Sync now" }));
    const syncedState = loadOdionSettings();
    expect(syncedState.autoTime).toBe(true);
    expect(syncedState.manualTimeOffsetMs).toBe(0);
    expect(syncedState.lastTimeSyncAt).toMatch(/^Today at /);
  }, 15000);

  it("renders Accessibility Visual and Search settings with interactive toggles and clear history button", async () => {
    localStorage.setItem(
      "vone_search_history",
      JSON.stringify([{ query: "Weather", timestamp: Date.now() }]),
    );
    const navigate = vi.fn();
    render(<ProjectOdion navigate={navigate} />);

    fireEvent.click(screen.getByRole("button", { name: "Accessibility" }));
    expect(await screen.findByRole("heading", { name: "Accessibility" })).toBeTruthy();

    expect(screen.getByRole("heading", { name: "Visual" })).toBeInTheDocument();
    expect(screen.getByText("Play animations across the operating system")).toBeInTheDocument();
    expect(
      screen.getByText("Render acrylic blur effects in some user interface elements"),
    ).toBeInTheDocument();

    const bestAppearanceRadio = screen.getByRole("radio", { name: "Adjust for best appearance" });
    const bestPerformanceRadio = screen.getByRole("radio", {
      name: "Adjust for best performance",
    });
    expect(bestAppearanceRadio.getAttribute("aria-checked")).toBe("false");
    expect(bestPerformanceRadio.getAttribute("aria-checked")).toBe("false");

    const animationLabels = [
      "Animate windows",
      "Animate dockbar",
      "Animate dockbar flyout menus",
      "Animate contextual menu",
      "Animate controls elements inside windows",
    ];
    expect(
      screen.getByRole("switch", { name: "Animate windows" }).getAttribute("aria-checked"),
    ).toBe("false");
    expect(document.documentElement.classList.contains("no-animate-windows")).toBe(true);
    for (const label of animationLabels.slice(1)) {
      expect(screen.getByRole("switch", { name: label }).getAttribute("aria-checked")).toBe("true");
    }

    // Selecting "Adjust for best performance" disables all 5 granular animation toggles
    fireEvent.click(bestPerformanceRadio);
    expect(bestPerformanceRadio.getAttribute("aria-checked")).toBe("true");
    expect(bestAppearanceRadio.getAttribute("aria-checked")).toBe("false");
    for (const label of animationLabels) {
      expect(screen.getByRole("switch", { name: label }).getAttribute("aria-checked")).toBe(
        "false",
      );
    }
    expect(document.documentElement.classList.contains("reduce-all-motion")).toBe(true);
    expect(document.documentElement.classList.contains("no-animate-windows")).toBe(true);
    expect(document.documentElement.classList.contains("no-animate-dock")).toBe(true);
    expect(document.documentElement.classList.contains("no-animate-dock-flyouts")).toBe(true);
    expect(document.documentElement.classList.contains("no-animate-contextual-menus")).toBe(true);
    expect(document.documentElement.classList.contains("no-animate-controls")).toBe(true);

    // Enabling a single granular toggle clears both presets (custom mix) and lifts reduce-all-motion
    const dockFlyoutSwitch = screen.getByRole("switch", { name: "Animate dockbar flyout menus" });
    fireEvent.click(dockFlyoutSwitch);
    expect(dockFlyoutSwitch.getAttribute("aria-checked")).toBe("true");
    expect(bestPerformanceRadio.getAttribute("aria-checked")).toBe("false");
    expect(bestAppearanceRadio.getAttribute("aria-checked")).toBe("false");
    expect(document.documentElement.classList.contains("reduce-all-motion")).toBe(false);
    expect(document.documentElement.classList.contains("no-animate-dock-flyouts")).toBe(false);
    expect(document.documentElement.classList.contains("no-animate-windows")).toBe(true);

    // Selecting "Adjust for best appearance" restores all 5 toggles ON
    fireEvent.click(bestAppearanceRadio);
    expect(bestAppearanceRadio.getAttribute("aria-checked")).toBe("true");
    for (const label of animationLabels) {
      expect(screen.getByRole("switch", { name: label }).getAttribute("aria-checked")).toBe("true");
    }
    expect(document.documentElement.classList.contains("no-animate-windows")).toBe(false);

    const acrylicSwitch = screen.getByRole("switch", { name: "Acrylic" });
    expect(acrylicSwitch.getAttribute("aria-checked")).toBe("true");
    fireEvent.click(acrylicSwitch);
    expect(acrylicSwitch.getAttribute("aria-checked")).toBe("false");
    expect(document.documentElement.classList.contains("no-spatial-glass")).toBe(true);

    const charmsSwitch = screen.getByRole("switch", { name: "Charms bar" });
    expect(charmsSwitch.getAttribute("aria-checked")).toBe("true");
    fireEvent.click(charmsSwitch);
    expect(charmsSwitch.getAttribute("aria-checked")).toBe("false");
    expect(JSON.parse(localStorage.getItem("waves_system_settings") || "{}").charmsBar).toBe(false);

    expect(screen.getByRole("heading", { name: "Search" })).toBeInTheDocument();
    expect(screen.getByText("Search results")).toBeInTheDocument();
    expect(screen.getByText("Choose which type of items you can search for")).toBeInTheDocument();

    for (const label of ["Action", "Apps", "Files", "Folders", "Settings", "Web"]) {
      const catSwitch = screen.getByRole("switch", { name: label });
      expect(catSwitch.getAttribute("aria-checked")).toBe("true");
    }

    const webSwitch = screen.getByRole("switch", { name: "Web" });
    fireEvent.click(webSwitch);
    expect(webSwitch.getAttribute("aria-checked")).toBe("false");

    expect(
      screen.getByText("Store your search history on this device to improve the indexing"),
    ).toBeInTheDocument();
    const historySwitch = screen.getByRole("switch", { name: "Search history" });
    expect(historySwitch.getAttribute("aria-checked")).toBe("true");
    fireEvent.click(historySwitch);
    expect(historySwitch.getAttribute("aria-checked")).toBe("false");

    const clearHistoryBtn = screen.getByRole("button", { name: "Clear search history" });
    fireEvent.click(clearHistoryBtn);
    expect(localStorage.getItem("vone_search_history")).toBe("[]");
  }, 15000);

  it("renders interactive About Sodium page with device specs, Sodium build details, copy, rename PC, and sodver action", async () => {
    const navigate = vi.fn();
    const writeTextMock = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText: writeTextMock },
      configurable: true,
    });

    render(<ProjectOdion navigate={navigate} />);

    fireEvent.click(screen.getByRole("button", { name: "About Sodium" }));
    expect(await screen.findByRole("heading", { name: "About Sodium" })).toBeTruthy();
    expect(screen.queryByText("Under construction")).toBeNull();
    expect(screen.getByText("Device specifications")).toBeInTheDocument();
    expect(screen.getByText("Sodium specifications")).toBeInTheDocument();
    expect(screen.getByText("27001.Milestone 2")).toBeInTheDocument();
    expect(screen.getByText("27001_sod27M2.rs_prerelease.2701c")).toBeInTheDocument();
    expect(screen.getByText("27M2")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Copy device specifications" }));
    expect(writeTextMock).toHaveBeenCalledWith(expect.stringContaining("Device name\tvm-w11-ssd"));

    fireEvent.click(screen.getByRole("button", { name: "Rename this PC" }));
    const renameInput = await screen.findByRole("textbox", { name: "New PC name" });
    fireEvent.change(renameInput, { target: { value: "sodium-workstation" } });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    const renamedNodes = await screen.findAllByText("sodium-workstation");
    expect(renamedNodes.length).toBeGreaterThanOrEqual(2);

    fireEvent.click(screen.getByRole("button", { name: "Open About Sodium" }));
    expect(navigate).toHaveBeenCalledWith("/sodver");
  }, 15000);

  it("places Insider Program above About Sodium and renders Introduction and all interactive Vive Features toggles", async () => {
    const navigate = vi.fn();
    render(<ProjectOdion navigate={navigate} />);

    const insiderBtn = screen.getByRole("button", { name: "Insider Program" });
    const aboutBtn = screen.getByRole("button", { name: "About Sodium" });
    expect(
      Boolean(insiderBtn.compareDocumentPosition(aboutBtn) & Node.DOCUMENT_POSITION_FOLLOWING),
    ).toBe(true);

    fireEvent.click(insiderBtn);
    expect(await screen.findByRole("heading", { name: "Insider Program" })).toBeTruthy();

    expect(screen.getByRole("heading", { name: "Introduction" })).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "What is Sodium Insider Program" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        /open testing program that gives users early access to pre-release features/i,
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        /additional, more experimental and occasionally unconventional Sodium builds through Sodium Canary/i,
      ),
    ).toBeInTheDocument();

    expect(screen.getByRole("heading", { name: "Functional purpose" })).toBeInTheDocument();
    expect(screen.getByText(/Early access to new stuff:/i)).toBeInTheDocument();
    expect(screen.getByText(/Feedback are welcome:/i)).toBeInTheDocument();

    expect(
      screen.getByRole("heading", { name: "Have I joined Sodium Insider Program yet?" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Great, you have joined Sodium Insider Program and currently running the latest build of Sodium!",
      ),
    ).toBeInTheDocument();

    const viveHeading = screen.getByRole("heading", { name: "Vive Features" });
    expect(viveHeading).toBeInTheDocument();

    const warningBanner = document.querySelector('[data-odion-warning="vive-features"]');
    expect(warningBanner).toBeTruthy();
    expect(warningBanner?.textContent).toContain(
      "These features are still in development and may change. Turning them on or off could affect performance or stability.",
    );
    expect(
      Boolean(
        viveHeading.compareDocumentPosition(warningBanner as Node) &
        Node.DOCUMENT_POSITION_FOLLOWING,
      ),
    ).toBe(true);
    expect((warningBanner as HTMLElement).style.backgroundColor).toBe("rgb(255, 244, 206)");

    const expectedInsiderFeatures = getViveFeatures().filter((f) => f.key !== "floatBar");
    expect(expectedInsiderFeatures.map((f) => f.name)).toEqual([
      "Touch Keyboard",
      "Use Flumojs",
      "Natural Language Searching",
      "Dynamic Search Previews",
      "Dockbar Magnification",
      "DreamScene",
      "Reimagined Dockbar Behavior",
      "Framed Icons",
    ]);

    for (const feature of expectedInsiderFeatures) {
      expect(screen.getByRole("switch", { name: feature.name })).toBeInTheDocument();
      expect(screen.getByText(`ID: ${feature.id}`)).toBeInTheDocument();
    }

    for (const hiddenName of [
      "FloatBar",
      "DiscoverFunctional",
      "Tabbed Sodium",
      "Refreshed Search Icon",
      "Dynamic Sidebar Icons",
      "Animated Boot Screen",
      "StartLayoutConcept",
      "WinUIDropdownMenus",
      "UpdatedFluentIcons",
    ]) {
      expect(screen.queryByRole("switch", { name: hiddenName })).toBeNull();
    }

    const previewsSwitch = screen.getByRole("switch", { name: "Dynamic Search Previews" });
    const initialChecked = previewsSwitch.getAttribute("aria-checked") === "true";
    fireEvent.click(previewsSwitch);
    expect(previewsSwitch.getAttribute("aria-checked")).toBe(String(!initialChecked));

    const saved = JSON.parse(localStorage.getItem("waves_system_settings") || "{}") as {
      dynamicSearchPreviews?: boolean;
    };
    expect(saved.dynamicSearchPreviews).toBe(!initialChecked);

    // Toggle Dockbar Magnification and adjust its magnification size slider
    const magSwitch = screen.getByRole("switch", { name: "Dockbar Magnification" });
    expect(magSwitch.getAttribute("aria-checked")).toBe("true");
    fireEvent.click(magSwitch);
    expect(magSwitch.getAttribute("aria-checked")).toBe("false");
    fireEvent.click(magSwitch);
    expect(magSwitch.getAttribute("aria-checked")).toBe("true");

    const magSlider = screen.getByRole("slider", { name: "Dockbar Magnification size" });
    fireEvent.change(magSlider, { target: { value: "175" } });
    await waitFor(() => {
      const updated = JSON.parse(localStorage.getItem("waves_system_settings") || "{}") as {
        dockbarMagnification?: boolean;
        dockbarMagnificationScale?: number;
      };
      expect(updated.dockbarMagnification).toBe(true);
      expect(updated.dockbarMagnificationScale).toBe(1.75);
    });
  }, 15000);

  it("renders WindowsContextMenu with acrylic backdrop blur, larger white icons, and without overflow clip isolation", () => {
    render(
      <WindowsContextMenu
        x={120}
        y={120}
        ariaLabel="Desktop context menu"
        items={[
          {
            id: "refresh",
            label: "Refresh",
            icon: <span data-testid="ctx-refresh-icon" />,
            onSelect: vi.fn(),
          },
          {
            id: "delete",
            label: "Delete",
            icon: <span data-testid="ctx-delete-icon" />,
            danger: true,
            onSelect: vi.fn(),
          },
        ]}
        onClose={vi.fn()}
      />,
    );

    const menu = screen.getByRole("menu", { name: "Desktop context menu" });
    expect(menu.className).toContain("fluent-context-menu");
    expect(menu.className).toContain("winui-flyout-surface");
    const wrapper = menu.closest(".fluent-context-menu-wrapper") as HTMLElement | null;
    expect(wrapper).toBeTruthy();
    expect(wrapper?.style.overflow).not.toBe("clip");

    const refreshIconWrap = screen.getByTestId("ctx-refresh-icon").parentElement;
    expect(refreshIconWrap?.className).toContain("w-5");
    expect(refreshIconWrap?.className).toContain("h-5");
    expect(refreshIconWrap?.className).toContain("dark:text-white");

    const deleteIconWrap = screen.getByTestId("ctx-delete-icon").parentElement;
    expect(deleteIconWrap?.className).toContain("w-5");
    expect(deleteIconWrap?.className).toContain("dark:text-[#ff99a4]");

    const refreshButton = screen.getByRole("menuitem", { name: "Refresh" });
    expect(refreshButton.className).toContain("hover:bg-[#2170CC]");
    expect(refreshButton.className).toContain("hover:text-white");
    expect(refreshButton.className).toContain("transition-none");
  });

  it("places Settings search box in sidebar above Home and navigates to matching settings", async () => {
    const navigate = vi.fn();
    const { container } = render(<ProjectOdion navigate={navigate} />);

    const searchInput = screen.getByRole("textbox", { name: "Find a setting" });
    const sidebarEl = container.querySelector("aside.window-app-sidebar");
    const headerEl = container.querySelector("header");
    const homeButton = screen.getByRole("button", { name: "Home" });
    expect(sidebarEl?.contains(searchInput)).toBe(true);
    expect(headerEl?.contains(searchInput)).toBe(false);
    expect(
      Boolean(searchInput.compareDocumentPosition(homeButton) & Node.DOCUMENT_POSITION_FOLLOWING),
    ).toBe(true);

    fireEvent.focus(searchInput);
    fireEvent.change(searchInput, { target: { value: "night light" } });

    const option = await screen.findByRole("option", { name: /Night light/i });
    fireEvent.click(option);

    expect(await screen.findByRole("heading", { name: "System" })).toBeTruthy();
    expect(screen.queryByRole("listbox", { name: "Matching settings" })).toBeNull();
  }, 15000);

  it("places Settings search box in WindowFrame sidebar above Home instead of title bar", async () => {
    vi.useFakeTimers();
    const navigate = vi.fn();
    const { container } = render(
      <WindowFrame
        tab={{
          id: "tab-odion",
          title: "Preferences",
          route: "/project-odion",
        }}
        windowState={{
          x: 80,
          y: 40,
          width: 960,
          height: 640,
          isMinimized: false,
          isMaximized: false,
          zIndex: 40,
        }}
        isActive={true}
        sidebarOffset={0}
        isRightSidebar={false}
        onFocus={vi.fn()}
        onClose={vi.fn()}
        onMinimize={vi.fn()}
        onToggleMaximize={vi.fn()}
        onUpdateBounds={vi.fn()}
        renderWindowSidebar={({
          isCompactWindow,
          isDrawerOpen,
          onCloseDrawer,
          isCollapsed,
          onToggleCollapse,
        }) => (
          <WindowAppSidebar
            currentRoute="/project-odion"
            routeState={{ appSection: "home" }}
            appTitle="Preferences"
            navigate={navigate}
            isCompactWindow={isCompactWindow}
            isCollapsed={isCollapsed}
            onToggleCollapse={onToggleCollapse}
            isMobileOpen={isDrawerOpen}
            onCloseMobile={onCloseDrawer}
          />
        )}
      >
        <ProjectOdion navigate={navigate} />
      </WindowFrame>,
    );

    act(() => {
      vi.advanceTimersByTime(3100);
    });
    vi.useRealTimers();

    expect(screen.queryByTestId("window-titlebar-center-slot")).toBeNull();
    const searchInput = await screen.findByRole("textbox", { name: "Find a setting" });
    const sidebarEl = container.querySelector("aside.window-app-sidebar");
    const homeButton = await screen.findByRole("button", { name: "Home" });
    expect(sidebarEl?.contains(searchInput)).toBe(true);
    expect(
      Boolean(searchInput.compareDocumentPosition(homeButton) & Node.DOCUMENT_POSITION_FOLLOWING),
    ).toBe(true);
  }, 15000);

  it("verifies Bubbly Glass wallpapers, Dynamic Themes scheduling, custom wallpaper import, boot watermark removal, and Build 27001 / 2701c", async () => {
    // 1. Bubbly Glass Light & Dark exist and no Waves wallpapers remain
    expect(WINDOWS_WALLPAPERS.some((w) => w.id === "bubbly-glass-light")).toBe(true);
    expect(WINDOWS_WALLPAPERS.some((w) => w.id === "bubbly-glass-dark")).toBe(true);
    expect(WINDOWS_WALLPAPERS.some((w) => /waves/i.test(w.label) || /waves/i.test(w.id))).toBe(
      false,
    );

    // 2. Dynamic Themes schedule resolution
    expect(resolveDynamicThemeForDate("07:00", "19:00", new Date(2026, 5, 1, 10, 30))).toBe(
      "light",
    );
    expect(resolveDynamicThemeForDate("07:00", "19:00", new Date(2026, 5, 1, 21, 15))).toBe("dark");
    expect(resolveDynamicThemeForDate("07:00", "19:00", new Date(2026, 5, 1, 5, 45))).toBe("dark");

    // 3. Boot screen renders without watermark
    const { container: bootContainer, unmount: unmountBoot } = render(<WindowsBootScreen />);
    expect(bootContainer.querySelector("#boot-watermark")).toBeNull();
    unmountBoot();

    // 4. Desktop evaluation watermark renders in the top-left corner without the screenshot warning line
    const { unmount: unmountWatermark } = render(<EvaluationWatermark />);
    const watermark = document.getElementById("in-app-evaluation-watermark") as HTMLElement | null;
    expect(watermark).toBeInTheDocument();
    expect(watermark?.className).toContain("text-left");
    expect(watermark?.className).not.toContain("text-right");
    expect(screen.queryByText("Do not take screenshots of this build")).toBeNull();
    expect(screen.getByText("Sodium 27 Insider Preview")).toBeInTheDocument();
    expect(
      screen.getByText(/Evaluation copy\. Build 27001_sod27M2\.rs_prerelease\.2701c/),
    ).toBeInTheDocument();
    unmountWatermark();

    // 5. Saved custom wallpaper appears in Personalization and can be selected
    saveCustomWallpaper("data:image/png;base64,iVBORw0KGgo=", "My Custom Photo.png");
    render(
      <ProjectOdion navigate={vi.fn()} routeState={{ appSection: "personalization-desktop" }} />,
    );
    const customTile = await screen.findByRole("button", { name: "My Custom Photo" });
    fireEvent.click(customTile);
    await waitFor(() => {
      const saved = JSON.parse(localStorage.getItem("waves_system_settings") || "{}") as {
        windowsWallpaper?: string;
      };
      expect(saved.windowsWallpaper).toBe(CUSTOM_WALLPAPER_ID);
    });
  }, 15000);

  it("keeps desktop wallpaper unchanged on light/dark mode switch when 'Desktop background follows theme mode' is unchecked", async () => {
    updateMultipleSettings({
      theme: "light",
      windowsWallpaper: "bubbly-glass-light",
      desktopWallpaperFollowsTheme: true,
    });

    render(
      <ProjectOdion navigate={vi.fn()} routeState={{ appSection: "personalization-desktop" }} />,
    );

    const followCheckbox = (await screen.findByRole("checkbox", {
      name: /Desktop background follows theme mode/i,
    })) as HTMLInputElement;
    expect(followCheckbox.checked).toBe(true);
    const winuiWrapper = followCheckbox.closest('[data-winui-checkbox="true"]');
    expect(winuiWrapper).toBeTruthy();
    expect(winuiWrapper?.getAttribute("data-checked")).toBe("true");
    expect(winuiWrapper?.querySelector('[data-winui-checkbox-box="true"]')).toBeTruthy();

    // Disable background following theme mode
    fireEvent.click(followCheckbox);
    expect(followCheckbox.checked).toBe(false);
    expect(winuiWrapper?.getAttribute("data-checked")).toBe("false");

    // Switch mode to Dark -> wallpaper must stay bubbly-glass-light
    updateGlobalSetting("theme", "dark");
    await waitFor(() => {
      const saved = JSON.parse(localStorage.getItem("waves_system_settings") || "{}") as {
        theme?: string;
        windowsWallpaper?: string;
        desktopWallpaperFollowsTheme?: boolean;
      };
      expect(saved.desktopWallpaperFollowsTheme).toBe(false);
      expect(saved.theme).toBe("dark");
      expect(saved.windowsWallpaper).toBe("bubbly-glass-light");
    });

    // Re-enable background following theme mode -> switching to Light then Dark updates wallpaper
    fireEvent.click(followCheckbox);
    updateGlobalSetting("theme", "light");
    updateGlobalSetting("theme", "dark");
    await waitFor(() => {
      const saved = JSON.parse(localStorage.getItem("waves_system_settings") || "{}") as {
        theme?: string;
        windowsWallpaper?: string;
      };
      expect(saved.theme).toBe("dark");
      expect(saved.windowsWallpaper).toBe("bubbly-glass-dark");
    });
  }, 15000);

  it("supports DreamScene Vive feature with under-1-minute video validation and fallback", async () => {
    await clearDreamSceneVideo();
    updateMultipleSettings({
      theme: "light",
      windowsWallpaper: "bubbly-glass-light",
      dreamScene: false,
      dreamScenePaused: false,
    });

    // Reject videos longer than 60 seconds
    const longFile = new File(["fake-video-bytes"], "long-clip.mp4", { type: "video/mp4" });
    const rejected = await importDreamSceneVideoFile(longFile, 75);
    expect(rejected.ok).toBe(false);
    if (!rejected.ok) {
      expect(rejected.error).toMatch(/under 1 minute/i);
    }

    // Accept videos 60 seconds or under
    const shortFile = new File(["fake-video-bytes"], "aurora-loop.mp4", { type: "video/mp4" });
    const accepted = await importDreamSceneVideoFile(shortFile, 28);
    expect(accepted.ok).toBe(true);
    if (accepted.ok) {
      expect(accepted.record.name).toBe("aurora-loop");
      expect(accepted.record.durationSec).toBe(28);
    }
    const loaded = await loadDreamSceneVideo();
    expect(loaded?.name).toBe("aurora-loop");

    // Enable DreamScene in Insider Program and verify controls
    render(<ProjectOdion navigate={vi.fn()} routeState={{ appSection: "insider-program" }} />);
    const dreamSwitch = await screen.findByRole("switch", { name: "DreamScene" });
    expect(dreamSwitch.getAttribute("aria-checked")).toBe("false");
    fireEvent.click(dreamSwitch);
    expect(dreamSwitch.getAttribute("aria-checked")).toBe("true");

    // Applying DreamScene wallpaper and disabling DreamScene falls back cleanly to static wallpaper
    updateGlobalSetting("windowsWallpaper", DREAMSCENE_WALLPAPER_ID);
    expect(
      (
        JSON.parse(localStorage.getItem("waves_system_settings") || "{}") as {
          windowsWallpaper?: string;
        }
      ).windowsWallpaper,
    ).toBe(DREAMSCENE_WALLPAPER_ID);

    fireEvent.click(dreamSwitch);
    await waitFor(() => {
      const saved = JSON.parse(localStorage.getItem("waves_system_settings") || "{}") as {
        dreamScene?: boolean;
        windowsWallpaper?: string;
      };
      expect(saved.dreamScene).toBe(false);
      expect(saved.windowsWallpaper).toBe("bubbly-glass-light");
    });

    await clearDreamSceneVideo();
  }, 15000);
});
