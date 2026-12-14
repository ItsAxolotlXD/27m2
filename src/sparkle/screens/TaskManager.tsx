import React, { useContext, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import {
  AppWindow,
  Check,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  ExternalLink,
  Eye,
  Gauge,
  Info,
  Layers,
  Leaf,
  ListTree,
  Menu,
  OctagonX,
  Play,
  PlusSquare,
  RotateCcw,
  Server,
  Square,
  Trash2,
  UserCheck,
  Users,
  X,
} from "@/sparkle/components/FluentRegularIcons";
import { useSettings } from "../hooks/useSettings";
import { useAuthSession } from "../services/authSession";
import { loadOdionSettings, resolveAccountProfile } from "../services/odionStorage";
import { WindowTitleBarPortalContext } from "../components/WindowFrame";
import {
  WindowAppSidebar,
  getWindowMainContentSurfaceStyle,
  getWindowStandaloneSidebarSurfaceStyle,
} from "../components/WindowAppSidebar";
import { Fluent3DTaskManagerIcon } from "../components/Fluent3DIcons";
import { FluentSearchIcon } from "../components/FluentIcons";
import { StartMenuRouteIcon } from "../components/StartAppIcons";
import { WinUISelect } from "../components/WinUISelect";
import {
  contextMenuMotionProps,
  flyoutPanelClassName,
  flyoutPanelStyle,
} from "../components/FlyoutDropdown";
import { modalBackdropVariants, modalDialogVariants } from "../utils/animations";
import { showAppToast } from "../utils/toast";
import {
  taskManagerStore,
  useTaskManagerStore,
  type TaskManagerSection,
  type TaskProcessItem,
  type UpdateSpeedMode,
} from "../services/taskManagerStore";

interface TaskManagerProps {
  navigate: (path: string, state?: unknown) => void;
  routeState?: { appSection?: string; sectionNonce?: number } | null;
}

type SortKey = "name" | "status" | "cpu" | "memory" | "disk" | "network";
type PerfDeviceId = "cpu" | "memory" | "disk" | "network" | "gpu";

function normalizeSection(raw?: string): TaskManagerSection {
  switch (raw) {
    case "performance":
    case "app-history":
    case "startup":
    case "users":
    case "details":
    case "services":
    case "settings":
      return raw;
    default:
      return "processes";
  }
}

function formatUptime(seconds: number): string {
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${days}:${pad(hours)}:${pad(mins)}:${pad(secs)}`;
}

function formatCpuTime(seconds: number): string {
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${hrs}:${pad(mins)}:${pad(secs)}`;
}

function getHeatMapStyle(
  ratio: number,
  enabled: boolean,
  isLight: boolean,
): React.CSSProperties | undefined {
  if (!enabled) return undefined;
  const clamped = Math.max(0.06, Math.min(1, ratio));
  const alpha = isLight ? 0.14 + clamped * 0.42 : 0.12 + clamped * 0.38;
  return {
    backgroundColor: isLight
      ? `rgba(0, 153, 188, ${alpha.toFixed(3)})`
      : `rgba(76, 194, 255, ${alpha.toFixed(3)})`,
  };
}

const SECTION_LABELS: Record<TaskManagerSection, string> = {
  processes: "Processes",
  performance: "Performance",
  "app-history": "App history",
  startup: "Startup apps",
  users: "Users",
  details: "Details",
  services: "Services",
  settings: "Settings",
};

const TASK_MANAGER_EASE = [0.16, 1, 0.3, 1] as const;
const TASK_MANAGER_EXIT_EASE = [0.4, 0, 1, 1] as const;

const QUICK_LAUNCH_PRESETS = [
  { label: "Slateboard", cmd: "slateboard" },
  { label: "Flow Explorer", cmd: "flow explorer" },
  { label: "Calculator", cmd: "calc" },
  { label: "Settings", cmd: "settings" },
  { label: "Screensight", cmd: "screensight" },
  { label: "About Sodium", cmd: "sodver" },
];

const SparklineChart: React.FC<{
  values: number[];
  stroke: string;
  fill: string;
  height?: number;
  showGrid?: boolean;
}> = ({ values, stroke, fill, height = 190, showGrid = true }) => {
  const width = 480;
  const maxIdx = Math.max(1, values.length - 1);
  const points = values.map((val, idx) => {
    const x = (idx / maxIdx) * width;
    const y = height - (Math.max(0, Math.min(100, val)) / 100) * (height - 8) - 4;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });
  const linePath = points.length > 0 ? `M ${points.join(" L ")}` : "";
  const areaPath = points.length > 0 ? `${linePath} L ${width},${height} L 0,${height} Z` : "";

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="none"
      className="w-full h-full block"
    >
      {showGrid && (
        <g stroke={stroke} strokeOpacity="0.18" strokeWidth="1">
          {[0.2, 0.4, 0.6, 0.8].map((f) => (
            <line key={`h-${f}`} x1={0} y1={height * f} x2={width} y2={height * f} />
          ))}
          {[0.125, 0.25, 0.375, 0.5, 0.625, 0.75, 0.875].map((f) => (
            <line key={`v-${f}`} x1={width * f} y1={0} x2={width * f} y2={height} />
          ))}
        </g>
      )}
      {areaPath && <path d={areaPath} fill={fill} />}
      {linePath && (
        <path
          d={linePath}
          fill="none"
          stroke={stroke}
          strokeWidth="2"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
      )}
    </svg>
  );
};

