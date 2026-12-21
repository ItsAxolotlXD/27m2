// Rules for opening the same app in several windows (Windows mode).

/** Strips the query string from a route. */
const baseOf = (route: string): string => route.split("?")[0] ?? route;

/** Which app a route belongs to; windows of the same app share a group. */
export function getAppGroup(route: string): string {
  const b = baseOf(route);
  if (b === "/" || b === "/home" || b === "/home-preview") return "home";
  if (b === "/live-tv" || b === "/watch-preview" || b.startsWith("/watch")) return "watch";
  if (
    b === "/notepad" ||
    b.startsWith("/notepad/") ||
    b === "/slateboard" ||
    b.startsWith("/slateboard/") ||
    b === "/notes" ||
    b.startsWith("/notes/") ||
    b === "/write" ||
    b === "/present" ||
    b === "/table"
  )
    return "notepad";
  if (b === "/vlc" || b === "/screenbox" || b === "/screenbug") return "screenbox";
  if (b === "/draws" || b.startsWith("/draws/")) return "draws";
  if (b === "/html-writer" || b.startsWith("/html-writer/")) return "html-writer";
  if (
    b === "/system-settings" ||
    b.startsWith("/system-settings/") ||
    b === "/system-preferences" ||
    b.startsWith("/system-preferences/") ||
    b === "/project-odion" ||
    b.startsWith("/project-odion/") ||
    b === "/pc-settings" ||
    b.startsWith("/pc-settings/") ||
    b === "/settings" ||
    b.startsWith("/settings")
  )
    return "system-settings";
  if (
    b === "/file-explorer" ||
    b.startsWith("/file-explorer/") ||
    b === "/flower" ||
    b.startsWith("/flower/") ||
    b === "/searcher" ||
    b.startsWith("/searcher/")
  )
    return "flower";
  if (b === "/calculator" || b.startsWith("/calculator/")) return "calculator";
  if (b === "/weather" || b.startsWith("/weather/")) return "weather";
  if (b === "/clock" || b.startsWith("/clock/")) return "clock";
  if (b === "/sound-memos" || b.startsWith("/sound-memos/")) return "sound-memos";
  if (b === "/screensight" || b.startsWith("/screensight/")) return "screensight";
  if (
    b === "/activity-monitor" ||
    b.startsWith("/activity-monitor/") ||
    b === "/task-manager" ||
    b.startsWith("/task-manager/")
  )
    return "activity-monitor";
  if (
    b === "/console-direct" ||
    b.startsWith("/console-direct/") ||
    b === "/direct-command" ||
    b.startsWith("/direct-command/") ||
    b === "/terminal" ||
    b.startsWith("/terminal/") ||
    b === "/cmd" ||
    b.startsWith("/cmd/")
  )
    return "console-direct";
  if (b === "/sodver" || b.startsWith("/sodver/")) return "sodver";
  if (b === "/add-widgets" || b.startsWith("/add-widgets/")) return "add-widgets";
  return b;
}

const GROUP_LAUNCH_ROUTES: Record<string, string> = {
  home: "/",
  watch: "/live-tv",
  notes: "/notepad",
  screenbox: "/screenbox",
  draws: "/draws",
  notepad: "/notepad",
  "html-writer": "/html-writer",
  "system-settings": "/system-settings",
  "file-explorer": "/flower",
  flower: "/flower",
  searcher: "/flower",
  calculator: "/calculator",
  weather: "/weather",
  clock: "/clock",
  "sound-memos": "/sound-memos",
  screensight: "/screensight",
  "task-manager": "/activity-monitor",
  "activity-monitor": "/activity-monitor",
  "console-direct": "/console-direct",
  "direct-command": "/console-direct",
  terminal: "/console-direct",
  cmd: "/console-direct",
  sodver: "/sodver",
  "add-widgets": "/add-widgets",
};

/** The route a fresh window of this app starts on (its home screen, not the current page). */
export function getAppLaunchRoute(route: string): string {
  const group = getAppGroup(route);
  return GROUP_LAUNCH_ROUTES[group] ?? baseOf(route);
}

/** Apps that, like System Preferences, only ever have one window. */
const SINGLE_INSTANCE_GROUPS = new Set([
  "system-settings",
  "sodver",
  "activity-monitor",
  "add-widgets",
]);

export function isSingleInstanceApp(route: string): boolean {
  return SINGLE_INSTANCE_GROUPS.has(getAppGroup(route));
}

export const CASCADE_STEP_X = 28;
export const CASCADE_STEP_Y = 24;

export interface CascadeBounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * Places a new window one step down-right of the previous window of the same app,
 * wrapping back to the top-left corner of the work area when it would run off screen.
 */
export function cascadeFrom(
  previous: CascadeBounds,
  size: { width: number; height: number },
  area: { minX: number; minY: number; maxX: number; maxY: number },
): { x: number; y: number } {
  let x = previous.x + CASCADE_STEP_X;
  let y = previous.y + CASCADE_STEP_Y;
  if (x + size.width > area.maxX) x = area.minX + CASCADE_STEP_X;
  if (y + size.height > area.maxY) y = area.minY + CASCADE_STEP_Y;
  return { x, y };
}
