// @ts-nocheck -- ported as-is from the original Sparkle project, which was not written for this strict TypeScript setup.
export type AppToastSource = "settings" | "search" | "sidebar" | "live-tv" | "gallery" | "camera";

export interface AppToastOptions {
  source?: AppToastSource;
  title?: string;
  description?: string;
  appName?: string;
  actionLabel?: string;
  onAction?: () => void;
  duration?: number;
}

export interface AppToastDetail extends AppToastOptions {
  message: string;
  id?: string | number;
}

export interface AppToastObjectInput extends AppToastOptions {
  message?: string;
  title?: string;
}

export function showAppToast(payload: AppToastObjectInput): void;
export function showAppToast(message: string, options?: AppToastOptions): void;
export function showAppToast(
  message: string,
  actionLabel?: string,
  onAction?: () => void,
  title?: string,
  description?: string,
  appName?: string,
): void;
export function showAppToast(
  messageOrPayload: string | AppToastObjectInput,
  optionsOrActionLabel?: AppToastOptions | string,
  onAction?: () => void,
  title?: string,
  description?: string,
  appName?: string,
) {
  if (typeof window === "undefined") return;

  let normalizedMessage = "";
  let options: AppToastOptions;

  if (typeof messageOrPayload === "object" && messageOrPayload !== null) {
    const { message: objMsg, title: objTitle, ...rest } = messageOrPayload;
    normalizedMessage =
      typeof objMsg === "string" ? objMsg : typeof objTitle === "string" ? objTitle : "";
    const resolvedAppName =
      rest.appName ?? (typeof objTitle === "string" && objMsg ? objTitle : undefined);
    options = {
      ...rest,
      appName: resolvedAppName,
      title:
        typeof objTitle === "string" && (!objMsg || objTitle !== resolvedAppName)
          ? objTitle
          : undefined,
    };
  } else {
    normalizedMessage =
      typeof messageOrPayload === "string" ? messageOrPayload : String(messageOrPayload ?? "");
    options =
      typeof optionsOrActionLabel === "object" && optionsOrActionLabel !== null
        ? optionsOrActionLabel
        : {
            actionLabel:
              typeof optionsOrActionLabel === "string" ? optionsOrActionLabel : undefined,
            onAction,
            title,
            description,
            appName,
          };
  }

  if (!normalizedMessage && !options.title && !options.description) return;

  window.dispatchEvent(
    new CustomEvent<AppToastDetail>("app:show-toast", {
      detail: {
        ...options,
        message: normalizedMessage,
        id: Date.now() + Math.random(),
      },
    }),
  );
}