export const TaskManager: React.FC<TaskManagerProps> = ({ navigate, routeState }) => {
  const { settings } = useSettings();
  const isLight = settings.theme === "light";
  const themeKey = isLight ? "light" : "dark";
  const authSession = useAuthSession();
  const snapshot = useTaskManagerStore();

  const {
    titleBarSlotEl,
    isInsideWindowFrame,
    isCompactWindow,
    isWindowSidebarCollapsed,
    onToggleWindowSidebar,
  } = useContext(WindowTitleBarPortalContext);

  const [section, setSection] = useState<TaskManagerSection>(() =>
    normalizeSection(routeState?.appSection ?? snapshot.prefs.defaultSection),
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedProcessId, setSelectedProcessId] = useState<string | null>(null);
  const [selectedStartupId, setSelectedStartupId] = useState<string | null>(null);
  const [selectedServiceName, setSelectedServiceName] = useState<string | null>(null);
  const [expandedProcessIds, setExpandedProcessIds] = useState<Set<string>>(() => new Set());
  const [groupByType, setGroupByType] = useState(true);
  const [sortKey, setSortKey] = useState<SortKey>("name");
  const [sortAsc, setSortAsc] = useState(true);
  const [perfDevice, setPerfDevice] = useState<PerfDeviceId>("cpu");
  const [userExpanded, setUserExpanded] = useState(true);
  const [isViewMenuOpen, setIsViewMenuOpen] = useState(false);
  const [isRunModalOpen, setIsRunModalOpen] = useState(false);
  const [runInput, setRunInput] = useState("");
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [aboutExpanded, setAboutExpanded] = useState(false);
  const [rowContextMenu, setRowContextMenu] = useState<{
    x: number;
    y: number;
    process: TaskProcessItem;
  } | null>(null);

  const viewBtnRef = useRef<HTMLButtonElement>(null);
  const viewMenuRef = useRef<HTMLDivElement>(null);
  const runInputRef = useRef<HTMLInputElement>(null);
  const rowContextRef = useRef<HTMLDivElement>(null);

  const accountProfile = useMemo(() => {
    const odionState = loadOdionSettings();
    return resolveAccountProfile(authSession, odionState);
  }, [authSession]);

  // Sync navigation clicks from WindowAppSidebar
  useEffect(() => {
    if (routeState?.appSection) {
      setSection(normalizeSection(routeState.appSection));
    }
  }, [routeState?.appSection, routeState?.sectionNonce]);

  // Expand all sub-processes automatically if pref enabled
  useEffect(() => {
    if (snapshot.prefs.alwaysShowSubProcesses) {
      setExpandedProcessIds(
        new Set(snapshot.processes.filter((p) => p.subProcesses.length > 0).map((p) => p.id)),
      );
    }
  }, [snapshot.prefs.alwaysShowSubProcesses, snapshot.processes]);

  // Periodic live telemetry loop inside TaskManager view
  useEffect(() => {
    const speed = snapshot.prefs.updateSpeed;
    if (speed === "paused") return undefined;
    const ms = speed === "high" ? 650 : speed === "low" ? 2600 : 1200;
    const id = window.setInterval(() => {
      taskManagerStore.tickTelemetry();
    }, ms);
    return () => window.clearInterval(id);
  }, [snapshot.prefs.updateSpeed]);

  // Focus run input when Run new task modal opens
  useEffect(() => {
    if (!isRunModalOpen) return;
    const id = window.requestAnimationFrame(() => runInputRef.current?.focus());
    return () => window.cancelAnimationFrame(id);
  }, [isRunModalOpen]);

  // Close menus on outside click
  useEffect(() => {
    if (!isViewMenuOpen && !rowContextMenu) return undefined;
    const onDown = (e: PointerEvent) => {
      const target = e.target as Node | null;
      if (
        isViewMenuOpen &&
        !viewMenuRef.current?.contains(target) &&
        !viewBtnRef.current?.contains(target)
      ) {
        setIsViewMenuOpen(false);
      }
      if (rowContextMenu && !rowContextRef.current?.contains(target)) {
        setRowContextMenu(null);
      }
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [isViewMenuOpen, rowContextMenu]);

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const sortProcesses = (list: TaskProcessItem[]) => {
    const sorted = [...list].sort((a, b) => {
      let cmp = 0;
      switch (sortKey) {
        case "cpu":
          cmp = a.cpu - b.cpu;
          break;
        case "memory":
          cmp = a.memoryMb - b.memoryMb;
          break;
        case "disk":
          cmp = a.diskMbps - b.diskMbps;
          break;
        case "network":
          cmp = a.networkMbps - b.networkMbps;
          break;
        case "status":
          cmp = a.status.localeCompare(b.status);
          break;
        default:
          cmp = a.name.localeCompare(b.name, "en", { sensitivity: "base" });
          break;
      }
      return sortAsc ? cmp : -cmp;
    });
    return sorted;
  };

  const filteredProcesses = useMemo(() => {
    if (!normalizedQuery) return snapshot.processes;
    return snapshot.processes.filter(
      (p) =>
        p.name.toLowerCase().includes(normalizedQuery) ||
        p.publisher.toLowerCase().includes(normalizedQuery) ||
        String(p.pid).includes(normalizedQuery) ||
        (p.route || "").toLowerCase().includes(normalizedQuery),
    );
  }, [snapshot.processes, normalizedQuery]);

  const appProcesses = useMemo(
    () => sortProcesses(filteredProcesses.filter((p) => p.category === "app")),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [filteredProcesses, sortKey, sortAsc],
  );

  const bgProcesses = useMemo(
    () => sortProcesses(filteredProcesses.filter((p) => p.category === "background")),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [filteredProcesses, sortKey, sortAsc],
  );

  const flatProcesses = useMemo(
    () => sortProcesses(filteredProcesses),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [filteredProcesses, sortKey, sortAsc],
  );

  const selectedProcess = useMemo(
    () => snapshot.processes.find((p) => p.id === selectedProcessId) ?? null,
    [snapshot.processes, selectedProcessId],
  );

  const selectedStartup = useMemo(
    () => snapshot.startupApps.find((s) => s.id === selectedStartupId) ?? null,
    [snapshot.startupApps, selectedStartupId],
  );

  const selectedService = useMemo(
    () => snapshot.services.find((s) => s.name === selectedServiceName) ?? null,
    [snapshot.services, selectedServiceName],
  );

  const filteredStartupApps = useMemo(() => {
    if (!normalizedQuery) return snapshot.startupApps;
    return snapshot.startupApps.filter(
      (item) =>
        item.name.toLowerCase().includes(normalizedQuery) ||
        item.publisher.toLowerCase().includes(normalizedQuery),
    );
  }, [snapshot.startupApps, normalizedQuery]);

  const filteredServices = useMemo(() => {
    if (!normalizedQuery) return snapshot.services;
    return snapshot.services.filter(
      (svc) =>
        svc.name.toLowerCase().includes(normalizedQuery) ||
        svc.description.toLowerCase().includes(normalizedQuery) ||
        svc.group.toLowerCase().includes(normalizedQuery),
    );
  }, [snapshot.services, normalizedQuery]);

  const filteredAppHistory = useMemo(() => {
    if (!normalizedQuery) return snapshot.appHistory;
    return snapshot.appHistory.filter((item) => item.name.toLowerCase().includes(normalizedQuery));
  }, [snapshot.appHistory, normalizedQuery]);

  const handleSortClick = (key: SortKey) => {
    if (sortKey === key) {
      setSortAsc((prev) => !prev);
    } else {
      setSortKey(key);
      setSortAsc(key === "name" || key === "status");
    }
  };

  const toggleExpandRow = (id: string) => {
    setExpandedProcessIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleEndSelectedTask = (targetId?: string) => {
    const id = targetId ?? selectedProcessId;
    if (!id) return;
    const res = taskManagerStore.endTask(id);
    if (res.ok) {
      if (selectedProcessId === id) setSelectedProcessId(null);
      showAppToast(res.message, { appName: "Task Manager" });
    }
  };

  const handleToggleEfficiency = (targetId?: string) => {
    const id = targetId ?? selectedProcessId;
    if (!id) return;
    const res = taskManagerStore.toggleEfficiencyMode(id);
    if (res.ok) {
      showAppToast(`${res.enabled ? "Enabled" : "Disabled"} Efficiency mode for ${res.name}`, {
        appName: "Task Manager",
      });
    }
  };

  const handleRunNewTaskSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = taskManagerStore.runNewTask(runInput);
    if (!res.ok) {
      showAppToast(res.message, { appName: "Task Manager" });
      return;
    }
    setIsRunModalOpen(false);
    setRunInput("");
    showAppToast(res.message, { appName: "Task Manager" });
  };

  const cardSurfaceClass = isLight
    ? "bg-white/78 border border-black/[0.06] rounded-[8px]"
    : "bg-white/10 rounded-[8px]";

  const searchBoxNode = (
    <div
      data-window-no-drag="true"
      className="app-search-box relative flex items-center gap-2 px-2.5 h-[30px] w-[190px] sm:w-[270px] rounded-[6px] transition-colors"
    >
      <FluentSearchIcon className="w-[15px] h-[15px] text-[#111827] dark:text-white shrink-0 pointer-events-none" />
      <input
        type="text"
        value={searchQuery}
        onChange={(e) => setSearchQuery(e.target.value)}
        placeholder="Type a name, publisher, or PID to search"
        aria-label="Search Task Manager"
        className="flex-1 min-w-0 !bg-transparent text-[12px] text-[#111827] dark:text-white placeholder:text-neutral-500 dark:placeholder:text-neutral-400 !outline-none !border-none !border-b-0 !shadow-none leading-none py-0"
      />
      {searchQuery && (
        <button
          type="button"
          onClick={() => setSearchQuery("")}
          aria-label="Clear search"
          className="p-0.5 rounded hover:bg-black/10 dark:hover:bg-white/10 text-neutral-500 dark:text-neutral-300 cursor-pointer border-none bg-transparent"
        >
          <X className="w-3 h-3" />
        </button>
      )}
    </div>
  );

  const renderProcessRow = (proc: TaskProcessItem) => {
    const isSelected = selectedProcessId === proc.id;
    const hasSubs = proc.subProcesses.length > 0;
    const isExpanded = expandedProcessIds.has(proc.id);
    const showHeat = snapshot.prefs.showHeatMap;

    return (
      <React.Fragment key={proc.id}>
        <div
          role="row"
          aria-selected={isSelected}
          onClick={() => setSelectedProcessId(proc.id)}
          onDoubleClick={() => {
            if (proc.category === "app") {
              taskManagerStore.focusTask(proc.id);
            } else if (hasSubs) {
              toggleExpandRow(proc.id);
            }
          }}
          onContextMenu={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setSelectedProcessId(proc.id);
            setRowContextMenu({ x: e.clientX, y: e.clientY, process: proc });
          }}
          className={`grid grid-cols-[minmax(190px,1.9fr)_76px_76px_96px_84px_88px] items-center min-h-[34px] text-[12.5px] select-none transition-colors cursor-pointer border-b border-black/[0.035] dark:border-white/[0.04] ${
            isSelected
              ? "bg-[#0067b8]/[0.14] dark:bg-[#4cc2ff]/[0.18]"
              : "hover:bg-black/[0.035] dark:hover:bg-white/[0.05]"
          }`}
        >
          {/* Name + Expand chevron + Icon */}
          <div className="flex items-center gap-1.5 pl-2 pr-3 min-w-0">
            {hasSubs ? (
              <button
                type="button"
                aria-label={isExpanded ? `Collapse ${proc.name}` : `Expand ${proc.name}`}
                onClick={(e) => {
                  e.stopPropagation();
                  toggleExpandRow(proc.id);
                }}
                className="w-5 h-5 rounded-[4px] flex items-center justify-center text-black/55 dark:text-white/60 hover:bg-black/10 dark:hover:bg-white/10 shrink-0 border-none bg-transparent cursor-pointer"
              >
                {isExpanded ? (
                  <ChevronDown className="w-3.5 h-3.5" />
                ) : (
                  <ChevronRight className="w-3.5 h-3.5" />
                )}
              </button>
            ) : (
              <span className="w-5 shrink-0" />
            )}

            <span className="w-[18px] h-[18px] flex items-center justify-center shrink-0">
              {proc.route ? (
                <StartMenuRouteIcon route={proc.route} className="w-[17px] h-[17px]" />
              ) : (
                <span className="w-[16px] h-[16px] rounded-[3px] border border-black/20 dark:border-white/25 bg-black/[0.04] dark:bg-white/[0.07] flex items-center justify-center">
                  <AppWindow className="w-2.5 h-2.5 text-[#0067b8] dark:text-[#4cc2ff]" />
                </span>
              )}
            </span>

            <span className="truncate font-normal">
              {proc.name}
              {hasSubs ? ` (${proc.subProcesses.length})` : ""}
            </span>
          </div>

          {/* Status */}
          <div className="flex items-center justify-center px-1.5">
            {proc.status === "efficiency" && (
              <span
                title="Efficiency mode"
                aria-label="Efficiency mode active"
                className="inline-flex items-center justify-center text-[#107c10] dark:text-[#6ccb5f]"
              >
                <Leaf className="w-4 h-4" />
              </span>
            )}
            {proc.status === "suspended" && (
              <span className="text-[11px] text-black/50 dark:text-white/55">Suspended</span>
            )}
          </div>

          {/* CPU */}
          <div
            style={getHeatMapStyle(proc.cpu / 18, showHeat, isLight)}
            className="h-full px-2.5 flex items-center justify-end tabular-nums border-l border-black/[0.04] dark:border-white/[0.05]"
          >
            {proc.cpu.toFixed(proc.cpu > 0 ? 1 : 0)}%
          </div>

          {/* Memory */}
          <div
            style={getHeatMapStyle(proc.memoryMb / 650, showHeat, isLight)}
            className="h-full px-2.5 flex items-center justify-end tabular-nums border-l border-black/[0.04] dark:border-white/[0.05]"
          >
            {proc.memoryMb.toFixed(1)} MB
          </div>

          {/* Disk */}
          <div
            style={getHeatMapStyle(proc.diskMbps / 1.5, showHeat, isLight)}
            className="h-full px-2.5 flex items-center justify-end tabular-nums border-l border-black/[0.04] dark:border-white/[0.05]"
          >
            {proc.diskMbps.toFixed(proc.diskMbps > 0 ? 1 : 0)} MB/s
          </div>

          {/* Network */}
          <div
            style={getHeatMapStyle(proc.networkMbps / 10, showHeat, isLight)}
            className="h-full px-2.5 flex items-center justify-end tabular-nums border-l border-black/[0.04] dark:border-white/[0.05]"
          >
            {proc.networkMbps.toFixed(proc.networkMbps > 0 ? 1 : 0)} Mbps
          </div>
        </div>

        {/* Expanded Sub-processes */}
        {isExpanded &&
          proc.subProcesses.map((sub) => (
            <div
              key={sub.id}
              className="grid grid-cols-[minmax(190px,1.9fr)_76px_76px_96px_84px_88px] items-center min-h-[29px] text-[12px] text-black/75 dark:text-white/75 border-b border-black/[0.025] dark:border-white/[0.03] bg-black/[0.015] dark:bg-white/[0.02]"
            >
              <div className="flex items-center gap-2 pl-10 pr-3 min-w-0">
                <span className="w-1.5 h-1.5 rounded-full bg-black/30 dark:bg-white/35 shrink-0" />
                <span className="truncate">{sub.name}</span>
              </div>
              <div className="px-1.5 text-center text-[11px] opacity-60">PID {sub.pid}</div>
              <div className="px-2.5 text-right tabular-nums border-l border-black/[0.035] dark:border-white/[0.04]">
                {sub.cpu.toFixed(sub.cpu > 0 ? 1 : 0)}%
              </div>
              <div className="px-2.5 text-right tabular-nums border-l border-black/[0.035] dark:border-white/[0.04]">
                {sub.memoryMb.toFixed(1)} MB
              </div>
              <div className="px-2.5 text-right tabular-nums border-l border-black/[0.035] dark:border-white/[0.04]">
                {sub.diskMbps.toFixed(sub.diskMbps > 0 ? 1 : 0)} MB/s
              </div>
              <div className="px-2.5 text-right tabular-nums border-l border-black/[0.035] dark:border-white/[0.04]">
                {sub.networkMbps.toFixed(sub.networkMbps > 0 ? 1 : 0)} Mbps
              </div>
            </div>
          ))}
      </React.Fragment>
    );
  };

  const perfMeta: Record<
    PerfDeviceId,
    {
      title: string;
      subtitle: string;
      stroke: string;
      fill: string;
      values: number[];
      primaryStat: string;
      stats: Array<{ label: string; value: string }>;
    }
  > = {
    cpu: {
      title: "CPU",
      subtitle: "Sodium Virtual Core x8 @ 3.80 GHz",
      stroke: isLight ? "#0067b8" : "#4cc2ff",
      fill: isLight ? "rgba(0, 103, 184, 0.14)" : "rgba(76, 194, 255, 0.16)",
      values: snapshot.history.cpu,
      primaryStat: `${snapshot.totals.cpuPercent}%`,
      stats: [
        { label: "Utilization", value: `${snapshot.totals.cpuPercent}%` },
        { label: "Speed", value: "3.84 GHz" },
        { label: "Processes", value: String(snapshot.totals.processCount) },
        { label: "Threads", value: String(snapshot.totals.threadCount) },
        { label: "Handles", value: snapshot.totals.handleCount.toLocaleString() },
        { label: "Up time", value: formatUptime(snapshot.totals.uptimeSeconds) },
        { label: "Base speed", value: "3.80 GHz" },
        { label: "Logical processors", value: "16" },
      ],
    },
    memory: {
      title: "Memory",
      subtitle: `${snapshot.totals.memoryTotalGb.toFixed(1)} GB DDR5-5600`,
      stroke: isLight ? "#7c3aed" : "#c084fc",
      fill: isLight ? "rgba(124, 58, 237, 0.13)" : "rgba(192, 132, 252, 0.16)",
      values: snapshot.history.memory,
      primaryStat: `${snapshot.totals.memoryUsedGb.toFixed(1)}/${snapshot.totals.memoryTotalGb.toFixed(1)} GB (${snapshot.totals.memoryPercent}%)`,
      stats: [
        { label: "In use", value: `${snapshot.totals.memoryUsedGb.toFixed(1)} GB` },
        {
          label: "Available",
          value: `${(snapshot.totals.memoryTotalGb - snapshot.totals.memoryUsedGb).toFixed(1)} GB`,
        },
        {
          label: "Committed",
          value: `${(snapshot.totals.memoryUsedGb + 1.8).toFixed(1)} / 19.2 GB`,
        },
        { label: "Cached", value: "4.1 GB" },
        { label: "Paged pool", value: "412 MB" },
        { label: "Non-paged pool", value: "268 MB" },
        { label: "Speed", value: "5600 MT/s" },
        { label: "Form factor", value: "SODIMM" },
      ],
    },
    disk: {
      title: "Disk 0 (C:)",
      subtitle: "NVMe Sodium SSD 1 TB",
      stroke: isLight ? "#059669" : "#34d399",
      fill: isLight ? "rgba(5, 150, 105, 0.13)" : "rgba(52, 211, 153, 0.16)",
      values: snapshot.history.disk,
      primaryStat: `${snapshot.totals.diskPercent}%`,
      stats: [
        { label: "Active time", value: `${snapshot.totals.diskPercent}%` },
        { label: "Average response time", value: "0.4 ms" },
        { label: "Read speed", value: "14.2 MB/s" },
        { label: "Write speed", value: "3.8 MB/s" },
        { label: "Capacity", value: "953 GB" },
        { label: "Formatted", value: "953 GB" },
        { label: "System disk", value: "Yes" },
        { label: "Page file", value: "Yes" },
      ],
    },
    network: {
      title: "Wi-Fi",
      subtitle: "Sodium Wi-Fi 6E Wireless Adapter",
      stroke: isLight ? "#d97706" : "#fbbf24",
      fill: isLight ? "rgba(217, 119, 6, 0.13)" : "rgba(251, 191, 36, 0.16)",
      values: snapshot.history.network,
      primaryStat: `${snapshot.totals.networkPercent}%`,
      stats: [
        { label: "Send", value: "128 Kbps" },
        { label: "Receive", value: "2.4 Mbps" },
        { label: "Adapter name", value: "Wi-Fi 6E AX211" },
        { label: "SSID", value: "Sodium-5G" },
        { label: "Connection type", value: "802.11ax" },
        { label: "IPv4 address", value: "192.168.1.42" },
      ],
    },
    gpu: {
      title: "GPU 0",
      subtitle: "Sodium Integrated Graphics Engine",
      stroke: isLight ? "#0284c7" : "#38bdf8",
      fill: isLight ? "rgba(2, 132, 199, 0.14)" : "rgba(56, 189, 248, 0.16)",
      values: snapshot.history.gpu,
      primaryStat: `${snapshot.totals.gpuPercent}%`,
      stats: [
        { label: "Utilization", value: `${snapshot.totals.gpuPercent}%` },
        { label: "Shared GPU memory", value: "0.9 / 8.0 GB" },
        { label: "3D engine", value: `${snapshot.totals.gpuPercent}%` },
        { label: "Video Decode", value: "2%" },
        { label: "Driver version", value: "32.0.101.6129" },
        { label: "DirectX version", value: "12 (FL 12.2)" },
      ],
    },
  };

  const activePerf = perfMeta[perfDevice];
  const animateControls = !settings.reduceAllMotion && settings.animateControls !== false;
  const animateContextualMenus =
    !settings.reduceAllMotion && settings.animateContextualMenus !== false;

  return (
    <div
      data-task-manager-theme={themeKey}
      className="w-full h-full flex flex-col overflow-hidden bg-transparent text-[#111827] dark:text-white select-none"
    >
      {/* Inject search box cleanly into WindowFrame titlebar when windowed */}
      {isInsideWindowFrame &&
        titleBarSlotEl &&
        createPortal(
          <div className="flex items-center justify-between gap-3 w-full min-w-0 pr-2">
            <div className="flex items-center gap-2 shrink-0">
              <Fluent3DTaskManagerIcon className="w-4 h-4 shrink-0" />
              <span className="text-[12px] font-medium truncate leading-none">Task Manager</span>
            </div>
            <div className="flex-1 flex justify-center min-w-0">{searchBoxNode}</div>
            <div className="w-[40px] hidden md:block shrink-0" />
          </div>,
          titleBarSlotEl,
        )}

      {/* Standalone Titlebar when rendered outside WindowFrame */}
      {!isInsideWindowFrame && (
        <header
          style={getWindowStandaloneSidebarSurfaceStyle(themeKey)}
          className="h-[44px] px-3 flex items-center justify-between gap-3 shrink-0"
        >
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setIsMobileSidebarOpen((v) => !v)}
              aria-label="Toggle navigation"
              className="w-8 h-8 rounded-[6px] flex items-center justify-center hover:bg-black/[0.06] dark:hover:bg-white/[0.08] border-none bg-transparent cursor-pointer"
            >
              <Menu className="w-4 h-4" />
            </button>
            <Fluent3DTaskManagerIcon className="w-[18px] h-[18px]" />
            <span className="text-[13px] font-semibold">Task Manager</span>
          </div>
          {searchBoxNode}
          <div className="w-6 shrink-0" />
        </header>
      )}

      <div className="flex-1 min-h-0 flex overflow-hidden">
        {!isInsideWindowFrame && (
          <WindowAppSidebar
            currentRoute="/task-manager"
            routeState={{ appSection: section }}
            appTitle="Task Manager"
            navigate={(r, st) => {
              const s = (st as { appSection?: string } | undefined)?.appSection;
              if (s) setSection(normalizeSection(s));
              else navigate(r, st);
            }}
            isCompactWindow={Boolean(isCompactWindow)}
            isCollapsed={Boolean(isWindowSidebarCollapsed)}
            {...(onToggleWindowSidebar ? { onToggleCollapse: onToggleWindowSidebar } : {})}
            isMobileOpen={isMobileSidebarOpen}
            onCloseMobile={() => setIsMobileSidebarOpen(false)}
          />
        )}

        {/* Main Rounded Top-Left WinUI 3 Content Surface */}
        <main
          style={!isInsideWindowFrame ? getWindowMainContentSurfaceStyle(themeKey) : undefined}
          className={`flex-1 min-w-0 min-h-0 flex flex-col overflow-hidden ${
            !isInsideWindowFrame ? "rounded-tl-[8px]" : ""
          }`}
        >
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={section}
              initial={!animateControls ? false : { opacity: 0, y: 52 }}
              animate={{ opacity: 1, y: 0 }}
              exit={
                !animateControls
                  ? undefined
                  : {
                      opacity: 0,
                      y: -10,
                      transition: { duration: 0.11, ease: TASK_MANAGER_EXIT_EASE },
                    }
              }
              transition={
                !animateControls ? { duration: 0 } : { duration: 0.34, ease: TASK_MANAGER_EASE }
              }
              className="flex-1 min-h-0 flex flex-col overflow-hidden"
            >
              {/* PROCESSES VIEW */}
              {section === "processes" && (
                <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
                  {/* Top Command Toolbar */}
                  <div className="px-4 sm:px-5 pt-3.5 pb-2.5 flex flex-wrap items-center justify-between gap-2 shrink-0">
                    <h1 className="text-[18px] font-semibold tracking-tight leading-none">
                      Processes
                    </h1>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setIsRunModalOpen(true)}
                        className="h-[30px] px-2.5 rounded-[6px] inline-flex items-center gap-1.5 text-[12.5px] font-medium hover:bg-black/[0.06] dark:hover:bg-white/[0.08] active:scale-[0.98] transition-all cursor-pointer border-none bg-transparent"
                      >
                        <PlusSquare className="w-4 h-4 shrink-0" />
                        <span>Run new task</span>
                      </button>

                      <button
                        type="button"
                        disabled={!selectedProcess}
                        onClick={() => handleEndSelectedTask()}
                        className={`h-[30px] px-2.5 rounded-[6px] inline-flex items-center gap-1.5 text-[12.5px] font-medium transition-all border-none bg-transparent ${
                          selectedProcess
                            ? "hover:bg-black/[0.06] dark:hover:bg-white/[0.08] cursor-pointer text-[#111827] dark:text-white"
                            : "opacity-40 cursor-not-allowed"
                        }`}
                      >
                        <OctagonX className="w-4 h-4 shrink-0" />
                        <span>End task</span>
                      </button>

                      <button
                        type="button"
                        disabled={!selectedProcess}
                        onClick={() => handleToggleEfficiency()}
                        className={`h-[30px] px-2.5 rounded-[6px] inline-flex items-center gap-1.5 text-[12.5px] font-medium transition-all border-none ${
                          !selectedProcess
                            ? "opacity-40 cursor-not-allowed bg-transparent"
                            : selectedProcess.status === "efficiency"
                              ? "bg-[#107c10]/15 text-[#107c10] dark:bg-[#6ccb5f]/20 dark:text-[#6ccb5f] cursor-pointer"
                              : "bg-transparent hover:bg-black/[0.06] dark:hover:bg-white/[0.08] cursor-pointer"
                        }`}
                      >
                        <Leaf className="w-4 h-4 shrink-0" />
                        <span>Efficiency mode</span>
                      </button>

                      <div className="relative">
                        <button
                          ref={viewBtnRef}
                          type="button"
                          onClick={() => setIsViewMenuOpen((v) => !v)}
                          className="h-[30px] px-2.5 rounded-[6px] inline-flex items-center gap-1 text-[12.5px] font-medium hover:bg-black/[0.06] dark:hover:bg-white/[0.08] transition-all cursor-pointer border-none bg-transparent"
                        >
                          <span>View</span>
                          <ChevronDown className="w-3.5 h-3.5 opacity-75" />
                        </button>

                        <AnimatePresence>
                          {isViewMenuOpen && (
                            <div
                              ref={viewMenuRef}
                              data-windows-context-menu="true"
                              className="fluent-context-menu-wrapper absolute right-0 top-[34px] z-[60] w-[216px]"
                            >
                              <motion.div
                                role="menu"
                                aria-label="Process view options"
                                {...(!animateContextualMenus
                                  ? {
                                      initial: { opacity: 1 },
                                      animate: { opacity: 1 },
                                      exit: { opacity: 0, transition: { duration: 0 } },
                                    }
                                  : contextMenuMotionProps)}
                                style={flyoutPanelStyle as Record<string, string>}
                                className={`${flyoutPanelClassName} p-1 text-[12.5px]`}
                              >
                                <button
                                  type="button"
                                  role="menuitem"
                                  onClick={() => {
                                    setExpandedProcessIds(
                                      new Set(
                                        snapshot.processes
                                          .filter((p) => p.subProcesses.length > 0)
                                          .map((p) => p.id),
                                      ),
                                    );
                                    setIsViewMenuOpen(false);
                                  }}
                                  className="w-full h-8 px-2.5 rounded-[5px] flex items-center gap-2.5 hover:bg-black/[0.06] dark:hover:bg-white/[0.08] cursor-pointer border-none bg-transparent text-left text-[#111827] dark:text-white"
                                >
                                  <ListTree className="w-[18px] h-[18px] shrink-0 text-[#111827] dark:text-white" />
                                  <span>Expand all</span>
                                </button>
                                <button
                                  type="button"
                                  role="menuitem"
                                  onClick={() => {
                                    setExpandedProcessIds(new Set());
                                    setIsViewMenuOpen(false);
                                  }}
                                  className="w-full h-8 px-2.5 rounded-[5px] flex items-center gap-2.5 hover:bg-black/[0.06] dark:hover:bg-white/[0.08] cursor-pointer border-none bg-transparent text-left text-[#111827] dark:text-white"
                                >
                                  <Layers className="w-[18px] h-[18px] shrink-0 text-[#111827] dark:text-white" />
                                  <span>Collapse all</span>
                                </button>
                                <div className="h-[1px] my-1 bg-black/10 dark:bg-white/10" />
                                <button
                                  type="button"
                                  role="menuitemcheckbox"
                                  aria-checked={groupByType}
                                  onClick={() => setGroupByType((v) => !v)}
                                  className="w-full h-8 px-2.5 rounded-[5px] flex items-center justify-between gap-2 hover:bg-black/[0.06] dark:hover:bg-white/[0.08] cursor-pointer border-none bg-transparent text-left text-[#111827] dark:text-white"
                                >
                                  <span>Group by type</span>
                                  {groupByType && (
                                    <Check className="w-4 h-4 shrink-0 text-[#005fb8] dark:text-[#4cc2ff] winui-classic-check" />
                                  )}
                                </button>
                                <button
                                  type="button"
                                  role="menuitemcheckbox"
                                  aria-checked={snapshot.prefs.showHeatMap}
                                  onClick={() =>
                                    taskManagerStore.updatePrefs({
                                      showHeatMap: !snapshot.prefs.showHeatMap,
                                    })
                                  }
                                  className="w-full h-8 px-2.5 rounded-[5px] flex items-center justify-between gap-2 hover:bg-black/[0.06] dark:hover:bg-white/[0.08] cursor-pointer border-none bg-transparent text-left text-[#111827] dark:text-white"
                                >
                                  <span>Show heat map</span>
                                  {snapshot.prefs.showHeatMap && (
                                    <Check className="w-4 h-4 shrink-0 text-[#005fb8] dark:text-[#4cc2ff] winui-classic-check" />
                                  )}
                                </button>
                              </motion.div>
                            </div>
                          )}
                        </AnimatePresence>
                      </div>
                    </div>
                  </div>

                  {/* Windows 11 Processes Data Grid */}
                  <div className="flex-1 min-h-0 overflow-auto sidebar-scroller px-2 sm:px-4 pb-3">
                    <div role="table" aria-label="Running processes" className="min-w-[610px]">
                      {/* Sticky Header with Aggregate Percentages */}
                      <div
                        role="rowgroup"
                        className={`sticky top-0 z-10 grid grid-cols-[minmax(190px,1.9fr)_76px_76px_96px_84px_88px] items-end border-b border-black/[0.08] dark:border-white/[0.09] backdrop-blur-md ${
                          isLight ? "bg-[#f6f6f8]/90" : "bg-[#22252b]/90"
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => handleSortClick("name")}
                          className="h-[48px] px-3 flex flex-col justify-end pb-1.5 text-left hover:bg-black/[0.04] dark:hover:bg-white/[0.06] border-none bg-transparent cursor-pointer"
                        >
                          <span className="text-[10px] opacity-60 leading-none mb-0.5">
                            {sortKey === "name" ? (sortAsc ? "⌃" : "⌄") : ""}
                          </span>
                          <span className="text-[12px] font-medium opacity-80">Name</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleSortClick("status")}
                          className="h-[48px] px-2 flex flex-col justify-end pb-1.5 text-left border-l border-black/[0.06] dark:border-white/[0.07] hover:bg-black/[0.04] dark:hover:bg-white/[0.06] bg-transparent cursor-pointer"
                        >
                          <span className="text-[12px] font-medium opacity-80">Status</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleSortClick("cpu")}
                          className="h-[48px] px-2.5 flex flex-col items-end justify-end pb-1.5 border-l border-black/[0.06] dark:border-white/[0.07] hover:bg-black/[0.04] dark:hover:bg-white/[0.06] bg-transparent cursor-pointer"
                        >
                          <span className="text-[15px] font-normal tabular-nums leading-tight">
                            {snapshot.totals.cpuPercent}%
                          </span>
                          <span className="text-[11px] opacity-70 leading-tight">CPU</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleSortClick("memory")}
                          className="h-[48px] px-2.5 flex flex-col items-end justify-end pb-1.5 border-l border-black/[0.06] dark:border-white/[0.07] hover:bg-black/[0.04] dark:hover:bg-white/[0.06] bg-transparent cursor-pointer"
                        >
                          <span className="text-[15px] font-normal tabular-nums leading-tight">
                            {snapshot.totals.memoryPercent}%
                          </span>
                          <span className="text-[11px] opacity-70 leading-tight">Memory</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleSortClick("disk")}
                          className="h-[48px] px-2.5 flex flex-col items-end justify-end pb-1.5 border-l border-black/[0.06] dark:border-white/[0.07] hover:bg-black/[0.04] dark:hover:bg-white/[0.06] bg-transparent cursor-pointer"
                        >
                          <span className="text-[15px] font-normal tabular-nums leading-tight">
                            {snapshot.totals.diskPercent}%
                          </span>
                          <span className="text-[11px] opacity-70 leading-tight">Disk</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleSortClick("network")}
                          className="h-[48px] px-2.5 flex flex-col items-end justify-end pb-1.5 border-l border-black/[0.06] dark:border-white/[0.07] hover:bg-black/[0.04] dark:hover:bg-white/[0.06] bg-transparent cursor-pointer"
                        >
                          <span className="text-[15px] font-normal tabular-nums leading-tight">
                            {snapshot.totals.networkPercent}%
                          </span>
                          <span className="text-[11px] opacity-70 leading-tight">Network</span>
                        </button>
                      </div>

                      {/* Process Rows */}
                      {groupByType ? (
                        <>
                          <div className="px-3 py-2 text-[13px] font-semibold tracking-tight">
                            Apps ({appProcesses.length})
                          </div>
                          {appProcesses.length === 0 ? (
                            <div className="px-8 py-3 text-[12px] opacity-60">
                              No matching open application windows.
                            </div>
                          ) : (
                            appProcesses.map(renderProcessRow)
                          )}

                          <div className="px-3 pt-4 pb-2 text-[13px] font-semibold tracking-tight">
                            Background processes ({bgProcesses.length})
                          </div>
                          {bgProcesses.map(renderProcessRow)}
                        </>
                      ) : (
                        flatProcesses.map(renderProcessRow)
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* PERFORMANCE VIEW */}
              {section === "performance" && (
                <div className="flex-1 min-h-0 flex flex-col md:flex-row overflow-hidden">
                  {/* Left Performance Device Cards */}
                  <div className="w-full md:w-[228px] shrink-0 border-b md:border-b-0 md:border-r border-black/[0.06] dark:border-white/[0.07] p-2.5 flex md:flex-col gap-1.5 overflow-x-auto md:overflow-y-auto sidebar-scroller">
                    {(Object.keys(perfMeta) as PerfDeviceId[]).map((id) => {
                      const meta = perfMeta[id];
                      const active = perfDevice === id;
                      const lastVal = meta.values[meta.values.length - 1] ?? 0;
                      return (
                        <button
                          key={id}
                          type="button"
                          onClick={() => setPerfDevice(id)}
                          className={`min-w-[140px] md:w-full p-2.5 rounded-[7px] flex items-center gap-2.5 text-left transition-colors cursor-pointer border-none ${
                            active
                              ? isLight
                                ? "bg-black/[0.06]"
                                : "bg-white/[0.12]"
                              : "bg-transparent hover:bg-black/[0.04] dark:hover:bg-white/[0.06]"
                          }`}
                        >
                          <div className="w-[56px] h-[36px] rounded-[4px] border border-black/[0.1] dark:border-white/[0.12] overflow-hidden shrink-0 bg-white/60 dark:bg-black/25">
                            <SparklineChart
                              values={meta.values.slice(-24)}
                              stroke={meta.stroke}
                              fill={meta.fill}
                              height={36}
                              showGrid={false}
                            />
                          </div>
                          <div className="min-w-0">
                            <div className="text-[12.5px] font-semibold leading-tight truncate">
                              {meta.title}
                            </div>
                            <div className="text-[11px] opacity-70 tabular-nums mt-0.5 truncate">
                              {Math.round(lastVal)}%
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Right Detailed Live Graph & Specs */}
                  <div className="flex-1 min-w-0 overflow-y-auto sidebar-scroller p-4 sm:p-6 space-y-4">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <div>
                        <h1 className="text-[20px] font-semibold tracking-tight">
                          {activePerf.title}
                        </h1>
                        <p className="text-[12.5px] opacity-70">{activePerf.subtitle}</p>
                      </div>
                      <div className="text-[13px] font-medium tabular-nums opacity-85">
                        {activePerf.primaryStat}
                      </div>
                    </div>

                    <div className={`${cardSurfaceClass} p-3 h-[215px] flex flex-col`}>
                      <div className="flex items-center justify-between text-[11px] opacity-60 pb-1.5">
                        <span>% Utilization</span>
                        <span>100%</span>
                      </div>
                      <div className="flex-1 min-h-0 rounded-[5px] border border-black/[0.08] dark:border-white/[0.1] overflow-hidden bg-white/55 dark:bg-black/25">
                        <SparklineChart
                          values={activePerf.values}
                          stroke={activePerf.stroke}
                          fill={activePerf.fill}
                        />
                      </div>
                      <div className="flex items-center justify-between text-[11px] opacity-60 pt-1.5">
                        <span>60 seconds</span>
                        <span>0</span>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      {activePerf.stats.map((st) => (
                        <div key={st.label} className={`${cardSurfaceClass} p-3`}>
                          <div className="text-[11px] opacity-65">{st.label}</div>
                          <div className="text-[16px] font-semibold tabular-nums mt-0.5">
                            {st.value}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* APP HISTORY VIEW */}
              {section === "app-history" && (
                <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
                  <div className="px-4 sm:px-5 pt-3.5 pb-2.5 flex flex-wrap items-center justify-between gap-2 shrink-0">
                    <div>
                      <h1 className="text-[18px] font-semibold tracking-tight">App history</h1>
                      <p className="text-[12px] opacity-65">
                        Cumulative resource utilization across Sodium sessions
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        taskManagerStore.clearAppHistory();
                        showAppToast("Cleared application usage history", {
                          appName: "Task Manager",
                        });
                      }}
                      className="h-[30px] px-3 rounded-[6px] inline-flex items-center gap-1.5 text-[12.5px] font-medium hover:bg-black/[0.06] dark:hover:bg-white/[0.08] cursor-pointer border-none bg-transparent text-[#005fb8] dark:text-[#4cc2ff]"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete usage history</span>
                    </button>
                  </div>

                  <div className="flex-1 overflow-auto sidebar-scroller px-3 sm:px-5 pb-4">
                    <div className={`${cardSurfaceClass} overflow-hidden min-w-[540px]`}>
                      <div className="grid grid-cols-[1.5fr_110px_110px_110px_110px] px-4 py-2.5 text-[12px] font-medium opacity-75 border-b border-black/[0.06] dark:border-white/[0.07]">
                        <div>Name</div>
                        <div className="text-right">CPU time</div>
                        <div className="text-right">Network</div>
                        <div className="text-right">Tile updates</div>
                        <div className="text-right">Storage</div>
                      </div>
                      <div className="divide-y divide-black/[0.05] dark:divide-white/[0.06]">
                        {filteredAppHistory.map((item) => (
                          <div
                            key={item.id}
                            className="grid grid-cols-[1.5fr_110px_110px_110px_110px] items-center px-4 py-2.5 text-[12.5px] hover:bg-black/[0.03] dark:hover:bg-white/[0.05]"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <StartMenuRouteIcon
                                route={item.route}
                                className="w-[18px] h-[18px]"
                              />
                              <span className="truncate font-medium">{item.name}</span>
                            </div>
                            <div className="text-right tabular-nums">
                              {formatCpuTime(item.cpuSeconds)}
                            </div>
                            <div className="text-right tabular-nums">
                              {item.networkMb.toFixed(1)} MB
                            </div>
                            <div className="text-right tabular-nums">
                              {item.tileMb.toFixed(1)} MB
                            </div>
                            <div className="text-right tabular-nums">
                              {item.storageMb.toFixed(1)} MB
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* STARTUP APPS VIEW */}
              {section === "startup" && (
                <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
                  <div className="px-4 sm:px-5 pt-3.5 pb-2.5 flex flex-wrap items-center justify-between gap-2 shrink-0">
                    <h1 className="text-[18px] font-semibold tracking-tight">Startup apps</h1>
                    <button
                      type="button"
                      disabled={!selectedStartup}
                      onClick={() => {
                        if (!selectedStartup) return;
                        taskManagerStore.toggleStartupApp(selectedStartup.id);
                        showAppToast(
                          `${selectedStartup.status === "Enabled" ? "Disabled" : "Enabled"} ${selectedStartup.name} at startup`,
                          { appName: "Task Manager" },
                        );
                      }}
                      className={`h-[30px] px-3 rounded-[6px] inline-flex items-center gap-1.5 text-[12.5px] font-medium border-none bg-transparent ${
                        selectedStartup
                          ? "hover:bg-black/[0.06] dark:hover:bg-white/[0.08] cursor-pointer"
                          : "opacity-40 cursor-not-allowed"
                      }`}
                    >
                      <Gauge className="w-4 h-4" />
                      <span>{selectedStartup?.status === "Enabled" ? "Disable" : "Enable"}</span>
                    </button>
                  </div>

                  <div className="flex-1 overflow-auto sidebar-scroller px-3 sm:px-5 pb-4">
                    <div className={`${cardSurfaceClass} overflow-hidden min-w-[540px]`}>
                      <div className="grid grid-cols-[1.6fr_1.2fr_96px_120px] px-4 py-2.5 text-[12px] font-medium opacity-75 border-b border-black/[0.06] dark:border-white/[0.07]">
                        <div>Name</div>
                        <div>Publisher</div>
                        <div>Status</div>
                        <div className="text-right">Startup impact</div>
                      </div>
                      <div className="divide-y divide-black/[0.05] dark:divide-white/[0.06]">
                        {filteredStartupApps.map((item) => {
                          const active = selectedStartupId === item.id;
                          return (
                            <div
                              key={item.id}
                              role="row"
                              aria-selected={active}
                              onClick={() => setSelectedStartupId(item.id)}
                              onDoubleClick={() => taskManagerStore.toggleStartupApp(item.id)}
                              className={`grid grid-cols-[1.6fr_1.2fr_96px_120px] items-center px-4 py-2.5 text-[12.5px] cursor-pointer transition-colors ${
                                active
                                  ? "bg-[#0067b8]/[0.14] dark:bg-[#4cc2ff]/[0.18]"
                                  : "hover:bg-black/[0.03] dark:hover:bg-white/[0.05]"
                              }`}
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                {item.route ? (
                                  <StartMenuRouteIcon
                                    route={item.route}
                                    className="w-[18px] h-[18px]"
                                  />
                                ) : (
                                  <AppWindow className="w-4 h-4 text-[#0067b8] dark:text-[#4cc2ff]" />
                                )}
                                <span className="truncate font-medium">{item.name}</span>
                              </div>
                              <div className="truncate opacity-75">{item.publisher}</div>
                              <div>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    taskManagerStore.toggleStartupApp(item.id);
                                  }}
                                  className={`px-2 py-0.5 rounded-[4px] text-[11.5px] font-medium border-none cursor-pointer ${
                                    item.status === "Enabled"
                                      ? "bg-[#107c10]/15 text-[#107c10] dark:bg-[#6ccb5f]/20 dark:text-[#6ccb5f]"
                                      : "bg-black/[0.07] text-black/65 dark:bg-white/[0.1] dark:text-white/65"
                                  }`}
                                >
                                  {item.status}
                                </button>
                              </div>
                              <div className="text-right text-[12px] opacity-80">{item.impact}</div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* USERS VIEW */}
              {section === "users" && (
                <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
                  <div className="px-4 sm:px-5 pt-3.5 pb-2.5 flex items-center justify-between gap-2 shrink-0">
                    <h1 className="text-[18px] font-semibold tracking-tight">Users</h1>
                    <button
                      type="button"
                      onClick={() => navigate("/project-odion", { appSection: "accounts" })}
                      className="h-[30px] px-3 rounded-[6px] inline-flex items-center gap-1.5 text-[12px] font-medium hover:bg-black/[0.06] dark:hover:bg-white/[0.08] cursor-pointer border-none bg-transparent text-[#005fb8] dark:text-[#4cc2ff]"
                    >
                      <UserCheck className="w-3.5 h-3.5" />
                      <span>Manage account</span>
                    </button>
                  </div>

                  <div className="flex-1 overflow-auto sidebar-scroller px-3 sm:px-5 pb-4">
                    <div className={`${cardSurfaceClass} overflow-hidden min-w-[560px]`}>
                      <div className="grid grid-cols-[1.6fr_92px_80px_100px_84px_84px] px-4 py-2.5 text-[12px] font-medium opacity-75 border-b border-black/[0.06] dark:border-white/[0.07]">
                        <div>User</div>
                        <div>Status</div>
                        <div className="text-right">CPU</div>
                        <div className="text-right">Memory</div>
                        <div className="text-right">Disk</div>
                        <div className="text-right">Network</div>
                      </div>
                      <div
                        onClick={() => setUserExpanded((v) => !v)}
                        className="grid grid-cols-[1.6fr_92px_80px_100px_84px_84px] items-center px-4 py-2.5 text-[12.5px] font-medium hover:bg-black/[0.03] dark:hover:bg-white/[0.05] cursor-pointer border-b border-black/[0.05] dark:border-white/[0.06]"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          {userExpanded ? (
                            <ChevronDown className="w-3.5 h-3.5 shrink-0" />
                          ) : (
                            <ChevronRight className="w-3.5 h-3.5 shrink-0" />
                          )}
                          {accountProfile.avatarUrl ? (
                            <img
                              src={accountProfile.avatarUrl}
                              alt={accountProfile.displayName}
                              className="w-5 h-5 rounded-full object-cover shrink-0"
                            />
                          ) : (
                            <Users className="w-4 h-4 shrink-0" />
                          )}
                          <span className="truncate">{accountProfile.displayName}</span>
                        </div>
                        <div className="text-[12px] text-[#107c10] dark:text-[#6ccb5f]">Active</div>
                        <div className="text-right tabular-nums">{snapshot.totals.cpuPercent}%</div>
                        <div className="text-right tabular-nums">
                          {(snapshot.totals.memoryUsedGb * 1024).toFixed(0)} MB
                        </div>
                        <div className="text-right tabular-nums">
                          {snapshot.totals.diskPercent}%
                        </div>
                        <div className="text-right tabular-nums">
                          {snapshot.totals.networkPercent}%
                        </div>
                      </div>
                      {userExpanded &&
                        appProcesses.map((proc) => (
                          <div
                            key={`user-${proc.id}`}
                            className="grid grid-cols-[1.6fr_92px_80px_100px_84px_84px] items-center pl-10 pr-4 py-2 text-[12px] opacity-85 border-b border-black/[0.03] dark:border-white/[0.04]"
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              {proc.route && (
                                <StartMenuRouteIcon route={proc.route} className="w-4 h-4" />
                              )}
                              <span className="truncate">{proc.name}</span>
                            </div>
                            <div className="text-[11px] opacity-70 capitalize">{proc.status}</div>
                            <div className="text-right tabular-nums">{proc.cpu.toFixed(1)}%</div>
                            <div className="text-right tabular-nums">
                              {proc.memoryMb.toFixed(1)} MB
                            </div>
                            <div className="text-right tabular-nums">
                              {proc.diskMbps.toFixed(1)} MB/s
                            </div>
                            <div className="text-right tabular-nums">
                              {proc.networkMbps.toFixed(1)} Mbps
                            </div>
                          </div>
                        ))}
                    </div>
                  </div>
                </div>
              )}

              {/* DETAILS VIEW */}
              {section === "details" && (
                <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
                  <div className="px-4 sm:px-5 pt-3.5 pb-2.5 flex items-center justify-between gap-2 shrink-0">
                    <h1 className="text-[18px] font-semibold tracking-tight">Details</h1>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={!selectedProcess}
                        onClick={() => handleEndSelectedTask()}
                        className={`h-[30px] px-2.5 rounded-[6px] inline-flex items-center gap-1.5 text-[12.5px] font-medium border-none bg-transparent ${
                          selectedProcess
                            ? "hover:bg-black/[0.06] dark:hover:bg-white/[0.08] cursor-pointer"
                            : "opacity-40 cursor-not-allowed"
                        }`}
                      >
                        <OctagonX className="w-4 h-4" />
                        <span>End task</span>
                      </button>
                      <button
                        type="button"
                        disabled={!selectedProcess}
                        onClick={() => handleToggleEfficiency()}
                        className={`h-[30px] px-2.5 rounded-[6px] inline-flex items-center gap-1.5 text-[12.5px] font-medium border-none bg-transparent ${
                          selectedProcess
                            ? "hover:bg-black/[0.06] dark:hover:bg-white/[0.08] cursor-pointer"
                            : "opacity-40 cursor-not-allowed"
                        }`}
                      >
                        <Leaf className="w-4 h-4" />
                        <span>Efficiency mode</span>
                      </button>
                    </div>
                  </div>

                  <div className="flex-1 overflow-auto sidebar-scroller px-3 sm:px-5 pb-4">
                    <div className={`${cardSurfaceClass} overflow-hidden min-w-[640px]`}>
                      <div className="grid grid-cols-[1.4fr_72px_96px_120px_70px_96px_1.3fr] px-4 py-2.5 text-[12px] font-medium opacity-75 border-b border-black/[0.06] dark:border-white/[0.07]">
                        <div>Name</div>
                        <div className="text-right">PID</div>
                        <div className="pl-3">Status</div>
                        <div>User name</div>
                        <div className="text-right">CPU</div>
                        <div className="text-right">Memory</div>
                        <div className="pl-4">Description</div>
                      </div>
                      <div className="divide-y divide-black/[0.04] dark:divide-white/[0.05]">
                        {flatProcesses.map((proc) => {
                          const active = selectedProcessId === proc.id;
                          return (
                            <div
                              key={`det-${proc.id}`}
                              onClick={() => setSelectedProcessId(proc.id)}
                              className={`grid grid-cols-[1.4fr_72px_96px_120px_70px_96px_1.3fr] items-center px-4 py-2 text-[12px] cursor-pointer transition-colors ${
                                active
                                  ? "bg-[#0067b8]/[0.14] dark:bg-[#4cc2ff]/[0.18]"
                                  : "hover:bg-black/[0.03] dark:hover:bg-white/[0.05]"
                              }`}
                            >
                              <div className="truncate font-medium">
                                {proc.name.toLowerCase().replace(/\s+/g, "")}.exe
                              </div>
                              <div className="text-right tabular-nums opacity-80">{proc.pid}</div>
                              <div className="pl-3 capitalize">{proc.status}</div>
                              <div className="truncate opacity-80">
                                {accountProfile.displayName}
                              </div>
                              <div className="text-right tabular-nums">
                                {Math.round(proc.cpu).toString().padStart(2, "0")}
                              </div>
                              <div className="text-right tabular-nums">
                                {Math.round(proc.memoryMb * 1024).toLocaleString()} K
                              </div>
                              <div className="pl-4 truncate opacity-75">{proc.description}</div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* SERVICES VIEW */}
              {section === "services" && (
                <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
                  <div className="px-4 sm:px-5 pt-3.5 pb-2.5 flex flex-wrap items-center justify-between gap-2 shrink-0">
                    <h1 className="text-[18px] font-semibold tracking-tight">Services</h1>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={!selectedService || selectedService.status === "Running"}
                        onClick={() => {
                          if (!selectedService) return;
                          taskManagerStore.setServiceStatus(selectedService.name, "start");
                          showAppToast(`Started service ${selectedService.name}`, {
                            appName: "Task Manager",
                          });
                        }}
                        className={`h-[30px] px-2.5 rounded-[6px] inline-flex items-center gap-1.5 text-[12.5px] font-medium border-none bg-transparent ${
                          selectedService && selectedService.status !== "Running"
                            ? "hover:bg-black/[0.06] dark:hover:bg-white/[0.08] cursor-pointer"
                            : "opacity-40 cursor-not-allowed"
                        }`}
                      >
                        <Play className="w-3.5 h-3.5" />
                        <span>Start</span>
                      </button>
                      <button
                        type="button"
                        disabled={!selectedService || selectedService.status === "Stopped"}
                        onClick={() => {
                          if (!selectedService) return;
                          taskManagerStore.setServiceStatus(selectedService.name, "stop");
                          showAppToast(`Stopped service ${selectedService.name}`, {
                            appName: "Task Manager",
                          });
                        }}
                        className={`h-[30px] px-2.5 rounded-[6px] inline-flex items-center gap-1.5 text-[12.5px] font-medium border-none bg-transparent ${
                          selectedService && selectedService.status !== "Stopped"
                            ? "hover:bg-black/[0.06] dark:hover:bg-white/[0.08] cursor-pointer"
                            : "opacity-40 cursor-not-allowed"
                        }`}
                      >
                        <Square className="w-3.5 h-3.5" />
                        <span>Stop</span>
                      </button>
                      <button
                        type="button"
                        disabled={!selectedService}
                        onClick={() => {
                          if (!selectedService) return;
                          taskManagerStore.setServiceStatus(selectedService.name, "restart");
                          showAppToast(`Restarted service ${selectedService.name}`, {
                            appName: "Task Manager",
                          });
                        }}
                        className={`h-[30px] px-2.5 rounded-[6px] inline-flex items-center gap-1.5 text-[12.5px] font-medium border-none bg-transparent ${
                          selectedService
                            ? "hover:bg-black/[0.06] dark:hover:bg-white/[0.08] cursor-pointer"
                            : "opacity-40 cursor-not-allowed"
                        }`}
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Restart</span>
                      </button>
                    </div>
                  </div>

                  <div className="flex-1 overflow-auto sidebar-scroller px-3 sm:px-5 pb-4">
                    <div className={`${cardSurfaceClass} overflow-hidden min-w-[580px]`}>
                      <div className="grid grid-cols-[1.2fr_72px_1.8fr_96px_110px] px-4 py-2.5 text-[12px] font-medium opacity-75 border-b border-black/[0.06] dark:border-white/[0.07]">
                        <div>Name</div>
                        <div className="text-right">PID</div>
                        <div className="pl-4">Description</div>
                        <div>Status</div>
                        <div>Group</div>
                      </div>
                      <div className="divide-y divide-black/[0.04] dark:divide-white/[0.05]">
                        {filteredServices.map((svc) => {
                          const active = selectedServiceName === svc.name;
                          return (
                            <div
                              key={svc.name}
                              role="row"
                              aria-selected={active}
                              onClick={() => setSelectedServiceName(svc.name)}
                              className={`grid grid-cols-[1.2fr_72px_1.8fr_96px_110px] items-center px-4 py-2.5 text-[12.5px] cursor-pointer transition-colors ${
                                active
                                  ? "bg-[#0067b8]/[0.14] dark:bg-[#4cc2ff]/[0.18]"
                                  : "hover:bg-black/[0.03] dark:hover:bg-white/[0.05]"
                              }`}
                            >
                              <div className="flex items-center gap-2 min-w-0 font-medium">
                                <Server className="w-3.5 h-3.5 opacity-70 shrink-0" />
                                <span className="truncate">{svc.name}</span>
                              </div>
                              <div className="text-right tabular-nums opacity-75">
                                {svc.pid ?? ""}
                              </div>
                              <div className="pl-4 truncate opacity-80">{svc.description}</div>
                              <div>
                                <span
                                  className={`text-[12px] font-medium ${
                                    svc.status === "Running"
                                      ? "text-[#107c10] dark:text-[#6ccb5f]"
                                      : "text-black/55 dark:text-white/55"
                                  }`}
                                >
                                  {svc.status}
                                </span>
                              </div>
                              <div className="truncate opacity-75">{svc.group}</div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* SETTINGS VIEW (Matches Feedback Hub Settings Layout) */}
              {section === "settings" && (
                <div className="flex-1 min-h-0 overflow-y-auto sidebar-scroller p-4 sm:p-8">
                  <div className="max-w-[660px] space-y-7">
                    <h1 className="text-[26px] sm:text-[28px] font-semibold tracking-tight">
                      Settings
                    </h1>

                    {/* Real time update speed (Radio group matching Feedback General theme) */}
                    <section className="space-y-3">
                      <div className="space-y-0.5">
                        <h2 className="text-[16px] font-semibold">Real time update speed</h2>
                        <p className="text-[12.5px] opacity-65">
                          Controls how frequently CPU, memory, disk, and network telemetry
                          refreshes.
                        </p>
                      </div>

                      <div
                        role="radiogroup"
                        aria-label="Real time update speed"
                        className="space-y-2.5 pt-1"
                      >
                        {(
                          [
                            { value: "high", label: "High" },
                            { value: "normal", label: "Normal" },
                            { value: "low", label: "Low" },
                            { value: "paused", label: "Paused" },
                          ] as const
                        ).map((opt) => {
                          const selected = snapshot.prefs.updateSpeed === opt.value;
                          return (
                            <button
                              key={opt.value}
                              type="button"
                              role="radio"
                              aria-checked={selected}
                              onClick={() =>
                                taskManagerStore.updatePrefs({
                                  updateSpeed: opt.value as UpdateSpeedMode,
                                })
                              }
                              className="flex items-center gap-3 bg-transparent border-none p-0 cursor-pointer text-left"
                            >
                              <span
                                className={`w-[18px] h-[18px] rounded-full border-[1.5px] flex items-center justify-center transition-colors shrink-0 ${
                                  selected
                                    ? "border-[#0067b8] bg-[#0067b8] dark:border-[#4cc2ff] dark:bg-[#4cc2ff]"
                                    : "border-black/45 dark:border-white/45 bg-transparent"
                                }`}
                              >
                                {selected && (
                                  <span className="w-[8px] h-[8px] rounded-full bg-white dark:bg-[#0b1220]" />
                                )}
                              </span>
                              <span className="text-[13.5px] font-normal">{opt.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    </section>

                    {/* Default start page & display options (Matching Feedback Advanced options) */}
                    <section className="border-t border-black/[0.08] dark:border-white/[0.08] pt-6 space-y-3.5">
                      <h2 className="text-[16px] font-semibold">
                        Default start page &amp; options
                      </h2>

                      <div className="flex flex-wrap items-center justify-between gap-3 pt-0.5">
                        <div>
                          <div className="text-[13px] font-medium">Default start page</div>
                          <div className="text-[12px] opacity-65">
                            Section opened automatically when Task Manager launches
                          </div>
                        </div>
                        <WinUISelect
                          aria-label="Default start page"
                          value={snapshot.prefs.defaultSection}
                          onChange={(e) =>
                            taskManagerStore.updatePrefs({
                              defaultSection: e.target.value as Exclude<
                                TaskManagerSection,
                                "settings"
                              >,
                            })
                          }
                          className="h-[32px] px-2.5 rounded-[5px] text-[12.5px]"
                        >
                          <option value="processes">Processes</option>
                          <option value="performance">Performance</option>
                          <option value="app-history">App history</option>
                          <option value="startup">Startup apps</option>
                          <option value="users">Users</option>
                          <option value="details">Details</option>
                          <option value="services">Services</option>
                        </WinUISelect>
                      </div>

                      <div className="space-y-3 pt-1">
                        <button
                          type="button"
                          role="checkbox"
                          aria-checked={snapshot.prefs.showHeatMap}
                          onClick={() =>
                            taskManagerStore.updatePrefs({
                              showHeatMap: !snapshot.prefs.showHeatMap,
                            })
                          }
                          className="flex items-start gap-2.5 bg-transparent border-none p-0 cursor-pointer text-left"
                        >
                          <span
                            className={`mt-0.5 w-[18px] h-[18px] rounded-[4px] border-[1.5px] flex items-center justify-center shrink-0 transition-colors ${
                              snapshot.prefs.showHeatMap
                                ? "bg-[#0067b8] border-[#0067b8] text-white dark:bg-[#4cc2ff] dark:border-[#4cc2ff] dark:text-[#0b1220]"
                                : "bg-transparent border-black/45 dark:border-white/45"
                            }`}
                          >
                            {snapshot.prefs.showHeatMap && (
                              <Check className="w-3.5 h-3.5 stroke-[2.6]" />
                            )}
                          </span>
                          <span className="text-[13px] leading-snug">
                            Show heat map highlighting across CPU, Memory, Disk, and Network columns
                          </span>
                        </button>

                        <button
                          type="button"
                          role="checkbox"
                          aria-checked={snapshot.prefs.alwaysShowSubProcesses}
                          onClick={() =>
                            taskManagerStore.updatePrefs({
                              alwaysShowSubProcesses: !snapshot.prefs.alwaysShowSubProcesses,
                            })
                          }
                          className="flex items-start gap-2.5 bg-transparent border-none p-0 cursor-pointer text-left"
                        >
                          <span
                            className={`mt-0.5 w-[18px] h-[18px] rounded-[4px] border-[1.5px] flex items-center justify-center shrink-0 transition-colors ${
                              snapshot.prefs.alwaysShowSubProcesses
                                ? "bg-[#0067b8] border-[#0067b8] text-white dark:bg-[#4cc2ff] dark:border-[#4cc2ff] dark:text-[#0b1220]"
                                : "bg-transparent border-black/45 dark:border-white/45"
                            }`}
                          >
                            {snapshot.prefs.alwaysShowSubProcesses && (
                              <Check className="w-3.5 h-3.5 stroke-[2.6]" />
                            )}
                          </span>
                          <span className="text-[13px] leading-snug">
                            Expand sub-processes by default under grouped application rows
                          </span>
                        </button>
                      </div>
                    </section>

                    {/* Local data & telemetry (Matching Feedback Local data & diagnostics) */}
                    <section className="border-t border-black/[0.08] dark:border-white/[0.08] pt-6 space-y-3">
                      <h2 className="text-[15px] font-semibold">Local data &amp; telemetry</h2>
                      <p className="text-[12.5px] opacity-65 tabular-nums">
                        {snapshot.processes.length} process group(s) tracked ·{" "}
                        {snapshot.startupApps.length} startup item(s) · {snapshot.services.length}{" "}
                        service(s) active
                      </p>
                      <div className="flex flex-wrap items-center gap-2.5 pt-1">
                        <button
                          type="button"
                          onClick={() => {
                            taskManagerStore.clearAppHistory();
                            showAppToast("Cleared application usage history", {
                              appName: "Task Manager",
                            });
                          }}
                          className="px-3.5 h-[30px] rounded-[5px] border border-black/15 dark:border-white/15 bg-[#f9f9f9] dark:bg-[#343434] hover:bg-black/[0.04] dark:hover:bg-white/[0.08] text-[12px] font-medium cursor-pointer"
                        >
                          Clear app usage history
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            taskManagerStore.resetPrefs();
                            showAppToast("Task Manager settings restored to defaults", {
                              appName: "Task Manager",
                            });
                          }}
                          className="px-3.5 h-[30px] rounded-[5px] border border-black/15 dark:border-white/15 bg-[#f9f9f9] dark:bg-[#343434] hover:bg-black/[0.04] dark:hover:bg-white/[0.08] text-[12px] font-medium cursor-pointer"
                        >
                          Reset settings
                        </button>
                      </div>
                    </section>

                    {/* About (Matching Feedback About expandable card) */}
                    <section className="border-t border-black/[0.08] dark:border-white/[0.08] pt-6 space-y-2.5">
                      <h2 className="text-[16px] font-semibold">About</h2>

                      <div
                        className={`${cardSurfaceClass} overflow-hidden divide-y divide-black/[0.06] dark:divide-white/[0.07]`}
                      >
                        <button
                          type="button"
                          onClick={() => setAboutExpanded((v) => !v)}
                          className="w-full px-4 py-3.5 flex items-center justify-between gap-4 hover:bg-black/[0.03] dark:hover:bg-white/[0.04] cursor-pointer border-none bg-transparent text-left"
                        >
                          <div className="flex items-center gap-3.5 min-w-0">
                            <Info className="w-4 h-4 shrink-0" />
                            <div className="min-w-0">
                              <div className="text-[13.5px] font-medium">Task Manager</div>
                              <div className="text-[11.5px] opacity-65 tabular-nums">
                                Version: 27M2 · WinUI 3 System Telemetry
                              </div>
                            </div>
                          </div>
                          {aboutExpanded ? (
                            <ChevronUp className="w-4 h-4 shrink-0" />
                          ) : (
                            <ChevronDown className="w-4 h-4 shrink-0" />
                          )}
                        </button>

                        {aboutExpanded && (
                          <>
                            <button
                              type="button"
                              onClick={() => navigate("/project-odion")}
                              className="w-full px-11 py-3 flex items-center justify-between text-[13px] hover:bg-black/[0.03] dark:hover:bg-white/[0.04] cursor-pointer border-none bg-transparent text-left"
                            >
                              <span>Open Preferences</span>
                              <ExternalLink className="w-3.5 h-3.5 opacity-60 shrink-0" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                taskManagerStore.resetPrefs();
                                showAppToast("Task Manager settings restored to defaults", {
                                  appName: "Task Manager",
                                });
                              }}
                              className="w-full px-11 py-3 flex items-center justify-between text-[13px] hover:bg-black/[0.03] dark:hover:bg-white/[0.04] cursor-pointer border-none bg-transparent text-left"
                            >
                              <span>Restore default Task Manager preferences</span>
                              <RotateCcw className="w-3.5 h-3.5 opacity-60 shrink-0" />
                            </button>
                          </>
                        )}
                      </div>
                    </section>
                  </div>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      {/* Process Row Right-Click Context Menu */}
      {typeof document !== "undefined" &&
        createPortal(
          <AnimatePresence>
            {rowContextMenu && (
              <div
                ref={rowContextRef}
                data-windows-context-menu="true"
                style={{
                  position: "fixed",
                  left: Math.min(rowContextMenu.x, window.innerWidth - 220),
                  top: Math.min(rowContextMenu.y, window.innerHeight - 210),
                  zIndex: 99990,
                }}
                className="fluent-context-menu-wrapper w-[205px]"
              >
                <motion.div
                  role="menu"
                  aria-label={`${rowContextMenu.process.name} actions`}
                  {...(!animateContextualMenus
                    ? {
                        initial: { opacity: 1 },
                        animate: { opacity: 1 },
                        exit: { opacity: 0, transition: { duration: 0 } },
                      }
                    : contextMenuMotionProps)}
                  style={flyoutPanelStyle as Record<string, string>}
                  className={`${flyoutPanelClassName} fluent-context-menu p-1 text-[12.5px] text-[#111827] dark:text-white`}
                >
                  {rowContextMenu.process.category === "app" && (
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        taskManagerStore.focusTask(rowContextMenu.process.id);
                        setRowContextMenu(null);
                      }}
                      className="w-full h-8 px-2.5 rounded-[5px] flex items-center gap-2.5 hover:bg-black/[0.06] dark:hover:bg-white/[0.08] cursor-pointer border-none bg-transparent text-left"
                    >
                      <ExternalLink className="w-[18px] h-[18px] shrink-0 text-[#111827] dark:text-white" />
                      <span>Switch to</span>
                    </button>
                  )}
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      handleToggleEfficiency(rowContextMenu.process.id);
                      setRowContextMenu(null);
                    }}
                    className="w-full h-8 px-2.5 rounded-[5px] flex items-center gap-2.5 hover:bg-black/[0.06] dark:hover:bg-white/[0.08] cursor-pointer border-none bg-transparent text-left"
                  >
                    <Leaf className="w-[18px] h-[18px] shrink-0 text-[#111827] dark:text-white" />
                    <span>Efficiency mode</span>
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setSelectedProcessId(rowContextMenu.process.id);
                      setSection("details");
                      setRowContextMenu(null);
                    }}
                    className="w-full h-8 px-2.5 rounded-[5px] flex items-center gap-2.5 hover:bg-black/[0.06] dark:hover:bg-white/[0.08] cursor-pointer border-none bg-transparent text-left"
                  >
                    <Eye className="w-[18px] h-[18px] shrink-0 text-[#111827] dark:text-white" />
                    <span>Go to details</span>
                  </button>
                  <div className="h-[1px] my-1 bg-black/10 dark:bg-white/10" />
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      handleEndSelectedTask(rowContextMenu.process.id);
                      setRowContextMenu(null);
                    }}
                    className="w-full h-8 px-2.5 rounded-[5px] flex items-center gap-2.5 text-[#c42b1c] dark:text-[#ff99a4] hover:bg-black/[0.06] dark:hover:bg-white/[0.08] cursor-pointer border-none bg-transparent text-left"
                  >
                    <OctagonX className="w-[18px] h-[18px] shrink-0" />
                    <span>End task</span>
                  </button>
                </motion.div>
              </div>
            )}
          </AnimatePresence>,
          document.body,
        )}

      {/* Run New Task Modal Dialog */}
      {typeof document !== "undefined" &&
        createPortal(
          <AnimatePresence>
            {isRunModalOpen && (
              <motion.div
                variants={modalBackdropVariants}
                initial="initial"
                animate="animate"
                exit="exit"
                onClick={() => setIsRunModalOpen(false)}
                className="fixed inset-0 z-[99995] bg-black/45 backdrop-blur-xs flex items-center justify-center p-4"
              >
                <motion.div
                  role="dialog"
                  aria-label="Create new task"
                  variants={modalDialogVariants}
                  initial="initial"
                  animate="animate"
                  exit="exit"
                  onClick={(e) => e.stopPropagation()}
                  className="fluent-modal-dialog w-full max-w-[430px] rounded-[10px] border border-black/10 dark:border-white/15 bg-white dark:bg-[#24272e] text-[#111827] dark:text-white shadow-2xl overflow-hidden"
                >
                  <div className="px-5 py-3.5 border-b border-black/[0.07] dark:border-white/[0.08] flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Fluent3DTaskManagerIcon className="w-4 h-4" />
                      <span className="text-[14px] font-semibold">Create new task</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsRunModalOpen(false)}
                      aria-label="Close Run new task dialog"
                      className="w-7 h-7 rounded-[5px] flex items-center justify-center hover:bg-black/[0.06] dark:hover:bg-white/[0.08] cursor-pointer border-none bg-transparent"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <form onSubmit={handleRunNewTaskSubmit} className="p-5 space-y-4">
                    <p className="text-[12.5px] opacity-75">
                      Type the name of a Sodium app, command alias, or route (for example{" "}
                      <span className="font-mono">slateboard</span>,{" "}
                      <span className="font-mono">calc</span>, or{" "}
                      <span className="font-mono">/photos</span>).
                    </p>

                    <div className="app-search-box flex items-center h-9 px-3 rounded-[6px] transition-colors">
                      <input
                        ref={runInputRef}
                        type="text"
                        value={runInput}
                        onChange={(e) => setRunInput(e.target.value)}
                        placeholder="Open: slateboard"
                        aria-label="Open task command"
                        className="w-full !bg-transparent text-[13px] !outline-none !border-none !shadow-none"
                      />
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {QUICK_LAUNCH_PRESETS.map((preset) => (
                        <button
                          key={preset.cmd}
                          type="button"
                          onClick={() => setRunInput(preset.cmd)}
                          className="h-6 px-2.5 rounded-[5px] text-[11.5px] font-medium bg-black/[0.05] dark:bg-white/[0.08] hover:bg-black/[0.09] dark:hover:bg-white/[0.14] border-none cursor-pointer"
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>

                    <div className="flex items-center justify-end gap-2 pt-2">
                      <button
                        type="submit"
                        className="h-8 px-5 rounded-[6px] bg-[#0067b8] dark:bg-[#4cc2ff] text-white dark:text-[#0b1220] text-[12.5px] font-medium hover:opacity-95 border-none cursor-pointer"
                      >
                        OK
                      </button>
                      <button
                        type="button"
                        onClick={() => setIsRunModalOpen(false)}
                        className="h-8 px-4 rounded-[6px] bg-black/[0.06] dark:bg-white/[0.08] hover:bg-black/[0.1] dark:hover:bg-white/[0.14] text-[12.5px] font-medium border-none cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body,
        )}
    </div>
  );
};
