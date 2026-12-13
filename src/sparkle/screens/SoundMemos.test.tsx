import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { START_APPS } from "../data/startApps";
import { START_APP_ICONS } from "../components/StartAppIcons";
import { SOUND_MEMOS_STORAGE_KEY } from "../services/soundMemosStorage";
import { SoundMemos } from "./SoundMemos";

describe("Sound Memos app", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("renders starter recordings, selects Voice over (take 2), and displays timeline controls", () => {
    render(<SoundMemos navigate={vi.fn()} />);

    expect(screen.getByTestId("sound-memos-app")).toBeInTheDocument();
    expect(screen.getByTestId("sound-memos-active-title").textContent).toBe("Voice over (take 2)");
    expect(screen.getByTestId("sound-memos-timer").textContent).toContain("00:39.11");
    expect(screen.getByTestId("sound-memos-timer").textContent).toContain("04:18");

    expect(screen.getByTestId("sound-memo-item-memo-meeting-notes")).toBeInTheDocument();
    expect(screen.getByTestId("sound-memo-item-memo-interview-abbie")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Import file/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Share/i })).toBeInTheDocument();
  });

  it("switches recordings, adds timeline markers, and scrubs waveform", () => {
    render(<SoundMemos navigate={vi.fn()} />);

    fireEvent.click(screen.getByTestId("sound-memo-item-memo-voice-memo-6"));
    expect(screen.getByTestId("sound-memos-active-title").textContent).toBe("Voice memo 6");
    expect(screen.getByTestId("sound-memos-timer").textContent).toContain("00:00.00");
    expect(screen.getByTestId("sound-memos-timer").textContent).toContain("00:22");

    // Scrub halfway along waveform
    const waveform = screen.getByTestId("sound-memos-waveform");
    vi.spyOn(waveform, "getBoundingClientRect").mockReturnValue({
      x: 0,
      y: 0,
      top: 0,
      left: 0,
      bottom: 200,
      right: 400,
      width: 400,
      height: 200,
      toJSON: () => ({}),
    });
    const downEvt = new MouseEvent("pointerdown", { bubbles: true, clientX: 200 });
    const upEvt = new MouseEvent("pointerup", { bubbles: true, clientX: 200 });
    act(() => {
      waveform.dispatchEvent(downEvt);
      waveform.dispatchEvent(upEvt);
    });
    expect(screen.getByTestId("sound-memos-timer").textContent).toContain("00:11.00");

    // Add a marker at 11.00s
    fireEvent.click(screen.getByTestId("sound-memos-mark-btn"));
    const persisted = JSON.parse(localStorage.getItem(SOUND_MEMOS_STORAGE_KEY) || "[]");
    const updated = persisted.find((m: { id: string }) => m.id === "memo-voice-memo-6");
    expect(updated.markers.length).toBe(1);
    expect(updated.markers[0].timeSec).toBeCloseTo(11, 1);
  });

  it("records a new memo even without hardware microphone access and saves it to the list", async () => {
    render(<SoundMemos navigate={vi.fn()} />);

    const recordBtn = screen.getByTestId("sound-memos-record-btn");
    await act(async () => {
      fireEvent.click(recordBtn);
    });

    expect(screen.getByText("Recording audio...")).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(1600);
    });

    await act(async () => {
      fireEvent.click(screen.getByTestId("sound-memos-record-btn"));
    });

    const activeTitle = screen.getByTestId("sound-memos-active-title").textContent;
    expect(activeTitle).toMatch(/^Recording \(\d+\)$/);
  });

  it("is registered in START_APPS and START_APP_ICONS", () => {
    const appDef = START_APPS.find((a) => a.id === "app-sound-memos");
    expect(appDef).toBeDefined();
    expect(appDef?.label).toBe("Sound Memos");
    expect(appDef?.route).toBe("/sound-memos");
    expect("app-sound-memos" in START_APP_ICONS).toBe(true);
  });
});
