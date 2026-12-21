import React, { useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { getTabSlideMotionProps } from "../utils/tabSlideTransition";
import {
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Clock,
  Cloud,
  Columns2,
  Copy,
  Download,
  ExternalLink,
  Eye,
  FolderPlus,
  HardDrive,
  Info,
  LayoutGrid,
  List,
  Monitor,
  MoreHorizontal,
  PanelLeft,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  SearchSparkle,
  Share2,
  Tag,
  Trash2,
  Users,
  X,
} from "@/sparkle/components/FluentRegularIcons";
import { WindowTitleBarPortalContext } from "../components/WindowFrame";
import { getWindowFrameSurfaceStyle } from "../components/WindowAppSidebar";
import { WindowsContextMenu, type WindowsContextMenuItem } from "../components/WindowsContextMenu";
import {
  flyoutPanelClassName,
  flyoutPanelStyle,
  getContextMenuMotionProps,
} from "../components/FlyoutDropdown";
import { START_APPS } from "../data/startApps";
import { START_APP_ICONS } from "../components/StartAppIcons";
import { useSettings } from "../hooks/useSettings";
import { useRubberBandBounce } from "../hooks/useRubberBandBounce";
import { showAppToast } from "../utils/toast";
import {
  dispatchOpenInPhotos,
  dispatchOpenInSlateboard,
  getFileExtension,
  isPhotosAssociatedFile,
  isSlateboardAssociatedFile,
} from "../utils/fileAssociations";
import {
  createDesktopFolder,
  DESKTOP_ICONS_UPDATED_EVENT,
  emptyRecycleTrash,
  findNearestFreeGridCell,
  getGridBounds,
  gridCellToPixel,
  loadAutoArrange,
  loadDesktopIcons,
  loadRecycleTrash,
  moveDesktopIconToTrash,
  permanentlyDeleteTrashItem,
  RECYCLE_TRASH_UPDATED_EVENT,
  renameDesktopIcon,
  restoreAllRecycleTrash,
  restoreFromRecycleTrash,
  saveDesktopIcons,
  type DesktopIconItem,
  type RecycleTrashItem,
} from "../services/desktopStore";
import {
  FOLDER_COLOR_PRESETS,
  resolveFolderPalette,
  setFolderColor,
  useFolderColors,
  type FolderColorId,
} from "../utils/folderColors";

interface FlowerExplorerProps {
  navigate?: (route: string, state?: unknown) => void;
  routeState?: { targetDirId?: string } | Record<string, unknown> | null;
}

type FlowerViewMode = "icons" | "list" | "columns" | "gallery";
type FlowerSortField = "name" | "modifiedAt" | "sizeBytes" | "kind";
type FlowerSortOrder = "asc" | "desc";
type FlowerTagId = "red" | "orange" | "yellow" | "green" | "blue";

type FlowerItemKind =
  | "folder"
  | "drive"
  | "image"
  | "video"
  | "audio"
  | "document"
  | "word"
  | "excel"
  | "ppt"
  | "pdf"
  | "html"
  | "note"
  | "text"
  | "code"
  | "archive"
  | "file"
  | "app";

interface FlowerEntry {
  id: string;
  parentId: string;
  name: string;
  kind: FlowerItemKind;
  sizeBytes?: number;
  modifiedAt: number;
  locationLabel: string;
  pathLabel: string;
  thumbnailUrl?: string;
  mediaUrl?: string;
  mimeType?: string;
  fileExtension?: string;
  dimensions?: { width: number; height: number };
  textContent?: string;
  targetRoute?: string;
  targetDirId?: string;
  linkedSource?:
    "custom" | "gallery" | "notes" | "html-writer" | "notepad" | "system" | "flower" | "desktop";
  appId?: string;
  desktopIconId?: string;
  desktopIconKind?: DesktopIconItem["kind"];
  previewPreset?:
    | "cat-poster"
    | "all-bodies"
    | "block-party"
    | "briefing"
    | "cat-fundraiser"
    | "ceramic-peaks"
    | "close-view"
    | "eclipse"
    | "editing-checklist"
    | "exhibition"
    | "food-choices"
    | "floor-plan"
    | "furniture"
    | "hello-friend"
    | "inspiration"
    | "korean-diner"
    | "mexican-textile"
    | "mountain"
    | "picnic"
    | "sensory-reset"
    | "stitch-knitting"
    | "zip-clean";
}

interface FlowerDirectoryMeta {
  id: string;
  name: string;
  subtitle?: string;
  parentId: string | null;
  pathSegments: { id: string; label: string }[];
}

const CUSTOM_FS_STORAGE_KEY = "sparkle_file_explorer_v1";
const FLOWER_TAGS_STORAGE_KEY = "flower_explorer_tags_v1";
const FLOWER_VIEW_STORAGE_KEY = "flower_explorer_view_v1";

const FLOWER_TAGS: readonly {
  id: FlowerTagId;
  label: string;
  color: string;
  folderColor: FolderColorId;
}[] = [
  { id: "red", label: "Red", color: "#ff3b30", folderColor: "red" },
  { id: "orange", label: "Orange", color: "#ff9500", folderColor: "orange" },
  { id: "yellow", label: "Yellow", color: "#ffcc00", folderColor: "yellow" },
  { id: "green", label: "Green", color: "#34c759", folderColor: "green" },
  { id: "blue", label: "Blue", color: "#007aff", folderColor: "blue" },
];

const TAG_META_MAP: Record<
  FlowerTagId,
  { label: string; color: string; folderColor: FolderColorId }
> = {
  red: { label: "Red", color: "#ff3b30", folderColor: "red" },
  orange: { label: "Orange", color: "#ff9500", folderColor: "orange" },
  yellow: { label: "Yellow", color: "#ffcc00", folderColor: "yellow" },
  green: { label: "Green", color: "#34c759", folderColor: "green" },
  blue: { label: "Blue", color: "#007aff", folderColor: "blue" },
};

const FLOWER_DIRECTORIES: Record<string, FlowerDirectoryMeta> = {
  "dir-recents": {
    id: "dir-recents",
    name: "Recents",
    parentId: null,
    pathSegments: [{ id: "dir-recents", label: "Recents" }],
  },
  "dir-shared": {
    id: "dir-shared",
    name: "Shared",
    subtitle: "iCloud & Local",
    parentId: null,
    pathSegments: [{ id: "dir-shared", label: "Shared" }],
  },
  "dir-applications": {
    id: "dir-applications",
    name: "Applications",
    subtitle: "Local",
    parentId: null,
    pathSegments: [
      { id: "dir-this-pc", label: "Sodium" },
      { id: "dir-applications", label: "Applications" },
    ],
  },
  "dir-desktop": {
    id: "dir-desktop",
    name: "Desktop",
    subtitle: "Local",
    parentId: "dir-this-pc",
    pathSegments: [
      { id: "dir-this-pc", label: "Sodium" },
      { id: "dir-desktop", label: "Desktop" },
    ],
  },
  "dir-documents": {
    id: "dir-documents",
    name: "Documents",
    subtitle: "Local",
    parentId: "dir-this-pc",
    pathSegments: [
      { id: "dir-this-pc", label: "Sodium" },
      { id: "dir-documents", label: "Documents" },
    ],
  },
  "dir-downloads": {
    id: "dir-downloads",
    name: "Downloads",
    subtitle: "Local",
    parentId: "dir-this-pc",
    pathSegments: [
      { id: "dir-this-pc", label: "Sodium" },
      { id: "dir-downloads", label: "Downloads" },
    ],
  },
  "dir-pictures": {
    id: "dir-pictures",
    name: "Pictures",
    subtitle: "Local",
    parentId: "dir-this-pc",
    pathSegments: [
      { id: "dir-this-pc", label: "Sodium" },
      { id: "dir-pictures", label: "Pictures" },
    ],
  },
  "dir-cloud": {
    id: "dir-cloud",
    name: "Sodium Drive",
    subtitle: "Cloud",
    parentId: null,
    pathSegments: [{ id: "dir-cloud", label: "Sodium Drive" }],
  },
  "dir-airdrop": {
    id: "dir-airdrop",
    name: "AirDrop",
    subtitle: "Nearby",
    parentId: null,
    pathSegments: [{ id: "dir-airdrop", label: "AirDrop" }],
  },
  "dir-this-pc": {
    id: "dir-this-pc",
    name: "Local Disk",
    subtitle: "Sodium",
    parentId: null,
    pathSegments: [{ id: "dir-this-pc", label: "Sodium" }],
  },
  "dir-recycle-trash": {
    id: "dir-recycle-trash",
    name: "Trash",
    parentId: null,
    pathSegments: [{ id: "dir-recycle-trash", label: "Trash" }],
  },
  "dir-sub-school": {
    id: "dir-sub-school",
    name: "School project",
    subtitle: "Downloads",
    parentId: "dir-downloads",
    pathSegments: [
      { id: "dir-this-pc", label: "Sodium" },
      { id: "dir-downloads", label: "Downloads" },
      { id: "dir-sub-school", label: "School project" },
    ],
  },
  "dir-sub-inspiration": {
    id: "dir-sub-inspiration",
    name: "Inspiration",
    subtitle: "Downloads",
    parentId: "dir-downloads",
    pathSegments: [
      { id: "dir-this-pc", label: "Sodium" },
      { id: "dir-downloads", label: "Downloads" },
      { id: "dir-sub-inspiration", label: "Inspiration" },
    ],
  },
  "dir-sub-docs-nested": {
    id: "dir-sub-docs-nested",
    name: "Documents",
    subtitle: "Archive",
    parentId: "dir-documents",
    pathSegments: [
      { id: "dir-this-pc", label: "Sodium" },
      { id: "dir-documents", label: "Documents" },
      { id: "dir-sub-docs-nested", label: "Documents" },
    ],
  },
};

const BASE_TIME = new Date("2026-11-04T15:12:00").getTime();

const DEFAULT_TAGS: Record<string, FlowerTagId[]> = {};

const SEEDED_FLOWER_ENTRIES: FlowerEntry[] = [
  // Rich macOS-style Documents items (matching reference screenshot)
  {
    id: "flw-doc-adopt-cat",
    parentId: "dir-documents",
    name: "Adopt a Cat Poster.jpg",
    kind: "image",
    sizeBytes: 2480000,
    modifiedAt: BASE_TIME - 1000 * 60 * 12,
    locationLabel: "Documents",
    pathLabel: "Documents/Adopt a Cat Poster.jpg",
    previewPreset: "cat-poster",
    dimensions: { width: 2400, height: 1800 },
    linkedSource: "flower",
  },
  {
    id: "flw-doc-all-bodies",
    parentId: "dir-documents",
    name: "All Bodies All Abilities.docx",
    kind: "word",
    sizeBytes: 842000,
    modifiedAt: BASE_TIME - 1000 * 60 * 28,
    locationLabel: "Documents",
    pathLabel: "Documents/All Bodies All Abilities.docx",
    previewPreset: "all-bodies",
    textContent:
      "All Bodies All Abilities — Community Showcase\n\nProgram Overview:\n- Accessible wayfinding and large-print flyers\n- Interactive studio workshops\n- Partner showcase schedule and venue details.",
    linkedSource: "flower",
  },
  {
    id: "flw-doc-block-party",
    parentId: "dir-documents",
    name: "Block Party.pdf",
    kind: "pdf",
    sizeBytes: 3120000,
    modifiedAt: BASE_TIME - 1000 * 60 * 52,
    locationLabel: "Documents",
    pathLabel: "Documents/Block Party.pdf",
    previewPreset: "block-party",
    textContent:
      "Block Party Site Plan\n\nMain Stage: North Plaza\nFood Vendors: East Walkway\nFirst Aid & Water Station: Central Courtyard",
    linkedSource: "flower",
  },
  {
    id: "flw-doc-briefing",
    parentId: "dir-documents",
    name: "Briefing.pdf",
    kind: "pdf",
    sizeBytes: 1680000,
    modifiedAt: BASE_TIME - 1000 * 60 * 95,
    locationLabel: "Documents",
    pathLabel: "Documents/Briefing.pdf",
    previewPreset: "briefing",
    textContent: "Natural phenomena made accessible to all — Annual field briefing deck.",
    linkedSource: "flower",
  },
  {
    id: "flw-doc-cat-fundraiser",
    parentId: "dir-documents",
    name: "Cat Adoption Poster.png",
    kind: "image",
    sizeBytes: 1940000,
    modifiedAt: BASE_TIME - 1000 * 60 * 140,
    locationLabel: "Documents",
    pathLabel: "Documents/Cat Adoption Poster.png",
    previewPreset: "cat-fundraiser",
    dimensions: { width: 1920, height: 1440 },
    linkedSource: "flower",
  },
  {
    id: "flw-doc-ceramic-peaks",
    parentId: "dir-documents",
    name: "Ceramic Peaks Press Kit.pdf",
    kind: "pdf",
    sizeBytes: 5400000,
    modifiedAt: BASE_TIME - 1000 * 60 * 185,
    locationLabel: "Documents",
    pathLabel: "Documents/Ceramic Peaks Press Kit.pdf",
    previewPreset: "ceramic-peaks",
    textContent: "Ceramic Peaks Studio — Press Kit, photography credits, and exhibition dates.",
    linkedSource: "flower",
  },
  {
    id: "flw-doc-close-view",
    parentId: "dir-documents",
    name: "Close View.jpeg",
    kind: "image",
    sizeBytes: 3820000,
    modifiedAt: BASE_TIME - 1000 * 60 * 260,
    locationLabel: "Documents",
    pathLabel: "Documents/Close View.jpeg",
    previewPreset: "close-view",
    dimensions: { width: 3024, height: 4032 },
    linkedSource: "flower",
  },
  {
    id: "flw-doc-eclipse",
    parentId: "dir-documents",
    name: "DIY Eclipse Viewer.pdf",
    kind: "pdf",
    sizeBytes: 1120000,
    modifiedAt: BASE_TIME - 1000 * 60 * 310,
    locationLabel: "Documents",
    pathLabel: "Documents/DIY Eclipse Viewer.pdf",
    previewPreset: "eclipse",
    textContent: "Solar Eclipse Field Trip — Safe pinhole viewer assembly guide.",
    linkedSource: "flower",
  },
  {
    id: "flw-doc-nested-folder",
    parentId: "dir-documents",
    name: "Documents",
    kind: "folder",
    modifiedAt: BASE_TIME - 1000 * 60 * 390,
    locationLabel: "Documents",
    pathLabel: "Documents/Documents",
    targetDirId: "dir-sub-docs-nested",
    linkedSource: "flower",
  },
  {
    id: "flw-doc-editing-checklist",
    parentId: "dir-documents",
    name: "Editing Checklist.pdf",
    kind: "pdf",
    sizeBytes: 420000,
    modifiedAt: BASE_TIME - 1000 * 60 * 440,
    locationLabel: "Documents",
    pathLabel: "Documents/Editing Checklist.pdf",
    previewPreset: "editing-checklist",
    textContent:
      "Pre-Production Editing Checklist\n[x] Color grade verified\n[x] Typography kerning pass\n[ ] Final export checksum",
    linkedSource: "flower",
  },
  {
    id: "flw-doc-exhibition",
    parentId: "dir-documents",
    name: "Exhibition Program.pdf",
    kind: "pdf",
    sizeBytes: 2150000,
    modifiedAt: BASE_TIME - 1000 * 60 * 510,
    locationLabel: "Documents",
    pathLabel: "Documents/Exhibition Program.pdf",
    previewPreset: "exhibition",
    textContent: "Gallery Exhibition Program — Floor map, artist bios, and keynote schedule.",
    linkedSource: "flower",
  },
  {
    id: "flw-doc-food-choices",
    parentId: "dir-documents",
    name: "Food choices.jpeg",
    kind: "image",
    sizeBytes: 2920000,
    modifiedAt: BASE_TIME - 1000 * 60 * 590,
    locationLabel: "Documents",
    pathLabel: "Documents/Food choices.jpeg",
    previewPreset: "food-choices",
    dimensions: { width: 2560, height: 1700 },
    linkedSource: "flower",
  },
  {
    id: "flw-doc-floor-plan",
    parentId: "dir-documents",
    name: "Full Floor Plan.pdf",
    kind: "pdf",
    sizeBytes: 4680000,
    modifiedAt: BASE_TIME - 1000 * 60 * 720,
    locationLabel: "Documents",
    pathLabel: "Documents/Full Floor Plan.pdf",
    previewPreset: "floor-plan",
    textContent: "Studio Ground Floor Plan — Scale 1:100 architectural layout.",
    linkedSource: "flower",
  },
  {
    id: "flw-doc-furniture",
    parentId: "dir-documents",
    name: "Furniture Collection Proposal.pdf",
    kind: "pdf",
    sizeBytes: 1860000,
    modifiedAt: BASE_TIME - 1000 * 60 * 880,
    locationLabel: "Documents",
    pathLabel: "Documents/Furniture Collection Proposal.pdf",
    previewPreset: "furniture",
    textContent: "Furniture Collection Proposal — Materials, finishes, and timeline.",
    linkedSource: "flower",
  },
  {
    id: "flw-doc-hello-friend",
    parentId: "dir-documents",
    name: "Hello Friend.jpeg",
    kind: "image",
    sizeBytes: 4120000,
    modifiedAt: BASE_TIME - 1000 * 60 * 1020,
    locationLabel: "Documents",
    pathLabel: "Documents/Hello Friend.jpeg",
    previewPreset: "hello-friend",
    dimensions: { width: 2200, height: 2930 },
    linkedSource: "flower",
  },
  {
    id: "flw-doc-inspiration",
    parentId: "dir-documents",
    name: "Inspiration 1.jpeg",
    kind: "image",
    sizeBytes: 2740000,
    modifiedAt: BASE_TIME - 1000 * 60 * 1240,
    locationLabel: "Documents",
    pathLabel: "Documents/Inspiration 1.jpeg",
    previewPreset: "inspiration",
    dimensions: { width: 2048, height: 2732 },
    linkedSource: "flower",
  },
  {
    id: "flw-doc-korean-diner",
    parentId: "dir-documents",
    name: "Korean Diner Presentation.pdf",
    kind: "pdf",
    sizeBytes: 6320000,
    modifiedAt: BASE_TIME - 1000 * 60 * 1440,
    locationLabel: "Documents",
    pathLabel: "Documents/Korean Diner Presentation.pdf",
    previewPreset: "korean-diner",
    textContent: "Korean Diner Identity Presentation — Logo variations and menu boards.",
    linkedSource: "flower",
  },
  {
    id: "flw-doc-mexican-textile",
    parentId: "dir-documents",
    name: "Mexican Textile Catalog.pdf",
    kind: "pdf",
    sizeBytes: 8140000,
    modifiedAt: BASE_TIME - 1000 * 60 * 1800,
    locationLabel: "Documents",
    pathLabel: "Documents/Mexican Textile Catalog.pdf",
    previewPreset: "mexican-textile",
    textContent: "Mexican Textile Catalog — Pattern archives and woven swatch index.",
    linkedSource: "flower",
  },
  {
    id: "flw-doc-mountain",
    parentId: "dir-documents",
    name: "Mountain views.jpeg",
    kind: "image",
    sizeBytes: 5190000,
    modifiedAt: BASE_TIME - 1000 * 60 * 2100,
    locationLabel: "Documents",
    pathLabel: "Documents/Mountain views.jpeg",
    previewPreset: "mountain",
    dimensions: { width: 3200, height: 4260 },
    linkedSource: "flower",
  },
  {
    id: "flw-doc-picnic",
    parentId: "dir-documents",
    name: "Picnic Photoshoot.jpeg",
    kind: "image",
    sizeBytes: 3440000,
    modifiedAt: BASE_TIME - 1000 * 60 * 2400,
    locationLabel: "Documents",
    pathLabel: "Documents/Picnic Photoshoot.jpeg",
    previewPreset: "picnic",
    dimensions: { width: 2400, height: 3000 },
    linkedSource: "flower",
  },
  {
    id: "flw-doc-pictures-folder",
    parentId: "dir-documents",
    name: "Pictures",
    kind: "folder",
    modifiedAt: BASE_TIME - 1000 * 60 * 2700,
    locationLabel: "Documents",
    pathLabel: "Documents/Pictures",
    targetDirId: "dir-pictures",
    linkedSource: "flower",
  },
  {
    id: "flw-doc-deliverables-zip",
    parentId: "dir-documents",
    name: "Round one Deliverables.zip",
    kind: "archive",
    sizeBytes: 42800000,
    modifiedAt: BASE_TIME - 1000 * 60 * 3000,
    locationLabel: "Documents",
    pathLabel: "Documents/Round one Deliverables.zip",
    previewPreset: "zip-clean",
    linkedSource: "flower",
  },
  {
    id: "flw-doc-sensory-reset",
    parentId: "dir-documents",
    name: "Sensory Reset Poster.pdf",
    kind: "pdf",
    sizeBytes: 2290000,
    modifiedAt: BASE_TIME - 1000 * 60 * 3300,
    locationLabel: "Documents",
    pathLabel: "Documents/Sensory Reset Poster.pdf",
    previewPreset: "sensory-reset",
    textContent: "Sensory Reset: Environmental Input & Emotional Output.",
    linkedSource: "flower",
  },
  {
    id: "flw-doc-stitch-knitting",
    parentId: "dir-documents",
    name: "Stitch Knitting Companion Issue.pdf",
    kind: "pdf",
    sizeBytes: 4510000,
    modifiedAt: BASE_TIME - 1000 * 60 * 3800,
    locationLabel: "Documents",
    pathLabel: "Documents/Stitch Knitting Companion Issue.pdf",
    previewPreset: "stitch-knitting",
    textContent: "Knitting Patterns Companion Issue — Stitch counts and gauge charts.",
    linkedSource: "flower",
  },

  // Nested Documents folder
  {
    id: "flw-nested-readme",
    parentId: "dir-sub-docs-nested",
    name: "Archive Notes.txt",
    kind: "text",
    sizeBytes: 4800,
    modifiedAt: BASE_TIME - 1000 * 60 * 300,
    locationLabel: "Documents",
    pathLabel: "Documents/Documents/Archive Notes.txt",
    textContent: "Archived drafts and press proofs from previous releases.",
    linkedSource: "flower",
  },

  // Desktop items
  {
    id: "flw-desk-welcome",
    parentId: "dir-desktop",
    name: "Welcome to Build 27001.txt",
    kind: "text",
    sizeBytes: 4200,
    modifiedAt: BASE_TIME - 1000 * 60 * 45,
    locationLabel: "Desktop",
    pathLabel: "Desktop/Welcome to Build 27001.txt",
    textContent:
      "Sodium OS — Insider Preview Build 27001\n\nIncludes:\n- Searcher Liquid Glass File Browser\n- System Preferences & Quick Controls",
    linkedSource: "flower",
  },
  {
    id: "flw-desk-prefs",
    parentId: "dir-desktop",
    name: "System Preferences",
    kind: "app",
    sizeBytes: 128000,
    modifiedAt: BASE_TIME - 1000 * 60 * 120,
    locationLabel: "Desktop",
    pathLabel: "Desktop/System Preferences",
    targetRoute: "/system-settings",
    appId: "app-system-settings",
    linkedSource: "flower",
  },
  {
    id: "flw-desk-flow",
    parentId: "dir-desktop",
    name: "Searcher",
    kind: "app",
    sizeBytes: 196000,
    modifiedAt: BASE_TIME - 1000 * 60 * 150,
    locationLabel: "Desktop",
    pathLabel: "Desktop/Searcher",
    targetRoute: "/flower",
    appId: "app-flower",
    linkedSource: "flower",
  },

  // Downloads items
  {
    id: "flw-dl-light",
    parentId: "dir-downloads",
    name: "Bubbly Glass Light.png",
    kind: "image",
    sizeBytes: 685000,
    modifiedAt: BASE_TIME - 1000 * 60 * 15,
    locationLabel: "Downloads",
    pathLabel: "Downloads/Bubbly Glass Light.png",
    thumbnailUrl: "/assets/aistudio/image_349ae455.png?v=2",
    mediaUrl: "/assets/aistudio/image_349ae455.png?v=2",
    mimeType: "image/png",
    dimensions: { width: 1920, height: 1080 },
    linkedSource: "flower",
  },
  {
    id: "flw-dl-dark",
    parentId: "dir-downloads",
    name: "Bubbly Glass Dark.png",
    kind: "image",
    sizeBytes: 1240000,
    modifiedAt: BASE_TIME - 1000 * 60 * 80,
    locationLabel: "Downloads",
    pathLabel: "Downloads/Bubbly Glass Dark.png",
    thumbnailUrl: "/assets/aistudio/image_43fa9567.png",
    mediaUrl: "/assets/aistudio/image_43fa9567.png",
    mimeType: "image/png",
    dimensions: { width: 1920, height: 1080 },
    linkedSource: "flower",
  },
  {
    id: "flw-dl-school",
    parentId: "dir-downloads",
    name: "School project",
    kind: "folder",
    modifiedAt: BASE_TIME - 1000 * 60 * 180,
    locationLabel: "Downloads",
    pathLabel: "Downloads/School project",
    targetDirId: "dir-sub-school",
    linkedSource: "flower",
  },
  {
    id: "flw-dl-insp",
    parentId: "dir-downloads",
    name: "Inspiration",
    kind: "folder",
    modifiedAt: BASE_TIME - 1000 * 60 * 240,
    locationLabel: "Downloads",
    pathLabel: "Downloads/Inspiration",
    targetDirId: "dir-sub-inspiration",
    linkedSource: "flower",
  },

  // Pictures
  {
    id: "flw-pic-light",
    parentId: "dir-pictures",
    name: "Bubbly Glass Light.png",
    kind: "image",
    sizeBytes: 685000,
    modifiedAt: BASE_TIME - 1000 * 60 * 100,
    locationLabel: "Pictures",
    pathLabel: "Pictures/Bubbly Glass Light.png",
    thumbnailUrl: "/assets/aistudio/image_349ae455.png?v=2",
    mediaUrl: "/assets/aistudio/image_349ae455.png?v=2",
    mimeType: "image/png",
    dimensions: { width: 1920, height: 1080 },
    linkedSource: "flower",
  },
  {
    id: "flw-pic-dark",
    parentId: "dir-pictures",
    name: "Bubbly Glass Dark.png",
    kind: "image",
    sizeBytes: 1240000,
    modifiedAt: BASE_TIME - 1000 * 60 * 130,
    locationLabel: "Pictures",
    pathLabel: "Pictures/Bubbly Glass Dark.png",
    thumbnailUrl: "/assets/aistudio/image_43fa9567.png",
    mediaUrl: "/assets/aistudio/image_43fa9567.png",
    mimeType: "image/png",
    dimensions: { width: 1920, height: 1080 },
    linkedSource: "flower",
  },
  {
    id: "flw-pic-mountain",
    parentId: "dir-pictures",
    name: "Mountain views.jpeg",
    kind: "image",
    sizeBytes: 5190000,
    modifiedAt: BASE_TIME - 1000 * 60 * 2100,
    locationLabel: "Pictures",
    pathLabel: "Pictures/Mountain views.jpeg",
    previewPreset: "mountain",
    dimensions: { width: 3200, height: 4260 },
    linkedSource: "flower",
  },

  // Shared
  {
    id: "flw-shared-press",
    parentId: "dir-shared",
    name: "Ceramic Peaks Press Kit.pdf",
    kind: "pdf",
    sizeBytes: 5400000,
    modifiedAt: BASE_TIME - 1000 * 60 * 185,
    locationLabel: "Shared",
    pathLabel: "Shared/Ceramic Peaks Press Kit.pdf",
    previewPreset: "ceramic-peaks",
    linkedSource: "flower",
  },
  {
    id: "flw-shared-diner",
    parentId: "dir-shared",
    name: "Korean Diner Presentation.pdf",
    kind: "pdf",
    sizeBytes: 6320000,
    modifiedAt: BASE_TIME - 1000 * 60 * 1440,
    locationLabel: "Shared",
    pathLabel: "Shared/Korean Diner Presentation.pdf",
    previewPreset: "korean-diner",
    linkedSource: "flower",
  },

  // Sodium Drive (Cloud)
  {
    id: "flw-cloud-design",
    parentId: "dir-cloud",
    name: "Designs for printing.pdf",
    kind: "pdf",
    sizeBytes: 1450000,
    modifiedAt: BASE_TIME - 1000 * 60 * 280,
    locationLabel: "Sodium Drive",
    pathLabel: "Sodium Drive/Designs for printing.pdf",
    previewPreset: "exhibition",
    linkedSource: "flower",
  },
  {
    id: "flw-cloud-backup",
    parentId: "dir-cloud",
    name: "Cloud Backups.zip",
    kind: "archive",
    sizeBytes: 128400000,
    modifiedAt: BASE_TIME - 1000 * 60 * 410,
    locationLabel: "Sodium Drive",
    pathLabel: "Sodium Drive/Cloud Backups.zip",
    previewPreset: "zip-clean",
    linkedSource: "flower",
  },

  // Local Disk root folders
  {
    id: "flw-pc-apps",
    parentId: "dir-this-pc",
    name: "Applications",
    kind: "folder",
    modifiedAt: BASE_TIME - 1000 * 60 * 60,
    locationLabel: "Sodium",
    pathLabel: "Sodium/Applications",
    targetDirId: "dir-applications",
    linkedSource: "flower",
  },
  {
    id: "flw-pc-desktop",
    parentId: "dir-this-pc",
    name: "Desktop",
    kind: "folder",
    modifiedAt: BASE_TIME - 1000 * 60 * 60,
    locationLabel: "Sodium",
    pathLabel: "Sodium/Desktop",
    targetDirId: "dir-desktop",
    linkedSource: "flower",
  },
  {
    id: "flw-pc-docs",
    parentId: "dir-this-pc",
    name: "Documents",
    kind: "folder",
    modifiedAt: BASE_TIME - 1000 * 60 * 60,
    locationLabel: "Sodium",
    pathLabel: "Sodium/Documents",
    targetDirId: "dir-documents",
    linkedSource: "flower",
  },
  {
    id: "flw-pc-dl",
    parentId: "dir-this-pc",
    name: "Downloads",
    kind: "folder",
    modifiedAt: BASE_TIME - 1000 * 60 * 60,
    locationLabel: "Sodium",
    pathLabel: "Sodium/Downloads",
    targetDirId: "dir-downloads",
    linkedSource: "flower",
  },
  {
    id: "flw-pc-pics",
    parentId: "dir-this-pc",
    name: "Pictures",
    kind: "folder",
    modifiedAt: BASE_TIME - 1000 * 60 * 60,
    locationLabel: "Sodium",
    pathLabel: "Sodium/Pictures",
    targetDirId: "dir-pictures",
    linkedSource: "flower",
  },
];

const LOCAL_DISK_ROOT_ENTRIES: FlowerEntry[] = [
  {
    id: "flw-pc-apps",
    parentId: "dir-this-pc",
    name: "Applications",
    kind: "folder",
    modifiedAt: BASE_TIME - 1000 * 60 * 60,
    locationLabel: "Sodium",
    pathLabel: "Sodium/Applications",
    targetDirId: "dir-applications",
    linkedSource: "system",
  },
  {
    id: "flw-pc-desktop",
    parentId: "dir-this-pc",
    name: "Desktop",
    kind: "folder",
    modifiedAt: BASE_TIME - 1000 * 60 * 60,
    locationLabel: "Sodium",
    pathLabel: "Sodium/Desktop",
    targetDirId: "dir-desktop",
    linkedSource: "system",
  },
  {
    id: "flw-pc-docs",
    parentId: "dir-this-pc",
    name: "Documents",
    kind: "folder",
    modifiedAt: BASE_TIME - 1000 * 60 * 60,
    locationLabel: "Sodium",
    pathLabel: "Sodium/Documents",
    targetDirId: "dir-documents",
    linkedSource: "system",
  },
  {
    id: "flw-pc-dl",
    parentId: "dir-this-pc",
    name: "Downloads",
    kind: "folder",
    modifiedAt: BASE_TIME - 1000 * 60 * 60,
    locationLabel: "Sodium",
    pathLabel: "Sodium/Downloads",
    targetDirId: "dir-downloads",
    linkedSource: "system",
  },
  {
    id: "flw-pc-pics",
    parentId: "dir-this-pc",
    name: "Pictures",
    kind: "folder",
    modifiedAt: BASE_TIME - 1000 * 60 * 60,
    locationLabel: "Sodium",
    pathLabel: "Sodium/Pictures",
    targetDirId: "dir-pictures",
    linkedSource: "system",
  },
];

const EXCLUDED_APP_IDS = new Set(["app-channels", "app-favorites", "app-notes", "app-search"]);

function buildApplicationEntries(): FlowerEntry[] {
  return START_APPS.filter(
    (app) => !app.legacyHidden && !app.devOnly && !EXCLUDED_APP_IDS.has(app.id),
  ).map((app) => ({
    id: `flw-app-${app.id}`,
    parentId: "dir-applications",
    name: app.label,
    kind: "app",
    modifiedAt: BASE_TIME - 1000 * 60 * 60,
    locationLabel: "Applications",
    pathLabel: `Applications/${app.label}`,
    targetRoute: app.route,
    appId: app.id,
    linkedSource: "system",
  }));
}

function inferKindFromFileMeta(
  name: string,
  mimeType?: string,
  fileExtension?: string,
): FlowerItemKind {
  const ext = (fileExtension || getFileExtension(name) || "").toLowerCase();
  const mime = (mimeType || "").toLowerCase();
  if (mime.startsWith("image/") || isPhotosAssociatedFile(name, ext)) return "image";
  if (mime.startsWith("video/") || ["mp4", "mov", "webm", "mkv"].includes(ext)) return "video";
  if (mime.startsWith("audio/") || ["mp3", "wav", "m4a", "flac", "ogg"].includes(ext))
    return "audio";
  if (ext === "pdf" || mime === "application/pdf") return "pdf";
  if (["doc", "docx"].includes(ext)) return "word";
  if (["xls", "xlsx", "csv"].includes(ext)) return "excel";
  if (["ppt", "pptx"].includes(ext)) return "ppt";
  if (["zip", "rar", "7z", "tar", "gz"].includes(ext)) return "archive";
  if (ext === "html" || ext === "htm") return "html";
  if (["js", "ts", "tsx", "jsx", "css", "json", "py"].includes(ext)) return "code";
  if (["txt", "md", "log"].includes(ext) || mime.startsWith("text/")) return "text";
  return "document";
}

function mapDesktopIconToFlowerEntry(icon: DesktopIconItem): FlowerEntry {
  const entryId = icon.explorerEntryId || icon.id;
  if (icon.kind === "system-computer") {
    return {
      id: entryId,
      parentId: "dir-desktop",
      name: icon.name,
      kind: "folder",
      modifiedAt: icon.modifiedAt,
      locationLabel: "Desktop",
      pathLabel: `Desktop/${icon.name}`,
      targetDirId: "dir-this-pc",
      linkedSource: "desktop",
      desktopIconId: icon.id,
      desktopIconKind: icon.kind,
    };
  }
  if (icon.kind === "system-recycle-trash") {
    return {
      id: entryId,
      parentId: "dir-desktop",
      name: icon.name,
      kind: "folder",
      modifiedAt: icon.modifiedAt,
      locationLabel: "Desktop",
      pathLabel: `Desktop/${icon.name}`,
      targetDirId: "dir-recycle-trash",
      linkedSource: "desktop",
      desktopIconId: icon.id,
      desktopIconKind: icon.kind,
    };
  }
  if (icon.kind === "folder") {
    return {
      id: entryId,
      parentId: "dir-desktop",
      name: icon.name,
      kind: "folder",
      modifiedAt: icon.modifiedAt,
      locationLabel: "Desktop",
      pathLabel: `Desktop/${icon.name}`,
      targetDirId: icon.targetDirId || entryId,
      linkedSource: "desktop",
      desktopIconId: icon.id,
      desktopIconKind: icon.kind,
    };
  }
  if (icon.kind === "app" || icon.kind === "channel" || icon.kind === "setting") {
    return {
      id: entryId,
      parentId: "dir-desktop",
      name: icon.name,
      kind: "app",
      modifiedAt: icon.modifiedAt,
      locationLabel: "Desktop",
      pathLabel: `Desktop/${icon.name}`,
      targetRoute: icon.route,
      appId: icon.appId,
      thumbnailUrl: icon.logo || icon.thumbnailUrl,
      linkedSource: "desktop",
      desktopIconId: icon.id,
      desktopIconKind: icon.kind,
    };
  }
  if (icon.kind === "note") {
    return {
      id: entryId,
      parentId: "dir-desktop",
      name: icon.name,
      kind: "note",
      sizeBytes: icon.sizeBytes,
      modifiedAt: icon.modifiedAt,
      locationLabel: "Desktop",
      pathLabel: `Desktop/${icon.name}`,
      textContent: icon.textContent,
      targetRoute: icon.route,
      linkedSource: "desktop",
      desktopIconId: icon.id,
      desktopIconKind: icon.kind,
    };
  }
  const inferredKind =
    icon.fileKind &&
    [
      "image",
      "video",
      "audio",
      "document",
      "word",
      "excel",
      "ppt",
      "pdf",
      "html",
      "note",
      "text",
      "code",
      "archive",
      "file",
    ].includes(icon.fileKind)
      ? (icon.fileKind as FlowerItemKind)
      : inferKindFromFileMeta(icon.name, icon.mimeType, icon.fileExtension);
  return {
    id: entryId,
    parentId: "dir-desktop",
    name: icon.name,
    kind: inferredKind,
    sizeBytes: icon.sizeBytes,
    modifiedAt: icon.modifiedAt,
    locationLabel: "Desktop",
    pathLabel: `Desktop/${icon.name}`,
    thumbnailUrl: icon.thumbnailUrl,
    mediaUrl: icon.mediaUrl,
    mimeType: icon.mimeType,
    fileExtension: icon.fileExtension,
    textContent: icon.textContent,
    linkedSource: "desktop",
    desktopIconId: icon.id,
    desktopIconKind: icon.kind,
  };
}

function isEditableEntry(entry: FlowerEntry): boolean {
  if (entry.linkedSource === "custom") return true;
  if (
    entry.linkedSource === "desktop" &&
    entry.desktopIconKind !== "system-computer" &&
    entry.desktopIconKind !== "system-recycle-trash"
  ) {
    return true;
  }
  return false;
}

function isProtectedSystemEntry(entry: FlowerEntry): boolean {
  return (
    entry.desktopIconKind === "system-computer" || entry.desktopIconKind === "system-recycle-trash"
  );
}

function formatBytes(bytes?: number): string {
  if (bytes === undefined || bytes === null) return "—";
  if (bytes === 0) return "0 B";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(1)} GB`;
}

function formatMacDate(ts: number): string {
  const d = new Date(ts);
  const datePart = d.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
  const timePart = d.toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  return `${datePart} at ${timePart}`;
}

function kindLabel(entry: FlowerEntry): string {
  switch (entry.kind) {
    case "folder":
      return "Folder";
    case "app":
      return "Application";
    case "pdf":
      return "PDF Document";
    case "word":
      return "Word Document";
    case "excel":
      return "Spreadsheet";
    case "ppt":
      return "Presentation";
    case "image": {
      const ext = getFileExtension(entry.name);
      return ext ? `${ext.toUpperCase()} Image` : "Image";
    }
    case "archive":
      return "ZIP Archive";
    case "html":
      return "HTML Document";
    case "text":
    case "note":
      return "Plain Text";
    case "video":
      return "Movie";
    case "audio":
      return "Audio";
    default:
      return "Document";
  }
}

function loadCustomFsEntries(): FlowerEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(CUSTOM_FS_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as FlowerEntry[]) : [];
  } catch {
    return [];
  }
}

function saveCustomFsEntries(entries: FlowerEntry[]): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(CUSTOM_FS_STORAGE_KEY, JSON.stringify(entries));
    window.dispatchEvent(new CustomEvent("sparkle:file-explorer-fs-updated"));
  } catch {
    // ignore storage errors
  }
}

function loadFlowerTags(): Record<string, FlowerTagId[]> {
  if (typeof window === "undefined") return DEFAULT_TAGS;
  try {
    const raw = localStorage.getItem(FLOWER_TAGS_STORAGE_KEY);
    if (!raw) return DEFAULT_TAGS;
    const parsed: unknown = JSON.parse(raw);
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      return parsed as Record<string, FlowerTagId[]>;
    }
  } catch {
    // ignore
  }
  return DEFAULT_TAGS;
}

function saveFlowerTags(map: Record<string, FlowerTagId[]>): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(FLOWER_TAGS_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // ignore
  }
}

function loadInitialViewMode(): FlowerViewMode {
  if (typeof window === "undefined") return "icons";
  try {
    const saved = localStorage.getItem(FLOWER_VIEW_STORAGE_KEY);
    if (saved === "icons" || saved === "list" || saved === "columns" || saved === "gallery") {
      return saved;
    }
  } catch {
    // ignore
  }
  return "icons";
}

/** Crisp macOS Tahoe / Sequoia glossy rounded folder SVG */
const MacFolderGraphic: React.FC<{
  color?: string;
  size?: "lg" | "sm";
  colorId?: FolderColorId;
}> = ({ size = "lg", colorId = "blue" }) => {
  const palette = resolveFolderPalette(colorId, "macos");
  const gradId = `flower-folder-${colorId}-${size}`;
  const dims = size === "lg" ? "w-[74px] h-[60px]" : "w-[18px] h-[15px]";
  return (
    <svg
      viewBox="0 0 80 64"
      className={`${dims} shrink-0 drop-shadow-[0_4px_10px_rgba(0,0,0,0.16)]`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`${gradId}-back`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={palette.backStart} />
          <stop offset="100%" stopColor={palette.backEnd} />
        </linearGradient>
        <linearGradient id={`${gradId}-front`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={palette.frontStart} />
          <stop offset="55%" stopColor={palette.frontMid} />
          <stop offset="100%" stopColor={palette.frontEnd} />
        </linearGradient>
      </defs>
      <path
        d="M5 12C5 8.134 8.134 5 12 5H27.2C29.4 5 31.4 6.1 32.6 7.9L34.7 11.1C35.5 12.3 36.8 13 38.2 13H68C71.866 13 75 16.134 75 20V51C75 55.418 71.418 59 67 59H13C8.582 59 5 55.418 5 51V12Z"
        fill={`url(#${gradId}-back)`}
      />
      <rect x="6" y="16" width="68" height="4" rx="2" fill={palette.highlight} opacity="0.55" />
      <path
        d="M4 22C4 18.686 6.686 16 10 16H70C73.314 16 76 18.686 76 22V51C76 55.97 71.97 60 67 60H13C8.03 60 4 55.97 4 51V22Z"
        fill={`url(#${gradId}-front)`}
      />
      <path
        d="M10 17.2H70C72.6 17.2 74.8 19.3 74.8 22V23.2H5.2V22C5.2 19.3 7.4 17.2 10 17.2Z"
        fill="#FFFFFF"
        opacity="0.34"
      />
    </svg>
  );
};

