import type { NoteItem } from "../context/NotesContext";
import { START_APPS } from "../data/startApps";
import { getUninstalledAppIds, isAppUninstalled } from "../services/appInstallStore";
import { DEFAULT_GALLERY_ITEMS, type GalleryMediaItem } from "../services/galleryStorage";
import type { Channel } from "../types";
import type { SodiumDragPayload } from "./sodiumDragData";
import {
  dispatchOpenInPhotos,
  dispatchOpenInSlateboard,
  getDefaultWorkspaceFileText,
  getFileExtension,
  isPhotosAssociatedFile,
  isSlateboardAssociatedFile,
} from "./fileAssociations";

export type StartSearchSuggestionCategory = "app" | "channel" | "file" | "image" | "folder";

export interface StartSearchSuggestionItem {
  id: string;
  category: StartSearchSuggestionCategory;
  title: string;
  subtitle: string;
  logo?: string;
  startAppId?: string;
  fileExt?: string;
  targetDirId?: string;
  targetRoute?: string;
  externalUrl?: string;
  dragPayload?: SodiumDragPayload;
  onSelect: () => void;
}

interface StoredExplorerEntry {
  id: string;
  parentId: string;
  name: string;
  kind: string;
  locationLabel?: string;
  thumbnailUrl?: string;
  mediaUrl?: string;
  fileExtension?: string;
  textContent?: string;
  mimeType?: string;
  sizeBytes?: number;
  targetDirId?: string;
  targetRoute?: string;
}

interface StoredHtmlDoc {
  id: string;
  name: string;
  content?: string;
}

const DEFAULT_HTML_DOCS: StoredHtmlDoc[] = [{ id: "doc-default-1", name: "index.html" }];

const DEFAULT_EXPLORER_FOLDERS: Array<{
  id: string;
  name: string;
  location: string;
  targetDirId: string;
}> = [
  { id: "dir-documents", name: "Documents", location: "This PC", targetDirId: "dir-documents" },
  { id: "dir-pictures", name: "Images", location: "This PC", targetDirId: "dir-pictures" },
  { id: "dir-downloads", name: "Downloads", location: "This PC", targetDirId: "dir-downloads" },
  { id: "dir-desktop", name: "Desktop", location: "This PC", targetDirId: "dir-desktop" },
  { id: "dir-videos", name: "Videos", location: "This PC", targetDirId: "dir-videos" },
  { id: "dir-music", name: "Music", location: "This PC", targetDirId: "dir-music" },
  {
    id: "sys-dl-school-project",
    name: "School project",
    location: "Downloads",
    targetDirId: "dir-sub-school",
  },
  {
    id: "sys-dl-inspiration",
    name: "Inspiration",
    location: "Downloads",
    targetDirId: "dir-sub-inspiration",
  },
];

const DEFAULT_WORKSPACE_FILES: Array<{
  id: string;
  name: string;
  location: string;
  targetDirId: string;
  ext: string;
}> = [
  {
    id: "sys-doc-ui-trends",
    name: "UI Trends 2026.docx",
    location: "Documents",
    targetDirId: "dir-documents",
    ext: "DOCX",
  },
  {
    id: "sys-doc-reports-july",
    name: "Reports July.xlsx",
    location: "Documents",
    targetDirId: "dir-documents",
    ext: "XLSX",
  },
  {
    id: "sys-doc-history-ux",
    name: "History of UX.pptx",
    location: "Documents",
    targetDirId: "dir-documents",
    ext: "PPTX",
  },
  {
    id: "sys-dl-travel-budget",
    name: "Travel budget.xlsx",
    location: "Downloads",
    targetDirId: "dir-downloads",
    ext: "XLSX",
  },
  {
    id: "sys-sub-school-notes",
    name: "Research Outline.txt",
    location: "School project",
    targetDirId: "dir-sub-school",
    ext: "TXT",
  },
  {
    id: "sys-desk-welcome",
    name: "Welcome to Build 27001.txt",
    location: "Desktop",
    targetDirId: "dir-desktop",
    ext: "TXT",
  },
];

const FALLBACK_CHANNELS: Array<{
  id: string;
  name: string;
  slug: string;
  category: string;
  logo?: string;
}> = [
  { id: "fallback-vtv1", name: "VTV1 HD", slug: "vtv1-hd", category: "National TV" },
  { id: "fallback-vtv3", name: "VTV3 HD", slug: "vtv3-hd", category: "Entertainment" },
];

