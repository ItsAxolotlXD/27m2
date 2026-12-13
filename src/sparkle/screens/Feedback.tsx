import React, { useContext, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  Activity,
  AlertCircle,
  ArrowUp,
  Camera,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Flag,
  Globe,
  Headphones,
  Image as ImageIcon,
  Info,
  Lightbulb,
  Lock,
  MessageSquare,
  Newspaper,
  Paperclip,
  RotateCcw,
  Share2,
  SlidersHorizontal,
  SquarePen,
  Star,
  Trash2,
  X,
} from "@/sparkle/components/FluentRegularIcons";
import { FluentSearchIcon } from "../components/FluentIcons";
import { WindowTitleBarPortalContext } from "../components/WindowFrame";
import {
  resetAppPreferenceSection,
  updateAppPreferenceSection,
  useAppPreferences,
} from "../services/appPreferences";
import { useSettings } from "../hooks/useSettings";
import { WinUISelect } from "../components/WinUISelect";
import { getContextMenuMotionProps } from "../components/FlyoutDropdown";
import { getAccountLabel, useAuthSession } from "../services/authSession";
import { showAppToast } from "../utils/toast";

type FeedbackTab = "home" | "create" | "community" | "yours" | "settings";
type FeedbackKind = "suggestion" | "problem" | "compliment";
type FeedbackStatus = "We've got it" | "We're working on this" | "We've made improvements";
type SortOption = "upvotes" | "recent" | "comments";

interface FeedbackComment {
  id: string;
  author: string;
  text: string;
  createdAt: number;
}

interface AttachmentItem {
  id: string;
  name: string;
  size: string;
  type: "media" | "file" | "diagnostics";
  previewUrl?: string;
}

interface FeedbackEntry {
  id: string;
  type: FeedbackKind;
  title: string;
  description: string;
  category: string;
  subCategory?: string;
  status: FeedbackStatus;
  isPublic: boolean;
  votes: number;
  upvotedByMe?: boolean;
  officialResponse?: string;
  comments: FeedbackComment[];
  attachmentCount?: number;
  attachmentNames?: string[];
  savedDiagnostics?: boolean;
  createdAt: number;
  isMine: boolean;
}

interface LegacyStoredFeedback {
  id?: string;
  category?: string;
  type?: FeedbackKind;
  title?: string;
  description?: string;
  subCategory?: string;
  status?: FeedbackStatus;
  isPublic?: boolean;
  votes?: number;
  upvotedByMe?: boolean;
  officialResponse?: string;
  comments?: FeedbackComment[];
  attachmentCount?: number;
  attachmentNames?: string[];
  savedDiagnostics?: boolean;
  createdAt?: number;
}

interface FeedbackProps {
  navigate?: (route: string, state?: unknown) => void;
  routeState?: { appSection?: string; sectionNonce?: number };
}

const USER_FEEDBACKS_KEY = "waves_user_feedbacks";
const COMMUNITY_INTERACTIONS_KEY = "sodium_community_feedback_interactions_v1";
const LOCAL_DIAGNOSTICS_KEY = "sodium_feedback_diagnostics_v1";

const FEEDBACK_CATEGORIES = [
  "Live TV & Watch",
  "Desktop & Dockbar",
  "Begin Menu & Search",
  "Preferences & Personalization",
  "Gallery & Photos",
  "Notes & Productivity",
  "Performance & Reliability",
  "Other",
];

const SEEDED_COMMUNITY_FEEDBACKS: FeedbackEntry[] = [
  {
    id: "comm-1",
    type: "suggestion",
    title: "Add mini picture-in-picture playback when switching between desktop apps",
    description:
      "When watching a live channel in Watch and opening Notes or Flow Explorer, having an automatic mini floating player would make multitasking much smoother.",
    category: "Live TV & Watch",
    subCategory: "Video Player",
    status: "We've made improvements",
    isPublic: true,
    votes: 4243,
    upvotedByMe: false,
    officialResponse:
      "Thank you for the suggestion! Picture-in-picture improvements and compact window playback controls have been added in recent Sodium builds.",
    comments: [
      {
        id: "c-101",
        author: "Minh Nguyen",
        text: "This makes watching news while taking notes so much easier.",
        createdAt: Date.now() - 1000 * 60 * 60 * 24 * 12,
      },
      {
        id: "c-102",
        author: "Alex Tran",
        text: "Works great in Windows mode too!",
        createdAt: Date.now() - 1000 * 60 * 60 * 24 * 6,
      },
    ],
    createdAt: Date.now() - 1000 * 60 * 60 * 24 * 45,
    isMine: false,
  },
  {
    id: "comm-2",
    type: "suggestion",
    title: "Support independent app themes without changing the whole desktop OS theme",
    description:
      "It would be awesome if apps like Feedback Hub could choose Light or Dark mode independently from the global Windows personalization mode.",
    category: "Preferences & Personalization",
    subCategory: "Appearance",
    status: "We've got it",
    isPublic: true,
    votes: 2953,
    upvotedByMe: false,
    comments: [
      {
        id: "c-201",
        author: "Linh Pham",
        text: "Agreed, per-app Light/Dark toggle is super useful for reading long threads.",
        createdAt: Date.now() - 1000 * 60 * 60 * 24 * 4,
      },
    ],
    createdAt: Date.now() - 1000 * 60 * 60 * 24 * 28,
    isMine: false,
  },
  {
    id: "comm-3",
    type: "problem",
    title: "Dockbar widgets board occasionally takes an extra frame to animate on cold open",
    description:
      "On first open after boot, the Widgets board acrylic panel fades in slightly before the weather forecast cards finish populating.",
    category: "Desktop & Dockbar",
    subCategory: "Widgets",
    status: "We're working on this",
    isPublic: true,
    votes: 1482,
    upvotedByMe: false,
    officialResponse:
      "Our team is actively profiling the initial widget hydration sequence to pre-warm weather cache before the drawer opens.",
    comments: [],
    createdAt: Date.now() - 1000 * 60 * 60 * 24 * 14,
    isMine: false,
  },
  {
    id: "comm-4",
    type: "compliment",
    title: "Love the Windows 11 Mica blur and Fluent icons across Preferences and Flow Explorer",
    description:
      "The layered Mica translucency, smooth window snapping, and responsive keyboard shortcuts feel remarkably cohesive across every built-in app.",
    category: "Desktop & Dockbar",
    subCategory: "Fluent Design",
    status: "We've made improvements",
    isPublic: true,
    votes: 986,
    upvotedByMe: false,
    officialResponse:
      "Thanks for the kind words! We're continuing to refine Fluent typography and glass contrast across every app.",
    comments: [],
    createdAt: Date.now() - 1000 * 60 * 60 * 24 * 9,
    isMine: false,
  },
  {
    id: "comm-5",
    type: "suggestion",
    title: "Allow exporting Notes directly to Word (.docx) and PDF with formatting preserved",
    description:
      "Rich headings, bullet lists, and inline highlights in Notes should export cleanly to standard office documents for offline sharing.",
    category: "Notes & Productivity",
    subCategory: "Export",
    status: "We've made improvements",
    isPublic: true,
    votes: 742,
    upvotedByMe: false,
    comments: [],
    createdAt: Date.now() - 1000 * 60 * 60 * 24 * 19,
    isMine: false,
  },
];

function normalizeTab(section?: string): FeedbackTab {
  if (section === "create") return "create";
  if (
    section === "suggestion" ||
    section === "bug" ||
    section === "problem" ||
    section === "compliment"
  ) {
    return "create";
  }
  if (section === "community") return "community";
  if (section === "yours") return "yours";
  if (section === "settings") return "settings";
  return "home";
}

function normalizeKind(section?: string): FeedbackKind | null {
  if (section === "suggestion") return "suggestion";
  if (section === "bug" || section === "problem") return "problem";
  if (section === "compliment") return "compliment";
  return null;
}

function formatRelativeTime(timestamp: number): string {
  const diffMs = Math.max(0, Date.now() - timestamp);
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days === 1) return "Yesterday";
  if (days < 30) return `${days} days ago`;
  const months = Math.floor(days / 30);
  if (months < 12) return months === 1 ? "1 month ago" : `${months} months ago`;
  return "Over a year ago";
}

function formatKindLabel(kind: FeedbackKind): string {
  if (kind === "problem") return "Problem";
  if (kind === "compliment") return "Compliment";
  return "Suggestion";
}

function loadUserFeedbacks(): FeedbackEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(USER_FEEDBACKS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as LegacyStoredFeedback[];
    if (!Array.isArray(parsed)) return [];
    return parsed.map((item, idx) => {
      const resolvedType: FeedbackKind =
        item.type === "suggestion" || item.type === "problem" || item.type === "compliment"
          ? item.type
          : item.category === "bug"
            ? "problem"
            : "suggestion";
      const resolvedCategory =
        item.category && item.category !== "bug" && item.category !== "suggestion"
          ? item.category
          : "Other";
      return {
        id: item.id || `fb-legacy-${idx}`,
        type: resolvedType,
        title: item.title || "Untitled feedback",
        description: item.description || "",
        category: resolvedCategory,
        subCategory: item.subCategory,
        status: item.status || "We've got it",
        isPublic: typeof item.isPublic === "boolean" ? item.isPublic : false,
        votes: typeof item.votes === "number" ? item.votes : 1,
        upvotedByMe: typeof item.upvotedByMe === "boolean" ? item.upvotedByMe : true,
        officialResponse: item.officialResponse,
        comments: Array.isArray(item.comments) ? item.comments : [],
        attachmentCount: item.attachmentCount,
        attachmentNames: item.attachmentNames,
        savedDiagnostics: item.savedDiagnostics,
        createdAt: typeof item.createdAt === "number" ? item.createdAt : Date.now(),
        isMine: true,
      };
    });
  } catch {
    return [];
  }
}

interface CommunityInteractionState {
  upvotedIds: string[];
  reportedIds: string[];
  commentsById: Record<string, FeedbackComment[]>;
}

function loadCommunityInteractions(): CommunityInteractionState {
  if (typeof window === "undefined") {
    return { upvotedIds: [], reportedIds: [], commentsById: {} };
  }
  try {
    const raw = localStorage.getItem(COMMUNITY_INTERACTIONS_KEY);
    if (!raw) return { upvotedIds: [], reportedIds: [], commentsById: {} };
    const parsed = JSON.parse(raw) as Partial<CommunityInteractionState>;
    return {
      upvotedIds: Array.isArray(parsed.upvotedIds) ? parsed.upvotedIds : [],
      reportedIds: Array.isArray(parsed.reportedIds) ? parsed.reportedIds : [],
      commentsById:
        parsed.commentsById && typeof parsed.commentsById === "object" ? parsed.commentsById : {},
    };
  } catch {
    return { upvotedIds: [], reportedIds: [], commentsById: {} };
  }
}