/** Crisp ZIP archive icon matching macOS Finder screenshot */
const ZipArchiveGraphic: React.FC<{ size?: "lg" | "sm" }> = ({ size = "lg" }) => {
  if (size === "sm") {
    return (
      <svg viewBox="0 0 20 22" className="w-[15px] h-[17px] shrink-0" aria-hidden="true">
        <path
          d="M3 2.5A1.5 1.5 0 0 1 4.5 1h7.6L17 5.9V19.5A1.5 1.5 0 0 1 15.5 21h-11A1.5 1.5 0 0 1 3 19.5v-17Z"
          fill="#f1f5f9"
          stroke="#cbd5e1"
          strokeWidth="1"
        />
        <rect x="8.8" y="3" width="2.4" height="10" rx="0.6" fill="#94a3b8" />
        <text x="10" y="18.2" textAnchor="middle" fontSize="5.2" fontWeight="700" fill="#64748b">
          ZIP
        </text>
      </svg>
    );
  }
  return (
    <div className="w-[54px] h-[68px] relative rounded-[5px] bg-gradient-to-b from-[#fafafa] to-[#e9ecef] shadow-[0_3px_10px_rgba(0,0,0,0.14),0_0_0_1px_rgba(0,0,0,0.08)] flex flex-col items-center justify-end pb-1.5 overflow-hidden">
      <div className="w-[12px] h-full absolute top-0 left-1/2 -translate-x-1/2 flex flex-col items-center pt-1 gap-[3px] opacity-65">
        {Array.from({ length: 7 }).map((_, i) => (
          <div
            key={i}
            className={`w-[5px] h-[2.5px] rounded-[0.5px] bg-[#94a3b8] ${
              i % 2 === 0 ? "-translate-x-[2px]" : "translate-x-[2px]"
            }`}
          />
        ))}
        <div className="w-[7px] h-[9px] rounded-[2px] border-[1.5px] border-[#94a3b8] bg-white mt-0.5" />
      </div>
      <span className="relative z-[1] text-[10px] font-semibold tracking-wider text-[#8e959e]">
        ZIP
      </span>
    </div>
  );
};

