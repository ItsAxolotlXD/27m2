import { beforeEach, describe, expect, it } from "vitest";
import {
  addClipboardItem,
  clearClipboardHistory,
  getClipboardHistory,
  removeClipboardItem,
  togglePinClipboardItem,
} from "./clipboardHistory";

describe("clipboardHistory", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("adds items, toggles pin state, and keeps pinned items when clearing history", () => {
    addClipboardItem("First snippet");
    const items = addClipboardItem("Pinned snippet");
    const pinnedTarget = items.find((item) => item.text === "Pinned snippet");
    expect(pinnedTarget).toBeDefined();

    const afterPin = togglePinClipboardItem(pinnedTarget!.id);
    expect(afterPin.find((item) => item.id === pinnedTarget!.id)?.pinned).toBe(true);

    const remaining = clearClipboardHistory();
    expect(remaining).toHaveLength(1);
    expect(remaining[0].text).toBe("Pinned snippet");
    expect(remaining[0].pinned).toBe(true);

    expect(getClipboardHistory()).toHaveLength(1);
    expect(getClipboardHistory()[0].text).toBe("Pinned snippet");
  });

  it("removes individual items and supports force clearing including pinned items", () => {
    const items = addClipboardItem("Keep me");
    togglePinClipboardItem(items[0].id);
    addClipboardItem("Delete me");

    const second = getClipboardHistory().find((item) => item.text === "Delete me")!;
    removeClipboardItem(second.id);
    expect(getClipboardHistory().map((i) => i.text)).toEqual(["Keep me"]);

    const forceCleared = clearClipboardHistory(true);
    expect(forceCleared).toEqual([]);
    expect(getClipboardHistory()).toEqual([]);
  });
});
