import React, { useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  Bold,
  Check,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Code,
  Columns2,
  Copy,
  Download,
  Eye,
  FilePlus,
  FileText,
  FolderOpen,
  Heading1,
  Heading2,
  Italic,
  Link as LinkIcon,
  List,
  ListOrdered,
  Minus,
  MoreHorizontal,
  PanelLeft,
  PenLine,
  Plus,
  Quote,
  Redo2,
  Replace,
  RotateCcw,
  Save,
  SearchSparkle,
  Settings,
  Strikethrough,
  Table2,
  Trash2,
  Undo2,
  WrapText,
  X,
} from "@/sparkle/components/FluentRegularIcons";
import { WindowTitleBarPortalContext } from "../components/WindowFrame";
import { getWindowFrameSurfaceStyle } from "../components/WindowAppSidebar";
import { WindowsContextMenu, type WindowsContextMenuItem } from "../components/WindowsContextMenu";
import { useSettings } from "../hooks/useSettings";
import { useRubberBandBounce } from "../hooks/useRubberBandBounce";
import { showAppToast } from "../utils/toast";

interface MacNotesProps {
  navigate?: (route: string, state?: unknown) => void;
  routeState?: unknown;
}

type LineEnding = "CRLF" | "LF";
type DocFormat = "plain" | "markdown";
type ViewDisplayMode = "formatted" | "source" | "split" | "preview";
type NotepadFontFamily = "Consolas" | "Cascadia Mono" | "JetBrains Mono" | "Segoe UI";

interface HistorySnapshot {
  content: string;
  htmlContent: string;
}

interface NotepadTab {
  id: string;
  title: string;
  content: string;
  htmlContent: string;
  savedContent: string;
  dirty: boolean;
  lineEnding: LineEnding;
  format: DocFormat;
  encoding: string;
  zoom: number;
  explorerEntryId?: string | undefined;
  explorerParentId?: string | undefined;
  undoStack: HistorySnapshot[];
  redoStack: HistorySnapshot[];
}

interface NotepadPrefs {
  showFormattingBar: boolean;
  showStatusBar: boolean;
  wordWrap: boolean;
  defaultFormat: DocFormat;
  fontFamily: NotepadFontFamily;
  fontSize: number;
  themeOverride: "system" | "dark" | "light";
}

interface ExplorerFsEntry {
  id: string;
  parentId: string;
  name: string;
  kind: string;
  sizeBytes?: number;
  modifiedAt: number;
  locationLabel?: string;
  pathLabel?: string;
  fileExtension?: string;
  textContent?: string;
  [key: string]: unknown;
}

interface PendingNotepadOpenPayload {
  id?: string | undefined;
  parentId?: string | undefined;
  name: string;
  textContent?: string | undefined;
  fileExtension?: string | undefined;
}

const TABS_STORAGE_KEY = "sparkle_notepad_tabs_v2";
const ACTIVE_TAB_STORAGE_KEY = "sparkle_notepad_active_tab_v2";
const PREFS_STORAGE_KEY = "sparkle_notepad_prefs_v1";
const EXPLORER_FS_STORAGE_KEY = "sparkle_file_explorer_v1";
const EXPLORER_OPEN_PAYLOAD_KEY = "sparkle_notepad_open_entry_v1";

const DEFAULT_PREFS: NotepadPrefs = {
  showFormattingBar: true,
  showStatusBar: true,
  wordWrap: true,
  defaultFormat: "markdown",
  fontFamily: "Segoe UI",
  fontSize: 14,
  themeOverride: "system",
};

const FONT_FAMILIES: NotepadFontFamily[] = [
  "Segoe UI",
  "Consolas",
  "Cascadia Mono",
  "JetBrains Mono",
];

function getFontStack(family: NotepadFontFamily): string {
  switch (family) {
    case "Consolas":
      return 'Consolas, "SF Mono", Menlo, monospace';
    case "Cascadia Mono":
      return '"Cascadia Mono", "SF Mono", Consolas, monospace';
    case "JetBrains Mono":
      return '"JetBrains Mono", "SF Mono", Consolas, monospace';
    case "Segoe UI":
    default:
      return '"Inter", "Segoe UI", -apple-system, BlinkMacSystemFont, sans-serif';
  }
}

function sanitizeLinkUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "#";
  if (/^(https?:|mailto:|tel:)/i.test(trimmed)) return trimmed;
  if (trimmed.startsWith("/") || trimmed.startsWith("#")) return trimmed;
  return `https://${trimmed}`;
}

