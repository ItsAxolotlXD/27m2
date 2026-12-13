// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest";
import { buildStartSearchSuggestions } from "../startSearchSuggestions";
import type { Channel } from "../../types";

const MOCK_CHANNELS: Channel[] = [
  {
    id: "ch-vtv1",
    name: "VTV1 HD",
    slug: "vtv1-hd",
    category: "News",
    logo: "https://example.com/vtv1.png",
    streamUrl: "https://example.com/vtv1.m3u8",
  },
  {
    id: "ch-vtv3",
    name: "VTV3 HD",
    slug: "vtv3-hd",
    category: "Entertainment",
    logo: "https://example.com/vtv3.png",
    streamUrl: "https://example.com/vtv3.m3u8",
  },
  {
    id: "ch-htv7",
    name: "HTV7 HD",
    slug: "htv7-hd",
    category: "General",
    logo: "https://example.com/htv7.png",
    streamUrl: "https://example.com/htv7.m3u8",
  },
  {
    id: "ch-vtv6",
    name: "VTV6 HD",
    slug: "vtv6-hd",
    category: "Sports",
    logo: "https://example.com/vtv6.png",
    streamUrl: "https://example.com/vtv6.m3u8",
  },
];

describe("startSearchSuggestions", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("returns exactly 7 random results: 2 apps, 2 channels, 1 file, 1 image, 1 folder", () => {
    for (let run = 0; run < 15; run++) {
      const results = buildStartSearchSuggestions({
        channels: MOCK_CHANNELS,
        notes: [
          {
            id: "note-1",
            title: "Meeting notes",
            content: "<p>Hello</p>",
            colorId: "yellow",
            createdAt: 1000,
            updatedAt: 2000,
          },
        ],
        galleryItems: [],
        developerMode: false,
        onLaunchRoute: vi.fn(),
        onSelectChannel: vi.fn(),
        onSelectNote: vi.fn(),
      });

      expect(results).toHaveLength(7);

      const counts = results.reduce<Record<string, number>>((acc, item) => {
        acc[item.category] = (acc[item.category] || 0) + 1;
        return acc;
      }, {});

      expect(counts.app).toBe(2);
      expect(counts.channel).toBe(2);
      expect(counts.file).toBe(1);
      expect(counts.image).toBe(1);
      expect(counts.folder).toBe(1);

      const appTitles = results.filter((r) => r.category === "app").map((r) => r.title);
      expect(new Set(appTitles).size).toBe(2);

      const channelTitles = results.filter((r) => r.category === "channel").map((r) => r.title);
      expect(new Set(channelTitles).size).toBe(2);
    }
  });

  it("navigates to Flow Explorer directory when selecting the suggested folder", () => {
    const onLaunchRoute = vi.fn();
    const results = buildStartSearchSuggestions({
      channels: MOCK_CHANNELS,
      notes: [],
      galleryItems: [],
      onLaunchRoute,
      onSelectChannel: vi.fn(),
      onSelectNote: vi.fn(),
      rng: () => 0.25,
    });

    const folderItem = results.find((r) => r.category === "folder");
    expect(folderItem).toBeDefined();
    folderItem!.onSelect();
    expect(onLaunchRoute).toHaveBeenCalledWith(
      "/file-explorer",
      expect.objectContaining({ targetDirId: folderItem!.targetDirId }),
    );
  });
});
