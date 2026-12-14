import type { OdionBluetoothCategoryId, OdionNavSection } from "../services/odionStorage";

export interface OdionSearchOption {
  id: string;
  title: string;
  subtitle: string;
  section: OdionNavSection;
  sectionLabel: string;
  keywords: string;
  focusKey?: string;
  bluetoothCategoryId?: OdionBluetoothCategoryId;
  action?: "rename-pc";
}

export const ODION_SEARCH_OPTIONS: OdionSearchOption[] = [
  {
    id: "home-rename-pc",
    title: "Rename your PC",
    subtitle: "Change this device name shown on the local network",
    section: "home",
    sectionLabel: "Home",
    keywords: "rename pc computer device name hostname",
    focusKey: "device-name",
    action: "rename-pc",
  },
  {
    id: "home-cloud-storage",
    title: "Cloud storage",
    subtitle: "Manage Sodium Drive storage quota and sync status",
    section: "home",
    sectionLabel: "Home",
    keywords: "cloud storage drive onedrive quota backup",
    focusKey: "cloud-storage",
  },
  {
    id: "system-display-brightness",
    title: "Display brightness",
    subtitle: "Adjust brightness of the built-in display",
    section: "system",
    sectionLabel: "System",
    keywords: "brightness screen display dim backlight monitor",
    focusKey: "display-brightness",
  },
  {
    id: "system-sound-volume",
    title: "Sound output volume",
    subtitle: "Adjust speakers volume or mute audio output",
    section: "system",
    sectionLabel: "System",
    keywords: "sound audio volume speakers mute output",
    focusKey: "sound-volume",
  },
  {
    id: "system-energy-saver",
    title: "Energy saver",
    subtitle: "Extend battery life by limiting background activity",
    section: "system",
    sectionLabel: "System",
    keywords: "battery power energy saver low power eco",
    focusKey: "energy-saver",
  },
  {
    id: "system-night-light",
    title: "Night light",
    subtitle: "Use warmer colors to help block blue light",
    section: "system",
    sectionLabel: "System",
    keywords: "night light blue light warm display filter eye care",
    focusKey: "night-light",
  },
  {
    id: "network-connection-status",
    title: "Network connection",
    subtitle: "View Ethernet 10Gb and wireless connectivity status",
    section: "network",
    sectionLabel: "Network and connection",
    keywords: "network wifi ethernet internet connection status",
    focusKey: "network-status",
  },
  {
    id: "network-mobile-hotspot",
    title: "Mobile hotspot",
    subtitle: "Share your internet connection over Wi-Fi",
    section: "network",
    sectionLabel: "Network and connection",
    keywords: "mobile hotspot tether share wifi internet",
    focusKey: "mobile-hotspot",
  },
  {
    id: "network-airplane-mode",
    title: "Airplane mode",
    subtitle: "Stop all wireless communication",
    section: "network",
    sectionLabel: "Network and connection",
    keywords: "airplane flight mode offline radios wifi bluetooth",
    focusKey: "airplane-mode",
  },
  {
    id: "network-metered-connection",
    title: "Metered connection",
    subtitle: "Limit background data usage for apps",
    section: "network",
    sectionLabel: "Network and connection",
    keywords: "metered connection bandwidth data limit usage",
    focusKey: "metered-connection",
  },
  {
    id: "network-bluetooth",
    title: "Bluetooth devices",
    subtitle: "Turn Bluetooth on or off and manage paired peripherals",
    section: "network",
    sectionLabel: "Network and connection",
    keywords: "bluetooth wireless devices pair peripheral",
    focusKey: "bluetooth-devices",
  },
  {
    id: "network-bt-printers",
    title: "Printers / Scanners",
    subtitle: "Manage wireless printers and document scanners",
    section: "network",
    sectionLabel: "Network and connection · Bluetooth",
    keywords: "printer scanner pdf print wireless",
    focusKey: "bluetooth-devices",
    bluetoothCategoryId: "printers",
  },
  {
    id: "network-bt-mouse",
    title: "Mouse / Touchpad",
    subtitle: "Precision pointer, scroll direction, and battery status",
    section: "network",
    sectionLabel: "Network and connection · Bluetooth",
    keywords: "mouse touchpad pointer cursor trackpad",
    focusKey: "bluetooth-devices",
    bluetoothCategoryId: "mouse",
  },
  {
    id: "network-bt-keyboard",
    title: "Keyboard",
    subtitle: "Wireless keyboards and input layouts",
    section: "network",
    sectionLabel: "Network and connection · Bluetooth",
    keywords: "keyboard wireless typing input",
    focusKey: "bluetooth-devices",
    bluetoothCategoryId: "keyboard",
  },
  {
    id: "network-bt-cameras",
    title: "Cameras",
    subtitle: "Connected webcams and imaging devices",
    section: "network",
    sectionLabel: "Network and connection · Bluetooth",
    keywords: "camera webcam video imaging",
    focusKey: "bluetooth-devices",
    bluetoothCategoryId: "cameras",
  },
  {
    id: "network-bt-mobile",
    title: "Mobile devices",
    subtitle: "Phone Link, nearby sync, and companion devices",
    section: "network",
    sectionLabel: "Network and connection · Bluetooth",
    keywords: "mobile phone link android nearby share",
    focusKey: "bluetooth-devices",
    bluetoothCategoryId: "mobile",
  },
  {
    id: "pers-themes",
    title: "Themes & wallpapers",
    subtitle: "Select desktop wallpaper and theme preset",
    section: "personalization",
    sectionLabel: "Personalization",
    keywords: "theme wallpaper background desktop image",
    focusKey: "themes",
  },
  {
    id: "pers-color-mode",
    title: "Choose your mode (Day / Night)",
    subtitle: "Change the colors that appear in Sodium OS and system apps",
    section: "personalization",
    sectionLabel: "Personalization",
    keywords:
      "day mode night mode dark mode light mode theme color appearance desktop background follows theme mode",
    focusKey: "color-mode",
  },
  {
    id: "pers-dynamic-themes",
    title: "Dynamic Themes",
    subtitle: "Automatically switch between Day and Night mode on a schedule",
    section: "personalization",
    sectionLabel: "Personalization",
    keywords:
      "dynamic themes schedule automatic day night light dark mode time sunset sunrise wallpaper import",
    focusKey: "dynamic-themes",
  },
  {
    id: "pers-spotlight",
    title: "Spotlight collection",
    subtitle: "Configure automatic Windows Spotlight backgrounds",
    section: "personalization",
    sectionLabel: "Personalization",
    keywords: "spotlight wallpaper refresh interval lock screen",
    focusKey: "spotlight",
  },
  {
    id: "pers-floating-taskbar",
    title: "Floating Dockbar",
    subtitle: "Lift the Dockbar off the edge of the screen with rounded corners",
    section: "personalization",
    sectionLabel: "Personalization · Dockbar",
    keywords: "floating dockbar dock task dock taskbar rounded edge",
    focusKey: "floating-taskbar",
  },
  {
    id: "pers-auto-hide-taskbar",
    title: "Auto-hide Dockbar",
    subtitle: "Auto-hide on idle, or only when windows maximize or overlap the Dockbar",
    section: "personalization",
    sectionLabel: "Personalization · Dockbar",
    keywords: "auto hide autohide smart dockbar dock task taskbar hide edge hover maximize overlap",
    focusKey: "auto-hide-taskbar",
  },
  {
    id: "pers-taskbar-location",
    title: "Dockbar location",
    subtitle: "Position Dockbar at Bottom, Top, Left, or Right",
    section: "personalization",
    sectionLabel: "Personalization · Dockbar",
    keywords: "dockbar dock task dock taskbar location position bottom top left right",
    focusKey: "taskbar-location",
  },
  {
    id: "pers-auto-hide-menubar",
    title: "Auto-hide Menubar",
    subtitle: "Automatically hide the Menubar when not in use and reveal it on top-edge hover",
    section: "personalization",
    sectionLabel: "Personalization · Menubar",
    keywords: "auto hide autohide menubar menu bar top bar hide edge hover",
    focusKey: "auto-hide-menubar",
  },
  {
    id: "pers-menubar-icons",
    title: "Menubar icons",
    subtitle:
      "Show or hide Search, App title, Widgets, Tray icons, Date and time, and User profile",
    section: "personalization",
    sectionLabel: "Personalization · Menubar",
    keywords:
      "menubar menu bar top bar icons search app title widgets tray icons date time user profile",
    focusKey: "menubar-icons",
  },
  {
    id: "pers-taskbar-search",
    title: "Dockbar Search box & icon",
    subtitle: "Hide, Search icon, or Search box on Dockbar",
    section: "personalization",
    sectionLabel: "Personalization · Dockbar",
    keywords: "dockbar dock task dock taskbar search hide icon box",
    focusKey: "taskbar-icons",
  },
  {
    id: "pers-task-view",
    title: "Mission controls button",
    subtitle: "Show or hide Mission controls on the Dockbar",
    section: "personalization",
    sectionLabel: "Personalization · Dockbar",
    keywords:
      "mission controls expose spaces task view virtual desktops dockbar dock task dock taskbar",
    focusKey: "taskbar-icons",
  },
  {
    id: "pers-widgets",
    title: "Widgets & weather on Dockbar",
    subtitle: "Configure Dockbar Widgets display style",
    section: "personalization",
    sectionLabel: "Personalization · Dockbar",
    keywords: "widgets weather dockbar dock task dock taskbar icon details",
    focusKey: "taskbar-icons",
  },
  {
    id: "pers-direct-command",
    title: "Direct Command Dockbar button",
    subtitle: "Show or hide Direct Command launcher on Dockbar",
    section: "personalization",
    sectionLabel: "Personalization · Dockbar",
    keywords: "direct command launcher dockbar dock task dock taskbar",
    focusKey: "taskbar-icons",
  },
  {
    id: "pers-dockbar-magnification",
    title: "Dockbar magnification",
    subtitle: "Magnify Dockbar icons on hover and adjust magnification size",
    section: "personalization",
    sectionLabel: "Personalization · Dockbar",
    keywords: "dockbar magnification magnify magnifying zoom scale dock icons hover size",
    focusKey: "dockbar-magnification",
  },
  {
    id: "apps-features",
    title: "Installed apps & features",
    subtitle: "Browse, uninstall, or reinstall Sodium OS apps",
    section: "apps",
    sectionLabel: "Apps and Features",
    keywords: "apps features uninstall reinstall programs software",
    focusKey: "apps-list",
  },
  {
    id: "accounts-profile",
    title: "Profile picture & display name",
    subtitle: "Customize avatar, display name, and account email",
    section: "accounts",
    sectionLabel: "Accounts",
    keywords: "account profile picture avatar display name email user",
    focusKey: "account-profile",
  },
  {
    id: "datetime-auto-time",
    title: "Set time automatically & manual time",
    subtitle: "Sync clock automatically or pick custom date and time",
    section: "datetime",
    sectionLabel: "Date and time",
    keywords: "date time clock sync automatic manual",
    focusKey: "auto-time",
  },
  {
    id: "datetime-timezone",
    title: "Time zone",
    subtitle: "Automatic time zone detection and UTC region picker",
    section: "datetime",
    sectionLabel: "Date and time",
    keywords: "timezone time zone utc region",
    focusKey: "timezone",
  },
  {
    id: "datetime-clock-format",
    title: "24-hour clock & Dockbar seconds",
    subtitle: "Format Dockbar clock, seconds display, and short date format",
    section: "datetime",
    sectionLabel: "Date and time",
    keywords: "24 hour clock seconds short date format dockbar dock task dock taskbar",
    focusKey: "clock-format",
  },
  {
    id: "accessibility-animation",
    title: "Animation",
    subtitle:
      "Adjust for best appearance/performance or toggle windows, dockbar, flyout, contextual menu, and control animations",
    section: "accessibility",
    sectionLabel: "Accessibility · Visual",
    keywords:
      "accessibility visual animation motion transitions reduce motion adjust best appearance performance animate windows dockbar dock flyout menus contextual menu controls",
    focusKey: "accessibility-animation",
  },
  {
    id: "accessibility-acrylic",
    title: "Acrylic",
    subtitle: "Render acrylic blur effects in some user interface elements",
    section: "accessibility",
    sectionLabel: "Accessibility · Visual",
    keywords: "accessibility visual acrylic blur glass transparency effects",
    focusKey: "accessibility-acrylic",
  },
  {
    id: "accessibility-charms-bar",
    title: "Charms bar",
    subtitle: "Show the right-edge Charms bar when hovering the right edge or right corners",
    section: "accessibility",
    sectionLabel: "Accessibility · Visual",
    keywords:
      "accessibility visual charms bar windows 8 edge hover clipboard mission controls begin search settings",
    focusKey: "accessibility-charms-bar",
  },
  {
    id: "accessibility-search-results",
    title: "Search results categories",
    subtitle:
      "Choose which type of items you can search for (Action, Apps, Files, Folders, Settings, Web)",
    section: "accessibility",
    sectionLabel: "Accessibility · Search",
    keywords: "accessibility search results action apps files folders settings web categories",
    focusKey: "accessibility-search-results",
  },
  {
    id: "accessibility-search-history",
    title: "Search history",
    subtitle: "Store or clear search history on this device to improve indexing",
    section: "accessibility",
    sectionLabel: "Accessibility · Search",
    keywords: "accessibility search history clear device indexing recent",
    focusKey: "accessibility-search-history",
  },
  {
    id: "insider-program-intro",
    title: "Sodium Insider Program",
    subtitle: "Early access builds, Sodium Canary, and testing program status",
    section: "insider-program",
    sectionLabel: "Insider Program",
    keywords: "insider program canary preview early access testing sodium",
    focusKey: "insider-introduction",
  },
  {
    id: "insider-vive-features",
    title: "Vive Features",
    subtitle: "Toggle experimental Sodium features and ViVeTool feature flags",
    section: "insider-program",
    sectionLabel: "Insider Program · Vive Features",
    keywords:
      "vive features vivetool flags experimental velocity touch keyboard flumojs natural language searching dynamic search previews dockbar magnification macos zoom size dreamscene video wallpaper animated background reimagined dockbar behavior menu bar top bar finder split",
    focusKey: "insider-vive-features",
  },
  {
    id: "about-sodium-page",
    title: "About Sodium",
    subtitle: "Build number, system version, and device specifications",
    section: "about-sodium",
    sectionLabel: "About Sodium",
    keywords: "about sodium version build specs os info sodver",
    focusKey: "device-name",
  },
  {
    id: "about-device-specs",
    title: "Device specifications",
    subtitle: "View processor, installed RAM, system type, and device name",
    section: "about-sodium",
    sectionLabel: "About Sodium",
    keywords: "device specifications hardware cpu processor ram memory 64-bit rename pc",
    focusKey: "about-device-specs",
  },
  {
    id: "about-sodium-specs",
    title: "Sodium specifications (Build 27001)",
    subtitle: "Sodium 27 (Milestone 1), Version 27M1, and WinUI 3 experience pack",
    section: "about-sodium",
    sectionLabel: "About Sodium",
    keywords: "sodium specifications edition version 27m1 os build 27001 2701c milestone 1",
    focusKey: "about-sodium-specs",
  },
];

export function filterOdionSearchOptions(query: string): OdionSearchOption[] {
  const clean = query.trim().toLowerCase();
  if (!clean) return [];
  const terms = clean.split(/\s+/).filter(Boolean);
  return ODION_SEARCH_OPTIONS.map((option) => {
    const titleLower = option.title.toLowerCase();
    const subtitleLower = option.subtitle.toLowerCase();
    const sectionLower = option.sectionLabel.toLowerCase();
    const keywordsLower = option.keywords.toLowerCase();
    const haystack = `${titleLower} ${subtitleLower} ${sectionLower} ${keywordsLower}`;
    if (!terms.every((t) => haystack.includes(t))) return null;

    let score = 0;
    if (titleLower === clean) score += 100;
    else if (titleLower.startsWith(clean)) score += 60;
    else if (titleLower.includes(clean)) score += 40;
    else if (keywordsLower.includes(clean)) score += 25;
    else score += 10;

    return { option, score };
  })
    .filter((item): item is { option: OdionSearchOption; score: number } => item !== null)
    .sort((a, b) => b.score - a.score)
    .map((item) => item.option);
}
