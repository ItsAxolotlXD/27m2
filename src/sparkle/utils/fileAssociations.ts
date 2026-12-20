export const SLATEBOARD_EXTENSIONS = new Set(["txt", "doc", "docx"]);

export const PHOTOS_IMAGE_EXTENSIONS = new Set([
  "png",
  "jpg",
  "jpeg",
  "webp",
  "svg",
  "avif",
  "ico",
]);

export const NOTEPAD_OPEN_STORAGE_KEY = "sparkle_notepad_open_entry_v1";
export const PHOTOS_OPEN_STORAGE_KEY = "sodium_photos_open_entry_v1";

export interface PendingSlateboardOpenPayload {
  id?: string;
  parentId?: string;
  name: string;
  textContent?: string;
  fileExtension?: string;
}

export interface PendingPhotosOpenPayload {
  id?: string;
  title: string;
  url: string;
  thumbnailUrl?: string;
  mimeType?: string;
  sizeBytes?: number;
  dimensions?: { width: number; height: number };
  description?: string;
}

const DEFAULT_WORKSPACE_TEXT_BY_ID: Record<string, string> = {
  "sys-doc-ui-trends":
    "WinUI 3 & Fluent 2 Design Language Notes\n\n- Layered Mica & Acrylic translucency\n- Crisp 1px hairline separation\n- Rounded 8px content surfaces and 4-6px controls\n- Consistent 3D Fluent iconography across desktop surfaces.",
  "sys-sub-school-notes":
    "Research Paper Outline\n- Abstract\n- Methodology\n- Fluent UI Evaluation Metrics\n- Conclusion",
  "sys-desk-welcome":
    "Sodium OS — Insider Preview Build 27001\n\nIncludes:\n- Searcher with Liquid Glass Tabs & Sidebar\n- Mica Widgets Dashboard\n- HTML Writer Live Code Editor\n- System Preferences & Quick Controls",
};

export function getDefaultWorkspaceFileText(id?: string): string {
  if (!id) return "";
  return DEFAULT_WORKSPACE_TEXT_BY_ID[id] ?? "";
}

export function getFileExtension(name: string, explicitExt?: string): string {
  const normalizedExplicit = explicitExt?.trim().replace(/^\./, "").toLowerCase();
  if (normalizedExplicit) return normalizedExplicit;
  const trimmed = name.trim();
  const dotIdx = trimmed.lastIndexOf(".");
  if (dotIdx <= 0 || dotIdx === trimmed.length - 1) return "";
  return trimmed.slice(dotIdx + 1).toLowerCase();
}

export function isSlateboardAssociatedFile(name: string, explicitExt?: string): boolean {
  return SLATEBOARD_EXTENSIONS.has(getFileExtension(name, explicitExt));
}

export function isPhotosAssociatedFile(name: string, explicitExt?: string): boolean {
  return PHOTOS_IMAGE_EXTENSIONS.has(getFileExtension(name, explicitExt));
}

export function dispatchOpenInSlateboard(payload: PendingSlateboardOpenPayload): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(NOTEPAD_OPEN_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // ignore storage errors
  }
  window.dispatchEvent(new CustomEvent("sparkle:open-in-notepad", { detail: payload }));
}

export function dispatchOpenInPhotos(payload: PendingPhotosOpenPayload): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(PHOTOS_OPEN_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // ignore storage errors
  }
  window.dispatchEvent(new CustomEvent("sodium:open-in-photos", { detail: payload }));
}

function decodeXmlEntities(value: string): string {
  return value
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, code: string) => String.fromCharCode(Number(code)));
}

