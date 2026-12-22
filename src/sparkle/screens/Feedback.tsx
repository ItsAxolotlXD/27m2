import React, { useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  Activity,
  AlertCircle,
  ArrowUp,
  Camera,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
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
  PanelLeft,
  Paperclip,
  Plus,
  RotateCcw,
  Search,
  Share2,
  SlidersHorizontal,
  SquarePen,
  Star,
  Trash2,
  X,
} from "@/sparkle/components/FluentRegularIcons";
import { FluentHomeIcon } from "../components/FluentIcons";
import { WindowTitleBarPortalContext } from "../components/WindowFrame";
import { getWindowFrameSurfaceStyle } from "../components/WindowAppSidebar";
import {
  resetAppPreferenceSection,
  updateAppPreferenceSection,
  useAppPreferences,
} from "../services/appPreferences";
import { useSettings } from "../hooks/useSettings";
import { useRubberBandBounce } from "../hooks/useRubberBandBounce";
import { getTabSlideMotionProps } from "../utils/tabSlideTransition";
import { getContextMenuMotionProps } from "../components/FlyoutDropdown";
import { getAccountLabel, useAuthSession } from "../services/authSession";
import { showAppToast } from "../utils/toast";

type FeedbackTab = "home" | "create" | "community" | "yours" | "options";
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
      "When watching a live channel in TV and opening Notes or Searcher, having an automatic mini floating player would make multitasking much smoother.",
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
        text: "Works great in desktop mode too!",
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
      "It would be awesome if apps like Feedback could choose Light or Dark mode independently from the global personalization mode.",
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
        text: "Agreed, per-app Day/Night toggle is super useful for reading long threads.",
        createdAt: Date.now() - 1000 * 60 * 60 * 24 * 4,
      },
    ],
    createdAt: Date.now() - 1000 * 60 * 60 * 24 * 28,
    isMine: false,
  },
  {
    id: "comm-3",
    type: "problem",
    title: "Dock widgets board occasionally takes an extra frame to animate on cold open",
    description:
      "On first open after boot, the Widgets board glass panel fades in slightly before the weather forecast cards finish populating.",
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
    title: "Love the macOS Liquid Glass blur and rounded controls across Preferences and Searcher",
    description:
      "The layered glass translucency, smooth window snapping, and responsive keyboard shortcuts feel remarkably cohesive across every built-in app.",
    category: "Desktop & Dockbar",
    subCategory: "Liquid Glass",
    status: "We've made improvements",
    isPublic: true,
    votes: 986,
    upvotedByMe: false,
    officialResponse:
      "Thanks for the kind words! We're continuing to refine typography and glass contrast across every app.",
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
  if (
    section === "create" ||
    section === "suggestion" ||
    section === "bug" ||
    section === "problem" ||
    section === "compliment"
  ) {
    return "create";
  }
  if (section === "community") return "community";
  if (section === "yours") return "yours";
  if (section === "settings" || section === "options") return "options";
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
  if (days < 30) return `${days}d ago`;
  const months = Math.floor(days / 30);
  if (months < 12) return months === 1 ? "1 mo ago" : `${months} mos ago`;
  return "Over a year ago";
}

function formatKindLabel(kind: FeedbackKind): string {
  if (kind === "problem") return "Problem";
  if (kind === "compliment") return "Compliment";
  return "Suggestion";
}

