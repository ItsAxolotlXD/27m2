import { useSyncExternalStore } from "react";

export type TaskManagerSection =
  | "processes"
  | "performance"
  | "app-history"
  | "startup"
  | "users"
  | "details"
  | "services"
  | "settings";

export type UpdateSpeedMode = "high" | "normal" | "low" | "paused";

export interface TaskManagerTabSnapshot {
  id: string;
  title: string;
  route: string;
}

export interface TaskManagerWindowStateSnapshot {
  isMinimized?: boolean;
  isMaximized?: boolean;
}

export interface ProcessSubItem {
  id: string;
  pid: number;
  name: string;
  cpu: number;
  memoryMb: number;
  diskMbps: number;
  networkMbps: number;
  gpu: number;
}

export interface TaskProcessItem {
  id: string;
  pid: number;
  name: string;
  category: "app" | "background";
  route?: string;
  tabId?: string;
  publisher: string;
  description: string;
  cpu: number;
  memoryMb: number;
  diskMbps: number;
  networkMbps: number;
  gpu: number;
  status: "running" | "efficiency" | "suspended";
  isMinimized?: boolean;
  isActiveWindow?: boolean;
  isCritical?: boolean;
  subProcesses: ProcessSubItem[];
}

export interface StartupAppItem {
  id: string;
  name: string;
  publisher: string;
  status: "Enabled" | "Disabled";
  impact: "Low" | "Medium" | "High" | "Not measured";
  route?: string;
}

export interface AppHistoryItem {
  id: string;
  name: string;
  route: string;
  cpuSeconds: number;
  networkMb: number;
  tileMb: number;
  storageMb: number;
}

export interface SystemServiceItem {
  name: string;
  pid: number | null;
  description: string;
  status: "Running" | "Stopped";
  group: string;
}

export interface TaskManagerPrefs {
  defaultSection: Exclude<TaskManagerSection, "settings">;
  updateSpeed: UpdateSpeedMode;
  alwaysShowSubProcesses: boolean;
  showHeatMap: boolean;
}

export interface PerformanceHistory {
  cpu: number[];
  memory: number[];
  disk: number[];
  network: number[];
  gpu: number[];
}

export interface TaskManagerStoreSnapshot {
  processes: TaskProcessItem[];
  history: PerformanceHistory;
  startupApps: StartupAppItem[];
  appHistory: AppHistoryItem[];
  services: SystemServiceItem[];
  prefs: TaskManagerPrefs;
  totals: {
    cpuPercent: number;
    memoryPercent: number;
    memoryUsedGb: number;
    memoryTotalGb: number;
    diskPercent: number;
    networkPercent: number;
    gpuPercent: number;
    uptimeSeconds: number;
    processCount: number;
    threadCount: number;
    handleCount: number;
  };
}

interface OsBridgeCallbacks {
  onCloseWindow?: (tabId: string) => void;
  onFocusWindow?: (tabId: string) => void;
  onLaunchRoute?: (route: string, state?: unknown) => void;
}

export const TASK_MANAGER_STARTUP_STORAGE_KEY = "sodium_taskmgr_startup_v1";
export const TASK_MANAGER_PREFS_STORAGE_KEY = "sodium_taskmgr_prefs_v1";

const DEFAULT_PREFS: TaskManagerPrefs = {
  defaultSection: "processes",
  updateSpeed: "normal",
  alwaysShowSubProcesses: false,
  showHeatMap: true,
};

const DEFAULT_STARTUP_APPS: StartupAppItem[] = [
  {
    id: "startup-shell-host",
    name: "Sodium Shell Experience Host",
    publisher: "Sodium OS Systems",
    status: "Enabled",
    impact: "Medium",
    route: "/",
  },
  {
    id: "startup-screensight",
    name: "Screensight Quick Detector",
    publisher: "Sodium Utilities",
    status: "Enabled",
    impact: "Low",
    route: "/screensight",
  },
  {
    id: "startup-flow-indexer",
    name: "Searcher Indexer",
    publisher: "Sodium File Platform",
    status: "Enabled",
    impact: "Low",
    route: "/flower",
  },
  {
    id: "startup-widgets-board",
    name: "Windows Widgets & Weather",
    publisher: "Sodium Shell Team",
    status: "Enabled",
    impact: "Medium",
    route: "/weather",
  },
  {
    id: "startup-spotlight-sync",
    name: "Spotlight Collection Sync",
    publisher: "Sodium Personalization",
    status: "Enabled",
    impact: "Low",
    route: "/system-settings",
  },
  {
    id: "startup-slateboard-preload",
    name: "Slateboard Fast Preload",
    publisher: "Sodium Productivity",
    status: "Disabled",
    impact: "Low",
    route: "/notepad",
  },
  {
    id: "startup-screenbox-media",
    name: "Screenbox Media Helper",
    publisher: "Sodium Media",
    status: "Disabled",
    impact: "Not measured",
    route: "/screenbox",
  },
];