/** Styled thumbnail previews for Documents items matching the macOS reference */
const FlowerPreviewGraphic: React.FC<{
  entry: FlowerEntry;
  size?: "lg" | "sm";
  folderColorId?: FolderColorId;
}> = ({ entry, size = "lg", folderColorId = "blue" }) => {
  if (entry.desktopIconKind === "system-computer") {
    return size === "lg" ? (
      <div className="w-[62px] h-[62px] rounded-[14px] bg-gradient-to-br from-[#38bdf8] via-[#0284c7] to-[#1e3a8a] flex items-center justify-center shadow-[0_4px_12px_rgba(2,132,199,0.28)]">
        <Monitor className="w-8 h-8 text-white" />
      </div>
    ) : (
      <Monitor className="w-4 h-4 text-[#007aff] shrink-0" />
    );
  }

  if (entry.desktopIconKind === "system-recycle-trash") {
    return size === "lg" ? (
      <div className="w-[62px] h-[62px] rounded-[14px] bg-gradient-to-br from-[#f1f5f9] to-[#cbd5e1] dark:from-[#475569] dark:to-[#1e293b] flex items-center justify-center shadow-[0_4px_12px_rgba(0,0,0,0.16)] border border-black/[0.06] dark:border-white/10">
        <Trash2 className="w-8 h-8 text-[#475569] dark:text-[#e2e8f0]" />
      </div>
    ) : (
      <Trash2 className="w-4 h-4 text-black/60 dark:text-white/70 shrink-0" />
    );
  }

  if (entry.kind === "folder") {
    return <MacFolderGraphic size={size} colorId={folderColorId} />;
  }

  if (entry.kind === "app" && entry.appId && START_APP_ICONS[entry.appId]) {
    return (
      <div
        className={
          size === "lg"
            ? "w-[62px] h-[62px] flex items-center justify-center"
            : "w-4 h-4 flex items-center justify-center"
        }
      >
        {START_APP_ICONS[entry.appId](size === "lg" ? "w-[60px] h-[60px]" : "w-4 h-4")}
      </div>
    );
  }

  if (entry.kind === "archive" || entry.previewPreset === "zip-clean") {
    return <ZipArchiveGraphic size={size} />;
  }

  if (entry.thumbnailUrl) {
    if (size === "sm") {
      return (
        <img
          src={entry.thumbnailUrl}
          alt=""
          className="w-[16px] h-[16px] rounded-[3px] object-cover shrink-0 shadow-[0_0_0_1px_rgba(0,0,0,0.1)]"
        />
      );
    }
    return (
      <div className="w-[74px] h-[52px] rounded-[5px] overflow-hidden shadow-[0_3px_10px_rgba(0,0,0,0.18),0_0_0_1px_rgba(255,255,255,0.65)] bg-black/5">
        <img src={entry.thumbnailUrl} alt={entry.name} className="w-full h-full object-cover" />
      </div>
    );
  }

  if (size === "sm") {
    const badgeColor =
      entry.kind === "pdf"
        ? "#ef4444"
        : entry.kind === "word"
          ? "#2563eb"
          : entry.kind === "excel"
            ? "#16a34a"
            : entry.kind === "ppt"
              ? "#ea580c"
              : entry.kind === "image"
                ? "#0ea5e9"
                : "#64748b";
    return (
      <span
        className="w-[15px] h-[17px] rounded-[2.5px] shrink-0 flex items-center justify-center text-[6px] font-bold text-white shadow-[0_1px_2px_rgba(0,0,0,0.15)]"
        style={{ backgroundColor: badgeColor }}
      >
        {entry.kind === "pdf"
          ? "PDF"
          : entry.kind === "image"
            ? "IMG"
            : entry.kind === "word"
              ? "DOC"
              : entry.kind === "excel"
                ? "XLS"
                : "TXT"}
      </span>
    );
  }

  // Rich miniature poster/document thumbnails matching image_c20e20f2.png
  switch (entry.previewPreset) {
    case "cat-poster":
      return (
        <div className="w-[72px] h-[52px] rounded-[5px] overflow-hidden shadow-[0_3px_10px_rgba(0,0,0,0.16),0_0_0_1px_rgba(0,0,0,0.08)] bg-[#e9d5ff] flex flex-col">
          <div className="bg-[#312e81] text-white text-[6px] font-black tracking-tight text-center py-[3px]">
            ADOPT A CAT!
          </div>
          <div className="flex-1 grid grid-cols-3 gap-[2px] p-[3px] bg-gradient-to-br from-[#c084fc] via-[#93c5fd] to-[#fde047]">
            <div className="rounded-[2px] bg-[#451a03]/70 flex items-center justify-center text-[10px]">
              <span className="w-3 h-3 rounded-full bg-[#fbbf24]" />
            </div>
            <div className="rounded-[2px] bg-[#1e293b]/70 flex items-center justify-center">
              <span className="w-3 h-3 rounded-full bg-[#e2e8f0]" />
            </div>
            <div className="rounded-[2px] bg-[#7c2d12]/70 flex items-center justify-center">
              <span className="w-3 h-3 rounded-full bg-[#fb923c]" />
            </div>
          </div>
        </div>
      );
    case "all-bodies":
      return (
        <div className="w-[72px] h-[56px] rounded-[5px] overflow-hidden shadow-[0_3px_10px_rgba(0,0,0,0.14),0_0_0_1px_rgba(0,0,0,0.08)] bg-[#fff7ed] relative p-1.5 flex flex-col justify-between">
          <div className="h-[18px] rounded-[3px] bg-gradient-to-r from-[#2563eb] via-[#f97316] to-[#dc2626] opacity-90" />
          <div className="text-[6.5px] font-black leading-[1.1] text-[#1e3a8a]">
            All Bodies
            <br />
            All Abilities
          </div>
          <div className="space-y-[2px]">
            <div className="h-[2px] w-full bg-[#94a3b8]/45 rounded-full" />
            <div className="h-[2px] w-4/5 bg-[#94a3b8]/45 rounded-full" />
          </div>
        </div>
      );
    case "block-party":
      return (
        <div className="w-[72px] h-[52px] rounded-[5px] overflow-hidden shadow-[0_3px_10px_rgba(0,0,0,0.14),0_0_0_1px_rgba(0,0,0,0.08)] bg-[#d9f99d] p-1.5 relative flex flex-col justify-end">
          <div className="w-6 h-5 bg-[#f472b6] rounded-[2px] absolute top-1.5 left-1.5" />
          <div className="w-5 h-4 bg-[#facc15] rounded-[2px] absolute top-2 right-2" />
          <div className="w-4 h-4 bg-[#38bdf8] rounded-full absolute top-5 left-7 opacity-80" />
          <div className="text-[5.5px] font-black tracking-tight text-[#14532d] relative z-[1]">
            BLOCK PARTY
            <br />
            SITE PLAN
          </div>
        </div>
      );
    case "briefing":
      return (
        <div className="w-[74px] h-[44px] rounded-[5px] overflow-hidden shadow-[0_3px_10px_rgba(0,0,0,0.18),0_0_0_1px_rgba(0,0,0,0.1)] bg-gradient-to-b from-[#0f172a] via-[#1e3a8a] to-[#d97706] p-1.5 flex flex-col justify-between">
          <div className="text-[5px] font-semibold text-white/95 leading-[1.15]">
            Natural phenomena
            <br />
            made accessible to all.
          </div>
          <div className="h-2 rounded-full bg-black/50 w-2/3 self-center" />
        </div>
      );
    case "cat-fundraiser":
      return (
        <div className="w-[72px] h-[52px] rounded-[5px] overflow-hidden shadow-[0_3px_10px_rgba(0,0,0,0.14),0_0_0_1px_rgba(0,0,0,0.08)] bg-[#dbeafe] p-1.5 flex flex-col justify-between">
          <div className="text-[5.5px] font-black leading-[1.08] text-[#1e3a8a]">
            <span className="text-[#ef4444]">●</span> CAT
            <br />
            ADOPTION
            <br />
            FUNDRAISER
          </div>
          <div className="h-[3px] w-3/4 bg-[#1e3a8a]/25 rounded-full" />
        </div>
      );
    case "ceramic-peaks":
      return (
        <div className="w-[54px] h-[68px] rounded-[5px] overflow-hidden shadow-[0_3px_10px_rgba(0,0,0,0.14),0_0_0_1px_rgba(0,0,0,0.08)] bg-[#fde047] p-1.5 flex flex-col justify-center">
          <div className="text-[7px] font-black leading-[1.05] text-[#1c1917] tracking-tight">
            CERAMIC
            <br />
            PEAKS
          </div>
          <div className="mt-1 h-[3px] w-7 bg-[#78716c]/50 rounded-full" />
        </div>
      );
    case "close-view":
      return (
        <div className="w-[54px] h-[68px] rounded-[5px] overflow-hidden shadow-[0_3px_10px_rgba(0,0,0,0.18),0_0_0_1px_rgba(255,255,255,0.65)] bg-gradient-to-br from-[#374151] via-[#4b5563] to-[#1f2937] relative">
          <div className="w-5 h-5 rounded-full bg-[#fef9c3]/90 absolute top-3 left-2 blur-[0.3px]" />
          <div className="w-4 h-4 rounded-full bg-[#fef3c7]/85 absolute top-7 right-2" />
          <div className="w-3.5 h-3.5 rounded-full bg-white/85 absolute bottom-5 left-4" />
          <div className="w-6 h-2 rounded-full bg-[#6b7280] absolute bottom-2 right-1 rotate-12" />
        </div>
      );
    case "eclipse":
      return (
        <div className="w-[72px] h-[52px] rounded-[5px] overflow-hidden shadow-[0_3px_10px_rgba(0,0,0,0.15),0_0_0_1px_rgba(0,0,0,0.08)] bg-gradient-to-br from-[#ec4899] via-[#a855f7] to-[#38bdf8] p-1.5 flex flex-col justify-center">
          <div className="text-[7px] font-black leading-[1.05] text-[#fef08a] drop-shadow-sm">
            SOLAR
            <br />
            ECLIPSE
            <br />
            <span className="text-white text-[5.5px]">FIELD TRIP</span>
          </div>
        </div>
      );
    case "editing-checklist":
      return (
        <div className="w-[54px] h-[68px] rounded-[5px] overflow-hidden shadow-[0_3px_10px_rgba(0,0,0,0.12),0_0_0_1px_rgba(0,0,0,0.08)] bg-[#ffe4e6] p-1.5 flex flex-col gap-[3px]">
          <div className="h-[3px] w-2/3 bg-[#e11d48]/40 rounded-full mb-1" />
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="flex items-center gap-1">
              <span className="w-[4px] h-[4px] border border-[#e11d48]/45 rounded-[1px]" />
              <span className="h-[2px] flex-1 bg-[#be123c]/22 rounded-full" />
            </div>
          ))}
        </div>
      );
    case "exhibition":
      return (
        <div className="w-[54px] h-[68px] rounded-[5px] overflow-hidden shadow-[0_3px_10px_rgba(0,0,0,0.12),0_0_0_1px_rgba(0,0,0,0.08)] bg-[#fefce8] p-1.5 flex flex-col gap-1.5">
          <div className="w-5 h-5 rounded-full border-[3px] border-[#f97316] border-t-[#facc15] mx-auto mt-1" />
          <div className="space-y-[2.5px]">
            <div className="h-[2px] bg-[#78716c]/30 rounded-full" />
            <div className="h-[2px] bg-[#78716c]/25 rounded-full w-4/5" />
            <div className="h-[2px] bg-[#78716c]/25 rounded-full w-3/4" />
          </div>
        </div>
      );
    case "food-choices":
      return (
        <div className="w-[72px] h-[50px] rounded-[5px] overflow-hidden shadow-[0_3px_10px_rgba(0,0,0,0.18),0_0_0_1px_rgba(255,255,255,0.6)] bg-gradient-to-tr from-[#3f3f46] via-[#d4d4d8] to-[#fde68a] flex items-center justify-center gap-1.5 p-2">
          <span className="w-4 h-4 rounded-full bg-white shadow-sm flex items-center justify-center">
            <span className="w-2 h-2 rounded-full bg-[#ef4444]" />
          </span>
          <span className="w-4 h-4 rounded-full bg-white shadow-sm flex items-center justify-center">
            <span className="w-2 h-2 rounded-full bg-[#f59e0b]" />
          </span>
        </div>
      );
    case "floor-plan":
      return (
        <div className="w-[74px] h-[44px] rounded-[5px] overflow-hidden shadow-[0_3px_10px_rgba(0,0,0,0.12),0_0_0_1px_rgba(0,0,0,0.08)] bg-[#f8fafc] p-1.5">
          <div className="w-full h-full border border-[#64748b]/50 grid grid-cols-3 grid-rows-2 gap-[1px] bg-[#94a3b8]/30">
            <div className="bg-[#e0f2fe]" />
            <div className="bg-[#fef9c3] col-span-2" />
            <div className="bg-[#dcfce7]" />
            <div className="bg-[#f1f5f9]" />
            <div className="bg-[#e2e8f0]" />
          </div>
        </div>
      );
    case "furniture":
      return (
        <div className="w-[54px] h-[68px] rounded-[5px] overflow-hidden shadow-[0_3px_10px_rgba(0,0,0,0.12),0_0_0_1px_rgba(0,0,0,0.08)] bg-[#eef2ff] p-1.5 flex flex-col gap-1">
          <div className="h-[10px] rounded-[2px] bg-[#3b82f6]/25" />
          <div className="h-[24px] rounded-[2px] bg-[#6366f1]/20" />
          <div className="space-y-[2px]">
            <div className="h-[2px] bg-[#6366f1]/30 rounded-full" />
            <div className="h-[2px] bg-[#6366f1]/25 rounded-full w-4/5" />
          </div>
        </div>
      );
    case "hello-friend":
      return (
        <div className="w-[54px] h-[68px] rounded-[5px] overflow-hidden shadow-[0_3px_10px_rgba(0,0,0,0.18),0_0_0_1px_rgba(255,255,255,0.6)] bg-gradient-to-b from-[#166534] via-[#15803d] to-[#052e16] relative flex items-end justify-center gap-1 pb-2">
          <div className="w-4 h-7 rounded-t-full bg-[#fef3c7]/80" />
          <div className="w-4 h-6 rounded-t-full bg-[#fde047]/80" />
        </div>
      );
    case "inspiration":
      return (
        <div className="w-[54px] h-[68px] rounded-[5px] overflow-hidden shadow-[0_3px_10px_rgba(0,0,0,0.18),0_0_0_1px_rgba(255,255,255,0.6)] bg-gradient-to-b from-[#cbd5e1] via-[#e2e8f0] to-[#94a3b8] relative flex items-center justify-center">
          <div className="w-5 h-9 rounded-full bg-[#dc2626] shadow-sm" />
        </div>
      );
    case "korean-diner":
      return (
        <div className="w-[74px] h-[46px] rounded-[5px] overflow-hidden shadow-[0_3px_10px_rgba(0,0,0,0.15),0_0_0_1px_rgba(0,0,0,0.08)] bg-[#dc2626] p-1.5 flex flex-col justify-center items-center text-white">
          <span className="text-[4.5px] font-semibold opacity-90">Best New</span>
          <span className="text-[8px] font-black leading-none tracking-tight">KOREAN</span>
          <span className="text-[5px] font-bold opacity-95 mt-0.5">DINER</span>
        </div>
      );
    case "mexican-textile":
      return (
        <div className="w-[54px] h-[68px] rounded-[5px] overflow-hidden shadow-[0_3px_10px_rgba(0,0,0,0.18),0_0_0_1px_rgba(0,0,0,0.08)] bg-[#14532d] p-1.5 flex flex-col justify-between">
          <div className="text-[6.5px] font-black leading-[1.05] text-[#facc15]">
            Mexican
            <br />
            Textiles
          </div>
          <div className="grid grid-cols-3 gap-[2px] h-6">
            <div className="bg-[#ef4444] rounded-[1px]" />
            <div className="bg-[#f59e0b] rounded-[1px]" />
            <div className="bg-[#22c55e] rounded-[1px]" />
          </div>
        </div>
      );
    case "mountain":
      return (
        <div className="w-[54px] h-[68px] rounded-[5px] overflow-hidden shadow-[0_3px_10px_rgba(0,0,0,0.18),0_0_0_1px_rgba(255,255,255,0.65)] bg-gradient-to-b from-[#7dd3fc] via-[#bae6fd] to-[#3f6212] relative">
          <div
            className="absolute inset-x-0 bottom-0 h-10 bg-gradient-to-tr from-[#1a2e05] via-[#4d7c0f] to-[#84cc16]"
            style={{ clipPath: "polygon(0 75%, 35% 15%, 65% 45%, 100% 5%, 100% 100%, 0 100%)" }}
          />
        </div>
      );
    case "picnic":
      return (
        <div className="w-[54px] h-[68px] rounded-[5px] overflow-hidden shadow-[0_3px_10px_rgba(0,0,0,0.18),0_0_0_1px_rgba(255,255,255,0.65)] bg-gradient-to-b from-[#65a30d] via-[#4d7c0f] to-[#365314] flex flex-col items-center justify-center">
          <div className="w-8 h-5 rounded-[3px] bg-[#f97316] shadow-sm relative">
            <span className="w-2.5 h-2 rounded-full bg-[#fde047] absolute -top-1 left-1" />
            <span className="w-2.5 h-2 rounded-full bg-[#facc15] absolute -top-1 right-1" />
          </div>
        </div>
      );
    case "sensory-reset":
      return (
        <div className="w-[54px] h-[68px] rounded-[5px] overflow-hidden shadow-[0_3px_10px_rgba(0,0,0,0.16),0_0_0_1px_rgba(0,0,0,0.08)] bg-[#365314] p-1.5 flex flex-col justify-between">
          <div className="text-[4.8px] font-bold text-[#fef08a] leading-[1.1]">
            Sensory Reset
            <br />
            Poster
          </div>
          <div className="w-6 h-6 rounded-full bg-[#f97316]/70 mx-auto" />
        </div>
      );
    case "stitch-knitting":
      return (
        <div className="w-[72px] h-[52px] rounded-[5px] overflow-hidden shadow-[0_3px_10px_rgba(0,0,0,0.14),0_0_0_1px_rgba(0,0,0,0.08)] bg-white p-1 flex flex-col gap-1">
          <div className="bg-[#65a30d] text-white text-[4.5px] font-black px-1 py-[2px] rounded-[1px]">
            KNITTING PATTERNS
          </div>
          <div className="flex-1 grid grid-cols-2 gap-1">
            <div className="bg-[#dbeafe] rounded-[2px]" />
            <div className="bg-[#f3e8ff] rounded-[2px]" />
          </div>
        </div>
      );
    default:
      return (
        <div className="w-[54px] h-[68px] rounded-[5px] overflow-hidden shadow-[0_3px_10px_rgba(0,0,0,0.12),0_0_0_1px_rgba(0,0,0,0.08)] bg-white p-2 flex flex-col gap-1.5 relative">
          <div className="w-3 h-3 absolute top-0 right-0 bg-gradient-to-bl from-[#cbd5e1] to-white" />
          <div className="h-[3px] w-2/3 bg-[#334155]/35 rounded-full mt-1" />
          <div className="space-y-[3px]">
            <div className="h-[2.5px] w-full bg-[#64748b]/20 rounded-full" />
            <div className="h-[2.5px] w-5/6 bg-[#64748b]/20 rounded-full" />
            <div className="h-[2.5px] w-full bg-[#64748b]/20 rounded-full" />
            <div className="h-[2.5px] w-3/4 bg-[#64748b]/20 rounded-full" />
          </div>
          <div className="mt-auto text-[7px] font-bold uppercase tracking-wider text-[#94a3b8]">
            {entry.kind === "pdf"
              ? "PDF"
              : entry.kind === "word"
                ? "DOCX"
                : entry.kind === "excel"
                  ? "XLSX"
                  : entry.kind === "ppt"
                    ? "PPTX"
                    : "TXT"}
          </div>
        </div>
      );
  }
};

