import React, { useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  Copy,
  HelpCircle,
  Plus,
  Terminal,
  Trash2,
  X,
} from "@/sparkle/components/FluentRegularIcons";
import { useSettings, type SystemSettings } from "../hooks/useSettings";
import { getViveFeatures, findViveFeatureById } from "../utils/viveFeatures";
import {
  getOsAppCatalog,
  isAppUninstallable,
  isAppUninstalled,
  reinstallApp,
  uninstallApp,
} from "../services/appInstallStore";
import { type StartAppDef } from "../data/startApps";
import { showAppToast } from "../utils/toast";
import { useRubberBandBounce } from "../hooks/useRubberBandBounce";
import { WindowTitleBarPortalContext } from "../components/WindowFrame";
import { MacOSDirectCommandIcon } from "../components/MacOSFramedIcons";

interface ConsoleDirectProps {
  navigate?: ((route: string, state?: unknown) => void) | undefined;
  onClose?: (() => void) | undefined;
}

interface ConsoleLine {
  text: string;
  tone?: "default" | "muted" | "success" | "error" | "accent" | "warning";
  prefillCommand?: string;
}

interface ConsoleEntry {
  id: string;
  command?: string;
  prompt?: string;
  lines: ConsoleLine[];
}

interface ConsoleTab {
  id: string;
  title: string;
  shell: "cmd" | "sh";
  entries: ConsoleEntry[];
  history: string[];
  historyIdx: number;
  input: string;
}

interface CommandSuggestion {
  syntax: string;
  insertText: string;
  description: string;
}

const COMMAND_SUGGESTIONS: CommandSuggestion[] = [
  {
    syntax: "force enable/disable liquid glass",
    insertText: "force ",
    description: "Force enable or disable Liquid Glass",
  },
  {
    syntax: "install package <app name>",
    insertText: "install package ",
    description: "Install or reinstall an app package",
  },
  {
    syntax: "lock",
    insertText: "lock",
    description: "Lock the current session",
  },
  {
    syntax: "monitor info",
    insertText: "monitor info",
    description: "Display monitor and viewport details",
  },
  {
    syntax: "remove package <app name>",
    insertText: "remove package ",
    description: "Uninstall a removable app package",
  },
  {
    syntax: "restart",
    insertText: "restart",
    description: "Restart SodiumOS",
  },
  {
    syntax: "run <app name>",
    insertText: "run ",
    description: "Launch an installed app by name",
  },
  {
    syntax: "shutdown",
    insertText: "shutdown",
    description: "Shut down SodiumOS",
  },
  {
    syntax: "sleep",
    insertText: "sleep",
    description: "Put SodiumOS to sleep",
  },
  {
    syntax: "sodver",
    insertText: "sodver",
    description: "Open About Sodium window",
  },
  {
    syntax: "vivetool enable/disable id:",
    insertText: "vivetool enable id:",
    description: "Toggle a Vive feature by 8-digit ID",
  },
];

function buildCommandListLines(): ConsoleLine[] {
  return [
    { text: "Console Direct — Available Commands (A–Z):", tone: "accent" },
    ...COMMAND_SUGGESTIONS.map((s) => ({
      text: `  ${s.syntax.padEnd(36, " ")} ${s.description}`,
      prefillCommand: s.insertText,
    })),
  ];
}

function matchAppFromCatalog(rawQuery: string, catalog: StartAppDef[]): StartAppDef | null {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return null;
  const compactQ = q.replace(/[^a-z0-9]/g, "");

  return (
    catalog.find((app) => {
      const label = app.label.toLowerCase();
      const id = app.id.toLowerCase();
      const shortId = id.replace(/^app-/, "");
      const route = (app.route ?? "").toLowerCase().replace(/^\/+/, "");
      return label === q || id === q || shortId === q || route === q;
    }) ??
    catalog.find((app) => {
      const compactLabel = app.label.toLowerCase().replace(/[^a-z0-9]/g, "");
      const compactId = app.id
        .toLowerCase()
        .replace(/^app-/, "")
        .replace(/[^a-z0-9]/g, "");
      return compactLabel === compactQ || compactId === compactQ;
    }) ??
    catalog.find((app) => {
      const label = app.label.toLowerCase();
      const shortId = app.id.toLowerCase().replace(/^app-/, "");
      const keywords = app.keywords.toLowerCase();
      return label.includes(q) || shortId.includes(q) || keywords.split(/\s+/).includes(q);
    }) ??
    null
  );
}

export type LegacyLaunchTarget =
  | { kind: "route"; route: string; label: string }
  | { kind: "external"; url: string; label: string };

