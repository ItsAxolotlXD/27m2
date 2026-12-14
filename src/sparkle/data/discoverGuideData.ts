export type DiscoverSectionGroup = "Core" | "Basic" | "Apps" | "Advanced";

export type AppGuideCategory = "System" | "Productivity" | "Media & Creative" | "Web & Community";

export interface GuideShortcut {
  keys: string[];
  action: string;
}

export interface GuideFeature {
  title: string;
  description: string;
}

export interface DiscoverGuideTopic {
  id: string;
  group: DiscoverSectionGroup;
  title: string;
  subtitle: string;
  summary: string;
  highlights: GuideFeature[];
  steps: { title: string; detail: string }[];
  shortcuts?: GuideShortcut[];
  actionLabel?: string;
  actionRoute?: string;
  actionState?: Record<string, unknown>;
  secondaryActionLabel?: string;
  secondaryActionRoute?: string;
  secondaryActionState?: Record<string, unknown>;
}

export interface DiscoverAppGuideItem {
  id: string;
  startAppId: string;
  name: string;
  category: AppGuideCategory;
  route?: string;
  externalUrl?: string;
  devOnly?: boolean;
  tagline: string;
  overview: string;
  capabilities: GuideFeature[];
  howToUse: string[];
  tips: string[];
  shortcuts?: GuideShortcut[];
}

