import React, { useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { getTabSlideMotionProps } from "../utils/tabSlideTransition";
import {
  Activity,
  AppWindow,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Clock,
  ExternalLink,
  Gauge,
  HardDrive,
  Info,
  Layers,
  Leaf,
  ListTree,
  Monitor,
  MoreHorizontal,
  OctagonX,
  PanelLeft,
  Play,
  Plus,
  RotateCcw,
  SearchSparkle,
  Server,
  Settings,
  Square,
  Trash2,
  UserCheck,
  Users,
  Wifi,
  X,
} from "@/sparkle/components/FluentRegularIcons";
import { useSettings } from "../hooks/useSettings";
import { useRubberBandBounce } from "../hooks/useRubberBandBounce";
import { useAuthSession } from "../services/authSession";
import { loadOdionSettings, resolveAccountProfile } from "../services/odionStorage";
import { WindowTitleBarPortalContext } from "../components/WindowFrame";
import { getWindowFrameSurfaceStyle } from "../components/WindowAppSidebar";
import { WindowsContextMenu, type WindowsContextMenuItem } from "../components/WindowsContextMenu";
import { StartMenuRouteIcon } from "../components/StartAppIcons";
import {
  flyoutPanelClassName,
  flyoutPanelStyle,
  getContextMenuMotionProps,
} from "../components/FlyoutDropdown";
import { showAppToast } from "../utils/toast";
import {
  taskManagerStore,
  useTaskManagerStore,
  type TaskManagerSection,
  type TaskProcessItem,
  type UpdateSpeedMode,
} from "../services/taskManagerStore";

interface ActivityMonitorProps {
  navigate?: (path: string, state?: unknown) => void;
  routeState?: { appSection?: string; section?: string; sectionNonce?: number } | null;
}

type SortKey = "name" | "status" | "cpu" | "memory" | "disk" | "network";
type PerfDeviceId = "cpu" | "memory" | "disk" | "network" | "gpu";

interface NavItemDef {
  id: TaskManagerSection;
  label: string;
  group: "monitor" | "system" | "prefs";
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_ITEMS: readonly NavItemDef[] = [
  { id: "processes", label: "Processes", group: "monitor", icon: Activity },
  { id: "performance", label: "Performance", group: "monitor", icon: Gauge },
  { id: "app-history", label: "App History", group: "monitor", icon: Clock },
  { id: "startup", label: "Startup Apps", group: "system", icon: Layers },
  { id: "users", label: "Users", group: "system", icon: Users },
  { id: "details", label: "Details", group: "system", icon: ListTree },
  { id: "services", label: "Services", group: "system", icon: Server },
  { id: "settings", label: "Settings", group: "prefs", icon: Settings },
];

const SECTION_TITLES: Record<TaskManagerSection, string> = {
  processes: "Processes",
  performance: "Performance",
  "app-history": "App History",
  startup: "Startup Apps",
  users: "Users",
  details: "Details",
  services: "Services",
  settings: "Settings",
};

const QUICK_LAUNCH_PRESETS = [
  { label: "Notes", cmd: "slateboard" },
  { label: "Searcher", cmd: "searcher" },
  { label: "Calculator", cmd: "calc" },
  { label: "System Preferences", cmd: "system preferences" },
  { label: "Screensight", cmd: "screensight" },
  { label: "About Sodium", cmd: "sodver" },
];

const SPEED_OPTIONS: readonly { value: UpdateSpeedMode; label: string }[] = [
  { value: "high", label: "High" },
  { value: "normal", label: "Normal" },
  { value: "low", label: "Low" },
  { value: "paused", label: "Paused" },
];

function normalizeSection(raw?: string): TaskManagerSection {
  switch (raw) {
    case "processes":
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
  return days > 0
    ? `${days}d ${pad(hours)}:${pad(mins)}:${pad(secs)}`
    : `${pad(hours)}:${pad(mins)}:${pad(secs)}`;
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
  if (!enabled || ratio <= 0.04) return undefined;
  const clamped = Math.max(0.06, Math.min(1, ratio));
  const alpha = isLight ? 0.08 + clamped * 0.24 : 0.1 + clamped * 0.28;
  return {
    backgroundColor: isLight
      ? `rgba(0, 122, 255, ${alpha.toFixed(3)})`
      : `rgba(10, 132, 255, ${alpha.toFixed(3)})`,
  };
}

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
    const y = height - (Math.max(0, Math.min(100, val)) / 100) * (height - 10) - 5;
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
        <g stroke={stroke} strokeOpacity="0.16" strokeWidth="1">
          {[0.25, 0.5, 0.75].map((f) => (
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

const MacOvalToggle: React.FC<{
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
}> = ({ checked, onChange, label }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={label}
    onClick={() => onChange(!checked)}
    style={{ "--settings-toggle-accent": "#34c759" } as React.CSSProperties}
    className="mac-oval-toggle relative inline-flex h-[22px] w-[44px] shrink-0 items-center rounded-full p-[2px] border-0 outline-none cursor-pointer"
  >
    <span
      aria-hidden="true"
      className="pointer-events-none block h-[18px] w-[26px] rounded-full bg-white"
    />
  </button>
);

const MonitorCard: React.FC<{ children: React.ReactNode; className?: string }> = ({
  children,
  className = "",
}) => (
  <div
    className={`activity-monitor-card rounded-[12px] overflow-hidden divide-y divide-black/[0.06] dark:divide-white/[0.07] ${className}`}
  >
    {children}
  </div>
);

const MonitorRow: React.FC<{
  title: string;
  description?: string;
  children: React.ReactNode;
}> = ({ title, description, children }) => (
  <div className="px-4 py-3 flex items-center justify-between gap-4 min-h-[48px]">
    <div className="min-w-0">
      <div className="text-[13px] font-medium leading-snug">{title}</div>
      {description && (
        <div className="text-[11.5px] text-black/55 dark:text-white/55 mt-0.5 leading-snug">
          {description}
        </div>
      )}
    </div>
    <div className="shrink-0 flex items-center">{children}</div>
  </div>
);

export const ActivityMonitor: React.FC<ActivityMonitorProps> = ({ navigate, routeState }) => {
  const { settings } = useSettings();
  const isLightMode = settings.theme === "light";
  const authSession = useAuthSession();
  const snapshot = useTaskManagerStore();
  const { isInsideWindowFrame } = useContext(WindowTitleBarPortalContext);

  const initialSection = normalizeSection(
    routeState?.appSection ?? routeState?.section ?? snapshot.prefs.defaultSection,
  );
  const [history, setHistory] = useState<TaskManagerSection[]>([initialSection]);
  const [historyIndex, setHistoryIndex] = useState(0);
  const section = history[historyIndex] ?? "processes";

  const [sidebarOpen, setSidebarOpen] = useState(() => !settings.mobileMode);

  useEffect(() => {
    if (settings.mobileMode) {
      setSidebarOpen(false);
    }
  }, [settings.mobileMode]);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const searchInputRef = useRef<HTMLInputElement>(null);

  const [selectedProcessId, setSelectedProcessId] = useState<string | null>(null);
  const [selectedStartupId, setSelectedStartupId] = useState<string | null>(null);
  const [selectedServiceName, setSelectedServiceName] = useState<string | null>(null);
  const [expandedProcessIds, setExpandedProcessIds] = useState<Set<string>>(() => new Set());
  const [groupByType, setGroupByType] = useState(true);
  const [sortKey, setSortKey] = useState<SortKey>("cpu");
  const [sortAsc, setSortAsc] = useState(false);
  const [perfDevice, setPerfDevice] = useState<PerfDeviceId>("cpu");
  const [userExpanded, setUserExpanded] = useState(true);
  const [viewMenuOpen, setViewMenuOpen] = useState(false);
  const [speedMenuOpen, setSpeedMenuOpen] = useState(false);
  const [runModalOpen, setRunModalOpen] = useState(false);
  const [runInput, setRunInput] = useState("");
  const [aboutExpanded, setAboutExpanded] = useState(false);
  const [contextMenu, setContextMenu] = useState<{
    x: number;
    y: number;
    process: TaskProcessItem;
  } | null>(null);

  const toolbarRef = useRef<HTMLElement>(null);
  const speedMenuRef = useRef<HTMLDivElement>(null);
  const runInputRef = useRef<HTMLInputElement>(null);

  const { scrollRef: mainScrollRef, innerRef: mainBounceRef } = useRubberBandBounce<
    HTMLDivElement,
    HTMLDivElement
  >(undefined, {
    maxOffset: 38,
    disabled: settings.reduceAllMotion,
  });
  const { scrollRef: sidebarScrollRef, innerRef: sidebarBounceRef } = useRubberBandBounce<
    HTMLDivElement,
    HTMLDivElement
  >(undefined, {
    maxOffset: 30,
    disabled: settings.reduceAllMotion,
  });

  const accountProfile = useMemo(() => {
    const odionState = loadOdionSettings();
    return resolveAccountProfile(authSession, odionState);
  }, [authSession]);

  const navigateToSection = useCallback(
    (next: TaskManagerSection) => {
      setViewMenuOpen(false);
      setSpeedMenuOpen(false);
      setContextMenu(null);
      setHistory((prev) => {
        const sliced = prev.slice(0, historyIndex + 1);
        if (sliced[sliced.length - 1] === next) return sliced;
        return [...sliced, next];
      });
      setHistoryIndex((prev) => (history[prev] === next ? prev : prev + 1));
    },
    [history, historyIndex],
  );

  const goBack = useCallback(() => {
    if (historyIndex > 0) setHistoryIndex((i) => i - 1);
  }, [historyIndex]);

  const goForward = useCallback(() => {
    if (historyIndex < history.length - 1) setHistoryIndex((i) => i + 1);
  }, [historyIndex, history.length]);

  useEffect(() => {
    const target = routeState?.appSection ?? routeState?.section;
    if (target) {
      navigateToSection(normalizeSection(target));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [routeState?.appSection, routeState?.section, routeState?.sectionNonce]);

  useEffect(() => {
    if (snapshot.prefs.alwaysShowSubProcesses) {
      setExpandedProcessIds(
        new Set(snapshot.processes.filter((p) => p.subProcesses.length > 0).map((p) => p.id)),
      );
    }
  }, [snapshot.prefs.alwaysShowSubProcesses, snapshot.processes]);

  useEffect(() => {
    const speed = snapshot.prefs.updateSpeed;
    if (speed === "paused") return undefined;
    const ms = speed === "high" ? 650 : speed === "low" ? 2600 : 1200;
    const id = window.setInterval(() => {
      taskManagerStore.tickTelemetry();
    }, ms);
    return () => window.clearInterval(id);
  }, [snapshot.prefs.updateSpeed]);

  useEffect(() => {
    if (searchOpen) {
      const id = window.setTimeout(() => searchInputRef.current?.focus(), 20);
      return () => window.clearTimeout(id);
    }
    return undefined;
  }, [searchOpen]);

  useEffect(() => {
    if (runModalOpen) {
      const id = window.requestAnimationFrame(() => runInputRef.current?.focus());
      return () => window.cancelAnimationFrame(id);
    }
    return undefined;
  }, [runModalOpen]);

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (toolbarRef.current && !toolbarRef.current.contains(target)) {
        setViewMenuOpen(false);
      }
      if (speedMenuRef.current && !speedMenuRef.current.contains(target)) {
        setSpeedMenuOpen(false);
      }
      setContextMenu(null);
    };
    window.addEventListener("mousedown", onDown);
    return () => window.removeEventListener("mousedown", onDown);
  }, []);

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const sortProcesses = useCallback(
    (list: TaskProcessItem[]) =>
      [...list].sort((a, b) => {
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
      }),
    [sortKey, sortAsc],
  );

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
    [filteredProcesses, sortProcesses],
  );
  const bgProcesses = useMemo(
    () => sortProcesses(filteredProcesses.filter((p) => p.category === "background")),
    [filteredProcesses, sortProcesses],
  );
  const flatProcesses = useMemo(
    () => sortProcesses(filteredProcesses),
    [filteredProcesses, sortProcesses],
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
    if (sortKey === key) setSortAsc((prev) => !prev);
    else {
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

  const handleEndTask = useCallback(
    (targetId?: string) => {
      const id = targetId ?? selectedProcessId;
      if (!id) return;
      const res = taskManagerStore.endTask(id);
      if (res.ok) {
        if (selectedProcessId === id) setSelectedProcessId(null);
        showAppToast(res.message, { appName: "Activity Monitor" });
      }
    },
    [selectedProcessId],
  );

  const handleToggleEfficiency = useCallback(
    (targetId?: string) => {
      const id = targetId ?? selectedProcessId;
      if (!id) return;
      const res = taskManagerStore.toggleEfficiencyMode(id);
      if (res.ok) {
        showAppToast(`${res.enabled ? "Enabled" : "Disabled"} Efficiency mode for ${res.name}`, {
          appName: "Activity Monitor",
        });
      }
    },
    [selectedProcessId],
  );

  const handleRunNewTaskSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = taskManagerStore.runNewTask(runInput);
    if (!res.ok) {
      showAppToast(res.message, { appName: "Activity Monitor" });
      return;
    }
    setRunModalOpen(false);
    setRunInput("");
    showAppToast(res.message, { appName: "Activity Monitor" });
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if ((e.metaKey || e.ctrlKey) && e.key === "\\") {
      e.preventDefault();
      setSidebarOpen((prev) => !prev);
      return;
    }
    if (searchOpen || runModalOpen) return;
    if (e.key === "Escape") {
      setViewMenuOpen(false);
      setSpeedMenuOpen(false);
      setContextMenu(null);
    } else if (
      (e.key === "Backspace" || e.key === "Delete") &&
      selectedProcess &&
      (section === "processes" || section === "details")
    ) {
      e.preventDefault();
      handleEndTask(selectedProcess.id);
    }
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
      icon: React.ComponentType<{ className?: string }>;
      stats: Array<{ label: string; value: string }>;
    }
  > = {
    cpu: {
      title: "CPU",
      subtitle: "Sodium Virtual Core x8 @ 3.80 GHz",
      stroke: isLightMode ? "#007aff" : "#0a84ff",
      fill: isLightMode ? "rgba(0, 122, 255, 0.14)" : "rgba(10, 132, 255, 0.18)",
      values: snapshot.history.cpu,
      primaryStat: `${snapshot.totals.cpuPercent}%`,
      icon: Activity,
      stats: [
        { label: "Utilization", value: `${snapshot.totals.cpuPercent}%` },
        { label: "Speed", value: "3.84 GHz" },
        { label: "Processes", value: String(snapshot.totals.processCount) },
        { label: "Threads", value: String(snapshot.totals.threadCount) },
        { label: "Handles", value: snapshot.totals.handleCount.toLocaleString() },
        { label: "Uptime", value: formatUptime(snapshot.totals.uptimeSeconds) },
        { label: "Base speed", value: "3.80 GHz" },
        { label: "Logical cores", value: "16" },
      ],
    },
    memory: {
      title: "Memory",
      subtitle: `${snapshot.totals.memoryTotalGb.toFixed(1)} GB DDR5-5600`,
      stroke: isLightMode ? "#af52de" : "#bf5af2",
      fill: isLightMode ? "rgba(175, 82, 222, 0.14)" : "rgba(191, 90, 242, 0.18)",
      values: snapshot.history.memory,
      primaryStat: `${snapshot.totals.memoryUsedGb.toFixed(1)} / ${snapshot.totals.memoryTotalGb.toFixed(1)} GB`,
      icon: Layers,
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
      title: "Disk",
      subtitle: "NVMe Sodium SSD 1 TB",
      stroke: isLightMode ? "#34c759" : "#30d158",
      fill: isLightMode ? "rgba(52, 199, 89, 0.14)" : "rgba(48, 209, 88, 0.18)",
      values: snapshot.history.disk,
      primaryStat: `${snapshot.totals.diskPercent}%`,
      icon: HardDrive,
      stats: [
        { label: "Active time", value: `${snapshot.totals.diskPercent}%` },
        { label: "Avg response", value: "0.4 ms" },
        { label: "Read speed", value: "14.2 MB/s" },
        { label: "Write speed", value: "3.8 MB/s" },
        { label: "Capacity", value: "953 GB" },
        { label: "Formatted", value: "953 GB" },
        { label: "System disk", value: "Yes" },
        { label: "Swap active", value: "Yes" },
      ],
    },
    network: {
      title: "Network",
      subtitle: "Sodium Wi-Fi 6E Wireless Adapter",
      stroke: isLightMode ? "#ff9500" : "#ff9f0a",
      fill: isLightMode ? "rgba(255, 149, 0, 0.14)" : "rgba(255, 159, 10, 0.18)",
      values: snapshot.history.network,
      primaryStat: `${snapshot.totals.networkPercent}%`,
      icon: Wifi,
      stats: [
        { label: "Send", value: "128 Kbps" },
        { label: "Receive", value: "2.4 Mbps" },
        { label: "Adapter", value: "Wi-Fi 6E AX211" },
        { label: "Network", value: "Sodium-5G" },
        { label: "Protocol", value: "802.11ax" },
        { label: "IPv4 address", value: "192.168.1.42" },
      ],
    },
    gpu: {
      title: "GPU",
      subtitle: "Sodium Integrated Graphics Engine",
      stroke: isLightMode ? "#5ac8fa" : "#64d2ff",
      fill: isLightMode ? "rgba(90, 200, 250, 0.16)" : "rgba(100, 210, 255, 0.18)",
      values: snapshot.history.gpu,
      primaryStat: `${snapshot.totals.gpuPercent}%`,
      icon: Monitor,
      stats: [
        { label: "Utilization", value: `${snapshot.totals.gpuPercent}%` },
        { label: "Shared memory", value: "0.9 / 8.0 GB" },
        { label: "3D engine", value: `${snapshot.totals.gpuPercent}%` },
        { label: "Video decode", value: "2%" },
        { label: "Driver", value: "32.0.101.6129" },
        { label: "Graphics API", value: "Metal / DX12" },
      ],
    },
  };

  const activePerf = perfMeta[perfDevice];
  const animateMenus = !settings.reduceAllMotion && settings.animateContextualMenus !== false;

  const renderSidebarGroup = (group: NavItemDef["group"], label: string) => (
    <div className="space-y-0.5">
      <div className="px-2.5 pb-1 text-[11px] font-semibold tracking-tight text-black/45 dark:text-white/45">
        {label}
      </div>
      {NAV_ITEMS.filter((it) => it.group === group).map((item) => {
        const Icon = item.icon;
        const active = section === item.id;
        const badge =
          item.id === "processes"
            ? snapshot.processes.length
            : item.id === "services"
              ? snapshot.services.filter((s) => s.status === "Running").length
              : undefined;
        return (
          <button
            key={item.id}
            type="button"
            data-activity-sidebar-item="true"
            data-active={active ? "true" : "false"}
            onClick={() => navigateToSection(item.id)}
            className={`w-full h-[30px] px-2.5 rounded-[9px] flex items-center gap-2 text-[13px] font-medium text-left border-0 cursor-pointer transition-colors ${
              active
                ? "bg-black/[0.08] dark:bg-white/[0.16] text-[#111827] dark:text-white"
                : "bg-transparent text-[#1f2937] dark:text-white/85 hover:bg-black/[0.045] dark:hover:bg-white/[0.08]"
            }`}
          >
            <span className="w-[18px] h-[18px] flex items-center justify-center shrink-0">
              <Icon className="w-[15px] h-[15px] text-[#111827] dark:text-white opacity-85" />
            </span>
            <span className="truncate flex-1">{item.label}</span>
            {badge !== undefined && (
              <span className="text-[11px] tabular-nums opacity-55">{badge}</span>
            )}
          </button>
        );
      })}
    </div>
  );

  const renderProcessRow = (proc: TaskProcessItem, idx: number) => {
    const isSelected = selectedProcessId === proc.id;
    const hasSubs = proc.subProcesses.length > 0;
    const isExpanded = expandedProcessIds.has(proc.id);
    const showHeat = snapshot.prefs.showHeatMap && !isSelected;

    return (
      <React.Fragment key={proc.id}>
        <div
          role="row"
          aria-selected={isSelected}
          onClick={() => setSelectedProcessId(proc.id)}
          onDoubleClick={() => {
            if (proc.category === "app") taskManagerStore.focusTask(proc.id);
            else if (hasSubs) toggleExpandRow(proc.id);
          }}
          onContextMenu={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setSelectedProcessId(proc.id);
            setContextMenu({ x: e.clientX, y: e.clientY, process: proc });
          }}
          className={`h-[26px] mx-1.5 px-2.5 grid grid-cols-[minmax(190px,1.9fr)_74px_76px_96px_84px_88px] items-center gap-2 rounded-[5px] text-[12.5px] cursor-default ${
            isSelected
              ? "bg-[#007aff] text-white"
              : idx % 2 === 1
                ? "bg-black/[0.025] dark:bg-white/[0.03]"
                : ""
          }`}
        >
          <div className="flex items-center gap-1.5 min-w-0">
            {hasSubs ? (
              <button
                type="button"
                data-activity-plain-btn="true"
                aria-label={isExpanded ? `Collapse ${proc.name}` : `Expand ${proc.name}`}
                onClick={(e) => {
                  e.stopPropagation();
                  toggleExpandRow(proc.id);
                }}
                className={`w-4 h-4 rounded-[4px] flex items-center justify-center shrink-0 border-0 bg-transparent cursor-pointer ${
                  isSelected
                    ? "text-white/90 hover:bg-white/20"
                    : "text-black/50 dark:text-white/55 hover:bg-black/10 dark:hover:bg-white/10"
                }`}
              >
                {isExpanded ? (
                  <ChevronDown className="w-3 h-3" />
                ) : (
                  <ChevronRight className="w-3 h-3" />
                )}
              </button>
            ) : (
              <span className="w-4 shrink-0" />
            )}

            <span className="w-[16px] h-[16px] flex items-center justify-center shrink-0">
              {proc.route ? (
                <StartMenuRouteIcon route={proc.route} className="w-[15px] h-[15px]" />
              ) : (
                <span
                  className={`w-[14px] h-[14px] rounded-[3px] flex items-center justify-center ${
                    isSelected ? "bg-white/20" : "bg-black/[0.06] dark:bg-white/[0.1]"
                  }`}
                >
                  <AppWindow className="w-2.5 h-2.5 opacity-75" />
                </span>
              )}
            </span>

            <span className="truncate font-normal">
              {proc.name}
              {hasSubs && (
                <span className={`ml-1 text-[11px] ${isSelected ? "text-white/80" : "opacity-50"}`}>
                  ({proc.subProcesses.length})
                </span>
              )}
            </span>
          </div>

          <div
            className={`flex items-center justify-center text-[11.5px] ${
              isSelected ? "text-white/95" : "text-black/60 dark:text-white/60"
            }`}
          >
            {proc.status === "efficiency" && (
              <span
                title="Efficiency mode"
                aria-label="Efficiency mode active"
                className={`inline-flex items-center justify-center ${
                  isSelected ? "text-white" : "text-[#34c759]"
                }`}
              >
                <Leaf className="w-3.5 h-3.5" />
              </span>
            )}
            {proc.status === "suspended" && <span>Idle</span>}
          </div>

          <div
            style={getHeatMapStyle(proc.cpu / 18, showHeat, isLightMode)}
            className={`h-full px-1.5 rounded-[3px] flex items-center justify-end tabular-nums text-[12px] ${
              isSelected ? "text-white/95" : "text-black/60 dark:text-white/60"
            }`}
          >
            {proc.cpu.toFixed(proc.cpu > 0 ? 1 : 0)}%
          </div>

          <div
            style={getHeatMapStyle(proc.memoryMb / 650, showHeat, isLightMode)}
            className={`h-full px-1.5 rounded-[3px] flex items-center justify-end tabular-nums text-[12px] ${
              isSelected ? "text-white/95" : "text-black/60 dark:text-white/60"
            }`}
          >
            {proc.memoryMb.toFixed(1)} MB
          </div>

          <div
            style={getHeatMapStyle(proc.diskMbps / 1.5, showHeat, isLightMode)}
            className={`h-full px-1.5 rounded-[3px] flex items-center justify-end tabular-nums text-[12px] ${
              isSelected ? "text-white/95" : "text-black/60 dark:text-white/60"
            }`}
          >
            {proc.diskMbps.toFixed(proc.diskMbps > 0 ? 1 : 0)} MB/s
          </div>

          <div
            style={getHeatMapStyle(proc.networkMbps / 10, showHeat, isLightMode)}
            className={`h-full px-1.5 rounded-[3px] flex items-center justify-end tabular-nums text-[12px] ${
              isSelected ? "text-white/95" : "text-black/60 dark:text-white/60"
            }`}
          >
            {proc.networkMbps.toFixed(proc.networkMbps > 0 ? 1 : 0)} Mbps
          </div>
        </div>

        {isExpanded &&
          proc.subProcesses.map((sub, subIdx) => (
            <div
              key={sub.id}
              className={`h-[24px] mx-1.5 px-2.5 grid grid-cols-[minmax(190px,1.9fr)_74px_76px_96px_84px_88px] items-center gap-2 rounded-[5px] text-[11.5px] text-black/60 dark:text-white/60 ${
                subIdx % 2 === 0 ? "bg-black/[0.02] dark:bg-white/[0.02]" : ""
              }`}
            >
              <div className="flex items-center gap-2 pl-7 min-w-0">
                <span className="w-1.5 h-1.5 rounded-full bg-black/25 dark:bg-white/30 shrink-0" />
                <span className="truncate">{sub.name}</span>
              </div>
              <div className="text-center text-[10.5px] tabular-nums opacity-60">{sub.pid}</div>
              <div className="px-1.5 text-right tabular-nums">
                {sub.cpu.toFixed(sub.cpu > 0 ? 1 : 0)}%
              </div>
              <div className="px-1.5 text-right tabular-nums">{sub.memoryMb.toFixed(1)} MB</div>
              <div className="px-1.5 text-right tabular-nums">
                {sub.diskMbps.toFixed(sub.diskMbps > 0 ? 1 : 0)} MB/s
              </div>
              <div className="px-1.5 text-right tabular-nums">
                {sub.networkMbps.toFixed(sub.networkMbps > 0 ? 1 : 0)} Mbps
              </div>
            </div>
          ))}
      </React.Fragment>
    );
  };

  const sortIndicator = (key: SortKey) =>
    sortKey === key ? (
      sortAsc ? (
        <ChevronUp className="w-3 h-3 shrink-0 opacity-75" />
      ) : (
        <ChevronDown className="w-3 h-3 shrink-0 opacity-75" />
      )
    ) : null;

  return (
    <div
      id="activity-monitor-app"
      data-activity-theme={isLightMode ? "light" : "dark"}
      tabIndex={0}
      onKeyDown={handleKeyDown}
      style={isInsideWindowFrame ? undefined : getWindowFrameSurfaceStyle(settings.theme)}
      className="relative w-full h-full min-h-[420px] flex overflow-hidden select-none outline-none text-[#111827] dark:text-white"
    >
      {/* Translucent macOS Left Sidebar (60% opacity, 10px blur, matching Searcher & System Preferences) */}
      <AnimatePresence initial={false}>
        {sidebarOpen && (
          <motion.aside
            key="activity-monitor-sidebar"
            initial={{ width: 0, opacity: 0 }}
            animate={{ width: 204, opacity: 1 }}
            exit={{ width: 0, opacity: 0 }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            className="activity-monitor-sidebar shrink-0 h-full overflow-hidden z-10 flex flex-col"
          >
            {/* Sidebar top header aligned with toolbar */}
            <div
              data-window-drag-region="true"
              className={`h-[54px] shrink-0 flex items-center justify-end pr-3 ${
                isInsideWindowFrame ? "pl-[78px]" : "pl-3.5"
              }`}
            >
              <button
                type="button"
                data-activity-shiny-btn="true"
                data-window-no-drag="true"
                onClick={() => setSidebarOpen(false)}
                aria-label="Hide sidebar"
                title="Hide sidebar (Ctrl+\\)"
                className="relative w-8 h-8 rounded-full flex items-center justify-center cursor-pointer activity-toolbar-pill border-0 shrink-0"
              >
                <PanelLeft className="w-4 h-4" />
              </button>
            </div>

            <div
              ref={sidebarScrollRef}
              className="flex-1 min-h-0 overflow-y-auto overscroll-y-contain px-2.5 pt-1 pb-3"
            >
              <div ref={sidebarBounceRef} className="space-y-4">
                {renderSidebarGroup("monitor", "Monitor")}
                {renderSidebarGroup("system", "System")}
                {renderSidebarGroup("prefs", "Options")}

                {/* Compact Live Summary Card in Sidebar */}
                <div className="pt-2 px-1">
                  <div className="rounded-[10px] bg-black/[0.045] dark:bg-white/[0.07] p-2.5 space-y-2 text-[11px]">
                    <div className="flex items-center justify-between">
                      <span className="opacity-65 font-medium">CPU</span>
                      <span className="tabular-nums font-semibold">
                        {snapshot.totals.cpuPercent}%
                      </span>
                    </div>
                    <div className="h-[4px] rounded-full bg-black/10 dark:bg-white/15 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#007aff] dark:bg-[#0a84ff] transition-[width] duration-300"
                        style={{ width: `${Math.min(100, snapshot.totals.cpuPercent)}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between pt-0.5">
                      <span className="opacity-65 font-medium">Memory</span>
                      <span className="tabular-nums font-semibold">
                        {snapshot.totals.memoryPercent}%
                      </span>
                    </div>
                    <div className="h-[4px] rounded-full bg-black/10 dark:bg-white/15 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#af52de] dark:bg-[#bf5af2] transition-[width] duration-300"
                        style={{ width: `${Math.min(100, snapshot.totals.memoryPercent)}%` }}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      {/* Right Main Canvas */}
      <div className="flex-1 min-w-0 h-full flex flex-col activity-monitor-canvas">
        {/* Top Liquid Glass Pill Toolbar */}
        <header
          ref={toolbarRef}
          data-window-drag-region="true"
          className={`activity-titlebar-surface h-[54px] pr-3.5 ${
            isInsideWindowFrame && !sidebarOpen ? "pl-[78px]" : "pl-3.5"
          } flex items-center gap-2.5 shrink-0 z-20 transition-[padding] duration-150`}
        >
          {!sidebarOpen && (
            <button
              type="button"
              data-activity-shiny-btn="true"
              data-window-no-drag="true"
              onClick={() => setSidebarOpen(true)}
              aria-label="Show sidebar"
              title="Show sidebar (Ctrl+\\)"
              className="relative w-8 h-8 rounded-full flex items-center justify-center cursor-pointer activity-toolbar-pill border-0 shrink-0"
            >
              <PanelLeft className="w-4 h-4" />
            </button>
          )}

          {/* Back / Forward Pill Capsule */}
          <div className="relative h-[34px] rounded-full flex items-center activity-toolbar-pill shrink-0">
            <button
              type="button"
              disabled={historyIndex <= 0}
              onClick={goBack}
              aria-label="Back"
              className="w-[34px] h-full rounded-l-full flex items-center justify-center cursor-pointer disabled:opacity-30 hover:bg-black/[0.05] dark:hover:bg-white/[0.08] border-0 bg-transparent"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="w-px h-4 bg-black/10 dark:bg-white/15" />
            <button
              type="button"
              disabled={historyIndex >= history.length - 1}
              onClick={goForward}
              aria-label="Forward"
              className="w-[34px] h-full rounded-r-full flex items-center justify-center cursor-pointer disabled:opacity-30 hover:bg-black/[0.05] dark:hover:bg-white/[0.08] border-0 bg-transparent"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* Section Title */}
          <div className="min-w-0 flex items-center gap-2 px-1 mr-auto">
            <button
              type="button"
              onClick={() => setSidebarOpen((p) => !p)}
              title="Toggle sidebar"
              className="text-[14.5px] font-semibold tracking-tight truncate text-[#1f2937]/90 dark:text-white/92 hover:opacity-100 cursor-pointer bg-transparent border-0 p-0"
            >
              {SECTION_TITLES[section]}
            </button>
          </div>

          {/* Contextual Action Pill Capsule */}
          {(section === "processes" || section === "details") && (
            <div className="relative h-[34px] rounded-full flex items-center activity-toolbar-pill shrink-0">
              {section === "processes" && (
                <>
                  <button
                    type="button"
                    onClick={() => setRunModalOpen(true)}
                    title="Run new task"
                    aria-label="Run new task"
                    className="h-full px-3 rounded-l-full flex items-center gap-1.5 text-[12px] font-medium cursor-pointer hover:bg-black/[0.05] dark:hover:bg-white/[0.08] border-0 bg-transparent"
                  >
                    <Plus className="w-[15px] h-[15px]" />
                    <span className="hidden sm:inline">Run</span>
                  </button>
                  <span className="w-px h-4 bg-black/10 dark:bg-white/15" />
                </>
              )}

              <button
                type="button"
                disabled={!selectedProcess}
                onClick={() => handleEndTask()}
                title="End task"
                aria-label="End task"
                className={`h-full px-3 flex items-center gap-1.5 text-[12px] font-medium border-0 bg-transparent ${
                  section === "details" ? "rounded-l-full" : ""
                } ${
                  selectedProcess
                    ? "cursor-pointer hover:bg-black/[0.05] dark:hover:bg-white/[0.08] text-[#dc2626] dark:text-[#ff6961]"
                    : "opacity-35 cursor-not-allowed"
                }`}
              >
                <OctagonX className="w-[15px] h-[15px]" />
                <span className="hidden sm:inline">End</span>
              </button>

              <button
                type="button"
                disabled={!selectedProcess}
                onClick={() => handleToggleEfficiency()}
                title="Toggle Efficiency mode"
                aria-label="Efficiency mode"
                className={`h-full w-[34px] flex items-center justify-center border-0 bg-transparent ${
                  section === "details" ? "rounded-r-full" : ""
                } ${
                  !selectedProcess
                    ? "opacity-35 cursor-not-allowed"
                    : selectedProcess.status === "efficiency"
                      ? "text-[#34c759] cursor-pointer hover:bg-black/[0.05] dark:hover:bg-white/[0.08]"
                      : "cursor-pointer hover:bg-black/[0.05] dark:hover:bg-white/[0.08]"
                }`}
              >
                <Leaf className="w-[15px] h-[15px]" />
              </button>

              {section === "processes" && (
                <button
                  type="button"
                  onClick={() => setViewMenuOpen((p) => !p)}
                  title="View options"
                  aria-label="View options"
                  className="h-full w-[34px] rounded-r-full flex items-center justify-center cursor-pointer hover:bg-black/[0.05] dark:hover:bg-white/[0.08] border-0 bg-transparent"
                >
                  <MoreHorizontal className="w-[15px] h-[15px]" />
                </button>
              )}

              <AnimatePresence>
                {viewMenuOpen && section === "processes" && (
                  <div className="fluent-context-menu-wrapper absolute right-0 top-[40px] z-50 pointer-events-auto">
                    <motion.div
                      role="menu"
                      aria-label="View options"
                      {...getContextMenuMotionProps(animateMenus, "down")}
                      style={flyoutPanelStyle}
                      className={`w-[216px] p-1.5 ${flyoutPanelClassName} fluent-context-menu shadow-none`}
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
                          setViewMenuOpen(false);
                        }}
                        className="group w-full h-[34px] px-3 rounded-[6px] flex items-center gap-2.5 text-[13px] font-medium cursor-pointer border-0 outline-none transition-none hover:bg-[#2170CC] hover:text-white"
                      >
                        <ListTree className="w-4 h-4 shrink-0 group-hover:text-white" />
                        <span>Expand all</span>
                      </button>
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setExpandedProcessIds(new Set());
                          setViewMenuOpen(false);
                        }}
                        className="group w-full h-[34px] px-3 rounded-[6px] flex items-center gap-2.5 text-[13px] font-medium cursor-pointer border-0 outline-none transition-none hover:bg-[#2170CC] hover:text-white"
                      >
                        <Layers className="w-4 h-4 shrink-0 group-hover:text-white" />
                        <span>Collapse all</span>
                      </button>
                      <div className="h-px bg-black/10 dark:bg-white/10 my-1 mx-1" />
                      <button
                        type="button"
                        role="menuitemcheckbox"
                        aria-checked={groupByType}
                        onClick={() => setGroupByType((v) => !v)}
                        className="group w-full h-[34px] px-3 rounded-[6px] flex items-center justify-between gap-2 text-[13px] font-medium cursor-pointer border-0 outline-none transition-none hover:bg-[#2170CC] hover:text-white"
                      >
                        <span>Group by type</span>
                        {groupByType && (
                          <Check className="w-4 h-4 shrink-0 text-[#007aff] dark:text-[#0a84ff] group-hover:text-white" />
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
                        className="group w-full h-[34px] px-3 rounded-[6px] flex items-center justify-between gap-2 text-[13px] font-medium cursor-pointer border-0 outline-none transition-none hover:bg-[#2170CC] hover:text-white"
                      >
                        <span>Show heat map</span>
                        {snapshot.prefs.showHeatMap && (
                          <Check className="w-4 h-4 shrink-0 text-[#007aff] dark:text-[#0a84ff] group-hover:text-white" />
                        )}
                      </button>
                    </motion.div>
                  </div>
                )}
              </AnimatePresence>
            </div>
          )}

          {section === "app-history" && (
            <button
              type="button"
              onClick={() => {
                taskManagerStore.clearAppHistory();
                showAppToast("Cleared application usage history", { appName: "Activity Monitor" });
              }}
              className="h-[34px] px-3.5 rounded-full flex items-center gap-1.5 text-[12px] font-medium cursor-pointer activity-toolbar-pill border-0 text-[#dc2626] dark:text-[#ff6961]"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Clear History</span>
            </button>
          )}

          {section === "startup" && (
            <button
              type="button"
              disabled={!selectedStartup}
              onClick={() => {
                if (!selectedStartup) return;
                taskManagerStore.toggleStartupApp(selectedStartup.id);
                showAppToast(
                  `${selectedStartup.status === "Enabled" ? "Disabled" : "Enabled"} ${selectedStartup.name}`,
                  { appName: "Activity Monitor" },
                );
              }}
              className="h-[34px] px-3.5 rounded-full flex items-center gap-1.5 text-[12px] font-medium activity-toolbar-pill border-0 cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
            >
              <Gauge className="w-3.5 h-3.5" />
              <span>{selectedStartup?.status === "Enabled" ? "Disable" : "Enable"}</span>
            </button>
          )}

          {section === "users" && (
            <button
              type="button"
              onClick={() => navigate?.("/system-settings", { appSection: "accounts" })}
              className="h-[34px] px-3.5 rounded-full flex items-center gap-1.5 text-[12px] font-medium activity-toolbar-pill border-0 cursor-pointer"
            >
              <UserCheck className="w-3.5 h-3.5" />
              <span>Manage Account</span>
            </button>
          )}

          {section === "services" && (
            <div className="relative h-[34px] rounded-full flex items-center activity-toolbar-pill shrink-0">
              <button
                type="button"
                disabled={!selectedService || selectedService.status === "Running"}
                onClick={() => {
                  if (!selectedService) return;
                  taskManagerStore.setServiceStatus(selectedService.name, "start");
                  showAppToast(`Started ${selectedService.name}`, { appName: "Activity Monitor" });
                }}
                title="Start service"
                className="h-full px-3 rounded-l-full flex items-center gap-1 text-[12px] font-medium border-0 bg-transparent cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed hover:bg-black/[0.05] dark:hover:bg-white/[0.08]"
              >
                <Play className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Start</span>
              </button>
              <button
                type="button"
                disabled={!selectedService || selectedService.status === "Stopped"}
                onClick={() => {
                  if (!selectedService) return;
                  taskManagerStore.setServiceStatus(selectedService.name, "stop");
                  showAppToast(`Stopped ${selectedService.name}`, { appName: "Activity Monitor" });
                }}
                title="Stop service"
                className="h-full px-3 flex items-center gap-1 text-[12px] font-medium border-0 bg-transparent cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed hover:bg-black/[0.05] dark:hover:bg-white/[0.08]"
              >
                <Square className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Stop</span>
              </button>
              <button
                type="button"
                disabled={!selectedService}
                onClick={() => {
                  if (!selectedService) return;
                  taskManagerStore.setServiceStatus(selectedService.name, "restart");
                  showAppToast(`Restarted ${selectedService.name}`, {
                    appName: "Activity Monitor",
                  });
                }}
                title="Restart service"
                className="h-full px-3 rounded-r-full flex items-center gap-1 text-[12px] font-medium border-0 bg-transparent cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed hover:bg-black/[0.05] dark:hover:bg-white/[0.08]"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Restart</span>
              </button>
            </div>
          )}

          {/* Menubar-matched Capsule Search with smooth morph animation */}
          <motion.div
            data-activity-shiny-btn="true"
            data-window-no-drag="true"
            role={searchOpen ? undefined : "button"}
            tabIndex={searchOpen ? undefined : 0}
            aria-label={searchOpen ? undefined : "Search"}
            onClick={() => {
              if (!searchOpen) setSearchOpen(true);
            }}
            onKeyDown={(e) => {
              if (!searchOpen && (e.key === "Enter" || e.key === " ")) {
                e.preventDefault();
                setSearchOpen(true);
              }
            }}
            initial={false}
            animate={{
              width: searchOpen ? 184 : 30,
              paddingLeft: searchOpen ? 12 : 7.5,
              paddingRight: searchOpen ? 10 : 7.5,
            }}
            transition={
              settings.reduceAllMotion
                ? { duration: 0 }
                : { type: "spring", stiffness: 460, damping: 34, mass: 0.72 }
            }
            className={`relative menubar-search-capsule h-[30px] rounded-full flex items-center gap-2 shrink-0 overflow-hidden ${
              searchOpen ? "" : "cursor-pointer"
            } ${
              isLightMode
                ? "text-[#111827]/75 hover:text-[#111827]"
                : "text-white/85 hover:text-white"
            }`}
          >
            <SearchSparkle className="w-[15px] h-[15px] shrink-0 opacity-90" />
            <AnimatePresence initial={false}>
              {searchOpen && (
                <motion.div
                  key="activity-search-input-wrap"
                  initial={settings.reduceAllMotion ? false : { opacity: 0, x: 6 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={settings.reduceAllMotion ? { opacity: 0 } : { opacity: 0, x: 6 }}
                  transition={{ duration: 0.14, ease: [0.22, 1, 0.36, 1] }}
                  className="flex items-center gap-1.5 flex-1 min-w-0"
                >
                  <input
                    ref={searchInputRef}
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Escape") {
                        setSearchQuery("");
                        setSearchOpen(false);
                      }
                    }}
                    placeholder="Search"
                    aria-label="Search Activity Monitor"
                    className={`w-full min-w-0 bg-transparent border-0 outline-none text-[12px] ${
                      isLightMode
                        ? "text-[#111827] placeholder:text-[#111827]/65"
                        : "text-white placeholder:text-white/70"
                    }`}
                  />
                  <button
                    type="button"
                    data-activity-plain-btn="true"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSearchQuery("");
                      setSearchOpen(false);
                    }}
                    aria-label="Close search"
                    className="w-4 h-4 rounded-full flex items-center justify-center opacity-60 hover:opacity-100 cursor-pointer border-0 bg-transparent shrink-0"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        </header>

        {/* Main Scrollable Viewport with Rubber-Band Bounce */}
        <div ref={mainScrollRef} className="flex-1 min-h-0 overflow-y-auto overscroll-y-contain">
          <div ref={mainBounceRef} className="min-h-full flex flex-col">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={section}
                {...getTabSlideMotionProps(
                  settings.reduceAllMotion || settings.animateControls === false,
                )}
                className="flex-1 min-h-full flex flex-col"
              >
                {/* PROCESSES (Searcher-style compact list view) */}
                {section === "processes" && (
                  <div className="min-w-[610px] w-full flex-1 flex flex-col pb-2">
                    <div className="h-[26px] px-4 grid grid-cols-[minmax(190px,1.9fr)_74px_76px_96px_84px_88px] items-center gap-2 border-b border-black/[0.08] dark:border-white/[0.1] text-[11.5px] font-medium text-black/55 dark:text-white/55 shrink-0 sticky top-0 activity-list-header z-10">
                      <button
                        type="button"
                        data-activity-col-header="true"
                        onClick={() => handleSortClick("name")}
                        className="flex items-center gap-1 cursor-pointer bg-transparent border-0 p-0 text-left text-inherit hover:text-black dark:hover:text-white"
                      >
                        <span>Name</span>
                        {sortIndicator("name")}
                      </button>
                      <button
                        type="button"
                        data-activity-col-header="true"
                        onClick={() => handleSortClick("status")}
                        className="flex items-center justify-center gap-0.5 cursor-pointer bg-transparent border-0 p-0 text-inherit hover:text-black dark:hover:text-white"
                      >
                        <span>Status</span>
                        {sortIndicator("status")}
                      </button>
                      <button
                        type="button"
                        data-activity-col-header="true"
                        onClick={() => handleSortClick("cpu")}
                        className="flex items-center justify-end gap-1 cursor-pointer bg-transparent border-0 p-0 text-right text-inherit hover:text-black dark:hover:text-white"
                      >
                        <span className="tabular-nums">CPU {snapshot.totals.cpuPercent}%</span>
                        {sortIndicator("cpu")}
                      </button>
                      <button
                        type="button"
                        data-activity-col-header="true"
                        onClick={() => handleSortClick("memory")}
                        className="flex items-center justify-end gap-1 cursor-pointer bg-transparent border-0 p-0 text-right text-inherit hover:text-black dark:hover:text-white"
                      >
                        <span className="tabular-nums">
                          Memory {snapshot.totals.memoryPercent}%
                        </span>
                        {sortIndicator("memory")}
                      </button>
                      <button
                        type="button"
                        data-activity-col-header="true"
                        onClick={() => handleSortClick("disk")}
                        className="flex items-center justify-end gap-1 cursor-pointer bg-transparent border-0 p-0 text-right text-inherit hover:text-black dark:hover:text-white"
                      >
                        <span className="tabular-nums">Disk {snapshot.totals.diskPercent}%</span>
                        {sortIndicator("disk")}
                      </button>
                      <button
                        type="button"
                        data-activity-col-header="true"
                        onClick={() => handleSortClick("network")}
                        className="flex items-center justify-end gap-1 cursor-pointer bg-transparent border-0 p-0 text-right text-inherit hover:text-black dark:hover:text-white"
                      >
                        <span className="tabular-nums">
                          Network {snapshot.totals.networkPercent}%
                        </span>
                        {sortIndicator("network")}
                      </button>
                    </div>

                    <div className="flex-1 py-0.5">
                      {groupByType ? (
                        <>
                          <div className="px-4 pt-2 pb-1 text-[11px] font-semibold tracking-tight text-black/45 dark:text-white/45">
                            Applications ({appProcesses.length})
                          </div>
                          {appProcesses.length === 0 ? (
                            <div className="px-4 py-2 text-[12px] opacity-50">
                              No open application windows match.
                            </div>
                          ) : (
                            appProcesses.map((proc, idx) => renderProcessRow(proc, idx))
                          )}
                          <div className="px-4 pt-3 pb-1 text-[11px] font-semibold tracking-tight text-black/45 dark:text-white/45">
                            Background Processes ({bgProcesses.length})
                          </div>
                          {bgProcesses.map((proc, idx) => renderProcessRow(proc, idx))}
                        </>
                      ) : (
                        flatProcesses.map((proc, idx) => renderProcessRow(proc, idx))
                      )}
                    </div>
                  </div>
                )}

                {/* PERFORMANCE */}
                {section === "performance" && (
                  <div className="px-6 py-4 space-y-5 max-w-[920px] w-full mx-auto">
                    {/* Device Selector Pill Cards */}
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
                      {(Object.keys(perfMeta) as PerfDeviceId[]).map((id) => {
                        const meta = perfMeta[id];
                        const Icon = meta.icon;
                        const active = perfDevice === id;
                        const lastVal = meta.values[meta.values.length - 1] ?? 0;
                        return (
                          <button
                            key={id}
                            type="button"
                            onClick={() => setPerfDevice(id)}
                            className={`p-2.5 rounded-[12px] text-left cursor-pointer transition-all activity-monitor-card ${
                              active
                                ? "ring-2 ring-[#007aff] dark:ring-[#0a84ff]"
                                : "opacity-85 hover:opacity-100"
                            }`}
                          >
                            <div className="flex items-center justify-between gap-1.5 mb-2">
                              <span className="flex items-center gap-1.5 text-[12px] font-semibold truncate">
                                <Icon className="w-3.5 h-3.5 shrink-0 opacity-75" />
                                {meta.title}
                              </span>
                              <span className="text-[11.5px] font-semibold tabular-nums">
                                {Math.round(lastVal)}%
                              </span>
                            </div>
                            <div className="h-[34px] rounded-[6px] overflow-hidden bg-black/[0.03] dark:bg-black/25">
                              <SparklineChart
                                values={meta.values.slice(-24)}
                                stroke={meta.stroke}
                                fill={meta.fill}
                                height={34}
                                showGrid={false}
                              />
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    {/* Large Live Graph */}
                    <div className="activity-monitor-card rounded-[14px] p-4 space-y-3">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <div>
                          <h2 className="text-[20px] font-semibold tracking-tight leading-tight">
                            {activePerf.title}
                          </h2>
                          <p className="text-[12px] opacity-60">{activePerf.subtitle}</p>
                        </div>
                        <div className="text-[22px] font-semibold tabular-nums tracking-tight">
                          {activePerf.primaryStat}
                        </div>
                      </div>
                      <div className="h-[220px] rounded-[9px] border border-black/[0.06] dark:border-white/[0.08] overflow-hidden bg-black/[0.025] dark:bg-black/25">
                        <SparklineChart
                          values={activePerf.values}
                          stroke={activePerf.stroke}
                          fill={activePerf.fill}
                          height={220}
                        />
                      </div>
                      <div className="flex items-center justify-between text-[11px] opacity-55">
                        <span>60 seconds ago</span>
                        <span>Now</span>
                      </div>
                    </div>

                    {/* Spec Grid */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      {activePerf.stats.map((st) => (
                        <div
                          key={st.label}
                          className="activity-monitor-card rounded-[12px] px-3.5 py-3"
                        >
                          <div className="text-[11px] opacity-55">{st.label}</div>
                          <div className="text-[15.5px] font-semibold tabular-nums mt-0.5 truncate">
                            {st.value}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* APP HISTORY (Searcher-style list view) */}
                {section === "app-history" && (
                  <div className="w-full flex-1 flex flex-col pb-2">
                    <div className="h-[26px] px-4 grid grid-cols-[1.5fr_100px_100px_100px_100px] items-center gap-2 border-b border-black/[0.08] dark:border-white/[0.1] text-[11.5px] font-medium text-black/55 dark:text-white/55 shrink-0 sticky top-0 activity-list-header z-10">
                      <div>Name</div>
                      <div className="text-right">CPU Time</div>
                      <div className="text-right">Network</div>
                      <div className="text-right">Tile</div>
                      <div className="text-right">Storage</div>
                    </div>
                    <div className="flex-1 py-0.5">
                      {filteredAppHistory.map((item, idx) => (
                        <div
                          key={item.id}
                          className={`h-[26px] mx-1.5 px-2.5 grid grid-cols-[1.5fr_100px_100px_100px_100px] items-center gap-2 rounded-[5px] text-[12.5px] cursor-default ${
                            idx % 2 === 1 ? "bg-black/[0.025] dark:bg-white/[0.03]" : ""
                          }`}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <StartMenuRouteIcon route={item.route} className="w-[15px] h-[15px]" />
                            <span className="truncate font-normal">{item.name}</span>
                          </div>
                          <div className="text-right tabular-nums text-[12px] text-black/60 dark:text-white/60">
                            {formatCpuTime(item.cpuSeconds)}
                          </div>
                          <div className="text-right tabular-nums text-[12px] text-black/60 dark:text-white/60">
                            {item.networkMb.toFixed(1)} MB
                          </div>
                          <div className="text-right tabular-nums text-[12px] text-black/60 dark:text-white/60">
                            {item.tileMb.toFixed(1)} MB
                          </div>
                          <div className="text-right tabular-nums text-[12px] text-black/60 dark:text-white/60">
                            {item.storageMb.toFixed(1)} MB
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* STARTUP APPS (Searcher-style list view) */}
                {section === "startup" && (
                  <div className="w-full flex-1 flex flex-col pb-2">
                    <div className="h-[26px] px-4 grid grid-cols-[1.6fr_1.2fr_100px_120px] items-center gap-2 border-b border-black/[0.08] dark:border-white/[0.1] text-[11.5px] font-medium text-black/55 dark:text-white/55 shrink-0 sticky top-0 activity-list-header z-10">
                      <div>Name</div>
                      <div>Publisher</div>
                      <div>Status</div>
                      <div className="text-right">Impact</div>
                    </div>
                    <div className="flex-1 py-0.5">
                      {filteredStartupApps.map((item, idx) => {
                        const active = selectedStartupId === item.id;
                        return (
                          <div
                            key={item.id}
                            role="row"
                            aria-selected={active}
                            onClick={() => setSelectedStartupId(item.id)}
                            onDoubleClick={() => taskManagerStore.toggleStartupApp(item.id)}
                            className={`h-[26px] mx-1.5 px-2.5 grid grid-cols-[1.6fr_1.2fr_100px_120px] items-center gap-2 rounded-[5px] text-[12.5px] cursor-default ${
                              active
                                ? "bg-[#007aff] text-white"
                                : idx % 2 === 1
                                  ? "bg-black/[0.025] dark:bg-white/[0.03]"
                                  : ""
                            }`}
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              {item.route ? (
                                <StartMenuRouteIcon
                                  route={item.route}
                                  className="w-[15px] h-[15px]"
                                />
                              ) : (
                                <AppWindow className="w-3.5 h-3.5 opacity-75" />
                              )}
                              <span className="truncate font-normal">{item.name}</span>
                            </div>
                            <div
                              className={`truncate text-[12px] ${
                                active ? "text-white/95" : "text-black/60 dark:text-white/60"
                              }`}
                            >
                              {item.publisher}
                            </div>
                            <div>
                              <button
                                type="button"
                                data-activity-plain-btn="true"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  taskManagerStore.toggleStartupApp(item.id);
                                }}
                                className={`px-2 py-[1px] rounded-full text-[11px] font-medium border-0 cursor-pointer ${
                                  active
                                    ? "bg-white/25 text-white"
                                    : item.status === "Enabled"
                                      ? "bg-[#34c759]/18 text-[#1e8e3e] dark:text-[#30d158]"
                                      : "bg-black/[0.07] dark:bg-white/[0.12] opacity-70"
                                }`}
                              >
                                {item.status}
                              </button>
                            </div>
                            <div
                              className={`text-right text-[12px] ${
                                active ? "text-white/95" : "text-black/60 dark:text-white/60"
                              }`}
                            >
                              {item.impact}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* USERS (Searcher-style list view) */}
                {section === "users" && (
                  <div className="w-full flex-1 flex flex-col pb-2">
                    <div className="h-[26px] px-4 grid grid-cols-[1.6fr_84px_76px_96px_80px_84px] items-center gap-2 border-b border-black/[0.08] dark:border-white/[0.1] text-[11.5px] font-medium text-black/55 dark:text-white/55 shrink-0 sticky top-0 activity-list-header z-10">
                      <div>User</div>
                      <div>Status</div>
                      <div className="text-right">CPU</div>
                      <div className="text-right">Memory</div>
                      <div className="text-right">Disk</div>
                      <div className="text-right">Network</div>
                    </div>
                    <div className="flex-1 py-0.5">
                      <div
                        onClick={() => setUserExpanded((v) => !v)}
                        className="h-[26px] mx-1.5 px-2.5 grid grid-cols-[1.6fr_84px_76px_96px_80px_84px] items-center gap-2 rounded-[5px] text-[12.5px] font-medium cursor-default hover:bg-black/[0.03] dark:hover:bg-white/[0.05]"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          {userExpanded ? (
                            <ChevronDown className="w-3 h-3 opacity-60 shrink-0" />
                          ) : (
                            <ChevronRight className="w-3 h-3 opacity-60 shrink-0" />
                          )}
                          {accountProfile.avatarUrl ? (
                            <img
                              src={accountProfile.avatarUrl}
                              alt={accountProfile.displayName}
                              className="w-4 h-4 rounded-full object-cover shrink-0"
                            />
                          ) : (
                            <Users className="w-3.5 h-3.5 opacity-75 shrink-0" />
                          )}
                          <span className="truncate">{accountProfile.displayName}</span>
                        </div>
                        <div className="text-[11.5px] text-[#34c759] font-medium">Active</div>
                        <div className="text-right tabular-nums text-[12px] text-black/60 dark:text-white/60">
                          {snapshot.totals.cpuPercent}%
                        </div>
                        <div className="text-right tabular-nums text-[12px] text-black/60 dark:text-white/60">
                          {(snapshot.totals.memoryUsedGb * 1024).toFixed(0)} MB
                        </div>
                        <div className="text-right tabular-nums text-[12px] text-black/60 dark:text-white/60">
                          {snapshot.totals.diskPercent}%
                        </div>
                        <div className="text-right tabular-nums text-[12px] text-black/60 dark:text-white/60">
                          {snapshot.totals.networkPercent}%
                        </div>
                      </div>
                      {userExpanded &&
                        appProcesses.map((proc, idx) => (
                          <div
                            key={`usr-${proc.id}`}
                            className={`h-[26px] mx-1.5 px-2.5 grid grid-cols-[1.6fr_84px_76px_96px_80px_84px] items-center gap-2 rounded-[5px] text-[12px] ${
                              idx % 2 === 0 ? "bg-black/[0.025] dark:bg-white/[0.03]" : ""
                            }`}
                          >
                            <div className="flex items-center gap-2 pl-6 min-w-0">
                              {proc.route && (
                                <StartMenuRouteIcon
                                  route={proc.route}
                                  className="w-[15px] h-[15px]"
                                />
                              )}
                              <span className="truncate">{proc.name}</span>
                            </div>
                            <div className="text-[11.5px] text-black/60 dark:text-white/60 capitalize">
                              {proc.status}
                            </div>
                            <div className="text-right tabular-nums text-black/60 dark:text-white/60">
                              {proc.cpu.toFixed(1)}%
                            </div>
                            <div className="text-right tabular-nums text-black/60 dark:text-white/60">
                              {proc.memoryMb.toFixed(1)} MB
                            </div>
                            <div className="text-right tabular-nums text-black/60 dark:text-white/60">
                              {proc.diskMbps.toFixed(1)} MB/s
                            </div>
                            <div className="text-right tabular-nums text-black/60 dark:text-white/60">
                              {proc.networkMbps.toFixed(1)} Mbps
                            </div>
                          </div>
                        ))}
                    </div>
                  </div>
                )}

                {/* DETAILS (Searcher-style list view) */}
                {section === "details" && (
                  <div className="min-w-[680px] w-full flex-1 flex flex-col pb-2">
                    <div className="h-[26px] px-4 grid grid-cols-[1.4fr_72px_92px_112px_64px_96px_1.3fr] items-center gap-2 border-b border-black/[0.08] dark:border-white/[0.1] text-[11.5px] font-medium text-black/55 dark:text-white/55 shrink-0 sticky top-0 activity-list-header z-10">
                      <div>Name</div>
                      <div className="text-right">PID</div>
                      <div className="pl-2">Status</div>
                      <div>User</div>
                      <div className="text-right">CPU</div>
                      <div className="text-right">Memory</div>
                      <div className="pl-3">Description</div>
                    </div>
                    <div className="flex-1 py-0.5">
                      {flatProcesses.map((proc, idx) => {
                        const active = selectedProcessId === proc.id;
                        return (
                          <div
                            key={`det-${proc.id}`}
                            onClick={() => setSelectedProcessId(proc.id)}
                            className={`h-[26px] mx-1.5 px-2.5 grid grid-cols-[1.4fr_72px_92px_112px_64px_96px_1.3fr] items-center gap-2 rounded-[5px] text-[12.5px] cursor-default ${
                              active
                                ? "bg-[#007aff] text-white"
                                : idx % 2 === 1
                                  ? "bg-black/[0.025] dark:bg-white/[0.03]"
                                  : ""
                            }`}
                          >
                            <div className="truncate font-normal">
                              {proc.name.toLowerCase().replace(/\s+/g, "")}.app
                            </div>
                            <div
                              className={`text-right tabular-nums text-[12px] ${
                                active ? "text-white/95" : "text-black/60 dark:text-white/60"
                              }`}
                            >
                              {proc.pid}
                            </div>
                            <div
                              className={`pl-2 capitalize text-[12px] ${
                                active ? "text-white/95" : "text-black/60 dark:text-white/60"
                              }`}
                            >
                              {proc.status}
                            </div>
                            <div
                              className={`truncate text-[12px] ${
                                active ? "text-white/95" : "text-black/60 dark:text-white/60"
                              }`}
                            >
                              {accountProfile.displayName}
                            </div>
                            <div
                              className={`text-right tabular-nums text-[12px] ${
                                active ? "text-white/95" : "text-black/60 dark:text-white/60"
                              }`}
                            >
                              {proc.cpu.toFixed(1)}%
                            </div>
                            <div
                              className={`text-right tabular-nums text-[12px] ${
                                active ? "text-white/95" : "text-black/60 dark:text-white/60"
                              }`}
                            >
                              {Math.round(proc.memoryMb * 1024).toLocaleString()} K
                            </div>
                            <div
                              className={`pl-3 truncate text-[12px] ${
                                active ? "text-white/95" : "text-black/60 dark:text-white/60"
                              }`}
                            >
                              {proc.description}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* SERVICES (Searcher-style list view) */}
                {section === "services" && (
                  <div className="min-w-[610px] w-full flex-1 flex flex-col pb-2">
                    <div className="h-[26px] px-4 grid grid-cols-[1.2fr_72px_1.8fr_92px_110px] items-center gap-2 border-b border-black/[0.08] dark:border-white/[0.1] text-[11.5px] font-medium text-black/55 dark:text-white/55 shrink-0 sticky top-0 activity-list-header z-10">
                      <div>Name</div>
                      <div className="text-right">PID</div>
                      <div className="pl-3">Description</div>
                      <div>Status</div>
                      <div>Group</div>
                    </div>
                    <div className="flex-1 py-0.5">
                      {filteredServices.map((svc, idx) => {
                        const active = selectedServiceName === svc.name;
                        return (
                          <div
                            key={svc.name}
                            role="row"
                            aria-selected={active}
                            onClick={() => setSelectedServiceName(svc.name)}
                            className={`h-[26px] mx-1.5 px-2.5 grid grid-cols-[1.2fr_72px_1.8fr_92px_110px] items-center gap-2 rounded-[5px] text-[12.5px] cursor-default ${
                              active
                                ? "bg-[#007aff] text-white"
                                : idx % 2 === 1
                                  ? "bg-black/[0.025] dark:bg-white/[0.03]"
                                  : ""
                            }`}
                          >
                            <div className="flex items-center gap-2 min-w-0 font-normal">
                              <Server className="w-3.5 h-3.5 opacity-65 shrink-0" />
                              <span className="truncate">{svc.name}</span>
                            </div>
                            <div
                              className={`text-right tabular-nums text-[12px] ${
                                active ? "text-white/95" : "text-black/60 dark:text-white/60"
                              }`}
                            >
                              {svc.pid ?? "—"}
                            </div>
                            <div
                              className={`pl-3 truncate text-[12px] ${
                                active ? "text-white/95" : "text-black/60 dark:text-white/60"
                              }`}
                            >
                              {svc.description}
                            </div>
                            <div>
                              <span
                                className={`px-2 py-[1px] rounded-full text-[11px] font-medium ${
                                  active
                                    ? "bg-white/25 text-white"
                                    : svc.status === "Running"
                                      ? "bg-[#34c759]/18 text-[#1e8e3e] dark:text-[#30d158]"
                                      : "bg-black/[0.07] dark:bg-white/[0.12] opacity-65"
                                }`}
                              >
                                {svc.status}
                              </span>
                            </div>
                            <div
                              className={`truncate text-[12px] ${
                                active ? "text-white/95" : "text-black/60 dark:text-white/60"
                              }`}
                            >
                              {svc.group}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* SETTINGS (System Preferences-style cards + oval toggles) */}
                {section === "settings" && (
                  <div className="px-6 py-4 max-w-[680px] w-full mx-auto space-y-5">
                    <div className="space-y-2">
                      <h2 className="text-[13px] font-bold px-1">Update Frequency</h2>
                      <MonitorCard>
                        <MonitorRow
                          title="Real-time update speed"
                          description="Controls how often telemetry graphs and rows refresh."
                        >
                          <div className="inline-flex p-0.5 rounded-full bg-black/[0.07] dark:bg-white/[0.1]">
                            {SPEED_OPTIONS.map((opt) => {
                              const active = snapshot.prefs.updateSpeed === opt.value;
                              return (
                                <button
                                  key={opt.value}
                                  type="button"
                                  onClick={() =>
                                    taskManagerStore.updatePrefs({ updateSpeed: opt.value })
                                  }
                                  className={`px-2.5 h-[26px] rounded-full text-[11.5px] font-medium border-0 cursor-pointer transition-colors ${
                                    active
                                      ? "bg-white dark:bg-white/25 text-[#111827] dark:text-white shadow-sm"
                                      : "bg-transparent opacity-70 hover:opacity-100"
                                  }`}
                                >
                                  {opt.label}
                                </button>
                              );
                            })}
                          </div>
                        </MonitorRow>
                      </MonitorCard>
                    </div>

                    <div className="space-y-2">
                      <h2 className="text-[13px] font-bold px-1">Display Options</h2>
                      <MonitorCard>
                        <MonitorRow
                          title="Default start page"
                          description="Section opened automatically when Activity Monitor launches."
                        >
                          <select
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
                            className="h-[28px] px-2.5 rounded-[7px] text-[12px] bg-black/[0.06] dark:bg-white/[0.12] border border-black/[0.08] dark:border-white/[0.14] outline-none cursor-pointer"
                          >
                            <option value="processes">Processes</option>
                            <option value="performance">Performance</option>
                            <option value="app-history">App History</option>
                            <option value="startup">Startup Apps</option>
                            <option value="users">Users</option>
                            <option value="details">Details</option>
                            <option value="services">Services</option>
                          </select>
                        </MonitorRow>
                        <MonitorRow
                          title="Show heat map"
                          description="Tint CPU, Memory, Disk, and Network cells by usage intensity."
                        >
                          <MacOvalToggle
                            checked={snapshot.prefs.showHeatMap}
                            label="Show heat map"
                            onChange={(next) => taskManagerStore.updatePrefs({ showHeatMap: next })}
                          />
                        </MonitorRow>
                        <MonitorRow
                          title="Expand sub-processes by default"
                          description="Automatically show child worker rows under grouped apps."
                        >
                          <MacOvalToggle
                            checked={snapshot.prefs.alwaysShowSubProcesses}
                            label="Expand sub-processes by default"
                            onChange={(next) =>
                              taskManagerStore.updatePrefs({ alwaysShowSubProcesses: next })
                            }
                          />
                        </MonitorRow>
                      </MonitorCard>
                    </div>

                    <div className="space-y-2">
                      <h2 className="text-[13px] font-bold px-1">Data & Reset</h2>
                      <MonitorCard>
                        <MonitorRow
                          title="App usage history"
                          description={`${snapshot.processes.length} process groups · ${snapshot.services.length} services tracked`}
                        >
                          <button
                            type="button"
                            onClick={() => {
                              taskManagerStore.clearAppHistory();
                              showAppToast("Cleared application usage history", {
                                appName: "Activity Monitor",
                              });
                            }}
                            className="h-[28px] px-3 rounded-full text-[12px] font-medium bg-black/[0.07] dark:bg-white/[0.12] hover:bg-black/[0.11] dark:hover:bg-white/[0.18] border-0 cursor-pointer"
                          >
                            Clear History
                          </button>
                        </MonitorRow>
                        <MonitorRow title="Restore default preferences">
                          <button
                            type="button"
                            onClick={() => {
                              taskManagerStore.resetPrefs();
                              showAppToast("Activity Monitor settings reset to defaults", {
                                appName: "Activity Monitor",
                              });
                            }}
                            className="h-[28px] px-3 rounded-full text-[12px] font-medium bg-black/[0.07] dark:bg-white/[0.12] hover:bg-black/[0.11] dark:hover:bg-white/[0.18] border-0 cursor-pointer"
                          >
                            Reset
                          </button>
                        </MonitorRow>
                      </MonitorCard>
                    </div>

                    <div className="space-y-2">
                      <h2 className="text-[13px] font-bold px-1">About</h2>
                      <MonitorCard>
                        <button
                          type="button"
                          onClick={() => setAboutExpanded((v) => !v)}
                          className="w-full px-4 py-3 flex items-center justify-between gap-3 text-left border-0 bg-transparent cursor-pointer hover:bg-black/[0.025] dark:hover:bg-white/[0.04]"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <Info className="w-4 h-4 opacity-70 shrink-0" />
                            <div>
                              <div className="text-[13px] font-medium">Activity Monitor</div>
                              <div className="text-[11.5px] opacity-55">
                                Sodium System Telemetry · Liquid Glass Edition
                              </div>
                            </div>
                          </div>
                          {aboutExpanded ? (
                            <ChevronUp className="w-4 h-4 opacity-55 shrink-0" />
                          ) : (
                            <ChevronDown className="w-4 h-4 opacity-55 shrink-0" />
                          )}
                        </button>
                        {aboutExpanded && (
                          <button
                            type="button"
                            onClick={() => navigate?.("/system-settings")}
                            className="w-full px-11 py-2.5 flex items-center justify-between text-[12.5px] border-0 bg-transparent cursor-pointer hover:bg-black/[0.025] dark:hover:bg-white/[0.04]"
                          >
                            <span>Open System Preferences</span>
                            <ExternalLink className="w-3.5 h-3.5 opacity-60" />
                          </button>
                        )}
                      </MonitorCard>
                    </div>
                  </div>
                )}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>

        {/* Bottom Status Bar (matching Searcher's bottom pathbar) */}
        <footer className="h-[28px] px-3.5 border-t border-black/[0.07] dark:border-white/[0.09] flex items-center gap-3 text-[11.5px] text-black/65 dark:text-white/65 shrink-0 activity-statusbar-surface">
          <span className="tabular-nums">
            CPU{" "}
            <strong className="font-semibold text-black/85 dark:text-white/90">
              {snapshot.totals.cpuPercent}%
            </strong>
          </span>
          <span className="tabular-nums">
            Memory{" "}
            <strong className="font-semibold text-black/85 dark:text-white/90">
              {snapshot.totals.memoryUsedGb.toFixed(1)}/{snapshot.totals.memoryTotalGb.toFixed(0)}{" "}
              GB
            </strong>
          </span>
          <span className="tabular-nums hidden sm:inline">
            Processes{" "}
            <strong className="font-semibold text-black/85 dark:text-white/90">
              {snapshot.totals.processCount}
            </strong>
          </span>
          <span className="tabular-nums hidden md:inline">
            Uptime {formatUptime(snapshot.totals.uptimeSeconds)}
          </span>

          <div ref={speedMenuRef} className="relative ml-auto">
            <button
              type="button"
              onClick={() => setSpeedMenuOpen((p) => !p)}
              className="flex items-center gap-1 capitalize hover:text-black dark:hover:text-white cursor-pointer border-0 bg-transparent p-0 text-[11.5px]"
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  snapshot.prefs.updateSpeed === "paused" ? "bg-[#ff9500]" : "bg-[#34c759]"
                }`}
              />
              <span>{snapshot.prefs.updateSpeed}</span>
              <ChevronUp className="w-3 h-3 opacity-55" />
            </button>

            <AnimatePresence>
              {speedMenuOpen && (
                <div className="fluent-context-menu-wrapper absolute right-0 bottom-[26px] z-50 pointer-events-auto">
                  <motion.div
                    role="menu"
                    aria-label="Update speed"
                    {...getContextMenuMotionProps(animateMenus, "up")}
                    style={flyoutPanelStyle}
                    className={`w-[140px] p-1 ${flyoutPanelClassName} fluent-context-menu shadow-none`}
                  >
                    {SPEED_OPTIONS.map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          taskManagerStore.updatePrefs({ updateSpeed: opt.value });
                          setSpeedMenuOpen(false);
                        }}
                        className="group w-full h-[30px] px-2.5 rounded-[6px] flex items-center justify-between text-[12.5px] font-medium cursor-pointer border-0 hover:bg-[#2170CC] hover:text-white"
                      >
                        <span>{opt.label}</span>
                        {snapshot.prefs.updateSpeed === opt.value && (
                          <Check className="w-3.5 h-3.5 shrink-0 text-[#007aff] group-hover:text-white" />
                        )}
                      </button>
                    ))}
                  </motion.div>
                </div>
              )}
            </AnimatePresence>
          </div>
        </footer>
      </div>

      {/* Right-Click Context Menu */}
      <AnimatePresence>
        {contextMenu && (
          <WindowsContextMenu
            x={contextMenu.x}
            y={contextMenu.y}
            ariaLabel={`${contextMenu.process.name} options`}
            onClose={() => setContextMenu(null)}
            items={((): WindowsContextMenuItem[] => {
              const proc = contextMenu.process;
              const items: WindowsContextMenuItem[] = [];
              if (proc.category === "app") {
                items.push({
                  id: "focus",
                  label: "Switch to",
                  icon: <ExternalLink className="w-4 h-4" />,
                  onSelect: () => taskManagerStore.focusTask(proc.id),
                });
              }
              if (proc.subProcesses.length > 0) {
                items.push({
                  id: "toggle-expand",
                  label: expandedProcessIds.has(proc.id) ? "Collapse" : "Expand",
                  icon: <ListTree className="w-4 h-4" />,
                  onSelect: () => toggleExpandRow(proc.id),
                });
              }
              items.push({
                id: "efficiency",
                label: proc.status === "efficiency" ? "Disable Efficiency mode" : "Efficiency mode",
                icon: <Leaf className="w-4 h-4" />,
                onSelect: () => handleToggleEfficiency(proc.id),
              });
              items.push({ id: "div-end", divider: true });
              items.push({
                id: "end-task",
                label: proc.isCritical ? "Restart process" : "End task",
                danger: !proc.isCritical,
                icon: proc.isCritical ? (
                  <RotateCcw className="w-4 h-4" />
                ) : (
                  <OctagonX className="w-4 h-4" />
                ),
                onSelect: () => handleEndTask(proc.id),
              });
              return items;
            })()}
          />
        )}
      </AnimatePresence>

      {/* Run New Task Modal */}
      <AnimatePresence>
        {runModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setRunModalOpen(false)}
            className="absolute inset-0 bg-black/35 backdrop-blur-sm z-50 flex items-center justify-center p-6"
          >
            <motion.form
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
              onSubmit={handleRunNewTaskSubmit}
              className="w-full max-w-[420px] rounded-[18px] overflow-hidden flower-popover p-5 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-[15px] font-semibold">Run new task</h3>
                <button
                  type="button"
                  onClick={() => setRunModalOpen(false)}
                  className="w-6 h-6 rounded-full flex items-center justify-center cursor-pointer border-0 bg-transparent hover:bg-black/10 dark:hover:bg-white/15"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <input
                ref={runInputRef}
                value={runInput}
                onChange={(e) => setRunInput(e.target.value)}
                placeholder="Type an app name or route (e.g. searcher, calc)"
                className="w-full h-[36px] px-3 rounded-[9px] text-[13px] bg-black/[0.06] dark:bg-white/[0.12] border border-black/[0.1] dark:border-white/[0.15] outline-none"
              />
              <div className="flex flex-wrap gap-1.5">
                {QUICK_LAUNCH_PRESETS.map((preset) => (
                  <button
                    key={preset.cmd}
                    type="button"
                    onClick={() => setRunInput(preset.cmd)}
                    className="h-[24px] px-2.5 rounded-full text-[11px] font-medium bg-black/[0.06] dark:bg-white/[0.12] hover:bg-black/[0.12] dark:hover:bg-white/[0.2] border-0 cursor-pointer"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setRunModalOpen(false)}
                  className="h-[30px] px-3.5 rounded-full text-[12px] font-medium bg-black/[0.06] dark:bg-white/[0.12] border-0 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="h-[30px] px-4 rounded-full text-[12px] font-medium bg-[#007aff] text-white border-0 cursor-pointer hover:brightness-110"
                >
                  Run
                </button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