const INITIAL_BACKGROUND_SEED: Array<{
  id: string;
  pid: number;
  name: string;
  publisher: string;
  description: string;
  cpu: number;
  memoryMb: number;
  diskMbps: number;
  networkMbps: number;
  gpu: number;
  isCritical?: boolean;
  subNames: string[];
}> = [
  {
    id: "bg-dwm",
    pid: 1124,
    name: "Desktop Window Manager",
    publisher: "Sodium Core",
    description: "Acrylic & Mica Window Compositor",
    cpu: 2.8,
    memoryMb: 194.6,
    diskMbps: 0.1,
    networkMbps: 0,
    gpu: 6.4,
    isCritical: true,
    subNames: ["Compositor Frame Engine", "Backdrop Blur Pipeline"],
  },
  {
    id: "bg-shell-host",
    pid: 1480,
    name: "Sodium Shell Experience Host",
    publisher: "Sodium OS",
    description: "Begin Menu, Search & Dockbar Surface",
    cpu: 1.1,
    memoryMb: 112.4,
    diskMbps: 0,
    networkMbps: 0,
    gpu: 1.2,
    isCritical: true,
    subNames: ["Begin Menu Presenter", "Notification & Toast Broker"],
  },
  {
    id: "bg-defender",
    pid: 1842,
    name: "Antimalware Service Executable",
    publisher: "Sodium Security",
    description: "Realtime Sandbox & Integrity Monitor",
    cpu: 0.4,
    memoryMb: 216.0,
    diskMbps: 0.3,
    networkMbps: 0,
    gpu: 0,
    isCritical: true,
    subNames: ["Signature Scanner"],
  },
  {
    id: "bg-flow-indexer",
    pid: 2196,
    name: "Searcher Indexer",
    publisher: "Sodium File Platform",
    description: "Virtual filesystem & local catalog index",
    cpu: 0.2,
    memoryMb: 48.8,
    diskMbps: 0.2,
    networkMbps: 0,
    gpu: 0,
    subNames: ["Metadata Crawler", "Thumbnail Cache Worker"],
  },
  {
    id: "bg-audio",
    pid: 2410,
    name: "Sodium Audio Endpoint Builder",
    publisher: "Sodium Media",
    description: "System volume & notification sound graph",
    cpu: 0.1,
    memoryMb: 22.4,
    diskMbps: 0,
    networkMbps: 0,
    gpu: 0,
    subNames: ["Audio Session Mixer"],
  },
  {
    id: "bg-screensight-svc",
    pid: 2784,
    name: "Screensight Text Capture Service",
    publisher: "Sodium Utilities",
    description: "On-screen OCR & live DOM text indexer",
    cpu: 0.3,
    memoryMb: 36.2,
    diskMbps: 0,
    networkMbps: 0,
    gpu: 0.4,
    subNames: ["Region Geometry Scanner"],
  },
  {
    id: "bg-widgets",
    pid: 3108,
    name: "Windows Widgets Host",
    publisher: "Sodium Shell Team",
    description: "Weather, clock & desktop widget sync",
    cpu: 0.2,
    memoryMb: 54.5,
    diskMbps: 0,
    networkMbps: 0.1,
    gpu: 0,
    subNames: ["Weather Feed Updater", "Desktop Widget Broker"],
  },
  {
    id: "bg-storage-sync",
    pid: 3560,
    name: "Runtime Broker",
    publisher: "Sodium Core",
    description: "LocalStorage & session state persistence broker",
    cpu: 0.1,
    memoryMb: 28.0,
    diskMbps: 0.1,
    networkMbps: 0,
    gpu: 0,
    subNames: [],
  },
];