export const DISCOVER_TOPICS: readonly DiscoverGuideTopic[] = [
  {
    id: "what-is-sodium",
    group: "Core",
    title: "What is Sodium?",
    subtitle: "Sodium 27 (Milestone 2) · Build 27001.Milestone 2",
    summary:
      "Sodium is a web-native desktop workspace modeled after Windows 11 and WinUI 3 principles. It brings multi-window multitasking, Virtual Desktops, live broadcast channels, and built-in productivity tools together inside a fast, cohesive browser environment.",
    highlights: [
      {
        title: "True Multi-Window Desktop",
        description:
          "Open apps in resizable, draggable Mica windows with Aero Snapping to the left, right, or top edges—or switch to Mobile mode for single-window full-screen touch navigation.",
      },
      {
        title: "Built-In WinUI 3 Workspace",
        description:
          "From Flow Explorer, Notes, Slateboard, and HTML Writer to Screenbox and Photopea, every core experience shares Fluent iconography, adaptive Day/Night themes, and keyboard shortcuts.",
      },
      {
        title: "Live Broadcasts & Community",
        description:
          "Stream live television channels in Watch, manage favorites, read update blogs, and share product feedback directly through Feedback Hub.",
      },
      {
        title: "Local-First Persistence",
        description:
          "Window layouts, pinned Begin apps, Virtual Desktops, notes, HTML projects, and settings persist automatically in your browser storage.",
      },
    ],
    steps: [
      {
        title: "Launch apps from Begin or Desktop",
        detail:
          "Click the Begin button on the Dockbar or open any icon directly from the desktop grid to launch an app window.",
      },
      {
        title: "Organize with Aero Snap & Virtual Desktops",
        detail:
          "Drag window title bars to the left or right screen edge to snap side-by-side, or open Task View to group windows across separate Virtual Desktops.",
      },
      {
        title: "Customize your workspace",
        detail:
          "Open Control center from the Dockbar tray to toggle Day/Night themes, Acrylic translucency, or Mobile mode at any time.",
      },
    ],
    shortcuts: [
      { keys: ["Alt", "Tab"], action: "Switch focus between open windows" },
      { keys: ["Win", "Tab"], action: "Open Task View & Virtual Desktops" },
      { keys: ["Win", "S"], action: "Open unified Search" },
    ],
    actionLabel: "Open About Sodium",
    actionRoute: "/sodver",
    secondaryActionLabel: "Explore Basic features",
    secondaryActionRoute: "/",
    secondaryActionState: { appSection: "basic-start-menu" },
  },
  {
    id: "basic-start-menu",
    group: "Basic",
    title: "Begin menu",
    subtitle: "Basics · App launcher, pins, and quick recommendations",
    summary:
      "The Begin menu is your central launchpad in Sodium OS. Browse pinned favorites, view the alphabetical All apps directory, inspect recent recommendations, or switch accounts and power actions.",
    highlights: [
      {
        title: "Pinned Grid & Synchronization",
        description:
          "Right-click any app icon in Begin to pin or unpin it from Begin or the Dockbar. Pins stay synchronized automatically across both menus.",
      },
      {
        title: "All Apps A–Z & Instant Filter",
        description:
          "Switch to the All apps view or use the built-in Begin search bar to filter every installed Sodium application by name or keyword.",
      },
      {
        title: "Mobile Mode Adaptation",
        description:
          "When Mobile mode is active, Begin switches to an icon-first tab rail with quick access to Preferences and a dedicated Exit Mobile button.",
      },
      {
        title: "Profile & Power Controls",
        description:
          "Manage your Sodium session, restart, lock, or jump straight into Preferences from the bottom footer bar.",
      },
    ],
    steps: [
      {
        title: "Open Begin",
        detail:
          "Click the Windows Begin icon on the centered (or left-aligned) Dockbar to reveal the Acrylic Begin flyout.",
      },
      {
        title: "Pin or unpin your daily tools",
        detail:
          "Right-click (or long-press in Mobile mode) any app tile to open its Fluent context menu and choose Pin to Begin or Pin to Dockbar.",
      },
      {
        title: "Jump straight to All apps",
        detail:
          "Use the Show all folder in the Pinned section to browse every app alphabetically with jump letters.",
      },
    ],
    shortcuts: [
      { keys: ["Ctrl", "Esc"], action: "Toggle the Begin menu" },
      { keys: ["Right Click"], action: "Pin, unpin, or open app options" },
    ],
    actionLabel: "Customize Begin in Preferences",
    actionRoute: "/project-odion",
    actionState: { appSection: "personalization" },
  },
  {
    id: "basic-taskbar",
    group: "Basic",
    title: "Dockbar",
    subtitle: "Basics · Window switching, Aero Snap, and System Tray",
    summary:
      "Sodium's Dockbar keeps Begin, Search, Task View, pinned apps, and active windows anchored at your chosen screen edge—bottom, top, left, or right—with live hover previews and right-click context actions.",
    highlights: [
      {
        title: "Flexible Alignment & Floating Bar",
        description:
          "Center icons like Windows 11 or align them to the left, adjust Dockbar thickness, auto-hide when idle, or enable floating Dockbar style in Preferences.",
      },
      {
        title: "Active App Indicators & Multi-Instance",
        description:
          "Running apps display a subtle accent underline indicator. Click to minimize or restore; right-click to close, pin, or open a new window.",
      },
      {
        title: "Aero Snap Integration",
        description:
          "Drag any desktop window's title bar to the left edge, right edge, or top edge to preview and snap into half-screen or maximized layouts.",
      },
      {
        title: "Streamlined Mobile Dockbar",
        description:
          "In Mobile mode, the Dockbar simplifies down to Search, Begin, and Task View, while the clock and system status move to a clean top bar.",
      },
    ],
    steps: [
      {
        title: "Pin favorite apps for one-click launch",
        detail:
          "Right-click an open app icon on the Dockbar and select Pin to Dockbar so it stays available even when closed.",
      },
      {
        title: "Snap two apps side by side",
        detail:
          "Drag one window to the left screen edge until the translucent Aero Snap preview appears, then release and snap a second window to the right.",
      },
      {
        title: "Configure edge & scale",
        detail:
          "Visit Preferences -> Personalization to adjust Dockbar position (Bottom, Top, Left, Right), auto-hide behavior, and alignment.",
      },
    ],
    shortcuts: [
      { keys: ["Drag Edge"], action: "Aero Snap window left, right, or maximize top" },
      { keys: ["Double Click"], action: "Double-click a window title bar to maximize/restore" },
    ],
    actionLabel: "Open Preferences",
    actionRoute: "/project-odion",
    actionState: { appSection: "system" },
  },
  {
    id: "basic-search",
    group: "Basic",
    title: "Search",
    subtitle: "Basics · Unified Spotlight-style search across Sodium",
    summary:
      "Dockbar Search lets you locate and launch apps, live TV channels, Feed articles, and system preferences from one keyboard-friendly flyout or dedicated Search view.",
    highlights: [
      {
        title: "Instant App & Keyword Matching",
        description:
          "Type partial names or keywords (like 'html', 'calc', or 'explorer') to immediately match installed Sodium applications.",
      },
      {
        title: "Channels, Articles & Preferences Results",
        description:
          "Results span live broadcast channels, recent Feed posts, and Preferences pages so you never have to dig through nested menus.",
      },
      {
        title: "In-App NavigationView Search",
        description:
          "Apps with WinUI 3 sidebars—including Discover, Preferences, Watch, and Gallery—also include a dedicated sidebar search box.",
      },
    ],
    steps: [
      {
        title: "Trigger Search",
        detail:
          "Click the Search icon on the Dockbar or open the Search app from Begin to focus the input immediately.",
      },
      {
        title: "Navigate with keyboard",
        detail:
          "Type your query, use Arrow keys to highlight a match, and press Enter to launch it directly in a window.",
      },
    ],
    shortcuts: [
      { keys: ["Win", "S"], action: "Open Search flyout" },
      { keys: ["Esc"], action: "Clear current query or dismiss Search" },
    ],
    actionLabel: "Open Search app",
    actionRoute: "/search",
  },
  {
    id: "basic-task-view",
    group: "Basic",
    title: "Mission Controls",
    subtitle: "Basics · Exposé window thumbnails and Virtual Desktops",
    summary:
      "Mission Controls presents a blurred desktop overview of every open and minimized window in an Exposé layout, paired with a top Spaces bar for managing Virtual Desktops.",
    highlights: [
      {
        title: "Live Exposé Window Thumbnails",
        description:
          "Instead of static placeholders, Mission Controls captures scaled live previews of your actual windows—including canvas drawings and editor content.",
      },
      {
        title: "Top Spaces Bar",
        description:
          "Create multiple desktops from the top bar, rename them inline, switch workspaces, or drag and drop window thumbnails onto another Space.",
      },
      {
        title: "Context Menu Window Management",
        description:
          "Right-click any window thumbnail to switch to it, move it to another desktop, create a new desktop for it, or close it.",
      },
      {
        title: "Mobile Touch Carousel",
        description:
          "In Mobile mode, Mission Controls transforms into a horizontal snap carousel where you can swipe cards left/right or flick up to close.",
      },
    ],
    steps: [
      {
        title: "Open Mission Controls",
        detail:
          "Click the Mission controls button next to Begin/Search on the Dockbar to reveal all open windows and Spaces.",
      },
      {
        title: "Create & organize Virtual Desktops",
        detail:
          "Click the + Space button in the top bar, then drag any window thumbnail onto a desktop card—or right-click a window and choose Move to.",
      },
      {
        title: "Rename or clean up desktops",
        detail:
          "Click the active desktop name below its thumbnail to rename it inline, or hover to close secondary desktops and merge remaining windows cleanly.",
      },
    ],
    shortcuts: [
      { keys: ["Win", "Tab"], action: "Open or close Mission Controls" },
      { keys: ["Left", "Right"], action: "Scroll cards in Mobile Mission Controls carousel" },
      { keys: ["Swipe Up"], action: "Dismiss an app card in Mobile mode" },
    ],
  },
  {
    id: "basic-control-center",
    group: "Basic",
    title: "Control center",
    subtitle: "Basics · Quick Settings, Theme, Acrylic, and Mobile mode",
    summary:
      "Open Control center from the system tray (or the top status bar in Mobile mode) to toggle system connectivity, switch Day/Night appearance, adjust audio/brightness, and enter Mobile mode.",
    highlights: [
      {
        title: "Quick System Toggles",
        description:
          "Toggle Wi-Fi, Bluetooth, Day/Night theme, Acrylic translucency, and Reduced Motion with instant visual feedback.",
      },
      {
        title: "One-Tap Mobile Mode",
        description:
          "Enable Mobile mode to optimize Sodium for touch/portrait screens: single full-screen active windows, 3-button bottom bar, and 5x4 paged app launcher.",
      },
      {
        title: "Audio & Display Sliders",
        description:
          "Fine-tune playback volume and display brightness right from the compact WinUI 3 flyout without leaving your current window.",
      },
    ],
    steps: [
      {
        title: "Open Control center",
        detail:
          "Click the network/sound/battery cluster at the far right of the desktop Dockbar (or the top-right status icons in Mobile mode).",
      },
      {
        title: "Try Mobile mode",
        detail:
          "Click the Mobile mode tile to switch layouts. To return to Desktop mode later, open Control center again or use the Exit button inside Begin.",
      },
    ],
    actionLabel: "Open System Preferences",
    actionRoute: "/project-odion",
    actionState: { appSection: "system" },
  },
  {
    id: "adv-design-principles",
    group: "Advanced",
    title: "Design principles",
    subtitle: "Advanced · WinUI 3 & Fluent Design architecture in Sodium",
    summary:
      "Sodium is engineered around Microsoft's WinUI 3 and Fluent Design System—balancing layered Mica and Acrylic depth, crisp typographic hierarchy, purposeful motion, and tactile feedback across desktop and mobile form factors.",
    highlights: [
      {
        title: "Layered Mica & Acrylic Materials",
        description:
          "App windows use subtle Mica tinting derived from your desktop wallpaper, while transient overlays like Begin, Control center, and Task View use deep Acrylic blur.",
      },
      {
        title: "NavigationView & Morphing Indicator",
        description:
          "Apps share a collapsible NavigationView sidebar featuring an animated vertical accent pill that glides smoothly between active tabs.",
      },
      {
        title: "Fluent Motion & Reduced Motion Support",
        description:
          "Transitions follow decelerating cubic curves (cubic-bezier(0.16, 1, 0.3, 1)) under 300ms, and automatically collapse to instant transitions when Reduce all motion is enabled.",
      },
      {
        title: "Responsive Window & Mobile Ergonomics",
        description:
          "Sidebars collapse gracefully into compact hamburger drawers in narrow windows, while Mobile mode enforces 44px+ touch targets and thumb-friendly controls.",
      },
    ],
    steps: [
      {
        title: "Inspect live WinUI 3 controls",
        detail:
          "Launch the WinUI 3 app to test buttons, toggle switches, sliders, checkboxes, dialogs, progress rings, and Fluent 3D iconography.",
      },
      {
        title: "Customize visual appearance",
        detail:
          "Visit Preferences -> Personalization to switch Day/Night modes, accent themes, wallpapers, and Mica/Acrylic translucency.",
      },
    ],
    actionLabel: "Open WinUI 3 Gallery",
    actionRoute: "/winui-3",
    secondaryActionLabel: "Open Personalization",
    secondaryActionRoute: "/project-odion",
    secondaryActionState: { appSection: "personalization" },
  },
  {
    id: "adv-insider-program",
    group: "Advanced",
    title: "Sodium Insider Program",
    subtitle: "Advanced · Milestone builds, Insider Flags, and community feedback",
    summary:
      "The Sodium Insider Program gives early adopters access to Sodium 27 Milestone builds, experimental feature flags, release notes, and direct collaboration through Feedback Hub.",
    highlights: [
      {
        title: "Current Channel: 27M2 (Build 27001)",
        description:
          "Includes rebuilt WinUI 3 Discover Guide, real-thumbnail Task View with Virtual Desktops, Aero Snapping, HTML Writer Studio, and Mobile mode.",
      },
      {
        title: "Insider Flags & Developer Testing",
        description:
          "Enable Developer / Experimental options in Preferences to unlock Insider Flags (/test) and preview upcoming platform capabilities before general rollout.",
      },
      {
        title: "Feedback Hub Integration",
        description:
          "File bug reports, propose UI refinements, attach diagnostic logs, and upvote community ideas—many Insider updates ship directly from Feedback Hub threads.",
      },
      {
        title: "Sodium Build Version & Info",
        description:
          "Track every build milestone in About Sodium (/sodver) or check build details inside Preferences.",
      },
    ],
    steps: [
      {
        title: "Verify your current build",
        detail:
          "Open About Sodium (/sodver) to view your full Sodium 27 Milestone version string and copy build metadata.",
      },
      {
        title: "Review build details in Preferences",
        detail: "Inspect build information and system settings under Preferences -> About Sodium.",
      },
      {
        title: "Submit Insider feedback",
        detail:
          "Open Feedback Hub to report bugs or suggest features—your submissions help shape Milestone 2 and future WinUI 3 refinements.",
      },
    ],
    actionLabel: "Open Feedback Hub",
    actionRoute: "/feedback",
    secondaryActionLabel: "Open About Sodium",
    secondaryActionRoute: "/project-odion",
    secondaryActionState: { appSection: "about" },
  },
];