/** Small crisp AirDrop concentric icon */
const AirDropIcon: React.FC<{ className?: string }> = ({ className = "w-4 h-4" }) => (
  <svg
    className={className}
    viewBox="0 0 20 20"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.5"
    strokeLinecap="round"
    aria-hidden="true"
  >
    <path d="M5.4 14.6a6.5 6.5 0 1 1 9.2 0" />
    <path d="M7.5 12.5a3.5 3.5 0 1 1 5 0" />
    <circle cx="10" cy="10" r="1.1" fill="currentColor" stroke="none" />
  </svg>
);

/** Crisp Applications A-glyph matching macOS Finder sidebar */
const ApplicationsIcon: React.FC<{ className?: string }> = ({ className = "w-4 h-4" }) => (
  <svg
    className={className}
    viewBox="0 0 20 20"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.5"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M10 3.2 4.3 15.8" />
    <path d="M10 3.2l5.7 12.6" />
    <path d="M5.6 12.6h8.8" />
    <path d="M3 16.2h2.2M14.8 16.2H17" />
  </svg>
);

/** Crisp Sort/Group toolbar icon matching macOS Tahoe Finder */
const GroupSortIcon: React.FC<{ className?: string }> = ({ className = "w-4 h-4" }) => (
  <svg
    className={className}
    viewBox="0 0 20 20"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.45"
    strokeLinecap="round"
    aria-hidden="true"
  >
    <line x1="3.5" y1="5" x2="16.5" y2="5" />
    <rect x="3.5" y="7.8" width="3" height="2.6" rx="0.6" />
    <rect x="8.5" y="7.8" width="3" height="2.6" rx="0.6" />
    <rect x="13.5" y="7.8" width="3" height="2.6" rx="0.6" />
    <line x1="3.5" y1="13" x2="16.5" y2="13" />
    <rect x="3.5" y="15.3" width="3" height="2.2" rx="0.6" />
    <rect x="8.5" y="15.3" width="3" height="2.2" rx="0.6" />
    <rect x="13.5" y="15.3" width="3" height="2.2" rx="0.6" />
  </svg>
);

