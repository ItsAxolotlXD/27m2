import React, { useEffect, useMemo, useRef, useState } from "react";
import { Folder, Plus } from "@/sparkle/components/FluentRegularIcons";
import {
  NOTES_LIST_KEY,
  NOTES_UPDATED_EVENT,
  htmlToPlainNoteText,
  loadStoredNotes,
  plainNoteTextToHtml,
  saveStoredNotes,
  useOptionalNotes,
  type NoteItem,
} from "../context/NotesContext";
import type { WidgetSize } from "./WindowsWidgetsBoard";

export const NOTES_WIDGET_ACTIVE_ID_KEY = "sparkle_notes_widget_active_id_v1";

export function getActiveNotesWidgetPlainText(): { id?: string; text: string } {
  const list = loadStoredNotes();
  let preferredId = "";
  try {
    preferredId = localStorage.getItem(NOTES_WIDGET_ACTIVE_ID_KEY) || "";
  } catch {
    // ignore storage errors
  }
  const active = list.find((n) => n.id === preferredId) || list[0];
  return {
    id: active?.id,
    text: htmlToPlainNoteText(active?.content || ""),
  };
}

export interface NotesQuickWidgetProps {
  size: WidgetSize;
  isPreview?: boolean;
  headerMenu?: React.ReactNode;
  compactDesktop?: boolean;
}

