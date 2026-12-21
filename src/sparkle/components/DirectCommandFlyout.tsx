// @ts-nocheck -- ported as-is from the original Sparkle project, which was not written for this strict TypeScript setup.
import React, { useState, useRef, useEffect, useMemo } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "motion/react";
import { X, CornerDownLeft, Trash2 } from "@/sparkle/components/FluentRegularIcons";
import {
  useSettings,
  getTaskbarThicknessPx,
  SystemSettings,
  FLOAT_BAR_BOTTOM_GAP_PX,
  MOBILE_TOP_BAR_HEIGHT_PX,
  MOBILE_TASKBAR_HEIGHT_PX,
  REIMAGINED_TOP_BAR_HEIGHT_PX,
} from "../hooks/useSettings";
import { getViveFeatures, findViveFeatureById } from "../utils/viveFeatures";
import { showAppToast } from "../utils/toast";

interface DirectCommandFlyoutProps {
  isOpen: boolean;
  onClose: () => void;
  isTaskbarFloating?: boolean;
  onLaunchRoute?: (route: string) => void;
}

interface ConsoleLine {
  text: string;
  tone?: "default" | "muted" | "success" | "error" | "accent";
  prefillCommand?: string;
}

interface ConsoleEntry {
  id: string;
  command?: string;
  lines: ConsoleLine[];
}

interface CommandSuggestion {
  syntax: string;
  insertText: string;
  description: string;
}

