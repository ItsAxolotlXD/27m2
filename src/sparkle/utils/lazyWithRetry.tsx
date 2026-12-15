import React from "react";

const CHUNK_RELOAD_KEY = "sparkle:chunk-reload-ts";
const CHUNK_RELOAD_COOLDOWN_MS = 15_000;

function isDynamicImportError(error: unknown): boolean {
  if (!error) return false;
  const message =
    typeof error === "string"
      ? error
      : error instanceof Error
        ? `${error.name} ${error.message}`
        : String(error);
  return /dynamically imported module|importing a module script failed|chunkloaderror|loading chunk|failed to fetch/i.test(
    message,
  );
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function lazyWithRetry<T extends React.ComponentType<never>>(
  importer: () => Promise<{ default: T }>,
  retries = 2,
): React.LazyExoticComponent<T> {
  return React.lazy(async () => {
    let lastError: unknown;
    for (let attempt = 0; attempt <= retries; attempt++) {
      try {
        return await importer();
      } catch (error) {
        lastError = error;
        if (!isDynamicImportError(error) || attempt === retries) {
          break;
        }
        await wait(250 * (attempt + 1));
      }
    }

    if (typeof window !== "undefined" && isDynamicImportError(lastError)) {
      try {
        const lastReloadRaw = window.sessionStorage.getItem(CHUNK_RELOAD_KEY);
        const lastReloadTs = lastReloadRaw ? Number(lastReloadRaw) : 0;
        const now = Date.now();
        if (!Number.isFinite(lastReloadTs) || now - lastReloadTs > CHUNK_RELOAD_COOLDOWN_MS) {
          window.sessionStorage.setItem(CHUNK_RELOAD_KEY, String(now));
          window.location.reload();
          return await new Promise<{ default: T }>(() => {});
        }
      } catch {
        // Ignore sessionStorage restrictions and fall through to error boundary.
      }
    }

    throw lastError;
  });
}

interface ScreenErrorBoundaryProps {
  resetKey?: string;
  children: React.ReactNode;
}

interface ScreenErrorBoundaryState {
  hasError: boolean;
}

export class ScreenErrorBoundary extends React.Component<
  ScreenErrorBoundaryProps,
  ScreenErrorBoundaryState
> {
  state: ScreenErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ScreenErrorBoundaryState {
    return { hasError: true };
  }

  componentDidUpdate(prevProps: ScreenErrorBoundaryProps) {
    if (this.state.hasError && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ hasError: false });
    }
  }

  componentDidCatch(error: Error) {
    console.error("Screen failed to load:", error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="w-full h-full flex flex-col items-center justify-center gap-3 p-6 text-center">
          <div className="text-sm font-medium text-[#1b1b1b] dark:text-[#f5f5f5]">
            This screen couldn&apos;t finish loading.
          </div>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="px-3.5 py-1.5 rounded-md text-xs font-medium bg-black/10 hover:bg-black/15 dark:bg-white/12 dark:hover:bg-white/20 text-[#1b1b1b] dark:text-[#f5f5f5] transition-colors cursor-pointer"
          >
            Reload
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