export const NotesQuickWidget: React.FC<NotesQuickWidgetProps> = ({
  size,
  isPreview = false,
  headerMenu,
  compactDesktop = false,
}) => {
  const notesCtx = useOptionalNotes();
  const [storedNotes, setStoredNotes] = useState<NoteItem[]>(() => loadStoredNotes());

  useEffect(() => {
    if (notesCtx) return;
    const sync = (e?: Event) => {
      const detail = (e as CustomEvent<NoteItem[] | undefined> | undefined)?.detail;
      if (Array.isArray(detail) && detail.length > 0) {
        setStoredNotes(detail);
      } else {
        setStoredNotes(loadStoredNotes());
      }
    };
    const onStorage = (e: StorageEvent) => {
      if (!e.key || e.key === NOTES_LIST_KEY) {
        sync();
      }
    };
    window.addEventListener(NOTES_UPDATED_EVENT, sync);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener(NOTES_UPDATED_EVENT, sync);
      window.removeEventListener("storage", onStorage);
    };
  }, [notesCtx]);

  const notes = notesCtx ? notesCtx.notes : storedNotes;
  const [selectedNoteId, setSelectedNoteId] = useState<string>(() => {
    try {
      const saved = localStorage.getItem(NOTES_WIDGET_ACTIVE_ID_KEY);
      if (saved && notes.some((n) => n.id === saved)) return saved;
    } catch {
      // ignore storage errors
    }
    return notesCtx?.activeNoteId || notes[0]?.id || "";
  });

  useEffect(() => {
    if (!notes.some((n) => n.id === selectedNoteId) && notes[0]) {
      setSelectedNoteId(notes[0].id);
    }
  }, [notes, selectedNoteId]);

  const activeNote = useMemo(
    () => notes.find((n) => n.id === selectedNoteId) || notes[0],
    [notes, selectedNoteId],
  );

  useEffect(() => {
    if (!activeNote?.id || isPreview) return;
    try {
      localStorage.setItem(NOTES_WIDGET_ACTIVE_ID_KEY, activeNote.id);
    } catch {
      // ignore storage errors
    }
  }, [activeNote?.id, isPreview]);

  const [bodyDraft, setBodyDraft] = useState<string>(() =>
    htmlToPlainNoteText(activeNote?.content || ""),
  );

  const bodyTextareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (!activeNote) return;
    if (document.activeElement !== bodyTextareaRef.current) {
      setBodyDraft(htmlToPlainNoteText(activeNote.content || ""));
    }
  }, [activeNote?.id, activeNote?.content]);

  const commitNotePatch = (noteId: string, patch: Partial<NoteItem>) => {
    if (isPreview) return;
    if (notesCtx) {
      notesCtx.updateNote(noteId, patch);
      return;
    }
    const nextList = notes.map((item) =>
      item.id === noteId ? { ...item, ...patch, updatedAt: Date.now() } : item,
    );
    setStoredNotes(nextList);
    saveStoredNotes(nextList, true);
  };

  const handleBodyChange = (nextBody: string) => {
    setBodyDraft(nextBody);
    if (activeNote) {
      commitNotePatch(activeNote.id, { content: plainNoteTextToHtml(nextBody) });
    }
  };

  const handleCreateQuickNote = () => {
    if (isPreview) return;
    if (notesCtx) {
      const created = notesCtx.createNote("Quick Note", "<p></p>", "yellow");
      setSelectedNoteId(created.id);
      setBodyDraft("");
    } else {
      const created: NoteItem = {
        id: `note-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        title: "Quick Note",
        content: "<p></p>",
        colorId: "yellow",
        pinned: false,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };
      const nextList = [created, ...notes];
      setStoredNotes(nextList);
      saveStoredNotes(nextList, true);
      setSelectedNoteId(created.id);
      setBodyDraft("");
    }
    requestAnimationFrame(() => {
      bodyTextareaRef.current?.focus();
    });
  };

  const stopDrag = (e: React.SyntheticEvent) => {
    e.stopPropagation();
  };

  const isSmall = size === "small";
  const isLarge = size === "large";

  const containerSurfaceClass = compactDesktop
    ? "h-full flex flex-col rounded-[20px] overflow-hidden border-0 bg-transparent"
    : "liquid-glass-widget-frame rounded-[20px] overflow-hidden border-0 bg-white/20 dark:bg-[#1e222b]/20 backdrop-blur-[8px] shadow-[0_12px_32px_rgba(0,0,0,0.18),0_2px_8px_rgba(0,0,0,0.08)] dark:shadow-[0_14px_36px_rgba(0,0,0,0.45)] h-full flex flex-col relative transition-all";

  return (
    <div data-widget-size={size} data-notes-widget="true" className={containerSurfaceClass}>
      {/* Apple Notes Warm Yellow Top Band */}
      <div
        className={`${compactDesktop ? "rounded-t-[20px] h-[28px] px-2.5" : isSmall ? "rounded-t-[20px] h-[34px] px-3" : "rounded-t-[20px] h-[36px] px-3.5"} flex items-center justify-between gap-2 shrink-0`}
        style={{
          background: "linear-gradient(180deg, #FFD300 0%, #FFB800 100%)",
        }}
      >
        <div className="flex items-center gap-1.5 min-w-0">
          <Folder
            className="w-3.5 h-3.5 shrink-0"
            style={{
              color: "#ffffff",
              filter: "drop-shadow(0 1px 1px rgba(0,0,0,0.14))",
            }}
          />
          <span
            className={`${compactDesktop ? "text-[13px]" : "text-[14px]"} font-semibold truncate`}
            style={{
              color: "#ffffff",
              textShadow: "0 1px 1px rgba(0,0,0,0.14)",
            }}
          >
            Notes
          </span>
        </div>

        <div className="flex items-center gap-0.5 shrink-0">
          {!isPreview && (
            <button
              type="button"
              aria-label="New quick note"
              title="New quick note"
              onMouseDown={stopDrag}
              onPointerDown={stopDrag}
              onClick={handleCreateQuickNote}
              className="w-6 h-6 rounded-[6px] flex items-center justify-center hover:bg-black/10 transition-colors cursor-pointer border-none bg-transparent"
              style={{ color: "#ffffff" }}
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          )}
          {headerMenu && <div className="text-white">{headerMenu}</div>}
        </div>
      </div>

      {/* Perforated dotted line right under the yellow header */}
      <div className="mx-3 mt-1.5 border-b-[2px] border-dotted border-black/[0.13] dark:border-white/[0.16] shrink-0" />

      {/* Basic plain-text editor body */}
      <div
        className={`${compactDesktop ? "px-2.5 pt-1.5 pb-2 h-[112px]" : isLarge ? "px-3.5 pt-2.5 pb-3" : "px-3.5 pt-2 pb-3"} flex-1 min-h-0 flex flex-col`}
      >
        <textarea
          ref={bodyTextareaRef}
          aria-label="Quick note content"
          placeholder="Write a quick note..."
          value={bodyDraft}
          readOnly={isPreview}
          draggable={false}
          onMouseDown={stopDrag}
          onPointerDown={stopDrag}
          onDragStart={(e) => {
            e.preventDefault();
            e.stopPropagation();
          }}
          onChange={(e) => handleBodyChange(e.target.value)}
          className={`flex-1 min-h-0 w-full resize-none bg-transparent border-none outline-none ${
            compactDesktop
              ? "text-[12px] leading-relaxed"
              : isLarge
                ? "text-[15px] leading-relaxed"
                : "text-[14px] leading-relaxed"
          } text-[#1f2937] dark:text-white/90 placeholder:text-black/35 dark:placeholder:text-white/35 no-scrollbar`}
        />
      </div>
    </div>
  );
};
