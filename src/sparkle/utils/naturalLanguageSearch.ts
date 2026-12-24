import type { SystemSettings } from "../hooks/useSettings";
import type { OdionSettingsState } from "../services/odionStorage";

export interface NaturalLanguageIntentMatch {
  id: string;
  aspectId: string;
  title: string;
  subtitle: string;
  route: string;
  startAppId?: string;
  score: number;
}

interface IntentRule {
  id: string;
  aspectId: string;
  title: string;
  subtitle: string;
  route: string;
  startAppId?: string;
  phrases: readonly string[];
  tokenGroups: ReadonlyArray<readonly string[]>;
}

const INTENT_RULES: readonly IntentRule[] = [
  {
    id: "nl-clock-alarm",
    aspectId: "page-clock",
    title: "Calendar and Clock",
    subtitle: "Open",
    route: "/clock",
    startAppId: "app-clock",
    phrases: [
      "set an alarm",
      "set alarm",
      "create alarm",
      "wake me up",
      "start a timer",
      "set a timer",
      "countdown timer",
      "start stopwatch",
      "focus session",
      "what time is it",
      "world clock",
      "current time",
      "today date",
      "open calendar",
      "check calendar",
      "add event",
      "create event",
      "add reminder",
      "set a reminder",
      "create reminder",
      "báo thức",
      "hẹn giờ",
      "đồng hồ bấm giờ",
      "mở lịch",
      "tạo sự kiện",
      "tạo nhắc nhở",
    ],
    tokenGroups: [
      ["alarm"],
      ["timer"],
      ["stopwatch"],
      ["countdown"],
      ["wake", "up"],
      ["focus", "session"],
      ["pomodoro"],
      ["clock"],
      ["calendar"],
      ["reminder"],
      ["reminders"],
      ["event"],
      ["events"],
      ["schedule"],
      ["time"],
      ["date"],
      ["day"],
      ["month"],
      ["year"],
      ["week"],
      ["minute"],
      ["minutes"],
      ["hour"],
      ["hours"],
      ["second"],
      ["seconds"],
    ],
  },
  {
    id: "nl-weather",
    aspectId: "page-weather",
    title: "Weather",
    subtitle: "Open",
    route: "/weather",
    startAppId: "app-weather",
    phrases: [
      "what's the weather like",
      "whats the weather like",
      "how is the weather",
      "how's the weather",
      "weather forecast",
      "is it going to rain",
      "will it rain",
      "temperature outside",
      "check the weather",
      "weather in",
      "dự báo thời tiết",
      "thời tiết hôm nay",
    ],
    tokenGroups: [
      ["weather"],
      ["forecast"],
      ["degree"],
      ["degrees"],
      ["temp"],
      ["temperature"],
      ["hot"],
      ["cold"],
      ["warm"],
      ["wind"],
      ["windy"],
      ["rain"],
      ["rainy"],
      ["sun"],
      ["sunny"],
      ["moon"],
      ["thời", "tiết"],
    ],
  },
  {
    id: "nl-watch-tv",
    aspectId: "page-watch",
    title: "Watch",
    subtitle: "Open",
    route: "/live-tv",
    startAppId: "app-watch",
    phrases: [
      "i want to watch tv",
      "want to watch tv",
      "watch live tv",
      "watch television",
      "stream tv",
      "watch a channel",
      "watch news live",
      "xem truyền hình",
      "xem tivi",
      "xem tv",
    ],
    tokenGroups: [
      ["watch", "tv"],
      ["watch", "television"],
      ["live", "tv"],
      ["stream", "tv"],
      ["xem", "tv"],
    ],
  },
  {
    id: "nl-channels",
    aspectId: "page-channels",
    title: "Channels",
    subtitle: "Open",
    route: "/channels",
    startAppId: "app-channels",
    phrases: [
      "browse tv channels",
      "find a channel",
      "all tv channels",
      "channel directory",
      "list of channels",
    ],
    tokenGroups: [
      ["browse", "channel"],
      ["all", "channels"],
      ["tv", "channels"],
    ],
  },
  {
    id: "nl-write-note",
    aspectId: "page-notes",
    title: "Notes",
    subtitle: "Open",
    route: "/notepad",
    startAppId: "app-notepad",
    phrases: [
      "write a note",
      "take a note",
      "jot something down",
      "jot down",
      "make a memo",
      "create a note",
      "new note",
      "write reminder",
      "viết ghi chú",
      "tạo ghi chú",
    ],
    tokenGroups: [
      ["write", "note"],
      ["take", "note"],
      ["create", "note"],
      ["make", "note"],
      ["new", "note"],
      ["memo"],
      ["jot"],
    ],
  },
  {
    id: "nl-slateboard",
    aspectId: "page-notepad",
    title: "Slateboard",
    subtitle: "Open",
    route: "/notepad",
    startAppId: "app-notepad",
    phrases: [
      "open text editor",
      "plain text document",
      "write markdown",
      "edit text file",
      "open notepad",
    ],
    tokenGroups: [["text", "editor"], ["markdown"], ["notepad"]],
  },
  {
    id: "nl-play-games",
    aspectId: "page-craftmine",
    title: "Craftmine",
    subtitle: "Open",
    route: "/craftmine",
    startAppId: "app-craftmine",
    phrases: [
      "play games",
      "play a game",
      "i want to play games",
      "i want to play a game",
      "play minecraft",
      "gaming",
      "play craftmine",
      "chơi game",
      "chơi trò chơi",
    ],
    tokenGroups: [
      ["play", "game"],
      ["play", "games"],
      ["want", "play"],
      ["minecraft"],
      ["chơi", "game"],
    ],
  },
  {
    id: "nl-organize-files",
    aspectId: "page-file-explorer",
    title: "Searcher",
    subtitle: "Open",
    route: "/flower",
    startAppId: "app-flower",
    phrases: [
      "organize files",
      "manage files",
      "browse my files",
      "open my folders",
      "check downloads",
      "find my documents",
      "sắp xếp tệp",
      "quản lý tệp",
      "mở thư mục",
    ],
    tokenGroups: [
      ["organize", "file"],
      ["organize", "files"],
      ["manage", "files"],
      ["manage", "folder"],
      ["my", "files"],
      ["browse", "folder"],
      ["open", "documents"],
      ["open", "downloads"],
    ],
  },
  {
    id: "nl-give-feedback",
    aspectId: "page-feedback",
    title: "Feedback",
    subtitle: "Open",
    route: "/feedback",
    startAppId: "app-feedback",
    phrases: [
      "give feedback",
      "send feedback",
      "report a bug",
      "report an issue",
      "suggest a feature",
      "leave feedback",
      "gửi góp ý",
      "báo lỗi",
    ],
    tokenGroups: [
      ["feedback"],
      ["report", "bug"],
      ["report", "issue"],
      ["suggest", "feature"],
      ["góp", "ý"],
    ],
  },
  {
    id: "nl-photopea",
    aspectId: "page-photopea",
    title: "Photopea",
    subtitle: "Open",
    route: "/photopea",
    startAppId: "app-photopea",
    phrases: [
      "edit a photo",
      "edit an image",
      "crop picture",
      "retouch photo",
      "open photoshop",
      "chỉnh sửa ảnh",
    ],
    tokenGroups: [
      ["edit", "photo"],
      ["edit", "image"],
      ["edit", "picture"],
      ["crop", "photo"],
      ["photoshop"],
    ],
  },
  {
    id: "nl-vtvgo",
    aspectId: "page-vtvgo",
    title: "VTVgo",
    subtitle: "Open",
    route: "/vtvgo",
    startAppId: "app-vtvgo",
    phrases: ["open vtvgo", "watch vtv", "watch vtvgo", "vtv go", "xem vtv", "truyền hình vtv"],
    tokenGroups: [["vtvgo"], ["vtv", "go"], ["xem", "vtv"]],
  },
  {
    id: "nl-wikipedia",
    aspectId: "page-wikipedia",
    title: "Wikipedia",
    subtitle: "Open",
    route: "/wikipedia",
    startAppId: "app-wikipedia",
    phrases: [
      "open wikipedia",
      "open wiki",
      "wikipedia tiếng việt",
      "bách khoa toàn thư",
      "tra cứu wikipedia",
    ],
    tokenGroups: [["wikipedia"], ["wiki"], ["bách", "khoa"]],
  },
  {
    id: "nl-draw",
    aspectId: "page-draws",
    title: "Ink Canvas",
    subtitle: "Open",
    route: "/draws",
    startAppId: "app-draws",
    phrases: ["draw something", "sketch an idea", "paint on canvas", "open paint", "vẽ tranh"],
    tokenGroups: [["draw"], ["sketch"], ["doodle"], ["paint", "canvas"]],
  },
  {
    id: "nl-photos",
    aspectId: "page-photos",
    title: "Photos",
    subtitle: "Open",
    route: "/photos",
    startAppId: "app-photos",
    phrases: ["view my photos", "look at pictures", "open gallery", "my photo memories", "xem ảnh"],
    tokenGroups: [
      ["view", "photos"],
      ["my", "photos"],
      ["my", "pictures"],
      ["photo", "album"],
    ],
  },
  {
    id: "nl-camera",
    aspectId: "page-camera",
    title: "Camera",
    subtitle: "Open",
    route: "/camera",
    startAppId: "app-camera",
    phrases: ["take a photo", "take a picture", "take a selfie", "open webcam", "chụp ảnh"],
    tokenGroups: [["take", "photo"], ["take", "picture"], ["selfie"], ["webcam"]],
  },
  {
    id: "nl-calculator",
    aspectId: "page-calculator",
    title: "Calculator",
    subtitle: "Open",
    route: "/calculator",
    startAppId: "app-calculator",
    phrases: ["do math", "calculate something", "open calculator", "tính toán"],
    tokenGroups: [["calculate"], ["do", "math"], ["calculator"]],
  },
  {
    id: "nl-media-player",
    aspectId: "page-screenbox",
    title: "Screenbox",
    subtitle: "Open",
    route: "/screenbox",
    startAppId: "app-screenbox",
    phrases: ["play a video", "watch a movie file", "play music file", "open media player"],
    tokenGroups: [
      ["media", "player"],
      ["play", "video"],
      ["video", "player"],
    ],
  },
  {
    id: "nl-html-writer",
    aspectId: "page-html-writer",
    title: "HTML Writer",
    subtitle: "Open",
    route: "/html-writer",
    startAppId: "app-html-writer",
    phrases: ["write html code", "build a webpage", "preview html", "code editor"],
    tokenGroups: [["write", "html"], ["html", "editor"], ["webpage"]],
  },
  {
    id: "nl-task-manager",
    aspectId: "page-task-manager",
    title: "Activity Monitor",
    subtitle: "Open",
    route: "/activity-monitor",
    startAppId: "app-activity-monitor",
    phrases: [
      "check cpu usage",
      "memory usage",
      "running processes",
      "close frozen app",
      "system performance",
      "task manager",
    ],
    tokenGroups: [
      ["task"],
      ["tasks"],
      ["cpu"],
      ["process"],
      ["processes"],
      ["performance"],
      ["services"],
      ["startup"],
      ["memory"],
      ["disk"],
      ["gpu"],
      ["frozen", "app"],
      ["task", "manager"],
    ],
  },
  {
    id: "nl-screensight",
    aspectId: "page-screensight",
    title: "Screensight",
    subtitle: "Open",
    route: "/screensight",
    startAppId: "app-screensight",
    phrases: ["extract text from image", "scan text on screen", "copy text ocr"],
    tokenGroups: [["extract", "text"], ["scan", "text"], ["ocr"]],
  },
  {
    id: "nl-sound-memos",
    aspectId: "page-sound-memos",
    title: "Sound Memos",
    subtitle: "Open",
    route: "/sound-memos",
    startAppId: "app-sound-memos",
    phrases: [
      "record audio",
      "record voice",
      "voice memo",
      "voice recorder",
      "sound recorder",
      "sound memos",
      "ghi âm",
    ],
    tokenGroups: [
      ["record", "audio"],
      ["record", "voice"],
      ["voice", "memo"],
      ["voice", "recorder"],
      ["sound", "recorder"],
      ["sound", "memo"],
      ["sound", "memos"],
      ["microphone", "record"],
    ],
  },
  {
    id: "nl-settings",
    aspectId: "page-project-odion",
    title: "Preferences",
    subtitle: "Open",
    route: "/project-odion",
    startAppId: "app-project-odion",
    phrases: [
      "make cursor bigger",
      "increase mouse cursor size",
      "mouse pointer size",
      "change settings",
      "customize system",
      "turn on dark mode",
      "turn on light mode",
      "turn on night mode",
      "turn on day mode",
      "adjust screen brightness",
      "change volume",
      "turn on night light",
      "cài đặt hệ thống",
    ],
    tokenGroups: [
      ["cursor", "bigger"],
      ["cursor", "size"],
      ["pointer", "size"],
      ["mouse", "size"],
      ["change", "settings"],
      ["system", "settings"],
      ["brightness"],
      ["bright"],
      ["dim"],
      ["volume"],
      ["sound"],
      ["loud"],
      ["hear"],
      ["unclear"],
      ["clear"],
      ["night", "light"],
      ["dark", "mode"],
      ["light", "mode"],
      ["night", "mode"],
      ["day", "mode"],
    ],
  },
  {
    id: "nl-dockbar-magnification",
    aspectId: "flag-dockbar-magnification",
    title: "Dockbar magnification",
    subtitle: "Personalization · Dockbar",
    route: "/project-odion",
    phrases: [
      "dockbar magnification",
      "dock magnification",
      "magnify dockbar",
      "magnifying dockbar",
      "zoom dockbar",
      "scale dockbar",
      "magnify icons",
      "zoom dock icons",
    ],
    tokenGroups: [["magnify"], ["magnifying"], ["magnification"], ["zoom"], ["scale"]],
  },
];