const INITIAL_SERVICES: SystemServiceItem[] = [
  {
    name: "WinUI3Compositor",
    pid: 1124,
    description: "Desktop Window Manager & Acrylic Material Service",
    status: "Running",
    group: "Graphics",
  },
  {
    name: "SodiumShellSvc",
    pid: 1480,
    description: "Begin Menu, Search Flyout, and Dockbar Host",
    status: "Running",
    group: "Shell",
  },
  {
    name: "SearcherIdx",
    pid: 2196,
    description: "Searcher Local Storage & Quick Search Index",
    status: "Running",
    group: "Storage",
  },
  {
    name: "ScreensightSvc",
    pid: 2784,
    description: "Screensight Screen Text Detection & Find Overlay",
    status: "Running",
    group: "Accessibility",
  },
  {
    name: "SodiumAudioSrv",
    pid: 2410,
    description: "System Sound Effects & Media Session Routing",
    status: "Running",
    group: "Audio",
  },
  {
    name: "SpotlightWallSvc",
    pid: 3820,
    description: "Sodium Spotlight Wallpaper Rotation & Caching",
    status: "Running",
    group: "Personalization",
  },
  {
    name: "VirtualDesktopMgr",
    pid: 3944,
    description: "Mission Controls & Multi-Desktop Workspace Switcher",
    status: "Running",
    group: "Windowing",
  },
  {
    name: "DiagTrackTelemetry",
    pid: null,
    description: "Connected User Experiences & Diagnostics",
    status: "Stopped",
    group: "Diagnostics",
  },
];

const INITIAL_APP_HISTORY: AppHistoryItem[] = [
  {
    id: "hist-flow-explorer",
    name: "Searcher",
    route: "/flower",
    cpuSeconds: 42,
    networkMb: 18.4,
    tileMb: 4.2,
    storageMb: 124.0,
  },
  {
    id: "hist-slateboard",
    name: "Slateboard",
    route: "/notepad",
    cpuSeconds: 29,
    networkMb: 1.2,
    tileMb: 0.8,
    storageMb: 18.5,
  },
  {
    id: "hist-watch",
    name: "Watch",
    route: "/live-tv",
    cpuSeconds: 118,
    networkMb: 412.6,
    tileMb: 6.4,
    storageMb: 32.0,
  },
  {
    id: "hist-settings",
    name: "Preferences",
    route: "/project-odion",
    cpuSeconds: 21,
    networkMb: 8.7,
    tileMb: 1.9,
    storageMb: 26.4,
  },
  {
    id: "hist-photos",
    name: "Photos",
    route: "/photos",
    cpuSeconds: 54,
    networkMb: 64.3,
    tileMb: 12.1,
    storageMb: 186.2,
  },
];

const HISTORY_LENGTH = 48;
const TOTAL_MEMORY_GB = 16.0;

function loadStoredStartupApps(): StartupAppItem[] {
  if (typeof window === "undefined") return DEFAULT_STARTUP_APPS;
  try {
    const raw = localStorage.getItem(TASK_MANAGER_STARTUP_STORAGE_KEY);
    if (!raw) return DEFAULT_STARTUP_APPS;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return DEFAULT_STARTUP_APPS;
    const statusById = new Map<string, "Enabled" | "Disabled">();
    for (const item of parsed) {
      if (
        item &&
        typeof item.id === "string" &&
        (item.status === "Enabled" || item.status === "Disabled")
      ) {
        statusById.set(item.id, item.status);
      }
    }
    return DEFAULT_STARTUP_APPS.map((item) => ({
      ...item,
      status: statusById.get(item.id) ?? item.status,
    }));
  } catch {
    return DEFAULT_STARTUP_APPS;
  }
}

function saveStoredStartupApps(apps: StartupAppItem[]) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(
      TASK_MANAGER_STARTUP_STORAGE_KEY,
      JSON.stringify(apps.map((a) => ({ id: a.id, status: a.status }))),
    );
  } catch {}
}

