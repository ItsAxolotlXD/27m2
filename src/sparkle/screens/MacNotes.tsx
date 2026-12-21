import React, { useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { getTabSlideMotionProps } from "../utils/tabSlideTransition";
import {
  Bold,
  Check,
  CheckSquare,
  ChevronLeft,
  Code,
  Columns2,
  Copy,
  Download,
  Eraser,
  Eye,
  FileText,
  Folder,
  FolderOpen,
  Heading1,
  Heading2,
  Highlighter,
  Italic,
  Link as LinkIcon,
  List,
  ListOrdered,
  Minus,
  MoreHorizontal,
  MousePointer2,
  PanelLeft,
  Paperclip,
  PenLine,
  PenTool,
  Plus,
  Quote,
  Redo2,
  Replace,
  RotateCcw,
  Save,
  SearchSparkle,
  Settings,
  Share2,
  Square,
  SquarePen,
  Strikethrough,
  Table2,
  Trash2,
  Type,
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
type MarkupTool = "select" | "pen" | "highlighter" | "eraser" | "rect";

interface HistorySnapshot {
  content: string;
  htmlContent: string;
}

interface NoteAttachment {
  id: string;
  name: string;
  dataUrl: string;
  mimeType: string;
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
  updatedAt: number;
  folderName?: string | undefined;
  sketchDataUrl?: string | undefined;
  attachments?: NoteAttachment[] | undefined;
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
  showFormattingBar: false,
  showStatusBar: false,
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

const MARKUP_COLORS = [
  "#111827",
  "#2563eb",
  "#facc15",
  "#ef4444",
  "#10b981",
  "#8b5cf6",
  "#f97316",
  "#ffffff",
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
    updatedAt: Date.now(),
    folderName: "Notes",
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
    updatedAt: Date.now(),
    folderName: "Notes",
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
    const parsed = JSON.parse(raw) as Partial<NotepadTab>[];
    if (!Array.isArray(parsed) || parsed.length === 0) return [createInitialTab("markdown")];
    return parsed.map((t, idx) => {
      const content = typeof t.content === "string" ? t.content : "";
      const fallbackNow = Date.now() - idx * 60_000;
      return {
        ...createBlankTab(1, "markdown"),
        ...t,
        id: typeof t.id === "string" && t.id ? t.id : `notepad-tab-${fallbackNow}-${idx}`,
        title: typeof t.title === "string" ? t.title : "Untitled",
        content,
        htmlContent: typeof t.htmlContent === "string" ? t.htmlContent : escapeHtmlBasic(content),
        savedContent: typeof t.savedContent === "string" ? t.savedContent : content,
        updatedAt: typeof t.updatedAt === "number" && t.updatedAt > 0 ? t.updatedAt : fallbackNow,
        folderName: typeof t.folderName === "string" && t.folderName ? t.folderName : "Notes",
        sketchDataUrl: typeof t.sketchDataUrl === "string" ? t.sketchDataUrl : undefined,
        attachments: Array.isArray(t.attachments) ? t.attachments : undefined,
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
  return firstNonEmpty.length > 42 ? `${firstNonEmpty.slice(0, 42)}…` : firstNonEmpty;
}

function getPreviewSnippet(tab: NotepadTab): string {
  const lines = tab.content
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
  if (lines.length === 0) {
    if (tab.sketchDataUrl) return "Handwritten note";
    if (tab.attachments && tab.attachments.length > 0) {
      return `${tab.attachments.length} ${tab.attachments.length === 1 ? "photo" : "photos"}`;
    }
    return "No additional text";
  }
  const candidate = lines.length > 1 ? lines[1] : lines[0];
  if (!candidate) return "No additional text";
  return candidate.length > 52 ? `${candidate.slice(0, 52)}…` : candidate;
}

function formatShortDate(ts: number): string {
  const d = new Date(ts);
  return `${d.getMonth() + 1}/${d.getDate()}/${String(d.getFullYear()).slice(-2)}`;
}

function formatNoteFullTimestamp(ts: number): string {
  const d = new Date(ts);
  const datePart = d.toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });
  const timePart = d.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
  return `${datePart} at ${timePart}`;
}

function getDateGroupLabel(ts: number): string {
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const diffDays = (todayStart - ts) / 86_400_000;
  if (ts >= todayStart) return "Today";
  if (diffDays < 7) return "Previous 7 Days";
  if (diffDays < 30) return "Previous 30 Days";
  return "Earlier";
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
          1: "text-[1.7em] font-semibold tracking-tight mt-3 mb-2 pb-1 border-b border-black/[0.08] dark:border-white/[0.09]",
          2: "text-[1.4em] font-semibold tracking-tight mt-3.5 mb-1.5",
          3: "text-[1.2em] font-semibold mt-3 mb-1.5",
          4: "text-[1.08em] font-semibold mt-2.5 mb-1",
          5: "text-[0.98em] font-semibold mt-2 mb-0.5",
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
            className="my-2.5 pl-3.5 py-0.5 border-l-[3px] border-[#f59e0b] opacity-85 space-y-1"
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
                  className={`mt-[3px] w-[16px] h-[16px] rounded-full flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
                    task.checked
                      ? "bg-[#f59e0b] text-white border border-[#f59e0b]"
                      : "bg-transparent border border-black/25 dark:border-white/30 hover:border-[#f59e0b]"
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
        elements.push(<div key={`sp-${i}`} className="h-2.5" />);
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
      <div className="flex flex-col items-center justify-center opacity-40 py-14 text-center select-none">
        <FileText className="w-9 h-9 mb-2.5 opacity-60" />
        <p className="text-[13.5px] font-medium">Empty note</p>
        <p className="text-[12px] mt-0.5">Click Write or Split to start typing.</p>
      </div>
    );
  }

  return (
    <div
      style={{ fontSize: `${fontSize}px`, fontFamily: getFontStack(fontFamily) }}
      className="w-full py-1 text-[#1d1d1f] dark:text-[#f5f5f7] select-text"
    >
      {blocks}
    </div>
  );
};

interface SketchPadProps {
  dataUrl?: string | undefined;
  tool: MarkupTool;
  color: string;
  interactive: boolean;
  isLightMode: boolean;
  onSaveSketch: (dataUrl: string | undefined) => void;
  undoSignal: number;
  clearSignal: number;
}

const SketchPad: React.FC<SketchPadProps> = ({
  dataUrl,
  tool,
  color,
  interactive,
  isLightMode,
  onSaveSketch,
  undoSignal,
  clearSignal,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);
  const lastPointRef = useRef<{ x: number; y: number } | null>(null);
  const rectStartRef = useRef<{ x: number; y: number } | null>(null);
  const baseImageRef = useRef<ImageData | null>(null);
  const historyRef = useRef<string[]>([]);
  const lastUndoRef = useRef(undoSignal);
  const lastClearRef = useRef(clearSignal);
  const loadedUrlRef = useRef<string | undefined>(undefined);

  // Resize canvas to match container with crisp DPR
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const width = 760;
    const height = 340;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (canvas.width !== width * dpr || canvas.height !== height * dpr) {
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      const ctx = canvas.getContext("2d");
      if (ctx) ctx.scale(dpr, dpr);
    }
  }, []);

  // Load saved dataUrl when switching notes
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    if (loadedUrlRef.current === dataUrl) return;
    loadedUrlRef.current = dataUrl;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.restore();
    historyRef.current = [];

    if (!dataUrl) return;
    const img = new Image();
    img.onload = () => {
      const c = canvasRef.current;
      if (!c) return;
      const cctx = c.getContext("2d");
      if (!cctx) return;
      cctx.save();
      cctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cctx.clearRect(0, 0, 760, 340);
      cctx.drawImage(img, 0, 0, 760, 340);
      cctx.restore();
    };
    img.src = dataUrl;
  }, [dataUrl]);

  // Handle undo trigger from floating dock
  useEffect(() => {
    if (undoSignal === lastUndoRef.current) return;
    lastUndoRef.current = undoSignal;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const prev = historyRef.current.pop();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.restore();
    if (!prev) {
      loadedUrlRef.current = undefined;
      onSaveSketch(undefined);
      return;
    }
    const img = new Image();
    img.onload = () => {
      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.drawImage(img, 0, 0, 760, 340);
      ctx.restore();
      loadedUrlRef.current = prev;
      onSaveSketch(prev);
    };
    img.src = prev;
  }, [undoSignal, onSaveSketch]);

  // Handle clear trigger from floating dock
  useEffect(() => {
    if (clearSignal === lastClearRef.current) return;
    lastClearRef.current = clearSignal;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    historyRef.current.push(canvas.toDataURL("image/png"));
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.restore();
    loadedUrlRef.current = undefined;
    onSaveSketch(undefined);
  }, [clearSignal, onSaveSketch]);

  const getPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * 760,
      y: ((e.clientY - rect.top) / rect.height) * 340,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!interactive || tool === "select") return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    historyRef.current = [...historyRef.current.slice(-19), canvas.toDataURL("image/png")];
    const pt = getPoint(e);
    drawingRef.current = true;
    lastPointRef.current = pt;

    if (tool === "rect") {
      rectStartRef.current = pt;
      baseImageRef.current = ctx.getImageData(0, 0, canvas.width, canvas.height);
      return;
    }

    ctx.beginPath();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    if (tool === "eraser") {
      ctx.globalCompositeOperation = "destination-out";
      ctx.strokeStyle = "rgba(0,0,0,1)";
      ctx.lineWidth = 18;
    } else if (tool === "highlighter") {
      ctx.globalCompositeOperation = "source-over";
      ctx.globalAlpha = 0.34;
      ctx.strokeStyle = color;
      ctx.lineWidth = 16;
    } else {
      ctx.globalCompositeOperation = "source-over";
      ctx.globalAlpha = 1;
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.6;
    }
    ctx.moveTo(pt.x, pt.y);
    ctx.lineTo(pt.x + 0.1, pt.y + 0.1);
    ctx.stroke();
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current || !interactive) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const pt = getPoint(e);

    if (tool === "rect" && rectStartRef.current && baseImageRef.current) {
      ctx.putImageData(baseImageRef.current, 0, 0);
      ctx.globalCompositeOperation = "source-over";
      ctx.globalAlpha = 1;
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.2;
      const sx = rectStartRef.current.x;
      const sy = rectStartRef.current.y;
      ctx.strokeRect(sx, sy, pt.x - sx, pt.y - sy);
      return;
    }

    const last = lastPointRef.current;
    if (!last) return;
    ctx.beginPath();
    ctx.moveTo(last.x, last.y);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
    lastPointRef.current = pt;
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    lastPointRef.current = null;
    rectStartRef.current = null;
    baseImageRef.current = null;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.globalCompositeOperation = "source-over";
      ctx.globalAlpha = 1;
    }
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore release errors
    }
    const nextUrl = canvas.toDataURL("image/png");
    loadedUrlRef.current = nextUrl;
    onSaveSketch(nextUrl);
  };

  return (
    <div
      className={`my-3 rounded-[14px] overflow-hidden border transition-colors ${
        interactive
          ? isLightMode
            ? "border-[#007aff]/40 bg-white shadow-sm"
            : "border-[#0a84ff]/45 bg-[#242428]"
          : isLightMode
            ? "border-black/[0.07] bg-white"
            : "border-white/[0.08] bg-[#242428]"
      }`}
    >
      <canvas
        ref={canvasRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className={`block w-full h-[260px] md:h-[320px] touch-none ${
          interactive && tool !== "select" ? "cursor-crosshair" : "cursor-default"
        }`}
      />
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

  const [sidebarOpen, setSidebarOpen] = useState(() => !settings.mobileMode);

  useEffect(() => {
    if (settings.mobileMode) {
      setSidebarOpen(false);
    }
  }, [settings.mobileMode]);
  const [isSettingsView, setIsSettingsView] = useState(false);
  const [viewMode, setViewMode] = useState<ViewDisplayMode>("formatted");
  const [searchQuery, setSearchQuery] = useState("");
  const [findOpen, setFindOpen] = useState(false);
  const [findQuery, setFindQuery] = useState("");
  const [replaceQuery, setReplaceQuery] = useState("");
  const [findCaseSensitive, setFindCaseSensitive] = useState(false);
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const [viewMenuOpen, setViewMenuOpen] = useState(false);
  const [customTitledIds, setCustomTitledIds] = useState<Record<string, boolean>>({});
  const [caretOffset, setCaretOffset] = useState(0);
  const [contextMenu, setContextMenu] = useState<{
    x: number;
    y: number;
    tab: NotepadTab;
  } | null>(null);

  // Floating Markup / Handwriting Dock state
  const [markupOpen, setMarkupOpen] = useState(false);
  const [markupTool, setMarkupTool] = useState<MarkupTool>("pen");
  const [markupColor, setMarkupColor] = useState("#2563eb");
  const [colorPaletteOpen, setColorPaletteOpen] = useState(false);
  const [sketchUndoSignal, setSketchUndoSignal] = useState(0);
  const [sketchClearSignal, setSketchClearSignal] = useState(0);

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const titleInputRef = useRef<HTMLInputElement | null>(null);
  const findInputRef = useRef<HTMLInputElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const attachInputRef = useRef<HTMLInputElement | null>(null);
  const moreMenuRef = useRef<HTMLDivElement | null>(null);
  const viewMenuRef = useRef<HTMLDivElement | null>(null);
  const paletteRef = useRef<HTMLDivElement | null>(null);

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

  useEffect(() => {
    if (findOpen) {
      const id = window.setTimeout(() => findInputRef.current?.focus(), 40);
      return () => window.clearTimeout(id);
    }
    return undefined;
  }, [findOpen]);

  // Close popovers on outside click
  useEffect(() => {
    if (!moreMenuOpen && !viewMenuOpen && !colorPaletteOpen) return undefined;
    const onPointerDown = (e: PointerEvent) => {
      if (moreMenuOpen && !moreMenuRef.current?.contains(e.target as Node)) {
        setMoreMenuOpen(false);
      }
      if (viewMenuOpen && !viewMenuRef.current?.contains(e.target as Node)) {
        setViewMenuOpen(false);
      }
      if (colorPaletteOpen && !paletteRef.current?.contains(e.target as Node)) {
        setColorPaletteOpen(false);
      }
    };
    window.addEventListener("pointerdown", onPointerDown);
    return () => window.removeEventListener("pointerdown", onPointerDown);
  }, [moreMenuOpen, viewMenuOpen, colorPaletteOpen]);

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
                  updatedAt: Date.now(),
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
        updatedAt: Date.now(),
        folderName: "Notes",
        explorerEntryId: payload.id,
        explorerParentId: payload.parentId,
        undoStack: [],
        redoStack: [],
      };
      setCustomTitledIds((m) => ({ ...m, [newTab.id]: true }));
      setActiveTabId(newTab.id);
      return [newTab, ...prev];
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

  // Filter & group notes by date for macOS Notes sidebar
  const groupedTabs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = q
      ? tabs.filter((t) => t.title.toLowerCase().includes(q) || t.content.toLowerCase().includes(q))
      : tabs;

    const sorted = [...list].sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
    const order = ["Today", "Previous 7 Days", "Previous 30 Days", "Earlier"];
    const groups = new Map<string, NotepadTab[]>();
    for (const tab of sorted) {
      const label = getDateGroupLabel(tab.updatedAt || Date.now());
      const bucket = groups.get(label) ?? [];
      bucket.push(tab);
      groups.set(label, bucket);
    }
    return order
      .map((label) => ({ label, items: groups.get(label) ?? [] }))
      .filter((g) => g.items.length > 0);
  }, [tabs, searchQuery]);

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
          updatedAt: Date.now(),
          undoStack: nextUndo,
          redoStack: pushUndo ? [] : prev.redoStack,
        };
      });
    },
    [activeTab, customTitledIds, updateTabById],
  );

  const handleSaveSketch = useCallback(
    (nextUrl: string | undefined) => {
      if (!activeTab) return;
      updateTabById(activeTab.id, (prev) => ({
        ...prev,
        sketchDataUrl: nextUrl,
        updatedAt: Date.now(),
        dirty: true,
      }));
    },
    [activeTab, updateTabById],
  );

  const handleNewNote = useCallback(() => {
    const newTab = createBlankTab(tabs.length + 1, prefs.defaultFormat);
    setTabs((prev) => [newTab, ...prev]);
    setActiveTabId(newTab.id);
    setIsSettingsView(false);
    setViewMode("formatted");
    setMarkupOpen(false);
    window.setTimeout(() => titleInputRef.current?.focus(), 40);
  }, [tabs.length, prefs.defaultFormat]);

  const handleDuplicateNote = useCallback((tab: NotepadTab) => {
    const copy: NotepadTab = {
      ...tab,
      id: `notepad-tab-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: `${tab.title} Copy`,
      dirty: true,
      updatedAt: Date.now(),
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
        if (tabId === activeTabId && remaining[0]) {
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
        updatedAt: Date.now(),
        folderName: "Notes",
        undoStack: [],
        redoStack: [],
      };
      setCustomTitledIds((m) => ({ ...m, [tab.id]: true }));
      setTabs((prev) => [tab, ...prev]);
      setActiveTabId(tab.id);
    }
    setIsSettingsView(false);
    const firstFile = files[0];
    showAppToast(
      files.length === 1 && firstFile
        ? `Imported "${firstFile.name}"`
        : `Imported ${files.length} files`,
      { appName: "Notes" },
    );
    e.target.value = "";
  }, []);

  const handleAttachMedia = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      if (!activeTab) return;
      const files = Array.from(e.target.files ?? []);
      if (files.length === 0) return;
      const newAttachments: NoteAttachment[] = [];
      for (const file of files) {
        if (file.type.startsWith("image/")) {
          const dataUrl = await new Promise<string>((resolve) => {
            const reader = new FileReader();
            reader.onload = () => resolve(typeof reader.result === "string" ? reader.result : "");
            reader.onerror = () => resolve("");
            reader.readAsDataURL(file);
          });
          if (dataUrl) {
            newAttachments.push({
              id: `att-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              name: file.name,
              dataUrl,
              mimeType: file.type,
            });
          }
        } else {
          const text = await file.text();
          updateContent(`${activeTab.content}\n\n${text}`);
        }
      }
      if (newAttachments.length > 0) {
        updateTabById(activeTab.id, (prev) => ({
          ...prev,
          attachments: [...(prev.attachments ?? []), ...newAttachments],
          updatedAt: Date.now(),
          dirty: true,
        }));
        showAppToast(
          newAttachments.length === 1
            ? `Attached "${newAttachments[0]?.name ?? "image"}"`
            : `Attached ${newAttachments.length} images`,
          { appName: "Notes" },
        );
      }
      e.target.value = "";
    },
    [activeTab, updateContent, updateTabById],
  );

  const handleRemoveAttachment = useCallback(
    (attachmentId: string) => {
      if (!activeTab) return;
      updateTabById(activeTab.id, (prev) => ({
        ...prev,
        attachments: (prev.attachments ?? []).filter((a) => a.id !== attachmentId),
        updatedAt: Date.now(),
        dirty: true,
      }));
    },
    [activeTab, updateTabById],
  );

  const handleUndo = useCallback(() => {
    if (!activeTab || activeTab.undoStack.length === 0) return;
    const prevSnap = activeTab.undoStack[activeTab.undoStack.length - 1];
    if (!prevSnap) return;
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
    if (!nextSnap) return;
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
        (_, p1: string, state: string, p3: string) =>
          `${p1}${state.toLowerCase() === "x" ? " " : "x"}${p3}`,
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
      if (mod && e.key === "\\") {
        e.preventDefault();
        setSidebarOpen((prev) => !prev);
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
    { id: "div-1", divider: true as const },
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
    { id: "div-2", divider: true as const },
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
    { id: "div-3", divider: true as const },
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
  const showSketchPad = Boolean(markupOpen || activeTab?.sketchDataUrl);

  return (
    <div
      id="mac-notes-app"
      data-notes-theme={isLightMode ? "light" : "dark"}
      tabIndex={0}
      onKeyDown={handleKeyDown}
      style={isInsideWindowFrame ? undefined : getWindowFrameSurfaceStyle(settings.theme)}
      className="relative w-full h-full min-h-[420px] flex overflow-hidden select-none outline-none text-[#1d1d1f] dark:text-[#f5f5f7]"
    >
      {/* Hidden file inputs */}
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept=".txt,.md,.markdown,.json,.csv,.log,.js,.ts,.tsx,.jsx,.html,.css,.xml,.yaml,.yml"
        className="hidden"
        onChange={handleImportFile}
      />
      <input
        ref={attachInputRef}
        type="file"
        multiple
        accept="image/*,.txt,.md"
        className="hidden"
        onChange={handleAttachMedia}
      />

      {/* Unified Left Translucent Sidebar */}
      <AnimatePresence initial={false}>
        {sidebarOpen && (
          <motion.aside
            key="mac-notes-sidebar"
            initial={{ width: 0, opacity: 0 }}
            animate={{ width: 256, opacity: 1 }}
            exit={{ width: 0, opacity: 0 }}
            transition={
              settings.reduceAllMotion
                ? { duration: 0 }
                : { duration: 0.2, ease: [0.22, 1, 0.36, 1] }
            }
            className="mac-notes-sidebar shrink-0 h-full overflow-hidden z-10 flex flex-col"
          >
            {/* Sidebar top header aligned with toolbar */}
            <div
              data-window-drag-region="true"
              className={`h-[56px] shrink-0 flex items-center justify-end pr-3 ${
                isInsideWindowFrame ? "pl-[78px]" : "pl-3.5"
              }`}
            >
              <button
                type="button"
                data-notes-shiny-btn="true"
                data-window-no-drag="true"
                onClick={() => setSidebarOpen(false)}
                aria-label="Hide sidebar"
                title="Hide sidebar (Ctrl+\\)"
                className="relative w-8 h-8 rounded-full flex items-center justify-center cursor-pointer mac-notes-toolbar-pill shrink-0"
              >
                <PanelLeft className="w-[15px] h-[15px]" />
              </button>
            </div>

            {/* Menubar-style Search capsule (matches System Preferences) */}
            <div className="px-3 pb-2.5 shrink-0">
              <div className="menubar-search-capsule h-[30px] pl-3 pr-2.5 rounded-full flex items-center gap-2">
                <SearchSparkle
                  className={`w-[15px] h-[15px] shrink-0 opacity-90 ${
                    isLightMode ? "text-[#111827]/75" : "text-white/85"
                  }`}
                />
                <input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Escape") setSearchQuery("");
                  }}
                  placeholder="Search notes"
                  aria-label="Search notes"
                  className={`w-full min-w-0 bg-transparent border-0 outline-none text-[12px] ${
                    isLightMode
                      ? "text-[#111827] placeholder:text-[#111827]/65"
                      : "text-white placeholder:text-white/70"
                  }`}
                />
                {searchQuery && (
                  <button
                    type="button"
                    data-notes-plain-btn="true"
                    aria-label="Clear search"
                    onClick={() => setSearchQuery("")}
                    className="w-4 h-4 rounded-full bg-black/15 dark:bg-white/20 flex items-center justify-center cursor-pointer border-0 shrink-0"
                  >
                    <X className="w-2.5 h-2.5" />
                  </button>
                )}
              </div>
            </div>

            {/* Date-grouped Notes List */}
            <div
              ref={sidebarScrollRef}
              className="flex-1 min-h-0 overflow-y-auto overscroll-y-contain px-2.5 pb-3"
            >
              <div ref={sidebarBounceRef} className="space-y-2">
                {groupedTabs.length === 0 ? (
                  <div className="px-3 py-10 text-center text-[12px] opacity-45">
                    No matching notes
                  </div>
                ) : (
                  groupedTabs.map((group) => (
                    <div key={group.label}>
                      <div className="px-2.5 pt-2 pb-1.5 text-[13px] font-bold tracking-tight">
                        {group.label}
                      </div>
                      <div className="space-y-0.5">
                        {group.items.map((tab, idx) => {
                          const isActive = !isSettingsView && activeTab?.id === tab.id;
                          const nextTab = group.items[idx + 1];
                          const nextIsActive =
                            nextTab !== undefined &&
                            !isSettingsView &&
                            activeTab?.id === nextTab.id;
                          const thumbnailUrl = tab.sketchDataUrl ?? tab.attachments?.[0]?.dataUrl;

                          return (
                            <div key={tab.id} className="relative">
                              <button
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
                                className={`w-full text-left px-3 py-2.5 rounded-[12px] transition-colors cursor-pointer border-0 flex items-center gap-2.5 ${
                                  isActive
                                    ? isLightMode
                                      ? "bg-black/[0.08] text-[#1d1d1f]"
                                      : "bg-white/[0.15] text-white"
                                    : "bg-transparent hover:bg-black/[0.04] dark:hover:bg-white/[0.06]"
                                }`}
                              >
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-center gap-1.5 min-w-0">
                                    {tab.dirty && (
                                      <span className="w-1.5 h-1.5 rounded-full shrink-0 bg-[#f59e0b]" />
                                    )}
                                    <span className="text-[13px] font-bold truncate leading-snug">
                                      {tab.title || "Untitled"}
                                    </span>
                                  </div>
                                  <div className="flex items-center gap-1.5 text-[11.5px] opacity-65 truncate mt-0.5">
                                    <span className="shrink-0 tabular-nums">
                                      {formatShortDate(tab.updatedAt || Date.now())}
                                    </span>
                                    <span className="truncate">{getPreviewSnippet(tab)}</span>
                                  </div>
                                  <div className="flex items-center gap-1 text-[10.5px] opacity-50 mt-1">
                                    <Folder className="w-3 h-3 shrink-0" />
                                    <span className="truncate">{tab.folderName || "Notes"}</span>
                                  </div>
                                </div>

                                {thumbnailUrl && (
                                  <div
                                    className={`w-[44px] h-[44px] rounded-[7px] overflow-hidden shrink-0 border ${
                                      isLightMode
                                        ? "bg-white border-black/[0.08]"
                                        : "bg-[#2c2c2e] border-white/[0.12]"
                                    }`}
                                  >
                                    <img
                                      src={thumbnailUrl}
                                      alt=""
                                      className="w-full h-full object-cover"
                                    />
                                  </div>
                                )}
                              </button>
                              {!isActive && !nextIsActive && idx < group.items.length - 1 && (
                                <div
                                  className={`mx-3 h-px ${
                                    isLightMode ? "bg-black/[0.06]" : "bg-white/[0.07]"
                                  }`}
                                />
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Subtle Bottom Preferences Row */}
            <div className="px-2.5 py-2 border-t border-black/[0.06] dark:border-white/[0.08] shrink-0">
              <button
                type="button"
                data-notes-sidebar-item="true"
                data-notes-sidebar-compact="true"
                data-active={isSettingsView ? "true" : "false"}
                onClick={() => setIsSettingsView((prev) => !prev)}
                className={`w-full px-2.5 py-1.5 rounded-[9px] flex items-center gap-2 text-[12px] font-medium cursor-pointer border-0 transition-colors ${
                  isSettingsView
                    ? isLightMode
                      ? "bg-black/[0.08] text-[#1d1d1f]"
                      : "bg-white/[0.15] text-white"
                    : "bg-transparent opacity-70 hover:opacity-100 hover:bg-black/[0.04] dark:hover:bg-white/[0.06]"
                }`}
              >
                <Settings className="w-3.5 h-3.5 shrink-0" />
                <span>Options</span>
              </button>
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      {/* Right Solid Canvas */}
      <div className="relative flex-1 min-w-0 h-full flex flex-col mac-notes-canvas">
        {/* Top Floating Glass Toolbar */}
        <header
          data-window-drag-region="true"
          className={`mac-notes-titlebar-surface h-[56px] pr-3.5 ${
            !sidebarOpen && isInsideWindowFrame ? "pl-[78px]" : "pl-3.5"
          } flex items-center gap-2 shrink-0 z-20 transition-[padding] duration-150`}
        >
          {/* Show Sidebar Button when collapsed */}
          {!sidebarOpen && (
            <>
              <button
                type="button"
                data-notes-shiny-btn="true"
                data-window-no-drag="true"
                onClick={() => setSidebarOpen(true)}
                aria-label="Show sidebar"
                title="Show sidebar (Ctrl+\\)"
                className="relative w-8 h-8 rounded-full flex items-center justify-center cursor-pointer mac-notes-toolbar-pill shrink-0"
              >
                <PanelLeft className="w-[15px] h-[15px]" />
              </button>
              <div className="hidden sm:flex flex-col min-w-0 leading-tight mr-1">
                <span className="text-[12.5px] font-semibold truncate">All Notes</span>
                <span className="text-[10px] opacity-55 tabular-nums">
                  {tabs.length} {tabs.length === 1 ? "note" : "notes"}
                </span>
              </div>
            </>
          )}

          {isSettingsView ? (
            <button
              type="button"
              data-notes-shiny-btn="true"
              data-window-no-drag="true"
              onClick={() => setIsSettingsView(false)}
              className="relative h-[34px] px-3 rounded-full flex items-center gap-1.5 text-[12px] font-medium cursor-pointer mac-notes-toolbar-pill shrink-0"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span>Back to Note</span>
            </button>
          ) : (
            <div data-window-no-drag="true" className="flex items-center gap-2 min-w-0 flex-1">
              {/* Circular New Note Button */}
              <button
                type="button"
                data-notes-shiny-btn="true"
                onClick={handleNewNote}
                title="New note (Ctrl+N)"
                aria-label="New note"
                className="relative w-[34px] h-[34px] rounded-full flex items-center justify-center cursor-pointer mac-notes-toolbar-pill shrink-0"
              >
                <SquarePen className="w-[15px] h-[15px]" />
              </button>

              {/* Center-Left Primary Formatting & Insert Pill */}
              <div className="relative h-[34px] rounded-full flex items-center mac-notes-toolbar-pill px-1 shrink-0 gap-0.5">
                <button
                  type="button"
                  data-notes-plain-btn="true"
                  onClick={() =>
                    setPrefs((p) => ({ ...p, showFormattingBar: !p.showFormattingBar }))
                  }
                  title="Text formatting"
                  aria-label="Toggle formatting bar"
                  className={`h-[26px] px-2.5 rounded-full text-[13px] font-semibold border-0 cursor-pointer transition-colors flex items-center justify-center ${
                    prefs.showFormattingBar
                      ? isLightMode
                        ? "bg-black/[0.09] text-[#1d1d1f]"
                        : "bg-white/[0.18] text-white"
                      : "bg-transparent opacity-70 hover:opacity-100"
                  }`}
                >
                  Aa
                </button>
                <button
                  type="button"
                  data-notes-plain-btn="true"
                  onClick={() => applyLinePrefix("- [ ] ")}
                  title="Checklist"
                  aria-label="Insert checklist"
                  className="w-[28px] h-[26px] rounded-full flex items-center justify-center border-0 bg-transparent opacity-75 hover:opacity-100 hover:bg-black/[0.06] dark:hover:bg-white/[0.1] cursor-pointer"
                >
                  <CheckSquare className="w-[15px] h-[15px]" />
                </button>
                <button
                  type="button"
                  data-notes-plain-btn="true"
                  onClick={() => {
                    if (!activeTab) return;
                    const snippet = `\n| Column 1 | Column 2 |\n| --- | --- |\n| Value 1 | Value 2 |\n`;
                    updateContent(`${activeTab.content}${snippet}`);
                  }}
                  title="Insert table"
                  aria-label="Insert table"
                  className="w-[28px] h-[26px] rounded-full flex items-center justify-center border-0 bg-transparent opacity-75 hover:opacity-100 hover:bg-black/[0.06] dark:hover:bg-white/[0.1] cursor-pointer"
                >
                  <Table2 className="w-[15px] h-[15px]" />
                </button>
                <button
                  type="button"
                  data-notes-plain-btn="true"
                  onClick={() => attachInputRef.current?.click()}
                  title="Attach image or file"
                  aria-label="Attach image or file"
                  className="w-[28px] h-[26px] rounded-full flex items-center justify-center border-0 bg-transparent opacity-75 hover:opacity-100 hover:bg-black/[0.06] dark:hover:bg-white/[0.1] cursor-pointer"
                >
                  <Paperclip className="w-[15px] h-[15px]" />
                </button>
                <button
                  type="button"
                  data-notes-plain-btn="true"
                  onClick={() => setMarkupOpen((prev) => !prev)}
                  title="Markup & drawing"
                  aria-label="Toggle markup canvas"
                  className={`w-[28px] h-[26px] rounded-full flex items-center justify-center border-0 cursor-pointer transition-colors ${
                    markupOpen
                      ? isLightMode
                        ? "bg-black text-white"
                        : "bg-white text-[#1d1d1f]"
                      : "bg-transparent opacity-75 hover:opacity-100 hover:bg-black/[0.06] dark:hover:bg-white/[0.1]"
                  }`}
                >
                  <PenTool className="w-[14px] h-[14px]" />
                </button>

                {/* View Mode Dropdown inside pill */}
                <div ref={viewMenuRef} className="relative">
                  <button
                    type="button"
                    data-notes-plain-btn="true"
                    onClick={() => setViewMenuOpen((prev) => !prev)}
                    title={`View mode: ${viewMode}`}
                    aria-label="View mode"
                    className={`w-[28px] h-[26px] rounded-full flex items-center justify-center border-0 cursor-pointer transition-colors ${
                      viewMode !== "formatted"
                        ? isLightMode
                          ? "bg-black/[0.09] text-[#1d1d1f]"
                          : "bg-white/[0.18] text-white"
                        : "bg-transparent opacity-75 hover:opacity-100 hover:bg-black/[0.06] dark:hover:bg-white/[0.1]"
                    }`}
                  >
                    {viewMode === "preview" ? (
                      <Eye className="w-[14px] h-[14px]" />
                    ) : viewMode === "split" ? (
                      <Columns2 className="w-[14px] h-[14px]" />
                    ) : viewMode === "source" ? (
                      <Code className="w-[14px] h-[14px]" />
                    ) : (
                      <PenLine className="w-[14px] h-[14px]" />
                    )}
                  </button>
                  <AnimatePresence>
                    {viewMenuOpen && (
                      <motion.div
                        initial={{ opacity: 0, y: -4, scale: 0.97 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -4, scale: 0.97 }}
                        transition={{ duration: 0.12 }}
                        className="flower-popover absolute left-0 top-[36px] w-[150px] rounded-[12px] p-1.5 z-[80] flex flex-col gap-0.5 text-[12.5px]"
                      >
                        {(
                          [
                            { id: "formatted", label: "Write", icon: PenLine },
                            { id: "split", label: "Split", icon: Columns2 },
                            { id: "preview", label: "Preview", icon: Eye },
                            { id: "source", label: "Source", icon: Code },
                          ] as const
                        ).map((mode) => {
                          const Icon = mode.icon;
                          return (
                            <button
                              key={mode.id}
                              type="button"
                              data-flower-menu-item="true"
                              onClick={() => {
                                setViewMode(mode.id);
                                setViewMenuOpen(false);
                              }}
                              className="w-full px-2.5 py-1.5 rounded-[7px] flex items-center justify-between border-0 cursor-pointer text-left"
                            >
                              <span className="flex items-center gap-2">
                                <Icon className="w-3.5 h-3.5 shrink-0" />
                                <span>{mode.label}</span>
                              </span>
                              {viewMode === mode.id && <Check className="w-3.5 h-3.5" />}
                            </button>
                          );
                        })}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>

              <div className="flex-1 min-w-0" />

              {/* Share & More Capsule */}
              <div className="relative h-[34px] rounded-full flex items-center mac-notes-toolbar-pill shrink-0">
                <button
                  type="button"
                  data-notes-plain-btn="true"
                  onClick={() => handleDownloadNote(activeTab)}
                  title="Share / Export note"
                  aria-label="Export note"
                  className="w-[34px] h-full rounded-l-full flex items-center justify-center cursor-pointer hover:bg-black/[0.05] dark:hover:bg-white/[0.08] border-0 bg-transparent"
                >
                  <Share2 className="w-[14px] h-[14px]" />
                </button>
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
                        className="flower-popover absolute right-0 top-[40px] w-[215px] rounded-[12px] p-1.5 z-[80] flex flex-col gap-0.5 text-[12.5px]"
                      >
                        <button
                          type="button"
                          data-flower-menu-item="true"
                          onClick={() => {
                            handleSaveNote(activeTab);
                            setMoreMenuOpen(false);
                          }}
                          className="w-full px-2.5 py-1.5 rounded-[7px] flex items-center gap-2 border-0 cursor-pointer text-left"
                        >
                          <Save className="w-3.5 h-3.5 shrink-0" />
                          <span>Save Note</span>
                        </button>
                        <button
                          type="button"
                          data-flower-menu-item="true"
                          onClick={() => {
                            setFindOpen((prev) => !prev);
                            setMoreMenuOpen(false);
                          }}
                          className="w-full px-2.5 py-1.5 rounded-[7px] flex items-center gap-2 border-0 cursor-pointer text-left"
                        >
                          <Replace className="w-3.5 h-3.5 shrink-0" />
                          <span>Find &amp; Replace…</span>
                        </button>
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
            </div>
          )}
        </header>

        {/* Collapsible Formatting Bar (toggled via Aa) */}
        <AnimatePresence initial={false}>
          {!isSettingsView && prefs.showFormattingBar && showEditor && !isSourceLike && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.14 }}
              className="overflow-hidden border-y border-black/[0.06] dark:border-white/[0.07] shrink-0"
            >
              <div className="px-4 py-1.5 flex items-center gap-0.5 overflow-x-auto">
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
            </motion.div>
          )}
        </AnimatePresence>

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
                      ? "bg-[#f59e0b] text-white border-[#f59e0b]"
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

        {/* Main Viewport */}
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={isSettingsView ? "settings" : activeTab ? `${activeTab.id}:${viewMode}` : "empty"}
            {...getTabSlideMotionProps(
              settings.reduceAllMotion || settings.animateControls === false,
            )}
            className="flex-1 min-h-0 flex flex-col overflow-hidden"
          >
            {isSettingsView ? (
              <div
                ref={mainScrollRef}
                className="flex-1 min-h-0 overflow-y-auto overscroll-y-contain px-6 py-5"
              >
                <div ref={mainBounceRef} className="max-w-[620px] mx-auto space-y-5 pb-8">
                  <div className="space-y-2">
                    <h2 className="text-[11.5px] font-semibold uppercase tracking-[0.04em] opacity-55 px-1">
                      Editor
                    </h2>
                    <div className="mac-notes-card rounded-[12px] divide-y divide-black/[0.06] dark:divide-white/[0.07]">
                      <div className="px-4 py-3 flex items-center justify-between gap-4">
                        <div>
                          <div className="text-[13px] font-medium">Formatting Bar</div>
                          <div className="text-[11.5px] opacity-55">
                            Show quick markdown styling controls below the toolbar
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
                          onChange={() =>
                            setPrefs((p) => ({ ...p, showStatusBar: !p.showStatusBar }))
                          }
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
            ) : activeTab ? (
              <div className="flex-1 min-h-0 flex overflow-hidden">
                {/* Scrollable Paper Canvas */}
                {showEditor && (
                  <div
                    ref={viewMode !== "preview" ? mainScrollRef : undefined}
                    className={`flex-1 min-w-0 h-full overflow-y-auto overscroll-y-contain ${
                      viewMode === "split"
                        ? "border-r border-black/[0.07] dark:border-white/[0.08]"
                        : ""
                    }`}
                  >
                    <div
                      ref={viewMode !== "preview" ? mainBounceRef : undefined}
                      className={`mx-auto w-full px-6 md:px-9 pt-1 flex flex-col min-h-full ${
                        markupOpen ? "pb-24" : "pb-10"
                      } ${viewMode === "split" ? "max-w-none" : "max-w-[820px]"}`}
                    >
                      {/* Centered Timestamp Header */}
                      <div className="text-center text-[11.5px] opacity-45 tabular-nums pb-3 select-none">
                        {formatNoteFullTimestamp(activeTab.updatedAt || Date.now())}
                      </div>

                      {/* Large Bold Editable Note Title */}
                      {!isSourceLike && (
                        <input
                          ref={titleInputRef}
                          value={activeTab.title}
                          onChange={(e) => {
                            const nextTitle = e.target.value;
                            setCustomTitledIds((m) => ({ ...m, [activeTab.id]: true }));
                            updateTabById(activeTab.id, (prev) => ({
                              ...prev,
                              title: nextTitle,
                              updatedAt: Date.now(),
                              dirty: true,
                            }));
                          }}
                          placeholder="Title"
                          aria-label="Note title"
                          className="w-full bg-transparent border-0 outline-none text-[23px] md:text-[26px] font-bold tracking-tight mb-2 placeholder:opacity-30 select-text"
                        />
                      )}

                      {/* Image Attachments Preview Strip */}
                      {!isSourceLike &&
                        activeTab.attachments &&
                        activeTab.attachments.length > 0 && (
                          <div className="flex flex-wrap gap-2.5 my-2">
                            {activeTab.attachments.map((att) => (
                              <div
                                key={att.id}
                                className="group relative rounded-[10px] overflow-hidden border border-black/[0.08] dark:border-white/[0.12] max-w-[220px]"
                              >
                                <img
                                  src={att.dataUrl}
                                  alt={att.name}
                                  className="block max-h-[150px] w-auto object-cover"
                                />
                                <button
                                  type="button"
                                  data-notes-plain-btn="true"
                                  onClick={() => handleRemoveAttachment(att.id)}
                                  aria-label={`Remove ${att.name}`}
                                  className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-black/65 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity border-0 cursor-pointer"
                                >
                                  <X className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            ))}
                          </div>
                        )}

                      {/* Interactive Sketch / Handwritten Note Area */}
                      {!isSourceLike && showSketchPad && (
                        <div className="relative">
                          <SketchPad
                            dataUrl={activeTab.sketchDataUrl}
                            tool={markupTool}
                            color={markupColor}
                            interactive={markupOpen}
                            isLightMode={isLightMode}
                            onSaveSketch={handleSaveSketch}
                            undoSignal={sketchUndoSignal}
                            clearSignal={sketchClearSignal}
                          />
                        </div>
                      )}

                      {/* Source Line Numbers + Textarea */}
                      <div className="flex-1 flex min-h-[260px]">
                        {isSourceLike && (
                          <div
                            style={{
                              fontSize: `${effectiveFontSize}px`,
                              lineHeight: 1.65,
                            }}
                            className="pr-3.5 mr-3 text-right font-mono opacity-35 select-none border-r border-black/[0.06] dark:border-white/[0.07] shrink-0 tabular-nums"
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
                              ? "Start writing something…"
                              : "Start typing…"
                          }
                          style={{
                            fontSize: `${effectiveFontSize}px`,
                            fontFamily: isSourceLike
                              ? '"JetBrains Mono", Consolas, Menlo, monospace'
                              : getFontStack(prefs.fontFamily),
                            lineHeight: 1.65,
                            background: "transparent",
                            backgroundColor: "transparent",
                          }}
                          className={`flex-1 w-full min-h-[280px] resize-none bg-transparent !bg-transparent border-0 outline-none select-text ${
                            prefs.wordWrap
                              ? "whitespace-pre-wrap"
                              : "whitespace-pre overflow-x-auto"
                          } text-[#1d1d1f] dark:text-[#f5f5f7] placeholder:opacity-35`}
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* Preview Pane */}
                {showPreview && (
                  <div
                    ref={viewMode === "preview" ? mainScrollRef : undefined}
                    className="flex-1 min-w-0 h-full overflow-y-auto overscroll-y-contain px-6 md:px-9 pt-1 pb-16"
                  >
                    <div
                      ref={viewMode === "preview" ? mainBounceRef : undefined}
                      className="mx-auto max-w-[820px] min-h-full"
                    >
                      {viewMode === "preview" && (
                        <>
                          <div className="text-center text-[11.5px] opacity-45 tabular-nums pb-3 select-none">
                            {formatNoteFullTimestamp(activeTab.updatedAt || Date.now())}
                          </div>
                          <h1 className="text-[24px] md:text-[26px] font-bold tracking-tight mb-3">
                            {activeTab.title || "Untitled"}
                          </h1>
                          {activeTab.sketchDataUrl && (
                            <div className="my-3 rounded-[14px] overflow-hidden border border-black/[0.07] dark:border-white/[0.1] bg-white">
                              <img
                                src={activeTab.sketchDataUrl}
                                alt="Sketch"
                                className="block w-full h-auto"
                              />
                            </div>
                          )}
                        </>
                      )}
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
            ) : null}
          </motion.div>
        </AnimatePresence>

        {/* Floating Bottom Markup Pill Dock (matching reference screenshot) */}
        <AnimatePresence>
          {!isSettingsView && markupOpen && activeTab && (
            <motion.div
              initial={{ opacity: 0, y: 18, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 14, scale: 0.96 }}
              transition={
                settings.reduceAllMotion
                  ? { duration: 0 }
                  : { type: "spring", stiffness: 460, damping: 32, mass: 0.72 }
              }
              className="pointer-events-auto absolute bottom-5 left-1/2 -translate-x-1/2 z-30 mac-notes-markup-dock rounded-full h-[46px] px-2 flex items-center gap-1"
            >
              {(
                [
                  { id: "select", label: "Select", icon: MousePointer2 },
                  { id: "pen", label: "Pen", icon: PenTool },
                  { id: "highlighter", label: "Highlighter", icon: Highlighter },
                  { id: "eraser", label: "Eraser", icon: Eraser },
                ] as const
              ).map((item) => {
                const Icon = item.icon;
                const active = markupTool === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    data-notes-plain-btn="true"
                    onClick={() => setMarkupTool(item.id)}
                    title={item.label}
                    aria-label={item.label}
                    className={`w-[34px] h-[34px] rounded-full flex items-center justify-center border-0 cursor-pointer transition-colors ${
                      active
                        ? isLightMode
                          ? "bg-[#1d1d1f] text-white"
                          : "bg-white text-[#1d1d1f]"
                        : "bg-transparent opacity-75 hover:opacity-100 hover:bg-black/[0.06] dark:hover:bg-white/[0.1]"
                    }`}
                  >
                    <Icon className="w-[16px] h-[16px]" />
                  </button>
                );
              })}

              {/* Color Swatch Dot + Popover */}
              <div ref={paletteRef} className="relative flex items-center">
                <button
                  type="button"
                  data-notes-plain-btn="true"
                  onClick={() => setColorPaletteOpen((prev) => !prev)}
                  title="Stroke color"
                  aria-label="Stroke color"
                  className="w-[34px] h-[34px] rounded-full flex items-center justify-center border-0 bg-transparent hover:bg-black/[0.06] dark:hover:bg-white/[0.1] cursor-pointer"
                >
                  <span
                    className="w-[18px] h-[18px] rounded-full border border-black/20 dark:border-white/30"
                    style={{ backgroundColor: markupColor }}
                  />
                </button>
                <AnimatePresence>
                  {colorPaletteOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 6, scale: 0.95 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 6, scale: 0.95 }}
                      transition={{ duration: 0.12 }}
                      className="mac-notes-markup-dock absolute bottom-[48px] left-1/2 -translate-x-1/2 rounded-full px-2.5 py-2 flex items-center gap-1.5"
                    >
                      {MARKUP_COLORS.map((hex) => (
                        <button
                          key={hex}
                          type="button"
                          data-notes-plain-btn="true"
                          onClick={() => {
                            setMarkupColor(hex);
                            setColorPaletteOpen(false);
                          }}
                          aria-label={`Color ${hex}`}
                          className={`w-[20px] h-[20px] rounded-full border cursor-pointer transition-transform hover:scale-110 ${
                            markupColor === hex
                              ? "ring-2 ring-[#007aff] ring-offset-1 border-white"
                              : "border-black/20 dark:border-white/25"
                          }`}
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <span className="w-px h-5 bg-black/12 dark:bg-white/15 mx-0.5" />

              {/* Shape Rect */}
              <button
                type="button"
                data-notes-plain-btn="true"
                onClick={() => setMarkupTool("rect")}
                title="Rectangle shape"
                aria-label="Rectangle shape"
                className={`w-[34px] h-[34px] rounded-full flex items-center justify-center border-0 cursor-pointer transition-colors ${
                  markupTool === "rect"
                    ? isLightMode
                      ? "bg-[#1d1d1f] text-white"
                      : "bg-white text-[#1d1d1f]"
                    : "bg-transparent opacity-75 hover:opacity-100 hover:bg-black/[0.06] dark:hover:bg-white/[0.1]"
                }`}
              >
                <Square className="w-[15px] h-[15px]" />
              </button>

              {/* Insert Text prompt focus */}
              <button
                type="button"
                data-notes-plain-btn="true"
                onClick={() => {
                  setMarkupTool("select");
                  textareaRef.current?.focus();
                }}
                title="Switch to text"
                aria-label="Switch to text"
                className="w-[34px] h-[34px] rounded-full flex items-center justify-center border-0 bg-transparent opacity-75 hover:opacity-100 hover:bg-black/[0.06] dark:hover:bg-white/[0.1] cursor-pointer"
              >
                <Type className="w-[16px] h-[16px]" />
              </button>

              <button
                type="button"
                data-notes-plain-btn="true"
                onClick={() => setSketchUndoSignal((n) => n + 1)}
                title="Undo stroke"
                aria-label="Undo stroke"
                className="w-[34px] h-[34px] rounded-full flex items-center justify-center border-0 bg-transparent opacity-75 hover:opacity-100 hover:bg-black/[0.06] dark:hover:bg-white/[0.1] cursor-pointer"
              >
                <Undo2 className="w-[15px] h-[15px]" />
              </button>

              <button
                type="button"
                data-notes-plain-btn="true"
                onClick={() => setSketchClearSignal((n) => n + 1)}
                title="Clear sketch"
                aria-label="Clear sketch"
                className="w-[34px] h-[34px] rounded-full flex items-center justify-center border-0 bg-transparent opacity-75 hover:opacity-100 hover:bg-black/[0.06] dark:hover:bg-white/[0.1] cursor-pointer"
              >
                <Trash2 className="w-[15px] h-[15px]" />
              </button>

              <button
                type="button"
                data-notes-plain-btn="true"
                onClick={() => setMarkupOpen(false)}
                title="Done drawing"
                aria-label="Done drawing"
                className="w-[32px] h-[32px] rounded-full flex items-center justify-center border-0 cursor-pointer ml-0.5 bg-[#007aff] text-white hover:opacity-90"
              >
                <Check className="w-[15px] h-[15px]" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Optional Bottom Status Bar (off by default to match reference) */}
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
