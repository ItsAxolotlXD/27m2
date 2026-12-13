import { describe, expect, it, vi, beforeEach } from "vitest";
import {
  NOTEPAD_OPEN_STORAGE_KEY,
  PHOTOS_OPEN_STORAGE_KEY,
  dispatchOpenInPhotos,
  dispatchOpenInSlateboard,
  extractTextFromDocOrDocxFile,
  isPhotosAssociatedFile,
  isSlateboardAssociatedFile,
} from "../fileAssociations";

function buildStoredZipSingleFile(fileName: string, contentText: string): Uint8Array {
  const nameBytes = new TextEncoder().encode(fileName);
  const contentBytes = new TextEncoder().encode(contentText);
  const header = new Uint8Array(30 + nameBytes.length + contentBytes.length);
  const view = new DataView(header.buffer);

  // Local file header signature (PK\x03\x04)
  view.setUint32(0, 0x04034b50, true);
  view.setUint16(4, 20, true);
  view.setUint16(6, 0, true);
  view.setUint16(8, 0, true); // stored (uncompressed)
  view.setUint32(18, contentBytes.length, true);
  view.setUint32(22, contentBytes.length, true);
  view.setUint16(26, nameBytes.length, true);
  view.setUint16(28, 0, true);

  header.set(nameBytes, 30);
  header.set(contentBytes, 30 + nameBytes.length);
  return header;
}

describe("fileAssociations", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("matches .txt, .doc, and .docx for Slateboard", () => {
    expect(isSlateboardAssociatedFile("notes.txt")).toBe(true);
    expect(isSlateboardAssociatedFile("memo.DOC")).toBe(true);
    expect(isSlateboardAssociatedFile("specification.docx")).toBe(true);
    expect(isSlateboardAssociatedFile("archive", "docx")).toBe(true);

    expect(isSlateboardAssociatedFile("picture.png")).toBe(false);
    expect(isSlateboardAssociatedFile("script.ts")).toBe(false);
    expect(isSlateboardAssociatedFile("noext")).toBe(false);
  });

  it("matches .png, .jpg, .jpeg, .webp, .svg, .avif, and .ico for Photos", () => {
    for (const ext of ["png", "jpg", "jpeg", "webp", "svg", "avif", "ico"]) {
      expect(isPhotosAssociatedFile(`sample.${ext}`)).toBe(true);
      expect(isPhotosAssociatedFile(`SAMPLE.${ext.toUpperCase()}`)).toBe(true);
    }
    expect(isPhotosAssociatedFile("thumbnail", ".webp")).toBe(true);

    expect(isPhotosAssociatedFile("notes.txt")).toBe(false);
    expect(isPhotosAssociatedFile("document.docx")).toBe(false);
  });

  it("dispatches open-in-Slateboard payload to localStorage and custom window event", () => {
    const listener = vi.fn();
    window.addEventListener("sparkle:open-in-notepad", listener);

    dispatchOpenInSlateboard({
      id: "doc-1",
      name: "roadmap.docx",
      textContent: "Milestone 1 notes",
      fileExtension: "docx",
    });

    expect(JSON.parse(localStorage.getItem(NOTEPAD_OPEN_STORAGE_KEY) || "{}")).toEqual({
      id: "doc-1",
      name: "roadmap.docx",
      textContent: "Milestone 1 notes",
      fileExtension: "docx",
    });
    expect(listener).toHaveBeenCalledTimes(1);
    window.removeEventListener("sparkle:open-in-notepad", listener);
  });

  it("dispatches open-in-Photos payload to localStorage and custom window event", () => {
    const listener = vi.fn();
    window.addEventListener("sodium:open-in-photos", listener);

    dispatchOpenInPhotos({
      id: "img-1",
      title: "wallpaper.webp",
      url: "https://example.com/wallpaper.webp",
      mimeType: "image/webp",
    });

    expect(JSON.parse(localStorage.getItem(PHOTOS_OPEN_STORAGE_KEY) || "{}")).toEqual({
      id: "img-1",
      title: "wallpaper.webp",
      url: "https://example.com/wallpaper.webp",
      mimeType: "image/webp",
    });
    expect(listener).toHaveBeenCalledTimes(1);
    window.removeEventListener("sodium:open-in-photos", listener);
  });

  it("extracts readable text from .docx OOXML and plain .doc files", async () => {
    const xml =
      "<w:document><w:body><w:p><w:r><w:t>Hello &amp; Welcome</w:t></w:r></w:p><w:p><w:r><w:t>Line 2</w:t></w:r></w:p></w:body></w:document>";
    const zipBytes = buildStoredZipSingleFile("word/document.xml", xml);
    const docxFile = new File([zipBytes.slice().buffer], "report.docx", {
      type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    });
    const docxText = await extractTextFromDocOrDocxFile(docxFile);
    expect(docxText).toContain("Hello & Welcome");
    expect(docxText).toContain("Line 2");

    const docFile = new File(["Draft agreement\nSection 1"], "legacy.doc", {
      type: "application/msword",
    });
    const docText = await extractTextFromDocOrDocxFile(docFile);
    expect(docText).toContain("Draft agreement");
    expect(docText).toContain("Section 1");
  });
});
