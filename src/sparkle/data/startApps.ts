export type StartAppCategory =
  | "Accessibility"
  | "Creativity"
  | "Games"
  | "Entertainment"
  | "Developer Tools"
  | "Utilities & Tools"
  | "Other";

export const START_APP_CATEGORIES: readonly StartAppCategory[] = [
  "Accessibility",
  "Creativity",
  "Games",
  "Entertainment",
  "Developer Tools",
  "Utilities & Tools",
  "Other",
];

/** Apps that can appear in the Start menu. Icons are attached in WindowsStartMenu. */
export interface StartAppDef {
  id: string;
  label: string;
  route?: string;
  externalUrl?: string;
  keywords: string;
  category: StartAppCategory;
  /** Only listed when developer mode is on. */
  devOnly?: boolean;
  /** Hidden legacy app only launchable via /launch-legacy command. */
  legacyHidden?: boolean;
}

export const START_APPS: readonly StartAppDef[] = [
  {
    id: "app-watch",
    label: "TV",
    route: "/live-tv",
    keywords: "watch live tv channels truyen hinh",
    category: "Entertainment",
  },
  {
    id: "app-photos",
    label: "Photos",
    route: "/photos",
    keywords: "photos winui 3 pictures videos albums memories import anh",
    category: "Creativity",
  },
  {
    id: "app-gallery",
    label: "Photos (Legacy)",
    route: "/gallery",
    keywords: "gallery photos legacy media album anh",
    category: "Creativity",
    legacyHidden: true,
  },
  {
    id: "app-notes",
    label: "Notes",
    route: "/notes",
    keywords: "notes notepad write ghi chu",
    category: "Utilities & Tools",
  },
  {
    id: "app-draws",
    label: "Ink Canvas",
    route: "/draws",
    keywords: "ink canvas draws paint ve",
    category: "Creativity",
  },
  {
    id: "app-camera",
    label: "Camera",
    route: "/camera",
    keywords: "camera photo webcam may anh",
    category: "Creativity",
  },
  {
    id: "app-calculator",
    label: "Calculator",
    route: "/calculator",
    keywords: "calculator calc may tinh standard scientific math toan",
    category: "Utilities & Tools",
  },
  {
    id: "app-weather",
    label: "Weather",
    route: "/weather",
    keywords: "weather forecast thoi tiet du bao nhiet do rain wind fluentweather",
    category: "Utilities & Tools",
  },
  {
    id: "app-clock",
    label: "Calendar and Clock",
    route: "/clock",
    keywords:
      "calendar and clock calendar reminders events schedule agenda clock alarm timer stopwatch world clock focus sessions lich nhac nho su kien dong ho bao thuc hen gio",
    category: "Utilities & Tools",
  },
  {
    id: "app-sound-memos",
    label: "Sound Memos",
    route: "/sound-memos",
    keywords:
      "sound memos sound recorder voice memo audio record microphone wav mic ghi am am thanh",
    category: "Creativity",
  },
  {
    id: "app-craftmine",
    label: "Craftmine",
    route: "/craftmine",
    keywords: "craftmine minecraft game",
    category: "Games",
  },
  {
    id: "app-photopea",
    label: "Photopea",
    route: "/photopea",
    keywords: "photopea photoshop image editor",
    category: "Creativity",
  },
  {
    id: "app-file-explorer",
    label: "Flow Explorer",
    route: "/file-explorer",
    keywords:
      "flow explorer file explorer files folders drives documents downloads pictures explorer tep tin thu muc",
    category: "Utilities & Tools",
  },
  {
    id: "app-flower",
    label: "Flower (new)",
    route: "/flower",
    keywords:
      "flower new finder file explorer files folders documents downloads pictures macos liquid glass tep tin thu muc",
    category: "Utilities & Tools",
  },
  {
    id: "app-notepad",
    label: "Notes",
    route: "/notepad",
    keywords: "notes slateboard notepad text editor markdown plain text ghi chu winui 3",
    category: "Utilities & Tools",
  },
  {
    id: "app-html-writer",
    label: "HTML Playground",
    route: "/html-writer",
    keywords: "html playground html writer code editor css js preview winui 3 viet chay html",
    category: "Developer Tools",
  },
  {
    id: "app-channels",
    label: "Channels",
    route: "/channels",
    keywords: "channels tv directory danh sach kenh",
    category: "Entertainment",
  },
  {
    id: "app-favorites",
    label: "Favorites",
    route: "/favorites",
    keywords: "favorites yeu thich",
    category: "Entertainment",
  },
  {
    id: "app-winui3",
    label: "WinUI 3",
    route: "/winui-3",
    keywords: "winui 3 gallery fluent design",
    category: "Developer Tools",
  },
  {
    id: "app-search",
    label: "Search",
    route: "/search",
    keywords: "search spotlight tim kiem",
    category: "Utilities & Tools",
  },
  {
    id: "app-feedback",
    label: "Feedback",
    route: "/feedback",
    keywords: "feedback gop y",
    category: "Other",
  },
  {
    id: "app-project-odion",
    label: "Preferences",
    route: "/project-odion",
    keywords:
      "preferences settings project odion winui 3 system network bluetooth personalization apps accounts date time accessibility about sodium",
    category: "Utilities & Tools",
  },
  {
    id: "app-system-settings",
    label: "System Settings",
    route: "/system-settings",
    keywords:
      "system settings macos preferences appearance liquid glass desktop dock displays menu bar wallpaper sound network bluetooth lock screen date time apps accounts accessibility insider about",
    category: "Utilities & Tools",
  },
  {
    id: "app-screensight",
    label: "Screensight",
    route: "/screensight",
    keywords: "screensight text detector ocr scan copy find on screen click to do",
    category: "Accessibility",
  },
  {
    id: "app-task-manager",
    label: "Task Monitor",
    route: "/task-manager",
    keywords:
      "task monitor task manager taskmgr processes performance app history startup apps users details services cpu memory disk network",
    category: "Developer Tools",
  },
  {
    id: "app-sodver",
    label: "About Sodium",
    route: "/sodver",
    keywords: "about sodium sodver winver version build os info",
    category: "Other",
  },
  {
    id: "app-insider",
    label: "Insider Flags",
    route: "/test",
    keywords: "insider flags lab test developer",
    category: "Developer Tools",
    devOnly: true,
  },
];