function getTabTitle(tab: FeedbackTab): string {
  switch (tab) {
    case "home":
      return "Feedback";
    case "create":
      return "New Feedback";
    case "community":
      return "Community";
    case "yours":
      return "Your Feedback";
    case "options":
      return "Options";
  }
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

const MacToggle: React.FC<{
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
    className={`relative w-[42px] h-[22px] rounded-full p-[2px] border-0 cursor-pointer shrink-0 transition-colors flex items-center ${
      checked ? "justify-end bg-[#34c759]" : "justify-start bg-black/[0.18] dark:bg-white/[0.22]"
    }`}
  >
    <span
      aria-hidden="true"
      className="pointer-events-none block h-[18px] w-[26px] rounded-full bg-white shadow-[0_1px_3px_rgba(0,0,0,0.22)]"
    />
  </button>
);

const MacCard: React.FC<{ children: React.ReactNode; className?: string }> = ({
  children,
  className = "",
}) => (
  <div
    className={`mac-feedback-card rounded-[14px] overflow-hidden divide-y divide-black/[0.06] dark:divide-white/[0.07] ${className}`}
  >
    {children}
  </div>
);

const MacRow: React.FC<{
  title: string;
  description?: string;
  children: React.ReactNode;
}> = ({ title, description, children }) => (
  <div className="px-4 py-3 flex items-center justify-between gap-4">
    <div className="min-w-0 flex-1">
      <div className="text-[13.5px] font-medium leading-snug text-[#1d1d1f] dark:text-white">
        {title}
      </div>
      {description && (
        <div className="text-[12px] leading-snug text-black/50 dark:text-white/50 mt-0.5">
          {description}
        </div>
      )}
    </div>
    <div className="shrink-0">{children}</div>
  </div>
);

function statusBadgeClass(status: FeedbackStatus): string {
  if (status === "We've made improvements") {
    return "bg-[#34c759]/15 text-[#1f8a3b] dark:text-[#63e084] border-[#34c759]/25";
  }
  if (status === "We're working on this") {
    return "bg-[#ff9f0a]/15 text-[#b25e00] dark:text-[#ffbe55] border-[#ff9f0a]/25";
  }
  return "bg-[#007aff]/12 text-[#0066d6] dark:text-[#64b5ff] border-[#007aff]/25";
}

export const Feedback: React.FC<FeedbackProps> = ({ navigate, routeState }) => {
  const { isInsideWindowFrame } = useContext(WindowTitleBarPortalContext);
  const session = useAuthSession();
  const feedbackPrefs = useAppPreferences().feedback;
  const { settings, updateSetting } = useSettings();

  const isDark = settings.theme === "dark";
  const isLightMode = !isDark;
  const accountName = getAccountLabel(session) || "Sodium User";
  const reduceMotion = settings.reduceAllMotion || settings.animateControls === false;
  const animateContextualMenus =
    !settings.reduceAllMotion && settings.animateContextualMenus !== false;

  const [sidebarOpen, setSidebarOpen] = useState(() => !settings.mobileMode);
  const [sidebarSearch, setSidebarSearch] = useState("");
  const [aboutExpanded, setAboutExpanded] = useState(false);

  const initialTab = normalizeTab(routeState?.appSection);
  const [navState, setNavState] = useState<{ history: FeedbackTab[]; index: number }>(() => ({
    history: [initialTab],
    index: 0,
  }));
  const activeTab = navState.history[navState.index] ?? "home";
  const lastSelfNonceRef = useRef<number | null>(null);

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

  useEffect(() => {
    if (settings.mobileMode) {
      setSidebarOpen(false);
    }
  }, [settings.mobileMode]);

  const navigateTab = useCallback(
    (tab: FeedbackTab, kindOverride?: FeedbackKind) => {
      if (kindOverride) {
        setSelectedKind(kindOverride);
      }
      setNavState((prev) => {
        const sliced = prev.history.slice(0, prev.index + 1);
        if (sliced[sliced.length - 1] === tab) {
          return prev;
        }
        const nextHistory = [...sliced, tab];
        return { history: nextHistory, index: nextHistory.length - 1 };
      });
      const nonce = Date.now();
      lastSelfNonceRef.current = nonce;
      navigate?.("/feedback", {
        appSection: kindOverride && tab === "create" ? kindOverride : tab,
        sectionNonce: nonce,
      });
    },
    [navigate],
  );

  // Sync when external navigation updates routeState
  useEffect(() => {
    if (!routeState?.appSection) return;
    if (
      typeof routeState.sectionNonce === "number" &&
      routeState.sectionNonce === lastSelfNonceRef.current
    ) {
      return;
    }
    const nextTab = normalizeTab(routeState.appSection);
    const kindOverride = normalizeKind(routeState.appSection);
    if (kindOverride) {
      setSelectedKind(kindOverride);
    }
    setNavState((prev) => {
      const sliced = prev.history.slice(0, prev.index + 1);
      if (sliced[sliced.length - 1] === nextTab) {
        return prev;
      }
      const nextHistory = [...sliced, nextTab];
      return { history: nextHistory, index: nextHistory.length - 1 };
    });
  }, [routeState?.appSection, routeState?.sectionNonce]);

  const goBack = () => {
    setNavState((prev) => (prev.index > 0 ? { ...prev, index: prev.index - 1 } : prev));
  };

  const goForward = () => {
    setNavState((prev) =>
      prev.index < prev.history.length - 1 ? { ...prev, index: prev.index + 1 } : prev,
    );
  };

  const mainScrollRef = useRef<HTMLDivElement>(null);
  const mainBounceRef = useRef<HTMLDivElement>(null);
  const sidebarScrollRef = useRef<HTMLElement>(null);
  const sidebarBounceRef = useRef<HTMLDivElement>(null);

  useRubberBandBounce({
    scrollRef: mainScrollRef,
    contentRef: mainBounceRef,
    disabled: settings.reduceAllMotion,
  });
  useRubberBandBounce({
    scrollRef: sidebarScrollRef,
    contentRef: sidebarBounceRef,
    disabled: settings.reduceAllMotion,
  });

  const scrollMainToTop = () => {
    mainScrollRef.current?.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
  };

  useEffect(() => {
    if (reduceMotion) scrollMainToTop();
  }, [activeTab, reduceMotion]);

  // Persisted data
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
    } catch {
      // ignore storage errors
    }
  }, [userFeedbacks]);

  useEffect(() => {
    try {
      localStorage.setItem(COMMUNITY_INTERACTIONS_KEY, JSON.stringify(communityInteractions));
    } catch {
      // ignore storage errors
    }
  }, [communityInteractions]);

  // Create form state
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

  useEffect(() => {
    setSharePublicly(feedbackPrefs.sharePubliclyByDefault);
  }, [feedbackPrefs.sharePubliclyByDefault]);

  useEffect(() => {
    setSaveDiagnostics(feedbackPrefs.defaultSaveDiagnostics);
  }, [feedbackPrefs.defaultSaveDiagnostics]);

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

  useEffect(() => {
    if (!isRecordingSteps) return;
    const onPointer = () => setRecordedStepCount((c) => c + 1);
    window.addEventListener("pointerdown", onPointer, true);
    return () => window.removeEventListener("pointerdown", onPointer, true);
  }, [isRecordingSteps]);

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
        appName: "Feedback",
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
        ctx.fillStyle = isDark ? "#1e1f24" : "#f5f5f7";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = isDark ? "#2c2e35" : "#ffffff";
        ctx.fillRect(28, 28, canvas.width - 56, canvas.height - 56);
        ctx.fillStyle = "#007aff";
        ctx.fillRect(28, 28, canvas.width - 56, 34);
        ctx.fillStyle = "#ffffff";
        ctx.font = "600 14px 'Google Sans Flex', sans-serif";
        ctx.fillText("Sodium Workspace Screenshot Capture", 44, 50);
        ctx.fillStyle = isDark ? "#e5e7eb" : "#1d1d1f";
        ctx.font = "500 13px 'Google Sans Flex', sans-serif";
        ctx.fillText(`Captured: ${new Date().toLocaleString()}`, 44, 96);
        ctx.fillText(`Category: ${category || "Unselected"}`, 44, 122);
        ctx.fillText(`Viewport: ${window.innerWidth} x ${window.innerHeight}`, 44, 148);
        ctx.fillStyle = isDark ? "#9ca3af" : "#6b7280";
        ctx.font = "400 12px 'Google Sans Flex', sans-serif";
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
      showAppToast("Screenshot captured and attached", { appName: "Feedback" });
    } catch {
      showAppToast("Unable to capture screenshot", { appName: "Feedback" });
    }
  };

  const handleToggleRecordSteps = () => {
    if (!isRecordingSteps) {
      setRecordedStepCount(0);
      setIsRecordingSteps(true);
      showAppToast("Recording interaction steps... Click again to stop", {
        appName: "Feedback",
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
        appName: "Feedback",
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
        } catch {
          // ignore storage errors
        }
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
        { appName: "Feedback" },
      );
    }, 300);
  };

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
    showAppToast("Comment posted", { appName: "Feedback" });
  };

  const handleDeleteUserFeedback = (id: string) => {
    setUserFeedbacks((prev) => prev.filter((item) => item.id !== id));
    showAppToast("Feedback deleted", { appName: "Feedback" });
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
    showAppToast("Report submitted for moderation review", { appName: "Feedback" });
  };

  const handleShare = (entry: FeedbackEntry) => {
    const shareText = `[Feedback] ${entry.title} (${formatKindLabel(entry.type)} · ${entry.category})`;
    void navigator.clipboard?.writeText(shareText).catch(() => {});
    showAppToast("Feedback details copied to clipboard", { appName: "Feedback" });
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

  const sidebarNavItems: Array<{
    id: FeedbackTab;
    label: string;
    group: "main" | "lists" | "prefs";
    badge?: number;
    icon: React.ReactNode;
  }> = [
    {
      id: "home",
      label: "Home",
      group: "main",
      icon: <FluentHomeIcon className="w-[15px] h-[15px] shrink-0 text-current" />,
    },
    {
      id: "create",
      label: "Create new",
      group: "main",
      icon: <SquarePen className="w-[15px] h-[15px] shrink-0" />,
    },
    {
      id: "community",
      label: "Community",
      group: "lists",
      badge: communityItems.length,
      icon: <Globe className="w-[15px] h-[15px] shrink-0" />,
    },
    {
      id: "yours",
      label: "Your Feedback",
      group: "lists",
      badge: userFeedbacks.length > 0 ? userFeedbacks.length : undefined,
      icon: <MessageSquare className="w-[15px] h-[15px] shrink-0" />,
    },
    {
      id: "options",
      label: "Options",
      group: "prefs",
      icon: <SlidersHorizontal className="w-[15px] h-[15px] shrink-0" />,
    },
  ];

  const renderSidebarGroup = (group: "main" | "lists" | "prefs") => {
    const groupItems = sidebarNavItems.filter((item) => item.group === group);
    return (
      <div className="space-y-0.5">
        {groupItems.map((item) => {
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              data-active={active ? "true" : "false"}
              onClick={() => {
                if (item.id === "create") setSubmittedEntry(null);
                navigateTab(item.id);
              }}
              className={`macos-sidebar-item w-full h-[30px] px-2.5 rounded-[9px] flex items-center gap-2 text-[13px] font-medium transition-colors cursor-pointer border-0 text-left ${
                active
                  ? "bg-black/[0.08] dark:bg-white/[0.16] text-[#111827] dark:text-white"
                  : "bg-transparent text-[#1f2937] dark:text-white/85 hover:bg-black/[0.045] dark:hover:bg-white/[0.08]"
              }`}
            >
              <span
                className={`w-[18px] h-[18px] flex items-center justify-center shrink-0 ${
                  isLightMode ? "text-black/80" : "text-white/85"
                }`}
              >
                {item.icon}
              </span>
              <span className="truncate flex-1">{item.label}</span>
              {typeof item.badge === "number" && (
                <span className="text-[11px] tabular-nums text-black/45 dark:text-white/45">
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>
    );
  };

  return (
    <div
      id="mac-feedback-app"
      data-feedback-theme={isLightMode ? "light" : "dark"}
      tabIndex={0}
      onKeyDown={(e) => {
        if ((e.metaKey || e.ctrlKey) && e.key === "\\") {
          e.preventDefault();
          setSidebarOpen((prev) => !prev);
        }
      }}
      style={isInsideWindowFrame ? undefined : getWindowFrameSurfaceStyle(settings.theme)}
      className="relative w-full h-full min-h-[420px] flex overflow-hidden select-none outline-none text-[#1d1d1f] dark:text-white"
    >
      {/* Translucent macOS Left Sidebar */}
      <AnimatePresence initial={false}>
        {sidebarOpen && (
          <motion.aside
            key="mac-feedback-sidebar"
            initial={{ width: 0, opacity: 0 }}
            animate={{ width: 248, opacity: 1 }}
            exit={{ width: 0, opacity: 0 }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            className="mac-feedback-sidebar shrink-0 h-full overflow-hidden z-10 flex flex-col"
          >
            {/* Sidebar Top Header clearing floating macOS traffic lights */}
            <div
              data-window-drag-region="true"
              className={`h-[54px] shrink-0 flex items-center justify-end pr-3 ${
                isInsideWindowFrame ? "pl-[78px]" : "pl-3.5"
              }`}
            >
              <button
                type="button"
                data-window-no-drag="true"
                onClick={() => setSidebarOpen(false)}
                aria-label="Hide sidebar"
                title="Hide sidebar (Ctrl+\\)"
                className="mac-feedback-nav-pill relative w-8 h-8 rounded-full flex items-center justify-center cursor-pointer shrink-0 border-0 text-[#1d1d1f] dark:text-white"
              >
                <PanelLeft className="w-4 h-4" />
              </button>
            </div>

            {/* Capsule Search Box */}
            <div className="px-3 pb-3 shrink-0">
              <div className="menubar-search-capsule h-[30px] pl-3 pr-2.5 rounded-full flex items-center gap-2">
                <Search className="w-3.5 h-3.5 opacity-55 shrink-0" />
                <input
                  type="text"
                  value={sidebarSearch}
                  onChange={(e) => {
                    const val = e.target.value;
                    setSidebarSearch(val);
                    if (val.trim() && activeTab !== "community" && activeTab !== "yours") {
                      navigateTab("community");
                    }
                  }}
                  placeholder="Search feedback"
                  aria-label="Search feedback"
                  className="flex-1 min-w-0 !bg-transparent text-[12.5px] !outline-none !border-0 !shadow-none p-0 text-[#1d1d1f] dark:text-white placeholder:text-black/45 dark:placeholder:text-white/45"
                />
                {sidebarSearch && (
                  <button
                    type="button"
                    aria-label="Clear search"
                    onClick={() => setSidebarSearch("")}
                    className="w-4 h-4 rounded-full bg-black/15 dark:bg-white/20 flex items-center justify-center cursor-pointer border-0 shrink-0"
                  >
                    <X className="w-2.5 h-2.5" />
                  </button>
                )}
              </div>
            </div>

            {/* Sidebar Navigation */}
            <nav
              ref={sidebarScrollRef}
              aria-label="Feedback navigation"
              className="flex-1 min-h-0 overflow-y-auto overscroll-y-contain px-2.5 pb-3"
            >
              <div ref={sidebarBounceRef} className="space-y-4">
                {renderSidebarGroup("main")}

                <div className="space-y-1">
                  <div className="px-2.5 text-[11px] font-semibold text-black/40 dark:text-white/40 uppercase tracking-wider">
                    Collections
                  </div>
                  {renderSidebarGroup("lists")}
                </div>

                <div className="border-t border-black/[0.06] dark:border-white/[0.08] pt-3">
                  {renderSidebarGroup("prefs")}
                </div>
              </div>
            </nav>
          </motion.aside>
        )}
      </AnimatePresence>

      {/* Solid Right Content Canvas */}
      <div className="mac-feedback-canvas flex-1 min-w-0 h-full flex flex-col">
        {/* Draggable macOS Header Toolbar */}
        <header
          data-window-drag-region="true"
          className={`h-[54px] pr-4 ${
            isInsideWindowFrame && !sidebarOpen ? "pl-[78px]" : "pl-4"
          } flex items-center justify-between gap-3 shrink-0 z-10`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            {!sidebarOpen && (
              <button
                type="button"
                data-window-no-drag="true"
                aria-label="Show sidebar"
                title="Show sidebar (Ctrl+\\)"
                onClick={() => setSidebarOpen(true)}
                className="mac-feedback-nav-pill relative w-8 h-8 rounded-full flex items-center justify-center cursor-pointer shrink-0 border-0 text-[#1d1d1f] dark:text-white"
              >
                <PanelLeft className="w-4 h-4" />
              </button>
            )}

            {/* Back / Forward Pill */}
            <div
              data-window-no-drag="true"
              className="mac-feedback-nav-pill h-[32px] rounded-full flex items-center shrink-0"
            >
              <button
                type="button"
                aria-label="Back"
                disabled={navState.index <= 0}
                onClick={goBack}
                className="w-[32px] h-full rounded-l-full flex items-center justify-center cursor-pointer border-0 bg-transparent disabled:opacity-30 hover:bg-black/[0.04] dark:hover:bg-white/[0.08] text-[#1d1d1f] dark:text-white"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="w-px h-4 bg-black/10 dark:bg-white/15" />
              <button
                type="button"
                aria-label="Forward"
                disabled={navState.index >= navState.history.length - 1}
                onClick={goForward}
                className="w-[32px] h-full rounded-r-full flex items-center justify-center cursor-pointer border-0 bg-transparent disabled:opacity-30 hover:bg-black/[0.04] dark:hover:bg-white/[0.08] text-[#1d1d1f] dark:text-white"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <h1 className="text-[15px] font-bold tracking-[-0.015em] text-[#1d1d1f] dark:text-white truncate">
              {getTabTitle(activeTab)}
            </h1>
          </div>

          <div data-window-no-drag="true" className="flex items-center gap-2 shrink-0">
            {activeTab !== "create" && (
              <button
                type="button"
                onClick={() => {
                  setSubmittedEntry(null);
                  navigateTab("create");
                }}
                className="h-[30px] px-3.5 rounded-full bg-[#007aff] hover:bg-[#006be0] text-white text-[12.5px] font-semibold inline-flex items-center gap-1.5 border-0 cursor-pointer shadow-[0_1px_3px_rgba(0,122,255,0.3)] transition-colors whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>New Feedback</span>
              </button>
            )}
          </div>
        </header>

        {/* Scrollable Content Body */}
        <div
          ref={mainScrollRef}
          className="flex-1 min-h-0 overflow-y-auto overscroll-y-contain px-5 sm:px-8 pb-8 pt-2"
        >
          <div ref={mainBounceRef} className="w-full max-w-[820px] mx-auto">
            <AnimatePresence mode="wait" initial={false} onExitComplete={scrollMainToTop}>
              {/* HOME */}
              {activeTab === "home" && (
                <motion.div
                  key="tab-home"
                  {...getTabSlideMotionProps(reduceMotion)}
                  className="space-y-6"
                >
                  <div className="space-y-1">
                    <p className="text-[12.5px] font-medium text-black/50 dark:text-white/50">
                      Hello, {accountName}
                    </p>
                    <h2 className="text-[28px] sm:text-[32px] font-bold tracking-[-0.025em] leading-tight text-[#1d1d1f] dark:text-white">
                      Help make Sodium better
                    </h2>
                    <p className="text-[13.5px] text-black/55 dark:text-white/55 pt-0.5">
                      Choose a category below to share an idea, report an issue, or send a note.
                    </p>
                  </div>

                  {/* 3 macOS Squircle Cards */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                    <button
                      type="button"
                      onClick={() => {
                        setSubmittedEntry(null);
                        navigateTab("create", "suggestion");
                      }}
                      className="mac-feedback-card group rounded-[16px] p-6 flex flex-col items-center justify-center gap-3 text-center cursor-pointer transition-transform active:scale-[0.98]"
                    >
                      <span className="w-11 h-11 rounded-[12px] bg-[#007aff] text-white flex items-center justify-center shadow-[0_4px_12px_rgba(0,122,255,0.28)]">
                        <Lightbulb className="w-5 h-5" />
                      </span>
                      <div className="space-y-0.5">
                        <div className="text-[13.5px] font-semibold text-[#1d1d1f] dark:text-white">
                          Make a suggestion
                        </div>
                        <div className="text-[11.5px] text-black/45 dark:text-white/45">
                          Propose a new feature
                        </div>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setSubmittedEntry(null);
                        navigateTab("create", "problem");
                      }}
                      className="mac-feedback-card group rounded-[16px] p-6 flex flex-col items-center justify-center gap-3 text-center cursor-pointer transition-transform active:scale-[0.98]"
                    >
                      <span className="w-11 h-11 rounded-[12px] bg-[#ff3b30] text-white flex items-center justify-center shadow-[0_4px_12px_rgba(255,59,48,0.28)]">
                        <AlertCircle className="w-5 h-5" />
                      </span>
                      <div className="space-y-0.5">
                        <div className="text-[13.5px] font-semibold text-[#1d1d1f] dark:text-white">
                          Report a problem
                        </div>
                        <div className="text-[11.5px] text-black/45 dark:text-white/45">
                          Tell us what went wrong
                        </div>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setSubmittedEntry(null);
                        navigateTab("create", "compliment");
                      }}
                      className="mac-feedback-card group rounded-[16px] p-6 flex flex-col items-center justify-center gap-3 text-center cursor-pointer transition-transform active:scale-[0.98]"
                    >
                      <span className="w-11 h-11 rounded-[12px] bg-[#34c759] text-white flex items-center justify-center shadow-[0_4px_12px_rgba(52,199,89,0.28)]">
                        <Star className="w-5 h-5" />
                      </span>
                      <div className="space-y-0.5">
                        <div className="text-[13.5px] font-semibold text-[#1d1d1f] dark:text-white">
                          Give a compliment
                        </div>
                        <div className="text-[11.5px] text-black/45 dark:text-white/45">
                          Share what you enjoy
                        </div>
                      </div>
                    </button>
                  </div>

                  {/* Community Callout Card */}
                  <div className="space-y-2">
                    <h3 className="text-[13px] font-bold text-[#1d1d1f] dark:text-white px-1">
                      Explore
                    </h3>
                    <MacCard>
                      <MacRow
                        title="Community feedback"
                        description="Search, upvote, and comment on ideas shared by other Sodium users."
                      >
                        <button
                          type="button"
                          onClick={() => navigateTab("community")}
                          className="h-[30px] px-3.5 rounded-full bg-black/[0.06] dark:bg-white/[0.1] hover:bg-black/[0.11] dark:hover:bg-white/[0.16] text-[#1d1d1f] dark:text-white text-[12px] font-semibold inline-flex items-center gap-1.5 border-0 cursor-pointer transition-colors"
                        >
                          <Globe className="w-3.5 h-3.5" />
                          <span>Browse</span>
                        </button>
                      </MacRow>

                      <MacRow
                        title="Your submissions"
                        description={`You have ${userFeedbacks.length} saved feedback item(s) on this device.`}
                      >
                        <button
                          type="button"
                          onClick={() => navigateTab("yours")}
                          className="h-[30px] px-3.5 rounded-full bg-black/[0.06] dark:bg-white/[0.1] hover:bg-black/[0.11] dark:hover:bg-white/[0.16] text-[#1d1d1f] dark:text-white text-[12px] font-semibold inline-flex items-center gap-1.5 border-0 cursor-pointer transition-colors"
                        >
                          <MessageSquare className="w-3.5 h-3.5" />
                          <span>Open</span>
                        </button>
                      </MacRow>
                    </MacCard>
                  </div>

                  {/* Support */}
                  <div className="space-y-2">
                    <h3 className="text-[13px] font-bold text-[#1d1d1f] dark:text-white px-1">
                      Support
                    </h3>
                    <MacCard>
                      <MacRow
                        title="Need help with Sodium?"
                        description="Visit the Sodium community Discord for setup tips and troubleshooting."
                      >
                        <a
                          href="https://discord.gg/wcdjaDDayK"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="h-[30px] px-3.5 rounded-full bg-black/[0.06] dark:bg-white/[0.1] hover:bg-black/[0.11] dark:hover:bg-white/[0.16] text-[#007aff] dark:text-[#64b5ff] text-[12px] font-semibold inline-flex items-center gap-1.5 no-underline transition-colors"
                        >
                          <Headphones className="w-3.5 h-3.5" />
                          <span>Discord</span>
                          <ExternalLink className="w-3 h-3 opacity-75" />
                        </a>
                      </MacRow>
                    </MacCard>
                  </div>
                </motion.div>
              )}

              {/* CREATE NEW */}
              {activeTab === "create" && (
                <motion.div
                  key="tab-create"
                  {...getTabSlideMotionProps(reduceMotion)}
                  onPaste={handlePaste}
                  className="max-w-[680px] space-y-5"
                >
                  {/* Segmented Type Selector */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h2 className="text-[22px] font-bold tracking-[-0.02em] text-[#1d1d1f] dark:text-white">
                        Submit feedback
                      </h2>
                      <p className="text-[12.5px] text-black/50 dark:text-white/50">
                        Help improve Sodium with clear, actionable details.
                      </p>
                    </div>
                    <div
                      role="tablist"
                      aria-label="Feedback type"
                      className="inline-flex items-center p-[3px] rounded-full bg-black/[0.06] dark:bg-white/[0.1] self-start sm:self-auto"
                    >
                      {(
                        [
                          { id: "suggestion", label: "Suggestion" },
                          { id: "problem", label: "Problem" },
                          { id: "compliment", label: "Compliment" },
                        ] as const
                      ).map((opt) => {
                        const active = selectedKind === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            role="tab"
                            aria-selected={active}
                            onClick={() => {
                              setSelectedKind(opt.id);
                              setSubmittedEntry(null);
                            }}
                            className={`h-[26px] px-3 rounded-full text-[12px] font-medium border-0 cursor-pointer transition-all ${
                              active
                                ? "bg-white dark:bg-[#3a3c42] text-[#1d1d1f] dark:text-white shadow-[0_1px_3px_rgba(0,0,0,0.12)]"
                                : "bg-transparent text-black/60 dark:text-white/60 hover:text-black dark:hover:text-white"
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {submittedEntry ? (
                    <div className="mac-feedback-card rounded-[16px] p-8 text-center space-y-4">
                      <div className="w-12 h-12 rounded-full mx-auto bg-[#34c759]/15 text-[#34c759] flex items-center justify-center">
                        <CheckCircle2 className="w-6 h-6" />
                      </div>
                      <div className="space-y-1">
                        <h3 className="text-[18px] font-bold text-[#1d1d1f] dark:text-white">
                          Thank you for your feedback!
                        </h3>
                        <p className="text-[13px] text-black/55 dark:text-white/55 max-w-md mx-auto">
                          &ldquo;{submittedEntry.title}&rdquo; has been saved to Your Feedback
                          {submittedEntry.isPublic ? " and shared in Community." : "."}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                        <button
                          type="button"
                          onClick={() => navigateTab("yours")}
                          className="h-[32px] px-4 rounded-full bg-[#007aff] hover:bg-[#006be0] text-white text-[12.5px] font-semibold border-0 cursor-pointer"
                        >
                          View Your Feedback
                        </button>
                        {submittedEntry.isPublic && (
                          <button
                            type="button"
                            onClick={() => navigateTab("community")}
                            className="h-[32px] px-4 rounded-full bg-black/[0.06] dark:bg-white/[0.1] text-[#1d1d1f] dark:text-white text-[12.5px] font-medium border-0 cursor-pointer"
                          >
                            Open Community
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setSubmittedEntry(null)}
                          className="h-[32px] px-4 rounded-full bg-black/[0.06] dark:bg-white/[0.1] text-[#1d1d1f] dark:text-white text-[12.5px] font-medium border-0 cursor-pointer inline-flex items-center gap-1.5"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>Submit another</span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    <form onSubmit={handleSubmitFeedback} className="space-y-4">
                      <MacCard>
                        {/* Summary */}
                        <div className="px-4 py-3.5 space-y-1.5">
                          <label
                            htmlFor="fb-summary-input"
                            className="block text-[12.5px] font-semibold text-[#1d1d1f] dark:text-white"
                          >
                            Summary <span className="text-[#ff3b30]">*</span>
                          </label>
                          <input
                            id="fb-summary-input"
                            type="text"
                            required
                            maxLength={140}
                            value={summary}
                            onChange={(e) => setSummary(e.target.value)}
                            placeholder="Provide a quick summary"
                            className="w-full h-[34px] px-3 rounded-[9px] text-[13px] bg-black/[0.04] dark:bg-white/[0.07] border border-black/[0.08] dark:border-white/[0.1] text-[#1d1d1f] dark:text-white placeholder:text-black/40 dark:placeholder:text-white/40 outline-none focus:ring-2 focus:ring-[#007aff]/40"
                          />
                        </div>

                        {/* Details */}
                        <div className="px-4 py-3.5 space-y-1.5">
                          <label
                            htmlFor="fb-details-input"
                            className="block text-[12.5px] font-semibold text-[#1d1d1f] dark:text-white"
                          >
                            {detailPromptLabel} <span className="text-[#ff3b30]">*</span>
                          </label>
                          <textarea
                            id="fb-details-input"
                            required
                            rows={5}
                            value={details}
                            onChange={(e) => setDetails(e.target.value)}
                            placeholder="Do not include any private or sensitive information."
                            className="w-full p-3 rounded-[9px] text-[13px] bg-black/[0.04] dark:bg-white/[0.07] border border-black/[0.08] dark:border-white/[0.1] text-[#1d1d1f] dark:text-white placeholder:text-black/40 dark:placeholder:text-white/40 outline-none resize-y focus:ring-2 focus:ring-[#007aff]/40"
                          />
                        </div>

                        {/* Category Dropdown */}
                        <div className="px-4 py-3.5 space-y-1.5" ref={categoryBoxRef}>
                          <label className="block text-[12.5px] font-semibold text-[#1d1d1f] dark:text-white">
                            Category <span className="text-[#ff3b30]">*</span>
                          </label>
                          <div className="relative max-w-[340px]">
                            <button
                              type="button"
                              onClick={() => setCategoryDropdownOpen((v) => !v)}
                              className={`w-full h-[34px] px-3 rounded-[9px] text-[13px] bg-black/[0.04] dark:bg-white/[0.07] border border-black/[0.08] dark:border-white/[0.1] flex items-center justify-between gap-2 cursor-pointer text-left ${
                                category
                                  ? "text-[#1d1d1f] dark:text-white"
                                  : "text-black/45 dark:text-white/45"
                              }`}
                            >
                              <span className="truncate">{category || "Choose a category"}</span>
                              <ChevronDown className="w-4 h-4 shrink-0 opacity-65" />
                            </button>

                            <AnimatePresence>
                              {categoryDropdownOpen && (
                                <motion.div
                                  {...getContextMenuMotionProps(animateContextualMenus)}
                                  className="absolute left-0 right-0 mt-1.5 rounded-[12px] bg-white/95 dark:bg-[#2a2c32]/95 backdrop-blur-xl border border-black/[0.1] dark:border-white/[0.14] shadow-2xl z-30 overflow-hidden"
                                >
                                  <div className="p-2 border-b border-black/[0.06] dark:border-white/[0.08]">
                                    <div className="h-[30px] px-2.5 rounded-full bg-black/[0.05] dark:bg-white/[0.09] flex items-center gap-2">
                                      <Search className="w-3.5 h-3.5 opacity-55 shrink-0" />
                                      <input
                                        type="text"
                                        autoFocus
                                        value={categorySearch}
                                        onChange={(e) => setCategorySearch(e.target.value)}
                                        placeholder="Search categories"
                                        className="flex-1 min-w-0 !bg-transparent text-[12px] !outline-none !border-0 p-0 text-[#1d1d1f] dark:text-white"
                                      />
                                    </div>
                                  </div>
                                  <div className="max-h-48 overflow-y-auto p-1">
                                    {filteredCategories.length === 0 ? (
                                      <div className="px-3 py-2 text-[12px] text-black/45 dark:text-white/45">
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
                                            className={`w-full px-3 py-1.5 rounded-[8px] text-left text-[12.5px] flex items-center justify-between cursor-pointer border-0 transition-colors ${
                                              selected
                                                ? "bg-[#007aff]/12 text-[#007aff] dark:text-[#64b5ff] font-medium"
                                                : "bg-transparent text-[#1d1d1f] dark:text-white hover:bg-black/[0.05] dark:hover:bg-white/[0.08]"
                                            }`}
                                          >
                                            <span>{cat}</span>
                                            {selected && <Check className="w-3.5 h-3.5" />}
                                          </button>
                                        );
                                      })
                                    )}
                                  </div>
                                </motion.div>
                              )}
                            </AnimatePresence>
                          </div>
                        </div>
                      </MacCard>

                      {/* Attachments Card */}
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
                        className={`mac-feedback-card rounded-[14px] p-4 space-y-3 transition-all ${
                          isDragOver ? "ring-2 ring-[#007aff]" : ""
                        }`}
                      >
                        <div>
                          <div className="text-[13px] font-semibold text-[#1d1d1f] dark:text-white">
                            Attachments &amp; diagnostics
                          </div>
                          <p className="text-[12px] text-black/50 dark:text-white/50">
                            Drag and drop files here, or paste an image from your clipboard.
                          </p>
                        </div>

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

                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={handleCaptureScreenshot}
                            className="h-[30px] px-3.5 rounded-full bg-black/[0.06] dark:bg-white/[0.1] hover:bg-black/[0.1] dark:hover:bg-white/[0.16] text-[#1d1d1f] dark:text-white text-[12px] font-medium inline-flex items-center gap-1.5 border-0 cursor-pointer transition-colors"
                          >
                            <Camera className="w-3.5 h-3.5" />
                            <span>Capture screenshot</span>
                          </button>

                          <button
                            type="button"
                            onClick={handleToggleRecordSteps}
                            className={`h-[30px] px-3.5 rounded-full text-[12px] font-medium inline-flex items-center gap-1.5 border-0 cursor-pointer transition-colors ${
                              isRecordingSteps
                                ? "bg-[#ff3b30]/15 text-[#ff3b30]"
                                : "bg-black/[0.06] dark:bg-white/[0.1] hover:bg-black/[0.1] dark:hover:bg-white/[0.16] text-[#1d1d1f] dark:text-white"
                            }`}
                          >
                            <Activity className="w-3.5 h-3.5" />
                            <span>
                              {isRecordingSteps
                                ? `Stop recording (${recordedStepCount})`
                                : "Record steps"}
                            </span>
                          </button>

                          <div className="relative inline-flex" ref={attachMenuRef}>
                            <button
                              type="button"
                              onClick={() => fileInputRef.current?.click()}
                              className="h-[30px] pl-3.5 pr-2.5 rounded-l-full bg-black/[0.06] dark:bg-white/[0.1] hover:bg-black/[0.1] dark:hover:bg-white/[0.16] text-[#1d1d1f] dark:text-white text-[12px] font-medium inline-flex items-center gap-1.5 border-0 cursor-pointer transition-colors"
                            >
                              <Paperclip className="w-3.5 h-3.5" />
                              <span>Attach file</span>
                            </button>
                            <button
                              type="button"
                              aria-label="More attachment options"
                              onClick={() => setAttachMenuOpen((v) => !v)}
                              className="h-[30px] w-[28px] rounded-r-full bg-black/[0.06] dark:bg-white/[0.1] hover:bg-black/[0.1] dark:hover:bg-white/[0.16] text-[#1d1d1f] dark:text-white inline-flex items-center justify-center border-0 border-l border-black/10 dark:border-white/15 cursor-pointer transition-colors"
                            >
                              <ChevronDown className="w-3.5 h-3.5" />
                            </button>

                            <AnimatePresence>
                              {attachMenuOpen && (
                                <motion.div
                                  {...getContextMenuMotionProps(animateContextualMenus)}
                                  className="absolute left-0 top-full mt-1.5 w-48 rounded-[12px] bg-white/95 dark:bg-[#2a2c32]/95 backdrop-blur-xl border border-black/[0.1] dark:border-white/[0.14] shadow-2xl p-1 z-30"
                                >
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setAttachMenuOpen(false);
                                      fileInputRef.current?.click();
                                    }}
                                    className="w-full px-3 py-1.5 rounded-[8px] text-left text-[12.5px] flex items-center gap-2 bg-transparent border-0 cursor-pointer text-[#1d1d1f] dark:text-white hover:bg-black/[0.05] dark:hover:bg-white/[0.08]"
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
                                    className="w-full px-3 py-1.5 rounded-[8px] text-left text-[12.5px] flex items-center gap-2 bg-transparent border-0 cursor-pointer text-[#1d1d1f] dark:text-white hover:bg-black/[0.05] dark:hover:bg-white/[0.08]"
                                  >
                                    <ImageIcon className="w-3.5 h-3.5" />
                                    <span>Attach image / video</span>
                                  </button>
                                </motion.div>
                              )}
                            </AnimatePresence>
                          </div>
                        </div>

                        {attachments.length > 0 && (
                          <div className="flex flex-wrap gap-2 pt-1">
                            {attachments.map((att) => (
                              <div
                                key={att.id}
                                className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-black/[0.05] dark:bg-white/[0.08] text-[11.5px] text-[#1d1d1f] dark:text-white"
                              >
                                {att.previewUrl ? (
                                  <img
                                    src={att.previewUrl}
                                    alt={att.name}
                                    className="w-4 h-4 rounded-full object-cover shrink-0"
                                  />
                                ) : att.type === "diagnostics" ? (
                                  <Activity className="w-3.5 h-3.5 text-[#007aff] shrink-0" />
                                ) : (
                                  <Paperclip className="w-3.5 h-3.5 text-[#007aff] shrink-0" />
                                )}
                                <span className="truncate max-w-[160px]">{att.name}</span>
                                <span className="text-black/45 dark:text-white/45">{att.size}</span>
                                <button
                                  type="button"
                                  aria-label={`Remove ${att.name}`}
                                  onClick={() =>
                                    setAttachments((prev) =>
                                      prev.filter((item) => item.id !== att.id),
                                    )
                                  }
                                  className="p-0.5 bg-transparent border-0 cursor-pointer text-black/45 dark:text-white/45 hover:text-black dark:hover:text-white"
                                >
                                  <X className="w-3 h-3" />
                                </button>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Visibility & Diagnostics Toggles */}
                      <MacCard>
                        <MacRow
                          title="Share publicly in Community"
                          description="Let other Sodium users view, upvote, and comment on this item."
                        >
                          <MacToggle
                            checked={sharePublicly}
                            onChange={setSharePublicly}
                            label="Share publicly in Community"
                          />
                        </MacRow>
                        <MacRow
                          title="Save local diagnostics copy"
                          description="Store attachment metadata and browser info on this device."
                        >
                          <MacToggle
                            checked={saveDiagnostics}
                            onChange={setSaveDiagnostics}
                            label="Save local diagnostics copy"
                          />
                        </MacRow>
                      </MacCard>

                      <p className="text-[11.5px] leading-relaxed text-black/45 dark:text-white/45 px-1">
                        When you submit feedback, Sodium may use the provided details and optional
                        diagnostics to improve apps and system experiences.
                      </p>

                      <div className="flex items-center gap-2.5 pt-1">
                        <button
                          type="submit"
                          disabled={isSubmitting || !summary.trim() || !details.trim() || !category}
                          className="h-[34px] px-6 rounded-full bg-[#007aff] hover:bg-[#006be0] text-white text-[13px] font-semibold border-0 cursor-pointer transition-opacity disabled:opacity-40 disabled:cursor-not-allowed"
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
                            navigateTab("home");
                          }}
                          className="h-[34px] px-6 rounded-full bg-black/[0.06] dark:bg-white/[0.1] hover:bg-black/[0.1] dark:hover:bg-white/[0.16] text-[#1d1d1f] dark:text-white text-[13px] font-medium border-0 cursor-pointer transition-colors"
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  )}
                </motion.div>
              )}

              {/* COMMUNITY */}
              {activeTab === "community" && (
                <FeedbackCollectionView
                  key="tab-community"
                  heading="Community feedback"
                  items={communityItems}
                  isMineView={false}
                  searchQuery={sidebarSearch}
                  onSearchChange={setSidebarSearch}
                  reduceMotion={reduceMotion}
                  animateContextualMenus={animateContextualMenus}
                  reportedIds={communityInteractions.reportedIds}
                  onNewFeedback={(kind) => {
                    setSubmittedEntry(null);
                    navigateTab("create", kind);
                  }}
                  onToggleVote={handleToggleVote}
                  onAddComment={handleAddComment}
                  onShare={handleShare}
                  onReportAbuse={handleReportAbuse}
                />
              )}

              {/* YOUR FEEDBACK */}
              {activeTab === "yours" && (
                <FeedbackCollectionView
                  key="tab-yours"
                  heading="Your feedback"
                  items={userFeedbacks}
                  isMineView={true}
                  searchQuery={sidebarSearch}
                  onSearchChange={setSidebarSearch}
                  reduceMotion={reduceMotion}
                  animateContextualMenus={animateContextualMenus}
                  reportedIds={[]}
                  onNewFeedback={(kind) => {
                    setSubmittedEntry(null);
                    navigateTab("create", kind);
                  }}
                  onToggleVote={handleToggleVote}
                  onAddComment={handleAddComment}
                  onShare={handleShare}
                  onDelete={handleDeleteUserFeedback}
                  onToggleVisibility={handleTogglePublicVisibility}
                />
              )}

              {/* OPTIONS */}
              {activeTab === "options" && (
                <motion.div
                  key="tab-options"
                  {...getTabSlideMotionProps(reduceMotion)}
                  className="max-w-[660px] space-y-6"
                >
                  <div className="space-y-2">
                    <h2 className="text-[13px] font-bold text-[#1d1d1f] dark:text-white px-1">
                      Appearance
                    </h2>
                    <MacCard>
                      <MacRow
                        title="Theme mode"
                        description="Updates Day or Night mode across Sodium."
                      >
                        <div className="inline-flex items-center p-[3px] rounded-full bg-black/[0.06] dark:bg-white/[0.1]">
                          {(
                            [
                              { value: "light", label: "Day" },
                              { value: "dark", label: "Night" },
                            ] as const
                          ).map((opt) => {
                            const active = settings.theme === opt.value;
                            return (
                              <button
                                key={opt.value}
                                type="button"
                                onClick={() => updateSetting("theme", opt.value)}
                                className={`h-[26px] px-3.5 rounded-full text-[12px] font-medium border-0 cursor-pointer transition-all ${
                                  active
                                    ? "bg-white dark:bg-[#3a3c42] text-[#1d1d1f] dark:text-white shadow-[0_1px_3px_rgba(0,0,0,0.12)]"
                                    : "bg-transparent text-black/60 dark:text-white/60"
                                }`}
                              >
                                {opt.label}
                              </button>
                            );
                          })}
                        </div>
                      </MacRow>
                    </MacCard>
                  </div>

                  <div className="space-y-2">
                    <h2 className="text-[13px] font-bold text-[#1d1d1f] dark:text-white px-1">
                      Defaults
                    </h2>
                    <MacCard>
                      <MacRow
                        title="Share feedback publicly by default"
                        description="Automatically publish new submissions to Community."
                      >
                        <MacToggle
                          checked={feedbackPrefs.sharePubliclyByDefault}
                          onChange={(val) =>
                            updateAppPreferenceSection("feedback", (prev) => ({
                              ...prev,
                              sharePubliclyByDefault: val,
                            }))
                          }
                          label="Share feedback publicly by default"
                        />
                      </MacRow>
                      <MacRow
                        title="Save diagnostics copy by default"
                        description="Keep a local diagnostics snapshot when submitting feedback."
                      >
                        <MacToggle
                          checked={feedbackPrefs.defaultSaveDiagnostics}
                          onChange={(val) =>
                            updateAppPreferenceSection("feedback", (prev) => ({
                              ...prev,
                              defaultSaveDiagnostics: val,
                            }))
                          }
                          label="Save diagnostics copy by default"
                        />
                      </MacRow>
                    </MacCard>
                  </div>

                  <div className="space-y-2">
                    <h2 className="text-[13px] font-bold text-[#1d1d1f] dark:text-white px-1">
                      Local Data
                    </h2>
                    <MacCard>
                      <MacRow
                        title="Saved feedback & diagnostics"
                        description={`${userFeedbacks.length} submission(s) · ${localDiagnosticsCount} diagnostics copy(ies)`}
                      >
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setUserFeedbacks([]);
                              try {
                                localStorage.removeItem(USER_FEEDBACKS_KEY);
                                localStorage.removeItem(LOCAL_DIAGNOSTICS_KEY);
                              } catch {
                                // ignore storage errors
                              }
                              setLocalDiagnosticsCount(0);
                              showAppToast("Cleared local submissions and diagnostics", {
                                appName: "Feedback",
                              });
                            }}
                            className="h-[28px] px-3 rounded-full bg-[#ff3b30]/12 hover:bg-[#ff3b30]/20 text-[#ff3b30] text-[12px] font-semibold border-0 cursor-pointer transition-colors"
                          >
                            Clear data
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              resetAppPreferenceSection("feedback");
                              showAppToast("Feedback options restored to defaults", {
                                appName: "Feedback",
                              });
                            }}
                            className="h-[28px] px-3 rounded-full bg-black/[0.06] dark:bg-white/[0.1] hover:bg-black/[0.1] dark:hover:bg-white/[0.16] text-[#1d1d1f] dark:text-white text-[12px] font-medium border-0 cursor-pointer transition-colors"
                          >
                            Reset defaults
                          </button>
                        </div>
                      </MacRow>
                    </MacCard>
                  </div>

                  <div className="space-y-2">
                    <h2 className="text-[13px] font-bold text-[#1d1d1f] dark:text-white px-1">
                      About
                    </h2>
                    <MacCard>
                      <button
                        type="button"
                        onClick={() => setAboutExpanded((v) => !v)}
                        className="w-full px-4 py-3 flex items-center justify-between gap-4 hover:bg-black/[0.03] dark:hover:bg-white/[0.04] cursor-pointer border-0 bg-transparent text-left"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="w-8 h-8 rounded-[9px] bg-[#007aff] text-white flex items-center justify-center shrink-0">
                            <Info className="w-4 h-4" />
                          </span>
                          <div className="min-w-0">
                            <div className="text-[13.5px] font-semibold text-[#1d1d1f] dark:text-white">
                              Feedback
                            </div>
                            <div className="text-[11.5px] text-black/45 dark:text-white/45 tabular-nums">
                              Version 27.27004.0
                            </div>
                          </div>
                        </div>
                        {aboutExpanded ? (
                          <ChevronUp className="w-4 h-4 opacity-60 shrink-0" />
                        ) : (
                          <ChevronDown className="w-4 h-4 opacity-60 shrink-0" />
                        )}
                      </button>

                      {aboutExpanded && (
                        <>
                          <button
                            type="button"
                            onClick={() => navigate?.("/system-settings")}
                            className="w-full px-4 pl-[60px] py-2.5 flex items-center justify-between text-[12.5px] text-[#1d1d1f] dark:text-white hover:bg-black/[0.03] dark:hover:bg-white/[0.04] cursor-pointer border-0 bg-transparent text-left"
                          >
                            <span>Open System Preferences</span>
                            <ExternalLink className="w-3.5 h-3.5 opacity-55 shrink-0" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              resetAppPreferenceSection("feedback");
                              showAppToast("Feedback options restored to defaults", {
                                appName: "Feedback",
                              });
                            }}
                            className="w-full px-4 pl-[60px] py-2.5 flex items-center justify-between text-[12.5px] text-[#1d1d1f] dark:text-white hover:bg-black/[0.03] dark:hover:bg-white/[0.04] cursor-pointer border-0 bg-transparent text-left"
                          >
                            <span>Restore default options</span>
                            <RotateCcw className="w-3.5 h-3.5 opacity-55 shrink-0" />
                          </button>
                        </>
                      )}
                    </MacCard>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </div>
  );
};

interface FeedbackCollectionViewProps {
  heading: string;
  items: FeedbackEntry[];
  isMineView: boolean;
  searchQuery: string;
  onSearchChange: (next: string) => void;
  reduceMotion: boolean;
  animateContextualMenus: boolean;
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
  searchQuery,
  onSearchChange,
  reduceMotion,
  animateContextualMenus,
  reportedIds,
  onNewFeedback,
  onToggleVote,
  onAddComment,
  onShare,
  onReportAbuse,
  onDelete,
  onToggleVisibility,
}) => {
  const [sortBy, setSortBy] = useState<SortOption>("upvotes");
  const [sortMenuOpen, setSortMenuOpen] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);

  const [typeFilter, setTypeFilter] = useState<"all" | FeedbackKind>("all");
  const [statusFilter, setStatusFilter] = useState<"all" | FeedbackStatus>("all");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");

  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});

  const sortRef = useRef<HTMLDivElement | null>(null);
  const filtersRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onMouseDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (sortRef.current && !sortRef.current.contains(target)) setSortMenuOpen(false);
      if (filtersRef.current && !filtersRef.current.contains(target)) setFiltersOpen(false);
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
    <motion.div {...getTabSlideMotionProps(reduceMotion)} className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-[22px] font-bold tracking-[-0.02em] text-[#1d1d1f] dark:text-white">
            {heading}
          </h2>
          <p className="text-[12px] text-black/45 dark:text-white/45 tabular-nums">
            {filteredItems.length} item{filteredItems.length === 1 ? "" : "s"}
          </p>
        </div>
      </div>

      {/* Search + Sort + Filters */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex-1 min-w-[200px] h-[34px] px-3 rounded-full bg-black/[0.05] dark:bg-white/[0.08] border border-black/[0.06] dark:border-white/[0.08] flex items-center gap-2">
          <Search className="w-3.5 h-3.5 opacity-50 shrink-0" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search feedback"
            aria-label={`Search ${heading}`}
            className="flex-1 min-w-0 !bg-transparent text-[12.5px] !outline-none !border-0 p-0 text-[#1d1d1f] dark:text-white placeholder:text-black/45 dark:placeholder:text-white/45"
          />
          {searchQuery && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => onSearchChange("")}
              className="w-4 h-4 rounded-full bg-black/15 dark:bg-white/20 flex items-center justify-center border-0 cursor-pointer"
            >
              <X className="w-2.5 h-2.5" />
            </button>
          )}
        </div>

        {/* Sort pill */}
        <div className="relative" ref={sortRef}>
          <button
            type="button"
            onClick={() => setSortMenuOpen((v) => !v)}
            className="h-[34px] px-3.5 rounded-full bg-black/[0.05] dark:bg-white/[0.08] hover:bg-black/[0.09] dark:hover:bg-white/[0.13] border border-black/[0.06] dark:border-white/[0.08] text-[12px] font-medium text-[#1d1d1f] dark:text-white inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <span className="text-black/50 dark:text-white/50">Sort:</span>
            <span>{sortLabel}</span>
            <ChevronDown className="w-3.5 h-3.5 opacity-60" />
          </button>

          <AnimatePresence>
            {sortMenuOpen && (
              <motion.div
                {...getContextMenuMotionProps(animateContextualMenus)}
                className="absolute right-0 top-full mt-1.5 w-44 rounded-[12px] bg-white/95 dark:bg-[#2a2c32]/95 backdrop-blur-xl border border-black/[0.1] dark:border-white/[0.14] shadow-2xl p-1 z-30"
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
                    onClick={() => {
                      setSortBy(opt.id);
                      setSortMenuOpen(false);
                    }}
                    className={`w-full px-3 py-1.5 rounded-[8px] text-left text-[12.5px] flex items-center justify-between border-0 cursor-pointer transition-colors ${
                      sortBy === opt.id
                        ? "bg-[#007aff]/12 text-[#007aff] dark:text-[#64b5ff] font-medium"
                        : "bg-transparent text-[#1d1d1f] dark:text-white hover:bg-black/[0.05] dark:hover:bg-white/[0.08]"
                    }`}
                  >
                    <span>{opt.label}</span>
                    {sortBy === opt.id && <Check className="w-3.5 h-3.5" />}
                  </button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Filter pill */}
        <div className="relative" ref={filtersRef}>
          <button
            type="button"
            onClick={() => setFiltersOpen((v) => !v)}
            className={`h-[34px] px-3.5 rounded-full text-[12px] font-medium inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap border transition-colors ${
              activeFilterCount > 0
                ? "bg-[#007aff]/12 border-[#007aff]/30 text-[#007aff] dark:text-[#64b5ff]"
                : "bg-black/[0.05] dark:bg-white/[0.08] hover:bg-black/[0.09] dark:hover:bg-white/[0.13] border-black/[0.06] dark:border-white/[0.08] text-[#1d1d1f] dark:text-white"
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5 opacity-75" />
            <span>Filter{activeFilterCount > 0 ? ` (${activeFilterCount})` : ""}</span>
          </button>

          <AnimatePresence>
            {filtersOpen && (
              <motion.div
                {...getContextMenuMotionProps(animateContextualMenus)}
                className="absolute right-0 top-full mt-1.5 w-64 rounded-[14px] bg-white/95 dark:bg-[#2a2c32]/95 backdrop-blur-xl border border-black/[0.1] dark:border-white/[0.14] shadow-2xl p-3.5 space-y-3 z-30"
              >
                <div className="space-y-1">
                  <label className="block text-[11px] font-semibold text-black/50 dark:text-white/50">
                    Type
                  </label>
                  <select
                    aria-label="Feedback type"
                    value={typeFilter}
                    onChange={(e) => setTypeFilter(e.target.value as "all" | FeedbackKind)}
                    className="w-full h-8 px-2.5 rounded-[8px] text-[12.5px] bg-black/[0.05] dark:bg-white/[0.09] border border-black/[0.08] dark:border-white/[0.1] text-[#1d1d1f] dark:text-white outline-none cursor-pointer"
                  >
                    <option value="all">All types</option>
                    <option value="suggestion">Suggestion</option>
                    <option value="problem">Problem</option>
                    <option value="compliment">Compliment</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="block text-[11px] font-semibold text-black/50 dark:text-white/50">
                    Status
                  </label>
                  <select
                    aria-label="Status"
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value as "all" | FeedbackStatus)}
                    className="w-full h-8 px-2.5 rounded-[8px] text-[12.5px] bg-black/[0.05] dark:bg-white/[0.09] border border-black/[0.08] dark:border-white/[0.1] text-[#1d1d1f] dark:text-white outline-none cursor-pointer"
                  >
                    <option value="all">All statuses</option>
                    <option value="We've got it">We&apos;ve got it</option>
                    <option value="We're working on this">We&apos;re working on this</option>
                    <option value="We've made improvements">We&apos;ve made improvements</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="block text-[11px] font-semibold text-black/50 dark:text-white/50">
                    Category
                  </label>
                  <select
                    aria-label="Category"
                    value={categoryFilter}
                    onChange={(e) => setCategoryFilter(e.target.value)}
                    className="w-full h-8 px-2.5 rounded-[8px] text-[12.5px] bg-black/[0.05] dark:bg-white/[0.09] border border-black/[0.08] dark:border-white/[0.1] text-[#1d1d1f] dark:text-white outline-none cursor-pointer"
                  >
                    <option value="all">All categories</option>
                    {FEEDBACK_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                {activeFilterCount > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setTypeFilter("all");
                      setStatusFilter("all");
                      setCategoryFilter("all");
                    }}
                    className="text-[12px] font-semibold text-[#007aff] dark:text-[#64b5ff] bg-transparent border-0 p-0 cursor-pointer hover:underline"
                  >
                    Reset filters
                  </button>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Cards List */}
      <div className="space-y-3 pt-0.5">
        {filteredItems.length === 0 ? (
          <div className="mac-feedback-card rounded-[16px] p-10 text-center space-y-3">
            <p className="text-[14.5px] font-semibold text-[#1d1d1f] dark:text-white">
              {isMineView && items.length === 0
                ? "You haven't submitted any feedback yet"
                : "No feedback matches your search or filters"}
            </p>
            <p className="text-[12.5px] text-black/50 dark:text-white/50">
              {isMineView && items.length === 0
                ? "Create new feedback to share a suggestion, report a problem, or send a compliment."
                : "Try clearing your search terms or resetting active filters."}
            </p>
            <button
              type="button"
              onClick={() => onNewFeedback()}
              className="h-[32px] px-4 rounded-full bg-[#007aff] hover:bg-[#006be0] text-white text-[12.5px] font-semibold border-0 cursor-pointer inline-flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New Feedback</span>
            </button>
          </div>
        ) : (
          filteredItems.map((item) => {
            const isExpanded = Boolean(expandedIds[item.id]);
            const isReported = reportedIds.includes(item.id);
            const draft = commentDrafts[item.id] || "";

            return (
              <div key={item.id} className="mac-feedback-card rounded-[14px] px-5 py-4 space-y-2.5">
                {/* Metadata */}
                <div className="flex flex-wrap items-center gap-1.5 text-[11.5px] text-black/45 dark:text-white/45">
                  <span>{formatKindLabel(item.type)}</span>
                  <span aria-hidden="true">·</span>
                  <span>{formatRelativeTime(item.createdAt)}</span>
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
                  className="block w-full text-left text-[15px] font-semibold leading-snug text-[#1d1d1f] dark:text-white bg-transparent border-0 p-0 cursor-pointer hover:text-[#007aff] dark:hover:text-[#64b5ff] transition-colors"
                >
                  {item.title}
                </button>

                {/* Status & Category Pills */}
                <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                  <span
                    className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${statusBadgeClass(
                      item.status,
                    )}`}
                  >
                    {item.status}
                  </span>
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] bg-black/[0.055] dark:bg-white/[0.08] text-black/65 dark:text-white/70">
                    {item.category}
                  </span>
                  {item.subCategory && (
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] bg-black/[0.055] dark:bg-white/[0.08] text-black/65 dark:text-white/70">
                      {item.subCategory}
                    </span>
                  )}
                </div>

                {item.officialResponse && !isExpanded && (
                  <button
                    type="button"
                    onClick={() => toggleExpand(item.id)}
                    className="inline-flex items-center gap-1.5 text-[11.5px] font-medium text-[#007aff] dark:text-[#64b5ff] bg-transparent border-0 p-0 cursor-pointer hover:underline"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Official response posted</span>
                  </button>
                )}

                {isExpanded && (
                  <div className="pt-3 mt-2 border-t border-black/[0.06] dark:border-white/[0.08] space-y-3">
                    <p className="text-[13px] leading-relaxed text-black/75 dark:text-white/80 whitespace-pre-wrap">
                      {item.description}
                    </p>

                    {(item.attachmentCount || 0) > 0 && (
                      <div className="flex flex-wrap items-center gap-2 text-[11.5px] text-black/50 dark:text-white/50">
                        <Paperclip className="w-3.5 h-3.5" />
                        <span>
                          {item.attachmentNames?.length
                            ? item.attachmentNames.join(", ")
                            : `${item.attachmentCount} attachment(s)`}
                        </span>
                        {item.savedDiagnostics && <span>· Diagnostics saved locally</span>}
                      </div>
                    )}

                    {item.officialResponse && (
                      <div className="rounded-[10px] p-3 bg-[#007aff]/[0.07] dark:bg-[#007aff]/[0.14] border border-[#007aff]/20 space-y-1">
                        <div className="text-[11.5px] font-semibold text-[#0066d6] dark:text-[#64b5ff]">
                          Official Sodium Response
                        </div>
                        <p className="text-[12.5px] leading-relaxed text-[#1d1d1f]/85 dark:text-white/85">
                          {item.officialResponse}
                        </p>
                      </div>
                    )}

                    {/* Comments */}
                    <div className="space-y-2 pt-1">
                      <div className="text-[12px] font-semibold text-[#1d1d1f] dark:text-white">
                        Comments ({item.comments.length})
                      </div>

                      {item.comments.map((cmt) => (
                        <div
                          key={cmt.id}
                          className="rounded-[10px] px-3 py-2 bg-black/[0.04] dark:bg-white/[0.06] space-y-0.5"
                        >
                          <div className="flex items-center gap-2 text-[11px]">
                            <span className="font-semibold text-[#1d1d1f] dark:text-white">
                              {cmt.author}
                            </span>
                            <span className="text-black/45 dark:text-white/45">
                              {formatRelativeTime(cmt.createdAt)}
                            </span>
                          </div>
                          <p className="text-[12.5px] text-black/75 dark:text-white/80">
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
                        className="flex items-center gap-2 pt-1"
                      >
                        <input
                          type="text"
                          value={draft}
                          onChange={(e) =>
                            setCommentDrafts((prev) => ({ ...prev, [item.id]: e.target.value }))
                          }
                          placeholder="Add a comment..."
                          className="flex-1 h-[30px] px-3 rounded-full text-[12px] bg-black/[0.04] dark:bg-white/[0.07] border border-black/[0.08] dark:border-white/[0.1] text-[#1d1d1f] dark:text-white outline-none focus:ring-2 focus:ring-[#007aff]/40"
                        />
                        <button
                          type="submit"
                          disabled={!draft.trim()}
                          className="h-[30px] px-3.5 rounded-full bg-[#007aff] text-white text-[12px] font-semibold border-0 cursor-pointer disabled:opacity-40"
                        >
                          Post
                        </button>
                      </form>
                    </div>
                  </div>
                )}

                {/* Action Row */}
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => onToggleVote(item)}
                    className={`h-[26px] px-2.5 rounded-full text-[11.5px] font-semibold inline-flex items-center gap-1 border-0 cursor-pointer tabular-nums transition-colors ${
                      item.upvotedByMe
                        ? "bg-[#007aff] text-white"
                        : "bg-black/[0.055] dark:bg-white/[0.08] text-black/75 dark:text-white/80 hover:bg-black/[0.1] dark:hover:bg-white/[0.14]"
                    }`}
                  >
                    <ArrowUp className="w-3 h-3" />
                    <span>{item.votes}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => toggleExpand(item.id)}
                    className="h-[26px] px-2.5 rounded-full bg-black/[0.04] dark:bg-white/[0.06] hover:bg-black/[0.08] dark:hover:bg-white/[0.12] text-[11.5px] text-black/65 dark:text-white/70 inline-flex items-center gap-1 border-0 cursor-pointer tabular-nums transition-colors"
                  >
                    <MessageSquare className="w-3 h-3" />
                    <span>{item.comments.length}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onShare(item)}
                    className="h-[26px] px-2.5 rounded-full bg-black/[0.04] dark:bg-white/[0.06] hover:bg-black/[0.08] dark:hover:bg-white/[0.12] text-[11.5px] text-black/65 dark:text-white/70 inline-flex items-center gap-1 border-0 cursor-pointer transition-colors"
                  >
                    <Share2 className="w-3 h-3" />
                    <span>Share</span>
                  </button>

                  {isMineView ? (
                    <>
                      {onToggleVisibility && (
                        <button
                          type="button"
                          onClick={() => onToggleVisibility(item.id)}
                          className="h-[26px] px-2.5 rounded-full bg-black/[0.04] dark:bg-white/[0.06] hover:bg-black/[0.08] dark:hover:bg-white/[0.12] text-[11.5px] text-black/65 dark:text-white/70 inline-flex items-center gap-1 border-0 cursor-pointer transition-colors"
                        >
                          {item.isPublic ? (
                            <Lock className="w-3 h-3" />
                          ) : (
                            <Globe className="w-3 h-3" />
                          )}
                          <span>{item.isPublic ? "Make private" : "Share publicly"}</span>
                        </button>
                      )}
                      {onDelete && (
                        <button
                          type="button"
                          onClick={() => onDelete(item.id)}
                          className="h-[26px] px-2.5 rounded-full bg-[#ff3b30]/10 hover:bg-[#ff3b30]/20 text-[11.5px] text-[#ff3b30] font-medium inline-flex items-center gap-1 border-0 cursor-pointer ml-auto transition-colors"
                        >
                          <Trash2 className="w-3 h-3" />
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
                        className="h-[26px] px-2.5 rounded-full bg-transparent hover:bg-black/[0.05] dark:hover:bg-white/[0.08] text-[11.5px] text-black/45 dark:text-white/45 inline-flex items-center gap-1 border-0 cursor-pointer ml-auto disabled:opacity-60 transition-colors"
                      >
                        <Flag className="w-3 h-3" />
                        <span>{isReported ? "Reported" : "Report"}</span>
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