const SuggestionTileIcon: React.FC<{ isDark: boolean }> = ({ isDark }) => (
  <svg
    width="46"
    height="40"
    viewBox="0 0 46 40"
    fill="none"
    aria-hidden="true"
    className="fluent-3d-icon feedback-tile-icon"
  >
    <rect x="6" y="5" width="24" height="17" rx="3" fill={isDark ? "#6B7280" : "#9CA3AF"} />
    <path d="M12 22L12 27L18 22H12Z" fill={isDark ? "#6B7280" : "#9CA3AF"} />
    <rect x="11" y="10" width="14" height="2" rx="1" fill={isDark ? "#D1D5DB" : "#F3F4F6"} />
    <rect x="11" y="14" width="10" height="2" rx="1" fill={isDark ? "#D1D5DB" : "#F3F4F6"} />
    <circle cx="32" cy="26" r="9.5" fill={isDark ? "#4CC2FF" : "#0078D4"} />
    <path
      d="M32 21.5C30.067 21.5 28.5 23.067 28.5 25C28.5 26.26 29.16 27.36 30.15 27.98V29.1C30.15 29.43 30.42 29.7 30.75 29.7H33.25C33.58 29.7 33.85 29.43 33.85 29.1V27.98C34.84 27.36 35.5 26.26 35.5 25C35.5 23.067 33.933 21.5 32 21.5Z"
      fill="white"
    />
    <rect x="30.6" y="30.5" width="2.8" height="1.2" rx="0.6" fill="white" />
  </svg>
);

const ProblemTileIcon: React.FC<{ isDark: boolean }> = ({ isDark }) => (
  <svg
    width="46"
    height="40"
    viewBox="0 0 46 40"
    fill="none"
    aria-hidden="true"
    className="fluent-3d-icon feedback-tile-icon"
  >
    <rect x="9" y="4" width="20" height="25" rx="2.5" fill={isDark ? "#6B7280" : "#9CA3AF"} />
    <rect x="13" y="9" width="12" height="2" rx="1" fill={isDark ? "#D1D5DB" : "#F3F4F6"} />
    <rect x="13" y="13.5" width="12" height="2" rx="1" fill={isDark ? "#D1D5DB" : "#F3F4F6"} />
    <rect x="13" y="18" width="8" height="2" rx="1" fill={isDark ? "#D1D5DB" : "#F3F4F6"} />
    <circle cx="31" cy="27" r="9.5" fill={isDark ? "#4CC2FF" : "#0078D4"} />
    <rect x="30" y="21.8" width="2" height="6.8" rx="1" fill="white" />
    <circle cx="31" cy="31.2" r="1.2" fill="white" />
  </svg>
);

const ComplimentTileIcon: React.FC<{ isDark: boolean }> = ({ isDark }) => (
  <svg
    width="46"
    height="40"
    viewBox="0 0 46 40"
    fill="none"
    aria-hidden="true"
    className="fluent-3d-icon feedback-tile-icon"
  >
    <rect x="8" y="6" width="26" height="16" rx="3" fill={isDark ? "#6B7280" : "#9CA3AF"} />
    <path d="M16 22L21 26.5L24 22H16Z" fill={isDark ? "#6B7280" : "#9CA3AF"} />
    <circle cx="16" cy="14" r="1.4" fill={isDark ? "#E5E7EB" : "#F9FAFB"} />
    <circle cx="21" cy="14" r="1.4" fill={isDark ? "#E5E7EB" : "#F9FAFB"} />
    <circle cx="26" cy="14" r="1.4" fill={isDark ? "#E5E7EB" : "#F9FAFB"} />
    <circle cx="30" cy="27" r="9.5" fill={isDark ? "#4CC2FF" : "#0078D4"} />
    <path
      d="M30 22L31.4 25L34.7 25.4L32.2 27.6L32.9 30.8L30 29.2L27.1 30.8L27.8 27.6L25.3 25.4L28.6 25L30 22Z"
      fill="white"
    />
  </svg>
);

const FEEDBACK_EASE = [0.16, 1, 0.3, 1] as const;
const FEEDBACK_EXIT_EASE = [0.4, 0, 1, 1] as const;

