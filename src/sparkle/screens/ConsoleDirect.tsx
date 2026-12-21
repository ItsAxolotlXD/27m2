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
  { syntax: "/help", insertText: "/help", description: "List all available commands" },
  {
    syntax: "/ui /si /small|default|large",
    insertText: "/ui /si /",
    description: "Change SodiumOS Mode UI scale",
  },
  { syntax: "/theme /light|dark", insertText: "/theme /", description: "Switch Day / Night theme" },
  {
    syntax: "/search /appearance /box|button",
    insertText: "/search /appearance /",
    description: "Change Dockbar search style",
  },
  {
    syntax: "/taskbar /si /small|default|large",
    insertText: "/taskbar /si /",
    description: "Change Dockbar scale",
  },
  {
    syntax: "/taskbar /alignment /center|left",
    insertText: "/taskbar /alignment /",
    description: "Adjust Dockbar alignment",
  },
  {
    syntax: "/taskbar /location /bottom|top|left|right",
    insertText: "/taskbar /location /",
    description: "Change Dockbar screen location",
  },
  {
    syntax: "/vivetool /list",
    insertText: "/vivetool /list",
    description: "Show available Vive features",
  },
  {
    syntax: "/vivetool /enable /id:<ID>",
    insertText: "/vivetool /enable /id:",
    description: "Force enable a Vive feature by 8-digit ID",
  },
  {
    syntax: "/vivetool /disable /id:<ID>",
    insertText: "/vivetool /disable /id:",
    description: "Force disable a Vive feature by 8-digit ID",
  },
  {
    syntax: "force disable liquid-glass",
    insertText: "force disable liquid-glass",
    description: "Force disable Liquid Glass Vive feature",
  },
  { syntax: "/sodver", insertText: "/sodver", description: "Open About Sodium window" },
  {
    syntax: "/screensight",
    insertText: "/screensight",
    description: "Launch Screensight floating text detector",
  },
  {
    syntax: "/taskmgr",
    insertText: "/taskmgr",
    description: "Open Activity Monitor",
  },
  {
    syntax: "/launch-legacy photos",
    insertText: "/launch-legacy photos",
    description: "Launch Photos (Legacy)",
  },
  {
    syntax: "/launch-legacy spotlight",
    insertText: "/launch-legacy spotlight",
    description: "Launch Spotlight Search",
  },
  {
    syntax: "/launch-legacy discord",
    insertText: "/launch-legacy discord",
    description: "Launch Discord community",
  },
  { syntax: "ver", insertText: "ver", description: "Display SodiumOS version info" },
  { syntax: "date", insertText: "date", description: "Show current local date and time" },
  { syntax: "whoami", insertText: "whoami", description: "Display current user profile" },
  { syntax: "echo <text>", insertText: "echo ", description: "Print text to console" },
  { syntax: "history", insertText: "history", description: "Show command history" },
  { syntax: "cls", insertText: "cls", description: "Clear console output" },
  { syntax: "exit", insertText: "exit", description: "Close current session tab" },
];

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
            ? "SodiumOS Command Shell — Type /help for commands, Tab to autocomplete."
            : "sodium@macOS ~ — Interactive shell ready. Type /help for commands.",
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
    }).slice(0, 6);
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
      const tokens = normalized.split(" ");
      const lowerTokens = tokens.map((t) => t.toLowerCase());
      const cmd = lowerTokens[0] ?? "";

      // Clear screen aliases
      if (cmd === "cls" || cmd === "/clear" || cmd === "clear") {
        updateActiveTab((tab) => ({ ...tab, entries: [] }));
        return;
      }

      // exit / quit
      if (cmd === "exit" || cmd === "quit") {
        handleCloseTab(activeTab.id);
        return;
      }

      // ver / uname
      if (cmd === "ver" || cmd === "uname") {
        appendEntry(
          trimmed,
          [
            { text: "Console Direct — SodiumOS [Version 27004.Milestone 2]", tone: "accent" },
            { text: `Theme: ${settings.theme === "light" ? "Light" : "Dark"}`, tone: "muted" },
            {
              text: `Viewport: ${typeof window !== "undefined" ? `${window.innerWidth}×${window.innerHeight}` : "unknown"}`,
              tone: "muted",
            },
          ],
          currentPrompt,
        );
        return;
      }

      // date / time
      if (cmd === "date" || cmd === "time") {
        const now = new Date();
        appendEntry(
          trimmed,
          [{ text: now.toLocaleString("vi-VN", { dateStyle: "full", timeStyle: "medium" }) }],
          currentPrompt,
        );
        return;
      }

      // whoami
      if (cmd === "whoami") {
        appendEntry(trimmed, [{ text: "sodium\\local-user" }], currentPrompt);
        return;
      }

      // echo
      if (cmd === "echo") {
        const text = trimmed.slice(4).trim();
        appendEntry(trimmed, [{ text: text || "" }], currentPrompt);
        return;
      }

      // history
      if (cmd === "history") {
        if (activeTab.history.length === 0) {
          appendEntry(
            trimmed,
            [{ text: "No commands in history yet.", tone: "muted" }],
            currentPrompt,
          );
          return;
        }
        appendEntry(
          trimmed,
          [
            { text: "Command history (click to prefill):", tone: "accent" },
            ...activeTab.history.slice(0, 20).map((item, idx) => ({
              text: `  ${String(idx + 1).padStart(2, " ")}  ${item}`,
              prefillCommand: item,
            })),
          ],
          currentPrompt,
        );
        return;
      }

      // /help
      if (cmd === "/help" || cmd === "help" || cmd === "/?") {
        appendEntry(
          trimmed,
          [
            { text: "Console Direct — Available Commands:", tone: "accent" },
            {
              text: "  /help                                     Show all commands",
              prefillCommand: "/help",
            },
            {
              text: "  /ui /si /small|default|large              Modifies UI scale of SodiumOS Mode",
              prefillCommand: "/ui /si /",
            },
            {
              text: "  /theme /light|dark                        Change the overall theme",
              prefillCommand: "/theme /",
            },
            {
              text: "  /search /appearance /box|button           Change Dockbar search style",
              prefillCommand: "/search /appearance /",
            },
            {
              text: "  /taskbar /si /small|default|large         Modifies the Dockbar scale",
              prefillCommand: "/taskbar /si /",
            },
            {
              text: "  /taskbar /alignment /center|left          Adjust Dockbar alignment",
              prefillCommand: "/taskbar /alignment /",
            },
            {
              text: "  /taskbar /location /bottom|top|left|right Change Dockbar location",
              prefillCommand: "/taskbar /location /",
            },
            {
              text: "  /vivetool /list                           List available Vive features",
              prefillCommand: "/vivetool /list",
            },
            {
              text: "  /vivetool /enable|disable /id:<ID>        Toggle Vive feature by 8-digit ID",
              prefillCommand: "/vivetool /enable /id:",
            },
            {
              text: "  force disable liquid-glass                Force disable Liquid Glass",
              prefillCommand: "force disable liquid-glass",
            },
            {
              text: "  /launch-legacy <photos|spotlight|discord> Launch legacy apps",
              prefillCommand: "/launch-legacy ",
            },
            {
              text: "  sodver / taskmgr / screensight            Launch system apps",
              prefillCommand: "sodver",
            },
            {
              text: "  ver | date | whoami | echo | history      Shell utilities",
              prefillCommand: "ver",
            },
            { text: "  cls | clear                               Clear output", tone: "muted" },
            { text: "  exit                                      Close tab/window", tone: "muted" },
          ],
          currentPrompt,
        );
        return;
      }

      // /launch-legacy <photos|spotlight|discord>
      if (cmd === "/launch-legacy") {
        const targetArg = tokens.slice(1).join(" ");
        const resolved = resolveLegacyLaunchTarget(targetArg);
        if (!resolved) {
          appendEntry(
            trimmed,
            [
              {
                text: targetArg
                  ? `Unknown legacy app "${targetArg}".`
                  : "Missing legacy app target.",
                tone: "error",
              },
              {
                text: "Usage: /launch-legacy photos | spotlight | discord",
                tone: "muted",
                prefillCommand: "/launch-legacy photos",
              },
            ],
            currentPrompt,
          );
          return;
        }
        if (resolved.kind === "external") {
          window.open(resolved.url, "_blank", "noopener,noreferrer");
          showAppToast(`Launched ${resolved.label}`, { source: "settings" });
          appendEntry(
            trimmed,
            [{ text: `Launched ${resolved.label}.`, tone: "success" }],
            currentPrompt,
          );
          return;
        }
        launchRoute(resolved.route);
        showAppToast(`Launched ${resolved.label}`, { source: "settings" });
        appendEntry(
          trimmed,
          [{ text: `Launched ${resolved.label} (${resolved.route}).`, tone: "success" }],
          currentPrompt,
        );
        return;
      }

      // sodver / /sodver / winver
      if (cmd === "sodver" || cmd === "/sodver" || cmd === "winver" || cmd === "/winver") {
        window.dispatchEvent(new CustomEvent("vplay:open-sodver"));
        appendEntry(
          trimmed,
          [{ text: "Opened About Sodium (Version 27M2).", tone: "success" }],
          currentPrompt,
        );
        return;
      }

      // screensight / /screensight
      if (cmd === "screensight" || cmd === "/screensight") {
        launchRoute("/screensight");
        appendEntry(
          trimmed,
          [{ text: "Launched Screensight toolbar.", tone: "success" }],
          currentPrompt,
        );
        return;
      }

      // taskmgr / /taskmgr / activity-monitor
      if (
        cmd === "taskmgr" ||
        cmd === "/taskmgr" ||
        cmd === "task-manager" ||
        cmd === "/task-manager" ||
        cmd === "activity-monitor" ||
        cmd === "/activity-monitor"
      ) {
        launchRoute("/activity-monitor");
        appendEntry(
          trimmed,
          [{ text: "Opened Activity Monitor.", tone: "success" }],
          currentPrompt,
        );
        return;
      }

      // /ui /si /small|default|large
      if (cmd === "/ui") {
        const sub = lowerTokens[1];
        const val = lowerTokens[2];
        if (sub === "/si" && (val === "/small" || val === "/default" || val === "/large")) {
          const scale = val.slice(1) as "small" | "default" | "large";
          updateSetting("windowsUiScale", scale);
          showAppToast(`SodiumOS Mode UI scale set to ${scale}`, { source: "settings" });
          appendEntry(
            trimmed,
            [{ text: `SodiumOS Mode UI scale updated to "${scale}".`, tone: "success" }],
            currentPrompt,
          );
        } else {
          appendEntry(
            trimmed,
            [
              { text: "Invalid syntax for /ui.", tone: "error" },
              { text: "Usage: /ui /si /small|default|large", tone: "muted" },
            ],
            currentPrompt,
          );
        }
        return;
      }

      // /theme /day|night|light|dark
      if (cmd === "/theme") {
        const val = lowerTokens[1];
        if (val === "/light" || val === "/dark" || val === "/day" || val === "/night") {
          const nextTheme: "light" | "dark" = val === "/light" || val === "/day" ? "light" : "dark";
          const modeLabel = nextTheme === "light" ? "Day" : "Night";
          updateSetting("theme", nextTheme);
          showAppToast(`Theme switched to ${modeLabel} mode`, { source: "settings" });
          appendEntry(
            trimmed,
            [{ text: `Overall theme changed to "${modeLabel}".`, tone: "success" }],
            currentPrompt,
          );
        } else {
          appendEntry(
            trimmed,
            [
              { text: "Invalid syntax for /theme.", tone: "error" },
              { text: "Usage: /theme /light|dark", tone: "muted" },
            ],
            currentPrompt,
          );
        }
        return;
      }

      // /search /appearance /box|button
      if (cmd === "/search") {
        const sub = lowerTokens[1];
        const val = lowerTokens[2];
        if (sub === "/appearance" && (val === "/box" || val === "/button")) {
          const style = val.slice(1) as "box" | "button";
          updateSetting("taskbarSearchStyle", style);
          showAppToast(`Dockbar search style set to ${style}`, { source: "settings" });
          appendEntry(
            trimmed,
            [{ text: `Dockbar search appearance changed to "${style}".`, tone: "success" }],
            currentPrompt,
          );
        } else {
          appendEntry(
            trimmed,
            [
              { text: "Invalid syntax for /search.", tone: "error" },
              { text: "Usage: /search /appearance /box|button", tone: "muted" },
            ],
            currentPrompt,
          );
        }
        return;
      }

      // /taskbar
      if (cmd === "/taskbar") {
        const sub = lowerTokens[1];
        const val = lowerTokens[2];
        if (sub === "/si" && (val === "/small" || val === "/default" || val === "/large")) {
          const scale = val.slice(1) as "small" | "default" | "large";
          updateSetting("taskbarScale", scale);
          showAppToast(`Dockbar scale set to ${scale}`, { source: "settings" });
          appendEntry(
            trimmed,
            [{ text: `Dockbar scale updated to "${scale}".`, tone: "success" }],
            currentPrompt,
          );
          return;
        }
        if (sub === "/alignment" && (val === "/center" || val === "/left")) {
          const alignment = val.slice(1) as "center" | "left";
          updateSetting("taskbarAlignment", alignment);
          showAppToast(`Dockbar alignment set to ${alignment}`, { source: "settings" });
          appendEntry(
            trimmed,
            [{ text: `Dockbar alignment adjusted to "${alignment}".`, tone: "success" }],
            currentPrompt,
          );
          return;
        }
        if (
          sub === "/location" &&
          (val === "/bottom" || val === "/top" || val === "/left" || val === "/right")
        ) {
          const location = val.slice(1) as "bottom" | "top" | "left" | "right";
          updateSetting("taskbarLocation", location);
          showAppToast(`Dockbar location set to ${location}`, { source: "settings" });
          appendEntry(
            trimmed,
            [{ text: `Dockbar location changed to "${location}".`, tone: "success" }],
            currentPrompt,
          );
          return;
        }
        appendEntry(
          trimmed,
          [
            { text: "Invalid syntax for /taskbar.", tone: "error" },
            {
              text: "Usage: /taskbar /si /small|default|large  |  /taskbar /alignment /center|left  |  /taskbar /location /bottom|top|left|right",
              tone: "muted",
            },
          ],
          currentPrompt,
        );
        return;
      }

      // /vivetool
      if (cmd === "/vivetool") {
        const sub = lowerTokens[1];
        if (sub === "/list") {
          const features = getViveFeatures();
          appendEntry(
            trimmed,
            [
              { text: "ViVeTool v0.3.3 — Available Vive Features:", tone: "accent" },
              { text: "  ID         State      Feature Name", tone: "muted" },
              { text: "  --------   --------   ------------------------", tone: "muted" },
              ...features.map((f) => {
                const isEnabled = Boolean(settings[f.key as keyof SystemSettings]);
                const stateLabel = isEnabled ? "Enabled " : "Disabled";
                const nextAction = isEnabled ? "disable" : "enable";
                return {
                  text: `  ${f.id}   ${stateLabel}   ${f.name}`,
                  tone: (isEnabled ? "success" : "default") as ConsoleLine["tone"],
                  prefillCommand: `/vivetool /${nextAction} /id:${f.id}`,
                };
              }),
              { text: "Tip: Click any row above to prefill its toggle command.", tone: "muted" },
            ],
            currentPrompt,
          );
          return;
        }

        if (sub === "/enable" || sub === "/disable") {
          const shouldEnable = sub === "/enable";
          const idArg = lowerTokens[2] ?? "";
          let extractedId = "";
          if (idArg.startsWith("/id:") || idArg.startsWith("/id=")) {
            extractedId = idArg.slice(4);
          } else if (idArg === "/id" && lowerTokens[3]) {
            extractedId = lowerTokens[3];
          }

          if (!/^\d{8}$/.test(extractedId)) {
            appendEntry(
              trimmed,
              [
                { text: "Error: Missing or invalid 8-digit feature ID.", tone: "error" },
                {
                  text: "Usage: /vivetool /enable|disable /id:<8-digit ID>",
                  tone: "muted",
                  prefillCommand: "/vivetool /list",
                },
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
                {
                  text: "Run /vivetool /list to see valid 8-digit feature IDs.",
                  tone: "muted",
                  prefillCommand: "/vivetool /list",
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
            { text: "Invalid syntax for /vivetool.", tone: "error" },
            {
              text: "Usage: /vivetool /list  |  /vivetool /enable|disable /id:<ID number>",
              tone: "muted",
            },
          ],
          currentPrompt,
        );
        return;
      }

      // force disable liquid-glass
      const lowerNormalized = normalized.toLowerCase();
      if (
        lowerNormalized === "force disable liquid-glass" ||
        lowerNormalized === "force disable liquid glass" ||
        lowerNormalized === "/force disable liquid-glass" ||
        lowerNormalized === "/force disable liquid glass"
      ) {
        updateSetting("liquidGlass", false);
        showAppToast("Liquid Glass force disabled", { source: "settings" });
        appendEntry(
          trimmed,
          [
            { text: "Liquid Glass has been force disabled.", tone: "success" },
            {
              text: "Re-enable anytime in System Preferences → Insider Program → Vive Features.",
              tone: "muted",
            },
          ],
          currentPrompt,
        );
        return;
      }

      // /session
      if (cmd === "/session") {
        appendEntry(
          trimmed,
          [
            {
              text: "App experience has been removed. SodiumOS is now the primary experience.",
              tone: "muted",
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
            text: `'${tokens[0] ?? trimmed}' is not recognized as an internal or external command.`,
            tone: "error",
          },
          {
            text: "Type /help to see all supported commands.",
            tone: "muted",
            prefillCommand: "/help",
          },
        ],
        currentPrompt,
      );
    },
    [activeTab, appendEntry, handleCloseTab, launchRoute, settings, updateActiveTab, updateSetting],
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
            onClick={() => executeCommand("/help")}
            title="Help (/help)"
            aria-label="Help"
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
            title="Clear output (cls)"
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
                Console cleared. Type /help to list available commands.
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
              placeholder="Type a command (e.g. /help)"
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