const COMMAND_SUGGESTIONS: CommandSuggestion[] = [
  { syntax: "/help", insertText: "/help", description: "Get help of all commands available" },
  {
    syntax: "/ui /si /small|default|large",
    insertText: "/ui /si /",
    description: "Modifies the UI scale of SodiumOS Mode",
  },
  { syntax: "/theme /light|dark", insertText: "/theme /", description: "Change the overall theme" },
  {
    syntax: "/search /appearance /box|button",
    insertText: "/search /appearance /",
    description: "Change the search style on Dockbar",
  },
  {
    syntax: "/taskbar /si /small|default|large",
    insertText: "/taskbar /si /",
    description: "Modifies the Dockbar scale",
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
    description: "Shows list of available Vive features",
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
    description: "Open Windows Task Manager",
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

const WELCOME_ENTRY: ConsoleEntry = {
  id: "welcome",
  lines: [
    { text: "Sodium Direct Command [Version 27001.Milestone 2]", tone: "accent" },
    { text: "Type /help for a list of commands. Press Tab to autocomplete.", tone: "muted" },
  ],
};

export const DirectCommandFlyout: React.FC<DirectCommandFlyoutProps> = ({
  isOpen,
  onClose,
  isTaskbarFloating = false,
  onLaunchRoute,
}) => {
  const { settings, updateSetting } = useSettings();
  const isLightMode = settings.theme === "light";
  const isMobileMode = Boolean(settings.mobileMode);
  const isReimaginedDockbar =
    Boolean(settings.windowsMode) && !isMobileMode && Boolean(settings.reimaginedDockbar);
  const taskbarLocation = isMobileMode ? "bottom" : settings.taskbarLocation || "bottom";
  const effectiveMenuBarHeight =
    isReimaginedDockbar && !settings.autoHideMenuBar ? REIMAGINED_TOP_BAR_HEIGHT_PX : 0;
  const taskbarThickness = isMobileMode
    ? MOBILE_TASKBAR_HEIGHT_PX
    : getTaskbarThicknessPx(settings.taskbarScale, isTaskbarFloating, taskbarLocation);
  const edgeOffset = settings.windowsMode
    ? isMobileMode
      ? MOBILE_TASKBAR_HEIGHT_PX + 8
      : taskbarThickness + (isTaskbarFloating ? FLOAT_BAR_BOTTOM_GAP_PX : 0) + 8
    : 12;

  const [inputValue, setInputValue] = useState("");
  const [entries, setEntries] = useState<ConsoleEntry[]>([WELCOME_ENTRY]);
  const [cmdHistory, setCmdHistory] = useState<string[]>([]);
  const [historyIdx, setHistoryIdx] = useState<number>(-1);

  const flyoutRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const outputEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const t = setTimeout(() => {
      inputRef.current?.focus();
    }, 60);
    return () => clearTimeout(t);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    outputEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [entries, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleOutside = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (target.closest("#btn-taskbar-direct-command")) return;
      if (target.closest("[data-windows-context-menu]")) return;
      if (flyoutRef.current && !flyoutRef.current.contains(target)) {
        onClose();
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    document.addEventListener("mousedown", handleOutside);
    window.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      window.removeEventListener("keydown", handleKey);
    };
  }, [isOpen, onClose]);

  const matchingSuggestions = useMemo(() => {
    const q = inputValue.trim().toLowerCase();
    if (!q || (!q.startsWith("/") && !q.startsWith("force"))) return [];
    const tokens = q.split(/\s+/);
    const filtered = COMMAND_SUGGESTIONS.filter((s) => {
      const lowerSyntax = s.syntax.toLowerCase();
      return tokens.every((tok) => lowerSyntax.includes(tok));
    });
    return filtered.slice(0, 5);
  }, [inputValue]);

  const appendEntry = (command: string, lines: ConsoleLine[]) => {
    setEntries((prev) => [
      ...prev,
      {
        id: `cmd-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        command,
        lines,
      },
    ]);
  };

  const executeCommand = (rawCommand: string) => {
    const trimmed = rawCommand.trim();
    if (!trimmed) return;

    setCmdHistory((prev) => [trimmed, ...prev.filter((c) => c !== trimmed)].slice(0, 40));
    setHistoryIdx(-1);
    setInputValue("");

    const normalized = trimmed.replace(/\s+/g, " ");
    const tokens = normalized.split(" ");
    const lowerTokens = tokens.map((t) => t.toLowerCase());
    const cmd = lowerTokens[0];

    // Clear screen aliases
    if (cmd === "cls" || cmd === "/clear" || cmd === "clear") {
      setEntries([]);
      return;
    }

    // /help
    if (cmd === "/help" || cmd === "help" || cmd === "/?") {
      appendEntry(trimmed, [
        { text: "Available Sodium Direct Commands:", tone: "accent" },
        {
          text: "  /help                                  Get help of all commands available",
          prefillCommand: "/help",
        },
        {
          text: "  /ui /si /small|default|large           Modifies UI scale of SodiumOS Mode",
          prefillCommand: "/ui /si /",
        },
        {
          text: "  /theme /light|dark                     Change the overall theme",
          prefillCommand: "/theme /",
        },
        {
          text: "  /search /appearance /box|button        Change Dockbar search style",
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
          text: "  /vivetool /enable|disable /id:<ID>     Force enable or disable Vive features",
          prefillCommand: "/vivetool /enable /id:",
        },
        {
          text: "  /vivetool /list                        Shows list of available Vive features",
          prefillCommand: "/vivetool /list",
        },
        {
          text: "  force disable liquid-glass             Force disable Liquid Glass",
          prefillCommand: "force disable liquid-glass",
        },
        {
          text: "  /launch-legacy <app>                   Launch Photos (Legacy), Spotlight, Discord",
          prefillCommand: "/launch-legacy ",
        },
        {
          text: "  sodver                                 Open About Sodium window",
          prefillCommand: "sodver",
        },
        { text: "  cls                                    Clear command output", tone: "muted" },
      ]);
      return;
    }

    // /launch-legacy <photos|spotlight|discord>
    if (cmd === "/launch-legacy") {
      const targetArg = tokens.slice(1).join(" ");
      const resolved = resolveLegacyLaunchTarget(targetArg);
      if (!resolved) {
        appendEntry(trimmed, [
          {
            text: targetArg ? `Unknown legacy app "${targetArg}".` : "Missing legacy app target.",
            tone: "error",
          },
          {
            text: "Usage: /launch-legacy photos | spotlight | discord",
            tone: "muted",
            prefillCommand: "/launch-legacy photos",
          },
        ]);
        return;
      }
      if (resolved.kind === "external") {
        window.open(resolved.url, "_blank", "noopener,noreferrer");
        showAppToast(`Launched ${resolved.label}`, { source: "settings" });
        appendEntry(trimmed, [{ text: `Launched ${resolved.label}.`, tone: "success" }]);
        onClose();
        return;
      }
      if (onLaunchRoute) {
        onLaunchRoute(resolved.route);
      } else {
        window.dispatchEvent(
          new CustomEvent("vplay:launch-legacy-route", { detail: { route: resolved.route } }),
        );
      }
      showAppToast(`Launched ${resolved.label}`, { source: "settings" });
      appendEntry(trimmed, [
        { text: `Launched ${resolved.label} (${resolved.route}).`, tone: "success" },
      ]);
      onClose();
      return;
    }

    // sodver / /sodver / winver
    if (cmd === "sodver" || cmd === "/sodver" || cmd === "winver" || cmd === "/winver") {
      window.dispatchEvent(new CustomEvent("vplay:open-sodver"));
      appendEntry(trimmed, [{ text: "Opened About Sodium (Version 27M2).", tone: "success" }]);
      onClose();
      return;
    }

    // screensight / /screensight
    if (cmd === "screensight" || cmd === "/screensight") {
      if (onLaunchRoute) {
        onLaunchRoute("/screensight");
      } else {
        window.dispatchEvent(new CustomEvent("sodium:open-screensight"));
      }
      appendEntry(trimmed, [{ text: "Launched Screensight toolbar.", tone: "success" }]);
      onClose();
      return;
    }

    // taskmgr / /taskmgr / task-manager / /task-manager / activity-monitor
    if (
      cmd === "taskmgr" ||
      cmd === "/taskmgr" ||
      cmd === "task-manager" ||
      cmd === "/task-manager" ||
      cmd === "activity-monitor" ||
      cmd === "/activity-monitor"
    ) {
      if (onLaunchRoute) {
        onLaunchRoute("/activity-monitor");
      } else {
        window.dispatchEvent(
          new CustomEvent("vplay:launch-legacy-route", { detail: { route: "/activity-monitor" } }),
        );
      }
      appendEntry(trimmed, [{ text: "Opened Activity Monitor.", tone: "success" }]);
      onClose();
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
        appendEntry(trimmed, [
          { text: `SodiumOS Mode UI scale updated to "${scale}".`, tone: "success" },
        ]);
      } else {
        appendEntry(trimmed, [
          { text: "Invalid syntax for /ui.", tone: "error" },
          { text: "Usage: /ui /si /small|default|large", tone: "muted" },
        ]);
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
        showAppToast(`Theme switched to ${modeLabel} mode`, {
          source: "settings",
        });
        appendEntry(trimmed, [
          { text: `Overall theme changed to "${modeLabel}".`, tone: "success" },
        ]);
      } else {
        appendEntry(trimmed, [
          { text: "Invalid syntax for /theme.", tone: "error" },
          { text: "Usage: /theme /day|night", tone: "muted" },
        ]);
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
        appendEntry(trimmed, [
          { text: `Dockbar search appearance changed to "${style}".`, tone: "success" },
        ]);
      } else {
        appendEntry(trimmed, [
          { text: "Invalid syntax for /search.", tone: "error" },
          { text: "Usage: /search /appearance /box|button", tone: "muted" },
        ]);
      }
      return;
    }

    // /taskbar /si /small|default|large OR /taskbar /alignment /center|left
    if (cmd === "/taskbar") {
      const sub = lowerTokens[1];
      const val = lowerTokens[2];
      if (sub === "/si" && (val === "/small" || val === "/default" || val === "/large")) {
        const scale = val.slice(1) as "small" | "default" | "large";
        updateSetting("taskbarScale", scale);
        showAppToast(`Dockbar scale set to ${scale}`, { source: "settings" });
        appendEntry(trimmed, [{ text: `Dockbar scale updated to "${scale}".`, tone: "success" }]);
        return;
      }
      if (sub === "/alignment" && (val === "/center" || val === "/left")) {
        const alignment = val.slice(1) as "center" | "left";
        updateSetting("taskbarAlignment", alignment);
        showAppToast(`Dockbar alignment set to ${alignment}`, { source: "settings" });
        appendEntry(trimmed, [
          { text: `Dockbar alignment adjusted to "${alignment}".`, tone: "success" },
        ]);
        return;
      }
      if (
        sub === "/location" &&
        (val === "/bottom" || val === "/top" || val === "/left" || val === "/right")
      ) {
        const location = val.slice(1) as "bottom" | "top" | "left" | "right";
        updateSetting("taskbarLocation", location);
        showAppToast(`Dockbar location set to ${location}`, { source: "settings" });
        appendEntry(trimmed, [
          { text: `Dockbar location changed to "${location}".`, tone: "success" },
        ]);
        return;
      }
      appendEntry(trimmed, [
        { text: "Invalid syntax for /taskbar.", tone: "error" },
        {
          text: "Usage: /taskbar /si /small|default|large  |  /taskbar /alignment /center|left  |  /taskbar /location /bottom|top|left|right",
          tone: "muted",
        },
      ]);
      return;
    }

    // /vivetool /list OR /vivetool /enable|disable /id:<ID number>
    if (cmd === "/vivetool") {
      const sub = lowerTokens[1];
      if (sub === "/list") {
        const features = getViveFeatures();
        appendEntry(trimmed, [
          { text: "ViVeTool v0.3.3 — Available Vive Features:", tone: "accent" },
          { text: "  ID         State      Feature Name", tone: "muted" },
          { text: "  --------   --------   ------------------------", tone: "muted" },
          ...features.map((f) => {
            const isEnabled = Boolean(settings[f.key]);
            const stateLabel = isEnabled ? "Enabled " : "Disabled";
            const nextAction = isEnabled ? "disable" : "enable";
            return {
              text: `  ${f.id}   ${stateLabel}   ${f.name}`,
              tone: (isEnabled ? "success" : "default") as ConsoleLine["tone"],
              prefillCommand: `/vivetool /${nextAction} /id:${f.id}`,
            };
          }),
          { text: "Tip: Click any row above to prefill its toggle command.", tone: "muted" },
        ]);
        return;
      }

      if (sub === "/enable" || sub === "/disable") {
        const shouldEnable = sub === "/enable";
        const idArg = lowerTokens[2] || "";
        let extractedId = "";
        if (idArg.startsWith("/id:")) {
          extractedId = idArg.slice(4);
        } else if (idArg.startsWith("/id=")) {
          extractedId = idArg.slice(4);
        } else if (idArg === "/id" && lowerTokens[3]) {
          extractedId = lowerTokens[3];
        }

        if (!/^\d{8}$/.test(extractedId)) {
          appendEntry(trimmed, [
            { text: "Error: Missing or invalid 8-digit feature ID.", tone: "error" },
            {
              text: "Usage: /vivetool /enable|disable /id:<8-digit ID>  (Run /vivetool /list to view IDs)",
              tone: "muted",
              prefillCommand: "/vivetool /list",
            },
          ]);
          return;
        }

        const feature = findViveFeatureById(extractedId);
        if (!feature) {
          appendEntry(trimmed, [
            { text: `Error: Vive feature with ID "${extractedId}" was not found.`, tone: "error" },
            {
              text: "Run /vivetool /list to see valid 8-digit feature IDs.",
              tone: "muted",
              prefillCommand: "/vivetool /list",
            },
          ]);
          return;
        }

        updateSetting(feature.key as keyof SystemSettings, shouldEnable as never);
        showAppToast(
          `${shouldEnable ? "Enabled" : "Disabled"} Vive feature: ${feature.name} (${feature.id})`,
          { source: "settings" },
        );
        appendEntry(trimmed, [
          { text: "Successfully set feature configuration(s).", tone: "success" },
          {
            text: `  [${feature.id}] ${feature.name} -> ${shouldEnable ? "Enabled" : "Disabled"}`,
            tone: "default",
          },
        ]);
        return;
      }

      appendEntry(trimmed, [
        { text: "Invalid syntax for /vivetool.", tone: "error" },
        {
          text: "Usage: /vivetool /list  |  /vivetool /enable|disable /id:<ID number>",
          tone: "muted",
        },
      ]);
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
      appendEntry(trimmed, [
        { text: "Liquid Glass has been force disabled.", tone: "success" },
        {
          text: "You can re-enable it anytime in Preferences → Insider Program → Vive Features.",
          tone: "muted",
        },
      ]);
      return;
    }

    // /session
    if (cmd === "/session") {
      appendEntry(trimmed, [
        {
          text: "App experience has been removed. SodiumOS is now the primary experience.",
          tone: "muted",
        },
      ]);
      return;
    }

    // Unrecognized command
    appendEntry(trimmed, [
      {
        text: `'${tokens[0]}' is not recognized as an internal or external command.`,
        tone: "error",
      },
      { text: "Type /help to see all supported commands.", tone: "muted", prefillCommand: "/help" },
    ]);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Tab") {
      if (matchingSuggestions.length > 0) {
        e.preventDefault();
        setInputValue(matchingSuggestions[0].insertText);
      }
      return;
    }
    if (e.key === "ArrowUp") {
      if (cmdHistory.length > 0) {
        e.preventDefault();
        const nextIdx = Math.min(historyIdx + 1, cmdHistory.length - 1);
        setHistoryIdx(nextIdx);
        setInputValue(cmdHistory[nextIdx]);
      }
      return;
    }
    if (e.key === "ArrowDown") {
      if (historyIdx > 0) {
        e.preventDefault();
        const nextIdx = historyIdx - 1;
        setHistoryIdx(nextIdx);
        setInputValue(cmdHistory[nextIdx]);
      } else if (historyIdx === 0) {
        e.preventDefault();
        setHistoryIdx(-1);
        setInputValue("");
      }
    }
  };

  if (typeof document === "undefined") return null;

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="windows-direct-command-flyout-wrapper"
          initial={
            settings.reduceAllMotion || settings.animateDockFlyouts === false
              ? false
              : isMobileMode
                ? { y: "100%", opacity: 0 }
                : settings.windowsMode && taskbarLocation === "left"
                  ? { x: "-110%", opacity: 0 }
                  : { x: "110%", opacity: 0 }
          }
          animate={{
            x: 0,
            y: 0,
            opacity: 1,
            transition:
              settings.reduceAllMotion || settings.animateDockFlyouts === false
                ? { duration: 0 }
                : { duration: 0.28, ease: [0.22, 1, 0.36, 1] },
          }}
          exit={
            settings.reduceAllMotion || settings.animateDockFlyouts === false
              ? undefined
              : isMobileMode
                ? {
                    y: "100%",
                    opacity: 0,
                    transition: { duration: 0.2, ease: [0.4, 0, 1, 1] },
                  }
                : {
                    x: settings.windowsMode && taskbarLocation === "left" ? "-110%" : "110%",
                    opacity: 0,
                    transition: { duration: 0.2, ease: [0.4, 0, 1, 1] },
                  }
          }
          style={{
            zIndex: 9100,
            paddingBottom:
              isMobileMode || !settings.windowsMode || taskbarLocation === "bottom"
                ? `${edgeOffset}px`
                : "12px",
            paddingTop: isMobileMode
              ? `${MOBILE_TOP_BAR_HEIGHT_PX + 8}px`
              : settings.windowsMode && taskbarLocation === "top"
                ? `${effectiveMenuBarHeight + edgeOffset}px`
                : effectiveMenuBarHeight > 0
                  ? `${effectiveMenuBarHeight + 8}px`
                  : undefined,
            paddingLeft:
              !isMobileMode && settings.windowsMode && taskbarLocation === "left"
                ? `${edgeOffset}px`
                : undefined,
            paddingRight:
              !isMobileMode && settings.windowsMode && taskbarLocation === "right"
                ? `${edgeOffset}px`
                : undefined,
          }}
          className={`fixed inset-x-0 flex px-3 pointer-events-none ${
            isMobileMode
              ? "bottom-0 justify-center"
              : settings.windowsMode && taskbarLocation === "top"
                ? "top-0 justify-center sm:justify-end"
                : settings.windowsMode && taskbarLocation === "left"
                  ? "bottom-0 justify-center sm:justify-start"
                  : "bottom-0 justify-center sm:justify-end"
          }`}
        >
          <div
            ref={flyoutRef}
            id="windows-direct-command-flyout"
            role="dialog"
            aria-label="Direct Command"
            style={{
              maxHeight: isMobileMode
                ? `calc(100vh - ${MOBILE_TOP_BAR_HEIGHT_PX + MOBILE_TASKBAR_HEIGHT_PX + 16}px)`
                : isReimaginedDockbar
                  ? `calc(100vh - ${
                      effectiveMenuBarHeight +
                      (taskbarLocation === "left" || taskbarLocation === "right"
                        ? 0
                        : taskbarThickness) +
                      24
                    }px)`
                  : undefined,
            }}
            className={`pointer-events-auto w-full ${isMobileMode ? "max-w-[440px]" : "max-w-[490px]"} rounded-[14px] border border-black/10 dark:border-white/[0.12] shadow-none overflow-hidden flex flex-col`}
          >
            {/* Upper Frosted Command Prompt Console Area */}
            <div
              style={{
                backgroundColor: isLightMode
                  ? "rgba(235, 240, 248, 0.86)"
                  : "rgba(24, 27, 33, 0.88)",
                backdropFilter: "blur(36px) saturate(175%)",
                WebkitBackdropFilter: "blur(36px) saturate(175%)",
              }}
              className="flex flex-col"
            >
              {/* Title Bar Strip */}
              <div className="flex items-center justify-between px-3.5 py-2 border-b border-black/[0.06] dark:border-white/[0.08]">
                <div className="flex items-center gap-2 min-w-0">
                  <img
                    src="/assets/aistudio/direct_command_6240d59d.png"
                    alt=""
                    draggable={false}
                    className="w-4 h-4 object-contain shrink-0"
                  />
                  <span className="text-[12.5px] font-semibold text-[#111827] dark:text-white truncate">
                    Direct Command
                  </span>
                  <span className="text-[10.5px] font-mono px-1.5 py-0.5 rounded-[4px] bg-black/[0.06] dark:bg-white/[0.08] text-black/65 dark:text-white/65">
                    cmd
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      setEntries([]);
                      inputRef.current?.focus();
                    }}
                    title="Clear output"
                    aria-label="Clear output"
                    className="h-6 px-2 rounded-[5px] flex items-center gap-1 text-[11px] text-black/65 dark:text-white/65 hover:bg-black/[0.06] dark:hover:bg-white/[0.08] hover:text-black dark:hover:text-white transition-colors cursor-pointer border-none bg-transparent"
                  >
                    <Trash2 className="w-3 h-3" />
                    <span>Clear</span>
                  </button>
                  <button
                    type="button"
                    onClick={onClose}
                    aria-label="Close Direct Command"
                    className="w-6 h-6 rounded-[5px] flex items-center justify-center text-black/65 dark:text-white/65 hover:bg-black/[0.06] dark:hover:bg-white/[0.08] hover:text-black dark:hover:text-white transition-colors cursor-pointer border-none bg-transparent"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Console Output Scroll Area */}
              <div className="px-3.5 py-2.5 h-[260px] sm:h-[290px] overflow-y-auto sidebar-scroller font-mono text-[11.5px] leading-[1.55] space-y-2.5 text-[#111827] dark:text-[#e5e7eb] select-text">
                {entries.length === 0 ? (
                  <div className="text-black/45 dark:text-white/45 italic">
                    Console cleared. Type /help to list available commands.
                  </div>
                ) : (
                  entries.map((entry) => (
                    <div key={entry.id} className="space-y-0.5">
                      {entry.command && (
                        <div className="flex items-start gap-1.5 font-semibold text-[#111827] dark:text-white">
                          <span className="text-[#005fb8] dark:text-[#4cc2ff] shrink-0">
                            C:\Sodium&gt;
                          </span>
                          <span className="break-all">{entry.command}</span>
                        </div>
                      )}
                      {entry.lines.map((line, idx) => {
                        const toneClass =
                          line.tone === "error"
                            ? "text-[#c42b1c] dark:text-[#ff7b89]"
                            : line.tone === "success"
                              ? "text-[#0f7b0f] dark:text-[#6ccb5f]"
                              : line.tone === "accent"
                                ? "text-[#005fb8] dark:text-[#4cc2ff] font-semibold"
                                : line.tone === "muted"
                                  ? "text-black/55 dark:text-white/55"
                                  : "text-[#1f2937] dark:text-[#e5e7eb]";

                        if (line.prefillCommand) {
                          return (
                            <button
                              key={idx}
                              type="button"
                              onClick={() => {
                                setInputValue(line.prefillCommand!);
                                inputRef.current?.focus();
                              }}
                              className={`block w-full text-left whitespace-pre-wrap break-words rounded-[4px] px-1 -mx-1 py-0.5 hover:bg-black/[0.06] dark:hover:bg-white/[0.08] transition-colors cursor-pointer border-none bg-transparent font-mono ${toneClass}`}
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
                <div ref={outputEndRef} />
              </div>

              {/* Autocomplete Suggestions while typing / */}
              {matchingSuggestions.length > 0 && (
                <div className="px-2 pb-1.5 pt-1 border-t border-black/[0.06] dark:border-white/[0.07] space-y-0.5">
                  {matchingSuggestions.map((s) => (
                    <button
                      key={s.syntax}
                      type="button"
                      onClick={() => {
                        setInputValue(s.insertText);
                        inputRef.current?.focus();
                      }}
                      className="w-full px-2.5 py-1.5 rounded-[6px] flex items-center justify-between gap-3 text-left hover:bg-black/[0.06] dark:hover:bg-white/[0.08] transition-colors cursor-pointer border-none bg-transparent"
                    >
                      <span className="font-mono text-[11.5px] font-medium text-[#005fb8] dark:text-[#4cc2ff] truncate">
                        {s.syntax}
                      </span>
                      <span className="text-[11px] text-black/55 dark:text-white/55 truncate shrink-0 max-w-[46%]">
                        {s.description}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Bottom Command Prompt Input Strip (matching Search UI strip) */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                executeCommand(inputValue);
              }}
              style={{
                backgroundColor: isLightMode
                  ? "rgba(255, 255, 255, 0.96)"
                  : "rgba(20, 22, 27, 0.96)",
              }}
              className="h-[46px] px-3.5 border-t border-black/[0.06] dark:border-white/[0.08] flex items-center gap-2 shrink-0"
            >
              <span className="font-mono text-[12.5px] font-semibold text-[#005fb8] dark:text-[#4cc2ff] shrink-0 select-none">
                C:\&gt;
              </span>
              <input
                ref={inputRef}
                id="windows-direct-command-input"
                type="text"
                value={inputValue}
                onChange={(e) => {
                  setInputValue(e.target.value);
                  setHistoryIdx(-1);
                }}
                onKeyDown={handleKeyDown}
                placeholder="Type a command (e.g. /help)"
                autoComplete="off"
                spellCheck={false}
                className="flex-1 min-w-0 !bg-transparent font-mono text-[13px] text-[#111827] dark:text-white placeholder-black/50 dark:placeholder-white/50 !outline-none focus:!outline-none !border-none !shadow-none"
              />
              {inputValue && (
                <button
                  type="button"
                  onClick={() => {
                    setInputValue("");
                    inputRef.current?.focus();
                  }}
                  aria-label="Clear command"
                  className="w-5 h-5 rounded-full flex items-center justify-center hover:bg-black/10 dark:hover:bg-white/15 cursor-pointer border-none bg-transparent text-black/60 dark:text-white/70"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
              <button
                type="submit"
                aria-label="Run command"
                title="Run command (Enter)"
                className="w-7 h-7 rounded-[6px] flex items-center justify-center bg-[#0078d4]/12 dark:bg-[#4cc2ff]/15 hover:bg-[#0078d4]/22 dark:hover:bg-[#4cc2ff]/25 text-[#005fb8] dark:text-[#4cc2ff] transition-colors cursor-pointer border-none shrink-0"
              >
                <CornerDownLeft className="w-3.5 h-3.5" />
              </button>
            </form>
          </div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
};