function shuffleWithRng<T>(items: T[], rng: () => number): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j]!;
    arr[j] = tmp!;
  }
  return arr;
}

function readStoredJson<T>(key: string): T | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export interface BuildStartSearchSuggestionsParams {
  channels: Channel[];
  notes: NoteItem[];
  galleryItems: GalleryMediaItem[];
  developerMode?: boolean;
  uninstalledAppIds?: readonly string[];
  onLaunchRoute: (route: string, state?: Record<string, unknown>) => void;
  onSelectChannel: (channel: Channel) => void;
  onSelectNote: (noteId: string) => void;
  rng?: () => number;
}

export function buildAllExplorerFileAndFolderItems({
  notes = [],
  galleryItems = [],
  onLaunchRoute,
  onSelectNote,
}: Pick<
  BuildStartSearchSuggestionsParams,
  "notes" | "galleryItems" | "onLaunchRoute" | "onSelectNote"
>): {
  files: StartSearchSuggestionItem[];
  folders: StartSearchSuggestionItem[];
} {
  const customFs = readStoredJson<StoredExplorerEntry[]>("sparkle_file_explorer_v1") ?? [];
  const files: StartSearchSuggestionItem[] = [];

  for (const f of DEFAULT_WORKSPACE_FILES) {
    const extLower = f.ext.toLowerCase();
    const isDocFile = isSlateboardAssociatedFile(f.name, extLower);
    files.push({
      id: `explorer-file-${f.id}`,
      category: "file",
      title: f.name,
      subtitle: `File · ${f.ext} · ${isDocFile ? "Slateboard" : f.location}`,
      fileExt: f.ext,
      targetDirId: f.targetDirId,
      targetRoute: isDocFile ? "/notepad" : "/file-explorer",
      dragPayload: {
        kind: "file",
        name: f.name,
        explorerEntryId: f.id,
        parentId: f.targetDirId,
        fileExtension: extLower,
        targetRoute: isDocFile ? "/notepad" : "/file-explorer",
      },
      onSelect: () => {
        if (isDocFile) {
          dispatchOpenInSlateboard({
            id: f.id,
            parentId: f.targetDirId,
            name: f.name,
            textContent: getDefaultWorkspaceFileText(f.id),
            fileExtension: extLower,
          });
          onLaunchRoute("/notepad");
          return;
        }
        window.dispatchEvent(
          new CustomEvent("sodium:open-explorer-dir", {
            detail: { targetDirId: f.targetDirId },
          }),
        );
        onLaunchRoute("/file-explorer", { targetDirId: f.targetDirId });
      },
    });
  }

  for (const entry of customFs) {
    if (
      entry.kind === "folder" ||
      entry.kind === "drive" ||
      entry.kind === "app" ||
      entry.kind === "image"
    ) {
      continue;
    }
    const extLower = getFileExtension(entry.name, entry.fileExtension);
    const ext = extLower ? extLower.toUpperCase() : "FILE";
    const targetDir = entry.parentId || "dir-documents";
    const isDocFile = isSlateboardAssociatedFile(entry.name, extLower);
    const isImageFile = isPhotosAssociatedFile(entry.name, extLower);
    files.push({
      id: `explorer-file-fs-${entry.id}`,
      category: "file",
      title: entry.name,
      subtitle: `File · ${ext} · ${isDocFile ? "Slateboard" : isImageFile ? "Photos" : entry.locationLabel || "Flow Explorer"}`,
      fileExt: ext,
      targetDirId: targetDir,
      targetRoute: isDocFile
        ? "/notepad"
        : isImageFile
          ? "/photos"
          : entry.targetRoute || "/file-explorer",
      dragPayload: {
        kind: "file",
        name: entry.name,
        explorerEntryId: entry.id,
        parentId: targetDir,
        fileExtension: extLower || undefined,
        targetRoute: isDocFile
          ? "/notepad"
          : isImageFile
            ? "/photos"
            : entry.targetRoute || "/file-explorer",
      },
      onSelect: () => {
        if (isDocFile) {
          dispatchOpenInSlateboard({
            id: entry.id,
            parentId: targetDir,
            name: entry.name,
            textContent: entry.textContent ?? "",
            fileExtension: extLower || "txt",
          });
          onLaunchRoute("/notepad");
          return;
        }
        if (isImageFile) {
          const url = entry.mediaUrl || entry.thumbnailUrl || "";
          dispatchOpenInPhotos({
            id: entry.id,
            title: entry.name,
            url,
            thumbnailUrl: entry.thumbnailUrl || url || undefined,
            mimeType: entry.mimeType,
            sizeBytes: entry.sizeBytes,
          });
          onLaunchRoute("/photos");
          return;
        }
        if (entry.targetRoute && entry.targetRoute !== "/file-explorer") {
          onLaunchRoute(entry.targetRoute);
          return;
        }
        window.dispatchEvent(
          new CustomEvent("sodium:open-explorer-dir", {
            detail: { targetDirId: targetDir },
          }),
        );
        onLaunchRoute("/file-explorer", { targetDirId: targetDir });
      },
    });
  }

  const storedHtmlDocs = readStoredJson<StoredHtmlDoc[]>("sparkle_html_writer_files_v1");
  const htmlPool = storedHtmlDocs && storedHtmlDocs.length > 0 ? storedHtmlDocs : DEFAULT_HTML_DOCS;
  for (const doc of htmlPool) {
    files.push({
      id: `explorer-file-html-${doc.id}`,
      category: "file",
      title: doc.name,
      subtitle: "File · HTML · HTML Writer",
      fileExt: "HTML",
      targetRoute: "/html-writer",
      dragPayload: {
        kind: "file",
        name: doc.name,
        fileKind: "code",
        fileExtension: "html",
        linkedSource: "html-writer",
        linkedId: doc.id,
        targetRoute: "/html-writer",
      },
      onSelect: () => onLaunchRoute("/html-writer"),
    });
  }

  for (const note of notes) {
    const title = note.title?.trim() || "Untitled note";
    files.push({
      id: `explorer-file-note-${note.id}`,
      category: "file",
      title: `${title}.note`,
      subtitle: "File · Notes",
      fileExt: "NOTE",
      targetRoute: "/notes",
      dragPayload: {
        kind: "note",
        noteId: note.id,
        title,
        colorId: note.colorId,
      },
      onSelect: () => {
        onSelectNote(note.id);
        onLaunchRoute("/notes");
      },
    });
  }

  const effectiveGallery = galleryItems.length > 0 ? galleryItems : DEFAULT_GALLERY_ITEMS;
  for (const media of effectiveGallery) {
    if (media.type !== "image") continue;
    const thumb = media.thumbnailUrl || media.url;
    if (!thumb) continue;
    files.push({
      id: `explorer-image-${media.id}`,
      category: "image",
      title: media.title,
      subtitle: "Image · Photos",
      logo: thumb,
      targetRoute: "/photos",
      dragPayload: {
        kind: "file",
        name: media.title,
        fileKind: "image",
        mediaUrl: media.url,
        thumbnailUrl: thumb,
        linkedSource: "gallery",
        linkedId: media.id,
        targetRoute: "/photos",
      },
      onSelect: () => {
        dispatchOpenInPhotos({
          id: media.id,
          title: media.title,
          url: media.url,
          thumbnailUrl: thumb,
          mimeType: media.mimeType,
          sizeBytes: media.size,
          dimensions: media.dimensions,
          description: media.description,
        });
        onLaunchRoute("/photos");
      },
    });
  }

  const folders: StartSearchSuggestionItem[] = [];
  for (const folder of DEFAULT_EXPLORER_FOLDERS) {
    folders.push({
      id: `explorer-folder-${folder.id}`,
      category: "folder",
      title: folder.name,
      subtitle: `Folder · ${folder.location}`,
      targetDirId: folder.targetDirId,
      targetRoute: "/file-explorer",
      dragPayload: {
        kind: "folder",
        name: folder.name,
        targetDirId: folder.targetDirId,
        explorerEntryId: folder.id,
      },
      onSelect: () => {
        window.dispatchEvent(
          new CustomEvent("sodium:open-explorer-dir", {
            detail: { targetDirId: folder.targetDirId },
          }),
        );
        onLaunchRoute("/file-explorer", { targetDirId: folder.targetDirId });
      },
    });
  }

  for (const entry of customFs) {
    if (entry.kind !== "folder") continue;
    const targetDir = entry.targetDirId || entry.id;
    folders.push({
      id: `explorer-folder-fs-${entry.id}`,
      category: "folder",
      title: entry.name,
      subtitle: `Folder · ${entry.locationLabel || "Flow Explorer"}`,
      targetDirId: targetDir,
      targetRoute: "/file-explorer",
      dragPayload: {
        kind: "folder",
        name: entry.name,
        targetDirId: targetDir,
        explorerEntryId: entry.id,
      },
      onSelect: () => {
        window.dispatchEvent(
          new CustomEvent("sodium:open-explorer-dir", {
            detail: { targetDirId: targetDir },
          }),
        );
        onLaunchRoute("/file-explorer", { targetDirId: targetDir });
      },
    });
  }

  return { files, folders };
}