function extractTextFromWordXml(xml: string): string {
  const withBreaks = xml
    .replace(/<w:tab\b[^>]*\/?>/gi, "\t")
    .replace(/<w:(?:br|cr)\b[^>]*\/?>/gi, "\n")
    .replace(/<\/w:p>/gi, "\n\n")
    .replace(/<\/w:tr>/gi, "\n")
    .replace(/<\/w:tc>/gi, "\t");
  const stripped = withBreaks.replace(/<[^>]+>/g, "");
  return decodeXmlEntities(stripped)
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

async function decompressDeflateRaw(bytes: Uint8Array): Promise<string | null> {
  if (typeof DecompressionStream === "undefined") return null;
  try {
    const stream = new Blob([bytes.slice().buffer])
      .stream()
      .pipeThrough(new DecompressionStream("deflate-raw"));
    return await new Response(stream).text();
  } catch {
    return null;
  }
}

function findZipEntryDocumentXml(buffer: ArrayBuffer): {
  compressionMethod: number;
  compressedBytes: Uint8Array;
} | null {
  const view = new DataView(buffer);
  const bytes = new Uint8Array(buffer);
  const decoder = new TextDecoder("utf-8", { fatal: false });

  let offset = 0;
  while (offset + 30 <= bytes.length) {
    const sig = view.getUint32(offset, true);
    if (sig !== 0x04034b50) break;

    const flags = view.getUint16(offset + 6, true);
    const compressionMethod = view.getUint16(offset + 8, true);
    const compressedSize = view.getUint32(offset + 18, true);
    const nameLen = view.getUint16(offset + 26, true);
    const extraLen = view.getUint16(offset + 28, true);

    const nameStart = offset + 30;
    const dataStart = nameStart + nameLen + extraLen;
    if (dataStart > bytes.length) break;

    const fileName = decoder.decode(bytes.subarray(nameStart, nameStart + nameLen));
    const hasDataDescriptor = (flags & 0x08) !== 0;

    if (
      fileName === "word/document.xml" &&
      compressedSize > 0 &&
      dataStart + compressedSize <= bytes.length
    ) {
      return {
        compressionMethod,
        compressedBytes: bytes.subarray(dataStart, dataStart + compressedSize),
      };
    }

    if (compressedSize > 0 && !hasDataDescriptor) {
      offset = dataStart + compressedSize;
      continue;
    }

    // Fallback scan for next local file header when size uses data descriptor
    let nextOffset = dataStart + 1;
    while (nextOffset + 4 <= bytes.length) {
      if (view.getUint32(nextOffset, true) === 0x04034b50) {
        if (fileName === "word/document.xml") {
          const endOfCompressed = Math.max(dataStart, nextOffset - 16);
          return {
            compressionMethod,
            compressedBytes: bytes.subarray(dataStart, endOfCompressed),
          };
        }
        break;
      }
      nextOffset += 1;
    }
    offset = nextOffset;
  }

  return null;
}

async function readFileAsArrayBuffer(file: File): Promise<ArrayBuffer | null> {
  if (typeof file.arrayBuffer === "function") {
    try {
      return await file.arrayBuffer();
    } catch {
      // fall through to FileReader
    }
  }
  if (typeof FileReader !== "undefined") {
    return await new Promise<ArrayBuffer | null>((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result instanceof ArrayBuffer ? reader.result : null);
      reader.onerror = () => resolve(null);
      reader.readAsArrayBuffer(file);
    });
  }
  return null;
}

async function readFileAsText(file: File): Promise<string> {
  if (typeof file.text === "function") {
    try {
      return await file.text();
    } catch {
      // fall through to FileReader
    }
  }
  if (typeof FileReader !== "undefined") {
    return await new Promise<string>((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(typeof reader.result === "string" ? reader.result : "");
      reader.onerror = () => resolve("");
      reader.readAsText(file);
    });
  }
  return "";
}

/**
 * Extracts readable document text from imported .doc / .docx files so they open cleanly in Slateboard.
 */
export async function extractTextFromDocOrDocxFile(file: File): Promise<string> {
  const ext = getFileExtension(file.name);
  try {
    if (ext === "docx") {
      const buf = await readFileAsArrayBuffer(file);
      if (buf) {
        const entry = findZipEntryDocumentXml(buf);
        if (entry) {
          let xmlText: string | null = null;
          if (entry.compressionMethod === 0) {
            xmlText = new TextDecoder("utf-8", { fatal: false }).decode(entry.compressedBytes);
          } else if (entry.compressionMethod === 8) {
            xmlText = await decompressDeflateRaw(entry.compressedBytes);
          }
          if (xmlText) {
            const parsed = extractTextFromWordXml(xmlText);
            if (parsed) return parsed;
          }
        }
      }
    }
    const rawText = await readFileAsText(file);
    if (!rawText) return "";
    // Clean binary control chars for legacy binary .doc imports while keeping printable Unicode/ASCII text
    let cleaned = "";
    for (let i = 0; i < rawText.length; i += 1) {
      const code = rawText.charCodeAt(i);
      const isAllowed =
        code === 9 || code === 10 || code === 13 || (code >= 32 && code <= 126) || code >= 160;
      cleaned += isAllowed ? rawText[i] : " ";
    }
    const printable = cleaned
      .replace(/[ \t]{2,}/g, " ")
      .replace(/\n{3,}/g, "\n\n")
      .trim();
    return printable;
  } catch {
    return "";
  }
}
