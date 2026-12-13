export interface SoundMemoMarker {
  id: string;
  timeSec: number;
  label?: string;
}

export interface SoundMemoItem {
  id: string;
  title: string;
  createdAt: number;
  durationSec: number;
  peaks: number[];
  markers: SoundMemoMarker[];
  audioDataUrl?: string;
  mimeType?: string;
  isSample?: boolean;
}

export const SOUND_MEMOS_STORAGE_KEY = "sparkle_sound_memos_v1";
export const WAVEFORM_BAR_COUNT = 128;

export function buildDeterministicPeaks(seedText: string, count = WAVEFORM_BAR_COUNT): number[] {
  let hash = 2166136261;
  for (let i = 0; i < seedText.length; i += 1) {
    hash ^= seedText.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const peaks: number[] = [];
  for (let i = 0; i < count; i += 1) {
    hash ^= (hash << 13) | 0;
    hash ^= hash >>> 17;
    hash ^= (hash << 5) | 0;
    const rand = Math.abs(hash % 1000) / 1000;
    const phraseEnvelope =
      0.5 + 0.34 * Math.sin(i * 0.19 + (hash % 7)) + 0.16 * Math.cos(i * 0.43 + ((hash >>> 3) % 5));
    const microPause = i % 17 === 0 || i % 29 === 0 ? 0.24 : 1;
    const amp = Math.max(0.08, Math.min(0.98, phraseEnvelope * microPause * (0.45 + rand * 0.72)));
    peaks.push(Number(amp.toFixed(3)));
  }
  return peaks;
}

export function createStarterSoundMemos(now = Date.now()): SoundMemoItem[] {
  const min = 60 * 1000;
  const hour = 60 * min;
  const day = 24 * hour;

  return [
    {
      id: "memo-meeting-notes",
      title: "Meeting notes",
      createdAt: now - 30 * min,
      durationSec: 29 * 60 + 7,
      peaks: buildDeterministicPeaks("Meeting notes 29:07"),
      markers: [],
      isSample: true,
    },
    {
      id: "memo-interview-abbie",
      title: "Interview with Abbie",
      createdAt: now - 3 * hour,
      durationSec: 24 * 60 + 36,
      peaks: buildDeterministicPeaks("Interview with Abbie 24:36"),
      markers: [],
      isSample: true,
    },
    {
      id: "memo-voice-over-take-2",
      title: "Voice over (take 2)",
      createdAt: now - day,
      durationSec: 4 * 60 + 18,
      peaks: buildDeterministicPeaks("Voice over (take 2) 04:18"),
      markers: [{ id: "marker-vo2-1", timeSec: 32.4, label: "Marker 1" }],
      isSample: true,
    },
    {
      id: "memo-voice-memo-6",
      title: "Voice memo 6",
      createdAt: now - 2 * day,
      durationSec: 22,
      peaks: buildDeterministicPeaks("Voice memo 6 00:22"),
      markers: [],
      isSample: true,
    },
    {
      id: "memo-interview-chelsea",
      title: "Interview with Chelsea",
      createdAt: now - 4 * day,
      durationSec: 37 * 60 + 49,
      peaks: buildDeterministicPeaks("Interview with Chelsea 37:49"),
      markers: [],
      isSample: true,
    },
    {
      id: "memo-crowd-sfx",
      title: "Background Crowd SFX",
      createdAt: now - 4 * day - 2 * hour,
      durationSec: 3 * 60 + 1,
      peaks: buildDeterministicPeaks("Background Crowd SFX 03:01"),
      markers: [],
      isSample: true,
    },
    {
      id: "memo-voice-over-1",
      title: "Voice over",
      createdAt: now - 5 * day,
      durationSec: 4 * 60 + 41,
      peaks: buildDeterministicPeaks("Voice over 04:41"),
      markers: [],
      isSample: true,
    },
  ];
}

export function loadSoundMemos(): SoundMemoItem[] {
  try {
    const raw = localStorage.getItem(SOUND_MEMOS_STORAGE_KEY);
    if (!raw) {
      const defaults = createStarterSoundMemos();
      saveSoundMemos(defaults);
      return defaults;
    }
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.map((item) => ({
        id: String(item.id || `memo-${Date.now()}`),
        title: String(item.title || "Untitled recording"),
        createdAt: Number(item.createdAt) || Date.now(),
        durationSec: Math.max(0.1, Number(item.durationSec) || 1),
        peaks:
          Array.isArray(item.peaks) && item.peaks.length > 0
            ? item.peaks.map((n: unknown) => Math.max(0.06, Math.min(1, Number(n) || 0.2)))
            : buildDeterministicPeaks(String(item.title || item.id || "memo")),
        markers: Array.isArray(item.markers)
          ? item.markers.map((m: Record<string, unknown>, idx: number) => ({
              id: String(m.id || `m-${idx}`),
              timeSec: Math.max(0, Number(m.timeSec) || 0),
              label: typeof m.label === "string" ? m.label : undefined,
            }))
          : [],
        audioDataUrl: typeof item.audioDataUrl === "string" ? item.audioDataUrl : undefined,
        mimeType: typeof item.mimeType === "string" ? item.mimeType : undefined,
        isSample: Boolean(item.isSample),
      }));
    }
  } catch {
    // Fallback below
  }
  return createStarterSoundMemos();
}