export function buildStartSearchSuggestions({
  channels = [],
  notes = [],
  galleryItems = [],
  developerMode = false,
  uninstalledAppIds,
  onLaunchRoute,
  onSelectChannel,
  onSelectNote,
  rng = Math.random,
}: BuildStartSearchSuggestionsParams): StartSearchSuggestionItem[] {
  // 1. Pick 2 random apps
  const effectiveUninstalled = uninstalledAppIds ?? getUninstalledAppIds();
  const appPool = START_APPS.filter(
    (a) =>
      !a.legacyHidden &&
      (!a.devOnly || developerMode) &&
      !isAppUninstalled(a.id, effectiveUninstalled),
  );
  const pickedApps: StartSearchSuggestionItem[] = shuffleWithRng(appPool, rng)
    .slice(0, 2)
    .map((app) => {
      const displayLabel = app.label;
      return {
        id: `suggest-app-${app.id}`,
        category: "app",
        title: displayLabel,
        subtitle: "App",
        startAppId: app.id,
        targetRoute: app.route,
        externalUrl: app.externalUrl,
        dragPayload: {
          kind: "app",
          appId: app.id,
          label: displayLabel,
          route: app.route || "/home",
          externalUrl: app.externalUrl,
        },
        onSelect: () => {
          if (app.externalUrl) {
            window.open(app.externalUrl, "_blank");
            return;
          }
          onLaunchRoute(app.route || "/");
        },
      };
    });

  // 2. Pick 2 random channels
  const channelsWithLogo = channels.filter((c) => Boolean(c.logo));
  const channelPool = channelsWithLogo.length >= 2 ? channelsWithLogo : channels;
  const pickedChannelItems: StartSearchSuggestionItem[] = shuffleWithRng(channelPool, rng)
    .slice(0, 2)
    .map((ch) => ({
      id: `suggest-channel-${ch.id}`,
      category: "channel",
      title: ch.name,
      subtitle: ch.category ? `Channel · ${ch.category}` : "Channel · Live TV",
      logo: ch.logo,
      targetRoute: `/live-tv?channel=${ch.slug}`,
      dragPayload: {
        kind: "channel",
        channelId: ch.id,
        slug: ch.slug,
        name: ch.name,
        logo: ch.logo,
        category: ch.category,
      },
      onSelect: () => {
        onSelectChannel(ch);
        onLaunchRoute(`/live-tv?channel=${ch.slug}`);
      },
    }));

  if (pickedChannelItems.length < 2) {
    for (const fb of FALLBACK_CHANNELS) {
      if (pickedChannelItems.length >= 2) break;
      if (pickedChannelItems.some((item) => item.title.toLowerCase() === fb.name.toLowerCase())) {
        continue;
      }
      pickedChannelItems.push({
        id: `suggest-channel-${fb.id}`,
        category: "channel",
        title: fb.name,
        subtitle: `Channel · ${fb.category}`,
        targetRoute: `/live-tv?channel=${fb.slug}`,
        onSelect: () => {
          onLaunchRoute(`/live-tv?channel=${fb.slug}`);
        },
      });
    }
  }

  const customFs = readStoredJson<StoredExplorerEntry[]>("sparkle_file_explorer_v1") ?? [];

  // 3. Pick 1 random file
  const filePool: StartSearchSuggestionItem[] = [];

  for (const f of DEFAULT_WORKSPACE_FILES) {
    const extLower = f.ext.toLowerCase();
    const isDocFile = isSlateboardAssociatedFile(f.name, extLower);
    filePool.push({
      id: `suggest-file-${f.id}`,
      category: "file",
      title: f.name,
      subtitle: `File · ${f.ext} · ${isDocFile ? "Slateboard" : f.location}`,
      fileExt: f.ext,
      targetDirId: f.targetDirId,
      targetRoute: isDocFile ? "/notepad" : "/file-explorer",
      dragPayload: {
        kind: "file",
        name: f.name,
        explorerEntryId: f.id,
        parentId: f.targetDirId,
        fileExtension: extLower,
        targetRoute: isDocFile ? "/notepad" : "/file-explorer",
      },
      onSelect: () => {
        if (isDocFile) {
          dispatchOpenInSlateboard({
            id: f.id,
            parentId: f.targetDirId,
            name: f.name,
            textContent: getDefaultWorkspaceFileText(f.id),
            fileExtension: extLower,
          });
          onLaunchRoute("/notepad");
          return;
        }
        window.dispatchEvent(
          new CustomEvent("sodium:open-explorer-dir", {
            detail: { targetDirId: f.targetDirId },
          }),
        );
        onLaunchRoute("/file-explorer", { targetDirId: f.targetDirId });
      },
    });
  }

  for (const entry of customFs) {
    if (
      entry.kind === "folder" ||
      entry.kind === "drive" ||
      entry.kind === "app" ||
      entry.kind === "image"
    ) {
      continue;
    }
    const extLower = getFileExtension(entry.name, entry.fileExtension);
    const ext = extLower ? extLower.toUpperCase() : "FILE";
    const targetDir = entry.parentId || "dir-documents";
    const isDocFile = isSlateboardAssociatedFile(entry.name, extLower);
    const isImageFile = isPhotosAssociatedFile(entry.name, extLower);
    filePool.push({
      id: `suggest-file-fs-${entry.id}`,
      category: "file",
      title: entry.name,
      subtitle: `File · ${ext} · ${isDocFile ? "Slateboard" : isImageFile ? "Photos" : entry.locationLabel || "Flow Explorer"}`,
      fileExt: ext,
      targetDirId: targetDir,
      targetRoute: isDocFile
        ? "/notepad"
        : isImageFile
          ? "/photos"
          : entry.targetRoute || "/file-explorer",
      dragPayload: {
        kind: "file",
        name: entry.name,
        explorerEntryId: entry.id,
        parentId: targetDir,
        fileExtension: extLower || undefined,
        targetRoute: isDocFile
          ? "/notepad"
          : isImageFile
            ? "/photos"
            : entry.targetRoute || "/file-explorer",
      },
      onSelect: () => {
        if (isDocFile) {
          dispatchOpenInSlateboard({
            id: entry.id,
            parentId: targetDir,
            name: entry.name,
            textContent: entry.textContent ?? "",
            fileExtension: extLower || "txt",
          });
          onLaunchRoute("/notepad");
          return;
        }
        if (isImageFile) {
          const url = entry.mediaUrl || entry.thumbnailUrl || "";
          dispatchOpenInPhotos({
            id: entry.id,
            title: entry.name,
            url,
            thumbnailUrl: entry.thumbnailUrl || url || undefined,
            mimeType: entry.mimeType,
            sizeBytes: entry.sizeBytes,
          });
          onLaunchRoute("/photos");
          return;
        }
        if (entry.targetRoute && entry.targetRoute !== "/file-explorer") {
          onLaunchRoute(entry.targetRoute);
          return;
        }
        window.dispatchEvent(
          new CustomEvent("sodium:open-explorer-dir", {
            detail: { targetDirId: targetDir },
          }),
        );
        onLaunchRoute("/file-explorer", { targetDirId: targetDir });
      },
    });
  }

  const storedHtmlDocs = readStoredJson<StoredHtmlDoc[]>("sparkle_html_writer_files_v1");
  const htmlPool = storedHtmlDocs && storedHtmlDocs.length > 0 ? storedHtmlDocs : DEFAULT_HTML_DOCS;
  for (const doc of htmlPool) {
    filePool.push({
      id: `suggest-file-html-${doc.id}`,
      category: "file",
      title: doc.name,
      subtitle: "File · HTML · HTML Writer",
      fileExt: "HTML",
      targetRoute: "/html-writer",
      dragPayload: {
        kind: "file",
        name: doc.name,
        fileKind: "code",
        fileExtension: "html",
        linkedSource: "html-writer",
        linkedId: doc.id,
        targetRoute: "/html-writer",
      },
      onSelect: () => onLaunchRoute("/html-writer"),
    });
  }

  for (const note of notes) {
    const title = note.title?.trim() || "Untitled note";
    filePool.push({
      id: `suggest-file-note-${note.id}`,
      category: "file",
      title: `${title}.note`,
      subtitle: "File · Notes",
      fileExt: "NOTE",
      targetRoute: "/notes",
      dragPayload: {
        kind: "note",
        noteId: note.id,
        title,
        colorId: note.colorId,
      },
      onSelect: () => {
        onSelectNote(note.id);
        onLaunchRoute("/notes");
      },
    });
  }

  const pickedFile = shuffleWithRng(filePool, rng)[0];

  // 4. Pick 1 random image
  const imagePool: StartSearchSuggestionItem[] = [];
  const effectiveGallery = galleryItems.length > 0 ? galleryItems : DEFAULT_GALLERY_ITEMS;
  for (const media of effectiveGallery) {
    if (media.type !== "image") continue;
    const thumb = media.thumbnailUrl || media.url;
    if (!thumb) continue;
    imagePool.push({
      id: `suggest-image-${media.id}`,
      category: "image",
      title: media.title,
      subtitle: "Image · Photos",
      logo: thumb,
      targetRoute: "/photos",
      dragPayload: {
        kind: "file",
        name: media.title,
        fileKind: "image",
        mediaUrl: media.url,
        thumbnailUrl: thumb,
        linkedSource: "gallery",
        linkedId: media.id,
        targetRoute: "/photos",
      },
      onSelect: () => {
        dispatchOpenInPhotos({
          id: media.id,
          title: media.title,
          url: media.url,
          thumbnailUrl: thumb,
          mimeType: media.mimeType,
          sizeBytes: media.size,
          dimensions: media.dimensions,
          description: media.description,
        });
        onLaunchRoute("/photos");
      },
    });
  }

  for (const entry of customFs) {
    if (entry.kind !== "image") continue;
    const thumb = entry.thumbnailUrl || entry.mediaUrl;
    if (!thumb) continue;
    imagePool.push({
      id: `suggest-image-fs-${entry.id}`,
      category: "image",
      title: entry.name,
      subtitle: `Image · ${entry.locationLabel || "Flow Explorer"}`,
      logo: thumb,
      targetDirId: entry.parentId,
      targetRoute: "/photos",
      dragPayload: {
        kind: "file",
        name: entry.name,
        explorerEntryId: entry.id,
        parentId: entry.parentId,
        fileKind: "image",
        mediaUrl: entry.mediaUrl || thumb,
        thumbnailUrl: thumb,
        targetRoute: "/photos",
      },
      onSelect: () => {
        dispatchOpenInPhotos({
          id: entry.id,
          title: entry.name,
          url: entry.mediaUrl || thumb,
          thumbnailUrl: thumb,
          mimeType: entry.mimeType,
          sizeBytes: entry.sizeBytes,
        });
        onLaunchRoute("/photos");
      },
    });
  }

  const pickedImage = shuffleWithRng(imagePool, rng)[0];

  // 5. Pick 1 random folder
  const folderPool: StartSearchSuggestionItem[] = [];

  for (const folder of DEFAULT_EXPLORER_FOLDERS) {
    folderPool.push({
      id: `suggest-folder-${folder.id}`,
      category: "folder",
      title: folder.name,
      subtitle: `Folder · ${folder.location}`,
      targetDirId: folder.targetDirId,
      targetRoute: "/file-explorer",
      dragPayload: {
        kind: "folder",
        name: folder.name,
        targetDirId: folder.targetDirId,
        explorerEntryId: folder.id,
      },
      onSelect: () => {
        window.dispatchEvent(
          new CustomEvent("sodium:open-explorer-dir", {
            detail: { targetDirId: folder.targetDirId },
          }),
        );
        onLaunchRoute("/file-explorer", { targetDirId: folder.targetDirId });
      },
    });
  }

  for (const entry of customFs) {
    if (entry.kind !== "folder") continue;
    const targetDir = entry.targetDirId || entry.id;
    folderPool.push({
      id: `suggest-folder-fs-${entry.id}`,
      category: "folder",
      title: entry.name,
      subtitle: `Folder · ${entry.locationLabel || "Flow Explorer"}`,
      targetDirId: targetDir,
      targetRoute: "/file-explorer",
      dragPayload: {
        kind: "folder",
        name: entry.name,
        targetDirId: targetDir,
        explorerEntryId: entry.id,
      },
      onSelect: () => {
        window.dispatchEvent(
          new CustomEvent("sodium:open-explorer-dir", {
            detail: { targetDirId: targetDir },
          }),
        );
        onLaunchRoute("/file-explorer", { targetDirId: targetDir });
      },
    });
  }

  const pickedFolder = shuffleWithRng(folderPool, rng)[0];

  const combined = [
    ...pickedApps,
    ...pickedChannelItems,
    ...(pickedFile ? [pickedFile] : []),
    ...(pickedImage ? [pickedImage] : []),
    ...(pickedFolder ? [pickedFolder] : []),
  ];

  return shuffleWithRng(combined, rng);
}