function escapeHtmlBasic(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function createInitialTab(defaultFormat: DocFormat = "markdown"): NotepadTab {
  return {
    id: `notepad-tab-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    title: "Untitled",
    content: "",
    htmlContent: "",
    savedContent: "",
    dirty: false,
    lineEnding: "CRLF",
    format: defaultFormat,
    encoding: "UTF-8",
    zoom: 100,
    undoStack: [],
    redoStack: [],
  };
}

function createBlankTab(index: number, defaultFormat: DocFormat): NotepadTab {
  return {
    id: `notepad-tab-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    title: index <= 1 ? "Untitled" : `Untitled ${index}`,
    content: "",
    htmlContent: "",
    savedContent: "",
    dirty: false,
    lineEnding: "CRLF",
    format: defaultFormat,
    encoding: "UTF-8",
    zoom: 100,
    undoStack: [],
    redoStack: [],
  };
}

function normalizeSnapshotArray(raw: unknown): HistorySnapshot[] {
  if (!Array.isArray(raw)) return [];
  return raw.slice(-40).map((item) => {
    if (typeof item === "string") {
      return { content: item, htmlContent: escapeHtmlBasic(item) };
    }
    if (item && typeof item === "object") {
      const obj = item as Partial<HistorySnapshot>;
      const content = typeof obj.content === "string" ? obj.content : "";
      const htmlContent =
        typeof obj.htmlContent === "string" ? obj.htmlContent : escapeHtmlBasic(content);
      return { content, htmlContent };
    }
    return { content: "", htmlContent: "" };
  });
}

function loadPrefs(): NotepadPrefs {
  try {
    const raw = localStorage.getItem(PREFS_STORAGE_KEY);
    if (!raw) return DEFAULT_PREFS;
    const parsed = JSON.parse(raw) as Partial<NotepadPrefs>;
    return { ...DEFAULT_PREFS, ...parsed };
  } catch {
    return DEFAULT_PREFS;
  }
}

function loadInitialTabs(): NotepadTab[] {
  try {
    const raw = localStorage.getItem(TABS_STORAGE_KEY);
    if (!raw) return [createInitialTab("markdown")];
    const parsed = JSON.parse(raw) as NotepadTab[];
    if (!Array.isArray(parsed) || parsed.length === 0) return [createInitialTab("markdown")];
    return parsed.map((t) => {
      const content = typeof t.content === "string" ? t.content : "";
      return {
        ...createBlankTab(1, "markdown"),
        ...t,
        content,
        htmlContent: typeof t.htmlContent === "string" ? t.htmlContent : escapeHtmlBasic(content),
        savedContent: typeof t.savedContent === "string" ? t.savedContent : content,
        undoStack: normalizeSnapshotArray(t.undoStack),
        redoStack: normalizeSnapshotArray(t.redoStack),
      };
    });
  } catch {
    return [createInitialTab("markdown")];
  }
}

function deriveTabTitle(content: string, fallbackTitle: string, isCustomFilename: boolean): string {
  if (isCustomFilename) return fallbackTitle;
  const firstNonEmpty = content
    .split(/\r?\n/)
    .map((line) => line.replace(/^#+\s*/, "").trim())
    .find((line) => line.length > 0);
  if (!firstNonEmpty) return fallbackTitle.startsWith("Untitled") ? fallbackTitle : "Untitled";
  return firstNonEmpty.length > 36 ? `${firstNonEmpty.slice(0, 36)}…` : firstNonEmpty;
}

function getPreviewSnippet(content: string): string {
  const lines = content
    .split(/\r?\n/)
    .map((line) =>
      line
        .replace(/^#{1,6}\s+/, "")
        .replace(/^[-*+]\s+\[[ xX]\]\s+/, "")
        .replace(/^[-*+]\s+/, "")
        .replace(/^\d+\.\s+/, "")
        .replace(/^>\s?/, "")
        .replace(/\*\*/g, "")
        .replace(/~~/g, "")
        .replace(/`/g, "")
        .trim(),
    )
    .filter((line) => line.length > 0);
  if (lines.length === 0) return "No additional text";
  const candidate = lines.length > 1 ? lines[1] : lines[0];
  return candidate.length > 64 ? `${candidate.slice(0, 64)}…` : candidate;
}

function computeLineAndColumn(content: string, caretOffset: number): { line: number; col: number } {
  const clamped = Math.max(0, Math.min(caretOffset, content.length));
  const before = content.slice(0, clamped);
  const lines = before.split("\n");
  return {
    line: lines.length,
    col: (lines[lines.length - 1]?.length ?? 0) + 1,
  };
}

function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

function renderInlineMarkdown(text: string): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  const tokenRegex = /(\*\*[^*]+\*\*|~~[^~]+~~|`[^`]+`|\*[^*]+\*|\[([^\]]+)\]\(([^)]+)\))/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null = null;
  let keyCounter = 0;

  while ((match = tokenRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    const key = `md-inl-${keyCounter++}`;
    if (token.startsWith("**") && token.endsWith("**")) {
      nodes.push(
        <strong key={key} className="font-semibold">
          {token.slice(2, -2)}
        </strong>,
      );
    } else if (token.startsWith("~~") && token.endsWith("~~")) {
      nodes.push(
        <del key={key} className="line-through opacity-70">
          {token.slice(2, -2)}
        </del>,
      );
    } else if (token.startsWith("`") && token.endsWith("`")) {
      nodes.push(
        <code
          key={key}
          className="px-1.5 py-0.5 rounded-[5px] bg-black/[0.06] dark:bg-white/[0.11] font-mono text-[0.88em]"
        >
          {token.slice(1, -1)}
        </code>,
      );
    } else if (token.startsWith("*") && token.endsWith("*")) {
      nodes.push(
        <em key={key} className="italic">
          {token.slice(1, -1)}
        </em>,
      );
    } else if (match[2] && match[3]) {
      const safeHref = sanitizeLinkUrl(match[3]);
      nodes.push(
        <a
          key={key}
          href={safeHref}
          target="_blank"
          rel="noopener noreferrer"
          className="text-[#007aff] dark:text-[#4aa8ff] underline underline-offset-2 hover:opacity-80"
        >
          {match[2]}
        </a>,
      );
    } else {
      nodes.push(token);
    }
    lastIndex = tokenRegex.lastIndex;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }
  return nodes;
}

const MarkdownPreviewPane: React.FC<{
  content: string;
  fontSize: number;
  fontFamily: NotepadFontFamily;
  onToggleTaskLine?: (lineIndex: number) => void;
}> = ({ content, fontSize, fontFamily, onToggleTaskLine }) => {
  const blocks = useMemo(() => {
    const lines = content.split(/\r?\n/);
    const elements: React.ReactNode[] = [];
    let i = 0;

    while (i < lines.length) {
      const line = lines[i] ?? "";

      if (line.trim().startsWith("```")) {
        const lang = line.trim().slice(3).trim();
        const codeLines: string[] = [];
        i += 1;
        while (i < lines.length && !(lines[i] ?? "").trim().startsWith("```")) {
          codeLines.push(lines[i] ?? "");
          i += 1;
        }
        i += 1;
        elements.push(
          <div
            key={`code-${i}`}
            className="my-3 rounded-[10px] border border-black/[0.08] dark:border-white/[0.09] bg-black/[0.04] dark:bg-black/35 overflow-hidden"
          >
            {lang && (
              <div className="px-3 py-1.5 text-[11px] font-mono uppercase tracking-wider opacity-55 border-b border-black/[0.06] dark:border-white/[0.06]">
                {lang}
              </div>
            )}
            <pre className="p-3.5 overflow-x-auto text-[13px] font-mono leading-relaxed">
              <code>{codeLines.join("\n")}</code>
            </pre>
          </div>,
        );
        continue;
      }

      if (/^(\*{3,}|-{3,}|_{3,})\s*$/.test(line.trim())) {
        elements.push(<hr key={`hr-${i}`} className="my-5 border-black/10 dark:border-white/10" />);
        i += 1;
        continue;
      }

      const headingMatch = line.match(/^(#{1,6})\s+(.*)$/);
      if (headingMatch) {
        const level = headingMatch[1]?.length ?? 1;
        const text = headingMatch[2] ?? "";
        const headingClasses: Record<number, string> = {
          1: "text-[1.8em] font-semibold tracking-tight mt-4 mb-2.5 pb-1.5 border-b border-black/[0.08] dark:border-white/[0.09]",
          2: "text-[1.45em] font-semibold tracking-tight mt-4 mb-2",
          3: "text-[1.22em] font-semibold mt-3.5 mb-1.5",
          4: "text-[1.08em] font-semibold mt-3 mb-1",
          5: "text-[0.98em] font-semibold mt-2.5 mb-0.5",
          6: "text-[0.9em] font-semibold opacity-75 mt-2 mb-0.5",
        };
        elements.push(
          <div key={`h-${i}`} className={headingClasses[level]}>
            {renderInlineMarkdown(text)}
          </div>,
        );
        i += 1;
        continue;
      }

      if (line.trim().startsWith(">")) {
        const quoteLines: string[] = [];
        while (i < lines.length && (lines[i] ?? "").trim().startsWith(">")) {
          quoteLines.push((lines[i] ?? "").replace(/^\s*>\s?/, ""));
          i += 1;
        }
        elements.push(
          <blockquote
            key={`bq-${i}`}
            className="my-2.5 pl-3.5 py-0.5 border-l-[3px] border-[#007aff] dark:border-[#0a84ff] opacity-85 space-y-1"
          >
            {quoteLines.map((ql, idx) => (
              <p key={idx}>{renderInlineMarkdown(ql)}</p>
            ))}
          </blockquote>,
        );
        continue;
      }

      if (
        line.includes("|") &&
        i + 1 < lines.length &&
        /^\s*\|?[\s:-]+\|[\s|:-]*$/.test(lines[i + 1] ?? "")
      ) {
        const parseRow = (raw: string) =>
          raw
            .trim()
            .replace(/^\|/, "")
            .replace(/\|$/, "")
            .split("|")
            .map((cell) => cell.trim());
        const headers = parseRow(line);
        i += 2;
        const bodyRows: string[][] = [];
        while (
          i < lines.length &&
          (lines[i] ?? "").includes("|") &&
          (lines[i] ?? "").trim() !== ""
        ) {
          bodyRows.push(parseRow(lines[i] ?? ""));
          i += 1;
        }
        elements.push(
          <div
            key={`tbl-${i}`}
            className="my-3 overflow-x-auto rounded-[8px] border border-black/[0.08] dark:border-white/[0.09]"
          >
            <table className="w-full text-left border-collapse text-[0.94em]">
              <thead className="bg-black/[0.04] dark:bg-white/[0.06]">
                <tr>
                  {headers.map((h, idx) => (
                    <th
                      key={idx}
                      className="px-3 py-2 font-semibold border-b border-black/[0.08] dark:border-white/[0.09]"
                    >
                      {renderInlineMarkdown(h)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {bodyRows.map((row, rIdx) => (
                  <tr
                    key={rIdx}
                    className={rIdx % 2 === 1 ? "bg-black/[0.02] dark:bg-white/[0.025]" : undefined}
                  >
                    {headers.map((_, cIdx) => (
                      <td
                        key={cIdx}
                        className="px-3 py-2 border-b border-black/[0.05] dark:border-white/[0.05]"
                      >
                        {renderInlineMarkdown(row[cIdx] ?? "")}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>,
        );
        continue;
      }

      const taskMatch = line.match(/^\s*[-*+]\s+\[([ xX])\]\s+(.*)$/);
      if (taskMatch) {
        const startIdx = i;
        const tasks: Array<{ lineIndex: number; checked: boolean; text: string }> = [];
        while (i < lines.length) {
          const m = (lines[i] ?? "").match(/^\s*[-*+]\s+\[([ xX])\]\s+(.*)$/);
          if (!m) break;
          tasks.push({
            lineIndex: i,
            checked: m[1]?.toLowerCase() === "x",
            text: m[2] ?? "",
          });
          i += 1;
        }
        elements.push(
          <ul key={`task-${startIdx}`} className="my-2 space-y-1.5">
            {tasks.map((task) => (
              <li key={task.lineIndex} className="flex items-start gap-2.5">
                <button
                  type="button"
                  data-notes-plain-btn="true"
                  onClick={() => onToggleTaskLine?.(task.lineIndex)}
                  aria-label={task.checked ? "Uncheck task" : "Check task"}
                  className={`mt-[3px] w-[16px] h-[16px] rounded-[4px] flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
                    task.checked
                      ? "bg-[#007aff] text-white border border-[#007aff]"
                      : "bg-transparent border border-black/25 dark:border-white/30 hover:border-[#007aff]"
                  }`}
                >
                  {task.checked && <Check className="w-3 h-3" />}
                </button>
                <span className={task.checked ? "line-through opacity-55" : ""}>
                  {renderInlineMarkdown(task.text)}
                </span>
              </li>
            ))}
          </ul>,
        );
        continue;
      }

      if (/^\s*[-*+]\s+/.test(line)) {
        const items: string[] = [];
        while (i < lines.length && /^\s*[-*+]\s+/.test(lines[i] ?? "")) {
          items.push((lines[i] ?? "").replace(/^\s*[-*+]\s+/, ""));
          i += 1;
        }
        elements.push(
          <ul key={`ul-${i}`} className="my-2 pl-5 list-disc space-y-1">
            {items.map((item, idx) => (
              <li key={idx}>{renderInlineMarkdown(item)}</li>
            ))}
          </ul>,
        );
        continue;
      }

      if (/^\s*\d+\.\s+/.test(line)) {
        const items: string[] = [];
        while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i] ?? "")) {
          items.push((lines[i] ?? "").replace(/^\s*\d+\.\s+/, ""));
          i += 1;
        }
        elements.push(
          <ol key={`ol-${i}`} className="my-2 pl-5 list-decimal space-y-1">
            {items.map((item, idx) => (
              <li key={idx}>{renderInlineMarkdown(item)}</li>
            ))}
          </ol>,
        );
        continue;
      }

      if (line.trim() === "") {
        elements.push(<div key={`sp-${i}`} className="h-3" />);
        i += 1;
        continue;
      }

      elements.push(
        <p key={`p-${i}`} className="my-1 leading-relaxed">
          {renderInlineMarkdown(line)}
        </p>,
      );
      i += 1;
    }

    return elements;
  }, [content, onToggleTaskLine]);

  if (!content.trim()) {
    return (
      <div className="h-full flex flex-col items-center justify-center opacity-45 py-16 text-center select-none">
        <FileText className="w-10 h-10 mb-3 opacity-60" />
        <p className="text-[14px] font-medium">Empty note</p>
        <p className="text-[12px] mt-1">Switch to Write or Split view to start typing.</p>
      </div>
    );
  }

  return (
    <div
      style={{ fontSize: `${fontSize}px`, fontFamily: getFontStack(fontFamily) }}
      className="max-w-[780px] mx-auto w-full py-2 text-[#1d1d1f] dark:text-[#f5f5f7] select-text"
    >
      {blocks}
    </div>
  );
};

const OvalToggle: React.FC<{
  checked: boolean;
  onChange: () => void;
  label: string;
}> = ({ checked, onChange, label }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={label}
    data-notes-plain-btn="true"
    onClick={onChange}
    className="mac-oval-toggle relative inline-flex h-[22px] w-[44px] shrink-0 items-center rounded-full p-[2px] border-0 outline-none cursor-pointer"
  >
    <span aria-hidden="true" />
  </button>
);

export const MacNotes: React.FC<MacNotesProps> = () => {
  const { settings } = useSettings();
  const { isInsideWindowFrame } = useContext(WindowTitleBarPortalContext);

  const [prefs, setPrefs] = useState<NotepadPrefs>(() => loadPrefs());
  const [tabs, setTabs] = useState<NotepadTab[]>(() => loadInitialTabs());
  const [activeTabId, setActiveTabId] = useState<string>(() => {
    try {
      const savedId = localStorage.getItem(ACTIVE_TAB_STORAGE_KEY);
      const initial = loadInitialTabs();
      if (savedId && initial.some((t) => t.id === savedId)) return savedId;
      return initial[0]?.id ?? "";
    } catch {
      return loadInitialTabs()[0]?.id ?? "";
    }
  });

  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [isSettingsView, setIsSettingsView] = useState(false);
  const [viewMode, setViewMode] = useState<ViewDisplayMode>("formatted");
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [findOpen, setFindOpen] = useState(false);
  const [findQuery, setFindQuery] = useState("");
  const [replaceQuery, setReplaceQuery] = useState("");
  const [findCaseSensitive, setFindCaseSensitive] = useState(false);
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const [editingTitleId, setEditingTitleId] = useState<string | null>(null);
  const [titleDraft, setTitleDraft] = useState("");
  const [customTitledIds, setCustomTitledIds] = useState<Record<string, boolean>>({});
  const [caretOffset, setCaretOffset] = useState(0);
  const [contextMenu, setContextMenu] = useState<{
    x: number;
    y: number;
    tab: NotepadTab;
  } | null>(null);

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const findInputRef = useRef<HTMLInputElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const moreMenuRef = useRef<HTMLDivElement | null>(null);
  const titleInputRef = useRef<HTMLInputElement | null>(null);

  const { scrollRef: sidebarScrollRef, innerRef: sidebarBounceRef } = useRubberBandBounce<
    HTMLDivElement,
    HTMLDivElement
  >(undefined, { maxOffset: 34, disabled: Boolean(settings.reduceAllMotion) });

  const { scrollRef: mainScrollRef, innerRef: mainBounceRef } = useRubberBandBounce<
    HTMLDivElement,
    HTMLDivElement
  >(undefined, { maxOffset: 38, disabled: Boolean(settings.reduceAllMotion) });

  const isLightMode = useMemo(() => {
    if (prefs.themeOverride === "light") return true;
    if (prefs.themeOverride === "dark") return false;
    return settings.theme === "light";
  }, [prefs.themeOverride, settings.theme]);

  const activeTab = useMemo(
    () => tabs.find((t) => t.id === activeTabId) ?? tabs[0],
    [tabs, activeTabId],
  );

  // Persist prefs, tabs, activeTabId
  useEffect(() => {
    try {
      localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(prefs));
    } catch {
      // ignore quota errors
    }
  }, [prefs]);

  useEffect(() => {
    try {
      localStorage.setItem(TABS_STORAGE_KEY, JSON.stringify(tabs));
    } catch {
      // ignore quota errors
    }
  }, [tabs]);

  useEffect(() => {
    try {
      if (activeTab?.id) localStorage.setItem(ACTIVE_TAB_STORAGE_KEY, activeTab.id);
    } catch {
      // ignore storage errors
    }
  }, [activeTab?.id]);

  // Focus morphing search input when expanded
  useEffect(() => {
    if (searchOpen) {
      const id = window.setTimeout(() => searchInputRef.current?.focus(), 60);
      return () => window.clearTimeout(id);
    }
    return undefined;
  }, [searchOpen]);

  useEffect(() => {
    if (findOpen) {
      const id = window.setTimeout(() => findInputRef.current?.focus(), 40);
      return () => window.clearTimeout(id);
    }
    return undefined;
  }, [findOpen]);

  useEffect(() => {
    if (editingTitleId) {
      titleInputRef.current?.focus();
      titleInputRef.current?.select();
    }
  }, [editingTitleId]);

  // Close More popover on outside click
  useEffect(() => {
    if (!moreMenuOpen) return undefined;
    const onPointerDown = (e: PointerEvent) => {
      if (!moreMenuRef.current?.contains(e.target as Node)) {
        setMoreMenuOpen(false);
      }
    };
    window.addEventListener("pointerdown", onPointerDown);
    return () => window.removeEventListener("pointerdown", onPointerDown);
  }, [moreMenuOpen]);

  // Open pending entry sent from Searcher / File Explorer / Widgets
  const openExplorerPayloadInTab = useCallback((payload: PendingNotepadOpenPayload) => {
    const raw = payload.textContent ?? "";
    const hasCrlf = raw.includes("\r\n");
    const normalized = raw.replace(/\r\n/g, "\n");
    const isMd = /\.(md|markdown)$/i.test(payload.name) || payload.fileExtension === "md";

    setTabs((prev) => {
      const existing = payload.id ? prev.find((t) => t.explorerEntryId === payload.id) : undefined;
      if (existing) {
        setActiveTabId(existing.id);
        if (!existing.dirty) {
          return prev.map((t) =>
            t.id === existing.id
              ? {
                  ...t,
                  title: payload.name,
                  content: normalized,
                  htmlContent: escapeHtmlBasic(normalized),
                  savedContent: normalized,
                  format: isMd ? "markdown" : "plain",
                }
              : t,
          );
        }
        return prev;
      }

      const newTab: NotepadTab = {
        id: `notepad-tab-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        title: payload.name,
        content: normalized,
        htmlContent: escapeHtmlBasic(normalized),
        savedContent: normalized,
        dirty: false,
        lineEnding: hasCrlf ? "CRLF" : "LF",
        format: isMd ? "markdown" : "plain",
        encoding: "UTF-8",
        zoom: 100,
        explorerEntryId: payload.id,
        explorerParentId: payload.parentId,
        undoStack: [],
        redoStack: [],
      };
      setCustomTitledIds((m) => ({ ...m, [newTab.id]: true }));
      setActiveTabId(newTab.id);
      return [...prev, newTab];
    });
    setIsSettingsView(false);
  }, []);

  useEffect(() => {
    const checkPendingOpen = () => {
      try {
        const raw = localStorage.getItem(EXPLORER_OPEN_PAYLOAD_KEY);
        if (!raw) return;
        localStorage.removeItem(EXPLORER_OPEN_PAYLOAD_KEY);
        const parsed = JSON.parse(raw) as PendingNotepadOpenPayload;
        if (parsed && parsed.name) {
          openExplorerPayloadInTab(parsed);
        }
      } catch {
        // ignore parse errors
      }
    };

    checkPendingOpen();
    const onOpenEvent = (e: Event) => {
      const custom = e as CustomEvent<PendingNotepadOpenPayload | undefined>;
      try {
        localStorage.removeItem(EXPLORER_OPEN_PAYLOAD_KEY);
      } catch {
        // ignore
      }
      if (custom.detail?.name) {
        openExplorerPayloadInTab(custom.detail);
      } else {
        checkPendingOpen();
      }
    };
    window.addEventListener("sparkle:open-in-notepad", onOpenEvent);
    return () => window.removeEventListener("sparkle:open-in-notepad", onOpenEvent);
  }, [openExplorerPayloadInTab]);

  // Filtered notes for sidebar
  const filteredTabs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return tabs;
    return tabs.filter(
      (t) => t.title.toLowerCase().includes(q) || t.content.toLowerCase().includes(q),
    );
  }, [tabs, searchQuery]);

  // Find match count
  const findMatches = useMemo(() => {
    if (!findQuery || !activeTab) return 0;
    const hay = findCaseSensitive ? activeTab.content : activeTab.content.toLowerCase();
    const needle = findCaseSensitive ? findQuery : findQuery.toLowerCase();
    let count = 0;
    let idx = 0;
    while (needle.length > 0 && (idx = hay.indexOf(needle, idx)) !== -1) {
      count += 1;
      idx += needle.length;
    }
    return count;
  }, [findQuery, findCaseSensitive, activeTab]);

  const updateTabById = useCallback((id: string, updater: (prev: NotepadTab) => NotepadTab) => {
    setTabs((prev) => prev.map((t) => (t.id === id ? updater(t) : t)));
  }, []);

  const updateContent = useCallback(
    (nextContent: string, pushUndo = true) => {
      if (!activeTab) return;
      const isCustom = Boolean(customTitledIds[activeTab.id] || activeTab.explorerEntryId);
      const nextTitle = deriveTabTitle(nextContent, activeTab.title, isCustom);
      updateTabById(activeTab.id, (prev) => {
        const nextUndo = pushUndo
          ? [...prev.undoStack.slice(-39), { content: prev.content, htmlContent: prev.htmlContent }]
          : prev.undoStack;
        return {
          ...prev,
          title: nextTitle,
          content: nextContent,
          htmlContent: escapeHtmlBasic(nextContent),
          dirty: nextContent !== prev.savedContent,
          undoStack: nextUndo,
          redoStack: pushUndo ? [] : prev.redoStack,
        };
      });
    },
    [activeTab, customTitledIds, updateTabById],
  );

  const handleNewNote = useCallback(() => {
    const newTab = createBlankTab(tabs.length + 1, prefs.defaultFormat);
    setTabs((prev) => [newTab, ...prev]);
    setActiveTabId(newTab.id);
    setIsSettingsView(false);
    setViewMode("formatted");
    window.setTimeout(() => textareaRef.current?.focus(), 40);
  }, [tabs.length, prefs.defaultFormat]);

  const handleDuplicateNote = useCallback((tab: NotepadTab) => {
    const copy: NotepadTab = {
      ...tab,
      id: `notepad-tab-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: `${tab.title} Copy`,
      dirty: true,
      explorerEntryId: undefined,
      undoStack: [],
      redoStack: [],
    };
    setCustomTitledIds((m) => ({ ...m, [copy.id]: true }));
    setTabs((prev) => [copy, ...prev]);
    setActiveTabId(copy.id);
    setIsSettingsView(false);
    showAppToast(`Duplicated "${tab.title}"`, { appName: "Notes" });
  }, []);

  const handleDeleteNote = useCallback(
    (tabId: string) => {
      setTabs((prev) => {
        const target = prev.find((t) => t.id === tabId);
        const remaining = prev.filter((t) => t.id !== tabId);
        if (remaining.length === 0) {
          const fresh = createInitialTab(prefs.defaultFormat);
          setActiveTabId(fresh.id);
          if (target) showAppToast(`Deleted "${target.title}"`, { appName: "Notes" });
          return [fresh];
        }
        if (tabId === activeTabId) {
          setActiveTabId(remaining[0].id);
        }
        if (target) showAppToast(`Deleted "${target.title}"`, { appName: "Notes" });
        return remaining;
      });
    },
    [activeTabId, prefs.defaultFormat],
  );

  const handleSaveNote = useCallback(
    (tab: NotepadTab | undefined = activeTab) => {
      if (!tab) return;
      // Sync back to File Explorer if linked
      if (tab.explorerEntryId) {
        try {
          const raw = localStorage.getItem(EXPLORER_FS_STORAGE_KEY);
          if (raw) {
            const parsed = JSON.parse(raw) as ExplorerFsEntry[];
            if (Array.isArray(parsed)) {
              const serialized =
                tab.lineEnding === "CRLF" ? tab.content.replace(/\r?\n/g, "\r\n") : tab.content;
              const updated = parsed.map((entry) =>
                entry.id === tab.explorerEntryId
                  ? {
                      ...entry,
                      name: tab.title,
                      textContent: serialized,
                      sizeBytes: new Blob([serialized]).size,
                      modifiedAt: Date.now(),
                    }
                  : entry,
              );
              localStorage.setItem(EXPLORER_FS_STORAGE_KEY, JSON.stringify(updated));
              window.dispatchEvent(new Event("sparkle:file-explorer-fs-updated"));
            }
          }
        } catch {
          // ignore storage errors
        }
      }
      updateTabById(tab.id, (prev) => ({
        ...prev,
        savedContent: prev.content,
        dirty: false,
      }));
      showAppToast(`Saved "${tab.title}"`, { appName: "Notes" });
    },
    [activeTab, updateTabById],
  );

  const handleDownloadNote = useCallback(
    (tab: NotepadTab | undefined = activeTab) => {
      if (!tab) return;
      const ext = tab.format === "markdown" ? "md" : "txt";
      const baseName = tab.title.replace(/[\\/:*?"<>|]/g, "_").trim() || "Untitled";
      const fileName = /\.(md|markdown|txt|json|csv|html|css|js|ts|log)$/i.test(baseName)
        ? baseName
        : `${baseName}.${ext}`;
      const serialized =
        tab.lineEnding === "CRLF" ? tab.content.replace(/\r?\n/g, "\r\n") : tab.content;
      const blob = new Blob([serialized], { type: "text/plain;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = fileName;
      a.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      showAppToast(`Exported "${fileName}"`, { appName: "Notes" });
    },
    [activeTab],
  );

  const handleImportFile = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;
    for (const file of files) {
      const text = await file.text();
      const hasCrlf = text.includes("\r\n");
      const normalized = text.replace(/\r\n/g, "\n");
      const isMd = /\.(md|markdown)$/i.test(file.name);
      const tab: NotepadTab = {
        id: `notepad-tab-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        title: file.name,
        content: normalized,
        htmlContent: escapeHtmlBasic(normalized),
        savedContent: normalized,
        dirty: false,
        lineEnding: hasCrlf ? "CRLF" : "LF",
        format: isMd ? "markdown" : "plain",
        encoding: "UTF-8",
        zoom: 100,
        undoStack: [],
        redoStack: [],
      };
      setCustomTitledIds((m) => ({ ...m, [tab.id]: true }));
      setTabs((prev) => [tab, ...prev]);
      setActiveTabId(tab.id);
    }
    setIsSettingsView(false);
    showAppToast(
      files.length === 1 ? `Imported "${files[0].name}"` : `Imported ${files.length} files`,
      { appName: "Notes" },
    );
    e.target.value = "";
  }, []);

  const handleUndo = useCallback(() => {
    if (!activeTab || activeTab.undoStack.length === 0) return;
    const prevSnap = activeTab.undoStack[activeTab.undoStack.length - 1];
    updateTabById(activeTab.id, (prev) => ({
      ...prev,
      content: prevSnap.content,
      htmlContent: prevSnap.htmlContent,
      dirty: prevSnap.content !== prev.savedContent,
      undoStack: prev.undoStack.slice(0, -1),
      redoStack: [
        ...prev.redoStack.slice(-39),
        { content: prev.content, htmlContent: prev.htmlContent },
      ],
    }));
  }, [activeTab, updateTabById]);

  const handleRedo = useCallback(() => {
    if (!activeTab || activeTab.redoStack.length === 0) return;
    const nextSnap = activeTab.redoStack[activeTab.redoStack.length - 1];
    updateTabById(activeTab.id, (prev) => ({
      ...prev,
      content: nextSnap.content,
      htmlContent: nextSnap.htmlContent,
      dirty: nextSnap.content !== prev.savedContent,
      redoStack: prev.redoStack.slice(0, -1),
      undoStack: [
        ...prev.undoStack.slice(-39),
        { content: prev.content, htmlContent: prev.htmlContent },
      ],
    }));
  }, [activeTab, updateTabById]);

  const applyWrapFormat = useCallback(
    (prefix: string, suffix: string = prefix, placeholder = "text") => {
      if (!activeTab) return;
      const el = textareaRef.current;
      if (!el) {
        updateContent(`${activeTab.content}${prefix}${placeholder}${suffix}`);
        return;
      }
      const start = el.selectionStart ?? activeTab.content.length;
      const end = el.selectionEnd ?? start;
      const selected = activeTab.content.slice(start, end);
      const inner = selected || placeholder;
      const next =
        activeTab.content.slice(0, start) + prefix + inner + suffix + activeTab.content.slice(end);
      updateContent(next);
      window.requestAnimationFrame(() => {
        el.focus();
        el.setSelectionRange(start + prefix.length, start + prefix.length + inner.length);
      });
    },
    [activeTab, updateContent],
  );

  const applyLinePrefix = useCallback(
    (prefix: string) => {
      if (!activeTab) return;
      const el = textareaRef.current;
      const start = el?.selectionStart ?? activeTab.content.length;
      const end = el?.selectionEnd ?? start;
      const before = activeTab.content.slice(0, start);
      const lineStart = before.lastIndexOf("\n") + 1;
      const afterEnd = activeTab.content.indexOf("\n", end);
      const lineEnd = afterEnd === -1 ? activeTab.content.length : afterEnd;
      const block = activeTab.content.slice(lineStart, lineEnd);
      const transformed = block
        .split("\n")
        .map((line) => (line.startsWith(prefix) ? line.slice(prefix.length) : `${prefix}${line}`))
        .join("\n");
      const next =
        activeTab.content.slice(0, lineStart) + transformed + activeTab.content.slice(lineEnd);
      updateContent(next);
      window.requestAnimationFrame(() => {
        el?.focus();
        el?.setSelectionRange(lineStart, lineStart + transformed.length);
      });
    },
    [activeTab, updateContent],
  );

  const applyNumberedList = useCallback(() => {
    if (!activeTab) return;
    const el = textareaRef.current;
    const start = el?.selectionStart ?? activeTab.content.length;
    const end = el?.selectionEnd ?? start;
    const lineStart = activeTab.content.slice(0, start).lastIndexOf("\n") + 1;
    const afterEnd = activeTab.content.indexOf("\n", end);
    const lineEnd = afterEnd === -1 ? activeTab.content.length : afterEnd;
    const block = activeTab.content.slice(lineStart, lineEnd);
    const transformed = block
      .split("\n")
      .map((line, i) => `${i + 1}. ${line.replace(/^\d+\.\s+/, "")}`)
      .join("\n");
    const next =
      activeTab.content.slice(0, lineStart) + transformed + activeTab.content.slice(lineEnd);
    updateContent(next);
    window.requestAnimationFrame(() => {
      el?.focus();
      el?.setSelectionRange(lineStart, lineStart + transformed.length);
    });
  }, [activeTab, updateContent]);

  const handleToggleTaskLine = useCallback(
    (lineIndex: number) => {
      if (!activeTab) return;
      const lines = activeTab.content.split(/\r?\n/);
      const target = lines[lineIndex];
      if (typeof target !== "string") return;
      lines[lineIndex] = target.replace(
        /^(\s*[-*+]\s+\[)([ xX])(\]\s+.*)$/,
        (_, p1, state, p3) => `${p1}${state.toLowerCase() === "x" ? " " : "x"}${p3}`,
      );
      updateContent(lines.join("\n"));
    },
    [activeTab, updateContent],
  );

  const handleReplaceNext = useCallback(() => {
    if (!activeTab || !findQuery) return;
    const hay = findCaseSensitive ? activeTab.content : activeTab.content.toLowerCase();
    const needle = findCaseSensitive ? findQuery : findQuery.toLowerCase();
    const idx = hay.indexOf(needle);
    if (idx === -1) {
      showAppToast("No matches found", { appName: "Notes" });
      return;
    }
    const next =
      activeTab.content.slice(0, idx) +
      replaceQuery +
      activeTab.content.slice(idx + findQuery.length);
    updateContent(next);
  }, [activeTab, findQuery, replaceQuery, findCaseSensitive, updateContent]);

  const handleReplaceAll = useCallback(() => {
    if (!activeTab || !findQuery) return;
    const escaped = findQuery.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(escaped, findCaseSensitive ? "g" : "gi");
    const matches = activeTab.content.match(regex);
    if (!matches || matches.length === 0) {
      showAppToast("No matches found", { appName: "Notes" });
      return;
    }
    updateContent(activeTab.content.replace(regex, replaceQuery));
    showAppToast(`Replaced ${matches.length} occurrence${matches.length === 1 ? "" : "s"}`, {
      appName: "Notes",
    });
  }, [activeTab, findQuery, replaceQuery, findCaseSensitive, updateContent]);

  const commitTitleEdit = useCallback(() => {
    if (!editingTitleId) return;
    const trimmed = titleDraft.trim();
    if (trimmed) {
      setCustomTitledIds((m) => ({ ...m, [editingTitleId]: true }));
      updateTabById(editingTitleId, (prev) => ({ ...prev, title: trimmed }));
    }
    setEditingTitleId(null);
  }, [editingTitleId, titleDraft, updateTabById]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey;
      if (mod && e.key.toLowerCase() === "s") {
        e.preventDefault();
        handleSaveNote();
        return;
      }
      if (mod && e.key.toLowerCase() === "f") {
        e.preventDefault();
        setFindOpen(true);
        return;
      }
      if (mod && e.key.toLowerCase() === "n") {
        e.preventDefault();
        handleNewNote();
        return;
      }
      if (mod && e.key.toLowerCase() === "b" && !isSettingsView) {
        e.preventDefault();
        applyWrapFormat("**", "**", "bold text");
        return;
      }
      if (mod && e.key.toLowerCase() === "i" && !isSettingsView) {
        e.preventDefault();
        applyWrapFormat("*", "*", "italic text");
        return;
      }
      if (mod && e.key.toLowerCase() === "z" && !e.shiftKey && !isSettingsView) {
        if (document.activeElement !== textareaRef.current) {
          e.preventDefault();
          handleUndo();
        }
        return;
      }
      if (
        mod &&
        (e.key.toLowerCase() === "y" || (e.key.toLowerCase() === "z" && e.shiftKey)) &&
        !isSettingsView
      ) {
        if (document.activeElement !== textareaRef.current) {
          e.preventDefault();
          handleRedo();
        }
      }
    },
    [handleSaveNote, handleNewNote, applyWrapFormat, handleUndo, handleRedo, isSettingsView],
  );

  const handleTextareaKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Tab" && activeTab) {
      e.preventDefault();
      const el = e.currentTarget;
      const start = el.selectionStart;
      const end = el.selectionEnd;
      const next = activeTab.content.slice(0, start) + "  " + activeTab.content.slice(end);
      updateContent(next);
      window.requestAnimationFrame(() => {
        el.selectionStart = el.selectionEnd = start + 2;
      });
    }
  };

  const wordCount = useMemo(() => countWords(activeTab?.content ?? ""), [activeTab?.content]);
  const charCount = activeTab?.content.length ?? 0;
  const cursorPos = useMemo(
    () => computeLineAndColumn(activeTab?.content ?? "", caretOffset),
    [activeTab?.content, caretOffset],
  );
  const lineCount = useMemo(
    () => (activeTab?.content ? activeTab.content.split("\n").length : 1),
    [activeTab?.content],
  );
  const effectiveFontSize = Math.round(prefs.fontSize * ((activeTab?.zoom ?? 100) / 100));

  const formatButtons = [
    {
      id: "undo",
      title: "Undo",
      icon: Undo2,
      disabled: !activeTab || activeTab.undoStack.length === 0,
      onClick: handleUndo,
    },
    {
      id: "redo",
      title: "Redo",
      icon: Redo2,
      disabled: !activeTab || activeTab.redoStack.length === 0,
      onClick: handleRedo,
    },
    { id: "div-1", divider: true },
    {
      id: "bold",
      title: "Bold (Ctrl+B)",
      icon: Bold,
      onClick: () => applyWrapFormat("**", "**", "bold"),
    },
    {
      id: "italic",
      title: "Italic (Ctrl+I)",
      icon: Italic,
      onClick: () => applyWrapFormat("*", "*", "italic"),
    },
    {
      id: "strike",
      title: "Strikethrough",
      icon: Strikethrough,
      onClick: () => applyWrapFormat("~~", "~~", "text"),
    },
    { id: "div-2", divider: true },
    { id: "h1", title: "Heading 1", icon: Heading1, onClick: () => applyLinePrefix("# ") },
    { id: "h2", title: "Heading 2", icon: Heading2, onClick: () => applyLinePrefix("## ") },
    { id: "ul", title: "Bullet list", icon: List, onClick: () => applyLinePrefix("- ") },
    { id: "ol", title: "Numbered list", icon: ListOrdered, onClick: applyNumberedList },
    {
      id: "task",
      title: "Task checklist",
      icon: CheckSquare,
      onClick: () => applyLinePrefix("- [ ] "),
    },
    { id: "quote", title: "Blockquote", icon: Quote, onClick: () => applyLinePrefix("> ") },
    { id: "div-3", divider: true },
    {
      id: "code",
      title: "Inline code",
      icon: Code,
      onClick: () => applyWrapFormat("`", "`", "code"),
    },
    {
      id: "link",
      title: "Insert link",
      icon: LinkIcon,
      onClick: () => applyWrapFormat("[", "](https://example.com)", "label"),
    },
    {
      id: "table",
      title: "Insert table",
      icon: Table2,
      onClick: () => {
        if (!activeTab) return;
        const snippet = `\n| Column 1 | Column 2 |\n| --- | --- |\n| Value 1 | Value 2 |\n`;
        updateContent(`${activeTab.content}${snippet}`);
      },
    },
    {
      id: "hr",
      title: "Horizontal rule",
      icon: Minus,
      onClick: () => {
        if (!activeTab) return;
        updateContent(`${activeTab.content}\n---\n`);
      },
    },
  ];

  const isSourceLike = viewMode === "source";
  const showEditor = viewMode === "formatted" || viewMode === "source" || viewMode === "split";
  const showPreview = viewMode === "preview" || viewMode === "split";

  return (
    <div
      id="mac-notes-app"
      data-notes-theme={isLightMode ? "light" : "dark"}
      tabIndex={0}
      onKeyDown={handleKeyDown}
      style={isInsideWindowFrame ? undefined : getWindowFrameSurfaceStyle(settings.theme)}
      className="relative w-full h-full min-h-[420px] flex overflow-hidden select-none outline-none text-[#111827] dark:text-white"
    >
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept=".txt,.md,.markdown,.json,.csv,.log,.js,.ts,.tsx,.jsx,.html,.css,.xml,.yaml,.yml"
        className="hidden"
        onChange={handleImportFile}
      />

      {/* Translucent macOS Left Sidebar (60% opacity, 10px blur, matching Searcher, System Preferences & Activity Monitor) */}
      <AnimatePresence initial={false}>
        {sidebarOpen && (
          <motion.aside
            key="mac-notes-sidebar"
            initial={{ width: 0, opacity: 0 }}
            animate={{ width: 228, opacity: 1 }}
            exit={{ width: 0, opacity: 0 }}
            transition={
              settings.reduceAllMotion
                ? { duration: 0 }
                : { duration: 0.18, ease: [0.22, 1, 0.36, 1] }
            }
            className="mac-notes-sidebar shrink-0 h-full overflow-hidden z-10 flex flex-col"
          >
            {isInsideWindowFrame && (
              <div
                data-window-drag-region="true"
                className="h-[46px] shrink-0 w-full cursor-default"
              />
            )}

            {/* Sidebar Header */}
            <div className="px-3.5 pb-1.5 flex items-center justify-between shrink-0">
              <span className="text-[11px] font-semibold uppercase tracking-[0.04em] opacity-50">
                All Notes ({tabs.length})
              </span>
              <div className="flex items-center gap-0.5">
                <button
                  type="button"
                  data-notes-plain-btn="true"
                  onClick={() => fileInputRef.current?.click()}
                  title="Import file"
                  aria-label="Import file"
                  className="w-6 h-6 rounded-[6px] flex items-center justify-center opacity-70 hover:opacity-100 hover:bg-black/[0.06] dark:hover:bg-white/[0.1] border-0 bg-transparent cursor-pointer"
                >
                  <FolderOpen className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  data-notes-plain-btn="true"
                  onClick={handleNewNote}
                  title="New note (Ctrl+N)"
                  aria-label="New note"
                  className="w-6 h-6 rounded-[6px] flex items-center justify-center opacity-70 hover:opacity-100 hover:bg-black/[0.06] dark:hover:bg-white/[0.1] border-0 bg-transparent cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Notes List with Rubber-Band Bounce */}
            <div
              ref={sidebarScrollRef}
              className="flex-1 min-h-0 overflow-y-auto overscroll-y-contain px-2 pb-2"
            >
              <div ref={sidebarBounceRef} className="space-y-0.5">
                {filteredTabs.length === 0 ? (
                  <div className="px-3 py-8 text-center text-[12px] opacity-50">
                    No matching notes
                  </div>
                ) : (
                  filteredTabs.map((tab) => {
                    const isActive = !isSettingsView && activeTab?.id === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        data-notes-sidebar-item="true"
                        data-active={isActive ? "true" : "false"}
                        onClick={() => {
                          setActiveTabId(tab.id);
                          setIsSettingsView(false);
                        }}
                        onContextMenu={(e) => {
                          e.preventDefault();
                          setActiveTabId(tab.id);
                          setContextMenu({ x: e.clientX, y: e.clientY, tab });
                        }}
                        className={`w-full text-left px-2.5 py-2 rounded-[8px] transition-colors cursor-pointer border-0 flex flex-col gap-0.5 ${
                          isActive
                            ? "bg-[#007aff] text-white"
                            : "bg-transparent hover:bg-black/[0.05] dark:hover:bg-white/[0.08]"
                        }`}
                      >
                        <div className="flex items-center gap-1.5 min-w-0">
                          {tab.dirty && (
                            <span
                              className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                                isActive ? "bg-white" : "bg-[#007aff] dark:bg-[#0a84ff]"
                              }`}
                            />
                          )}
                          <span className="text-[12.5px] font-semibold truncate flex-1">
                            {tab.title || "Untitled"}
                          </span>
                          <span
                            className={`text-[9.5px] font-semibold uppercase tracking-wide shrink-0 px-1 py-0.2 rounded-[4px] ${
                              isActive
                                ? "bg-white/20 text-white"
                                : "bg-black/[0.06] dark:bg-white/[0.1] opacity-65"
                            }`}
                          >
                            {tab.format === "markdown" ? "MD" : "TXT"}
                          </span>
                        </div>
                        <span
                          className={`text-[11px] truncate ${
                            isActive ? "text-white/80" : "opacity-55"
                          }`}
                        >
                          {getPreviewSnippet(tab.content)}
                        </span>
                      </button>
                    );
                  })
                )}
              </div>
            </div>

            {/* Bottom Sidebar Preferences Entry */}
            <div className="px-2 py-2 border-t border-black/[0.06] dark:border-white/[0.08] shrink-0">
              <button
                type="button"
                data-notes-sidebar-item="true"
                data-active={isSettingsView ? "true" : "false"}
                onClick={() => setIsSettingsView((prev) => !prev)}
                className={`w-full px-2.5 py-1.5 rounded-[7px] flex items-center gap-2 text-[12.5px] font-medium cursor-pointer border-0 transition-colors ${
                  isSettingsView
                    ? "bg-[#007aff] text-white"
                    : "bg-transparent hover:bg-black/[0.05] dark:hover:bg-white/[0.08]"
                }`}
              >
                <Settings className="w-4 h-4 shrink-0 opacity-85" />
                <span>Preferences</span>
              </button>
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      {/* Right Main Solid Canvas */}
      <div className="flex-1 min-w-0 h-full flex flex-col mac-notes-canvas">
        {/* Top Liquid Glass Pill Toolbar */}
        <header
          data-window-drag-region="true"
          className={`mac-notes-titlebar-surface h-[54px] pr-3.5 ${
            isInsideWindowFrame && !sidebarOpen ? "pl-[78px]" : "pl-3.5"
          } flex items-center gap-2.5 shrink-0 z-20 transition-[padding] duration-150`}
        >
          {!sidebarOpen && (
            <button
              type="button"
              data-notes-shiny-btn="true"
              onClick={() => setSidebarOpen(true)}
              aria-label="Show sidebar"
              title="Show sidebar"
              className="relative w-8 h-8 rounded-full flex items-center justify-center cursor-pointer mac-notes-toolbar-pill border-0 shrink-0"
            >
              <PanelLeft className="w-4 h-4" />
            </button>
          )}

          {/* Back to editor or View Mode Segmented Pill */}
          {isSettingsView ? (
            <button
              type="button"
              data-notes-shiny-btn="true"
              onClick={() => setIsSettingsView(false)}
              className="relative h-[34px] px-3 rounded-full flex items-center gap-1.5 text-[12px] font-medium cursor-pointer mac-notes-toolbar-pill border-0 shrink-0"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span>Back to Note</span>
            </button>
          ) : (
            <div className="relative h-[34px] rounded-full flex items-center mac-notes-toolbar-pill shrink-0 p-[3px] gap-0.5">
              {(
                [
                  { id: "formatted", label: "Write", icon: PenLine },
                  { id: "split", label: "Split", icon: Columns2 },
                  { id: "preview", label: "Preview", icon: Eye },
                  { id: "source", label: "Source", icon: Code },
                ] as const
              ).map((mode) => {
                const Icon = mode.icon;
                const active = viewMode === mode.id;
                return (
                  <button
                    key={mode.id}
                    type="button"
                    data-notes-plain-btn="true"
                    onClick={() => setViewMode(mode.id)}
                    title={mode.label}
                    aria-label={mode.label}
                    className={`h-full px-2.5 rounded-full flex items-center gap-1.5 text-[11.5px] font-medium border-0 cursor-pointer transition-colors ${
                      active
                        ? isLightMode
                          ? "bg-black/[0.09] text-[#1d1d1f]"
                          : "bg-white/[0.2] text-white"
                        : "bg-transparent opacity-65 hover:opacity-100"
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span className="hidden md:inline">{mode.label}</span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Note Title (click to rename) */}
          <div className="min-w-0 flex items-center gap-2 px-1 mr-auto">
            {isSettingsView ? (
              <span className="text-[14.5px] font-semibold tracking-tight truncate text-[#1f2937]/90 dark:text-white/92">
                Notes Preferences
              </span>
            ) : editingTitleId === activeTab?.id ? (
              <input
                ref={titleInputRef}
                value={titleDraft}
                onChange={(e) => setTitleDraft(e.target.value)}
                onBlur={commitTitleEdit}
                onKeyDown={(e) => {
                  if (e.key === "Enter") commitTitleEdit();
                  if (e.key === "Escape") setEditingTitleId(null);
                }}
                aria-label="Rename note"
                className={`px-2 py-0.5 rounded-[6px] text-[13.5px] font-semibold outline-none border ${
                  isLightMode
                    ? "bg-white border-[#007aff]/60 text-[#111827]"
                    : "bg-black/40 border-[#0a84ff]/70 text-white"
                }`}
              />
            ) : (
              <button
                type="button"
                data-notes-plain-btn="true"
                onClick={() => {
                  if (!activeTab) return;
                  setEditingTitleId(activeTab.id);
                  setTitleDraft(activeTab.title);
                }}
                title="Click to rename note"
                className="text-[14px] font-semibold tracking-tight truncate text-[#1f2937]/90 dark:text-white/92 hover:opacity-100 cursor-pointer bg-transparent border-0 p-0 max-w-[260px]"
              >
                {activeTab?.title || "Untitled"}
              </button>
            )}
          </div>

          {/* Action Pill Capsule */}
          {!isSettingsView && (
            <div className="relative h-[34px] rounded-full flex items-center mac-notes-toolbar-pill shrink-0">
              <button
                type="button"
                data-notes-plain-btn="true"
                onClick={handleNewNote}
                title="New note (Ctrl+N)"
                aria-label="New note"
                className="w-[34px] h-full rounded-l-full flex items-center justify-center cursor-pointer hover:bg-black/[0.05] dark:hover:bg-white/[0.08] border-0 bg-transparent"
              >
                <FilePlus className="w-[15px] h-[15px]" />
              </button>
              <span className="w-px h-4 bg-black/10 dark:bg-white/15" />
              <button
                type="button"
                data-notes-plain-btn="true"
                onClick={() => setFindOpen((prev) => !prev)}
                title="Find and replace (Ctrl+F)"
                aria-label="Find and replace"
                className={`w-[34px] h-full flex items-center justify-center cursor-pointer border-0 bg-transparent hover:bg-black/[0.05] dark:hover:bg-white/[0.08] ${
                  findOpen ? "text-[#007aff] dark:text-[#0a84ff]" : ""
                }`}
              >
                <Replace className="w-[15px] h-[15px]" />
              </button>
              <span className="w-px h-4 bg-black/10 dark:bg-white/15" />
              <button
                type="button"
                data-notes-plain-btn="true"
                onClick={() => handleSaveNote()}
                title="Save note (Ctrl+S)"
                aria-label="Save note"
                className="w-[34px] h-full flex items-center justify-center cursor-pointer hover:bg-black/[0.05] dark:hover:bg-white/[0.08] border-0 bg-transparent"
              >
                <Save className="w-[15px] h-[15px]" />
              </button>
              <span className="w-px h-4 bg-black/10 dark:bg-white/15" />
              <div ref={moreMenuRef} className="relative h-full">
                <button
                  type="button"
                  data-notes-plain-btn="true"
                  onClick={() => setMoreMenuOpen((prev) => !prev)}
                  title="More options"
                  aria-label="More options"
                  className="w-[34px] h-full rounded-r-full flex items-center justify-center cursor-pointer hover:bg-black/[0.05] dark:hover:bg-white/[0.08] border-0 bg-transparent"
                >
                  <MoreHorizontal className="w-[15px] h-[15px]" />
                </button>
                <AnimatePresence>
                  {moreMenuOpen && activeTab && (
                    <motion.div
                      initial={{ opacity: 0, y: -4, scale: 0.97 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -4, scale: 0.97 }}
                      transition={{ duration: 0.12 }}
                      className="flower-popover absolute right-0 top-[40px] w-[210px] rounded-[12px] p-1.5 z-[80] flex flex-col gap-0.5 text-[12.5px]"
                    >
                      <button
                        type="button"
                        data-flower-menu-item="true"
                        onClick={() => {
                          handleDuplicateNote(activeTab);
                          setMoreMenuOpen(false);
                        }}
                        className="w-full px-2.5 py-1.5 rounded-[7px] flex items-center gap-2 border-0 cursor-pointer text-left"
                      >
                        <Copy className="w-3.5 h-3.5 shrink-0" />
                        <span>Duplicate Note</span>
                      </button>
                      <button
                        type="button"
                        data-flower-menu-item="true"
                        onClick={() => {
                          fileInputRef.current?.click();
                          setMoreMenuOpen(false);
                        }}
                        className="w-full px-2.5 py-1.5 rounded-[7px] flex items-center gap-2 border-0 cursor-pointer text-left"
                      >
                        <FolderOpen className="w-3.5 h-3.5 shrink-0" />
                        <span>Import from Device…</span>
                      </button>
                      <button
                        type="button"
                        data-flower-menu-item="true"
                        onClick={() => {
                          handleDownloadNote(activeTab);
                          setMoreMenuOpen(false);
                        }}
                        className="w-full px-2.5 py-1.5 rounded-[7px] flex items-center gap-2 border-0 cursor-pointer text-left"
                      >
                        <Download className="w-3.5 h-3.5 shrink-0" />
                        <span>Export as .{activeTab.format === "markdown" ? "md" : "txt"}</span>
                      </button>
                      <div className="my-1 h-px bg-black/10 dark:bg-white/10" />
                      <button
                        type="button"
                        data-flower-menu-item="true"
                        onClick={() => {
                          updateTabById(activeTab.id, (prev) => ({
                            ...prev,
                            format: prev.format === "markdown" ? "plain" : "markdown",
                          }));
                          setMoreMenuOpen(false);
                        }}
                        className="w-full px-2.5 py-1.5 rounded-[7px] flex items-center justify-between border-0 cursor-pointer text-left"
                      >
                        <span>
                          Format: {activeTab.format === "markdown" ? "Markdown" : "Plain"}
                        </span>
                        <Check className="w-3.5 h-3.5 opacity-70" />
                      </button>
                      <button
                        type="button"
                        data-flower-menu-item="true"
                        onClick={() => {
                          setPrefs((p) => ({ ...p, wordWrap: !p.wordWrap }));
                          setMoreMenuOpen(false);
                        }}
                        className="w-full px-2.5 py-1.5 rounded-[7px] flex items-center justify-between border-0 cursor-pointer text-left"
                      >
                        <span className="flex items-center gap-2">
                          <WrapText className="w-3.5 h-3.5 shrink-0" />
                          Word Wrap
                        </span>
                        {prefs.wordWrap && <Check className="w-3.5 h-3.5" />}
                      </button>
                      <button
                        type="button"
                        data-flower-menu-item="true"
                        onClick={() => {
                          setIsSettingsView(true);
                          setMoreMenuOpen(false);
                        }}
                        className="w-full px-2.5 py-1.5 rounded-[7px] flex items-center gap-2 border-0 cursor-pointer text-left"
                      >
                        <Settings className="w-3.5 h-3.5 shrink-0" />
                        <span>Preferences…</span>
                      </button>
                      <div className="my-1 h-px bg-black/10 dark:bg-white/10" />
                      <button
                        type="button"
                        data-flower-menu-item="true"
                        onClick={() => {
                          handleDeleteNote(activeTab.id);
                          setMoreMenuOpen(false);
                        }}
                        className="w-full px-2.5 py-1.5 rounded-[7px] flex items-center gap-2 border-0 cursor-pointer text-left text-[#dc2626] dark:text-[#ff6961] hover:!text-white"
                      >
                        <Trash2 className="w-3.5 h-3.5 shrink-0" />
                        <span>Delete Note</span>
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          )}

          {/* Morphing Search Capsule (matches Searcher & Activity Monitor) */}
          <motion.div
            data-notes-shiny-btn="true"
            data-window-no-drag="true"
            role={searchOpen ? undefined : "button"}
            tabIndex={searchOpen ? undefined : 0}
            aria-label={searchOpen ? undefined : "Search notes"}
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
                  key="notes-search-input-wrap"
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
                    aria-label="Search notes"
                    className={`w-full min-w-0 bg-transparent border-0 outline-none text-[12px] ${
                      isLightMode
                        ? "text-[#111827] placeholder:text-[#111827]/65"
                        : "text-white placeholder:text-white/70"
                    }`}
                  />
                  <button
                    type="button"
                    data-notes-plain-btn="true"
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

        {/* Optional Compact Formatting Bar */}
        {!isSettingsView && prefs.showFormattingBar && showEditor && !isSourceLike && (
          <div className="px-4 py-1.5 border-y border-black/[0.06] dark:border-white/[0.07] flex items-center gap-0.5 overflow-x-auto shrink-0">
            {formatButtons.map((btn) => {
              if ("divider" in btn && btn.divider) {
                return (
                  <span
                    key={btn.id}
                    className="w-px h-4 mx-1.5 bg-black/10 dark:bg-white/12 shrink-0"
                  />
                );
              }
              const Icon = btn.icon;
              return (
                <button
                  key={btn.id}
                  type="button"
                  data-notes-plain-btn="true"
                  disabled={btn.disabled}
                  onClick={btn.onClick}
                  title={btn.title}
                  aria-label={btn.title}
                  className="w-7 h-7 rounded-[6px] flex items-center justify-center shrink-0 border-0 bg-transparent opacity-75 hover:opacity-100 hover:bg-black/[0.06] dark:hover:bg-white/[0.1] disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer transition-colors"
                >
                  <Icon className="w-[15px] h-[15px]" />
                </button>
              );
            })}
          </div>
        )}

        {/* Collapsible Find & Replace Bar */}
        <AnimatePresence initial={false}>
          {!isSettingsView && findOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.15 }}
              className="overflow-hidden shrink-0 border-b border-black/[0.06] dark:border-white/[0.07]"
            >
              <div className="px-4 py-2 flex flex-wrap items-center gap-2 text-[12px]">
                <input
                  ref={findInputRef}
                  value={findQuery}
                  onChange={(e) => setFindQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Escape") setFindOpen(false);
                  }}
                  placeholder="Find..."
                  className={`h-[28px] px-2.5 rounded-[7px] text-[12px] outline-none border min-w-[140px] flex-1 max-w-[220px] ${
                    isLightMode
                      ? "bg-white border-black/10 text-[#111827]"
                      : "bg-white/[0.08] border-white/10 text-white"
                  }`}
                />
                <input
                  value={replaceQuery}
                  onChange={(e) => setReplaceQuery(e.target.value)}
                  placeholder="Replace with..."
                  className={`h-[28px] px-2.5 rounded-[7px] text-[12px] outline-none border min-w-[140px] flex-1 max-w-[220px] ${
                    isLightMode
                      ? "bg-white border-black/10 text-[#111827]"
                      : "bg-white/[0.08] border-white/10 text-white"
                  }`}
                />
                <button
                  type="button"
                  data-notes-plain-btn="true"
                  onClick={() => setFindCaseSensitive((p) => !p)}
                  title="Match case"
                  className={`h-[28px] px-2 rounded-[7px] text-[11px] font-semibold border cursor-pointer ${
                    findCaseSensitive
                      ? "bg-[#007aff] text-white border-[#007aff]"
                      : isLightMode
                        ? "bg-black/[0.04] border-black/10"
                        : "bg-white/[0.07] border-white/10"
                  }`}
                >
                  Aa
                </button>
                <span className="opacity-60 tabular-nums min-w-[60px]">
                  {findQuery ? `${findMatches} match${findMatches === 1 ? "" : "es"}` : ""}
                </span>
                <button
                  type="button"
                  data-notes-plain-btn="true"
                  onClick={handleReplaceNext}
                  disabled={!findQuery}
                  className={`h-[28px] px-2.5 rounded-[7px] font-medium border cursor-pointer disabled:opacity-35 ${
                    isLightMode
                      ? "bg-black/[0.05] hover:bg-black/[0.09] border-black/10"
                      : "bg-white/[0.09] hover:bg-white/[0.15] border-white/10"
                  }`}
                >
                  Replace
                </button>
                <button
                  type="button"
                  data-notes-plain-btn="true"
                  onClick={handleReplaceAll}
                  disabled={!findQuery}
                  className={`h-[28px] px-2.5 rounded-[7px] font-medium border cursor-pointer disabled:opacity-35 ${
                    isLightMode
                      ? "bg-black/[0.05] hover:bg-black/[0.09] border-black/10"
                      : "bg-white/[0.09] hover:bg-white/[0.15] border-white/10"
                  }`}
                >
                  All
                </button>
                <button
                  type="button"
                  data-notes-plain-btn="true"
                  onClick={() => setFindOpen(false)}
                  aria-label="Close find bar"
                  className="w-7 h-7 rounded-[7px] flex items-center justify-center opacity-60 hover:opacity-100 border-0 bg-transparent cursor-pointer ml-auto"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Main Scrollable Viewport */}
        {isSettingsView ? (
          <div
            ref={mainScrollRef}
            className="flex-1 min-h-0 overflow-y-auto overscroll-y-contain px-6 py-5"
          >
            <div ref={mainBounceRef} className="max-w-[620px] mx-auto space-y-5 pb-8">
              {/* Editor Card */}
              <div className="space-y-2">
                <h2 className="text-[11.5px] font-semibold uppercase tracking-[0.04em] opacity-55 px-1">
                  Editor
                </h2>
                <div className="mac-notes-card rounded-[12px] divide-y divide-black/[0.06] dark:divide-white/[0.07]">
                  <div className="px-4 py-3 flex items-center justify-between gap-4">
                    <div>
                      <div className="text-[13px] font-medium">Formatting Bar</div>
                      <div className="text-[11.5px] opacity-55">
                        Show quick markdown styling controls above the editor
                      </div>
                    </div>
                    <OvalToggle
                      checked={prefs.showFormattingBar}
                      label="Formatting Bar"
                      onChange={() =>
                        setPrefs((p) => ({ ...p, showFormattingBar: !p.showFormattingBar }))
                      }
                    />
                  </div>
                  <div className="px-4 py-3 flex items-center justify-between gap-4">
                    <div>
                      <div className="text-[13px] font-medium">Status Bar</div>
                      <div className="text-[11.5px] opacity-55">
                        Display line, word count, encoding, and zoom controls
                      </div>
                    </div>
                    <OvalToggle
                      checked={prefs.showStatusBar}
                      label="Status Bar"
                      onChange={() => setPrefs((p) => ({ ...p, showStatusBar: !p.showStatusBar }))}
                    />
                  </div>
                  <div className="px-4 py-3 flex items-center justify-between gap-4">
                    <div>
                      <div className="text-[13px] font-medium">Word Wrap</div>
                      <div className="text-[11.5px] opacity-55">
                        Wrap long lines to fit the width of the window
                      </div>
                    </div>
                    <OvalToggle
                      checked={prefs.wordWrap}
                      label="Word Wrap"
                      onChange={() => setPrefs((p) => ({ ...p, wordWrap: !p.wordWrap }))}
                    />
                  </div>
                  <div className="px-4 py-3 flex items-center justify-between gap-4">
                    <div>
                      <div className="text-[13px] font-medium">Default Format</div>
                      <div className="text-[11.5px] opacity-55">
                        Format used when creating a new note
                      </div>
                    </div>
                    <div className="flex items-center p-0.5 rounded-[8px] bg-black/[0.06] dark:bg-white/[0.1] text-[12px]">
                      {(["markdown", "plain"] as const).map((fmt) => (
                        <button
                          key={fmt}
                          type="button"
                          data-notes-plain-btn="true"
                          onClick={() => setPrefs((p) => ({ ...p, defaultFormat: fmt }))}
                          className={`px-2.5 py-1 rounded-[6px] font-medium border-0 cursor-pointer transition-colors ${
                            prefs.defaultFormat === fmt
                              ? isLightMode
                                ? "bg-white text-[#111827] shadow-sm"
                                : "bg-white/20 text-white"
                              : "bg-transparent opacity-65 hover:opacity-100"
                          }`}
                        >
                          {fmt === "markdown" ? "Markdown" : "Plain"}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Typography & Theme Card */}
              <div className="space-y-2">
                <h2 className="text-[11.5px] font-semibold uppercase tracking-[0.04em] opacity-55 px-1">
                  Typography &amp; Appearance
                </h2>
                <div className="mac-notes-card rounded-[12px] divide-y divide-black/[0.06] dark:divide-white/[0.07]">
                  <div className="px-4 py-3 flex items-center justify-between gap-4">
                    <div className="text-[13px] font-medium">Font Family</div>
                    <select
                      value={prefs.fontFamily}
                      onChange={(e) =>
                        setPrefs((p) => ({
                          ...p,
                          fontFamily: e.target.value as NotepadFontFamily,
                        }))
                      }
                      aria-label="Font family"
                      className={`h-[30px] px-2.5 rounded-[7px] text-[12.5px] outline-none border cursor-pointer ${
                        isLightMode
                          ? "bg-white border-black/12 text-[#111827]"
                          : "bg-white/[0.1] border-white/12 text-white"
                      }`}
                    >
                      {FONT_FAMILIES.map((ff) => (
                        <option key={ff} value={ff} className="text-[#111827] bg-white">
                          {ff}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="px-4 py-3 flex items-center justify-between gap-4">
                    <div className="text-[13px] font-medium">Font Size</div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        data-notes-plain-btn="true"
                        onClick={() =>
                          setPrefs((p) => ({ ...p, fontSize: Math.max(11, p.fontSize - 1) }))
                        }
                        className="w-7 h-7 rounded-[7px] flex items-center justify-center border border-black/10 dark:border-white/12 bg-black/[0.04] dark:bg-white/[0.08] cursor-pointer"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="text-[12.5px] tabular-nums w-[38px] text-center font-medium">
                        {prefs.fontSize}px
                      </span>
                      <button
                        type="button"
                        data-notes-plain-btn="true"
                        onClick={() =>
                          setPrefs((p) => ({ ...p, fontSize: Math.min(24, p.fontSize + 1) }))
                        }
                        className="w-7 h-7 rounded-[7px] flex items-center justify-center border border-black/10 dark:border-white/12 bg-black/[0.04] dark:bg-white/[0.08] cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <div className="px-4 py-3 flex items-center justify-between gap-4">
                    <div className="text-[13px] font-medium">Theme</div>
                    <div className="flex items-center p-0.5 rounded-[8px] bg-black/[0.06] dark:bg-white/[0.1] text-[12px]">
                      {(["system", "dark", "light"] as const).map((t) => (
                        <button
                          key={t}
                          type="button"
                          data-notes-plain-btn="true"
                          onClick={() => setPrefs((p) => ({ ...p, themeOverride: t }))}
                          className={`px-2.5 py-1 rounded-[6px] capitalize font-medium border-0 cursor-pointer transition-colors ${
                            prefs.themeOverride === t
                              ? isLightMode
                                ? "bg-white text-[#111827] shadow-sm"
                                : "bg-white/20 text-white"
                              : "bg-transparent opacity-65 hover:opacity-100"
                          }`}
                        >
                          {t}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  data-notes-plain-btn="true"
                  onClick={() => {
                    setPrefs(DEFAULT_PREFS);
                    showAppToast("Reset Notes preferences to defaults", { appName: "Notes" });
                  }}
                  className="px-3.5 py-1.5 rounded-[8px] text-[12px] font-medium flex items-center gap-1.5 border border-black/10 dark:border-white/12 bg-black/[0.04] dark:bg-white/[0.08] hover:bg-black/[0.08] dark:hover:bg-white/[0.14] cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset Preferences</span>
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex-1 min-h-0 flex overflow-hidden">
            {/* Editor Pane */}
            {showEditor && activeTab && (
              <div
                className={`flex-1 min-w-0 h-full flex ${
                  viewMode === "split"
                    ? "border-r border-black/[0.07] dark:border-white/[0.08]"
                    : ""
                } overflow-hidden`}
              >
                {isSourceLike && (
                  <div
                    style={{
                      fontSize: `${effectiveFontSize}px`,
                      lineHeight: 1.65,
                    }}
                    className="py-4 px-3 text-right font-mono opacity-35 select-none border-r border-black/[0.05] dark:border-white/[0.06] overflow-hidden shrink-0 tabular-nums"
                  >
                    {Array.from({ length: Math.min(lineCount, 400) }, (_, idx) => (
                      <div key={idx}>{idx + 1}</div>
                    ))}
                  </div>
                )}
                <textarea
                  ref={textareaRef}
                  value={activeTab.content}
                  onChange={(e) => {
                    updateContent(e.target.value);
                    setCaretOffset(e.target.selectionStart ?? 0);
                  }}
                  onSelect={(e) => setCaretOffset(e.currentTarget.selectionStart ?? 0)}
                  onKeyDown={handleTextareaKeyDown}
                  spellCheck={!isSourceLike}
                  placeholder={
                    activeTab.format === "markdown"
                      ? "Start writing your note in Markdown…"
                      : "Start typing…"
                  }
                  style={{
                    fontSize: `${effectiveFontSize}px`,
                    fontFamily: isSourceLike
                      ? '"JetBrains Mono", Consolas, Menlo, monospace'
                      : getFontStack(prefs.fontFamily),
                    lineHeight: 1.65,
                  }}
                  className={`flex-1 w-full h-full resize-none bg-transparent border-0 outline-none px-6 py-4 select-text ${
                    prefs.wordWrap ? "whitespace-pre-wrap" : "whitespace-pre overflow-x-auto"
                  } text-[#1d1d1f] dark:text-[#f5f5f7] placeholder:opacity-35`}
                />
              </div>
            )}

            {/* Preview Pane */}
            {showPreview && activeTab && (
              <div
                ref={viewMode === "preview" ? mainScrollRef : undefined}
                className="flex-1 min-w-0 h-full overflow-y-auto overscroll-y-contain px-6 py-4"
              >
                <div
                  ref={viewMode === "preview" ? mainBounceRef : undefined}
                  className="min-h-full"
                >
                  <MarkdownPreviewPane
                    content={activeTab.content}
                    fontSize={effectiveFontSize}
                    fontFamily={prefs.fontFamily}
                    onToggleTaskLine={handleToggleTaskLine}
                  />
                </div>
              </div>
            )}
          </div>
        )}

        {/* Transparent Bottom Status Bar */}
        {!isSettingsView && prefs.showStatusBar && activeTab && (
          <footer className="mac-notes-statusbar-surface h-[28px] px-4 border-t border-black/[0.06] dark:border-white/[0.07] flex items-center justify-between gap-3 text-[11px] opacity-70 shrink-0 tabular-nums">
            <div className="flex items-center gap-3 min-w-0 truncate">
              <span>
                Ln {cursorPos.line}, Col {cursorPos.col}
              </span>
              <span>{wordCount} words</span>
              <span className="hidden sm:inline">{charCount} chars</span>
              <span className={activeTab.dirty ? "text-[#007aff] dark:text-[#4aa8ff]" : ""}>
                {activeTab.dirty ? "Modified" : "Saved"}
              </span>
            </div>
            <div className="flex items-center gap-2.5 shrink-0">
              <button
                type="button"
                data-notes-plain-btn="true"
                onClick={() =>
                  updateTabById(activeTab.id, (prev) => ({
                    ...prev,
                    format: prev.format === "markdown" ? "plain" : "markdown",
                  }))
                }
                className="bg-transparent border-0 p-0 text-[11px] cursor-pointer hover:opacity-100"
              >
                {activeTab.format === "markdown" ? "Markdown" : "Plain Text"}
              </button>
              <button
                type="button"
                data-notes-plain-btn="true"
                onClick={() =>
                  updateTabById(activeTab.id, (prev) => ({
                    ...prev,
                    lineEnding: prev.lineEnding === "CRLF" ? "LF" : "CRLF",
                  }))
                }
                className="bg-transparent border-0 p-0 text-[11px] cursor-pointer hover:opacity-100"
              >
                {activeTab.lineEnding}
              </button>
              <span className="hidden sm:inline">{activeTab.encoding}</span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  data-notes-plain-btn="true"
                  onClick={() =>
                    updateTabById(activeTab.id, (prev) => ({
                      ...prev,
                      zoom: Math.max(70, prev.zoom - 10),
                    }))
                  }
                  aria-label="Zoom out"
                  className="bg-transparent border-0 p-0.5 cursor-pointer hover:opacity-100"
                >
                  <Minus className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  data-notes-plain-btn="true"
                  onClick={() => updateTabById(activeTab.id, (prev) => ({ ...prev, zoom: 100 }))}
                  title="Reset zoom"
                  className="bg-transparent border-0 p-0 text-[11px] cursor-pointer hover:opacity-100 w-[34px] text-center"
                >
                  {activeTab.zoom}%
                </button>
                <button
                  type="button"
                  data-notes-plain-btn="true"
                  onClick={() =>
                    updateTabById(activeTab.id, (prev) => ({
                      ...prev,
                      zoom: Math.min(200, prev.zoom + 10),
                    }))
                  }
                  aria-label="Zoom in"
                  className="bg-transparent border-0 p-0.5 cursor-pointer hover:opacity-100"
                >
                  <Plus className="w-3 h-3" />
                </button>
              </div>
            </div>
          </footer>
        )}
      </div>

      {/* Right-Click Context Menu for Notes Sidebar */}
      <AnimatePresence>
        {contextMenu && (
          <WindowsContextMenu
            x={contextMenu.x}
            y={contextMenu.y}
            ariaLabel={`${contextMenu.tab.title} options`}
            onClose={() => setContextMenu(null)}
            items={(() => {
              const t = contextMenu.tab;
              const items: WindowsContextMenuItem[] = [
                {
                  id: "rename",
                  label: "Rename",
                  icon: <PenLine className="w-4 h-4" />,
                  onSelect: () => {
                    setEditingTitleId(t.id);
                    setTitleDraft(t.title);
                  },
                },
                {
                  id: "duplicate",
                  label: "Duplicate",
                  icon: <Copy className="w-4 h-4" />,
                  onSelect: () => handleDuplicateNote(t),
                },
                {
                  id: "download",
                  label: `Export as .${t.format === "markdown" ? "md" : "txt"}`,
                  icon: <Download className="w-4 h-4" />,
                  onSelect: () => handleDownloadNote(t),
                },
                { id: "div-del", divider: true },
                {
                  id: "delete",
                  label: "Delete note",
                  danger: true,
                  icon: <Trash2 className="w-4 h-4" />,
                  onSelect: () => handleDeleteNote(t.id),
                },
              ];
              return items;
            })()}
          />
        )}
      </AnimatePresence>
    </div>
  );
};

export default MacNotes;