export const DISCOVER_APPS_AZ: readonly DiscoverAppGuideItem[] = [
  {
    id: "app-guide-about-sodium",
    startAppId: "app-sodver",
    name: "About Sodium",
    category: "System",
    route: "/sodver",
    tagline: "Inspect OS version, build number, and license details",
    overview:
      "About Sodium (sodver) is a focused WinUI 3 system information dialog displaying your active Sodium 27 Milestone build, edition, and licensed user profile.",
    capabilities: [
      {
        title: "Build & Edition Inspector",
        description:
          "Displays Sodium 27 (Milestone 2), Version 27M2 (OS Build 27001.Milestone 2), and current Insider Preview edition status.",
      },
      {
        title: "One-Click Version Copy",
        description:
          "Copy the formatted OS build string straight to your clipboard when filing feedback or bug reports.",
      },
    ],
    howToUse: [
      "Open About Sodium from Begin or Search.",
      "Click Copy version details to copy the exact build identifier.",
      "Press Esc or click OK to dismiss the dialog.",
    ],
    tips: ["Include the copied build string whenever submitting a problem report in Feedback Hub."],
    shortcuts: [{ keys: ["Esc"], action: "Close About Sodium" }],
  },
  {
    id: "app-guide-calculator",
    startAppId: "app-calculator",
    name: "Calculator",
    category: "Productivity",
    route: "/calculator",
    tagline: "Standard & scientific arithmetic with WinUI 3 keypad",
    overview:
      "A clean Fluent Calculator designed for fast everyday math, scientific expressions, keyboard number entry, and calculation history.",
    capabilities: [
      {
        title: "Standard & Scientific Modes",
        description:
          "Switch seamlessly between standard arithmetic and trigonometric, logarithmic, and power functions.",
      },
      {
        title: "Live History Tape",
        description:
          "Review recent calculations and click prior results to reuse them in new expressions.",
      },
    ],
    howToUse: [
      "Launch Calculator from Begin or pin it to your Dockbar for instant access.",
      "Type numbers directly on your keyboard or click keypad buttons.",
      "Switch modes via the top mode selector when advanced functions are needed.",
    ],
    tips: ["Press Escape to quickly clear the current calculation input."],
    shortcuts: [
      { keys: ["Enter"], action: "Evaluate expression" },
      { keys: ["Esc"], action: "Clear entry" },
    ],
  },
  {
    id: "app-guide-camera",
    startAppId: "app-camera",
    name: "Camera",
    category: "Media & Creative",
    route: "/camera",
    tagline: "Live webcam viewfinder and photo capture",
    overview:
      "Use Camera to preview your connected webcam, frame shots cleanly, capture still photos, and manage saved snapshots.",
    capabilities: [
      {
        title: "Live Device Viewfinder",
        description:
          "Requests browser camera permission and streams a responsive, low-latency viewfinder inside a Sodium window.",
      },
      {
        title: "Instant Capture",
        description:
          "Snap still photos with shutter feedback and download or review your captures immediately.",
      },
    ],
    howToUse: [
      "Open Camera and grant browser camera permissions when prompted.",
      "Adjust framing or toggle camera options in the viewfinder bar.",
      "Click the shutter button to capture a snapshot.",
    ],
    tips: [
      "If no camera is detected, check browser site permissions or attach a webcam and refresh.",
    ],
  },
  {
    id: "app-guide-channels",
    startAppId: "app-channels",
    name: "Channels",
    category: "Media & Creative",
    route: "/channels",
    tagline: "Complete directory of live broadcast channels",
    overview:
      "Channels organizes all available live TV streams into a searchable, category-filtered directory with support for adding custom HLS/MP4 stream sources.",
    capabilities: [
      {
        title: "Category Filtering & Search",
        description:
          "Filter channels by broadcast network or genre and jump straight into live playback.",
      },
      {
        title: "Custom Stream Support",
        description:
          "Add your own custom channel names and stream URLs to expand your personal lineup.",
      },
    ],
    howToUse: [
      "Open Channels or use Watch -> Channels from the sidebar.",
      "Click any channel card to tune directly into Watch.",
      "Use Add custom channel to save your own stream links locally.",
    ],
    tips: ["Star your most-watched networks so they appear inside the Favorites tab."],
  },
  {
    id: "app-guide-craftmine",
    startAppId: "app-craftmine",
    name: "Craftmine",
    category: "Media & Creative",
    route: "/craftmine",
    tagline: "Interactive 3D voxel sandbox built into Sodium",
    overview:
      "Craftmine brings a playable WebGL voxel sandbox right onto your Sodium desktop—complete with block building, terrain exploration, and camera movement.",
    capabilities: [
      {
        title: "Real-Time 3D Voxel World",
        description:
          "Explore procedural terrain, place or break blocks, and build structures directly inside a Sodium window.",
      },
      {
        title: "Maximize for Immersion",
        description:
          "Maximize the Craftmine window or snap it beside a guide while you experiment.",
      },
    ],
    howToUse: [
      "Open Craftmine from Begin or Desktop.",
      "Click inside the viewport to capture pointer movement and explore.",
      "Use movement keys and mouse clicks to traverse and place blocks.",
    ],
    tips: ["Press Esc to release pointer lock whenever you want to switch windows."],
  },
  {
    id: "app-guide-discord",
    startAppId: "app-discord",
    name: "Discord",
    category: "Web & Community",
    externalUrl: "https://discord.gg/wcdjaDDayK",
    tagline: "Join the official Sodium community server",
    overview:
      "Connect directly with other Sodium users and contributors on Discord for release announcements, channel tips, and live support.",
    capabilities: [
      {
        title: "Community Channels",
        description:
          "Discuss upcoming Sodium Milestones, share themes or HTML Writer creations, and report live stream updates.",
      },
    ],
    howToUse: [
      "Click Discord in Begin or Launch Discord from this guide.",
      "Accept the community invite in your browser or Discord desktop app.",
    ],
    tips: ["Pair Discord feedback with Feedback Hub entries so bugs are tracked cleanly."],
  },
  {
    id: "app-guide-discover",
    startAppId: "app-home",
    name: "Discover",
    category: "System",
    route: "/",
    tagline: "Official WinUI 3 guide and app handbook for Sodium",
    overview:
      "Discover is Sodium's built-in onboarding and documentation hub. It walks through core desktop mechanics, lists every bundled app A–Z, and covers WinUI 3 design and Insider features.",
    capabilities: [
      {
        title: "Structured NavigationView Guide",
        description:
          "Organized into Home, What is Sodium?, Basic workspace controls, Apps A–Z, and Advanced design & Insider topics.",
      },
      {
        title: "Live Guide Search",
        description:
          "Type in the sidebar search box to jump instantly to any feature guide, keyboard shortcut, or app handbook.",
      },
    ],
    howToUse: [
      "Browse topics in the left WinUI 3 NavigationView sidebar.",
      "Click the Launch buttons inside any guide page to open that app immediately.",
      "Use the sidebar search box to filter across all topics and apps.",
    ],
    tips: [
      "Pin Discover to Begin or open it anytime from the desktop icon when exploring new features.",
    ],
  },
  {
    id: "app-guide-favorites",
    startAppId: "app-favorites",
    name: "Favorites",
    category: "Media & Creative",
    route: "/favorites",
    tagline: "One-click access to your starred broadcast channels",
    overview:
      "Favorites curates every live channel you've bookmarked across Watch and Channels into a focused launch grid.",
    capabilities: [
      {
        title: "Saved Lineup",
        description:
          "Your starred channels persist locally so you can resume watching without scrolling the full catalog.",
      },
    ],
    howToUse: [
      "Click the heart icon on any channel inside Watch or Channels.",
      "Open Favorites from Begin or Watch sidebar to jump directly to a saved stream.",
    ],
    tips: ["Remove a channel anytime by toggling its heart button off."],
  },
  {
    id: "app-guide-feedback",
    startAppId: "app-feedback",
    name: "Feedback",
    category: "System",
    route: "/feedback",
    tagline: "Report problems, suggest features, and upvote community ideas",
    overview:
      "Feedback Hub connects you directly with Sodium's improvement loop. Submit structured suggestions, bug reports, or compliments, attach files or diagnostics, and follow community proposals.",
    capabilities: [
      {
        title: "Structured Submission Flow",
        description:
          "Choose Suggestion, Problem, or Compliment, tag the Sodium category, and attach screenshots or diagnostic metadata.",
      },
      {
        title: "Community Feedback & Upvotes",
        description:
          "Browse top-voted proposals, filter by status, and add comments or upvotes to features you want prioritized.",
      },
      {
        title: "Your Feedback Tracker",
        description:
          "Review everything you've submitted locally with status updates and saved details.",
      },
    ],
    howToUse: [
      "Open Feedback from Begin and pick Make a suggestion, Report a problem, or Give a compliment.",
      "Fill out a concise summary and select the relevant Sodium area.",
      "Review Community Feedback to upvote existing requests before posting duplicates.",
    ],
    tips: [
      "Use the collapsible NavigationView sidebar to switch swiftly between Home, Create new, Community Feedback, and Your Feedback.",
    ],
  },
  {
    id: "app-guide-file-explorer",
    startAppId: "app-file-explorer",
    name: "Flow Explorer",
    category: "System",
    route: "/file-explorer",
    tagline: "Tabbed WinUI 3 file manager with Quick Access and preview pane",
    overview:
      "Flow Explorer provides a modern Windows 11-style tabbed file workspace merged directly into the window title bar, letting you manage virtual folders, documents, media, and saved files.",
    capabilities: [
      {
        title: "Titlebar Tabs & Address Bar",
        description:
          "Open multiple folders across tabs in the window title bar, navigate via breadcrumbs, and jump Back/Forward/Up.",
      },
      {
        title: "Quick Access & Standard Libraries",
        description:
          "Access Desktop, Downloads, Documents, Pictures, Music, and Videos with List, Compact, and Grid views.",
      },
      {
        title: "File Operations & Preview Pane",
        description:
          "Create folders, rename items, copy/cut/paste, inspect properties, and toggle the right-hand Preview Pane for instant file inspection.",
      },
    ],
    howToUse: [
      "Open Flow Explorer and use the left tree or Quick Access tiles to open folders.",
      "Click the + button in the merged titlebar to open another folder in a new tab.",
      "Right-click files or folders for Rename, Copy, Delete, and Properties options.",
    ],
    tips: [
      "Drag the empty area around titlebar tabs to move or Aero Snap the Flow Explorer window.",
    ],
    shortcuts: [
      { keys: ["F2"], action: "Rename selected item" },
      { keys: ["Delete"], action: "Move selected item to Recycle Bin / delete" },
    ],
  },
  {
    id: "app-guide-html-writer",
    startAppId: "app-html-writer",
    name: "HTML Writer",
    category: "Productivity",
    route: "/html-writer",
    tagline: "Split-view HTML/CSS/JS studio with live preview and templates",
    overview:
      "HTML Writer is a WinUI 3 web playground featuring a hamburger navigation sidebar, syntax-friendly editor, live sandboxed preview, starter templates, and saved local files.",
    capabilities: [
      {
        title: "Split Studio, Code & Preview Modes",
        description:
          "Work side-by-side in Split studio or focus on full-screen Code editor or Live preview from the left sidebar.",
      },
      {
        title: "Starter Templates & Saved Files",
        description:
          "Load ready-made templates or save your own HTML documents locally for iterative prototyping.",
      },
    ],
    howToUse: [
      "Launch HTML Writer and pick Split studio or start from a template in Templates.",
      "Edit HTML, CSS, or inline JavaScript on the left pane and watch the right preview update live.",
      "Save projects into Saved files so you can reopen or export them later.",
    ],
    tips: [
      "Collapse the left NavigationView sidebar using the titlebar hamburger button to maximize coding space.",
    ],
  },
  {
    id: "app-guide-ink-canvas",
    startAppId: "app-draws",
    name: "Ink Canvas",
    category: "Media & Creative",
    route: "/draws",
    tagline: "Freehand digital sketching and painting workspace",
    overview:
      "Ink Canvas gives you a clean, distraction-free drawing board for quick diagrams, hand-drawn notes, and digital illustrations.",
    capabilities: [
      {
        title: "Pen, Eraser & Color Palette",
        description:
          "Adjust stroke width, switch colors effortlessly, undo/redo strokes, and clear or export your artwork.",
      },
      {
        title: "Live Thumbnail Compatibility",
        description:
          "Your active canvas strokes appear live inside Task View's real-window thumbnails.",
      },
    ],
    howToUse: [
      "Open Ink Canvas and pick a brush size and ink color.",
      "Draw smoothly with mouse, trackpad, touch, or stylus.",
      "Export your completed drawing as an image file when finished.",
    ],
    tips: ["Pair Ink Canvas side-by-side with Notes using Aero Snap for visual brainstorming."],
  },
  {
    id: "app-guide-insider-flags",
    startAppId: "app-insider",
    name: "Insider Flags",
    category: "System",
    route: "/test",
    devOnly: true,
    tagline: "Experimental channel testing and Insider lab preview",
    overview:
      "Insider Flags (/test) exposes experimental streams and upcoming Sodium Insider capabilities when Developer Mode is active.",
    capabilities: [
      {
        title: "Experimental Stream Testing",
        description:
          "Test experimental channels, playback diagnostics, and pre-release UI flags safely.",
      },
    ],
    howToUse: [
      "Enable Developer / Experimental options inside Preferences if Insider Flags is hidden.",
      "Open Insider Flags from Begin -> Show all to inspect experimental feeds.",
    ],
    tips: ["Use Feedback Hub to report anomalies discovered while testing Insider builds."],
  },
  {
    id: "app-guide-notepad",
    startAppId: "app-notepad",
    name: "Slateboard",
    category: "Productivity",
    route: "/notepad",
    tagline: "Multi-tab WinUI 3 plain text and Markdown editor",
    overview:
      "Slateboard brings Windows 11's tabbed editor experience to Sodium—complete with merged titlebar tabs, character/word/line counts, find & replace, and persistent drafts.",
    capabilities: [
      {
        title: "Tabbed Document Bar",
        description:
          "Keep multiple scratchpads, code snippets, or Markdown drafts open simultaneously in titlebar tabs.",
      },
      {
        title: "Status Telemetry & Encoding",
        description:
          "Track line, column, word, and character counts with clean typography and font size controls.",
      },
    ],
    howToUse: [
      "Open Slateboard and start typing immediately in the active tab.",
      "Click + in the titlebar to add new tabs without opening separate windows.",
      "Save or export plain `.txt` / `.md` content whenever needed.",
    ],
    tips: ["Great for pasting quick notes without leaving your keyboard."],
    shortcuts: [{ keys: ["Ctrl", "S"], action: "Save current Slateboard document" }],
  },
  {
    id: "app-guide-notes",
    startAppId: "app-notes",
    name: "Notes",
    category: "Productivity",
    route: "/notes",
    tagline: "Rich notes, documents, presentations, and tables workspace",
    overview:
      "Notes is Sodium's full productivity suite for writing structured documents, managing rich notes, drafting slide decks, and organizing tabular data.",
    capabilities: [
      {
        title: "Multi-Format Office Workspace",
        description:
          "Create rich text documents, quick notes, presentation slides, and structured tables inside one unified app.",
      },
      {
        title: "Auto-Saved Local Notebooks",
        description:
          "Changes persist safely in browser storage with unsaved-change protection when closing tabs.",
      },
    ],
    howToUse: [
      "Open Notes from Begin or Desktop to browse recent items or start a new document.",
      "Use the formatting toolbar for headings, lists, highlights, and structured blocks.",
      "Export or print documents cleanly when ready to share.",
    ],
    tips: [
      "Use Slateboard for quick unformatted text and Notes when you need rich formatting, slides, or tables.",
    ],
  },
  {
    id: "app-guide-project-odion",
    startAppId: "app-project-odion",
    name: "Preferences",
    category: "System",
    route: "/project-odion",
    tagline: "WinUI 3 system, network, and device preferences workspace",
    overview:
      "Preferences is Sodium's next-generation control experience built with WinUI 3 surfaces, featuring System brightness & sound controls, Network & Bluetooth management, and modular sidebar categories.",
    capabilities: [
      {
        title: "System & Power Controls",
        description:
          "Adjust display brightness, sound output volume, Energy saver, and Night light in real time.",
      },
      {
        title: "Network & Bluetooth Hub",
        description:
          "Check connectivity status, toggle Mobile hotspot, Airplane mode, or Metered connection, and browse Bluetooth device categories.",
      },
      {
        title: "Unified WinUI 3 Sidebar",
        description:
          "Navigate seamlessly across Home, System, Network and connection, Personalization, Apps, Accounts, Date and time, Accessibility, and About Sodium.",
      },
    ],
    howToUse: [
      "Open Preferences from Begin or Control center.",
      "Choose any category on the collapsible left sidebar.",
      "Adjust sliders and toggles—changes apply immediately.",
    ],
    tips: [
      "Use System -> Night light or Energy saver for quick visual comfort and power optimization.",
    ],
  },
  {
    id: "app-guide-photopea",
    startAppId: "app-photopea",
    name: "Photopea",
    category: "Media & Creative",
    route: "/photopea",
    tagline: "Advanced layered PSD, PNG, and vector image editor",
    overview:
      "Photopea runs embedded inside a full Sodium window so you can retouch photography, edit PSD layers, create thumbnails, and export web graphics without leaving the OS.",
    capabilities: [
      {
        title: "Full Layer & Mask Editing",
        description:
          "Supports PSD, XCF, Sketch, XD, CDR, PNG, JPG, and SVG workflows with blend modes and adjustments.",
      },
      {
        title: "Desktop Window Multitasking",
        description:
          "Maximize Photopea or snap it beside Photos, Photos (Legacy), and Flow Explorer while assembling assets.",
      },
    ],
    howToUse: [
      "Open Photopea from Begin and wait a moment for the canvas workspace to initialize.",
      "Drag and drop an image or PSD file into the editor or create a New Project.",
      "Export via File -> Export as when your artwork is ready.",
    ],
    tips: ["Maximize the Photopea window for full toolbar and layer-panel breathing room."],
  },
  {
    id: "app-guide-photos",
    startAppId: "app-photos",
    name: "Photos",
    category: "Media & Creative",
    route: "/photos",
    tagline: "WinUI 3 photo & video library with Memories, Albums, Folders, and local import",
    overview:
      "Photos is Sodium's dedicated Windows 11 WinUI 3 media hub—separate from Photos (Legacy)—designed to store photos and videos locally, import files or whole folders from your device, organize albums, scrub through years on the timeline, and tune edits non-destructively.",
    capabilities: [
      {
        title: "Device & Folder Import",
        description:
          "Import multiple images and videos, whole device folders, or drag-and-drop media straight into your persistent library.",
      },
      {
        title: "Date-Grouped Grid & Timeline Scrubber",
        description:
          "Browse aspect-preserved date clusters, switch thumbnail density or filters, and jump across years via the right-edge timeline.",
      },
      {
        title: "Lightbox Viewer & Image Adjustments",
        description:
          "Inspect photos and play MP4/WebM videos, adjust brightness/contrast/warmth, rotate, or save edited copies and video frames.",
      },
    ],
    howToUse: [
      "Open Photos from Begin, Dockbar Search, or Desktop and click Import in the titlebar to pick photos, videos, or a folder.",
      "Browse All Photos, Memories, My Albums, Shared Albums, Favorites, or Folders in the NavigationView sidebar.",
      "Click any photo or video to open the WinUI 3 viewer, edit adjustments, or favorite and organize it into folders and albums.",
    ],
    tips: [
      "Drag and drop photos or video clips directly from your device anywhere onto the Photos window to import them instantly.",
    ],
    shortcuts: [
      { keys: ["Left", "Right"], action: "Previous / Next item in viewer" },
      { keys: ["F"], action: "Toggle Favorite" },
      { keys: ["Esc"], action: "Close viewer or clear selection" },
    ],
  },
  {
    id: "app-guide-screenbox",
    startAppId: "app-screenbox",
    name: "Screenbox",
    category: "Media & Creative",
    route: "/screenbox",
    tagline: "Modern Fluent video & audio player with playback controls",
    overview:
      "Screenbox is Sodium's WinUI 3 media player built for crisp video playback, local media file opening, speed control, frame snapshots, and minimalist theater controls.",
    capabilities: [
      {
        title: "Local Video & Stream Playback",
        description:
          "Open video or audio files from your device or paste compatible stream URLs for smooth playback.",
      },
      {
        title: "Speed, Seek & Snapshots",
        description:
          "Adjust playback rate (0.5x to 2x), jump forward/backward cleanly, and capture video frame snapshots.",
      },
    ],
    howToUse: [
      "Launch Screenbox from Begin or Desktop.",
      "Load a local video/audio file or select a media source from the player workspace.",
      "Use the floating Fluent transport bar at the bottom to scrub, adjust volume, toggle speed, or enter fullscreen.",
    ],
    tips: [
      "Hover the player edges when watching in fullscreen to reveal transport controls smoothly.",
    ],
    shortcuts: [
      { keys: ["Space"], action: "Play / Pause media" },
      { keys: ["Left", "Right"], action: "Seek backward / forward" },
    ],
  },
  {
    id: "app-guide-search",
    startAppId: "app-search",
    name: "Search",
    category: "System",
    route: "/search",
    tagline: "Fast unified search across apps, channels, articles, and settings",
    overview:
      "The Search experience scans every installed app, live TV channel, blog article, and preference entry from a single focused prompt.",
    capabilities: [
      {
        title: "Cross-OS Indexing",
        description:
          "Finds matches across Begin apps, Watch channels, Feed articles, and settings pages instantaneously.",
      },
    ],
    howToUse: [
      "Click the Search Dockbar icon or open Search from Begin.",
      "Type any keyword and click or press Enter on a result to launch it.",
    ],
    tips: ["Press Esc anytime to close the Search window or flyout."],
  },
  {
    id: "app-guide-watch",
    startAppId: "app-watch",
    name: "Watch",
    category: "Media & Creative",
    route: "/live-tv",
    tagline: "Live television streaming with HLS playback and channel lineup",
    overview:
      "Watch is Sodium's flagship live TV experience—streaming broadcast channels over HLS with fast channel switching, category browsing, and custom stream support.",
    capabilities: [
      {
        title: "Adaptive HLS Streaming",
        description:
          "Smooth live broadcast playback with quality/audio controls and responsive video framing.",
      },
      {
        title: "Channel Switcher & Favorites",
        description:
          "Jump between broadcast categories right from the NavigationView sidebar or star channels to Favorites.",
      },
    ],
    howToUse: [
      "Launch Watch from Begin or click any channel in the Channels directory.",
      "Use the sidebar categories to filter networks, or click the heart icon to save Favorites.",
      "Add custom stream URLs whenever you want to watch an external broadcast feed.",
    ],
    tips: [
      "Snap Watch to one side of the screen while taking notes or browsing Discover on the other.",
    ],
  },
  {
    id: "app-guide-weather",
    startAppId: "app-weather",
    name: "Weather",
    category: "Web & Community",
    route: "/weather",
    tagline: "Live conditions, forecasts, and WinUI 3 weather cards",
    overview:
      "Weather delivers real-time temperature, humidity, wind, precipitation, and multi-day outlook views wrapped in an atmospheric WinUI 3 interface.",
    capabilities: [
      {
        title: "Realtime Conditions & Forecast",
        description:
          "Inspect hourly trends, daily highs/lows, wind speed, and atmospheric metrics at a glance.",
      },
      {
        title: "Searchable Locations",
        description:
          "Switch cities quickly using the Weather sidebar search box or hamburger drawer.",
      },
    ],
    howToUse: [
      "Open Weather from Begin or the desktop widget.",
      "Search for your city in the sidebar to view live local conditions and upcoming forecasts.",
    ],
    tips: ["Pinned weather cards can also appear on your desktop widgets board."],
  },
  {
    id: "app-guide-winui3",
    startAppId: "app-winui3",
    name: "WinUI 3",
    category: "System",
    route: "/winui-3",
    tagline: "Interactive Fluent Design & WinUI 3 component showcase",
    overview:
      "WinUI 3 Gallery lets you explore, test, and inspect every Fluent UI primitive used across Sodium OS—from interactive buttons and toggles to Fluent 3D icons.",
    capabilities: [
      {
        title: "Interactive Control Lab",
        description:
          "Experiment live with Buttons, Toggles, Sliders, Checkboxes, Radio groups, Content Dialogs, and Progress Rings.",
      },
      {
        title: "Fluent Iconography Catalog",
        description:
          "Browse both crisp line glyphs and 3D Colore app icons used throughout Begin, Dockbar, and app sidebars.",
      },
    ],
    howToUse: [
      "Open WinUI 3 from Begin and select any control family in the left NavigationView sidebar.",
      "Test light vs. dark mode contrast and reduced-motion behavior live on each control.",
    ],
    tips: [
      "Compare WinUI 3 Gallery controls with Feedback Hub and Discover to see how Sodium maintains design consistency.",
    ],
  },
  {
    id: "app-guide-task-manager",
    startAppId: "app-task-manager",
    name: "Task Manager",
    category: "System",
    route: "/task-manager",
    tagline: "Monitor live apps, CPU/Memory/Disk performance, startup apps, and OS services",
    overview:
      "Task Manager gives you real-time visibility and control over running Sodium windows, background subsystems, live resource graphs, startup behavior, and system services.",
    capabilities: [
      {
        title: "Processes & Efficiency Mode",
        description:
          "Inspect live open windows and background services with heat-map resource columns, toggle Efficiency mode, or End task directly.",
      },
      {
        title: "Live Performance & Services",
        description:
          "Track real-time CPU, Memory, Disk, Network, and GPU telemetry waveforms alongside interactive Startup apps and Services toggles.",
      },
    ],
    howToUse: [
      "Open Task Manager from Begin, Search, Dockbar context menu, or /taskmgr in Direct Command.",
      "Select any process to End task, switch to its window, or toggle Efficiency mode.",
      "Click Run new task to launch any app route or command right from Task Manager.",
    ],
    tips: [
      "Switch tabs in the left sidebar to inspect Performance graphs, Startup impact, Users, Details, or Services.",
    ],
  },
];

export const DISCOVER_ALL_NAV_ORDER: readonly string[] = [
  "home",
  "what-is-sodium",
  "basic-start-menu",
  "basic-taskbar",
  "basic-search",
  "basic-task-view",
  "basic-control-center",
  ...DISCOVER_APPS_AZ.map((app) => app.id),
  "adv-design-principles",
  "adv-insider-program",
];