export const Feedback: React.FC<FeedbackProps> = ({ navigate, routeState }) => {
  const { isInsideWindowFrame } = useContext(WindowTitleBarPortalContext);
  const session = useAuthSession();
  const feedbackPrefs = useAppPreferences().feedback;
  const { settings, updateSetting } = useSettings();

  const isDark = settings.theme === "dark";
  const accountName = getAccountLabel(session) || "Sodium User";
  const reduceMotion = settings.reduceAllMotion || settings.animateControls === false;
  const animateContextualMenus =
    !settings.reduceAllMotion && settings.animateContextualMenus !== false;
  const rootRef = useRef<HTMLDivElement | null>(null);
  const [aboutExpanded, setAboutExpanded] = useState(false);

  const [activeTab, setActiveTab] = useState<FeedbackTab>(() =>
    normalizeTab(routeState?.appSection),
  );
  const [selectedKind, setSelectedKind] = useState<FeedbackKind>(() => {
    const fromRoute = normalizeKind(routeState?.appSection);
    if (fromRoute) return fromRoute;
    const pref = feedbackPrefs.defaultType as string;
    return pref === "bug" || pref === "problem"
      ? "problem"
      : pref === "compliment"
        ? "compliment"
        : "suggestion";
  });

  // Sync tab & kind when sidebar or external navigation changes routeState
  useEffect(() => {
    if (!routeState?.appSection) return;
    const nextTab = normalizeTab(routeState.appSection);
    setActiveTab(nextTab);
    const kindOverride = normalizeKind(routeState.appSection);
    if (kindOverride) {
      setSelectedKind(kindOverride);
    }
  }, [routeState?.appSection, routeState?.sectionNonce]);

  const scrollContainerToTop = () => {
    const scrollParent = rootRef.current?.closest(".window-content-area");
    if (scrollParent) {
      scrollParent.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
    } else if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
    }
  };

  useEffect(() => {
    if (reduceMotion) {
      scrollContainerToTop();
    }
  }, [activeTab, reduceMotion]);

  const switchTab = (tab: FeedbackTab, kindOverride?: FeedbackKind) => {
    setActiveTab(tab);
    if (kindOverride) {
      setSelectedKind(kindOverride);
    }
    navigate?.("/feedback", {
      appSection: kindOverride && tab === "create" ? kindOverride : tab,
      sectionNonce: Date.now(),
    });
  };

  // Stored user feedbacks & community interactions
  const [userFeedbacks, setUserFeedbacks] = useState<FeedbackEntry[]>(loadUserFeedbacks);
  const [communityInteractions, setCommunityInteractions] =
    useState<CommunityInteractionState>(loadCommunityInteractions);
  const [localDiagnosticsCount, setLocalDiagnosticsCount] = useState<number>(() => {
    if (typeof window === "undefined") return 0;
    try {
      const raw = localStorage.getItem(LOCAL_DIAGNOSTICS_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed.length : 0;
    } catch {
      return 0;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(USER_FEEDBACKS_KEY, JSON.stringify(userFeedbacks));
    } catch {}
  }, [userFeedbacks]);

  useEffect(() => {
    try {
      localStorage.setItem(COMMUNITY_INTERACTIONS_KEY, JSON.stringify(communityInteractions));
    } catch {}
  }, [communityInteractions]);

  // Create New form state
  const [summary, setSummary] = useState("");
  const [details, setDetails] = useState("");
  const [category, setCategory] = useState("");
  const [categoryDropdownOpen, setCategoryDropdownOpen] = useState(false);
  const [categorySearch, setCategorySearch] = useState("");
  const [sharePublicly, setSharePublicly] = useState<boolean>(
    () => feedbackPrefs.sharePubliclyByDefault,
  );
  const [saveDiagnostics, setSaveDiagnostics] = useState<boolean>(
    () => feedbackPrefs.defaultSaveDiagnostics,
  );
  const [attachments, setAttachments] = useState<AttachmentItem[]>([]);
  const [isRecordingSteps, setIsRecordingSteps] = useState(false);
  const [recordedStepCount, setRecordedStepCount] = useState(0);
  const [attachMenuOpen, setAttachMenuOpen] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedEntry, setSubmittedEntry] = useState<FeedbackEntry | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const mediaInputRef = useRef<HTMLInputElement | null>(null);
  const categoryBoxRef = useRef<HTMLDivElement | null>(null);
  const attachMenuRef = useRef<HTMLDivElement | null>(null);

  // Sync checkbox defaults when user changes Settings
  useEffect(() => {
    setSharePublicly(feedbackPrefs.sharePubliclyByDefault);
  }, [feedbackPrefs.sharePubliclyByDefault]);

  useEffect(() => {
    setSaveDiagnostics(feedbackPrefs.defaultSaveDiagnostics);
  }, [feedbackPrefs.defaultSaveDiagnostics]);

  // Close dropdowns on outside click
  useEffect(() => {
    const onMouseDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (categoryBoxRef.current && !categoryBoxRef.current.contains(target)) {
        setCategoryDropdownOpen(false);
      }
      if (attachMenuRef.current && !attachMenuRef.current.contains(target)) {
        setAttachMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", onMouseDown);
    return () => document.removeEventListener("mousedown", onMouseDown);
  }, []);

  // Track simple step counter while recording steps
  useEffect(() => {
    if (!isRecordingSteps) return;
    const onPointer = () => setRecordedStepCount((c) => c + 1);
    window.addEventListener("pointerdown", onPointer, true);
    return () => window.removeEventListener("pointerdown", onPointer, true);
  }, [isRecordingSteps]);

  // Theme tokens controlled by the OS General theme (Light / Dark)
  const palette = useMemo(() => {
    if (isDark) {
      return {
        canvasBg: "#202020",
        surface: "#2B2B2B",
        surfaceHover: "#333333",
        surfaceSubtle: "#252525",
        inputBg: "#2B2B2B",
        inputBorder: "rgba(255,255,255,0.12)",
        border: "rgba(255,255,255,0.08)",
        divider: "rgba(255,255,255,0.09)",
        text: "#FFFFFF",
        textSecondary: "#CCCCCC",
        textMuted: "#9CA3AF",
        accent: "#4CC2FF",
        accentHover: "#66CBFF",
        accentText: "#000000",
        accentLink: "#60CDFF",
        accentChipBg: "rgba(76, 194, 255, 0.08)",
        chipBg: "rgba(255,255,255,0.08)",
        buttonBg: "#333333",
        buttonHover: "#3E3E3E",
        buttonBorder: "rgba(255,255,255,0.1)",
        menuBg: "#2D2D30",
        danger: "#F87171",
        success: "#4ADE80",
      };
    }
    return {
      canvasBg: "#F7F7F7",
      surface: "#FFFFFF",
      surfaceHover: "#F3F4F6",
      surfaceSubtle: "#F3F3F3",
      inputBg: "#FFFFFF",
      inputBorder: "rgba(0,0,0,0.16)",
      border: "rgba(0,0,0,0.08)",
      divider: "rgba(0,0,0,0.09)",
      text: "#1A1A1A",
      textSecondary: "#374151",
      textMuted: "#6B7280",
      accent: "#0067B8",
      accentHover: "#005A9E",
      accentText: "#FFFFFF",
      accentLink: "#0067B8",
      accentChipBg: "rgba(0, 103, 184, 0.06)",
      chipBg: "rgba(0,0,0,0.06)",
      buttonBg: "#FFFFFF",
      buttonHover: "#F3F4F6",
      buttonBorder: "rgba(0,0,0,0.14)",
      menuBg: "#FFFFFF",
      danger: "#DC2626",
      success: "#16A34A",
    };
  }, [isDark]);

  const addFiles = (files: FileList | File[], forceType?: "media" | "file") => {
    const arr = Array.from(files);
    if (arr.length === 0) return;
    const mapped: AttachmentItem[] = arr.map((f) => {
      const isImage = f.type.startsWith("image/");
      const isMedia = forceType === "media" || isImage || f.type.startsWith("video/");
      const sizeStr =
        f.size >= 1024 * 1024
          ? `${(f.size / (1024 * 1024)).toFixed(1)} MB`
          : `${Math.max(1, Math.round(f.size / 1024))} KB`;
      return {
        id: `att-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        name: f.name || "pasted-image.png",
        size: sizeStr,
        type: isMedia ? "media" : "file",
        previewUrl: isImage ? URL.createObjectURL(f) : undefined,
      };
    });
    setAttachments((prev) => [...prev, ...mapped]);
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLDivElement>) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    const pastedFiles: File[] = [];
    for (let i = 0; i < items.length; i += 1) {
      const item = items[i];
      if (item && item.kind === "file") {
        const file = item.getAsFile();
        if (file) pastedFiles.push(file);
      }
    }
    if (pastedFiles.length > 0) {
      e.preventDefault();
      addFiles(pastedFiles, "media");
      showAppToast(`Attached ${pastedFiles.length} image(s) from clipboard`, {
        appName: "Feedback Hub",
      });
    }
  };

  const handleCaptureScreenshot = () => {
    try {
      const canvas = document.createElement("canvas");
      canvas.width = 640;
      canvas.height = 360;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.fillStyle = isDark ? "#1E222A" : "#EFF4FA";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = isDark ? "#2C313C" : "#FFFFFF";
        ctx.fillRect(28, 28, canvas.width - 56, canvas.height - 56);
        ctx.fillStyle = palette.accent;
        ctx.fillRect(28, 28, canvas.width - 56, 34);
        ctx.fillStyle = isDark ? "#000000" : "#FFFFFF";
        ctx.font = "600 14px 'Segoe UI', sans-serif";
        ctx.fillText("Sodium Workspace Screenshot Capture", 44, 50);
        ctx.fillStyle = isDark ? "#E5E7EB" : "#1F2937";
        ctx.font = "500 13px 'Segoe UI', sans-serif";
        ctx.fillText(`Captured: ${new Date().toLocaleString()}`, 44, 96);
        ctx.fillText(`Category: ${category || "Unselected"}`, 44, 122);
        ctx.fillText(`Viewport: ${window.innerWidth} x ${window.innerHeight}`, 44, 148);
        ctx.fillStyle = isDark ? "#9CA3AF" : "#6B7280";
        ctx.font = "400 12px 'Segoe UI', sans-serif";
        ctx.fillText(
          summary.trim()
            ? `Summary: ${summary.trim().slice(0, 64)}`
            : "Diagnostic snapshot attached",
          44,
          184,
        );
      }
      const dataUrl = canvas.toDataURL("image/png");
      const filename = `screenshot-${new Date().toISOString().slice(11, 19).replace(/:/g, "-")}.png`;
      setAttachments((prev) => [
        ...prev,
        {
          id: `att-shot-${Date.now()}`,
          name: filename,
          size: "42 KB",
          type: "media",
          previewUrl: dataUrl,
        },
      ]);
      showAppToast("Screenshot captured and attached", { appName: "Feedback Hub" });
    } catch {
      showAppToast("Unable to capture screenshot", { appName: "Feedback Hub" });
    }
  };

  const handleToggleRecordSteps = () => {
    if (!isRecordingSteps) {
      setRecordedStepCount(0);
      setIsRecordingSteps(true);
      showAppToast("Recording interaction steps... Click again to stop", {
        appName: "Feedback Hub",
      });
    } else {
      setIsRecordingSteps(false);
      const count = Math.max(1, recordedStepCount);
      setAttachments((prev) => [
        ...prev,
        {
          id: `att-steps-${Date.now()}`,
          name: `recorded-steps-${count}-actions.json`,
          size: "4 KB",
          type: "diagnostics",
        },
      ]);
      showAppToast(`Attached diagnostic trace (${count} recorded step(s))`, {
        appName: "Feedback Hub",
      });
    }
  };

  const handleSubmitFeedback = (e: React.FormEvent) => {
    e.preventDefault();
    if (!summary.trim() || !details.trim() || !category) return;
    setIsSubmitting(true);

    setTimeout(() => {
      const entry: FeedbackEntry = {
        id: `fb-${Date.now()}`,
        type: selectedKind,
        title: summary.trim(),
        description: details.trim(),
        category,
        status: "We've got it",
        isPublic: sharePublicly,
        votes: 1,
        upvotedByMe: true,
        comments: [],
        attachmentCount: attachments.length,
        attachmentNames: attachments.map((a) => a.name),
        savedDiagnostics: saveDiagnostics,
        createdAt: Date.now(),
        isMine: true,
      };

      setUserFeedbacks((prev) => [entry, ...prev]);

      if (saveDiagnostics) {
        try {
          const raw = localStorage.getItem(LOCAL_DIAGNOSTICS_KEY);
          const existing = raw ? JSON.parse(raw) : [];
          const nextDiagnostics = [
            {
              feedbackId: entry.id,
              title: entry.title,
              category: entry.category,
              attachments: attachments.map((a) => ({ name: a.name, size: a.size, type: a.type })),
              userAgent: navigator.userAgent,
              savedAt: Date.now(),
            },
            ...(Array.isArray(existing) ? existing : []),
          ].slice(0, 50);
          localStorage.setItem(LOCAL_DIAGNOSTICS_KEY, JSON.stringify(nextDiagnostics));
          setLocalDiagnosticsCount(nextDiagnostics.length);
        } catch {}
      }

      setIsSubmitting(false);
      setSubmittedEntry(entry);
      setSummary("");
      setDetails("");
      setCategory("");
      setAttachments([]);
      showAppToast(
        saveDiagnostics
          ? "Feedback submitted & local diagnostics saved"
          : "Feedback submitted successfully",
        { appName: "Feedback Hub" },
      );
    }, 350);
  };

  // Merge seeded community items with public user-submitted items
  const communityItems = useMemo<FeedbackEntry[]>(() => {
    const publicMine = userFeedbacks.filter((f) => f.isPublic);
    const merged = [...publicMine, ...SEEDED_COMMUNITY_FEEDBACKS];
    return merged.map((item) => {
      if (item.isMine) return item;
      const isUpvoted = communityInteractions.upvotedIds.includes(item.id);
      const extraComments = communityInteractions.commentsById[item.id] || [];
      return {
        ...item,
        upvotedByMe: isUpvoted,
        votes: item.votes + (isUpvoted ? 1 : 0),
        comments: [...item.comments, ...extraComments],
      };
    });
  }, [userFeedbacks, communityInteractions]);

  const handleToggleVote = (entry: FeedbackEntry) => {
    if (entry.isMine) {
      setUserFeedbacks((prev) =>
        prev.map((item) => {
          if (item.id !== entry.id) return item;
          const nextUp = !item.upvotedByMe;
          return {
            ...item,
            upvotedByMe: nextUp,
            votes: Math.max(0, item.votes + (nextUp ? 1 : -1)),
          };
        }),
      );
      return;
    }
    setCommunityInteractions((prev) => {
      const exists = prev.upvotedIds.includes(entry.id);
      return {
        ...prev,
        upvotedIds: exists
          ? prev.upvotedIds.filter((id) => id !== entry.id)
          : [...prev.upvotedIds, entry.id],
      };
    });
  };

  const handleAddComment = (entry: FeedbackEntry, text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    const newComment: FeedbackComment = {
      id: `cmt-${Date.now()}`,
      author: accountName,
      text: trimmed,
      createdAt: Date.now(),
    };
    if (entry.isMine) {
      setUserFeedbacks((prev) =>
        prev.map((item) =>
          item.id === entry.id ? { ...item, comments: [...item.comments, newComment] } : item,
        ),
      );
    } else {
      setCommunityInteractions((prev) => ({
        ...prev,
        commentsById: {
          ...prev.commentsById,
          [entry.id]: [...(prev.commentsById[entry.id] || []), newComment],
        },
      }));
    }
    showAppToast("Comment posted", { appName: "Feedback Hub" });
  };

  const handleDeleteUserFeedback = (id: string) => {
    setUserFeedbacks((prev) => prev.filter((item) => item.id !== id));
    showAppToast("Feedback deleted", { appName: "Feedback Hub" });
  };

  const handleTogglePublicVisibility = (id: string) => {
    setUserFeedbacks((prev) =>
      prev.map((item) => (item.id === id ? { ...item, isPublic: !item.isPublic } : item)),
    );
  };

  const handleReportAbuse = (id: string) => {
    setCommunityInteractions((prev) => ({
      ...prev,
      reportedIds: prev.reportedIds.includes(id) ? prev.reportedIds : [...prev.reportedIds, id],
    }));
    showAppToast("Report submitted for moderation review", { appName: "Feedback Hub" });
  };

  const handleShare = (entry: FeedbackEntry) => {
    const shareText = `[Feedback Hub] ${entry.title} (${formatKindLabel(entry.type)} · ${entry.category})`;
    try {
      void navigator.clipboard?.writeText(shareText);
    } catch {}
    showAppToast("Feedback details copied to clipboard", { appName: "Feedback Hub" });
  };

  const filteredCategories = useMemo(() => {
    const q = categorySearch.trim().toLowerCase();
    if (!q) return FEEDBACK_CATEGORIES;
    return FEEDBACK_CATEGORIES.filter((c) => c.toLowerCase().includes(q));
  }, [categorySearch]);

  const detailPromptLabel =
    selectedKind === "problem"
      ? "What did you dislike?"
      : selectedKind === "compliment"
        ? "What did you like?"
        : "Explain your suggestion";

  return (
    <div
      ref={rootRef}
      data-feedback-theme={settings.theme}
      style={{
        backgroundColor: isInsideWindowFrame ? "transparent" : palette.canvasBg,
        color: palette.text,
      }}
      className="w-full min-h-full select-none flex flex-col"
    >
      {/* Fallback top navigation when opened outside Windows mode frame */}
      {!isInsideWindowFrame && (
        <div
          style={{
            borderBottom: `1px solid ${palette.border}`,
            backgroundColor: palette.surfaceSubtle,
          }}
          className="px-4 sm:px-8 py-2.5 flex items-center gap-1.5 overflow-x-auto no-scrollbar shrink-0"
        >
          {(
            [
              { id: "home", label: "Home" },
              { id: "create", label: "Create new" },
            ] as const
          ).map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => switchTab(item.id)}
                style={{
                  backgroundColor: active ? palette.surface : "transparent",
                  color: active ? palette.text : palette.textMuted,
                  border: active ? `1px solid ${palette.border}` : "1px solid transparent",
                }}
                className="px-3 py-1.5 rounded-[6px] text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              >
                {item.label}
              </button>
            );
          })}

          <div
            role="separator"
            style={{ backgroundColor: palette.divider }}
            className="w-[1px] h-5 mx-1 shrink-0"
          />

          {(
            [
              { id: "community", label: "Community Feedback" },
              { id: "yours", label: "Your Feedback" },
              { id: "settings", label: "Settings" },
            ] as const
          ).map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => switchTab(item.id)}
                style={{
                  backgroundColor: active ? palette.surface : "transparent",
                  color: active ? palette.text : palette.textMuted,
                  border: active ? `1px solid ${palette.border}` : "1px solid transparent",
                }}
                className="px-3 py-1.5 rounded-[6px] text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              >
                {item.label}
              </button>
            );
          })}
        </div>
      )}

      {/* Main Content Container */}
      <div className="w-full max-w-[920px] mx-auto px-5 sm:px-10 py-6 sm:py-8 flex-1">
        <AnimatePresence mode="wait" initial={false} onExitComplete={scrollContainerToTop}>
          {/* TAB 1: HOME (Matches Screenshot 1) */}
          {activeTab === "home" && (
            <motion.div
              key="tab-home"
              initial={reduceMotion ? false : { opacity: 0, y: 52 }}
              animate={{ opacity: 1, y: 0 }}
              exit={
                reduceMotion
                  ? undefined
                  : {
                      opacity: 0,
                      y: -10,
                      transition: { duration: 0.11, ease: FEEDBACK_EXIT_EASE },
                    }
              }
              transition={reduceMotion ? { duration: 0 } : { duration: 0.34, ease: FEEDBACK_EASE }}
              className="space-y-6"
            >
              <div className="space-y-1.5">
                <p style={{ color: palette.textSecondary }} className="text-[13px] font-medium">
                  Hello {accountName}
                </p>
                <h1
                  style={{ color: palette.text }}
                  className="text-[28px] sm:text-[32px] font-semibold tracking-tight leading-tight"
                >
                  Help make Sodium better
                </h1>
                <p style={{ color: palette.textSecondary }} className="text-[14px] pt-1">
                  Select a feedback type to get started
                </p>
              </div>

              {/* 3 Feedback Type Tiles */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setSubmittedEntry(null);
                    switchTab("create", "suggestion");
                  }}
                  style={{
                    backgroundColor: palette.surface,
                    border: `1px solid ${palette.border}`,
                    color: palette.text,
                  }}
                  className="group rounded-[6px] py-7 px-4 flex flex-col items-center justify-center gap-3 cursor-pointer transition-all hover:brightness-105 active:scale-[0.99]"
                >
                  <SuggestionTileIcon isDark={isDark} />
                  <span className="text-[13.5px] font-semibold">Make a suggestion</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setSubmittedEntry(null);
                    switchTab("create", "problem");
                  }}
                  style={{
                    backgroundColor: palette.surface,
                    border: `1px solid ${palette.border}`,
                    color: palette.text,
                  }}
                  className="group rounded-[6px] py-7 px-4 flex flex-col items-center justify-center gap-3 cursor-pointer transition-all hover:brightness-105 active:scale-[0.99]"
                >
                  <ProblemTileIcon isDark={isDark} />
                  <span className="text-[13.5px] font-semibold">Report a problem</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setSubmittedEntry(null);
                    switchTab("create", "compliment");
                  }}
                  style={{
                    backgroundColor: palette.surface,
                    border: `1px solid ${palette.border}`,
                    color: palette.text,
                  }}
                  className="group rounded-[6px] py-7 px-4 flex flex-col items-center justify-center gap-3 cursor-pointer transition-all hover:brightness-105 active:scale-[0.99]"
                >
                  <ComplimentTileIcon isDark={isDark} />
                  <span className="text-[13.5px] font-semibold">Give a compliment</span>
                </button>
              </div>

              {/* Community Feedback Callout */}
              <div className="space-y-3 pt-1">
                <p style={{ color: palette.textSecondary }} className="text-[13px] leading-relaxed">
                  Or join the conversation in Community feedback, where you can search, upvote, and
                  comment on what others have already shared.
                </p>
                <button
                  type="button"
                  onClick={() => switchTab("community")}
                  style={{
                    backgroundColor: palette.buttonBg,
                    border: `1px solid ${palette.buttonBorder}`,
                    color: palette.text,
                  }}
                  className="inline-flex items-center gap-2 px-3.5 h-[32px] rounded-[5px] text-[12.5px] font-medium cursor-pointer transition-colors hover:opacity-90"
                >
                  <Globe className="w-4 h-4 opacity-85" />
                  <span>Go to Community feedback</span>
                </button>
              </div>

              {/* Additional Feedback and Support Options */}
              <div style={{ borderTop: `1px solid ${palette.divider}` }} className="pt-6 space-y-4">
                <h2 style={{ color: palette.text }} className="text-[18px] font-semibold">
                  Additional feedback and support options
                </h2>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-1">
                  <div className="space-y-2">
                    <div className="flex items-center gap-2.5">
                      <Headphones className="w-4 h-4 shrink-0 opacity-85" />
                      <h3 style={{ color: palette.text }} className="text-[13.5px] font-semibold">
                        Learn how to get help with Sodium
                      </h3>
                    </div>
                    <p
                      style={{ color: palette.textMuted }}
                      className="text-[12.5px] leading-relaxed"
                    >
                      If you&apos;d like some help with a problem or setting up your experience,
                      visit Sodium Support or our community Discord.
                    </p>
                    <a
                      href="https://discord.gg/wcdjaDDayK"
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{ color: palette.accentLink }}
                      className="inline-flex items-center gap-1.5 text-[12.5px] font-medium hover:underline"
                    >
                      <span>Go to Sodium Support</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {/* TAB 2: CREATE NEW (Matches Screenshot 3) */}
          {activeTab === "create" && (
            <motion.div
              key="tab-create"
              initial={reduceMotion ? false : { opacity: 0, y: 52 }}
              animate={{ opacity: 1, y: 0 }}
              exit={
                reduceMotion
                  ? undefined
                  : {
                      opacity: 0,
                      y: -10,
                      transition: { duration: 0.11, ease: FEEDBACK_EXIT_EASE },
                    }
              }
              transition={reduceMotion ? { duration: 0 } : { duration: 0.34, ease: FEEDBACK_EASE }}
              className="max-w-[700px] space-y-5"
              onPaste={handlePaste}
            >
              <div className="space-y-3">
                <h1
                  style={{ color: palette.text }}
                  className="text-[26px] sm:text-[28px] font-semibold tracking-tight"
                >
                  Submit feedback to Sodium
                </h1>

                {/* Compact Feedback Type Switcher */}
                <div className="flex flex-wrap items-center gap-2">
                  {(
                    [
                      { id: "suggestion", label: "Make a suggestion", icon: Lightbulb },
                      { id: "problem", label: "Report a problem", icon: AlertCircle },
                      { id: "compliment", label: "Give a compliment", icon: Star },
                    ] as const
                  ).map((item) => {
                    const active = selectedKind === item.id;
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setSelectedKind(item.id);
                          setSubmittedEntry(null);
                        }}
                        style={{
                          backgroundColor: active ? palette.accentChipBg : palette.surface,
                          border: `1px solid ${active ? palette.accent : palette.border}`,
                          color: active ? palette.accentLink : palette.textSecondary,
                        }}
                        className="inline-flex items-center gap-1.5 px-3 h-[30px] rounded-[5px] text-[12px] font-medium cursor-pointer transition-colors"
                      >
                        <Icon className="w-3.5 h-3.5" />
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {submittedEntry ? (
                <div
                  style={{
                    backgroundColor: palette.surface,
                    border: `1px solid ${palette.border}`,
                  }}
                  className="rounded-[8px] p-7 text-center space-y-4"
                >
                  <div
                    style={{
                      backgroundColor: isDark
                        ? "rgba(74, 222, 128, 0.14)"
                        : "rgba(22, 163, 74, 0.12)",
                      color: palette.success,
                    }}
                    className="w-12 h-12 rounded-full mx-auto flex items-center justify-center"
                  >
                    <CheckCircle2 className="w-6 h-6" />
                  </div>
                  <div className="space-y-1">
                    <h2 style={{ color: palette.text }} className="text-[18px] font-semibold">
                      Thank you for your feedback!
                    </h2>
                    <p
                      style={{ color: palette.textMuted }}
                      className="text-[13px] max-w-md mx-auto"
                    >
                      &ldquo;{submittedEntry.title}&rdquo; has been saved to Your Feedback
                      {submittedEntry.isPublic ? " and shared in Community Feedback" : ""}.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={() => switchTab("yours")}
                      style={{
                        backgroundColor: palette.accent,
                        color: palette.accentText,
                      }}
                      className="fluent-btn-primary px-4 h-[32px] rounded-[5px] text-[12.5px] font-semibold border-none cursor-pointer"
                    >
                      View in Your Feedback
                    </button>
                    {submittedEntry.isPublic && (
                      <button
                        type="button"
                        onClick={() => switchTab("community")}
                        style={{
                          backgroundColor: palette.buttonBg,
                          border: `1px solid ${palette.buttonBorder}`,
                          color: palette.text,
                        }}
                        className="px-4 h-[32px] rounded-[5px] text-[12.5px] font-medium cursor-pointer"
                      >
                        Go to Community Feedback
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setSubmittedEntry(null)}
                      style={{
                        backgroundColor: palette.buttonBg,
                        border: `1px solid ${palette.buttonBorder}`,
                        color: palette.text,
                      }}
                      className="inline-flex items-center gap-1.5 px-3.5 h-[32px] rounded-[5px] text-[12.5px] font-medium cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Submit another</span>
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmitFeedback} className="space-y-4">
                  {/* 1. Summarize your feedback */}
                  <div className="space-y-1.5">
                    <label
                      htmlFor="fb-summary-input"
                      style={{ color: palette.text }}
                      className="block text-[13px] font-semibold"
                    >
                      Summarize your feedback <span className="text-rose-500">*</span>
                    </label>
                    <input
                      id="fb-summary-input"
                      type="text"
                      required
                      maxLength={140}
                      value={summary}
                      onChange={(e) => setSummary(e.target.value)}
                      placeholder="Provide a quick summary"
                      style={{
                        backgroundColor: palette.inputBg,
                        border: `1px solid ${palette.inputBorder}`,
                        color: palette.text,
                      }}
                      className="w-full h-[34px] px-3 rounded-[4px] text-[13px] outline-none transition-colors focus:ring-1 focus:ring-[#4CC2FF]"
                    />
                  </div>

                  {/* 2. What did you dislike? / Explain */}
                  <div className="space-y-1.5">
                    <label
                      htmlFor="fb-details-input"
                      style={{ color: palette.text }}
                      className="block text-[13px] font-semibold"
                    >
                      {detailPromptLabel} <span className="text-rose-500">*</span>
                    </label>
                    <textarea
                      id="fb-details-input"
                      required
                      rows={5}
                      value={details}
                      onChange={(e) => setDetails(e.target.value)}
                      placeholder="Do not include any private or sensitive information."
                      style={{
                        backgroundColor: palette.inputBg,
                        border: `1px solid ${palette.inputBorder}`,
                        color: palette.text,
                      }}
                      className="w-full p-3 rounded-[4px] text-[13px] outline-none resize-y transition-colors focus:ring-1 focus:ring-[#4CC2FF]"
                    />
                  </div>

                  {/* 3. Select a category */}
                  <div className="space-y-1.5" ref={categoryBoxRef}>
                    <label
                      style={{ color: palette.text }}
                      className="block text-[13px] font-semibold"
                    >
                      Select a category <span className="text-rose-500">*</span>
                    </label>
                    <div className="relative max-w-[340px]">
                      <button
                        type="button"
                        onClick={() => setCategoryDropdownOpen((v) => !v)}
                        style={{
                          backgroundColor: palette.inputBg,
                          border: `1px solid ${palette.inputBorder}`,
                          color: category ? palette.text : palette.textMuted,
                        }}
                        className="w-full h-[34px] px-3 rounded-[4px] text-[13px] flex items-center justify-between gap-2 cursor-pointer text-left"
                      >
                        <span className="truncate">{category || "Search or select an option"}</span>
                        <ChevronDown className="w-4 h-4 shrink-0 opacity-70" />
                      </button>

                      {categoryDropdownOpen && (
                        <div
                          style={{
                            backgroundColor: palette.menuBg,
                            border: `1px solid ${palette.inputBorder}`,
                            color: palette.text,
                          }}
                          className="absolute left-0 right-0 mt-1 rounded-[6px] shadow-xl z-30 overflow-hidden"
                        >
                          <div
                            style={{ borderBottom: `1px solid ${palette.border}` }}
                            className="p-2"
                          >
                            <div
                              className={`app-search-box ${
                                isDark ? "app-search-box--dark" : "app-search-box--light"
                              } relative w-full h-[30px] px-2.5 rounded-[6px] flex items-center gap-2 transition-colors`}
                            >
                              <FluentSearchIcon className="w-[15px] h-[15px] shrink-0 pointer-events-none" />
                              <input
                                type="text"
                                autoFocus
                                value={categorySearch}
                                onChange={(e) => setCategorySearch(e.target.value)}
                                placeholder="Search categories..."
                                style={{ color: palette.text }}
                                className="flex-1 min-w-0 !bg-transparent text-[12px] !outline-none !border-none !border-b-0 !shadow-none"
                              />
                            </div>
                          </div>
                          <div className="max-h-48 overflow-y-auto py-1">
                            {filteredCategories.length === 0 ? (
                              <div
                                style={{ color: palette.textMuted }}
                                className="px-3 py-2 text-[12px]"
                              >
                                No matching category
                              </div>
                            ) : (
                              filteredCategories.map((cat) => {
                                const selected = category === cat;
                                return (
                                  <button
                                    key={cat}
                                    type="button"
                                    onClick={() => {
                                      setCategory(cat);
                                      setCategoryDropdownOpen(false);
                                      setCategorySearch("");
                                    }}
                                    style={{
                                      backgroundColor: selected
                                        ? palette.accentChipBg
                                        : "transparent",
                                      color: palette.text,
                                    }}
                                    className="w-full px-3 py-1.5 text-left text-[12.5px] flex items-center justify-between cursor-pointer border-none hover:opacity-85"
                                  >
                                    <span>{cat}</span>
                                    {selected && (
                                      <Check
                                        className="w-3.5 h-3.5"
                                        style={{ color: palette.accentLink }}
                                      />
                                    )}
                                  </button>
                                );
                              })
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* 4. Add more details (Drag & drop / Paste / Capture / Record / Attach) */}
                  <div
                    onDragOver={(e) => {
                      e.preventDefault();
                      setIsDragOver(true);
                    }}
                    onDragLeave={() => setIsDragOver(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setIsDragOver(false);
                      if (e.dataTransfer.files?.length) {
                        addFiles(e.dataTransfer.files);
                      }
                    }}
                    style={{
                      borderColor: isDragOver ? palette.accent : "transparent",
                      backgroundColor: isDragOver ? palette.accentChipBg : "transparent",
                    }}
                    className="space-y-2 rounded-[6px] border border-dashed transition-colors py-1"
                  >
                    <div style={{ color: palette.text }} className="text-[13px] font-semibold">
                      Add more details
                    </div>
                    <p style={{ color: palette.textMuted }} className="text-[12px]">
                      Drag and drop files here or paste an image from your clipboard
                    </p>

                    <input
                      ref={fileInputRef}
                      type="file"
                      multiple
                      className="hidden"
                      onChange={(e) => {
                        if (e.target.files) addFiles(e.target.files, "file");
                        e.target.value = "";
                      }}
                    />
                    <input
                      ref={mediaInputRef}
                      type="file"
                      accept="image/*,video/*"
                      multiple
                      className="hidden"
                      onChange={(e) => {
                        if (e.target.files) addFiles(e.target.files, "media");
                        e.target.value = "";
                      }}
                    />

                    <div className="flex flex-wrap items-center gap-2 pt-0.5">
                      <button
                        type="button"
                        onClick={handleCaptureScreenshot}
                        style={{
                          backgroundColor: palette.buttonBg,
                          border: `1px solid ${palette.buttonBorder}`,
                          color: palette.text,
                        }}
                        className="inline-flex items-center gap-2 px-3.5 h-[32px] rounded-[5px] text-[12.5px] font-medium cursor-pointer transition-colors hover:opacity-90"
                      >
                        <Camera className="w-3.5 h-3.5 opacity-85" />
                        <span>Capture screenshot</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleToggleRecordSteps}
                        style={{
                          backgroundColor: isRecordingSteps
                            ? palette.accentChipBg
                            : palette.buttonBg,
                          border: `1px solid ${
                            isRecordingSteps ? palette.accent : palette.buttonBorder
                          }`,
                          color: isRecordingSteps ? palette.accentLink : palette.text,
                        }}
                        className="inline-flex items-center gap-2 px-3.5 h-[32px] rounded-[5px] text-[12.5px] font-medium cursor-pointer transition-colors hover:opacity-90"
                      >
                        <Activity className="w-3.5 h-3.5 opacity-85" />
                        <span>
                          {isRecordingSteps
                            ? `Stop recording (${recordedStepCount})`
                            : "Record steps"}
                        </span>
                      </button>

                      {/* Split Attach file button */}
                      <div className="relative inline-flex" ref={attachMenuRef}>
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          style={{
                            backgroundColor: palette.buttonBg,
                            border: `1px solid ${palette.buttonBorder}`,
                            color: palette.text,
                          }}
                          className="inline-flex items-center gap-2 px-3.5 h-[32px] rounded-l-[5px] text-[12.5px] font-medium cursor-pointer transition-colors hover:opacity-90"
                        >
                          <Paperclip className="w-3.5 h-3.5 opacity-85" />
                          <span>Attach file</span>
                        </button>
                        <button
                          type="button"
                          aria-label="More attachment options"
                          onClick={() => setAttachMenuOpen((v) => !v)}
                          style={{
                            backgroundColor: palette.buttonBg,
                            border: `1px solid ${palette.buttonBorder}`,
                            borderLeft: "none",
                            color: palette.text,
                          }}
                          className="inline-flex items-center justify-center w-[28px] h-[32px] rounded-r-[5px] cursor-pointer transition-colors hover:opacity-90"
                        >
                          <ChevronDown className="w-3.5 h-3.5 opacity-80" />
                        </button>

                        <AnimatePresence>
                          {attachMenuOpen && (
                            <div className="absolute left-0 top-full mt-1 z-30 pointer-events-auto">
                              <motion.div
                                {...getContextMenuMotionProps(animateContextualMenus)}
                                style={{
                                  border: `1px solid ${palette.inputBorder}`,
                                  color: palette.text,
                                }}
                                className="winui-flyout-surface w-44 rounded-[6px] shadow-xl py-1"
                              >
                                <button
                                  type="button"
                                  onClick={() => {
                                    setAttachMenuOpen(false);
                                    fileInputRef.current?.click();
                                  }}
                                  style={{ color: palette.text }}
                                  className="w-full px-3 py-1.5 text-left text-[12.5px] flex items-center gap-2 bg-transparent border-none cursor-pointer hover:opacity-80"
                                >
                                  <Paperclip className="w-3.5 h-3.5" />
                                  <span>Attach any file</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setAttachMenuOpen(false);
                                    mediaInputRef.current?.click();
                                  }}
                                  style={{ color: palette.text }}
                                  className="w-full px-3 py-1.5 text-left text-[12.5px] flex items-center gap-2 bg-transparent border-none cursor-pointer hover:opacity-80"
                                >
                                  <ImageIcon className="w-3.5 h-3.5" />
                                  <span>Attach screenshot / media</span>
                                </button>
                              </motion.div>
                            </div>
                          )}
                        </AnimatePresence>
                      </div>
                    </div>

                    {attachments.length > 0 && (
                      <div className="flex flex-wrap gap-2 pt-2">
                        {attachments.map((att) => (
                          <div
                            key={att.id}
                            style={{
                              backgroundColor: palette.surface,
                              border: `1px solid ${palette.border}`,
                              color: palette.text,
                            }}
                            className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-[5px] text-[12px]"
                          >
                            {att.previewUrl ? (
                              <img
                                src={att.previewUrl}
                                alt={att.name}
                                className="w-5 h-5 rounded-[3px] object-cover shrink-0"
                              />
                            ) : att.type === "diagnostics" ? (
                              <Activity
                                className="w-3.5 h-3.5 shrink-0"
                                style={{ color: palette.accentLink }}
                              />
                            ) : (
                              <Paperclip
                                className="w-3.5 h-3.5 shrink-0"
                                style={{ color: palette.accentLink }}
                              />
                            )}
                            <span className="truncate max-w-[170px]">{att.name}</span>
                            <span style={{ color: palette.textMuted }} className="text-[11px]">
                              ({att.size})
                            </span>
                            <button
                              type="button"
                              aria-label={`Remove ${att.name}`}
                              onClick={() =>
                                setAttachments((prev) => prev.filter((item) => item.id !== att.id))
                              }
                              style={{ color: palette.textMuted }}
                              className="p-0.5 bg-transparent border-none cursor-pointer hover:opacity-75"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Checkmarks respecting Advanced Options defaults */}
                  <div className="space-y-2 pt-1">
                    <FluentCheckbox
                      checked={sharePublicly}
                      onChange={() => setSharePublicly((v) => !v)}
                      label="Share this feedback publicly in Community feedback"
                      palette={palette}
                    />
                    <FluentCheckbox
                      checked={saveDiagnostics}
                      onChange={() => setSaveDiagnostics((v) => !v)}
                      label="Save a local copy of diagnostics created when creating feedback"
                      palette={palette}
                    />
                  </div>

                  {/* Privacy Statement */}
                  <p style={{ color: palette.textMuted }} className="text-[11.5px] leading-relaxed">
                    Sodium may contact you about your feedback. When you send us this feedback, you
                    agree we may use this information — which might include diagnostic data — to
                    help improve Sodium apps and services.
                  </p>

                  {/* Submit / Cancel Buttons */}
                  <div className="flex items-center gap-2.5 pt-1">
                    <button
                      type="submit"
                      disabled={isSubmitting || !summary.trim() || !details.trim() || !category}
                      style={{
                        backgroundColor: palette.accent,
                        color: palette.accentText,
                      }}
                      className="fluent-btn-primary px-7 h-[32px] rounded-[5px] text-[12.5px] font-semibold border-none cursor-pointer transition-opacity disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      {isSubmitting ? "Submitting..." : "Submit"}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSummary("");
                        setDetails("");
                        setCategory("");
                        setAttachments([]);
                        switchTab("home");
                      }}
                      style={{
                        backgroundColor: palette.buttonBg,
                        border: `1px solid ${palette.buttonBorder}`,
                        color: palette.text,
                      }}
                      className="px-7 h-[32px] rounded-[5px] text-[12.5px] font-medium cursor-pointer transition-colors hover:opacity-90"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}
            </motion.div>
          )}

          {/* TAB 3: COMMUNITY FEEDBACK (Matches Screenshot 2) */}
          {activeTab === "community" && (
            <FeedbackCollectionView
              key="tab-community"
              heading="Community feedback"
              items={communityItems}
              isMineView={false}
              palette={palette}
              isDark={isDark}
              reduceAllMotion={reduceMotion}
              animateContextualMenus={animateContextualMenus}
              reportedIds={communityInteractions.reportedIds}
              onNewFeedback={(kind) => {
                setSubmittedEntry(null);
                switchTab("create", kind);
              }}
              onToggleVote={handleToggleVote}
              onAddComment={handleAddComment}
              onShare={handleShare}
              onReportAbuse={handleReportAbuse}
            />
          )}

          {/* TAB 4: YOUR FEEDBACK (Identical Layout to Tab 3) */}
          {activeTab === "yours" && (
            <FeedbackCollectionView
              key="tab-yours"
              heading="Your feedback"
              items={userFeedbacks}
              isMineView={true}
              palette={palette}
              isDark={isDark}
              reduceAllMotion={reduceMotion}
              animateContextualMenus={animateContextualMenus}
              reportedIds={[]}
              onNewFeedback={(kind) => {
                setSubmittedEntry(null);
                switchTab("create", kind);
              }}
              onToggleVote={handleToggleVote}
              onAddComment={handleAddComment}
              onShare={handleShare}
              onDelete={handleDeleteUserFeedback}
              onToggleVisibility={handleTogglePublicVisibility}
            />
          )}

          {/* SETTINGS TAB */}
          {activeTab === "settings" && (
            <motion.div
              key="tab-settings"
              initial={reduceMotion ? false : { opacity: 0, y: 52 }}
              animate={{ opacity: 1, y: 0 }}
              exit={
                reduceMotion
                  ? undefined
                  : {
                      opacity: 0,
                      y: -10,
                      transition: { duration: 0.11, ease: FEEDBACK_EXIT_EASE },
                    }
              }
              transition={reduceMotion ? { duration: 0 } : { duration: 0.34, ease: FEEDBACK_EASE }}
              className="max-w-[660px] space-y-7"
            >
              <h1
                style={{ color: palette.text }}
                className="text-[26px] sm:text-[28px] font-semibold tracking-tight"
              >
                Settings
              </h1>

              {/* General Theme: Light / Dark Radio Buttons (changes the entire OS theme) */}
              <section className="space-y-3">
                <div className="space-y-0.5">
                  <h2 style={{ color: palette.text }} className="text-[16px] font-semibold">
                    General theme
                  </h2>
                  <p style={{ color: palette.textMuted }} className="text-[12.5px]">
                    Changes the theme across Feedback Hub and your entire Sodium OS desktop.
                  </p>
                </div>

                <div role="radiogroup" aria-label="General theme" className="space-y-2.5 pt-1">
                  {(
                    [
                      { value: "light", label: "Day" },
                      { value: "dark", label: "Night" },
                    ] as const
                  ).map((opt) => {
                    const selected = settings.theme === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        onClick={() => updateSetting("theme", opt.value)}
                        className="flex items-center gap-3 bg-transparent border-none p-0 cursor-pointer text-left"
                      >
                        <span
                          style={{
                            borderColor: selected ? palette.accent : palette.textMuted,
                            backgroundColor: selected ? palette.accent : "transparent",
                          }}
                          className="w-[18px] h-[18px] rounded-full border-[1.5px] flex items-center justify-center transition-colors shrink-0"
                        >
                          {selected && (
                            <span
                              style={{ backgroundColor: palette.accentText }}
                              className="w-[8px] h-[8px] rounded-full"
                            />
                          )}
                        </span>
                        <span style={{ color: palette.text }} className="text-[13.5px] font-normal">
                          {opt.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Advanced Options (Checkmarks) */}
              <section
                style={{ borderTop: `1px solid ${palette.divider}` }}
                className="pt-6 space-y-3.5"
              >
                <h2 style={{ color: palette.text }} className="text-[16px] font-semibold">
                  Advanced options
                </h2>

                <div className="space-y-3 pt-0.5">
                  <FluentCheckbox
                    checked={feedbackPrefs.sharePubliclyByDefault}
                    onChange={() =>
                      updateAppPreferenceSection("feedback", (prev) => ({
                        ...prev,
                        sharePubliclyByDefault: !prev.sharePubliclyByDefault,
                      }))
                    }
                    label="Share created feedback publicly by default"
                    palette={palette}
                  />

                  <FluentCheckbox
                    checked={feedbackPrefs.defaultSaveDiagnostics}
                    onChange={() =>
                      updateAppPreferenceSection("feedback", (prev) => ({
                        ...prev,
                        defaultSaveDiagnostics: !prev.defaultSaveDiagnostics,
                      }))
                    }
                    label="Save a local copy of diagnostics created when creating feedback"
                    palette={palette}
                  />
                </div>
              </section>

              {/* Local Data & Info */}
              <section
                style={{ borderTop: `1px solid ${palette.divider}` }}
                className="pt-6 space-y-3"
              >
                <h2 style={{ color: palette.text }} className="text-[15px] font-semibold">
                  Local data &amp; diagnostics
                </h2>
                <p style={{ color: palette.textMuted }} className="text-[12.5px] tabular-nums">
                  {userFeedbacks.length} submission(s) saved locally · {localDiagnosticsCount}{" "}
                  diagnostics copy(ies) stored
                </p>
                <div className="flex flex-wrap items-center gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setUserFeedbacks([]);
                      try {
                        localStorage.removeItem(USER_FEEDBACKS_KEY);
                        localStorage.removeItem(LOCAL_DIAGNOSTICS_KEY);
                      } catch {}
                      setLocalDiagnosticsCount(0);
                      showAppToast("Cleared local submissions and diagnostics", {
                        appName: "Feedback Hub",
                      });
                    }}
                    style={{
                      backgroundColor: palette.buttonBg,
                      border: `1px solid ${palette.buttonBorder}`,
                      color: palette.text,
                    }}
                    className="px-3.5 h-[30px] rounded-[5px] text-[12px] font-medium cursor-pointer"
                  >
                    Clear local feedback &amp; diagnostics
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      resetAppPreferenceSection("feedback");
                      showAppToast("Feedback Hub settings restored to defaults", {
                        appName: "Feedback Hub",
                      });
                    }}
                    style={{
                      backgroundColor: palette.buttonBg,
                      border: `1px solid ${palette.buttonBorder}`,
                      color: palette.text,
                    }}
                    className="px-3.5 h-[30px] rounded-[5px] text-[12px] font-medium cursor-pointer"
                  >
                    Reset settings
                  </button>
                </div>
              </section>

              {/* About */}
              <section
                style={{ borderTop: `1px solid ${palette.divider}` }}
                className="pt-6 space-y-2.5"
              >
                <h2 style={{ color: palette.text }} className="text-[16px] font-semibold">
                  About
                </h2>

                <div
                  style={{
                    backgroundColor: palette.surface,
                    border: `1px solid ${palette.border}`,
                  }}
                  className="rounded-[8px] overflow-hidden divide-y divide-black/[0.06] dark:divide-white/[0.07]"
                >
                  <button
                    type="button"
                    onClick={() => setAboutExpanded((v) => !v)}
                    style={{ color: palette.text }}
                    className="w-full px-4 py-3.5 flex items-center justify-between gap-4 hover:bg-black/[0.03] dark:hover:bg-white/[0.04] cursor-pointer border-none bg-transparent text-left"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <Info className="w-4 h-4 shrink-0" />
                      <div className="min-w-0">
                        <div className="text-[13.5px] font-medium">Feedback Hub</div>
                        <div
                          style={{ color: palette.textMuted }}
                          className="text-[11.5px] tabular-nums"
                        >
                          Version: 27.27001.0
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
                        onClick={() => navigate?.("/project-odion")}
                        style={{ color: palette.text }}
                        className="w-full px-11 py-3 flex items-center justify-between text-[13px] hover:bg-black/[0.03] dark:hover:bg-white/[0.04] cursor-pointer border-none bg-transparent text-left"
                      >
                        <span>Open Preferences</span>
                        <ExternalLink className="w-3.5 h-3.5 opacity-60 shrink-0" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          resetAppPreferenceSection("feedback");
                          showAppToast("Feedback Hub settings restored to defaults", {
                            appName: "Feedback Hub",
                          });
                        }}
                        style={{ color: palette.text }}
                        className="w-full px-11 py-3 flex items-center justify-between text-[13px] hover:bg-black/[0.03] dark:hover:bg-white/[0.04] cursor-pointer border-none bg-transparent text-left"
                      >
                        <span>Restore default Feedback Hub preferences</span>
                        <ExternalLink className="w-3.5 h-3.5 opacity-60 shrink-0" />
                      </button>
                    </>
                  )}
                </div>
              </section>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

interface PaletteTokens {
  canvasBg: string;
  surface: string;
  surfaceHover: string;
  surfaceSubtle: string;
  inputBg: string;
  inputBorder: string;
  border: string;
  divider: string;
  text: string;
  textSecondary: string;
  textMuted: string;
  accent: string;
  accentHover: string;
  accentText: string;
  accentLink: string;
  accentChipBg: string;
  chipBg: string;
  buttonBg: string;
  buttonHover: string;
  buttonBorder: string;
  menuBg: string;
  danger: string;
  success: string;
}

const FluentCheckbox: React.FC<{
  checked: boolean;
  onChange: () => void;
  label: string;
  palette: PaletteTokens;
}> = ({ checked, onChange, label, palette }) => (
  <button
    type="button"
    role="checkbox"
    aria-checked={checked}
    onClick={onChange}
    className="flex items-start gap-2.5 bg-transparent border-none p-0 cursor-pointer text-left"
  >
    <span
      data-checked={checked ? "true" : "false"}
      style={{
        backgroundColor: checked ? palette.accent : "transparent",
        borderColor: checked ? palette.accent : palette.textMuted,
        color: palette.accentText,
      }}
      className="feedback-checkbox-box mt-0.5 w-[18px] h-[18px] rounded-[4px] border-[1.5px] flex items-center justify-center shrink-0 transition-colors"
    >
      {checked && <Check className="w-3.5 h-3.5 stroke-[2.6]" />}
    </span>
    <span style={{ color: palette.text }} className="text-[13px] leading-snug">
      {label}
    </span>
  </button>
);

interface FeedbackCollectionViewProps {
  heading: string;
  items: FeedbackEntry[];
  isMineView: boolean;
  palette: PaletteTokens;
  isDark: boolean;
  reduceAllMotion?: boolean;
  animateContextualMenus?: boolean;
  reportedIds: string[];
  onNewFeedback: (kind?: FeedbackKind) => void;
  onToggleVote: (entry: FeedbackEntry) => void;
  onAddComment: (entry: FeedbackEntry, text: string) => void;
  onShare: (entry: FeedbackEntry) => void;
  onReportAbuse?: (id: string) => void;
  onDelete?: (id: string) => void;
  onToggleVisibility?: (id: string) => void;
}

const FeedbackCollectionView: React.FC<FeedbackCollectionViewProps> = ({
  heading,
  items,
  isMineView,
  palette,
  isDark,
  reduceAllMotion = false,
  animateContextualMenus = true,
  reportedIds,
  onNewFeedback,
  onToggleVote,
  onAddComment,
  onShare,
  onReportAbuse,
  onDelete,
  onToggleVisibility,
}) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<SortOption>("upvotes");
  const [sortMenuOpen, setSortMenuOpen] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [newMenuOpen, setNewMenuOpen] = useState(false);

  const [typeFilter, setTypeFilter] = useState<"all" | FeedbackKind>("all");
  const [statusFilter, setStatusFilter] = useState<"all" | FeedbackStatus>("all");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");

  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});

  const sortRef = useRef<HTMLDivElement | null>(null);
  const filtersRef = useRef<HTMLDivElement | null>(null);
  const newBtnRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onMouseDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (sortRef.current && !sortRef.current.contains(target)) setSortMenuOpen(false);
      if (filtersRef.current && !filtersRef.current.contains(target)) setFiltersOpen(false);
      if (newBtnRef.current && !newBtnRef.current.contains(target)) setNewMenuOpen(false);
    };
    document.addEventListener("mousedown", onMouseDown);
    return () => document.removeEventListener("mousedown", onMouseDown);
  }, []);

  const activeFilterCount =
    (typeFilter !== "all" ? 1 : 0) +
    (statusFilter !== "all" ? 1 : 0) +
    (categoryFilter !== "all" ? 1 : 0);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = items.filter((item) => {
      if (typeFilter !== "all" && item.type !== typeFilter) return false;
      if (statusFilter !== "all" && item.status !== statusFilter) return false;
      if (categoryFilter !== "all" && item.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
      );
    });

    return [...list].sort((a, b) => {
      if (sortBy === "recent") return b.createdAt - a.createdAt;
      if (sortBy === "comments") return b.comments.length - a.comments.length;
      return b.votes - a.votes;
    });
  }, [items, searchQuery, typeFilter, statusFilter, categoryFilter, sortBy]);

  const sortLabel =
    sortBy === "upvotes" ? "Upvotes" : sortBy === "recent" ? "Most recent" : "Most comments";

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <motion.div
      initial={reduceAllMotion ? false : { opacity: 0, y: 52 }}
      animate={{ opacity: 1, y: 0 }}
      exit={
        reduceAllMotion
          ? undefined
          : {
              opacity: 0,
              y: -10,
              transition: { duration: 0.11, ease: FEEDBACK_EXIT_EASE },
            }
      }
      transition={reduceAllMotion ? { duration: 0 } : { duration: 0.34, ease: FEEDBACK_EASE }}
      className="space-y-4"
    >
      {/* Header Row: Title + Split "New feedback" button */}
      <div className="flex items-center justify-between gap-4">
        <h1
          style={{ color: palette.text }}
          className="text-[26px] sm:text-[28px] font-semibold tracking-tight"
        >
          {heading}
        </h1>

        <div className="relative inline-flex shrink-0" ref={newBtnRef}>
          <button
            type="button"
            onClick={() => onNewFeedback()}
            style={{
              backgroundColor: palette.accent,
              color: palette.accentText,
            }}
            className="fluent-btn-primary feedback-split-left inline-flex items-center gap-2 px-3.5 h-[32px] rounded-l-[5px] text-[12.5px] font-semibold border-none cursor-pointer transition-opacity hover:opacity-90 whitespace-nowrap shrink-0"
          >
            <SquarePen className="w-3.5 h-3.5" />
            <span>New feedback</span>
          </button>
          <button
            type="button"
            aria-label="New feedback options"
            onClick={() => setNewMenuOpen((v) => !v)}
            style={{
              backgroundColor: palette.accent,
              color: palette.accentText,
              borderLeft: isDark
                ? "1px solid rgba(0,0,0,0.22)"
                : "1px solid rgba(255,255,255,0.28)",
            }}
            className="fluent-btn-primary feedback-split-right inline-flex items-center justify-center w-[28px] h-[32px] rounded-r-[5px] border-none cursor-pointer transition-opacity hover:opacity-90"
          >
            <ChevronDown className="w-3.5 h-3.5" />
          </button>

          <AnimatePresence>
            {newMenuOpen && (
              <div className="absolute right-0 top-full mt-1 z-30 pointer-events-auto">
                <motion.div
                  {...getContextMenuMotionProps(animateContextualMenus)}
                  style={{
                    border: `1px solid ${palette.inputBorder}`,
                    color: palette.text,
                  }}
                  className="winui-flyout-surface w-48 rounded-[6px] shadow-xl py-1"
                >
                  {(
                    [
                      { id: "suggestion", label: "Make a suggestion", icon: Lightbulb },
                      { id: "problem", label: "Report a problem", icon: AlertCircle },
                      { id: "compliment", label: "Give a compliment", icon: Star },
                    ] as const
                  ).map((opt) => {
                    const Icon = opt.icon;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          setNewMenuOpen(false);
                          onNewFeedback(opt.id);
                        }}
                        style={{ color: palette.text }}
                        className="w-full px-3 py-1.5 text-left text-[12.5px] flex items-center gap-2 bg-transparent border-none cursor-pointer hover:opacity-80"
                      >
                        <Icon className="w-3.5 h-3.5" />
                        <span>{opt.label}</span>
                      </button>
                    );
                  })}
                </motion.div>
              </div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Search + Sort by + Filters Row */}
      <div className="flex flex-wrap items-center gap-2.5">
        {/* Search Input */}
        <div
          className={`app-search-box ${
            isDark ? "app-search-box--dark" : "app-search-box--light"
          } relative flex-1 min-w-[200px] h-[34px] px-3 rounded-[6px] flex items-center gap-2 transition-colors`}
        >
          <FluentSearchIcon className="w-[15px] h-[15px] shrink-0 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search"
            aria-label={`Search ${heading}`}
            style={{ color: palette.text }}
            className="flex-1 min-w-0 !bg-transparent text-[13px] !outline-none !border-none !border-b-0 !shadow-none"
          />
          {searchQuery && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => setSearchQuery("")}
              style={{ color: palette.textMuted }}
              className="p-0.5 rounded hover:bg-black/10 dark:hover:bg-white/10 bg-transparent border-none cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Sort by */}
        <div className="flex items-center gap-2 relative" ref={sortRef}>
          <span
            style={{ color: palette.textSecondary }}
            className="text-[12.5px] whitespace-nowrap"
          >
            Sort by:
          </span>
          <button
            type="button"
            onClick={() => setSortMenuOpen((v) => !v)}
            style={{
              backgroundColor: palette.buttonBg,
              border: `1px solid ${palette.buttonBorder}`,
              color: palette.text,
            }}
            className="h-[34px] px-3 rounded-[4px] text-[12.5px] inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <span>{sortLabel}</span>
            <ChevronDown className="w-3.5 h-3.5 opacity-75" />
          </button>

          <AnimatePresence>
            {sortMenuOpen && (
              <div className="absolute right-0 top-full mt-1 z-30 pointer-events-auto">
                <motion.div
                  {...getContextMenuMotionProps(animateContextualMenus)}
                  style={{
                    border: `1px solid ${palette.inputBorder}`,
                    color: palette.text,
                  }}
                  className="winui-flyout-surface w-40 rounded-[6px] shadow-xl py-1"
                >
                  {(
                    [
                      { id: "upvotes", label: "Upvotes" },
                      { id: "recent", label: "Most recent" },
                      { id: "comments", label: "Most comments" },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      data-winui-dropdown-item="true"
                      data-selected={sortBy === opt.id}
                      onClick={() => {
                        setSortBy(opt.id);
                        setSortMenuOpen(false);
                      }}
                      style={{
                        backgroundColor: sortBy === opt.id ? palette.accentChipBg : "transparent",
                        color: palette.text,
                      }}
                      className="w-full px-3 py-1.5 text-left text-[12.5px] flex items-center justify-between bg-transparent border-none cursor-pointer"
                    >
                      <span>{opt.label}</span>
                      {sortBy === opt.id && (
                        <Check
                          className="w-3.5 h-3.5 winui-classic-check"
                          style={{ color: palette.accentLink }}
                        />
                      )}
                    </button>
                  ))}
                </motion.div>
              </div>
            )}
          </AnimatePresence>
        </div>

        {/* Filters */}
        <div className="relative" ref={filtersRef}>
          <button
            type="button"
            onClick={() => setFiltersOpen((v) => !v)}
            style={{
              backgroundColor: activeFilterCount > 0 ? palette.accentChipBg : palette.buttonBg,
              border: `1px solid ${activeFilterCount > 0 ? palette.accent : palette.buttonBorder}`,
              color: palette.text,
            }}
            className="h-[34px] px-3 rounded-[4px] text-[12.5px] inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 opacity-80" />
            <span>Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ""}</span>
            <ChevronDown className="w-3.5 h-3.5 opacity-75" />
          </button>

          <AnimatePresence>
            {filtersOpen && (
              <div className="absolute right-0 top-full mt-1 z-30 pointer-events-auto">
                <motion.div
                  {...getContextMenuMotionProps(animateContextualMenus)}
                  style={{
                    border: `1px solid ${palette.inputBorder}`,
                    color: palette.text,
                  }}
                  className="winui-flyout-surface w-64 rounded-[6px] shadow-xl p-3 space-y-3"
                >
                  <div className="space-y-1">
                    <label
                      style={{ color: palette.textMuted }}
                      className="block text-[11px] font-medium"
                    >
                      Feedback type
                    </label>
                    <WinUISelect
                      aria-label="Feedback type"
                      value={typeFilter}
                      onChange={(e) => setTypeFilter(e.target.value as "all" | FeedbackKind)}
                      className="w-full h-8 text-[12.5px] outline-none cursor-pointer"
                    >
                      <option value="all">All types</option>
                      <option value="suggestion">Suggestion</option>
                      <option value="problem">Problem</option>
                      <option value="compliment">Compliment</option>
                    </WinUISelect>
                  </div>

                  <div className="space-y-1">
                    <label
                      style={{ color: palette.textMuted }}
                      className="block text-[11px] font-medium"
                    >
                      Status
                    </label>
                    <WinUISelect
                      aria-label="Status"
                      value={statusFilter}
                      onChange={(e) => setStatusFilter(e.target.value as "all" | FeedbackStatus)}
                      className="w-full h-8 text-[12.5px] outline-none cursor-pointer"
                    >
                      <option value="all">All statuses</option>
                      <option value="We've got it">We&apos;ve got it</option>
                      <option value="We're working on this">We&apos;re working on this</option>
                      <option value="We've made improvements">We&apos;ve made improvements</option>
                    </WinUISelect>
                  </div>

                  <div className="space-y-1">
                    <label
                      style={{ color: palette.textMuted }}
                      className="block text-[11px] font-medium"
                    >
                      Category
                    </label>
                    <WinUISelect
                      aria-label="Category"
                      value={categoryFilter}
                      onChange={(e) => setCategoryFilter(e.target.value)}
                      className="w-full h-8 text-[12.5px] outline-none cursor-pointer"
                    >
                      <option value="all">All categories</option>
                      {FEEDBACK_CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </WinUISelect>
                  </div>

                  {activeFilterCount > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setTypeFilter("all");
                        setStatusFilter("all");
                        setCategoryFilter("all");
                      }}
                      style={{ color: palette.accentLink }}
                      className="text-[12px] font-medium bg-transparent border-none p-0 cursor-pointer hover:underline"
                    >
                      Reset filters
                    </button>
                  )}
                </motion.div>
              </div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Feedback Cards List */}
      <div className="space-y-3 pt-1">
        {filteredItems.length === 0 ? (
          <div
            style={{
              backgroundColor: palette.surface,
              border: `1px solid ${palette.border}`,
            }}
            className="rounded-[6px] p-8 text-center space-y-3"
          >
            <p style={{ color: palette.text }} className="text-[14px] font-semibold">
              {isMineView && items.length === 0
                ? "You haven't submitted any feedback yet"
                : "No feedback matches your search or filters"}
            </p>
            <p style={{ color: palette.textMuted }} className="text-[12.5px]">
              {isMineView && items.length === 0
                ? "Create new feedback to share a suggestion, report a problem, or send a compliment."
                : "Try clearing your search terms or resetting active filters."}
            </p>
            <button
              type="button"
              onClick={() => onNewFeedback()}
              style={{
                backgroundColor: palette.accent,
                color: palette.accentText,
              }}
              className="fluent-btn-primary inline-flex items-center gap-2 px-4 h-[32px] rounded-[5px] text-[12.5px] font-semibold border-none cursor-pointer"
            >
              <SquarePen className="w-3.5 h-3.5" />
              <span>Create new feedback</span>
            </button>
          </div>
        ) : (
          filteredItems.map((item) => {
            const isExpanded = Boolean(expandedIds[item.id]);
            const isReported = reportedIds.includes(item.id);
            const draft = commentDrafts[item.id] || "";

            return (
              <div
                key={item.id}
                style={{
                  backgroundColor: palette.surface,
                  border: `1px solid ${palette.border}`,
                }}
                className="rounded-[6px] px-5 py-4 space-y-2.5 transition-colors"
              >
                {/* Metadata line */}
                <div
                  style={{ color: palette.textMuted }}
                  className="flex flex-wrap items-center gap-1.5 text-[11.5px]"
                >
                  <span>Feedback collection</span>
                  <span aria-hidden="true">·</span>
                  <span>Submitted {formatRelativeTime(item.createdAt)}</span>
                  <span aria-hidden="true">·</span>
                  <span>{formatKindLabel(item.type)}</span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1">
                    {item.isPublic ? (
                      <>
                        <Globe className="w-3 h-3" />
                        <span>Public</span>
                      </>
                    ) : (
                      <>
                        <Lock className="w-3 h-3" />
                        <span>Private</span>
                      </>
                    )}
                  </span>
                </div>

                {/* Title */}
                <button
                  type="button"
                  onClick={() => toggleExpand(item.id)}
                  style={{ color: palette.text }}
                  className="block w-full text-left text-[15px] font-semibold leading-snug bg-transparent border-none p-0 cursor-pointer hover:underline"
                >
                  {item.title}
                </button>

                {/* Status & Category Tags */}
                <div className="flex flex-wrap items-center gap-2 pt-0.5">
                  <span
                    style={{
                      border: `1px solid ${palette.accentLink}`,
                      backgroundColor: palette.accentChipBg,
                      color: palette.text,
                    }}
                    className="inline-flex items-center px-3 py-0.5 rounded-full text-[11.5px] font-medium"
                  >
                    {item.status}
                  </span>
                  <span
                    style={{
                      backgroundColor: palette.chipBg,
                      color: palette.textSecondary,
                    }}
                    className="inline-flex items-center px-3 py-0.5 rounded-full text-[11.5px]"
                  >
                    {item.category}
                  </span>
                  {item.subCategory && (
                    <span
                      style={{
                        backgroundColor: palette.chipBg,
                        color: palette.textSecondary,
                      }}
                      className="inline-flex items-center px-3 py-0.5 rounded-full text-[11.5px]"
                    >
                      {item.subCategory}
                    </span>
                  )}
                </div>

                {/* Official response indicator */}
                {item.officialResponse && (
                  <button
                    type="button"
                    onClick={() => toggleExpand(item.id)}
                    style={{ color: palette.textSecondary }}
                    className="inline-flex items-center gap-1.5 text-[12px] bg-transparent border-none p-0 cursor-pointer pt-0.5 hover:underline"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>An official response has been posted</span>
                  </button>
                )}

                {/* Expanded description, attachments, official response & comments */}
                {isExpanded && (
                  <div
                    style={{
                      borderTop: `1px solid ${palette.border}`,
                      borderBottom: `1px solid ${palette.border}`,
                    }}
                    className="py-3 my-1 space-y-3"
                  >
                    <p
                      style={{ color: palette.textSecondary }}
                      className="text-[13px] leading-relaxed whitespace-pre-wrap"
                    >
                      {item.description}
                    </p>

                    {(item.attachmentCount || 0) > 0 && (
                      <div
                        style={{ color: palette.textMuted }}
                        className="flex flex-wrap items-center gap-2 text-[11.5px]"
                      >
                        <Paperclip className="w-3.5 h-3.5" />
                        <span>
                          {item.attachmentNames?.length
                            ? item.attachmentNames.join(", ")
                            : `${item.attachmentCount} attachment(s) included`}
                        </span>
                        {item.savedDiagnostics && <span>· Diagnostics copy saved locally</span>}
                      </div>
                    )}

                    {item.officialResponse && (
                      <div
                        style={{
                          backgroundColor: palette.surfaceSubtle,
                          border: `1px solid ${palette.border}`,
                        }}
                        className="rounded-[5px] p-3 space-y-1"
                      >
                        <div
                          style={{ color: palette.accentLink }}
                          className="text-[11.5px] font-semibold"
                        >
                          Official Sodium Response
                        </div>
                        <p
                          style={{ color: palette.textSecondary }}
                          className="text-[12.5px] leading-relaxed"
                        >
                          {item.officialResponse}
                        </p>
                      </div>
                    )}

                    {/* Comments */}
                    <div className="space-y-2.5 pt-1">
                      <div style={{ color: palette.text }} className="text-[12px] font-semibold">
                        Comments ({item.comments.length})
                      </div>

                      {item.comments.map((cmt) => (
                        <div
                          key={cmt.id}
                          style={{
                            backgroundColor: palette.surfaceSubtle,
                            border: `1px solid ${palette.border}`,
                          }}
                          className="rounded-[5px] px-3 py-2 space-y-0.5"
                        >
                          <div className="flex items-center gap-2 text-[11px]">
                            <span style={{ color: palette.text }} className="font-semibold">
                              {cmt.author}
                            </span>
                            <span style={{ color: palette.textMuted }}>
                              {formatRelativeTime(cmt.createdAt)}
                            </span>
                          </div>
                          <p style={{ color: palette.textSecondary }} className="text-[12.5px]">
                            {cmt.text}
                          </p>
                        </div>
                      ))}

                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          if (!draft.trim()) return;
                          onAddComment(item, draft);
                          setCommentDrafts((prev) => ({ ...prev, [item.id]: "" }));
                        }}
                        className="flex items-center gap-2"
                      >
                        <input
                          type="text"
                          value={draft}
                          onChange={(e) =>
                            setCommentDrafts((prev) => ({ ...prev, [item.id]: e.target.value }))
                          }
                          placeholder="Add a comment..."
                          style={{
                            backgroundColor: palette.inputBg,
                            border: `1px solid ${palette.inputBorder}`,
                            color: palette.text,
                          }}
                          className="flex-1 h-[30px] px-2.5 rounded-[4px] text-[12px] outline-none"
                        />
                        <button
                          type="submit"
                          disabled={!draft.trim()}
                          style={{
                            backgroundColor: palette.accent,
                            color: palette.accentText,
                          }}
                          className="fluent-btn-primary px-3 h-[30px] rounded-[4px] text-[12px] font-semibold border-none cursor-pointer disabled:opacity-40"
                        >
                          Post
                        </button>
                      </form>
                    </div>
                  </div>
                )}

                {/* Bottom Action Row */}
                <div className="flex flex-wrap items-center gap-5 pt-1 text-[12px]">
                  <button
                    type="button"
                    onClick={() => onToggleVote(item)}
                    style={{
                      color: item.upvotedByMe ? palette.accentLink : palette.textSecondary,
                    }}
                    className="inline-flex items-center gap-1.5 bg-transparent border-none p-0 cursor-pointer font-medium tabular-nums hover:opacity-80"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                    <span>{item.votes} votes</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => toggleExpand(item.id)}
                    style={{ color: palette.textSecondary }}
                    className="inline-flex items-center gap-1.5 bg-transparent border-none p-0 cursor-pointer tabular-nums hover:opacity-80"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    <span>{item.comments.length} comments</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onShare(item)}
                    style={{ color: palette.textSecondary }}
                    className="inline-flex items-center gap-1.5 bg-transparent border-none p-0 cursor-pointer hover:opacity-80"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    <span>Share</span>
                  </button>

                  {isMineView ? (
                    <>
                      {onToggleVisibility && (
                        <button
                          type="button"
                          onClick={() => onToggleVisibility(item.id)}
                          style={{ color: palette.textSecondary }}
                          className="inline-flex items-center gap-1.5 bg-transparent border-none p-0 cursor-pointer hover:opacity-80"
                        >
                          {item.isPublic ? (
                            <Lock className="w-3.5 h-3.5" />
                          ) : (
                            <Globe className="w-3.5 h-3.5" />
                          )}
                          <span>{item.isPublic ? "Make private" : "Share publicly"}</span>
                        </button>
                      )}
                      {onDelete && (
                        <button
                          type="button"
                          onClick={() => onDelete(item.id)}
                          style={{ color: palette.danger }}
                          className="inline-flex items-center gap-1.5 bg-transparent border-none p-0 cursor-pointer hover:opacity-80 ml-auto"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Delete</span>
                        </button>
                      )}
                    </>
                  ) : (
                    onReportAbuse && (
                      <button
                        type="button"
                        disabled={isReported}
                        onClick={() => onReportAbuse(item.id)}
                        style={{ color: palette.textMuted }}
                        className="inline-flex items-center gap-1.5 bg-transparent border-none p-0 cursor-pointer hover:opacity-80 disabled:opacity-60"
                      >
                        <Flag className="w-3.5 h-3.5" />
                        <span>{isReported ? "Reported" : "Report abuse"}</span>
                      </button>
                    )
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </motion.div>
  );
};

export default Feedback;