export const FlowerExplorer: React.FC<FlowerExplorerProps> = ({ navigate, routeState }) => {
  const { settings } = useSettings();
  const { isInsideWindowFrame } = useContext(WindowTitleBarPortalContext);
  const isLightMode = settings.theme === "light";
  const folderColors = useFolderColors();

  const initialDir =
    routeState && typeof routeState === "object" && "targetDirId" in routeState
      ? String((routeState as { targetDirId?: string }).targetDirId || "dir-documents")
      : "dir-documents";

  const [history, setHistory] = useState<string[]>([initialDir]);
  const [historyIndex, setHistoryIndex] = useState(0);
  const currentDirId = history[historyIndex] || "dir-documents";

  const [viewMode, setViewMode] = useState<FlowerViewMode>(loadInitialViewMode);
  const [sortField, setSortField] = useState<FlowerSortField>("name");
  const [sortOrder, setSortOrder] = useState<FlowerSortOrder>("asc");
  const [sidebarOpen, setSidebarOpen] = useState(() => !settings.mobileMode);

  useEffect(() => {
    if (settings.mobileMode) {
      setSidebarOpen(false);
    }
  }, [settings.mobileMode]);

  const [customEntries, setCustomEntries] = useState<FlowerEntry[]>(loadCustomFsEntries);
  const [desktopIcons, setDesktopIcons] = useState<DesktopIconItem[]>(() =>
    typeof window !== "undefined" ? loadDesktopIcons() : [],
  );
  const [tagsMap, setTagsMap] = useState<Record<string, FlowerTagId[]>>(loadFlowerTags);
  const [trashedIds, setTrashedIds] = useState<string[]>([]);
  const [trashItems, setTrashItems] = useState<RecycleTrashItem[]>(() =>
    typeof window !== "undefined" ? loadRecycleTrash() : [],
  );

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [columnParentIds, setColumnParentIds] = useState<string[]>(["dir-documents"]);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const searchInputRef = useRef<HTMLInputElement>(null);

  const [sortMenuOpen, setSortMenuOpen] = useState(false);
  const [tagMenuOpen, setTagMenuOpen] = useState(false);
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const [quickLookEntry, setQuickLookEntry] = useState<FlowerEntry | null>(null);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState("");
  const [contextMenu, setContextMenu] = useState<{
    x: number;
    y: number;
    entry: FlowerEntry | null;
  } | null>(null);

  const toolbarRef = useRef<HTMLDivElement>(null);
  const fileImportInputRef = useRef<HTMLInputElement>(null);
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

  // Sync custom FS entries, Desktop icons, and Trash across OS
  useEffect(() => {
    const syncFs = () => setCustomEntries(loadCustomFsEntries());
    const syncDesktop = () => setDesktopIcons(loadDesktopIcons());
    const syncTrash = () => setTrashItems(loadRecycleTrash());
    const onStorage = (e: StorageEvent) => {
      if (e.key === "sodium_desktop_icons_v1") syncDesktop();
      if (e.key === CUSTOM_FS_STORAGE_KEY) syncFs();
      if (e.key === "sodium_recycle_trash_v1") syncTrash();
    };
    window.addEventListener("sparkle:file-explorer-fs-updated", syncFs);
    window.addEventListener(DESKTOP_ICONS_UPDATED_EVENT, syncDesktop);
    window.addEventListener(RECYCLE_TRASH_UPDATED_EVENT, syncTrash);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener("sparkle:file-explorer-fs-updated", syncFs);
      window.removeEventListener(DESKTOP_ICONS_UPDATED_EVENT, syncDesktop);
      window.removeEventListener(RECYCLE_TRASH_UPDATED_EVENT, syncTrash);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(FLOWER_VIEW_STORAGE_KEY, viewMode);
    } catch {
      // ignore
    }
  }, [viewMode]);

  useEffect(() => {
    if (searchOpen) {
      setTimeout(() => searchInputRef.current?.focus(), 20);
    }
  }, [searchOpen]);

  // Close menus on outside pointer down
  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (toolbarRef.current && !toolbarRef.current.contains(e.target as Node)) {
        setSortMenuOpen(false);
        setTagMenuOpen(false);
        setMoreMenuOpen(false);
      }
      setContextMenu(null);
    };
    window.addEventListener("mousedown", onDown);
    return () => window.removeEventListener("mousedown", onDown);
  }, []);

  const applicationEntries = useMemo<FlowerEntry[]>(() => buildApplicationEntries(), []);
  const desktopEntries = useMemo<FlowerEntry[]>(
    () => desktopIcons.map(mapDesktopIconToFlowerEntry),
    [desktopIcons],
  );

  // Local Disk + Applications stay populated, Desktop mirrors screen icons, other user folders stay empty
  const allEntries = useMemo<FlowerEntry[]>(() => {
    const seenIds = new Set<string>();
    const combined: FlowerEntry[] = [];
    const sources: FlowerEntry[][] = [
      LOCAL_DISK_ROOT_ENTRIES,
      applicationEntries,
      desktopEntries,
      customEntries.filter((item) => item.parentId !== "dir-desktop"),
    ];
    for (const list of sources) {
      for (const item of list) {
        if (trashedIds.includes(item.id)) continue;
        if (seenIds.has(item.id)) continue;
        seenIds.add(item.id);
        combined.push(item);
      }
    }
    return combined;
  }, [applicationEntries, desktopEntries, customEntries, trashedIds]);

  const navigateToDir = useCallback(
    (dirId: string) => {
      setSelectedId(null);
      setSortMenuOpen(false);
      setTagMenuOpen(false);
      setMoreMenuOpen(false);
      setHistory((prev) => {
        const sliced = prev.slice(0, historyIndex + 1);
        if (sliced[sliced.length - 1] === dirId) return sliced;
        return [...sliced, dirId];
      });
      setHistoryIndex((prev) => (history[prev] === dirId ? prev : prev + 1));
      setColumnParentIds([dirId]);
    },
    [history, historyIndex],
  );

  const goBack = useCallback(() => {
    if (historyIndex > 0) {
      setHistoryIndex((i) => i - 1);
      setSelectedId(null);
    }
  }, [historyIndex]);

  const goForward = useCallback(() => {
    if (historyIndex < history.length - 1) {
      setHistoryIndex((i) => i + 1);
      setSelectedId(null);
    }
  }, [historyIndex, history.length]);

  const activeTagFilter = currentDirId.startsWith("tag-")
    ? (currentDirId.slice(4) as FlowerTagId)
    : null;

  const sortEntries = useCallback(
    (items: FlowerEntry[]) => {
      return [...items].sort((a, b) => {
        if (sortField === "name") {
          const cmp = a.name.localeCompare(b.name, undefined, {
            numeric: true,
            sensitivity: "base",
          });
          return sortOrder === "asc" ? cmp : -cmp;
        }
        if (sortField === "modifiedAt") {
          return sortOrder === "asc" ? a.modifiedAt - b.modifiedAt : b.modifiedAt - a.modifiedAt;
        }
        if (sortField === "sizeBytes") {
          const sa = a.sizeBytes ?? -1;
          const sb = b.sizeBytes ?? -1;
          return sortOrder === "asc" ? sa - sb : sb - sa;
        }
        const ka = kindLabel(a).localeCompare(kindLabel(b));
        return sortOrder === "asc" ? ka : -ka;
      });
    },
    [sortField, sortOrder],
  );

  const visibleEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    let list: FlowerEntry[];

    if (q) {
      list = allEntries.filter(
        (e) =>
          e.name.toLowerCase().includes(q) ||
          kindLabel(e).toLowerCase().includes(q) ||
          e.locationLabel.toLowerCase().includes(q),
      );
    } else if (activeTagFilter) {
      list = allEntries.filter((e) => (tagsMap[e.id] || []).includes(activeTagFilter));
    } else if (currentDirId === "dir-recents") {
      list = allEntries
        .filter((e) => e.kind !== "folder" && e.kind !== "app" && !isProtectedSystemEntry(e))
        .sort((a, b) => b.modifiedAt - a.modifiedAt)
        .slice(0, 24);
    } else if (currentDirId === "dir-recycle-trash") {
      list = [];
    } else if (currentDirId === "dir-airdrop") {
      list = [];
    } else {
      list = allEntries.filter((e) => e.parentId === currentDirId);
    }

    return sortEntries(list);
  }, [allEntries, searchQuery, activeTagFilter, tagsMap, currentDirId, sortEntries]);

  const selectedEntry = useMemo(
    () => allEntries.find((e) => e.id === selectedId) || null,
    [allEntries, selectedId],
  );

  const currentDirMeta = useMemo(() => {
    if (activeTagFilter) {
      const meta = TAG_META_MAP[activeTagFilter];
      return {
        id: currentDirId,
        name: meta.label,
        subtitle: "Tag",
        parentId: null,
        pathSegments: [{ id: currentDirId, label: meta.label }],
      };
    }
    if (FLOWER_DIRECTORIES[currentDirId]) {
      return FLOWER_DIRECTORIES[currentDirId];
    }
    const dirEntry = allEntries.find(
      (e) => e.kind === "folder" && (e.targetDirId === currentDirId || e.id === currentDirId),
    );
    if (dirEntry) {
      const parentMeta = FLOWER_DIRECTORIES[dirEntry.parentId];
      const baseSegments = parentMeta
        ? [...parentMeta.pathSegments]
        : [{ id: "dir-this-pc", label: "Sodium" }];
      return {
        id: currentDirId,
        name: dirEntry.name,
        subtitle: dirEntry.locationLabel,
        parentId: dirEntry.parentId,
        pathSegments: [...baseSegments, { id: currentDirId, label: dirEntry.name }],
      };
    }
    return {
      id: currentDirId,
      name: "Documents",
      subtitle: "Local",
      parentId: "dir-this-pc",
      pathSegments: [
        { id: "dir-this-pc", label: "Sodium" },
        { id: "dir-documents", label: "Documents" },
      ],
    };
  }, [currentDirId, activeTagFilter, allEntries]);

  const getItemTags = useCallback((id: string): FlowerTagId[] => tagsMap[id] || [], [tagsMap]);

  const toggleTagOnEntry = useCallback((entry: FlowerEntry, tagId: FlowerTagId) => {
    setTagsMap((prev) => {
      const cur = prev[entry.id] || [];
      const exists = cur.includes(tagId);
      const nextList = exists ? cur.filter((t) => t !== tagId) : [...cur, tagId];
      const next = { ...prev, [entry.id]: nextList };
      saveFlowerTags(next);
      if (entry.kind === "folder") {
        setFolderColor(
          [entry.id, entry.targetDirId],
          nextList.length > 0 ? TAG_META_MAP[nextList[nextList.length - 1]].folderColor : "blue",
        );
      }
      return next;
    });
  }, []);

  const resolveFolderColor = useCallback(
    (entry: FlowerEntry): FolderColorId => {
      const saved =
        folderColors[entry.id] || (entry.targetDirId ? folderColors[entry.targetDirId] : undefined);
      if (saved) return saved;
      const itemTags = tagsMap[entry.id];
      if (itemTags && itemTags.length > 0) {
        return TAG_META_MAP[itemTags[itemTags.length - 1]].folderColor;
      }
      return "blue";
    },
    [folderColors, tagsMap],
  );

  const openEntry = useCallback(
    (entry: FlowerEntry) => {
      if (entry.kind === "folder") {
        const nextDir = entry.targetDirId || entry.id;
        navigateToDir(nextDir);
        return;
      }
      if (entry.kind === "app" && entry.targetRoute) {
        navigate?.(entry.targetRoute);
        return;
      }
      if (isSlateboardAssociatedFile(entry.name, entry.fileExtension)) {
        dispatchOpenInSlateboard({
          id: entry.id,
          parentId: entry.parentId,
          name: entry.name,
          textContent: entry.textContent,
          fileExtension: entry.fileExtension,
        });
        navigate?.("/notepad");
        return;
      }
      if (entry.mediaUrl && isPhotosAssociatedFile(entry.name, entry.fileExtension)) {
        dispatchOpenInPhotos({
          id: entry.id,
          title: entry.name,
          url: entry.mediaUrl,
          thumbnailUrl: entry.thumbnailUrl,
          mimeType: entry.mimeType,
          sizeBytes: entry.sizeBytes,
          dimensions: entry.dimensions,
        });
        navigate?.("/photos");
        return;
      }
      setQuickLookEntry(entry);
    },
    [navigate, navigateToDir],
  );

  const handleCreateFolder = useCallback(() => {
    const targetParent =
      activeTagFilter ||
      currentDirId === "dir-recents" ||
      currentDirId === "dir-airdrop" ||
      currentDirId === "dir-recycle-trash" ||
      currentDirId === "dir-applications" ||
      currentDirId === "dir-this-pc"
        ? "dir-documents"
        : currentDirId;

    if (targetParent === "dir-desktop") {
      const { icons, created } = createDesktopFolder("untitled folder");
      setDesktopIcons(icons);
      setCustomEntries(loadCustomFsEntries());
      const createdEntryId = created.explorerEntryId || created.id;
      setSelectedId(createdEntryId);
      setRenamingId(createdEntryId);
      setRenameDraft(created.name);
      setMoreMenuOpen(false);
      showAppToast("Created new folder on Desktop", { appName: "Searcher" });
      return;
    }

    const dirId = `flw-dir-${Date.now()}`;
    const targetName = FLOWER_DIRECTORIES[targetParent]?.name || currentDirMeta.name;
    const newFolder: FlowerEntry = {
      id: dirId,
      parentId: targetParent,
      name: "untitled folder",
      kind: "folder",
      modifiedAt: Date.now(),
      locationLabel: targetName,
      pathLabel: `${targetName}/untitled folder`,
      targetDirId: dirId,
      linkedSource: "custom",
    };
    const next = [...customEntries, newFolder];
    setCustomEntries(next);
    saveCustomFsEntries(next);
    setSelectedId(dirId);
    setRenamingId(dirId);
    setRenameDraft("untitled folder");
    setMoreMenuOpen(false);
    showAppToast("Created new folder", { appName: "Searcher" });
  }, [activeTagFilter, currentDirId, currentDirMeta.name, customEntries]);

  const handleImportDeviceFiles = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const files = Array.from(e.target.files || []);
      e.target.value = "";
      if (files.length === 0) return;

      const targetDirId =
        activeTagFilter ||
        currentDirId === "dir-recents" ||
        currentDirId === "dir-airdrop" ||
        currentDirId === "dir-recycle-trash" ||
        currentDirId === "dir-applications" ||
        currentDirId === "dir-this-pc"
          ? "dir-documents"
          : currentDirId;
      const targetDirName = FLOWER_DIRECTORIES[targetDirId]?.name || currentDirMeta.name;

      const imported: FlowerEntry[] = await Promise.all(
        files.map(
          (file, idx) =>
            new Promise<FlowerEntry>((resolve) => {
              const ext = getFileExtension(file.name, undefined);
              const mime = file.type || "";
              let kind: FlowerItemKind = "document";
              if (mime.startsWith("image/") || isPhotosAssociatedFile(file.name, ext)) {
                kind = "image";
              } else if (mime.startsWith("video/") || ["mp4", "mov", "webm", "mkv"].includes(ext)) {
                kind = "video";
              } else if (
                mime.startsWith("audio/") ||
                ["mp3", "wav", "m4a", "flac", "ogg"].includes(ext)
              ) {
                kind = "audio";
              } else if (ext === "pdf" || mime === "application/pdf") {
                kind = "pdf";
              } else if (["zip", "rar", "7z", "tar", "gz"].includes(ext)) {
                kind = "archive";
              } else if (["js", "ts", "tsx", "jsx", "css", "html", "json", "py"].includes(ext)) {
                kind = "code";
              }

              const baseEntry: FlowerEntry = {
                id: `flw-imp-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 7)}`,
                parentId: targetDirId,
                name: file.name,
                kind,
                sizeBytes: file.size,
                modifiedAt: file.lastModified || Date.now(),
                locationLabel: targetDirName,
                pathLabel: `${targetDirName}/${file.name}`,
                fileExtension: ext || undefined,
                mimeType: mime || undefined,
                linkedSource: "custom",
              };

              if (kind === "image" && file.size <= 3 * 1024 * 1024) {
                const reader = new FileReader();
                reader.onload = () => {
                  const dataUrl = typeof reader.result === "string" ? reader.result : undefined;
                  resolve({ ...baseEntry, mediaUrl: dataUrl, thumbnailUrl: dataUrl });
                };
                reader.onerror = () => resolve(baseEntry);
                reader.readAsDataURL(file);
                return;
              }

              if (
                (kind === "document" || kind === "code" || mime.startsWith("text/")) &&
                file.size <= 256 * 1024
              ) {
                const reader = new FileReader();
                reader.onload = () => {
                  const textContent = typeof reader.result === "string" ? reader.result : undefined;
                  resolve({ ...baseEntry, textContent });
                };
                reader.onerror = () => resolve(baseEntry);
                reader.readAsText(file);
                return;
              }

              try {
                const objectUrl = URL.createObjectURL(file);
                resolve({ ...baseEntry, mediaUrl: objectUrl });
              } catch {
                resolve(baseEntry);
              }
            }),
        ),
      );

      if (targetDirId === "dir-desktop") {
        const currentIcons = loadDesktopIcons();
        const wsW = typeof window !== "undefined" ? window.innerWidth : 1280;
        const wsH = typeof window !== "undefined" ? Math.max(400, window.innerHeight - 64) : 720;
        const { cols, rows } = getGridBounds(wsW, wsH, "medium");
        const occupied = new Set(currentIcons.map((ic) => `${ic.gridCol}:${ic.gridRow}`));
        const autoArrange = loadAutoArrange();
        const addedIcons: DesktopIconItem[] = imported.map((item, idx) => {
          const cell = findNearestFreeGridCell(occupied, 0, autoArrange ? 0 : idx, cols, rows);
          occupied.add(`${cell.col}:${cell.row}`);
          const pos = gridCellToPixel(cell.col, cell.row, "medium", wsW);
          return {
            id: `desk-imp-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
            kind: "file",
            name: item.name,
            explorerEntryId: item.id,
            gridCol: cell.col,
            gridRow: cell.row,
            freeX: pos.x,
            freeY: pos.y,
            fileKind: item.kind,
            fileExtension: item.fileExtension,
            mimeType: item.mimeType,
            sizeBytes: item.sizeBytes,
            modifiedAt: item.modifiedAt,
            mediaUrl: item.mediaUrl,
            thumbnailUrl: item.thumbnailUrl,
            textContent: item.textContent,
            linkedSource: "custom",
          };
        });
        const nextIcons = [...currentIcons, ...addedIcons];
        saveDesktopIcons(nextIcons);
        setDesktopIcons(nextIcons);
      }

      const next = [...customEntries, ...imported];
      setCustomEntries(next);
      saveCustomFsEntries(next);
      if (imported.length > 0) {
        setSelectedId(imported[imported.length - 1].id);
        if (currentDirId !== targetDirId) {
          navigateToDir(targetDirId);
        }
      }
      showAppToast(
        imported.length === 1
          ? `Imported "${imported[0].name}"`
          : `Imported ${imported.length} files`,
        { appName: "Searcher" },
      );
    },
    [activeTagFilter, currentDirId, currentDirMeta.name, customEntries, navigateToDir],
  );

  const handleCommitRename = useCallback(
    (id: string) => {
      const trimmed = renameDraft.trim();
      setRenamingId(null);
      if (!trimmed) return;
      const matchingDesktopIcon = desktopIcons.find(
        (ic) => ic.id === id || ic.explorerEntryId === id,
      );
      if (matchingDesktopIcon) {
        if (
          matchingDesktopIcon.kind === "system-computer" ||
          matchingDesktopIcon.kind === "system-recycle-trash"
        ) {
          return;
        }
        const nextIcons = renameDesktopIcon(matchingDesktopIcon.id, trimmed);
        setDesktopIcons(nextIcons);
        setCustomEntries(loadCustomFsEntries());
        showAppToast(`Renamed to "${trimmed}"`, { appName: "Searcher" });
        return;
      }
      const inCustom = customEntries.some((e) => e.id === id);
      if (inCustom) {
        const next = customEntries.map((e) => (e.id === id ? { ...e, name: trimmed } : e));
        setCustomEntries(next);
        saveCustomFsEntries(next);
        showAppToast(`Renamed to "${trimmed}"`, { appName: "Searcher" });
      }
    },
    [customEntries, desktopIcons, renameDraft],
  );

  const handleMoveToTrash = useCallback(
    (entry: FlowerEntry) => {
      if (isProtectedSystemEntry(entry)) {
        showAppToast("System icons cannot be moved to Trash", { appName: "Searcher" });
        return;
      }
      const matchingDesktopIcon = desktopIcons.find(
        (ic) =>
          (entry.desktopIconId && ic.id === entry.desktopIconId) ||
          ic.id === entry.id ||
          ic.explorerEntryId === entry.id,
      );
      if (matchingDesktopIcon) {
        const res = moveDesktopIconToTrash(matchingDesktopIcon.id);
        setDesktopIcons(res.icons);
        setTrashItems(res.trash);
        const filteredCustom = customEntries.filter(
          (e) => e.id !== entry.id && e.id !== matchingDesktopIcon.explorerEntryId,
        );
        if (filteredCustom.length !== customEntries.length) {
          setCustomEntries(filteredCustom);
          saveCustomFsEntries(filteredCustom);
        }
        setSelectedId(null);
        showAppToast(`Moved "${entry.name}" to Trash`, { appName: "Searcher" });
        return;
      }
      if (entry.linkedSource === "custom") {
        const next = customEntries.filter((e) => e.id !== entry.id);
        setCustomEntries(next);
        saveCustomFsEntries(next);
      } else {
        setTrashedIds((prev) => [...prev, entry.id]);
      }
      setSelectedId(null);
      showAppToast(`Moved "${entry.name}" to Trash`, { appName: "Searcher" });
    },
    [customEntries, desktopIcons],
  );

  const handleDuplicate = useCallback(
    (entry: FlowerEntry) => {
      if (isProtectedSystemEntry(entry)) {
        showAppToast("System icons cannot be duplicated", { appName: "Searcher" });
        return;
      }
      const stamp = Date.now();
      const copyId = `flw-copy-${stamp}`;
      const dotIdx = entry.name.lastIndexOf(".");
      const nextName =
        dotIdx > 0
          ? `${entry.name.slice(0, dotIdx)} copy${entry.name.slice(dotIdx)}`
          : `${entry.name} copy`;

      if (entry.parentId === "dir-desktop") {
        const currentIcons = loadDesktopIcons();
        const sourceIcon = currentIcons.find(
          (ic) =>
            (entry.desktopIconId && ic.id === entry.desktopIconId) ||
            ic.id === entry.id ||
            ic.explorerEntryId === entry.id,
        );
        const wsW = typeof window !== "undefined" ? window.innerWidth : 1280;
        const wsH = typeof window !== "undefined" ? Math.max(400, window.innerHeight - 64) : 720;
        const { cols, rows } = getGridBounds(wsW, wsH, "medium");
        const occupied = new Set(currentIcons.map((ic) => `${ic.gridCol}:${ic.gridRow}`));
        const cell = findNearestFreeGridCell(
          occupied,
          sourceIcon?.gridCol ?? 0,
          sourceIcon?.gridRow ?? 0,
          cols,
          rows,
        );
        const pos = gridCellToPixel(cell.col, cell.row, "medium", wsW);
        const newIcon: DesktopIconItem = sourceIcon
          ? {
              ...sourceIcon,
              id: `desk-copy-${stamp}`,
              name: nextName,
              explorerEntryId: copyId,
              targetDirId: sourceIcon.kind === "folder" ? `dir-desk-${stamp}` : undefined,
              gridCol: cell.col,
              gridRow: cell.row,
              freeX: pos.x,
              freeY: pos.y,
              modifiedAt: stamp,
            }
          : {
              id: `desk-copy-${stamp}`,
              kind: entry.kind === "folder" ? "folder" : entry.kind === "app" ? "app" : "file",
              name: nextName,
              explorerEntryId: copyId,
              targetDirId: entry.kind === "folder" ? `dir-desk-${stamp}` : undefined,
              appId: entry.appId,
              route: entry.targetRoute,
              fileKind: entry.kind,
              fileExtension: entry.fileExtension,
              mimeType: entry.mimeType,
              sizeBytes: entry.sizeBytes,
              mediaUrl: entry.mediaUrl,
              thumbnailUrl: entry.thumbnailUrl,
              textContent: entry.textContent,
              gridCol: cell.col,
              gridRow: cell.row,
              freeX: pos.x,
              freeY: pos.y,
              modifiedAt: stamp,
            };
        const nextIcons = [...currentIcons, newIcon];
        saveDesktopIcons(nextIcons);
        setDesktopIcons(nextIcons);
        const copy: FlowerEntry = {
          ...entry,
          id: copyId,
          desktopIconId: newIcon.id,
          name: nextName,
          targetDirId: newIcon.targetDirId ?? entry.targetDirId,
          modifiedAt: stamp,
          linkedSource: "custom",
        };
        const next = [...customEntries, copy];
        setCustomEntries(next);
        saveCustomFsEntries(next);
        setSelectedId(copyId);
        showAppToast(`Duplicated "${entry.name}"`, { appName: "Searcher" });
        return;
      }

      const copy: FlowerEntry = {
        ...entry,
        id: copyId,
        name: nextName,
        modifiedAt: stamp,
        linkedSource: "custom",
      };
      const next = [...customEntries, copy];
      setCustomEntries(next);
      saveCustomFsEntries(next);
      setSelectedId(copyId);
      showAppToast(`Duplicated "${entry.name}"`, { appName: "Searcher" });
    },
    [customEntries],
  );

  const handleShare = useCallback(() => {
    const label = selectedEntry ? selectedEntry.pathLabel : currentDirMeta.name;
    navigator.clipboard?.writeText(label).catch(() => {});
    showAppToast(`Copied path: ${label}`, { appName: "Searcher" });
  }, [selectedEntry, currentDirMeta.name]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if ((e.metaKey || e.ctrlKey) && e.key === "\\") {
      e.preventDefault();
      setSidebarOpen((prev) => !prev);
      return;
    }
    if (renamingId || searchOpen) return;
    if (e.key === "Escape") {
      setQuickLookEntry(null);
      setSortMenuOpen(false);
      setTagMenuOpen(false);
      setMoreMenuOpen(false);
      setContextMenu(null);
      return;
    }
    if (e.key === " " && selectedEntry) {
      e.preventDefault();
      setQuickLookEntry((prev) => (prev?.id === selectedEntry.id ? null : selectedEntry));
      return;
    }
    if (e.key === "Enter" && selectedEntry) {
      e.preventDefault();
      openEntry(selectedEntry);
      return;
    }
    if ((e.key === "ArrowDown" || e.key === "ArrowRight") && visibleEntries.length > 0) {
      e.preventDefault();
      const idx = visibleEntries.findIndex((x) => x.id === selectedId);
      setSelectedId(visibleEntries[(idx + 1) % visibleEntries.length].id);
      return;
    }
    if ((e.key === "ArrowUp" || e.key === "ArrowLeft") && visibleEntries.length > 0) {
      e.preventDefault();
      const idx = visibleEntries.findIndex((x) => x.id === selectedId);
      setSelectedId(visibleEntries[idx <= 0 ? visibleEntries.length - 1 : idx - 1].id);
      return;
    }
    if ((e.key === "Backspace" || e.key === "Delete") && selectedEntry) {
      e.preventDefault();
      handleMoveToTrash(selectedEntry);
    }
  };

  const renderSidebarItem = (id: string, label: string, icon: React.ReactNode, badge?: number) => {
    const active = currentDirId === id && !searchQuery.trim();
    return (
      <button
        key={id}
        type="button"
        data-flower-sidebar-item="true"
        data-active={active ? "true" : "false"}
        onClick={() => {
          setSearchQuery("");
          navigateToDir(id);
        }}
        className={`w-full h-[30px] px-2.5 rounded-[9px] flex items-center gap-2 text-[13px] font-medium text-left border-0 cursor-pointer transition-colors ${
          active
            ? "bg-black/[0.08] dark:bg-white/[0.16] text-[#111827] dark:text-white"
            : "bg-transparent text-[#1f2937] dark:text-white/85 hover:bg-black/[0.045] dark:hover:bg-white/[0.08]"
        }`}
      >
        <span className="w-[18px] h-[18px] flex items-center justify-center shrink-0">{icon}</span>
        <span className="truncate flex-1">{label}</span>
        {badge !== undefined && badge > 0 && (
          <span className="text-[11px] tabular-nums opacity-55">{badge}</span>
        )}
      </button>
    );
  };

  const pathBarItems = useMemo(() => {
    const segs = [...currentDirMeta.pathSegments];
    if (selectedEntry) {
      segs.push({ id: selectedEntry.id, label: selectedEntry.name });
    }
    return segs;
  }, [currentDirMeta.pathSegments, selectedEntry]);

  return (
    <div
      id="flower-explorer-app"
      data-flower-theme={isLightMode ? "light" : "dark"}
      tabIndex={0}
      onKeyDown={handleKeyDown}
      style={{
        ...(isInsideWindowFrame ? {} : getWindowFrameSurfaceStyle(settings.theme)),
        fontFamily:
          "-apple-system, BlinkMacSystemFont, 'SF Pro Text', 'SF Pro Display', 'Segoe UI', system-ui, sans-serif",
      }}
      className="relative w-full h-full min-h-[420px] flex overflow-hidden select-none outline-none text-[#111827] dark:text-white"
    >
      {/* Translucent Left Sidebar (60% opacity, 10px blur) */}
      <AnimatePresence initial={false}>
        {sidebarOpen && (
          <motion.aside
            key="flower-sidebar"
            data-flower-sidebar="true"
            initial={{ width: 0, opacity: 0 }}
            animate={{ width: 204, opacity: 1 }}
            exit={{ width: 0, opacity: 0 }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            className="shrink-0 h-full overflow-hidden z-10 flex flex-col flower-sidebar-surface"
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
                data-flower-pill-btn="true"
                data-flower-shiny-btn="true"
                data-window-no-drag="true"
                onClick={() => setSidebarOpen(false)}
                aria-label="Hide sidebar"
                title="Hide sidebar (Ctrl+\\)"
                className="relative w-8 h-8 rounded-full flex items-center justify-center cursor-pointer flower-toolbar-pill shrink-0"
              >
                <PanelLeft className="w-4 h-4" />
              </button>
            </div>
            <div
              ref={sidebarScrollRef}
              className="flex-1 min-h-0 overflow-y-auto overscroll-y-contain px-2.5 pt-1 pb-3"
            >
              <div ref={sidebarBounceRef} className="space-y-4">
                {/* Top group */}
                <div className="space-y-0.5">
                  {renderSidebarItem(
                    "dir-recents",
                    "Recents",
                    <Clock className="w-[15px] h-[15px] text-[#007aff]" />,
                  )}
                  {renderSidebarItem(
                    "dir-shared",
                    "Shared",
                    <Users className="w-[15px] h-[15px] text-[#007aff]" />,
                  )}
                </div>

                {/* Favorites */}
                <div className="space-y-0.5">
                  <div className="px-2.5 pb-1 text-[11px] font-semibold tracking-tight text-black/45 dark:text-white/45">
                    Favorites
                  </div>
                  {renderSidebarItem(
                    "dir-applications",
                    "Applications",
                    <ApplicationsIcon className="w-[15px] h-[15px] text-black/60 dark:text-white/65" />,
                  )}
                  {renderSidebarItem(
                    "dir-desktop",
                    "Desktop",
                    <Monitor className="w-[15px] h-[15px] text-[#007aff]" />,
                  )}
                  {renderSidebarItem(
                    "dir-documents",
                    "Documents",
                    <span className="w-[13px] h-[15px] rounded-[2.5px] border-[1.5px] border-black/55 dark:border-white/60 flex flex-col justify-center gap-[2px] px-[2px]">
                      <span className="h-[1.2px] bg-black/55 dark:bg-white/60 rounded-full" />
                      <span className="h-[1.2px] bg-black/55 dark:bg-white/60 rounded-full w-2/3" />
                    </span>,
                  )}
                  {renderSidebarItem(
                    "dir-downloads",
                    "Downloads",
                    <Download className="w-[15px] h-[15px] text-[#007aff]" />,
                  )}
                </div>

                {/* Locations */}
                <div className="space-y-0.5">
                  <div className="px-2.5 pb-1 text-[11px] font-semibold tracking-tight text-black/45 dark:text-white/45">
                    Locations
                  </div>
                  {renderSidebarItem(
                    "dir-cloud",
                    "Sodium Drive",
                    <Cloud className="w-[15px] h-[15px] text-black/55 dark:text-white/60" />,
                  )}
                  {renderSidebarItem(
                    "dir-airdrop",
                    "AirDrop",
                    <AirDropIcon className="w-[15px] h-[15px] text-black/55 dark:text-white/60" />,
                  )}
                  {renderSidebarItem(
                    "dir-this-pc",
                    "Local Disk",
                    <HardDrive className="w-[15px] h-[15px] text-black/55 dark:text-white/60" />,
                  )}
                  {renderSidebarItem(
                    "dir-recycle-trash",
                    "Trash",
                    <Trash2 className="w-[15px] h-[15px] text-black/55 dark:text-white/60" />,
                    trashItems.length + trashedIds.length,
                  )}
                </div>

                {/* Tags */}
                <div className="space-y-0.5">
                  <div className="px-2.5 pb-1 text-[11px] font-semibold tracking-tight text-black/45 dark:text-white/45">
                    Tags
                  </div>
                  {FLOWER_TAGS.map((tag) =>
                    renderSidebarItem(
                      `tag-${tag.id}`,
                      tag.label,
                      <span
                        className="w-[10px] h-[10px] rounded-full shrink-0"
                        style={{ backgroundColor: tag.color }}
                      />,
                    ),
                  )}
                </div>
              </div>
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      {/* Main Canvas */}
      <div className="flex-1 min-w-0 h-full flex flex-col flower-canvas-surface">
        {/* Top macOS Pill Toolbar (acts as drag region for titlebarless window) */}
        <header
          ref={toolbarRef}
          data-window-drag-region="true"
          className={`flower-titlebar-surface h-[54px] pr-3.5 ${
            isInsideWindowFrame && !sidebarOpen ? "pl-[78px]" : "pl-3.5"
          } flex items-center gap-2.5 shrink-0 z-20 transition-[padding] duration-150`}
        >
          {!sidebarOpen && (
            <button
              type="button"
              data-flower-pill-btn="true"
              data-flower-shiny-btn="true"
              data-window-no-drag="true"
              onClick={() => setSidebarOpen(true)}
              aria-label="Show sidebar"
              title="Show sidebar (Ctrl+\\)"
              className="relative w-8 h-8 rounded-full flex items-center justify-center cursor-pointer flower-toolbar-pill shrink-0"
            >
              <PanelLeft className="w-4 h-4" />
            </button>
          )}

          {/* Back / Forward Pill Capsule */}
          <div className="relative h-[34px] rounded-full flex items-center flower-toolbar-pill shrink-0">
            <button
              type="button"
              data-flower-pill-btn="true"
              disabled={historyIndex <= 0}
              onClick={goBack}
              aria-label="Back"
              className="w-[34px] h-full rounded-l-full flex items-center justify-center cursor-pointer disabled:opacity-30 hover:bg-black/[0.05] dark:hover:bg-white/[0.08]"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="w-px h-4 bg-black/10 dark:bg-white/15" />
            <button
              type="button"
              data-flower-pill-btn="true"
              disabled={historyIndex >= history.length - 1}
              onClick={goForward}
              aria-label="Forward"
              className="w-[34px] h-full flex items-center justify-center cursor-pointer disabled:opacity-30 hover:bg-black/[0.05] dark:hover:bg-white/[0.08]"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* Current Location Title */}
          <div className="min-w-0 flex items-center gap-1.5 px-1 mr-auto">
            <button
              type="button"
              data-flower-pill-btn="true"
              onClick={() => setSidebarOpen((p) => !p)}
              title="Toggle sidebar"
              className="text-[14.5px] font-semibold tracking-tight truncate text-[#1f2937]/85 dark:text-white/90 hover:opacity-100 cursor-pointer bg-transparent border-0 p-0"
            >
              {searchQuery.trim()
                ? `Searching “${searchQuery.trim()}”`
                : currentDirMeta.subtitle
                  ? `${currentDirMeta.name} — ${currentDirMeta.subtitle}`
                  : currentDirMeta.name}
            </button>
          </div>

          {/* View Mode Segmented Pill (Icons / List / Columns / Gallery) */}
          <div
            className="h-[34px] p-[3px] rounded-full flex items-center gap-0.5 flower-toolbar-pill shrink-0"
            role="group"
            aria-label="View mode"
          >
            {(
              [
                { id: "icons", label: "Icons", icon: <LayoutGrid className="w-[15px] h-[15px]" /> },
                { id: "list", label: "List", icon: <List className="w-[15px] h-[15px]" /> },
                {
                  id: "columns",
                  label: "Columns",
                  icon: <Columns2 className="w-[15px] h-[15px]" />,
                },
                {
                  id: "gallery",
                  label: "Gallery",
                  icon: (
                    <span className="w-[14px] h-[11px] rounded-[2px] border-[1.4px] border-current flex flex-col justify-end p-[1px]">
                      <span className="h-[2px] bg-current rounded-[0.5px] opacity-80" />
                    </span>
                  ),
                },
              ] as const
            ).map((opt) => {
              const active = viewMode === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  data-flower-pill-btn="true"
                  aria-label={opt.label}
                  title={opt.label}
                  onClick={() => setViewMode(opt.id)}
                  className={`w-[32px] h-[28px] rounded-full flex items-center justify-center cursor-pointer transition-colors ${
                    active
                      ? "bg-black/[0.09] dark:bg-white/[0.18] text-[#111827] dark:text-white"
                      : "text-black/65 dark:text-white/70 hover:bg-black/[0.04] dark:hover:bg-white/[0.08]"
                  }`}
                >
                  {opt.icon}
                </button>
              );
            })}
          </div>

          {/* Sort / Grouping Pill Dropdown */}
          <div className="relative shrink-0">
            <button
              type="button"
              data-flower-pill-btn="true"
              data-flower-shiny-btn="true"
              onClick={() => {
                setSortMenuOpen((p) => !p);
                setTagMenuOpen(false);
                setMoreMenuOpen(false);
              }}
              aria-label="Sort and group"
              title="Sort items"
              className="relative h-[34px] px-2.5 rounded-full flex items-center gap-1 cursor-pointer flower-toolbar-pill"
            >
              <GroupSortIcon className="w-[16px] h-[16px]" />
              <ChevronDown className="w-3 h-3 opacity-65" />
            </button>
            <AnimatePresence>
              {sortMenuOpen && (
                <div className="fluent-context-menu-wrapper absolute right-0 top-[40px] z-50 pointer-events-auto">
                  <motion.div
                    role="menu"
                    aria-label="Sort items"
                    {...getContextMenuMotionProps(
                      !settings.reduceAllMotion && settings.animateContextualMenus !== false,
                      "down",
                    )}
                    style={flyoutPanelStyle}
                    className={`w-[196px] p-1.5 ${flyoutPanelClassName} fluent-context-menu shadow-none`}
                  >
                    {(
                      [
                        { id: "name", label: "Name" },
                        { id: "modifiedAt", label: "Date Modified" },
                        { id: "sizeBytes", label: "Size" },
                        { id: "kind", label: "Kind" },
                      ] as const
                    ).map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          if (sortField === f.id) {
                            setSortOrder((o) => (o === "asc" ? "desc" : "asc"));
                          } else {
                            setSortField(f.id);
                            setSortOrder("asc");
                          }
                          setSortMenuOpen(false);
                        }}
                        className="group w-full h-[34px] px-3 rounded-[6px] flex items-center justify-between gap-2 text-[13px] font-medium cursor-pointer border-0 outline-none transition-none hover:bg-[#2170CC] hover:text-white focus-visible:bg-[#2170CC] focus-visible:text-white"
                      >
                        <span className="truncate flex-1 text-left">{f.label}</span>
                        {sortField === f.id && (
                          <Check className="w-4 h-4 shrink-0 text-[#005fb8] dark:text-[#4cc2ff] group-hover:text-white group-focus-visible:text-white winui-classic-check" />
                        )}
                      </button>
                    ))}
                    <div className="h-px bg-black/10 dark:bg-white/10 my-1 mx-1" />
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setSortOrder((o) => (o === "asc" ? "desc" : "asc"));
                        setSortMenuOpen(false);
                      }}
                      className="group w-full h-[34px] px-3 rounded-[6px] flex items-center justify-between gap-2 text-[13px] font-medium cursor-pointer border-0 outline-none transition-none hover:bg-[#2170CC] hover:text-white focus-visible:bg-[#2170CC] focus-visible:text-white"
                    >
                      <span className="truncate flex-1 text-left">
                        {sortOrder === "asc" ? "Ascending" : "Descending"}
                      </span>
                      {sortOrder === "asc" ? (
                        <ChevronUp className="w-4 h-4 shrink-0 group-hover:text-white" />
                      ) : (
                        <ChevronDown className="w-4 h-4 shrink-0 group-hover:text-white" />
                      )}
                    </button>
                  </motion.div>
                </div>
              )}
            </AnimatePresence>
          </div>

          {/* Action Pill Capsule (Share / Tag / More) */}
          <div className="relative h-[34px] rounded-full flex items-center flower-toolbar-pill shrink-0">
            <button
              type="button"
              data-flower-pill-btn="true"
              onClick={handleShare}
              title="Share / Copy path"
              aria-label="Share"
              className="w-[34px] h-full rounded-l-full flex items-center justify-center cursor-pointer hover:bg-black/[0.05] dark:hover:bg-white/[0.08]"
            >
              <Share2 className="w-[15px] h-[15px]" />
            </button>

            <button
              type="button"
              data-flower-pill-btn="true"
              onClick={() => {
                if (!selectedEntry) {
                  showAppToast("Select an item to add tags", { appName: "Searcher" });
                  return;
                }
                setTagMenuOpen((p) => !p);
                setSortMenuOpen(false);
                setMoreMenuOpen(false);
              }}
              title="Edit Tags"
              aria-label="Tags"
              className="w-[34px] h-full flex items-center justify-center cursor-pointer hover:bg-black/[0.05] dark:hover:bg-white/[0.08]"
            >
              <Tag className="w-[15px] h-[15px]" />
            </button>

            <button
              type="button"
              data-flower-pill-btn="true"
              onClick={() => {
                setMoreMenuOpen((p) => !p);
                setSortMenuOpen(false);
                setTagMenuOpen(false);
              }}
              title="More actions"
              aria-label="More actions"
              className="w-[34px] h-full rounded-r-full flex items-center justify-center cursor-pointer hover:bg-black/[0.05] dark:hover:bg-white/[0.08]"
            >
              <MoreHorizontal className="w-[15px] h-[15px]" />
            </button>

            {/* Tag Popover */}
            <AnimatePresence>
              {tagMenuOpen && selectedEntry && (
                <div className="fluent-context-menu-wrapper absolute right-6 top-[40px] z-50 pointer-events-auto">
                  <motion.div
                    role="menu"
                    aria-label="Edit tags"
                    {...getContextMenuMotionProps(
                      !settings.reduceAllMotion && settings.animateContextualMenus !== false,
                      "down",
                    )}
                    style={flyoutPanelStyle}
                    className={`w-[180px] p-1.5 ${flyoutPanelClassName} fluent-context-menu shadow-none`}
                  >
                    {FLOWER_TAGS.map((tag) => {
                      const active = getItemTags(selectedEntry.id).includes(tag.id);
                      return (
                        <button
                          key={tag.id}
                          type="button"
                          role="menuitem"
                          onClick={() => toggleTagOnEntry(selectedEntry, tag.id)}
                          className="group w-full h-[34px] px-3 rounded-[6px] flex items-center gap-2.5 text-[13px] font-medium cursor-pointer border-0 outline-none transition-none hover:bg-[#2170CC] hover:text-white focus-visible:bg-[#2170CC] focus-visible:text-white"
                        >
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: tag.color }}
                          />
                          <span className="flex-1 text-left truncate">{tag.label}</span>
                          {active && (
                            <Check className="w-4 h-4 shrink-0 text-[#005fb8] dark:text-[#4cc2ff] group-hover:text-white group-focus-visible:text-white winui-classic-check" />
                          )}
                        </button>
                      );
                    })}
                  </motion.div>
                </div>
              )}
            </AnimatePresence>

            {/* More Actions Dropdown */}
            <AnimatePresence>
              {moreMenuOpen && (
                <div className="fluent-context-menu-wrapper absolute right-0 top-[40px] z-50 pointer-events-auto">
                  <motion.div
                    role="menu"
                    aria-label="More actions"
                    {...getContextMenuMotionProps(
                      !settings.reduceAllMotion && settings.animateContextualMenus !== false,
                      "down",
                    )}
                    style={flyoutPanelStyle}
                    className={`w-[228px] p-1.5 ${flyoutPanelClassName} fluent-context-menu shadow-none`}
                  >
                    <button
                      type="button"
                      role="menuitem"
                      onClick={handleCreateFolder}
                      className="group w-full h-[36px] px-3 rounded-[6px] flex items-center gap-3 text-[13px] font-medium cursor-pointer border-0 outline-none transition-none hover:bg-[#2170CC] hover:text-white focus-visible:bg-[#2170CC] focus-visible:text-white"
                    >
                      <FolderPlus className="w-4 h-4 shrink-0 group-hover:text-white" />
                      <span>New Folder</span>
                    </button>
                    {selectedEntry && (
                      <>
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setQuickLookEntry(selectedEntry);
                            setMoreMenuOpen(false);
                          }}
                          className="group w-full h-[36px] px-3 rounded-[6px] flex items-center gap-3 text-[13px] font-medium cursor-pointer border-0 outline-none transition-none hover:bg-[#2170CC] hover:text-white focus-visible:bg-[#2170CC] focus-visible:text-white"
                        >
                          <Eye className="w-4 h-4 shrink-0 group-hover:text-white" />
                          <span>Quick Look</span>
                        </button>
                        {!isProtectedSystemEntry(selectedEntry) && (
                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              handleDuplicate(selectedEntry);
                              setMoreMenuOpen(false);
                            }}
                            className="group w-full h-[36px] px-3 rounded-[6px] flex items-center gap-3 text-[13px] font-medium cursor-pointer border-0 outline-none transition-none hover:bg-[#2170CC] hover:text-white focus-visible:bg-[#2170CC] focus-visible:text-white"
                          >
                            <Copy className="w-4 h-4 shrink-0 group-hover:text-white" />
                            <span>Duplicate</span>
                          </button>
                        )}
                        {isEditableEntry(selectedEntry) && (
                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              setRenamingId(selectedEntry.id);
                              setRenameDraft(selectedEntry.name);
                              setMoreMenuOpen(false);
                            }}
                            className="group w-full h-[36px] px-3 rounded-[6px] flex items-center gap-3 text-[13px] font-medium cursor-pointer border-0 outline-none transition-none hover:bg-[#2170CC] hover:text-white focus-visible:bg-[#2170CC] focus-visible:text-white"
                          >
                            <Pencil className="w-4 h-4 shrink-0 group-hover:text-white" />
                            <span>Rename</span>
                          </button>
                        )}
                        {!isProtectedSystemEntry(selectedEntry) && (
                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              handleMoveToTrash(selectedEntry);
                              setMoreMenuOpen(false);
                            }}
                            className="group w-full h-[36px] px-3 rounded-[6px] flex items-center gap-3 text-[13px] font-medium cursor-pointer border-0 outline-none transition-none text-[#c42b1c] dark:text-[#ff99a4] hover:bg-[#2170CC] hover:text-white focus-visible:bg-[#2170CC] focus-visible:text-white"
                          >
                            <Trash2 className="w-4 h-4 shrink-0 group-hover:text-white" />
                            <span>Move to Trash</span>
                          </button>
                        )}
                      </>
                    )}
                  </motion.div>
                </div>
              )}
            </AnimatePresence>
          </div>

          {/* Import files from device (+) button beside Search */}
          <input
            ref={fileImportInputRef}
            type="file"
            multiple
            className="hidden"
            aria-label="Import files from device"
            onChange={handleImportDeviceFiles}
          />
          <button
            type="button"
            data-flower-pill-btn="true"
            data-flower-shiny-btn="true"
            onClick={() => fileImportInputRef.current?.click()}
            aria-label="Import files from device"
            title="Import files from device"
            className={`relative menubar-search-capsule w-[30px] h-[30px] rounded-full flex items-center justify-center cursor-pointer border-0 shrink-0 ${
              isLightMode
                ? "text-[#111827]/75 hover:text-[#111827]"
                : "text-white/85 hover:text-white"
            }`}
          >
            <Plus className="w-[15px] h-[15px] shrink-0" />
          </button>

          {/* Search Pill / Icon-Only Button with smooth morph animation */}
          <motion.div
            data-flower-shiny-btn="true"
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
                  key="flower-search-input-wrap"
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
                    aria-label="Search"
                    className={`w-full min-w-0 bg-transparent border-0 outline-none text-[12px] ${
                      isLightMode
                        ? "text-[#111827] placeholder:text-[#111827]/65"
                        : "text-white placeholder:text-white/70"
                    }`}
                  />
                  <button
                    type="button"
                    data-flower-pill-btn="true"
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

        {/* Main Content Viewport */}
        <div
          ref={mainScrollRef}
          className="flex-1 min-h-0 overflow-y-auto overscroll-y-contain relative"
          onClick={() => setSelectedId(null)}
          onContextMenu={(e) => {
            e.preventDefault();
            setContextMenu({ x: e.clientX, y: e.clientY, entry: null });
          }}
        >
          <div ref={mainBounceRef} className="min-h-full flex flex-col">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={`${currentDirId}:${viewMode}`}
                {...getTabSlideMotionProps(
                  settings.reduceAllMotion || settings.animateControls === false,
                )}
                className="flex-1 min-h-full flex flex-col"
              >
                {/* Special AirDrop View */}
                {currentDirId === "dir-airdrop" && !searchQuery.trim() ? (
                  <div className="h-full flex flex-col items-center justify-center text-center px-6 gap-3">
                    <div className="w-20 h-20 rounded-full bg-[#007aff]/12 flex items-center justify-center text-[#007aff]">
                      <AirDropIcon className="w-11 h-11" />
                    </div>
                    <h2 className="text-[18px] font-semibold">AirDrop</h2>
                    <p className="text-[13px] opacity-60 max-w-[320px]">
                      No nearby Sodium devices found right now. Keep Bluetooth and Wi-Fi turned on
                      to share files instantaneously.
                    </p>
                  </div>
                ) : currentDirId === "dir-recycle-trash" && !searchQuery.trim() ? (
                  /* Live Trash View */
                  <div className="h-full flex flex-col">
                    <div className="px-4 py-2 border-b border-black/[0.06] dark:border-white/[0.08] flex items-center justify-between text-[12px]">
                      <span className="opacity-65">
                        {trashItems.length + trashedIds.length} item
                        {trashItems.length + trashedIds.length === 1 ? "" : "s"} in Trash
                      </span>
                      {(trashItems.length > 0 || trashedIds.length > 0) && (
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            data-flower-pill-btn="true"
                            onClick={() => {
                              restoreAllRecycleTrash();
                              setTrashedIds([]);
                              setTrashItems([]);
                              showAppToast("Restored all items from Trash", {
                                appName: "Searcher",
                              });
                            }}
                            className="h-6 px-2.5 rounded-full text-[11.5px] font-medium cursor-pointer flower-toolbar-pill flex items-center gap-1"
                          >
                            <RotateCcw className="w-3 h-3" />
                            Put Back All
                          </button>
                          <button
                            type="button"
                            data-flower-pill-btn="true"
                            onClick={() => {
                              emptyRecycleTrash();
                              setTrashedIds([]);
                              setTrashItems([]);
                              showAppToast("Trash emptied", { appName: "Searcher" });
                            }}
                            className="h-6 px-2.5 rounded-full text-[11.5px] font-medium cursor-pointer bg-[#ef4444] text-white"
                          >
                            Empty Trash
                          </button>
                        </div>
                      )}
                    </div>
                    {trashItems.length === 0 && trashedIds.length === 0 ? (
                      <div className="flex-1 flex flex-col items-center justify-center opacity-55 gap-2">
                        <Trash2 className="w-10 h-10" />
                        <span className="text-[13.5px] font-medium">Trash is empty</span>
                      </div>
                    ) : (
                      <div className="p-4 grid grid-cols-[repeat(auto-fill,minmax(112px,1fr))] gap-x-4 gap-y-5">
                        {trashedIds.map((tid) => {
                          const entry = SEEDED_FLOWER_ENTRIES.find((x) => x.id === tid);
                          if (!entry) return null;
                          return (
                            <div
                              key={tid}
                              className="flex flex-col items-center gap-1.5 text-center group"
                            >
                              <div className="h-[72px] flex items-center justify-center">
                                <FlowerPreviewGraphic entry={entry} size="lg" />
                              </div>
                              <span className="text-[12px] leading-tight line-clamp-2">
                                {entry.name}
                              </span>
                              <button
                                type="button"
                                data-flower-pill-btn="true"
                                onClick={() =>
                                  setTrashedIds((prev) => prev.filter((x) => x !== tid))
                                }
                                className="text-[11px] text-[#007aff] hover:underline cursor-pointer"
                              >
                                Put Back
                              </button>
                            </div>
                          );
                        })}
                        {trashItems.map((ti) => {
                          const previewEntry = ti.originalDesktopIcon
                            ? mapDesktopIconToFlowerEntry(ti.originalDesktopIcon)
                            : null;
                          return (
                            <div
                              key={ti.id}
                              className="flex flex-col items-center gap-1.5 text-center"
                            >
                              <div className="h-[72px] flex items-center justify-center">
                                {previewEntry ? (
                                  <FlowerPreviewGraphic entry={previewEntry} size="lg" />
                                ) : (
                                  <MacFolderGraphic size="lg" colorId="graphite" />
                                )}
                              </div>
                              <span className="text-[12px] leading-tight line-clamp-2">
                                {ti.originalDesktopIcon?.name || "Item"}
                              </span>
                              <div className="flex gap-2 text-[10.5px]">
                                <button
                                  type="button"
                                  data-flower-pill-btn="true"
                                  onClick={() => {
                                    const res = restoreFromRecycleTrash(ti.id);
                                    setDesktopIcons(res.icons);
                                    setTrashItems(res.trash);
                                  }}
                                  className="text-[#007aff] hover:underline cursor-pointer"
                                >
                                  Restore
                                </button>
                                <button
                                  type="button"
                                  data-flower-pill-btn="true"
                                  onClick={() => {
                                    permanentlyDeleteTrashItem(ti.id);
                                    setTrashItems(loadRecycleTrash());
                                  }}
                                  className="text-[#ef4444] hover:underline cursor-pointer"
                                >
                                  Delete
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                ) : viewMode === "icons" ? (
                  /* ── ICON VIEW (matching Image 1) ── */
                  <div className="px-6 py-4 grid grid-cols-[repeat(auto-fill,minmax(112px,1fr))] gap-x-5 gap-y-6">
                    {visibleEntries.map((entry) => {
                      const selected = selectedId === entry.id;
                      const entryTags = getItemTags(entry.id);
                      const firstTag = entryTags[0] ? TAG_META_MAP[entryTags[0]] : null;
                      return (
                        <div
                          key={entry.id}
                          data-flower-item="true"
                          data-selected={selected ? "true" : "false"}
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedId(entry.id);
                          }}
                          onDoubleClick={(e) => {
                            e.stopPropagation();
                            openEntry(entry);
                          }}
                          onContextMenu={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            setSelectedId(entry.id);
                            setContextMenu({ x: e.clientX, y: e.clientY, entry });
                          }}
                          className="flex flex-col items-center gap-2 cursor-default group"
                        >
                          <div
                            className={`w-[92px] h-[78px] rounded-[10px] flex items-center justify-center transition-colors ${
                              selected ? "bg-black/[0.08] dark:bg-white/[0.14]" : ""
                            }`}
                          >
                            <FlowerPreviewGraphic
                              entry={entry}
                              size="lg"
                              folderColorId={resolveFolderColor(entry)}
                            />
                          </div>
                          {renamingId === entry.id ? (
                            <input
                              autoFocus
                              value={renameDraft}
                              onClick={(e) => e.stopPropagation()}
                              onChange={(e) => setRenameDraft(e.target.value)}
                              onBlur={() => handleCommitRename(entry.id)}
                              onKeyDown={(e) => {
                                if (e.key === "Enter") handleCommitRename(entry.id);
                                if (e.key === "Escape") setRenamingId(null);
                              }}
                              className="w-full px-1 py-0.5 text-[12px] text-center rounded-[4px] bg-white dark:bg-[#2c2c2e] border border-[#007aff] outline-none"
                            />
                          ) : (
                            <div
                              className={`max-w-full px-1.5 py-[2px] rounded-[5px] text-[12px] leading-[1.28] text-center line-clamp-2 ${
                                selected
                                  ? "bg-[#007aff] text-white font-medium"
                                  : "text-[#1d1d1f] dark:text-white/90"
                              }`}
                            >
                              {firstTag && (
                                <span
                                  className="inline-block w-[7.5px] h-[7.5px] rounded-full mr-1 align-middle -translate-y-[0.5px]"
                                  style={{ backgroundColor: selected ? "#ffffff" : firstTag.color }}
                                />
                              )}
                              {entry.name}
                            </div>
                          )}
                        </div>
                      );
                    })}
                    {visibleEntries.length === 0 && (
                      <div className="col-span-full py-20 text-center text-[13px] opacity-50">
                        This folder is empty
                      </div>
                    )}
                  </div>
                ) : viewMode === "list" ? (
                  /* ── LIST VIEW (matching Image 2) ── */
                  <div className="w-full min-h-full flex flex-col">
                    {/* Column Headers */}
                    <div className="h-[26px] px-4 grid grid-cols-[minmax(200px,1fr)_180px_88px_120px] items-center gap-2 border-b border-black/[0.08] dark:border-white/[0.1] text-[11.5px] font-medium text-black/55 dark:text-white/55 shrink-0 sticky top-0 flower-list-header z-10">
                      {(
                        [
                          { id: "name", label: "Name" },
                          { id: "modifiedAt", label: "Date Modified" },
                          { id: "sizeBytes", label: "Size" },
                          { id: "kind", label: "Kind" },
                        ] as const
                      ).map((col) => (
                        <button
                          key={col.id}
                          type="button"
                          data-flower-pill-btn="true"
                          onClick={() => {
                            if (sortField === col.id)
                              setSortOrder((o) => (o === "asc" ? "desc" : "asc"));
                            else {
                              setSortField(col.id);
                              setSortOrder("asc");
                            }
                          }}
                          className={`flex items-center gap-1 cursor-pointer bg-transparent border-0 text-left ${
                            col.id === "sizeBytes" ? "justify-end" : ""
                          }`}
                        >
                          <span>{col.label}</span>
                          {sortField === col.id &&
                            (sortOrder === "asc" ? (
                              <ChevronUp className="w-3 h-3" />
                            ) : (
                              <ChevronDown className="w-3 h-3" />
                            ))}
                        </button>
                      ))}
                    </div>

                    {/* Alternating Rows */}
                    <div className="flex-1 py-0.5">
                      {visibleEntries.map((entry, idx) => {
                        const selected = selectedId === entry.id;
                        const entryTags = getItemTags(entry.id);
                        return (
                          <div
                            key={entry.id}
                            data-flower-row="true"
                            data-selected={selected ? "true" : "false"}
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedId(entry.id);
                            }}
                            onDoubleClick={(e) => {
                              e.stopPropagation();
                              openEntry(entry);
                            }}
                            onContextMenu={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              setSelectedId(entry.id);
                              setContextMenu({ x: e.clientX, y: e.clientY, entry });
                            }}
                            className={`h-[26px] mx-1.5 px-2.5 grid grid-cols-[minmax(200px,1fr)_180px_88px_120px] items-center gap-2 rounded-[5px] text-[12.5px] cursor-default ${
                              selected
                                ? "bg-[#007aff] text-white"
                                : idx % 2 === 1
                                  ? "bg-black/[0.025] dark:bg-white/[0.03]"
                                  : ""
                            }`}
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <FlowerPreviewGraphic
                                entry={entry}
                                size="sm"
                                folderColorId={resolveFolderColor(entry)}
                              />
                              <span className="truncate font-normal">{entry.name}</span>
                              <span className="ml-auto flex items-center gap-1 shrink-0">
                                {entryTags.map((tid) => (
                                  <span
                                    key={tid}
                                    className="w-[7px] h-[7px] rounded-full"
                                    style={{
                                      backgroundColor: selected
                                        ? "#ffffff"
                                        : TAG_META_MAP[tid].color,
                                    }}
                                  />
                                ))}
                              </span>
                            </div>
                            <span
                              className={`truncate tabular-nums text-[12px] ${
                                selected ? "text-white/95" : "text-black/60 dark:text-white/60"
                              }`}
                            >
                              {formatMacDate(entry.modifiedAt)}
                            </span>
                            <span
                              className={`text-right tabular-nums text-[12px] ${
                                selected ? "text-white/95" : "text-black/60 dark:text-white/60"
                              }`}
                            >
                              {entry.kind === "folder" ? "—" : formatBytes(entry.sizeBytes)}
                            </span>
                            <span
                              className={`truncate text-[12px] ${
                                selected ? "text-white/95" : "text-black/60 dark:text-white/60"
                              }`}
                            >
                              {kindLabel(entry)}
                            </span>
                          </div>
                        );
                      })}
                      {visibleEntries.length === 0 && (
                        <div className="py-16 text-center text-[13px] opacity-50">
                          This folder is empty
                        </div>
                      )}
                    </div>
                  </div>
                ) : viewMode === "columns" ? (
                  /* ── COLUMNS (MILLER) VIEW ── */
                  <div className="h-full flex overflow-x-auto divide-x divide-black/[0.08] dark:divide-white/[0.1]">
                    {columnParentIds.map((colDirId, colIdx) => {
                      const colItems = sortEntries(
                        allEntries.filter((e) => e.parentId === colDirId),
                      );
                      return (
                        <div
                          key={`${colDirId}-${colIdx}`}
                          className="w-[228px] shrink-0 h-full overflow-y-auto p-1.5 space-y-0.5"
                        >
                          {colItems.map((entry) => {
                            const active =
                              selectedId === entry.id ||
                              (entry.kind === "folder" &&
                                columnParentIds[colIdx + 1] === (entry.targetDirId || entry.id));
                            return (
                              <button
                                key={entry.id}
                                type="button"
                                data-flower-pill-btn="true"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setSelectedId(entry.id);
                                  if (entry.kind === "folder") {
                                    setColumnParentIds((prev) => [
                                      ...prev.slice(0, colIdx + 1),
                                      entry.targetDirId || entry.id,
                                    ]);
                                  } else {
                                    setColumnParentIds((prev) => prev.slice(0, colIdx + 1));
                                  }
                                }}
                                onDoubleClick={(e) => {
                                  e.stopPropagation();
                                  openEntry(entry);
                                }}
                                className={`w-full h-[28px] px-2 rounded-[6px] flex items-center gap-2 text-[12.5px] text-left cursor-pointer border-0 ${
                                  active
                                    ? "bg-[#007aff] text-white"
                                    : "bg-transparent hover:bg-black/[0.04] dark:hover:bg-white/[0.06]"
                                }`}
                              >
                                <FlowerPreviewGraphic
                                  entry={entry}
                                  size="sm"
                                  folderColorId={resolveFolderColor(entry)}
                                />
                                <span className="truncate flex-1">{entry.name}</span>
                                {entry.kind === "folder" && (
                                  <ChevronRight className="w-3.5 h-3.5 opacity-60 shrink-0" />
                                )}
                              </button>
                            );
                          })}
                          {colItems.length === 0 && (
                            <div className="p-4 text-[12px] opacity-45">Empty</div>
                          )}
                        </div>
                      );
                    })}

                    {/* Right Preview Inspector Column */}
                    {selectedEntry && (
                      <div className="flex-1 min-w-[240px] h-full p-6 flex flex-col items-center justify-center gap-3 overflow-y-auto">
                        <div className="scale-[1.8] my-6">
                          <FlowerPreviewGraphic
                            entry={selectedEntry}
                            size="lg"
                            folderColorId={resolveFolderColor(selectedEntry)}
                          />
                        </div>
                        <div className="text-[15px] font-semibold text-center">
                          {selectedEntry.name}
                        </div>
                        <div className="text-[12px] opacity-60">
                          {kindLabel(selectedEntry)}
                          {selectedEntry.sizeBytes
                            ? ` — ${formatBytes(selectedEntry.sizeBytes)}`
                            : ""}
                        </div>
                        <div className="w-full max-w-[240px] pt-2 border-t border-black/[0.08] dark:border-white/[0.1] text-[11.5px] space-y-1.5">
                          <div className="flex justify-between gap-3">
                            <span className="opacity-55">Modified</span>
                            <span className="tabular-nums text-right">
                              {formatMacDate(selectedEntry.modifiedAt)}
                            </span>
                          </div>
                          {selectedEntry.dimensions && (
                            <div className="flex justify-between gap-3">
                              <span className="opacity-55">Dimensions</span>
                              <span className="tabular-nums">
                                {selectedEntry.dimensions.width} × {selectedEntry.dimensions.height}
                              </span>
                            </div>
                          )}
                        </div>
                        <button
                          type="button"
                          data-flower-pill-btn="true"
                          onClick={() => openEntry(selectedEntry)}
                          className="mt-2 h-8 px-4 rounded-full bg-[#007aff] text-white text-[12.5px] font-medium cursor-pointer"
                        >
                          {selectedEntry.kind === "folder" ? "Open Folder" : "Open"}
                        </button>
                      </div>
                    )}
                  </div>
                ) : (
                  /* ── GALLERY VIEW ── */
                  <div className="h-full flex flex-col">
                    <div className="flex-1 min-h-0 flex items-center justify-center p-6">
                      {(() => {
                        const previewItem = selectedEntry || visibleEntries[0] || null;
                        if (!previewItem) {
                          return <div className="text-[13px] opacity-50">No items to preview</div>;
                        }
                        return (
                          <div className="flex flex-col items-center gap-4">
                            <div className="scale-[2.2] my-10">
                              <FlowerPreviewGraphic
                                entry={previewItem}
                                size="lg"
                                folderColorId={resolveFolderColor(previewItem)}
                              />
                            </div>
                            <div className="text-center">
                              <div className="text-[15px] font-semibold">{previewItem.name}</div>
                              <div className="text-[12px] opacity-60">
                                {kindLabel(previewItem)}
                                {previewItem.sizeBytes
                                  ? ` • ${formatBytes(previewItem.sizeBytes)}`
                                  : ""}
                              </div>
                            </div>
                          </div>
                        );
                      })()}
                    </div>
                    <div className="h-[88px] px-4 border-t border-black/[0.06] dark:border-white/[0.08] flex items-center gap-3 overflow-x-auto shrink-0">
                      {visibleEntries.map((entry) => {
                        const active = (selectedEntry || visibleEntries[0])?.id === entry.id;
                        return (
                          <button
                            key={entry.id}
                            type="button"
                            data-flower-pill-btn="true"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedId(entry.id);
                            }}
                            onDoubleClick={(e) => {
                              e.stopPropagation();
                              openEntry(entry);
                            }}
                            className={`h-[66px] min-w-[66px] px-2 rounded-[10px] flex items-center justify-center shrink-0 cursor-pointer transition-all ${
                              active
                                ? "ring-2 ring-[#007aff] bg-[#007aff]/10"
                                : "opacity-80 hover:opacity-100"
                            }`}
                          >
                            <div className="scale-[0.72]">
                              <FlowerPreviewGraphic
                                entry={entry}
                                size="lg"
                                folderColorId={resolveFolderColor(entry)}
                              />
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>

        {/* Bottom Path Bar (matching Image 2) */}
        <footer className="h-[28px] px-3.5 border-t border-black/[0.07] dark:border-white/[0.09] flex items-center gap-1.5 text-[11.5px] text-black/65 dark:text-white/65 shrink-0 overflow-x-auto flower-pathbar-surface">
          {pathBarItems.map((seg, idx) => {
            const isLast = idx === pathBarItems.length - 1;
            const isFile = isLast && selectedEntry && selectedEntry.id === seg.id;
            return (
              <React.Fragment key={`${seg.id}-${idx}`}>
                {idx > 0 && <ChevronRight className="w-3 h-3 opacity-45 shrink-0" />}
                <button
                  type="button"
                  data-flower-pill-btn="true"
                  onClick={() => {
                    if (!isFile && FLOWER_DIRECTORIES[seg.id]) {
                      navigateToDir(seg.id);
                    }
                  }}
                  className="flex items-center gap-1.5 shrink-0 hover:text-black dark:hover:text-white cursor-pointer bg-transparent border-0 p-0"
                >
                  {isFile && selectedEntry ? (
                    <FlowerPreviewGraphic
                      entry={selectedEntry}
                      size="sm"
                      folderColorId={resolveFolderColor(selectedEntry)}
                    />
                  ) : (
                    <MacFolderGraphic size="sm" colorId="blue" />
                  )}
                  <span className={isLast ? "font-medium text-black/85 dark:text-white/90" : ""}>
                    {seg.label}
                  </span>
                </button>
              </React.Fragment>
            );
          })}
          <span className="ml-auto shrink-0 tabular-nums opacity-55 pl-3">
            {visibleEntries.length} item{visibleEntries.length === 1 ? "" : "s"}
          </span>
        </footer>
      </div>

      {/* Right-Click Context Menu (matches OS WindowsContextMenu) */}
      <AnimatePresence>
        {contextMenu && (
          <WindowsContextMenu
            x={contextMenu.x}
            y={contextMenu.y}
            ariaLabel={contextMenu.entry ? `${contextMenu.entry.name} options` : "Folder options"}
            onClose={() => setContextMenu(null)}
            items={
              contextMenu.entry
                ? ((): WindowsContextMenuItem[] => {
                    const entry = contextMenu.entry!;
                    const menuItems: WindowsContextMenuItem[] = [
                      {
                        id: "open",
                        label: "Open",
                        icon: <ExternalLink className="w-4 h-4" />,
                        onSelect: () => openEntry(entry),
                      },
                      {
                        id: "quick-look",
                        label: "Quick Look",
                        icon: <Eye className="w-4 h-4" />,
                        onSelect: () => setQuickLookEntry(entry),
                      },
                      ...(!isProtectedSystemEntry(entry)
                        ? [
                            {
                              id: "duplicate",
                              label: "Duplicate",
                              icon: <Copy className="w-4 h-4" />,
                              onSelect: () => handleDuplicate(entry),
                            },
                          ]
                        : []),
                      ...(isEditableEntry(entry)
                        ? [
                            {
                              id: "rename",
                              label: "Rename",
                              icon: <Pencil className="w-4 h-4" />,
                              onSelect: () => {
                                setRenamingId(entry.id);
                                setRenameDraft(entry.name);
                              },
                            },
                          ]
                        : []),
                      { id: "div-tags", divider: true },
                      {
                        id: "tags",
                        label: "Tags",
                        icon: <Tag className="w-4 h-4" />,
                        submenu: FLOWER_TAGS.map((tag) => ({
                          id: `tag-${tag.id}`,
                          label: tag.label,
                          checked: getItemTags(entry.id).includes(tag.id),
                          icon: (
                            <span
                              className="w-2.5 h-2.5 rounded-full shrink-0"
                              style={{ backgroundColor: tag.color }}
                            />
                          ),
                          onSelect: () => toggleTagOnEntry(entry, tag.id),
                        })),
                      },
                      ...(entry.kind === "folder" && !isProtectedSystemEntry(entry)
                        ? [
                            {
                              id: "folder-color",
                              label: "Folder color",
                              submenu: FOLDER_COLOR_PRESETS.slice(1, 7).map((preset) => ({
                                id: `color-${preset.id}`,
                                label: preset.label,
                                icon: (
                                  <span
                                    className="w-3 h-3 rounded-full shrink-0 border border-black/15"
                                    style={{ backgroundColor: preset.swatch }}
                                  />
                                ),
                                onSelect: () =>
                                  setFolderColor([entry.id, entry.targetDirId], preset.id),
                              })),
                            },
                          ]
                        : []),
                      ...(!isProtectedSystemEntry(entry)
                        ? [
                            { id: "div-trash", divider: true },
                            {
                              id: "trash",
                              label: "Move to Trash",
                              danger: true,
                              icon: <Trash2 className="w-4 h-4" />,
                              onSelect: () => handleMoveToTrash(entry),
                            },
                          ]
                        : []),
                    ];
                    return menuItems;
                  })()
                : [
                    {
                      id: "new-folder",
                      label: "New Folder",
                      icon: <FolderPlus className="w-4 h-4" />,
                      onSelect: handleCreateFolder,
                    },
                    { id: "div-view", divider: true },
                    {
                      id: "view-icons",
                      label: "Icons",
                      icon: <LayoutGrid className="w-4 h-4" />,
                      checked: viewMode === "icons",
                      onSelect: () => setViewMode("icons"),
                    },
                    {
                      id: "view-list",
                      label: "List",
                      icon: <List className="w-4 h-4" />,
                      checked: viewMode === "list",
                      onSelect: () => setViewMode("list"),
                    },
                    {
                      id: "view-columns",
                      label: "Columns",
                      icon: <Columns2 className="w-4 h-4" />,
                      checked: viewMode === "columns",
                      onSelect: () => setViewMode("columns"),
                    },
                    {
                      id: "view-gallery",
                      label: "Gallery",
                      icon: <Eye className="w-4 h-4" />,
                      checked: viewMode === "gallery",
                      onSelect: () => setViewMode("gallery"),
                    },
                  ]
            }
          />
        )}
      </AnimatePresence>

      {/* Quick Look Preview Modal (Spacebar) */}
      <AnimatePresence>
        {quickLookEntry && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setQuickLookEntry(null)}
            className="absolute inset-0 bg-black/35 backdrop-blur-sm z-50 flex items-center justify-center p-6"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.94 }}
              transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[460px] rounded-[18px] overflow-hidden flower-popover flex flex-col"
            >
              <div className="h-11 px-4 border-b border-black/[0.08] dark:border-white/[0.1] flex items-center justify-between">
                <div className="flex items-center gap-2 min-w-0">
                  <Info className="w-4 h-4 opacity-60 shrink-0" />
                  <span className="text-[13.5px] font-semibold truncate">
                    {quickLookEntry.name}
                  </span>
                </div>
                <button
                  type="button"
                  data-flower-pill-btn="true"
                  onClick={() => setQuickLookEntry(null)}
                  className="w-6 h-6 rounded-full flex items-center justify-center cursor-pointer hover:bg-black/10 dark:hover:bg-white/15"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="p-6 flex flex-col items-center gap-5">
                {quickLookEntry.mediaUrl ? (
                  <img
                    src={quickLookEntry.mediaUrl}
                    alt={quickLookEntry.name}
                    className="max-h-[240px] rounded-[10px] shadow-md object-contain"
                  />
                ) : (
                  <div className="scale-[1.7] my-6">
                    <FlowerPreviewGraphic
                      entry={quickLookEntry}
                      size="lg"
                      folderColorId={resolveFolderColor(quickLookEntry)}
                    />
                  </div>
                )}
                {quickLookEntry.textContent && (
                  <div className="w-full rounded-[10px] bg-black/[0.04] dark:bg-white/[0.06] p-3 text-[12px] leading-relaxed whitespace-pre-wrap max-h-[140px] overflow-y-auto">
                    {quickLookEntry.textContent}
                  </div>
                )}
                <div className="w-full flex items-center justify-between text-[11.5px] opacity-65">
                  <span>{kindLabel(quickLookEntry)}</span>
                  <span>
                    {quickLookEntry.sizeBytes ? `${formatBytes(quickLookEntry.sizeBytes)} • ` : ""}
                    {formatMacDate(quickLookEntry.modifiedAt)}
                  </span>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