export function saveSoundMemos(memos: SoundMemoItem[]): void {
  try {
    localStorage.setItem(SOUND_MEMOS_STORAGE_KEY, JSON.stringify(memos));
  } catch {
    // Strip large inline audio blobs if quota is exceeded
    try {
      const compact = memos.map((m) => ({ ...m, audioDataUrl: undefined }));
      localStorage.setItem(SOUND_MEMOS_STORAGE_KEY, JSON.stringify(compact));
    } catch {
      // Ignore storage quota failures
    }
  }
}

export function formatMemoClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hrs > 0) {
    return `${String(hrs).padStart(2, "0")}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function formatMemoPrecise(seconds: number): string {
  if (!Number.isFinite(seconds)) return "00:00.00";
  const totalHundredths = Math.max(0, Math.round(seconds * 100));
  const totalWholeSeconds = Math.floor(totalHundredths / 100);
  const mins = Math.floor(totalWholeSeconds / 60);
  const secs = totalWholeSeconds % 60;
  const hundredths = totalHundredths % 100;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}.${String(hundredths).padStart(2, "0")}`;
}

export function formatRelativeMemoTime(timestamp: number, now = Date.now()): string {
  const diffMs = Math.max(0, now - timestamp);
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs} hr${hrs > 1 ? "s" : ""} ago`;
  const days = Math.floor(hrs / 24);
  if (days === 1) return "yesterday";
  return `${days} days ago`;
}

export function getNextRecordingTitle(existing: SoundMemoItem[]): string {
  const used = new Set(existing.map((m) => m.title.toLowerCase()));
  let idx = existing.length + 1;
  while (used.has(`recording (${idx})`)) {
    idx += 1;
  }
  return `Recording (${idx})`;
}

export function resamplePeaks(source: number[], targetCount = WAVEFORM_BAR_COUNT): number[] {
  if (source.length === 0) return Array.from({ length: targetCount }, () => 0.14);
  if (source.length === targetCount) return source;
  const out: number[] = [];
  for (let i = 0; i < targetCount; i += 1) {
    const start = Math.floor((i * source.length) / targetCount);
    const end = Math.max(start + 1, Math.floor(((i + 1) * source.length) / targetCount));
    let peak = 0;
    for (let j = start; j < end && j < source.length; j += 1) {
      peak = Math.max(peak, source[j] ?? 0);
    }
    out.push(Number(Math.max(0.08, Math.min(1, peak)).toFixed(3)));
  }
  return out;
}

export function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(reader.error || new Error("Failed to read audio blob"));
    reader.readAsDataURL(blob);
  });
}

export async function extractAudioPeaksFromBuffer(
  arrayBuffer: ArrayBuffer,
  fallbackSeed: string,
  targetCount = WAVEFORM_BAR_COUNT,
): Promise<{ durationSec: number; peaks: number[] }> {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (AudioCtx) {
      const ctx = new AudioCtx();
      try {
        const decoded = await ctx.decodeAudioData(arrayBuffer.slice(0));
        const channel = decoded.getChannelData(0);
        const step = Math.max(1, Math.floor(channel.length / targetCount));
        const peaks: number[] = [];
        for (let i = 0; i < targetCount; i += 1) {
          const offset = i * step;
          let max = 0;
          for (let j = 0; j < step && offset + j < channel.length; j += 1) {
            const val = Math.abs(channel[offset + j]);
            if (val > max) max = val;
          }
          peaks.push(Number(Math.max(0.08, Math.min(1, max * 1.15)).toFixed(3)));
        }
        return {
          durationSec: Math.max(1, decoded.duration),
          peaks,
        };
      } finally {
        void ctx.close().catch(() => {});
      }
    }
  } catch {
    // Graceful fallback when browser cannot decode container or in test DOM
  }

  return {
    durationSec: 45,
    peaks: buildDeterministicPeaks(fallbackSeed, targetCount),
  };
}

export function buildSynthesizedWavBlob(memo: SoundMemoItem): Blob {
  const sampleRate = 8000;
  const exportDuration = Math.min(Math.max(memo.durationSec, 2), 12);
  const numSamples = Math.floor(sampleRate * exportDuration);
  const dataSize = numSamples * 2;
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);

  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i += 1) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeStr(0, "RIFF");
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, "WAVE");
  writeStr(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, "data");
  view.setUint32(40, dataSize, true);

  const peaks = memo.peaks.length > 0 ? memo.peaks : [0.25];
  for (let i = 0; i < numSamples; i += 1) {
    const progress = i / numSamples;
    const peakIdx = Math.min(peaks.length - 1, Math.floor(progress * peaks.length));
    const amp = (peaks[peakIdx] ?? 0.25) * 0.28;
    const freq = 220 + (peaks[peakIdx] ?? 0.25) * 140;
    const sample = Math.sin((2 * Math.PI * freq * i) / sampleRate) * amp;
    view.setInt16(44 + i * 2, Math.max(-1, Math.min(1, sample)) * 32767, true);
  }

  return new Blob([buffer], { type: "audio/wav" });
}
