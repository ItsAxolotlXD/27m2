import { act, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { GlobalToast } from "../../components/GlobalToast";
import { showAppToast, type AppToastDetail } from "../toast";

describe("showAppToast & GlobalToast", () => {
  it("normalizes both string and object payloads into string message details", () => {
    const received: AppToastDetail[] = [];
    const listener = (event: Event) => {
      received.push((event as CustomEvent<AppToastDetail>).detail);
    };

    window.addEventListener("app:show-toast", listener);
    try {
      showAppToast("Saved changes", { appName: "Photos" });
      showAppToast({ title: "Photos", message: "Cleared Photos library." });
      showAppToast({ title: "Only title" });

      expect(received).toHaveLength(3);
      expect(typeof received[0].message).toBe("string");
      expect(received[0].message).toBe("Saved changes");
      expect(received[0].appName).toBe("Photos");

      expect(typeof received[1].message).toBe("string");
      expect(received[1].message).toBe("Cleared Photos library.");
      expect(received[1].appName).toBe("Photos");

      expect(typeof received[2].message).toBe("string");
      expect(received[2].message).toBe("Only title");
    } finally {
      window.removeEventListener("app:show-toast", listener);
    }
  });

  it("renders safely even if a legacy or malformed object message event is dispatched", () => {
    vi.useFakeTimers();
    try {
      render(<GlobalToast />);

      act(() => {
        showAppToast({ title: "Photos", message: "Sample photos & videos restored." });
      });
      expect(screen.getByText("Photos")).toBeTruthy();
      expect(screen.getByText("Sample photos & videos restored.")).toBeTruthy();

      act(() => {
        window.dispatchEvent(
          new CustomEvent("app:show-toast", {
            detail: {
              message: { title: "Clock", message: "Restored defaults" },
              id: 999,
            },
          }),
        );
      });
      expect(screen.getByText("Restored defaults")).toBeTruthy();
    } finally {
      vi.useRealTimers();
    }
  });
});