function normalizeQuery(input: string): string {
  return input
    .toLowerCase()
    .replace(/['’?!.,:;()[\]{}]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function hasKeywordWord(norm: string, words: Set<string>, keyword: string): boolean {
  if (keyword.includes(" ")) {
    return new RegExp(`\\b${escapeRegExp(keyword)}\\b`).test(norm);
  }
  return words.has(keyword);
}

export function matchNaturalLanguageIntents(query: string): NaturalLanguageIntentMatch[] {
  const norm = normalizeQuery(query);
  if (!norm) return [];
  const words = new Set(norm.split(" ").filter(Boolean));
  const results: NaturalLanguageIntentMatch[] = [];

  for (const rule of INTENT_RULES) {
    let bestScore = 0;

    for (const phrase of rule.phrases) {
      const p = normalizeQuery(phrase);
      if (norm === p) {
        bestScore = Math.max(bestScore, 100);
      } else if (norm.includes(p)) {
        bestScore = Math.max(bestScore, 90);
      } else if (p.includes(norm) && norm.length >= 4) {
        bestScore = Math.max(bestScore, 70);
      }
    }

    for (const group of rule.tokenGroups) {
      if (group.every((tok) => hasKeywordWord(norm, words, tok))) {
        bestScore = Math.max(bestScore, 70 + group.length * 5);
      }
    }

    if (bestScore > 0) {
      results.push({
        id: rule.id,
        aspectId: rule.aspectId,
        title: rule.title,
        subtitle: rule.subtitle,
        route: rule.route,
        ...(rule.startAppId ? { startAppId: rule.startAppId } : {}),
        score: bestScore,
      });
    }
  }

  return results.sort((a, b) => b.score - a.score);
}

export interface WeatherPreviewCity {
  id: string;
  cityName: string;
  aliases: readonly string[];
  tempC: number;
  highC: number;
  lowC: number;
  condition: "cloudy" | "sunny" | "rain" | "partly";
  weatherCode: number;
  conditionLabel: string;
  isDay: boolean;
  defaultUnit: "F" | "C";
  timeZone: string;
}

const WEATHER_CITY_PRESETS: readonly WeatherPreviewCity[] = [
  {
    id: "san-diego",
    cityName: "San Diego",
    aliases: ["san diego"],
    tempC: 19,
    highC: 29,
    lowC: 18,
    condition: "partly",
    weatherCode: 2,
    conditionLabel: "Partly sunny",
    isDay: true,
    defaultUnit: "F",
    timeZone: "America/Los_Angeles",
  },
  {
    id: "hanoi",
    cityName: "Hà Nội",
    aliases: ["hanoi", "ha noi", "hà nội"],
    tempC: 23,
    highC: 26,
    lowC: 19,
    condition: "partly",
    weatherCode: 2,
    conditionLabel: "Partly cloudy",
    isDay: true,
    defaultUnit: "C",
    timeZone: "Asia/Bangkok",
  },
  {
    id: "hcmc",
    cityName: "TP. Hồ Chí Minh",
    aliases: ["ho chi minh", "hcmc", "saigon", "sài gòn", "tp hcm"],
    tempC: 32,
    highC: 34,
    lowC: 25,
    condition: "sunny",
    weatherCode: 0,
    conditionLabel: "Sunny",
    isDay: true,
    defaultUnit: "C",
    timeZone: "Asia/Bangkok",
  },
  {
    id: "danang",
    cityName: "Đà Nẵng",
    aliases: ["da nang", "đà nẵng", "danang"],
    tempC: 25,
    highC: 27,
    lowC: 22,
    condition: "rain",
    weatherCode: 61,
    conditionLabel: "Light rain",
    isDay: true,
    defaultUnit: "C",
    timeZone: "Asia/Bangkok",
  },
  {
    id: "tokyo",
    cityName: "Tokyo",
    aliases: ["tokyo"],
    tempC: 18,
    highC: 21,
    lowC: 13,
    condition: "partly",
    weatherCode: 2,
    conditionLabel: "Partly sunny",
    isDay: true,
    defaultUnit: "C",
    timeZone: "Asia/Tokyo",
  },
  {
    id: "london",
    cityName: "London",
    aliases: ["london"],
    tempC: 14,
    highC: 16,
    lowC: 9,
    condition: "cloudy",
    weatherCode: 3,
    conditionLabel: "Cloudy",
    isDay: true,
    defaultUnit: "C",
    timeZone: "Europe/London",
  },
  {
    id: "new-york",
    cityName: "New York",
    aliases: ["new york", "nyc"],
    tempC: 20,
    highC: 23,
    lowC: 14,
    condition: "sunny",
    weatherCode: 1,
    conditionLabel: "Mostly sunny",
    isDay: true,
    defaultUnit: "F",
    timeZone: "America/New_York",
  },
  {
    id: "seattle",
    cityName: "Seattle",
    aliases: ["seattle"],
    tempC: 15,
    highC: 17,
    lowC: 10,
    condition: "rain",
    weatherCode: 61,
    conditionLabel: "Light rain",
    isDay: true,
    defaultUnit: "F",
    timeZone: "America/Los_Angeles",
  },
];

export interface DynamicWeatherPreviewData {
  kind: "weather";
  id: string;
  topTitle: string;
  topSubtitle: string;
  cityName: string;
  localHourLabel: string;
  tempC: number;
  tempF: number;
  highC: number;
  lowC: number;
  highF: number;
  lowF: number;
  condition: "cloudy" | "sunny" | "rain" | "partly";
  weatherCode: number;
  conditionLabel: string;
  isDay: boolean;
  defaultUnit: "F" | "C";
  ctaLabel: string;
  route: string;
}

export interface DynamicClockPreviewData {
  kind: "clock";
  id: string;
  topTitle: string;
  topSubtitle: string;
  ctaLabel: string;
  route: string;
  settingsSection: string;
  odionClock: Pick<
    OdionSettingsState,
    | "autoTime"
    | "manualTimeOffsetMs"
    | "autoTimeZone"
    | "timeZone"
    | "use24HourClock"
    | "showSecondsInClock"
    | "dateFormat"
  >;
}

export interface DynamicTaskManagerPreviewData {
  kind: "task-manager";
  id: string;
  topTitle: string;
  topSubtitle: string;
  ctaLabel: string;
  route: string;
  cpuPercent: number;
  memoryPercent: number;
  memoryUsedGb: number;
  memoryTotalGb: number;
  diskPercent: number;
  gpuPercent: number;
  processCount: number;
  uptimeSeconds: number;
}

export interface DynamicPowerPreviewData {
  kind: "power";
  id: string;
  title: string;
  subtitle: string;
  badgeLabel: string;
  mode: "shutdown" | "restart" | "lock" | "power";
  primaryAction: "shutdown" | "restart" | "lock";
  ctaLabel: string;
}

export interface DynamicActionPreviewData {
  kind: "action";
  id: string;
  title: string;
  badgeLabel: string;
  controlType: "slider" | "toggle";
  controlLabel: string;
  value?: number;
  min?: number;
  max?: number;
  step?: number;
  unitSuffix?: string;
  checked?: boolean;
  ctaLabel: string;
  settingsSection: string;
  actionTarget:
    | "mousePointerSize"
    | "brightness"
    | "soundVolume"
    | "theme"
    | "nightLight"
    | "bluetooth"
    | "airplaneMode"
    | "energySaver"
    | "mobileHotspot"
    | "spatialGlass"
    | "floatBar"
    | "dockbarMagnification"
    | "dockbarMagnificationScale"
    | "use24HourClock";
  secondarySlider?: {
    label: string;
    value: number;
    min: number;
    max: number;
    step?: number;
    unitSuffix?: string;
    actionTarget: DynamicActionPreviewData["actionTarget"];
  };
}

export type DynamicSearchPreview =
  | DynamicWeatherPreviewData
  | DynamicClockPreviewData
  | DynamicTaskManagerPreviewData
  | DynamicPowerPreviewData
  | DynamicActionPreviewData;

export interface ActiveWeatherContext {
  id: string;
  city: string;
  temp: number;
  condition: "cloudy" | "sunny" | "rain";
  conditionLabel: string;
  weatherCode?: number;
  isDay?: boolean;
  daily?: Array<{ high: number; low: number }>;
}

export interface DynamicPreviewContext {
  settings: Pick<SystemSettings, "theme" | "spatialGlass" | "floatBar" | "mousePointerSize"> &
    Partial<Pick<SystemSettings, "dockbarMagnification" | "dockbarMagnificationScale">>;
  pcQuick: {
    brightness: number;
    soundVolume: number;
    soundMuted: boolean;
    nightLight: boolean;
    bluetoothEnabled: boolean;
    airplaneMode: boolean;
    energySaver: boolean;
  };
  odion: Pick<OdionSettingsState, "mobileHotspot" | "use24HourClock"> &
    Partial<
      Pick<
        OdionSettingsState,
        | "autoTime"
        | "manualTimeOffsetMs"
        | "autoTimeZone"
        | "timeZone"
        | "showSecondsInClock"
        | "dateFormat"
      >
    >;
  activeCityWeather: ActiveWeatherContext;
  naturalLanguageEnabled?: boolean;
  taskManager?: {
    cpuPercent: number;
    memoryPercent: number;
    memoryUsedGb: number;
    memoryTotalGb: number;
    diskPercent: number;
    gpuPercent: number;
    processCount: number;
    uptimeSeconds: number;
  };
}

export function cToF(c: number): number {
  return Math.round((c * 9) / 5 + 32);
}

function formatHourLabel(timeZone: string): string {
  try {
    return new Intl.DateTimeFormat("en-US", {
      hour: "numeric",
      timeZone,
    }).format(new Date());
  } catch {
    return new Intl.DateTimeFormat("en-US", { hour: "numeric" }).format(new Date());
  }
}

export function resolveDynamicSearchPreview(
  query: string,
  context: DynamicPreviewContext,
): DynamicSearchPreview | null {
  const norm = normalizeQuery(query);
  if (!norm || norm.length < 3) return null;
  const words = new Set(norm.split(" ").filter(Boolean));
  const nlEnabled = context.naturalLanguageEnabled !== false;

  // 1. Cursor / Pointer Size ("make cursor bigger", "mouse pointer size", etc.)
  if (norm.includes("cursor") || norm.includes("mouse pointer") || norm.includes("pointer size")) {
    return {
      kind: "action",
      id: "preview-mouse-cursor-size",
      title: "Increase mouse cursor size",
      badgeLabel: "Action",
      controlType: "slider",
      controlLabel: "Mouse pointer size",
      value: context.settings.mousePointerSize || 1,
      min: 1,
      max: 5,
      step: 1,
      ctaLabel: "Increase",
      settingsSection: "accessibility",
      actionTarget: "mousePointerSize",
    };
  }

  // 2. Display brightness
  const isBrightnessQuery =
    norm.includes("brightness") ||
    norm.includes("dim screen") ||
    norm.includes("brighter") ||
    (nlEnabled && (words.has("bright") || words.has("dim") || words.has("dimmer")));
  if (isBrightnessQuery) {
    return {
      kind: "action",
      id: "preview-brightness",
      title: "Adjust display brightness",
      badgeLabel: "Action",
      controlType: "slider",
      controlLabel: "Brightness",
      value: context.pcQuick.brightness,
      min: 10,
      max: 100,
      step: 1,
      unitSuffix: "%",
      ctaLabel: "Open",
      settingsSection: "system",
      actionTarget: "brightness",
    };
  }

  // 3. Sound volume
  const isVolumeQuery =
    norm.includes("volume") ||
    norm.includes("speaker") ||
    norm.includes("audio level") ||
    norm === "mute" ||
    norm === "unmute" ||
    (nlEnabled &&
      (words.has("sound") ||
        words.has("loud") ||
        words.has("louder") ||
        words.has("hear") ||
        words.has("unclear") ||
        words.has("clear")));
  if (isVolumeQuery) {
    return {
      kind: "action",
      id: "preview-volume",
      title: "Adjust sound volume",
      badgeLabel: "Action",
      controlType: "slider",
      controlLabel: "Master volume",
      value: context.pcQuick.soundMuted ? 0 : context.pcQuick.soundVolume,
      min: 0,
      max: 100,
      step: 1,
      unitSuffix: "%",
      ctaLabel: context.pcQuick.soundMuted ? "Unmute" : "Mute",
      settingsSection: "system",
      actionTarget: "soundVolume",
    };
  }

  // 4. Night light
  if (norm.includes("night light") || norm.includes("blue light") || norm.includes("warm screen")) {
    return {
      kind: "action",
      id: "preview-night-light",
      title: "Night light",
      badgeLabel: "Action",
      controlType: "toggle",
      controlLabel: "Warm screen colors to reduce blue light",
      checked: context.pcQuick.nightLight,
      ctaLabel: context.pcQuick.nightLight ? "Turn off" : "Turn on",
      settingsSection: "system",
      actionTarget: "nightLight",
    };
  }

  // 5. Night / Day mode
  if (
    norm.includes("dark mode") ||
    norm.includes("light mode") ||
    norm.includes("dark theme") ||
    norm.includes("light theme") ||
    norm.includes("night mode") ||
    norm.includes("day mode") ||
    norm.includes("night theme") ||
    norm.includes("day theme")
  ) {
    const isLight = context.settings.theme === "light";
    return {
      kind: "action",
      id: "preview-theme",
      title: isLight ? "Switch to Night mode" : "Switch to Day mode",
      badgeLabel: "Action",
      controlType: "toggle",
      controlLabel: isLight ? "Day mode active" : "Night mode active",
      checked: !isLight,
      ctaLabel: "Switch",
      settingsSection: "personalization",
      actionTarget: "theme",
    };
  }

  // 6. Bluetooth
  if (norm.includes("bluetooth")) {
    return {
      kind: "action",
      id: "preview-bluetooth",
      title: "Bluetooth",
      badgeLabel: "Action",
      controlType: "toggle",
      controlLabel: "Discoverable wireless accessories",
      checked: context.pcQuick.bluetoothEnabled,
      ctaLabel: context.pcQuick.bluetoothEnabled ? "Turn off" : "Turn on",
      settingsSection: "network",
      actionTarget: "bluetooth",
    };
  }

  // 7. Airplane mode
  if (norm.includes("airplane") || norm.includes("flight mode")) {
    return {
      kind: "action",
      id: "preview-airplane",
      title: "Airplane mode",
      badgeLabel: "Action",
      controlType: "toggle",
      controlLabel: "Stop all wireless communication",
      checked: context.pcQuick.airplaneMode,
      ctaLabel: context.pcQuick.airplaneMode ? "Turn off" : "Turn on",
      settingsSection: "network",
      actionTarget: "airplaneMode",
    };
  }

  // 8. Energy saver (must run before generic "power" check)
  if (
    norm.includes("energy saver") ||
    norm.includes("battery saver") ||
    norm.includes("power saver")
  ) {
    return {
      kind: "action",
      id: "preview-energy-saver",
      title: "Energy saver",
      badgeLabel: "Action",
      controlType: "toggle",
      controlLabel: "Conserve battery by limiting background activity",
      checked: context.pcQuick.energySaver,
      ctaLabel: context.pcQuick.energySaver ? "Turn off" : "Turn on",
      settingsSection: "system",
      actionTarget: "energySaver",
    };
  }

  // 9. Power actions (shutdown / restart / lock / power)
  if (norm.includes("shutdown") || norm.includes("shut down") || norm.includes("power off")) {
    return {
      kind: "power",
      id: "preview-power-shutdown",
      title: "Shut down Sodium",
      subtitle: "Close apps and turn off the screen completely",
      badgeLabel: "Power Action",
      mode: "shutdown",
      primaryAction: "shutdown",
      ctaLabel: "Shut down",
    };
  }

  if (words.has("restart") || words.has("reboot") || norm.includes("restart session")) {
    return {
      kind: "power",
      id: "preview-power-restart",
      title: "Restart session",
      subtitle: "Reboot Sodium and reload the desktop",
      badgeLabel: "Power Action",
      mode: "restart",
      primaryAction: "restart",
      ctaLabel: "Restart",
    };
  }

  if (words.has("lock") || norm.includes("lock screen") || norm.includes("lock session")) {
    return {
      kind: "power",
      id: "preview-power-lock",
      title: "Lock session",
      subtitle: "Lock your screen until you sign back in",
      badgeLabel: "Power Action",
      mode: "lock",
      primaryAction: "lock",
      ctaLabel: "Lock",
    };
  }

  if (words.has("power") || norm.includes("power options")) {
    return {
      kind: "power",
      id: "preview-power-menu",
      title: "Power options",
      subtitle: "Choose a power action to perform immediately",
      badgeLabel: "Power Action",
      mode: "power",
      primaryAction: "shutdown",
      ctaLabel: "Shut down",
    };
  }

  // 10. Mobile hotspot
  if (norm.includes("hotspot")) {
    return {
      kind: "action",
      id: "preview-mobile-hotspot",
      title: "Mobile hotspot",
      badgeLabel: "Action",
      controlType: "toggle",
      controlLabel: "Share internet connection over Wi-Fi",
      checked: context.odion.mobileHotspot,
      ctaLabel: context.odion.mobileHotspot ? "Turn off" : "Turn on",
      settingsSection: "network",
      actionTarget: "mobileHotspot",
    };
  }

  // 11. Spatial Glass
  if (norm.includes("spatial glass") || norm.includes("acrylic") || norm.includes("transparency")) {
    return {
      kind: "action",
      id: "preview-spatial-glass",
      title: "Spatial Glass & Blur",
      badgeLabel: "Action",
      controlType: "toggle",
      controlLabel: "Translucent window and Dockbar surfaces",
      checked: context.settings.spatialGlass,
      ctaLabel: context.settings.spatialGlass ? "Turn off" : "Turn on",
      settingsSection: "personalization",
      actionTarget: "spatialGlass",
    };
  }

  // 12. Floating Dockbar
  if (
    norm.includes("floatbar") ||
    norm.includes("floating taskbar") ||
    norm.includes("floating task dock") ||
    norm.includes("floating dockbar") ||
    norm.includes("floating dock")
  ) {
    return {
      kind: "action",
      id: "preview-float-bar",
      title: "Floating Dockbar (FloatBar)",
      badgeLabel: "Action",
      controlType: "toggle",
      controlLabel: "Round Dockbar corners off screen edges",
      checked: context.settings.floatBar,
      ctaLabel: context.settings.floatBar ? "Turn off" : "Turn on",
      settingsSection: "personalization",
      actionTarget: "floatBar",
    };
  }

  // 12b. Dockbar magnification
  const isDockbarMagnificationQuery =
    norm.includes("dockbar magnification") ||
    norm.includes("dock magnification") ||
    (nlEnabled &&
      (words.has("magnify") ||
        words.has("magnifying") ||
        words.has("magnification") ||
        words.has("zoom") ||
        words.has("scale")));
  if (isDockbarMagnificationQuery) {
    const isMagEnabled = Boolean(context.settings.dockbarMagnification);
    const magScalePct = Math.round(
      Math.max(1.15, Math.min(2, Number(context.settings.dockbarMagnificationScale ?? 1.5))) * 100,
    );
    return {
      kind: "action",
      id: "preview-dockbar-magnification",
      title: "Dockbar magnification",
      badgeLabel: "Action",
      controlType: "toggle",
      controlLabel: "Magnify Dockbar icons on hover",
      checked: isMagEnabled,
      secondarySlider: {
        label: "Magnification size",
        value: magScalePct,
        min: 115,
        max: 200,
        step: 1,
        unitSuffix: "%",
        actionTarget: "dockbarMagnificationScale",
      },
      ctaLabel: isMagEnabled ? "Turn off" : "Turn on",
      settingsSection: "personalization",
      actionTarget: "dockbarMagnification",
    };
  }

  // 13. 24-hour clock toggle (must run before general clock preview)
  if (norm.includes("24 hour") || norm.includes("24-hour") || norm.includes("clock format")) {
    return {
      kind: "action",
      id: "preview-24h-clock",
      title: "24-hour clock",
      badgeLabel: "Action",
      controlType: "toggle",
      controlLabel: "Show time using 24-hour format",
      checked: context.odion.use24HourClock,
      ctaLabel: context.odion.use24HourClock ? "Turn off" : "Turn on",
      settingsSection: "datetime",
      actionTarget: "use24HourClock",
    };
  }

  // 14. Clock / Time / Date preview
  const isClockPreviewQuery =
    words.has("clock") ||
    norm.includes("what time") ||
    norm.includes("world clock") ||
    norm.includes("current time") ||
    (nlEnabled &&
      (words.has("time") ||
        words.has("date") ||
        words.has("day") ||
        words.has("days") ||
        words.has("month") ||
        words.has("months") ||
        words.has("year") ||
        words.has("years") ||
        words.has("week") ||
        words.has("weeks") ||
        words.has("minute") ||
        words.has("minutes") ||
        words.has("hour") ||
        words.has("hours") ||
        words.has("second") ||
        words.has("seconds") ||
        words.has("timezone")));

  if (isClockPreviewQuery) {
    return {
      kind: "clock",
      id: "preview-clock-live",
      topTitle: "Clock & Calendar",
      topSubtitle: "Live Time · Sodium Clock",
      ctaLabel: "Open",
      route: "/clock",
      settingsSection: "datetime",
      odionClock: {
        autoTime: context.odion.autoTime ?? true,
        manualTimeOffsetMs: context.odion.manualTimeOffsetMs ?? 0,
        autoTimeZone: context.odion.autoTimeZone ?? true,
        timeZone: context.odion.timeZone ?? "auto",
        use24HourClock: context.odion.use24HourClock,
        showSecondsInClock: context.odion.showSecondsInClock ?? true,
        dateFormat: context.odion.dateFormat ?? "mdy",
      },
    };
  }

  // 15. Task Manager preview
  const isTaskManagerQuery =
    norm.includes("task manager") ||
    words.has("taskmgr") ||
    (nlEnabled &&
      (words.has("task") ||
        words.has("tasks") ||
        words.has("cpu") ||
        words.has("process") ||
        words.has("processes") ||
        words.has("performance") ||
        words.has("services") ||
        words.has("startup") ||
        words.has("memory") ||
        words.has("ram") ||
        words.has("disk") ||
        words.has("gpu")));

  if (isTaskManagerQuery) {
    const tm = context.taskManager;
    return {
      kind: "task-manager",
      id: "preview-task-manager",
      topTitle: "Activity Monitor",
      topSubtitle: "System Performance · Live Telemetry",
      ctaLabel: "Open",
      route: "/activity-monitor",
      cpuPercent: tm?.cpuPercent ?? 12.4,
      memoryPercent: tm?.memoryPercent ?? 41,
      memoryUsedGb: tm?.memoryUsedGb ?? 6.6,
      memoryTotalGb: tm?.memoryTotalGb ?? 16,
      diskPercent: tm?.diskPercent ?? 4,
      gpuPercent: tm?.gpuPercent ?? 9.2,
      processCount: tm?.processCount ?? 48,
      uptimeSeconds: tm?.uptimeSeconds ?? 3820,
    };
  }

  // 16. Weather preview
  const isWeatherQuery =
    words.has("weather") ||
    norm.includes("weather") ||
    words.has("forecast") ||
    norm.includes("thời tiết") ||
    (nlEnabled &&
      (words.has("degree") ||
        words.has("degrees") ||
        words.has("temp") ||
        words.has("temperature") ||
        words.has("hot") ||
        words.has("cold") ||
        words.has("warm") ||
        words.has("wind") ||
        words.has("windy") ||
        words.has("rain") ||
        words.has("rainy") ||
        words.has("sun") ||
        words.has("sunny") ||
        words.has("moon")));

  if (isWeatherQuery) {
    const matchedPreset = WEATHER_CITY_PRESETS.find((preset) =>
      preset.aliases.some((alias) => norm.includes(alias)),
    );

    if (matchedPreset && matchedPreset.id !== context.activeCityWeather.id) {
      const tempC = matchedPreset.tempC;
      const highC = matchedPreset.highC;
      const lowC = matchedPreset.lowC;
      return {
        kind: "weather",
        id: `preview-weather-${matchedPreset.id}`,
        topTitle: query.trim(),
        topSubtitle: "Search in Weather · Sodium Weather",
        cityName: matchedPreset.cityName,
        localHourLabel: formatHourLabel(matchedPreset.timeZone),
        tempC,
        tempF: cToF(tempC),
        highC,
        lowC,
        highF: cToF(highC),
        lowF: cToF(lowC),
        condition: matchedPreset.condition,
        weatherCode: matchedPreset.weatherCode,
        conditionLabel: matchedPreset.conditionLabel,
        isDay: matchedPreset.isDay,
        defaultUnit: matchedPreset.defaultUnit,
        ctaLabel: "Open",
        route: "/weather",
      };
    }

    const active = context.activeCityWeather;
    const todayRange = active.daily?.[0];
    const highC = todayRange ? Math.round(todayRange.high) : Math.round(active.temp + 3);
    const lowC = todayRange ? Math.round(todayRange.low) : Math.round(active.temp - 3);
    const activeTempC = Math.round(active.temp);

    return {
      kind: "weather",
      id: `preview-weather-${active.id}`,
      topTitle: query.trim(),
      topSubtitle: "Live Forecast · Sodium Weather",
      cityName: active.city,
      localHourLabel: formatHourLabel("Asia/Bangkok"),
      tempC: activeTempC,
      tempF: cToF(activeTempC),
      highC,
      lowC,
      highF: cToF(highC),
      lowF: cToF(lowC),
      condition: active.condition,
      weatherCode:
        typeof active.weatherCode === "number"
          ? active.weatherCode
          : active.condition === "rain"
            ? 61
            : active.condition === "sunny"
              ? 0
              : 2,
      conditionLabel: active.conditionLabel || "Partly cloudy",
      isDay: active.isDay ?? true,
      defaultUnit: "C",
      ctaLabel: "Open",
      route: "/weather",
    };
  }

  return null;
}