export const resolveLegacyLaunchTarget = (rawTarget: string): LegacyLaunchTarget | null => {
  const normalized = rawTarget.trim().toLowerCase().replace(/^\/+/, "");
  if (!normalized) return null;
  if (
    normalized === "photos" ||
    normalized === "photos-legacy" ||
    normalized === "photos (legacy)" ||
    normalized === "gallery"
  ) {
    return { kind: "route", route: "/gallery", label: "Photos (Legacy)" };
  }
  if (
    normalized === "spotlight" ||
    normalized === "spotlight-search" ||
    normalized === "spotlight search" ||
    normalized === "search"
  ) {
    return { kind: "route", route: "/search", label: "Spotlight Search" };
  }
  if (normalized === "discord") {
    return {
      kind: "external",
      url: "https://discord.gg/wcdjaDDayK",
      label: "Discord",
    };
  }
  return null;
};

function createWelcomeEntry(shell: "cmd" | "sh"): ConsoleEntry {
  return {
    id: `welcome-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    lines: [
      {
        text: "Console Direct [Version 27004.Milestone 2]",
        tone: "accent",
      },
      {
        text:
          shell === "cmd"
            ? "SodiumOS Command Shell — Click ? to view commands, Tab to autocomplete."
            : "sodium@macOS ~ — Interactive shell ready. Click ? to view commands.",
        tone: "muted",
      },
    ],
  };
}

function createTab(index: number, shell: "cmd" | "sh" = "cmd"): ConsoleTab {
  return {
    id: `tab-${Date.now()}-${index}-${Math.random().toString(36).slice(2, 6)}`,
    title: shell === "cmd" ? `Command Prompt` : `zsh — ~`,
    shell,
    entries: [createWelcomeEntry(shell)],
    history: [],
    historyIdx: -1,
    input: "",
  };
}

function getPromptString(shell: "cmd" | "sh"): string {
  return shell === "cmd" ? "C:\\Sodium>" : "sodium@macOS ~ %";
}

export const ConsoleDirect: React.FC<ConsoleDirectProps> = ({ navigate, onClose }) => {
  const { settings, updateSetting } = useSettings();
  const { isInsideWindowFrame } = useContext(WindowTitleBarPortalContext);
  const isLightMode = settings.theme === "light";

  const [tabs, setTabs] = useState<ConsoleTab[]>(() => [createTab(1, "cmd")]);
  const [activeTabId, setActiveTabId] = useState<string>(() => tabs[0]?.id ?? "");
  const [copied, setCopied] = useState(false);

  const tabCounterRef = useRef(2);
  const inputRef = useRef<HTMLInputElement>(null);
  const outputScrollRef = useRef<HTMLDivElement>(null);
  const outputBounceRef = useRef<HTMLDivElement>(null);
  const outputEndRef = useRef<HTMLDivElement>(null);

  useRubberBandBounce({
    scrollRef: outputScrollRef,
    contentRef: outputBounceRef,
    disabled: settings.reduceAllMotion,
  });

  const activeTab = useMemo(() => {
    return tabs.find((t) => t.id === activeTabId) ?? tabs[0];
  }, [tabs, activeTabId]);

  const updateActiveTab = useCallback(
    (updater: (tab: ConsoleTab) => ConsoleTab) => {
      setTabs((prev) => prev.map((t) => (t.id === activeTab?.id ? updater(t) : t)));
    },
    [activeTab?.id],
  );

  // Focus input on mount and when switching tabs
  useEffect(() => {
    const t = setTimeout(() => {
      inputRef.current?.focus();
    }, 60);
    return () => clearTimeout(t);
  }, [activeTab?.id]);

  // Keep output scrolled to bottom when new entries arrive
  useEffect(() => {
    outputEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [activeTab?.entries.length, activeTab?.id]);

  const launchRoute = useCallback(
    (route: string) => {
      if (navigate) {
        navigate(route);
      } else {
        window.dispatchEvent(new CustomEvent("vplay:launch-legacy-route", { detail: { route } }));
      }
    },
    [navigate],
  );

  const handleNewTab = useCallback(() => {
    const shell = activeTab?.shell ?? "cmd";
    const nextTab = createTab(tabCounterRef.current++, shell);
    setTabs((prev) => [...prev, nextTab]);
    setActiveTabId(nextTab.id);
  }, [activeTab?.shell]);

  const handleCloseTab = useCallback(
    (tabId: string) => {
      setTabs((prev) => {
        if (prev.length <= 1) {
          onClose?.();
          return prev;
        }
        const idx = prev.findIndex((t) => t.id === tabId);
        const next = prev.filter((t) => t.id !== tabId);
        if (activeTab?.id === tabId) {
          const fallback = next[Math.max(0, idx - 1)] ?? next[0];
          if (fallback) setActiveTabId(fallback.id);
        }
        return next;
      });
    },
    [activeTab?.id, onClose],
  );

  const handleToggleShell = useCallback(() => {
    updateActiveTab((tab) => {
      const nextShell: "cmd" | "sh" = tab.shell === "cmd" ? "sh" : "cmd";
      return {
        ...tab,
        shell: nextShell,
        title: nextShell === "cmd" ? "Command Prompt" : "zsh — ~",
        entries: [
          ...tab.entries,
          {
            id: `mode-${Date.now()}`,
            lines: [
              {
                text:
                  nextShell === "cmd"
                    ? "Switched prompt style to Command Prompt (C:\\Sodium>)."
                    : "Switched prompt style to macOS Terminal (sodium@macOS ~ %).",
                tone: "muted",
              },
            ],
          },
        ],
      };
    });
    inputRef.current?.focus();
  }, [updateActiveTab]);

  const handleClear = useCallback(() => {
    updateActiveTab((tab) => ({ ...tab, entries: [] }));
    inputRef.current?.focus();
  }, [updateActiveTab]);

  const handleCopyOutput = useCallback(async () => {
    if (!activeTab) return;
    const text = activeTab.entries
      .map((entry) => {
        const header = entry.command
          ? `${entry.prompt ?? getPromptString(activeTab.shell)} ${entry.command}\n`
          : "";
        return `${header}${entry.lines.map((l) => l.text).join("\n")}`;
      })
      .join("\n\n");
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard unavailable
    }
  }, [activeTab]);

  const matchingSuggestions = useMemo(() => {
    const q = (activeTab?.input ?? "").trim().toLowerCase();
    if (!q) return [];
    const tokens = q.split(/\s+/);
    return COMMAND_SUGGESTIONS.filter((s) => {
      const lowerSyntax = s.syntax.toLowerCase();
      return tokens.every((tok) => lowerSyntax.includes(tok));
    }).slice(0, 11);
  }, [activeTab?.input]);

  const appendEntry = useCallback(
    (command: string, lines: ConsoleLine[], promptUsed?: string) => {
      updateActiveTab((tab) => ({
        ...tab,
        entries: [
          ...tab.entries,
          {
            id: `cmd-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            command,
            prompt: promptUsed ?? getPromptString(tab.shell),
            lines,
          },
        ],
      }));
    },
    [updateActiveTab],
  );

  const executeCommand = useCallback(
    (rawCommand: string) => {
      if (!activeTab) return;
      const trimmed = rawCommand.trim();
      const currentPrompt = getPromptString(activeTab.shell);
      if (!trimmed) {
        updateActiveTab((tab) => ({
          ...tab,
          input: "",
          entries: [
            ...tab.entries,
            {
              id: `empty-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              command: "",
              prompt: currentPrompt,
              lines: [],
            },
          ],
        }));
        return;
      }

      updateActiveTab((tab) => ({
        ...tab,
        history: [trimmed, ...tab.history.filter((c) => c !== trimmed)].slice(0, 60),
        historyIdx: -1,
        input: "",
      }));

      const normalized = trimmed.replace(/\s+/g, " ");
      const lowerNormalized = normalized.toLowerCase();
      const tokens = normalized.split(" ");
      const lowerTokens = tokens.map((t) => t.toLowerCase());
      const cmd = lowerTokens[0] ?? "";
      const catalog = getOsAppCatalog({ includeDevOnly: Boolean(settings.developerMode) });

      // 1. force enable/disable liquid glass
      const forceMatch = /^force\s+(enable|disable)\s+liquid[\s-]+glass$/i.exec(normalized);
      if (forceMatch) {
        const enable = forceMatch[1]?.toLowerCase() === "enable";
        updateSetting("liquidGlass", enable);
        showAppToast(`Liquid Glass force ${enable ? "enabled" : "disabled"}`, {
          source: "settings",
        });
        appendEntry(
          trimmed,
          [
            {
              text: `Liquid Glass has been force ${enable ? "enabled" : "disabled"}.`,
              tone: "success",
            },
          ],
          currentPrompt,
        );
        return;
      }

      // 2. install package <app name>
      if (lowerTokens[0] === "install" && lowerTokens[1] === "package") {
        const appName = tokens.slice(2).join(" ").trim();
        if (!appName) {
          appendEntry(
            trimmed,
            [
              { text: "Missing package name.", tone: "error" },
              {
                text: "Usage: install package <app name>",
                tone: "muted",
                prefillCommand: "install package ",
              },
            ],
            currentPrompt,
          );
          return;
        }
        const app = matchAppFromCatalog(appName, catalog);
        if (!app) {
          appendEntry(
            trimmed,
            [
              { text: `Package "${appName}" was not found.`, tone: "error" },
              {
                text: `Available packages: ${catalog.map((a) => a.label).join(", ")}`,
                tone: "muted",
              },
            ],
            currentPrompt,
          );
          return;
        }
        if (!isAppUninstalled(app.id)) {
          appendEntry(
            trimmed,
            [
              {
                text: `Package "${app.label}" is already installed.`,
                tone: "warning",
              },
            ],
            currentPrompt,
          );
          return;
        }
        reinstallApp(app.id);
        showAppToast(`Installed ${app.label}`, { source: "settings" });
        appendEntry(
          trimmed,
          [{ text: `Successfully installed package "${app.label}".`, tone: "success" }],
          currentPrompt,
        );
        return;
      }

      // 3. lock
      if (lowerNormalized === "lock") {
        appendEntry(
          trimmed,
          [{ text: "Locking SodiumOS session...", tone: "accent" }],
          currentPrompt,
        );
        window.dispatchEvent(new CustomEvent("vplay:power-action", { detail: { action: "lock" } }));
        return;
      }

      // 4. monitor info
      if (lowerNormalized === "monitor info") {
        const scr = typeof window !== "undefined" ? window.screen : null;
        const winW = typeof window !== "undefined" ? window.innerWidth : 0;
        const winH = typeof window !== "undefined" ? window.innerHeight : 0;
        const dpr = typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1;
        const orientation = scr?.orientation?.type ?? "unknown";
        appendEntry(
          trimmed,
          [
            { text: "Monitor Information:", tone: "accent" },
            {
              text: `  Screen Resolution   : ${scr ? `${scr.width} × ${scr.height} px` : "unknown"}`,
            },
            {
              text: `  Available Work Area : ${scr ? `${scr.availWidth} × ${scr.availHeight} px` : "unknown"}`,
            },
            { text: `  Viewport Size       : ${winW} × ${winH} px` },
            { text: `  Pixel Ratio (DPR)   : ${dpr.toFixed(2)}x` },
            { text: `  Color Depth         : ${scr ? `${scr.colorDepth}-bit` : "unknown"}` },
            { text: `  Orientation         : ${orientation}` },
            {
              text: `  Theme               : ${settings.theme === "light" ? "Day (Light)" : "Night (Dark)"}`,
            },
            { text: `  UI Scale            : ${settings.windowsUiScale ?? "default"}` },
          ],
          currentPrompt,
        );
        return;
      }

      // 5. remove package <app name>
      if (lowerTokens[0] === "remove" && lowerTokens[1] === "package") {
        const appName = tokens.slice(2).join(" ").trim();
        if (!appName) {
          appendEntry(
            trimmed,
            [
              { text: "Missing package name.", tone: "error" },
              {
                text: "Usage: remove package <app name>",
                tone: "muted",
                prefillCommand: "remove package ",
              },
            ],
            currentPrompt,
          );
          return;
        }
        const app = matchAppFromCatalog(appName, catalog);
        if (!app) {
          appendEntry(
            trimmed,
            [
              { text: `Package "${appName}" was not found.`, tone: "error" },
              {
                text: `Available packages: ${catalog.map((a) => a.label).join(", ")}`,
                tone: "muted",
              },
            ],
            currentPrompt,
          );
          return;
        }
        if (!isAppUninstallable(app)) {
          appendEntry(
            trimmed,
            [
              {
                text: `Package "${app.label}" is a protected core OS app and cannot be removed.`,
                tone: "error",
              },
            ],
            currentPrompt,
          );
          return;
        }
        if (isAppUninstalled(app.id)) {
          appendEntry(
            trimmed,
            [{ text: `Package "${app.label}" is already removed.`, tone: "warning" }],
            currentPrompt,
          );
          return;
        }
        uninstallApp(app.id);
        showAppToast(`Removed ${app.label}`, { source: "settings" });
        appendEntry(
          trimmed,
          [{ text: `Successfully removed package "${app.label}".`, tone: "success" }],
          currentPrompt,
        );
        return;
      }

      // 6. restart
      if (lowerNormalized === "restart") {
        appendEntry(trimmed, [{ text: "Restarting SodiumOS...", tone: "accent" }], currentPrompt);
        window.dispatchEvent(
          new CustomEvent("vplay:power-action", { detail: { action: "restart" } }),
        );
        return;
      }

      // 7. run <app name>
      if (cmd === "run") {
        const appName = tokens.slice(1).join(" ").trim();
        if (!appName) {
          appendEntry(
            trimmed,
            [
              { text: "Missing app name.", tone: "error" },
              {
                text: "Usage: run <app name>",
                tone: "muted",
                prefillCommand: "run ",
              },
            ],
            currentPrompt,
          );
          return;
        }
        const app = matchAppFromCatalog(appName, catalog);
        if (!app || !app.route) {
          appendEntry(
            trimmed,
            [
              { text: `App "${appName}" was not found.`, tone: "error" },
              {
                text: `Available apps: ${catalog.map((a) => a.label).join(", ")}`,
                tone: "muted",
              },
            ],
            currentPrompt,
          );
          return;
        }
        if (isAppUninstalled(app.id)) {
          appendEntry(
            trimmed,
            [
              { text: `"${app.label}" is currently uninstalled.`, tone: "warning" },
              {
                text: `Run "install package ${app.label}" to reinstall it first.`,
                tone: "muted",
                prefillCommand: `install package ${app.label}`,
              },
            ],
            currentPrompt,
          );
          return;
        }
        launchRoute(app.route);
        appendEntry(
          trimmed,
          [{ text: `Launched "${app.label}" (${app.route}).`, tone: "success" }],
          currentPrompt,
        );
        return;
      }

      // 8. shutdown
      if (lowerNormalized === "shutdown") {
        appendEntry(
          trimmed,
          [{ text: "Shutting down SodiumOS...", tone: "accent" }],
          currentPrompt,
        );
        window.dispatchEvent(
          new CustomEvent("vplay:power-action", { detail: { action: "shutdown" } }),
        );
        return;
      }

      // 9. sleep
      if (lowerNormalized === "sleep") {
        appendEntry(
          trimmed,
          [{ text: "Putting SodiumOS to sleep...", tone: "accent" }],
          currentPrompt,
        );
        window.dispatchEvent(
          new CustomEvent("vplay:power-action", { detail: { action: "sleep" } }),
        );
        return;
      }

      // 10. sodver
      if (lowerNormalized === "sodver") {
        window.dispatchEvent(new CustomEvent("vplay:open-sodver"));
        appendEntry(
          trimmed,
          [{ text: "Opened About Sodium (Build 27004).", tone: "success" }],
          currentPrompt,
        );
        return;
      }

      // 11. vivetool enable/disable id:<ID>
      if (cmd === "vivetool") {
        const sub = lowerTokens[1];
        if (sub === "enable" || sub === "disable") {
          const shouldEnable = sub === "enable";
          const rest = tokens.slice(2).join(" ").trim();
          const idMatch = /^(?:id\s*[:=]\s*)?(\d{8})$/i.exec(rest);
          const extractedId = idMatch?.[1] ?? "";

          if (!extractedId) {
            const features = getViveFeatures();
            appendEntry(
              trimmed,
              [
                { text: "Error: Missing or invalid 8-digit feature ID.", tone: "error" },
                {
                  text: "Usage: vivetool enable/disable id:<8-digit ID>",
                  tone: "muted",
                  prefillCommand: `vivetool ${sub} id:`,
                },
                { text: "Available Vive feature IDs:", tone: "accent" },
                ...features.map((f) => {
                  const isEnabled = Boolean(settings[f.key as keyof SystemSettings]);
                  const nextAction = isEnabled ? "disable" : "enable";
                  return {
                    text: `  ${f.id}   ${isEnabled ? "Enabled " : "Disabled"}   ${f.name}`,
                    tone: (isEnabled ? "success" : "default") as ConsoleLine["tone"],
                    prefillCommand: `vivetool ${nextAction} id:${f.id}`,
                  };
                }),
              ],
              currentPrompt,
            );
            return;
          }

          const feature = findViveFeatureById(extractedId);
          if (!feature) {
            appendEntry(
              trimmed,
              [
                {
                  text: `Error: Vive feature with ID "${extractedId}" was not found.`,
                  tone: "error",
                },
              ],
              currentPrompt,
            );
            return;
          }

          updateSetting(feature.key as keyof SystemSettings, shouldEnable as never);
          showAppToast(
            `${shouldEnable ? "Enabled" : "Disabled"} Vive feature: ${feature.name} (${feature.id})`,
            { source: "settings" },
          );
          appendEntry(
            trimmed,
            [
              { text: "Successfully set feature configuration(s).", tone: "success" },
              {
                text: `  [${feature.id}] ${feature.name} -> ${shouldEnable ? "Enabled" : "Disabled"}`,
                tone: "default",
              },
            ],
            currentPrompt,
          );
          return;
        }

        appendEntry(
          trimmed,
          [
            { text: "Invalid syntax for vivetool.", tone: "error" },
            {
              text: "Usage: vivetool enable/disable id:<8-digit ID>",
              tone: "muted",
              prefillCommand: "vivetool enable id:",
            },
          ],
          currentPrompt,
        );
        return;
      }

      // Unrecognized command
      appendEntry(
        trimmed,
        [
          {
            text: `'${trimmed}' is not recognized as a valid command.`,
            tone: "error",
          },
          ...buildCommandListLines(),
        ],
        currentPrompt,
      );
    },
    [activeTab, appendEntry, launchRoute, settings, updateActiveTab, updateSetting],
  );

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!activeTab) return;
    if (e.key === "Tab") {
      if (matchingSuggestions.length > 0 && matchingSuggestions[0]) {
        e.preventDefault();
        const insertText = matchingSuggestions[0].insertText;
        updateActiveTab((tab) => ({ ...tab, input: insertText }));
      }
      return;
    }
    if (e.key === "ArrowUp") {
      if (activeTab.history.length > 0) {
        e.preventDefault();
        const nextIdx = Math.min(activeTab.historyIdx + 1, activeTab.history.length - 1);
        const val = activeTab.history[nextIdx] ?? "";
        updateActiveTab((tab) => ({ ...tab, historyIdx: nextIdx, input: val }));
      }
      return;
    }
    if (e.key === "ArrowDown") {
      if (activeTab.historyIdx > 0) {
        e.preventDefault();
        const nextIdx = activeTab.historyIdx - 1;
        const val = activeTab.history[nextIdx] ?? "";
        updateActiveTab((tab) => ({ ...tab, historyIdx: nextIdx, input: val }));
      } else if (activeTab.historyIdx === 0) {
        e.preventDefault();
        updateActiveTab((tab) => ({ ...tab, historyIdx: -1, input: "" }));
      }
      return;
    }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "l") {
      e.preventDefault();
      handleClear();
      return;
    }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "t") {
      e.preventDefault();
      handleNewTab();
    }
  };

  const handleCanvasClick = () => {
    const sel = window.getSelection();
    if (sel && sel.toString().length > 0) return;
    inputRef.current?.focus();
  };

  if (!activeTab) return null;

  const activePrompt = getPromptString(activeTab.shell);

  return (
    <div
      id="console-direct-app"
      data-console-theme={isLightMode ? "light" : "dark"}
      className={`relative w-full h-full flex flex-col overflow-hidden select-none ${
        isLightMode ? "text-[#1d1d1f]" : "text-[#e6edf3]"
      }`}
    >
      {/* macOS Terminal Titlebar (draggable, clears floating traffic lights) */}
      <header
        data-window-drag-region="true"
        className={`console-direct-header h-[48px] shrink-0 flex items-center justify-between gap-3 border-b ${
          isInsideWindowFrame ? "pl-[78px] pr-3" : "px-3.5"
        } ${
          isLightMode ? "border-black/[0.08] bg-white/65" : "border-white/[0.08] bg-[#1e2127]/78"
        }`}
      >
        <div
          data-window-drag-region="true"
          className="flex items-center gap-2 min-w-0 pointer-events-none"
        >
          {settings.framedIcons ? (
            <MacOSDirectCommandIcon className="w-[18px] h-[18px] shrink-0" />
          ) : (
            <img
              src="/assets/aistudio/direct_command_6240d59d.png"
              alt=""
              draggable={false}
              className="w-[18px] h-[18px] object-contain shrink-0"
            />
          )}
          <span
            className={`text-[13px] font-semibold tracking-[-0.01em] truncate ${
              isLightMode ? "text-[#1d1d1f]" : "text-white/95"
            }`}
          >
            Console Direct
          </span>
          <span
            className={`hidden sm:inline text-[11px] font-mono truncate ${
              isLightMode ? "text-[#1d1d1f]/45" : "text-white/45"
            }`}
          >
            — {activeTab.shell === "cmd" ? "Command Prompt" : "zsh — ~"}
          </span>
        </div>

        {/* Right Toolbar Controls */}
        <div data-window-no-drag="true" className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            data-console-shiny-btn="true"
            onClick={handleToggleShell}
            title="Switch prompt style (CMD / zsh)"
            className="console-toolbar-pill h-[28px] px-2.5 rounded-full text-[11px] font-mono font-semibold flex items-center gap-1 cursor-pointer transition-colors"
          >
            <Terminal className="w-3 h-3" />
            <span>{activeTab.shell === "cmd" ? "CMD" : "zsh"}</span>
          </button>
          <button
            type="button"
            data-console-shiny-btn="true"
            onClick={() => {
              appendEntry("Commands", buildCommandListLines(), activePrompt);
              inputRef.current?.focus();
            }}
            title="Show available commands (A–Z)"
            aria-label="Show commands"
            className="console-toolbar-pill w-[28px] h-[28px] rounded-full flex items-center justify-center cursor-pointer transition-colors"
          >
            <HelpCircle className="w-[13.5px] h-[13.5px]" />
          </button>
          <button
            type="button"
            data-console-shiny-btn="true"
            onClick={() => void handleCopyOutput()}
            title="Copy output"
            aria-label="Copy output"
            className="console-toolbar-pill w-[28px] h-[28px] rounded-full flex items-center justify-center cursor-pointer transition-colors"
          >
            {copied ? (
              <Check className="w-[13.5px] h-[13.5px] text-[#30d158]" />
            ) : (
              <Copy className="w-[13px] h-[13px]" />
            )}
          </button>
          <button
            type="button"
            data-console-shiny-btn="true"
            onClick={handleClear}
            title="Clear output (Ctrl+L)"
            aria-label="Clear output"
            className="console-toolbar-pill w-[28px] h-[28px] rounded-full flex items-center justify-center cursor-pointer transition-colors"
          >
            <Trash2 className="w-[13px] h-[13px]" />
          </button>
          <button
            type="button"
            data-console-shiny-btn="true"
            onClick={handleNewTab}
            title="New tab (Ctrl+T)"
            aria-label="New tab"
            className="console-toolbar-pill w-[28px] h-[28px] rounded-full flex items-center justify-center cursor-pointer transition-colors"
          >
            <Plus className="w-[14px] h-[14px]" />
          </button>
        </div>
      </header>

      {/* Multi-tab strip (shown when 2+ tabs exist, matching macOS Terminal) */}
      {tabs.length > 1 && (
        <div
          className={`h-[30px] shrink-0 flex items-center border-b overflow-x-auto no-scrollbar ${
            isLightMode ? "border-black/[0.08] bg-black/[0.03]" : "border-white/[0.08] bg-black/30"
          }`}
        >
          {tabs.map((tab, idx) => {
            const isActive = tab.id === activeTab.id;
            return (
              <div
                key={tab.id}
                onClick={() => setActiveTabId(tab.id)}
                className={`group flex-1 min-w-[120px] h-full px-3 flex items-center justify-between gap-2 text-[11.5px] font-medium cursor-pointer border-r last:border-r-0 transition-colors ${
                  isLightMode ? "border-black/[0.06]" : "border-white/[0.06]"
                } ${
                  isActive
                    ? isLightMode
                      ? "bg-white/90 text-[#1d1d1f]"
                      : "bg-[#0d1016]/90 text-white"
                    : isLightMode
                      ? "text-[#1d1d1f]/55 hover:bg-black/[0.04]"
                      : "text-white/50 hover:bg-white/[0.04]"
                }`}
              >
                <span className="truncate font-mono text-[11px]">
                  {tab.title} ({idx + 1})
                </span>
                <button
                  type="button"
                  data-console-plain-btn="true"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleCloseTab(tab.id);
                  }}
                  aria-label="Close tab"
                  className={`w-4 h-4 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity border-0 bg-transparent cursor-pointer ${
                    isLightMode
                      ? "hover:bg-black/10 text-[#1d1d1f]/70"
                      : "hover:bg-white/15 text-white/70"
                  }`}
                >
                  <X className="w-2.5 h-2.5" />
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* Terminal Body */}
      <div
        ref={outputScrollRef}
        onClick={handleCanvasClick}
        className="console-direct-body flex-1 min-h-0 overflow-y-auto overscroll-y-contain cursor-text select-text"
      >
        <div
          ref={outputBounceRef}
          className="min-h-full px-4 py-3.5 font-mono text-[12.5px] leading-[1.6] flex flex-col"
        >
          <div className="space-y-3">
            {activeTab.entries.length === 0 ? (
              <div
                className={`italic text-[12px] ${
                  isLightMode ? "text-[#1d1d1f]/40" : "text-white/35"
                }`}
              >
                Console cleared. Click ? to list available commands.
              </div>
            ) : (
              activeTab.entries.map((entry) => (
                <div key={entry.id} className="space-y-0.5">
                  {entry.command !== undefined && (
                    <div className="flex items-start gap-2">
                      <span
                        className={`shrink-0 font-semibold ${
                          isLightMode ? "text-[#0066cc]" : "text-[#4cc2ff]"
                        }`}
                      >
                        {entry.prompt ?? activePrompt}
                      </span>
                      <span
                        className={`break-all font-medium ${
                          isLightMode ? "text-[#1d1d1f]" : "text-white"
                        }`}
                      >
                        {entry.command}
                      </span>
                    </div>
                  )}
                  {entry.lines.map((line, idx) => {
                    const toneClass =
                      line.tone === "error"
                        ? isLightMode
                          ? "text-[#c42b1c]"
                          : "text-[#ff6961]"
                        : line.tone === "success"
                          ? isLightMode
                            ? "text-[#1a7f37]"
                            : "text-[#30d158]"
                          : line.tone === "warning"
                            ? isLightMode
                              ? "text-[#b25000]"
                              : "text-[#ffd60a]"
                            : line.tone === "accent"
                              ? isLightMode
                                ? "text-[#0066cc] font-semibold"
                                : "text-[#64d2ff] font-semibold"
                              : line.tone === "muted"
                                ? isLightMode
                                  ? "text-[#6e6e73]"
                                  : "text-[#8b949e]"
                                : isLightMode
                                  ? "text-[#1d1d1f]"
                                  : "text-[#e6edf3]";

                    if (line.prefillCommand) {
                      return (
                        <button
                          key={idx}
                          type="button"
                          data-console-plain-btn="true"
                          onClick={(e) => {
                            e.stopPropagation();
                            updateActiveTab((tab) => ({
                              ...tab,
                              input: line.prefillCommand ?? "",
                            }));
                            inputRef.current?.focus();
                          }}
                          className={`block w-full text-left whitespace-pre-wrap break-words rounded-[5px] px-1.5 -mx-1.5 py-0.5 transition-colors cursor-pointer border-0 bg-transparent font-mono text-[12.5px] ${
                            isLightMode ? "hover:bg-black/[0.06]" : "hover:bg-white/[0.08]"
                          } ${toneClass}`}
                        >
                          {line.text}
                        </button>
                      );
                    }

                    return (
                      <div key={idx} className={`whitespace-pre-wrap break-words ${toneClass}`}>
                        {line.text}
                      </div>
                    );
                  })}
                </div>
              ))
            )}
          </div>

          {/* Inline Active Prompt */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              executeCommand(activeTab.input);
            }}
            className="mt-3 flex items-center gap-2"
          >
            <span
              className={`shrink-0 font-semibold select-none ${
                isLightMode ? "text-[#0066cc]" : "text-[#4cc2ff]"
              }`}
            >
              {activePrompt}
            </span>
            <input
              ref={inputRef}
              id="console-direct-input"
              type="text"
              value={activeTab.input}
              onChange={(e) => {
                const val = e.target.value;
                updateActiveTab((tab) => ({ ...tab, input: val, historyIdx: -1 }));
              }}
              onKeyDown={handleInputKeyDown}
              autoComplete="off"
              autoCapitalize="off"
              autoCorrect="off"
              spellCheck={false}
              className={`flex-1 min-w-0 !bg-transparent font-mono text-[12.5px] !outline-none !border-0 !shadow-none p-0 ${
                isLightMode
                  ? "text-[#1d1d1f] caret-[#0066cc] placeholder:text-[#1d1d1f]/30"
                  : "text-white caret-[#4cc2ff] placeholder:text-white/30"
              }`}
              placeholder="Type a command (e.g. run Notes)"
            />
          </form>

          {/* Inline Autocomplete Suggestions */}
          {matchingSuggestions.length > 0 && (
            <div
              className={`mt-2.5 rounded-[10px] border overflow-hidden ${
                isLightMode
                  ? "bg-white/85 border-black/[0.08] shadow-xs"
                  : "bg-[#161b22]/90 border-white/[0.1]"
              }`}
            >
              {matchingSuggestions.map((s) => (
                <button
                  key={s.syntax}
                  type="button"
                  data-console-plain-btn="true"
                  onClick={(e) => {
                    e.stopPropagation();
                    updateActiveTab((tab) => ({ ...tab, input: s.insertText }));
                    inputRef.current?.focus();
                  }}
                  className={`w-full px-3 py-1.5 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer border-0 bg-transparent ${
                    isLightMode ? "hover:bg-black/[0.05]" : "hover:bg-white/[0.08]"
                  }`}
                >
                  <span
                    className={`font-mono text-[12px] font-medium truncate ${
                      isLightMode ? "text-[#0066cc]" : "text-[#4cc2ff]"
                    }`}
                  >
                    {s.syntax}
                  </span>
                  <span
                    className={`text-[11px] truncate shrink-0 max-w-[46%] ${
                      isLightMode ? "text-[#6e6e73]" : "text-[#8b949e]"
                    }`}
                  >
                    {s.description}
                  </span>
                </button>
              ))}
            </div>
          )}

          <div ref={outputEndRef} className="h-4 shrink-0" />
        </div>
      </div>
    </div>
  );
};