function loadStoredPrefs(): TaskManagerPrefs {
  if (typeof window === "undefined") return DEFAULT_PREFS;
  try {
    const raw = localStorage.getItem(TASK_MANAGER_PREFS_STORAGE_KEY);
    if (!raw) return DEFAULT_PREFS;
    const parsed = JSON.parse(raw) as Partial<TaskManagerPrefs>;
    return {
      defaultSection: parsed.defaultSection ?? DEFAULT_PREFS.defaultSection,
      updateSpeed: parsed.updateSpeed ?? DEFAULT_PREFS.updateSpeed,
      alwaysShowSubProcesses:
        typeof parsed.alwaysShowSubProcesses === "boolean"
          ? parsed.alwaysShowSubProcesses
          : DEFAULT_PREFS.alwaysShowSubProcesses,
      showHeatMap:
        typeof parsed.showHeatMap === "boolean" ? parsed.showHeatMap : DEFAULT_PREFS.showHeatMap,
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

function saveStoredPrefs(prefs: TaskManagerPrefs) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(TASK_MANAGER_PREFS_STORAGE_KEY, JSON.stringify(prefs));
  } catch {}
}

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function getAppBaselineMetrics(route: string, isActive: boolean, isMinimized: boolean) {
  const clean = (route || "/").split("?")[0]?.toLowerCase() || "/";
  let baseCpu = 1.4;
  let baseMem = 92;
  let baseDisk = 0.1;
  let baseNet = 0;
  let baseGpu = 0.8;
  let subNames = ["UI Thread", "Render Frame Host"];

  if (
    clean.startsWith("/live-tv") ||
    clean.startsWith("/watch") ||
    clean.startsWith("/screenbox") ||
    clean.startsWith("/vtvgo")
  ) {
    baseCpu = 5.4;
    baseMem = 264;
    baseDisk = 0.3;
    baseNet = 4.2;
    baseGpu = 8.5;
    subNames = ["Video Decoder", "HLS Stream Buffer", "Audio Renderer"];
  } else if (clean.startsWith("/craftmine") || clean.startsWith("/photopea")) {
    baseCpu = 8.2;
    baseMem = 418;
    baseDisk = 0.4;
    baseNet = 0.2;
    baseGpu = 14.0;
    subNames = ["WebGL Canvas Worker", "Asset Cache", "Input Compositor"];
  } else if (
    clean.startsWith("/photos") ||
    clean.startsWith("/draws") ||
    clean.startsWith("/camera")
  ) {
    baseCpu = 2.6;
    baseMem = 178;
    baseDisk = 0.2;
    baseNet = 0.1;
    baseGpu = 3.2;
    subNames = ["Image Decode Pipeline", "Gallery Indexer"];
  } else if (clean.startsWith("/file-explorer") || clean.startsWith("/flower")) {
    baseCpu = 1.8;
    baseMem = 118;
    baseDisk = 0.4;
    baseNet = 0;
    baseGpu = 0.6;
    subNames = ["Shell Directory Watcher", "Thumbnail Provider"];
  } else if (clean.startsWith("/task-manager") || clean.startsWith("/activity-monitor")) {
    baseCpu = 1.5;
    baseMem = 57.0;
    baseDisk = 0;
    baseNet = 0;
    baseGpu = 0.5;
    subNames = ["Telemetry Sampler", "Performance Graph Renderer"];
  } else if (
    clean.startsWith("/notepad") ||
    clean.startsWith("/html-writer") ||
    clean.startsWith("/notes")
  ) {
    baseCpu = 0.8;
    baseMem = 68.4;
    baseDisk = 0.1;
    baseNet = 0;
    baseGpu = 0.2;
    subNames = ["Document State Worker", "Tab Host"];
  }

  if (isMinimized) {
    baseCpu = round1(baseCpu * 0.25);
    baseGpu = 0;
  } else if (isActive) {
    baseCpu = round1(baseCpu * 1.15);
  }

  return { baseCpu, baseMem, baseDisk, baseNet, baseGpu, subNames };
}

function buildBackgroundProcesses(): TaskProcessItem[] {
  return INITIAL_BACKGROUND_SEED.map((seed) => ({
    id: seed.id,
    pid: seed.pid,
    name: seed.name,
    category: "background",
    publisher: seed.publisher,
    description: seed.description,
    cpu: seed.cpu,
    memoryMb: seed.memoryMb,
    diskMbps: seed.diskMbps,
    networkMbps: seed.networkMbps,
    gpu: seed.gpu,
    status: "running",
    ...(seed.isCritical !== undefined ? { isCritical: seed.isCritical } : {}),
    subProcesses: seed.subNames.map((subName, idx) => ({
      id: `${seed.id}-sub-${idx}`,
      pid: seed.pid + idx + 1,
      name: subName,
      cpu: round1(seed.cpu / Math.max(1, seed.subNames.length)),
      memoryMb: round1(seed.memoryMb / Math.max(1, seed.subNames.length)),
      diskMbps: round1(seed.diskMbps / Math.max(1, seed.subNames.length)),
      networkMbps: round1(seed.networkMbps / Math.max(1, seed.subNames.length)),
      gpu: round1(seed.gpu / Math.max(1, seed.subNames.length)),
    })),
  }));
}

function createInitialHistory(length = HISTORY_LENGTH): PerformanceHistory {
  const cpu: number[] = [];
  const memory: number[] = [];
  const disk: number[] = [];
  const network: number[] = [];
  const gpu: number[] = [];

  for (let i = 0; i < length; i += 1) {
    cpu.push(round1(12 + Math.sin(i * 0.38) * 3.5 + ((i * 7) % 5) * 0.4));
    memory.push(round1(28 + Math.sin(i * 0.12) * 1.1));
    disk.push(round1(clamp(3 + Math.sin(i * 0.55) * 2.5 + (i % 4 === 0 ? 4 : 0), 0.5, 45)));
    network.push(round1(clamp(0.4 + Math.cos(i * 0.42) * 0.35, 0, 12)));
    gpu.push(round1(clamp(7 + Math.sin(i * 0.28) * 2.6, 1, 35)));
  }

  return { cpu, memory, disk, network, gpu };
}

class TaskManagerStore {
  private listeners = new Set<() => void>();
  private osCallbacks: OsBridgeCallbacks = {};
  private efficiencyIds = new Set<string>();
  private endedBackgroundIds = new Set<string>();
  private appProcesses: TaskProcessItem[] = [];
  private backgroundProcesses: TaskProcessItem[] = buildBackgroundProcesses();
  private startupApps: StartupAppItem[] = loadStoredStartupApps();
  private appHistory: AppHistoryItem[] = [...INITIAL_APP_HISTORY];
  private services: SystemServiceItem[] = [...INITIAL_SERVICES];
  private prefs: TaskManagerPrefs = loadStoredPrefs();
  private history: PerformanceHistory = createInitialHistory();
  private uptimeSeconds = 5420;
  private snapshot: TaskManagerStoreSnapshot;

  constructor() {
    this.snapshot = this.computeSnapshot();
  }

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  getSnapshot = (): TaskManagerStoreSnapshot => this.snapshot;

  private emit() {
    this.snapshot = this.computeSnapshot();
    this.listeners.forEach((listener) => listener());
  }

  private computeSnapshot(): TaskManagerStoreSnapshot {
    const processes = [...this.appProcesses, ...this.backgroundProcesses];
    const totalAppCpu = processes.reduce((sum, p) => sum + p.cpu, 0);
    const totalMemMb = processes.reduce((sum, p) => sum + p.memoryMb, 0) + 3280; // base OS kernel pool
    const totalDiskMbps = processes.reduce((sum, p) => sum + p.diskMbps, 0);
    const totalNetMbps = processes.reduce((sum, p) => sum + p.networkMbps, 0);
    const totalGpu = processes.reduce((sum, p) => sum + p.gpu, 0);

    const cpuPercent = Math.round(clamp(totalAppCpu, 2, 100));
    const memoryUsedGb = round1(clamp(totalMemMb / 1024, 2.2, TOTAL_MEMORY_GB - 0.5));
    const memoryPercent = Math.round(clamp((memoryUsedGb / TOTAL_MEMORY_GB) * 100, 12, 98));
    const diskPercent = Math.round(clamp(totalDiskMbps * 12 + 2, 0, 100));
    const networkPercent = Math.round(clamp(totalNetMbps * 2.5, 0, 100));
    const gpuPercent = Math.round(clamp(totalGpu, 1, 100));

    const subCount = processes.reduce((sum, p) => sum + p.subProcesses.length, 0);

    return {
      processes,
      history: this.history,
      startupApps: this.startupApps,
      appHistory: this.appHistory,
      services: this.services,
      prefs: this.prefs,
      totals: {
        cpuPercent,
        memoryPercent,
        memoryUsedGb,
        memoryTotalGb: TOTAL_MEMORY_GB,
        diskPercent,
        networkPercent,
        gpuPercent,
        uptimeSeconds: this.uptimeSeconds,
        processCount: processes.length + subCount + 64,
        threadCount: (processes.length + subCount) * 14 + 920,
        handleCount: (processes.length + subCount) * 310 + 28400,
      },
    };
  }

  syncOsState(params: {
    tabs: TaskManagerTabSnapshot[];
    activeTabId?: string;
    windowStates?: Record<string, TaskManagerWindowStateSnapshot>;
    onCloseWindow?: (tabId: string) => void;
    onFocusWindow?: (tabId: string) => void;
    onLaunchRoute?: (route: string, state?: unknown) => void;
  }) {
    const nextCloseWindow = params.onCloseWindow ?? this.osCallbacks.onCloseWindow;
    const nextFocusWindow = params.onFocusWindow ?? this.osCallbacks.onFocusWindow;
    const nextLaunchRoute = params.onLaunchRoute ?? this.osCallbacks.onLaunchRoute;
    this.osCallbacks = {
      ...(nextCloseWindow ? { onCloseWindow: nextCloseWindow } : {}),
      ...(nextFocusWindow ? { onFocusWindow: nextFocusWindow } : {}),
      ...(nextLaunchRoute ? { onLaunchRoute: nextLaunchRoute } : {}),
    };

    const existingById = new Map(this.appProcesses.map((p) => [p.id, p]));

    const nextApps: TaskProcessItem[] = params.tabs.map((tab) => {
      const id = `app-${tab.id}`;
      const existing = existingById.get(id);
      const ws = params.windowStates?.[tab.id];
      const isMinimized = Boolean(ws?.isMinimized);
      const isActive = tab.id === params.activeTabId && !isMinimized;
      const isEfficient = this.efficiencyIds.has(id);
      const metrics = getAppBaselineMetrics(tab.route, isActive, isMinimized);
      const pid = existing?.pid ?? 4200 + (hashSeed(tab.id) % 5200);
      const cpu = isEfficient ? round1(Math.min(metrics.baseCpu, 0.4)) : metrics.baseCpu;

      const subProcesses: ProcessSubItem[] = metrics.subNames.map((subName, idx) => ({
        id: `${id}-sub-${idx}`,
        pid: pid + idx + 1,
        name: subName,
        cpu: round1(cpu / Math.max(1, metrics.subNames.length)),
        memoryMb: round1(metrics.baseMem / Math.max(1, metrics.subNames.length)),
        diskMbps: round1(metrics.baseDisk / Math.max(1, metrics.subNames.length)),
        networkMbps: round1(metrics.baseNet / Math.max(1, metrics.subNames.length)),
        gpu: round1(metrics.baseGpu / Math.max(1, metrics.subNames.length)),
      }));

      return {
        id,
        pid,
        name: tab.title || "Sodium Window",
        category: "app",
        route: tab.route,
        tabId: tab.id,
        publisher: "Sodium Applications",
        description: `Window route ${tab.route}`,
        cpu,
        memoryMb: metrics.baseMem,
        diskMbps: metrics.baseDisk,
        networkMbps: metrics.baseNet,
        gpu: metrics.baseGpu,
        status: isEfficient ? "efficiency" : isMinimized ? "suspended" : "running",
        isMinimized,
        isActiveWindow: isActive,
        subProcesses,
      };
    });

    // Ensure any live apps also appear in App History
    const existingHistRoutes = new Set(this.appHistory.map((h) => h.route.split("?")[0]));
    let histUpdated = false;
    const nextHist = [...this.appHistory];
    for (const app of nextApps) {
      const cleanRoute = (app.route || "/").split("?")[0] || "/";
      if (!existingHistRoutes.has(cleanRoute)) {
        existingHistRoutes.add(cleanRoute);
        nextHist.push({
          id: `hist-${hashSeed(cleanRoute)}`,
          name: app.name,
          route: cleanRoute,
          cpuSeconds: Math.max(1, Math.round(app.cpu * 2)),
          networkMb: round1(app.networkMbps * 3.5),
          tileMb: 0.6,
          storageMb: round1(app.memoryMb * 0.25),
        });
        histUpdated = true;
      }
    }
    if (histUpdated) {
      this.appHistory = nextHist;
    }

    this.appProcesses = nextApps;
    this.emit();
  }

  tickTelemetry() {
    if (this.prefs.updateSpeed === "paused") return;
    this.uptimeSeconds += 1;

    const jitter = (val: number, spread: number, floor = 0, ceil = 99) =>
      round1(clamp(val + (Math.random() - 0.5) * spread, floor, ceil));

    this.appProcesses = this.appProcesses.map((proc) => {
      const isEfficient = proc.status === "efficiency";
      const nextCpu = isEfficient
        ? jitter(0.2, 0.3, 0, 0.8)
        : jitter(proc.cpu, proc.isActiveWindow ? 1.8 : 0.7, 0.1, 38);
      const nextMem = jitter(proc.memoryMb, 2.4, 24, 1600);
      const nextDisk = jitter(proc.diskMbps, 0.2, 0, 4.5);
      const nextNet = proc.networkMbps > 0 ? jitter(proc.networkMbps, 0.8, 0, 25) : 0;
      const nextGpu = proc.gpu > 0 ? jitter(proc.gpu, 1.4, 0, 45) : 0;

      return {
        ...proc,
        cpu: nextCpu,
        memoryMb: nextMem,
        diskMbps: nextDisk,
        networkMbps: nextNet,
        gpu: nextGpu,
        subProcesses: proc.subProcesses.map((sub, idx) => ({
          ...sub,
          cpu: round1(
            nextCpu * (idx === 0 ? 0.62 : 0.38 / Math.max(1, proc.subProcesses.length - 1)),
          ),
          memoryMb: round1(nextMem / Math.max(1, proc.subProcesses.length)),
        })),
      };
    });

    this.backgroundProcesses = this.backgroundProcesses
      .filter((p) => !this.endedBackgroundIds.has(p.id))
      .map((proc) => {
        const isEfficient = proc.status === "efficiency";
        const nextCpu = isEfficient ? jitter(0.1, 0.2, 0, 0.4) : jitter(proc.cpu, 0.6, 0, 12);
        const nextMem = jitter(proc.memoryMb, 0.8, 8, 900);
        return {
          ...proc,
          cpu: nextCpu,
          memoryMb: nextMem,
          diskMbps: jitter(proc.diskMbps, 0.15, 0, 3),
        };
      });

    // Update appHistory for active apps
    const activeNames = new Set(this.appProcesses.map((a) => (a.route || "/").split("?")[0]));
    this.appHistory = this.appHistory.map((item) => {
      if (!activeNames.has(item.route)) return item;
      return {
        ...item,
        cpuSeconds: item.cpuSeconds + 1,
        networkMb: round1(item.networkMb + 0.05),
      };
    });

    const nextTotals = this.computeSnapshot().totals;
    this.history = {
      cpu: [...this.history.cpu.slice(1), nextTotals.cpuPercent],
      memory: [...this.history.memory.slice(1), nextTotals.memoryPercent],
      disk: [...this.history.disk.slice(1), nextTotals.diskPercent],
      network: [...this.history.network.slice(1), nextTotals.networkPercent],
      gpu: [...this.history.gpu.slice(1), nextTotals.gpuPercent],
    };

    this.emit();
  }

  endTask(processId: string): { ok: boolean; message: string } {
    const appProc = this.appProcesses.find((p) => p.id === processId);
    if (appProc) {
      this.efficiencyIds.delete(processId);
      if (appProc.tabId && this.osCallbacks.onCloseWindow) {
        this.osCallbacks.onCloseWindow(appProc.tabId);
      }
      this.appProcesses = this.appProcesses.filter((p) => p.id !== processId);
      this.emit();
      return { ok: true, message: `Ended "${appProc.name}"` };
    }

    const bgProc = this.backgroundProcesses.find((p) => p.id === processId);
    if (!bgProc) {
      return { ok: false, message: "Process is no longer running." };
    }

    if (bgProc.isCritical) {
      // Critical OS compositor restarts cleanly rather than disappearing permanently
      this.backgroundProcesses = this.backgroundProcesses.map((p) =>
        p.id === processId
          ? { ...p, pid: p.pid + 100, cpu: round1(Math.max(0.2, p.cpu * 0.8)) }
          : p,
      );
      this.emit();
      return {
        ok: true,
        message: `Restarted critical system process "${bgProc.name}".`,
      };
    }

    this.endedBackgroundIds.add(processId);
    this.backgroundProcesses = this.backgroundProcesses.filter((p) => p.id !== processId);
    this.emit();
    return { ok: true, message: `Ended background process "${bgProc.name}".` };
  }

  focusTask(processId: string): boolean {
    const proc = this.appProcesses.find((p) => p.id === processId);
    if (!proc) return false;
    if (proc.tabId && this.osCallbacks.onFocusWindow) {
      this.osCallbacks.onFocusWindow(proc.tabId);
      return true;
    }
    if (proc.route && this.osCallbacks.onLaunchRoute) {
      this.osCallbacks.onLaunchRoute(proc.route);
      return true;
    }
    return false;
  }

  toggleEfficiencyMode(processId: string): { ok: boolean; enabled: boolean; name?: string } {
    const inApps = this.appProcesses.find((p) => p.id === processId);
    const inBg = this.backgroundProcesses.find((p) => p.id === processId);
    const target = inApps ?? inBg;
    if (!target) return { ok: false, enabled: false };

    const willEnable = !this.efficiencyIds.has(processId) && target.status !== "efficiency";
    if (willEnable) {
      this.efficiencyIds.add(processId);
    } else {
      this.efficiencyIds.delete(processId);
    }

    const applyUpdate = (proc: TaskProcessItem): TaskProcessItem => {
      if (proc.id !== processId) return proc;
      return {
        ...proc,
        status: willEnable ? "efficiency" : proc.isMinimized ? "suspended" : "running",
        cpu: willEnable ? round1(Math.min(proc.cpu, 0.3)) : round1(Math.max(proc.cpu, 1.1)),
      };
    };

    this.appProcesses = this.appProcesses.map(applyUpdate);
    this.backgroundProcesses = this.backgroundProcesses.map(applyUpdate);
    this.emit();
    return { ok: true, enabled: willEnable, name: target.name };
  }

  runNewTask(rawCommand: string): { ok: boolean; route?: string; message: string } {
    const cleaned = rawCommand.trim();
    if (!cleaned) {
      return { ok: false, message: "Enter a program, folder, or Sodium route." };
    }

    const lower = cleaned.toLowerCase();
    const aliasMap: Record<string, string> = {
      slateboard: "/notepad",
      notepad: "/notepad",
      "notepad.exe": "/notepad",
      searcher: "/flower",
      "flow explorer": "/flower",
      flower: "/flower",
      "flower (new)": "/flower",
      explorer: "/flower",
      "explorer.exe": "/flower",
      calc: "/calculator",
      "calc.exe": "/calculator",
      calculator: "/calculator",
      preferences: "/system-settings",
      "system preferences": "/system-settings",
      settings: "/system-settings",
      "ms-settings:": "/system-settings",
      screensight: "/screensight",
      taskmgr: "/task-manager",
      "taskmgr.exe": "/task-manager",
      "task manager": "/task-manager",
      "activity monitor": "/activity-monitor",
      "activity-monitor": "/activity-monitor",
      activity: "/activity-monitor",
      sodver: "/sodver",
      winver: "/sodver",
      notes: "/notepad",
      photos: "/photos",
      weather: "/weather",
      clock: "/clock",
      "sound memos": "/sound-memos",
      "sound recorder": "/sound-memos",
      soundrecorder: "/sound-memos",
      camera: "/camera",
      watch: "/live-tv",
      "html writer": "/html-writer",
      feedback: "/feedback",
      craftmine: "/craftmine",
      photopea: "/photopea",
      vtvgo: "/vtvgo",
      wikipedia: "/wikipedia",
      wiki: "/wikipedia",
      screenbox: "/screenbox",
      "ink canvas": "/draws",
    };

    const route =
      aliasMap[lower] ?? (cleaned.startsWith("/") ? cleaned : `/${lower.replace(/\s+/g, "-")}`);

    if (this.osCallbacks.onLaunchRoute) {
      this.osCallbacks.onLaunchRoute(route);
    } else if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("vplay:launch-legacy-route", { detail: { route } }));
    }

    return { ok: true, route, message: `Started "${cleaned}" (${route}).` };
  }

  toggleStartupApp(id: string) {
    this.startupApps = this.startupApps.map((item) =>
      item.id === id
        ? { ...item, status: item.status === "Enabled" ? "Disabled" : "Enabled" }
        : item,
    );
    saveStoredStartupApps(this.startupApps);
    this.emit();
  }

  setServiceStatus(name: string, action: "start" | "stop" | "restart") {
    this.services = this.services.map((svc) => {
      if (svc.name !== name) return svc;
      if (action === "stop") {
        return { ...svc, status: "Stopped", pid: null };
      }
      const nextPid = svc.pid
        ? svc.pid + (action === "restart" ? 12 : 0)
        : 4100 + (hashSeed(name) % 900);
      return { ...svc, status: "Running", pid: nextPid };
    });
    this.emit();
  }

  clearAppHistory() {
    this.appHistory = this.appHistory.map((item) => ({
      ...item,
      cpuSeconds: 0,
      networkMb: 0,
      tileMb: 0,
    }));
    this.emit();
  }

  updatePrefs(patch: Partial<TaskManagerPrefs>) {
    this.prefs = { ...this.prefs, ...patch };
    saveStoredPrefs(this.prefs);
    this.emit();
  }

  resetPrefs() {
    this.prefs = { ...DEFAULT_PREFS };
    saveStoredPrefs(this.prefs);
    this.emit();
  }
}

export const taskManagerStore = new TaskManagerStore();

export function useTaskManagerStore(): TaskManagerStoreSnapshot {
  return useSyncExternalStore(
    taskManagerStore.subscribe,
    taskManagerStore.getSnapshot,
    taskManagerStore.getSnapshot,
  );
}
