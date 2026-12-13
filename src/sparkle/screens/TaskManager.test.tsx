import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { START_APPS } from "../data/startApps";
import { getStartAppIdForRoute } from "../components/StartAppIcons";
import { WindowAppSidebar } from "../components/WindowAppSidebar";
import { getAppGroup, getAppLaunchRoute, isSingleInstanceApp } from "../utils/windowInstances";
import {
  TASK_MANAGER_PREFS_STORAGE_KEY,
  TASK_MANAGER_STARTUP_STORAGE_KEY,
  taskManagerStore,
} from "../services/taskManagerStore";
import { TaskManager } from "./TaskManager";

describe("TaskManager", () => {
  beforeEach(() => {
    localStorage.removeItem(TASK_MANAGER_STARTUP_STORAGE_KEY);
    localStorage.removeItem(TASK_MANAGER_PREFS_STORAGE_KEY);
    taskManagerStore.resetPrefs();
  });

  it("registers Task Manager in Start menu, icons, single-instance rules, and WinUI 3 sidebar", () => {
    const entry = START_APPS.find((app) => app.id === "app-task-manager");
    expect(entry).toBeDefined();
    expect(entry?.label).toBe("Task Manager");
    expect(entry?.route).toBe("/task-manager");
    expect(entry?.legacyHidden).toBeFalsy();

    expect(getStartAppIdForRoute("/task-manager")).toBe("app-task-manager");
    expect(getAppGroup("/task-manager")).toBe("task-manager");
    expect(getAppLaunchRoute("/task-manager")).toBe("/task-manager");
    expect(isSingleInstanceApp("/task-manager")).toBe(true);

    const navSpy = vi.fn();
    render(
      <WindowAppSidebar
        currentRoute="/task-manager"
        routeState={{ appSection: "processes" }}
        appTitle="Task Manager"
        navigate={navSpy}
        isCompactWindow={false}
        isCollapsed={false}
        isMobileOpen={false}
        onCloseMobile={vi.fn()}
      />,
    );

    expect(screen.getByText("Processes")).toBeInTheDocument();
    expect(screen.getByText("Performance")).toBeInTheDocument();
    expect(screen.getByText("App history")).toBeInTheDocument();
    expect(screen.getByText("Startup apps")).toBeInTheDocument();
    expect(screen.getByText("Users")).toBeInTheDocument();
    expect(screen.getByText("Details")).toBeInTheDocument();
    expect(screen.getByText("Services")).toBeInTheDocument();

    fireEvent.click(screen.getByText("Performance"));
    expect(navSpy).toHaveBeenCalledWith(
      "/task-manager",
      expect.objectContaining({ appSection: "performance" }),
    );
  });

  it("syncs running OS windows, toggles Efficiency mode, and ends real tasks", () => {
    const onCloseWindow = vi.fn();
    const onFocusWindow = vi.fn();
    const onLaunchRoute = vi.fn();

    taskManagerStore.syncOsState({
      tabs: [
        { id: "tab-slate", title: "Slateboard", route: "/notepad" },
        { id: "tab-taskmgr", title: "Task Manager", route: "/task-manager" },
      ],
      activeTabId: "tab-taskmgr",
      windowStates: {
        "tab-slate": { isMinimized: false, isMaximized: false },
        "tab-taskmgr": { isMinimized: false, isMaximized: false },
      },
      onCloseWindow,
      onFocusWindow,
      onLaunchRoute,
    });

    const navSpy = vi.fn();
    render(<TaskManager navigate={navSpy} />);

    const slateRowText = screen.getByText(/Slateboard \(2\)/i);
    expect(slateRowText).toBeInTheDocument();

    // Open View menu and verify menu items render without errors
    fireEvent.click(screen.getByRole("button", { name: /^View$/i }));
    expect(screen.getByRole("menuitem", { name: /Expand all/i })).toBeInTheDocument();
    expect(screen.getByRole("menuitemcheckbox", { name: /Show heat map/i })).toBeInTheDocument();

    // Open right-click context menu on a process row and trigger Switch to
    fireEvent.contextMenu(slateRowText, { clientX: 120, clientY: 160 });
    const switchToItem = screen.getByRole("menuitem", { name: /Switch to/i });
    expect(switchToItem).toBeInTheDocument();
    fireEvent.click(switchToItem);
    expect(onFocusWindow).toHaveBeenCalledWith("tab-slate");

    fireEvent.click(slateRowText);
    fireEvent.click(screen.getByRole("button", { name: /Efficiency mode/i }));
    expect(screen.getByLabelText("Efficiency mode active")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /End task/i }));
    expect(onCloseWindow).toHaveBeenCalledWith("tab-slate");
  });

  it("supports Run new task modal, Startup apps toggling, and Services controls", async () => {
    const onLaunchRoute = vi.fn();
    taskManagerStore.syncOsState({
      tabs: [{ id: "tab-taskmgr", title: "Task Manager", route: "/task-manager" }],
      activeTabId: "tab-taskmgr",
      onLaunchRoute,
    });

    const navSpy = vi.fn();
    const { rerender } = render(<TaskManager navigate={navSpy} />);

    fireEvent.click(screen.getByRole("button", { name: /Run new task/i }));
    const cmdInput = screen.getByLabelText("Open task command");
    fireEvent.change(cmdInput, { target: { value: "slateboard" } });
    fireEvent.click(screen.getByRole("button", { name: /^OK$/i }));
    expect(onLaunchRoute).toHaveBeenCalledWith("/notepad");

    rerender(
      <TaskManager navigate={navSpy} routeState={{ appSection: "startup", sectionNonce: 1 }} />,
    );
    expect(await screen.findByRole("heading", { name: "Startup apps" })).toBeInTheDocument();
    const startupRowText = screen.getByText("Screensight Quick Detector");
    expect(startupRowText).toBeInTheDocument();

    const enabledButtons = screen.getAllByRole("button", { name: "Enabled" });
    fireEvent.click(enabledButtons[0]!);
    expect(localStorage.getItem(TASK_MANAGER_STARTUP_STORAGE_KEY)).toContain("Disabled");

    rerender(
      <TaskManager navigate={navSpy} routeState={{ appSection: "services", sectionNonce: 2 }} />,
    );
    expect(await screen.findByRole("heading", { name: "Services" })).toBeInTheDocument();
    expect(screen.getAllByText("Stopped")).toHaveLength(1);
    fireEvent.click(screen.getByText("SodiumAudioSrv"));
    fireEvent.click(screen.getByRole("button", { name: /^Stop$/i }));
    expect(screen.getAllByText("Stopped")).toHaveLength(2);

    fireEvent.click(screen.getByRole("button", { name: /^Start$/i }));
    expect(screen.getAllByText("Stopped")).toHaveLength(1);
  });

  it("renders Feedback-style Settings layout with update speed radiogroup, checkboxes, and expandable About", async () => {
    const navSpy = vi.fn();
    render(<TaskManager navigate={navSpy} routeState={{ appSection: "settings" }} />);

    expect(await screen.findByRole("heading", { name: "Settings" })).toBeInTheDocument();
    const radioGroup = screen.getByRole("radiogroup", { name: "Real time update speed" });
    expect(radioGroup).toBeInTheDocument();

    const highRadio = screen.getByRole("radio", { name: "High" });
    fireEvent.click(highRadio);
    expect(highRadio).toHaveAttribute("aria-checked", "true");

    const heatMapCheck = screen.getByRole("checkbox", {
      name: /Show heat map highlighting/i,
    });
    const prevChecked = heatMapCheck.getAttribute("aria-checked") === "true";
    fireEvent.click(heatMapCheck);
    expect(heatMapCheck).toHaveAttribute("aria-checked", String(!prevChecked));

    fireEvent.click(screen.getByRole("button", { name: /Task Manager\s*Version: 27M1/i }));
    expect(screen.getByRole("button", { name: "Open Preferences" })).toBeInTheDocument();
  });
});
