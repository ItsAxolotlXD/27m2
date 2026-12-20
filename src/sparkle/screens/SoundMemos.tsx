import React, {
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  Check,
  ChevronDown,
  Download,
  Edit3,
  Mic,
  MoreHorizontal,
  Pause,
  Play,
  Plus,
  Share2,
  SkipBack,
  Trash2,
} from "@/sparkle/components/FluentRegularIcons";
import { Fluent3DSoundMemosIcon } from "../components/Fluent3DIcons";
import { WindowTitleBarPortalContext } from "../components/WindowFrame";
import {
  getWindowMainContentSurfaceStyle,
  getWindowSidebarSurfaceStyle,
} from "../components/WindowAppSidebar";
import { useSettings } from "../hooks/useSettings";
import { showAppToast } from "../utils/toast";
import {
  WAVEFORM_BAR_COUNT,
  type SoundMemoItem,
  blobToDataUrl,
  buildDeterministicPeaks,
  buildSynthesizedWavBlob,
  extractAudioPeaksFromBuffer,
  formatMemoClock,
  formatMemoPrecise,
  formatRelativeMemoTime,
  getNextRecordingTitle,
  loadSoundMemos,
  resamplePeaks,
  saveSoundMemos,
} from "../services/soundMemosStorage";

interface SoundMemosProps {
  navigate: (path: string, state?: unknown) => void;
  routeState?: { memoId?: string } | null;
}

interface InputDeviceOption {
  id: string;
  label: string;
}

const DEFAULT_DEVICES: InputDeviceOption[] = [
  { id: "default", label: "Device microphone" },
  { id: "array-mic", label: "Internal Microphone Array" },
  { id: "usb-studio", label: "Studio USB Microphone" },
];

const MarkerPinIcon: React.FC<{ className?: string }> = ({ className = "w-4 h-4" }) => (
  <svg
    viewBox="0 0 20 20"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <path
      d="M10 2.5C6.41 2.5 3.5 5.41 3.5 9C3.5 13.06 8.38 16.91 9.57 17.79C9.83 17.98 10.17 17.98 10.43 17.79C11.62 16.91 16.5 13.06 16.5 9C16.5 5.41 13.59 2.5 10 2.5Z"
      stroke="currentColor"
      strokeWidth="1.45"
    />
    <circle cx="10" cy="9" r="2.2" stroke="currentColor" strokeWidth="1.45" />
  </svg>
);

export const SoundMemos: React.FC<SoundMemosProps> = ({ routeState }) => {
  const { settings } = useSettings();
  const isLight = settings.theme === "light";
  const { titleBarSlotEl, isInsideWindowFrame } = useContext(WindowTitleBarPortalContext);

  const [memos, setMemos] = useState<SoundMemoItem[]>(() => loadSoundMemos());
  const [selectedId, setSelectedId] = useState<string>(() => {
    const initialList = loadSoundMemos();
    if (routeState?.memoId && initialList.some((m) => m.id === routeState.memoId)) {
      return routeState.memoId;
    }
    const preferred = initialList.find((m) => m.id === "memo-voice-over-take-2");
    return preferred?.id || initialList[0]?.id || "";
  });

  const activeMemo = useMemo(
    () => memos.find((m) => m.id === selectedId) || memos[0] || null,
    [memos, selectedId],
  );

  // Playback state (seed at 39.11s for the default sample so ruler/playhead look immediately balanced)
  const [currentTimeSec, setCurrentTimeSec] = useState<number>(() =>
    selectedId === "memo-voice-over-take-2" ? 39.11 : 0,
  );
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackRate, setPlaybackRate] = useState<number>(1);

  // Live recording state
  const [isRecording, setIsRecording] = useState(false);
  const [isRecordingPaused, setIsRecordingPaused] = useState(false);
  const [recordingElapsedSec, setRecordingElapsedSec] = useState(0);
  const [livePeaks, setLivePeaks] = useState<number[]>([]);

  // Rename & menus
  const [isRenaming, setIsRenaming] = useState(false);
  const [renameDraft, setRenameDraft] = useState("");
  const [isMoreMenuOpen, setIsMoreMenuOpen] = useState(false);
  const [isOptionsMenuOpen, setIsOptionsMenuOpen] = useState(false);
  const [isMicMenuOpen, setIsMicMenuOpen] = useState(false);
  const [devices, setDevices] = useState<InputDeviceOption[]>(DEFAULT_DEVICES);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>("default");

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const waveformRef = useRef<HTMLDivElement | null>(null);
  const isScrubbingRef = useRef(false);
  const moreMenuRef = useRef<HTMLDivElement | null>(null);
  const optionsMenuRef = useRef<HTMLDivElement | null>(null);
  const micMenuRef = useRef<HTMLDivElement | null>(null);

  // MediaRecorder & timer refs
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const recordIntervalRef = useRef<number | null>(null);
  const livePeaksRef = useRef<number[]>([]);
  const recordingElapsedRef = useRef<number>(0);

  // Persist memo updates
  useEffect(() => {
    saveSoundMemos(memos);
  }, [memos]);

  // Enumerate connected microphone devices when permitted
  useEffect(() => {
    let cancelled = false;
    const loadDevices = async () => {
      try {
        if (!navigator.mediaDevices?.enumerateDevices) return;
        const list = await navigator.mediaDevices.enumerateDevices();
        const inputs = list.filter((d) => d.kind === "audioinput");
        if (!cancelled && inputs.length > 0) {
          const mapped: InputDeviceOption[] = inputs.map((d, idx) => ({
            id: d.deviceId || `mic-${idx}`,
            label: d.label?.trim() || (idx === 0 ? "Device microphone" : `Microphone ${idx + 1}`),
          }));
          setDevices(mapped);
          if (!mapped.some((d) => d.id === selectedDeviceId)) {
            setSelectedDeviceId(mapped[0].id);
          }
        }
      } catch {
        // Keep safe defaults
      }
    };
    void loadDevices();
    return () => {
      cancelled = true;
    };
  }, [selectedDeviceId]);

  // Close menus on outside click
  useEffect(() => {
    const handlePointerDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (isMoreMenuOpen && moreMenuRef.current && !moreMenuRef.current.contains(target)) {
        setIsMoreMenuOpen(false);
      }
      if (isOptionsMenuOpen && optionsMenuRef.current && !optionsMenuRef.current.contains(target)) {
        setIsOptionsMenuOpen(false);
      }
      if (isMicMenuOpen && micMenuRef.current && !micMenuRef.current.contains(target)) {
        setIsMicMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handlePointerDown);
    return () => document.removeEventListener("mousedown", handlePointerDown);
  }, [isMoreMenuOpen, isOptionsMenuOpen, isMicMenuOpen]);

  // Keep HTMLAudioElement synced when playing real recorded/imported audio
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    if (activeMemo?.audioDataUrl) {
      const audio = new Audio(activeMemo.audioDataUrl);
      audio.playbackRate = playbackRate;
      audioRef.current = audio;
    }
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, [activeMemo?.id, activeMemo?.audioDataUrl]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = playbackRate;
    }
  }, [playbackRate]);

  // Playback advancement loop
  useEffect(() => {
    if (!isPlaying || !activeMemo || isRecording) return;
    const audio = audioRef.current;
    if (audio && activeMemo.audioDataUrl) {
      audio.currentTime = Math.min(currentTimeSec, activeMemo.durationSec);
      void audio.play().catch(() => {});
    }

    let lastTick = performance.now();
    let rafId = 0;
    const step = (now: number) => {
      const dt = ((now - lastTick) / 1000) * playbackRate;
      lastTick = now;
      setCurrentTimeSec((prev) => {
        const next = prev + dt;
        if (next >= activeMemo.durationSec) {
          setIsPlaying(false);
          if (audio) audio.pause();
          return activeMemo.durationSec;
        }
        return next;
      });
      rafId = requestAnimationFrame(step);
    };
    rafId = requestAnimationFrame(step);

    return () => {
      cancelAnimationFrame(rafId);
      if (audio) audio.pause();
    };
  }, [isPlaying, activeMemo?.id, activeMemo?.durationSec, playbackRate, isRecording]);

  // Clean up recording streams on unmount
  useEffect(() => {
    return () => {
      if (recordIntervalRef.current !== null) {
        window.clearInterval(recordIntervalRef.current);
      }
      if (mediaStreamRef.current) {
        mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  const handleSelectMemo = useCallback(
    (memo: SoundMemoItem) => {
      if (isRecording) return;
      setIsPlaying(false);
      setIsRenaming(false);
      setSelectedId(memo.id);
      setCurrentTimeSec(0);
    },
    [isRecording],
  );

  const finalizeRecordedMemo = useCallback(
    async (elapsedSec: number, capturedPeaks: number[], audioBlob?: Blob) => {
      const durationSec = Math.max(1, Number(elapsedSec.toFixed(2)));
      let audioDataUrl: string | undefined;
      if (audioBlob && audioBlob.size > 0) {
        try {
          audioDataUrl = await blobToDataUrl(audioBlob);
        } catch {
          audioDataUrl = undefined;
        }
      }

      const nextTitle = getNextRecordingTitle(memos);
      const newMemo: SoundMemoItem = {
        id: `memo-${Date.now()}`,
        title: nextTitle,
        createdAt: Date.now(),
        durationSec,
        peaks:
          capturedPeaks.length >= 6
            ? resamplePeaks(capturedPeaks, WAVEFORM_BAR_COUNT)
            : buildDeterministicPeaks(nextTitle, WAVEFORM_BAR_COUNT),
        markers: [],
        audioDataUrl,
        mimeType: audioBlob?.type || "audio/webm",
        isSample: !audioDataUrl,
      };

      setMemos((prev) => [newMemo, ...prev]);
      setSelectedId(newMemo.id);
      setCurrentTimeSec(0);
      showAppToast(`Saved "${newMemo.title}"`, "success");
    },
    [memos],
  );

  const stopRecording = useCallback(() => {
    if (!isRecording) return;
    if (recordIntervalRef.current !== null) {
      window.clearInterval(recordIntervalRef.current);
      recordIntervalRef.current = null;
    }
    const finalElapsed = recordingElapsedRef.current;
    const finalPeaks = [...livePeaksRef.current];

    setIsRecording(false);
    setIsRecordingPaused(false);
    setRecordingElapsedSec(0);
    setLivePeaks([]);
    livePeaksRef.current = [];
    recordingElapsedRef.current = 0;

    const recorder = mediaRecorderRef.current;
    mediaRecorderRef.current = null;

    if (recorder && recorder.state !== "inactive") {
      recorder.onstop = () => {
        const blob =
          recordedChunksRef.current.length > 0
            ? new Blob(recordedChunksRef.current, { type: recorder.mimeType || "audio/webm" })
            : undefined;
        recordedChunksRef.current = [];
        mediaStreamRef.current?.getTracks().forEach((t) => t.stop());
        mediaStreamRef.current = null;
        void finalizeRecordedMemo(finalElapsed, finalPeaks, blob);
      };
      recorder.stop();
      return;
    }

    mediaStreamRef.current?.getTracks().forEach((t) => t.stop());
    mediaStreamRef.current = null;
    void finalizeRecordedMemo(finalElapsed, finalPeaks);
  }, [finalizeRecordedMemo, isRecording]);

  const startRecording = useCallback(async () => {
    if (isRecording) {
      stopRecording();
      return;
    }

    setIsPlaying(false);
    setIsRenaming(false);
    setIsRecording(true);
    setIsRecordingPaused(false);
    setRecordingElapsedSec(0);
    recordingElapsedRef.current = 0;
    livePeaksRef.current = [];
    setLivePeaks([]);
    recordedChunksRef.current = [];

    let analyser: AnalyserNode | null = null;
    let freqData: Uint8Array | null = null;

    try {
      if (navigator.mediaDevices?.getUserMedia) {
        const constraints: MediaStreamConstraints = {
          audio:
            selectedDeviceId && selectedDeviceId !== "default"
              ? { deviceId: { exact: selectedDeviceId } }
              : true,
        };
        const stream = await navigator.mediaDevices.getUserMedia(constraints);
        mediaStreamRef.current = stream;

        if (typeof MediaRecorder !== "undefined") {
          const recorder = new MediaRecorder(stream);
          mediaRecorderRef.current = recorder;
          recorder.ondataavailable = (ev) => {
            if (ev.data && ev.data.size > 0) {
              recordedChunksRef.current.push(ev.data);
            }
          };
          recorder.start(250);
        }

        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (AudioCtx) {
          const ctx = new AudioCtx();
          const source = ctx.createMediaStreamSource(stream);
          analyser = ctx.createAnalyser();
          analyser.fftSize = 64;
          source.connect(analyser);
          freqData = new Uint8Array(analyser.frequencyBinCount);
        }
      }
    } catch {
      // Hardware mic denied or unavailable (e.g. sandbox/test) -> continue with smooth synthetic capture
    }

    let stepIdx = 0;
    recordIntervalRef.current = window.setInterval(() => {
      setIsRecordingPaused((paused) => {
        if (paused) return paused;
        recordingElapsedRef.current += 0.1;
        setRecordingElapsedSec(recordingElapsedRef.current);

        let level = 0.28 + Math.abs(Math.sin(stepIdx * 0.45)) * 0.52;
        if (analyser && freqData) {
          analyser.getByteFrequencyData(freqData as Uint8Array<ArrayBuffer>);
          let sum = 0;
          for (let i = 0; i < freqData.length; i += 1) {
            sum += freqData[i] ?? 0;
          }
          const avg = sum / Math.max(1, freqData.length);
          level = Math.max(0.12, Math.min(0.96, (avg / 180) * 1.15));
        }
        stepIdx += 1;
        livePeaksRef.current = [...livePeaksRef.current, Number(level.toFixed(3))];
        setLivePeaks(livePeaksRef.current.slice(-WAVEFORM_BAR_COUNT));
        return paused;
      });
    }, 100);
  }, [isRecording, selectedDeviceId, stopRecording]);

  const handleTogglePauseRecording = useCallback(() => {
    if (!isRecording) return;
    setIsRecordingPaused((prev) => {
      const next = !prev;
      const recorder = mediaRecorderRef.current;
      if (recorder) {
        try {
          if (next && recorder.state === "recording") recorder.pause();
          else if (!next && recorder.state === "paused") recorder.resume();
        } catch {
          // Ignore unsupported pause states
        }
      }
      return next;
    });
  }, [isRecording]);

  const handleTogglePlayback = useCallback(() => {
    if (isRecording || !activeMemo) return;
    if (currentTimeSec >= activeMemo.durationSec - 0.05) {
      setCurrentTimeSec(0);
    }
    setIsPlaying((prev) => !prev);
  }, [activeMemo, currentTimeSec, isRecording]);

  const handleSkipToPreviousMarkerOrStart = useCallback(() => {
    if (!activeMemo || isRecording) return;
    const sorted = [...activeMemo.markers].sort((a, b) => a.timeSec - b.timeSec);
    const prevMarker = [...sorted].reverse().find((m) => m.timeSec < currentTimeSec - 0.6);
    const nextSec = prevMarker ? prevMarker.timeSec : 0;
    setCurrentTimeSec(nextSec);
    if (audioRef.current) {
      audioRef.current.currentTime = nextSec;
    }
  }, [activeMemo, currentTimeSec, isRecording]);

  const handleAddMarker = useCallback(() => {
    if (!activeMemo || isRecording) return;
    const targetSec = Number(
      Math.max(0, Math.min(activeMemo.durationSec, currentTimeSec)).toFixed(2),
    );
    const duplicate = activeMemo.markers.some((m) => Math.abs(m.timeSec - targetSec) < 0.35);
    if (duplicate) {
      showAppToast("Marker already exists at this position", "info");
      return;
    }
    const newMarker = {
      id: `marker-${Date.now()}`,
      timeSec: targetSec,
      label: `Marker ${activeMemo.markers.length + 1}`,
    };
    setMemos((prev) =>
      prev.map((m) =>
        m.id === activeMemo.id
          ? {
              ...m,
              markers: [...m.markers, newMarker].sort((a, b) => a.timeSec - b.timeSec),
            }
          : m,
      ),
    );
    showAppToast(`Added marker at ${formatMemoClock(targetSec)}`, "success");
  }, [activeMemo, currentTimeSec, isRecording]);

  const handleClearMarkers = useCallback(() => {
    if (!activeMemo) return;
    setMemos((prev) => prev.map((m) => (m.id === activeMemo.id ? { ...m, markers: [] } : m)));
    setIsOptionsMenuOpen(false);
    showAppToast("Cleared all markers", "info");
  }, [activeMemo]);

  const handleImportAudio = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    try {
      const buffer = await file.arrayBuffer();
      const [decoded, audioDataUrl] = await Promise.all([
        extractAudioPeaksFromBuffer(buffer, file.name, WAVEFORM_BAR_COUNT),
        blobToDataUrl(file).catch(() => undefined),
      ]);
      const baseName = file.name.replace(/\.[^/.]+$/, "").trim() || "Imported audio";
      const newMemo: SoundMemoItem = {
        id: `memo-import-${Date.now()}`,
        title: baseName,
        createdAt: Date.now(),
        durationSec: decoded.durationSec,
        peaks: decoded.peaks,
        markers: [],
        audioDataUrl,
        mimeType: file.type || "audio/mpeg",
        isSample: false,
      };
      setMemos((prev) => [newMemo, ...prev]);
      setSelectedId(newMemo.id);
      setCurrentTimeSec(0);
      setIsPlaying(false);
      showAppToast(`Imported "${baseName}"`, "success");
    } catch {
      showAppToast("Could not import this audio file", "error");
    }
  }, []);

  const handleCommitRename = useCallback(() => {
    if (!activeMemo) return;
    const trimmed = renameDraft.trim();
    if (trimmed) {
      setMemos((prev) => prev.map((m) => (m.id === activeMemo.id ? { ...m, title: trimmed } : m)));
    }
    setIsRenaming(false);
  }, [activeMemo, renameDraft]);

  const handleExportOrShare = useCallback(
    async (mode: "share" | "export") => {
      if (!activeMemo) return;
      setIsMoreMenuOpen(false);
      const blob = activeMemo.audioDataUrl
        ? await fetch(activeMemo.audioDataUrl)
            .then((r) => r.blob())
            .catch(() => buildSynthesizedWavBlob(activeMemo))
        : buildSynthesizedWavBlob(activeMemo);
      const ext = blob.type.includes("webm") ? "webm" : "wav";
      const fileName = `${activeMemo.title.replace(/[^\w\s()-]/g, "").trim() || "recording"}.${ext}`;

      if (mode === "share" && typeof navigator.share === "function") {
        try {
          const shareFile = new File([blob], fileName, { type: blob.type || "audio/wav" });
          await navigator.share({ title: activeMemo.title, files: [shareFile] });
          return;
        } catch {
          // Fall through to local export
        }
      }

      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      showAppToast(
        mode === "share" ? `Prepared "${fileName}" to share` : `Exported "${fileName}"`,
        "success",
      );
    },
    [activeMemo],
  );

  const handleDuplicateMemo = useCallback(() => {
    if (!activeMemo) return;
    setIsMoreMenuOpen(false);
    const copy: SoundMemoItem = {
      ...activeMemo,
      id: `memo-copy-${Date.now()}`,
      title: `${activeMemo.title} (Copy)`,
      createdAt: Date.now(),
      markers: activeMemo.markers.map((m) => ({ ...m, id: `mk-${Date.now()}-${m.id}` })),
    };
    setMemos((prev) => [copy, ...prev]);
    setSelectedId(copy.id);
    setCurrentTimeSec(0);
    showAppToast(`Duplicated "${activeMemo.title}"`, "success");
  }, [activeMemo]);

  const handleDeleteMemo = useCallback(() => {
    if (!activeMemo) return;
    setIsMoreMenuOpen(false);
    setIsPlaying(false);
    setMemos((prev) => {
      const next = prev.filter((m) => m.id !== activeMemo.id);
      if (next.length === 0) {
        setSelectedId("");
        setCurrentTimeSec(0);
      } else if (selectedId === activeMemo.id) {
        setSelectedId(next[0].id);
        setCurrentTimeSec(0);
      }
      return next;
    });
    showAppToast(`Deleted "${activeMemo.title}"`, "info");
  }, [activeMemo, selectedId]);

  const seekFromClientX = useCallback(
    (clientX: number) => {
      if (!Number.isFinite(clientX) || !activeMemo || isRecording || !waveformRef.current) return;
      const rect = waveformRef.current.getBoundingClientRect();
      if (rect.width <= 0) return;
      const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
      const targetSec = Number((ratio * activeMemo.durationSec).toFixed(2));
      setCurrentTimeSec(targetSec);
      if (audioRef.current) {
        audioRef.current.currentTime = targetSec;
      }
    },
    [activeMemo, isRecording],
  );

  const handleWaveformPointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (isRecording || !activeMemo) return;
      isScrubbingRef.current = true;
      e.currentTarget.setPointerCapture?.(e.pointerId);
      seekFromClientX(e.clientX);
    },
    [activeMemo, isRecording, seekFromClientX],
  );

  const handleWaveformPointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!isScrubbingRef.current) return;
      seekFromClientX(e.clientX);
    },
    [seekFromClientX],
  );

  const handleWaveformPointerUp = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    if (!isScrubbingRef.current) return;
    isScrubbingRef.current = false;
    e.currentTarget.releasePointerCapture?.(e.pointerId);
  }, []);

  const displayedDuration = isRecording
    ? Math.max(10, Math.ceil(recordingElapsedSec / 10) * 10)
    : activeMemo?.durationSec || 60;

  const displayedTime = isRecording ? recordingElapsedSec : currentTimeSec;
  const playheadPct =
    displayedDuration > 0
      ? Math.max(0, Math.min(100, (displayedTime / displayedDuration) * 100))
      : 0;

  const rulerTicks = useMemo(() => {
    const count = 8;
    return Array.from({ length: count + 1 }, (_, i) => {
      const sec = (displayedDuration * i) / count;
      return {
        key: `tick-${i}`,
        label: formatMemoClock(sec),
        pct: (i / count) * 100,
      };
    });
  }, [displayedDuration]);

  const renderedPeaks = useMemo(() => {
    if (isRecording) {
      const bars = new Array<number>(WAVEFORM_BAR_COUNT).fill(0.06);
      const recent = livePeaks.slice(-WAVEFORM_BAR_COUNT);
      const start = Math.max(
        0,
        Math.floor((playheadPct / 100) * WAVEFORM_BAR_COUNT) - recent.length,
      );
      for (let i = 0; i < recent.length; i += 1) {
        const idx = (start + i) % WAVEFORM_BAR_COUNT;
        bars[idx] = recent[i] ?? 0.2;
      }
      return bars;
    }
    if (!activeMemo) return new Array<number>(WAVEFORM_BAR_COUNT).fill(0.12);
    return resamplePeaks(activeMemo.peaks, WAVEFORM_BAR_COUNT);
  }, [activeMemo, isRecording, livePeaks, playheadPct]);

  const activeDeviceLabel =
    devices.find((d) => d.id === selectedDeviceId)?.label || "Device microphone";

  const sidebarSurfaceStyle = useMemo(
    () => getWindowSidebarSurfaceStyle(settings.theme),
    [settings.theme],
  );
  const mainSurfaceStyle = useMemo(
    () => getWindowMainContentSurfaceStyle(settings.theme),
    [settings.theme],
  );

  // Measure title bar portal layout nicely without flicker
  useLayoutEffect(() => {
    // Kept intentional for future titlebar measurements
  }, [titleBarSlotEl]);

  const titleBarBrandNode = (
    <div className="flex items-center gap-2.5 pl-1 select-none pointer-events-none">
      <Fluent3DSoundMemosIcon className="w-4 h-4" />
      <span className="text-[12px] font-medium tracking-[-0.01em] text-[#18181b] dark:text-[#f3f4f6]">
        Sound Memos
      </span>
    </div>
  );

  return (
    <div
      data-testid="sound-memos-app"
      className="w-full h-full flex flex-col overflow-hidden select-none text-[#18181b] dark:text-[#f5f7fa]"
      style={{
        backgroundColor: isLight ? "#f3f4f6" : "#1c1f24",
      }}
    >
      {/* Window TitleBar Integration */}
      {isInsideWindowFrame && titleBarSlotEl
        ? React.createPortal(titleBarBrandNode, titleBarSlotEl)
        : !isInsideWindowFrame && (
            <div
              className="h-10 shrink-0 px-4 flex items-center justify-between border-b border-black/[0.06] dark:border-white/[0.06]"
              style={sidebarSurfaceStyle}
            >
              {titleBarBrandNode}
            </div>
          )}

      {/* Hidden Audio File Import Input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="audio/*"
        data-testid="sound-memos-import-input"
        className="hidden"
        onChange={handleImportAudio}
      />

      {/* Split Workspace */}
      <div className="flex-1 min-h-0 flex flex-col sm:flex-row">
        {/* Left Navigation & Recordings List Pane */}
        <aside
          data-unified-sidebar="true"
          className="window-app-sidebar w-full sm:w-[244px] md:w-[258px] shrink-0 flex flex-col min-h-[180px] max-h-[40vh] sm:max-h-none border-b sm:border-b-0 sm:border-r border-black/[0.08] dark:border-white/[0.1]"
          style={sidebarSurfaceStyle}
        >
          {/* + Import file CTA */}
          <div className="px-3 pt-2.5 pb-2 shrink-0">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="w-full h-[34px] px-3 rounded-[6px] border border-black/[0.08] dark:border-white/[0.09] bg-black/[0.035] hover:bg-black/[0.065] dark:bg-white/[0.06] dark:hover:bg-white/[0.09] text-[13px] font-medium flex items-center gap-2 text-[#18181b] dark:text-white/95 transition-colors"
            >
              <Plus className="w-4 h-4 opacity-85" />
              <span>Import file</span>
            </button>
          </div>

          {/* Scrollable Recordings List */}
          <div
            data-testid="sound-memos-list"
            className="flex-1 min-h-0 overflow-y-auto px-2.5 pb-2 space-y-1.5 search-menu-scroller"
          >
            {memos.length === 0 ? (
              <div className="px-3 py-8 text-center text-[12px] text-black/55 dark:text-white/50">
                No recordings yet. Press Record or Import file to begin.
              </div>
            ) : (
              memos.map((memo) => {
                const isSelected = activeMemo?.id === memo.id;
                const hasMarkers = memo.markers.length > 0;
                return (
                  <button
                    key={memo.id}
                    type="button"
                    data-testid={`sound-memo-item-${memo.id}`}
                    aria-selected={isSelected}
                    onClick={() => handleSelectMemo(memo)}
                    className={`relative w-full text-left px-3.5 py-2.5 rounded-[7px] border transition-colors ${
                      isSelected
                        ? "bg-white dark:bg-white/[0.08] border-black/[0.08] dark:border-white/[0.08] shadow-xs"
                        : "bg-black/[0.02] hover:bg-black/[0.045] dark:bg-white/[0.03] dark:hover:bg-white/[0.06] border-transparent"
                    }`}
                  >
                    {/* WinUI Active Indicator */}
                    {isSelected && (
                      <span
                        aria-hidden="true"
                        className="absolute left-0 top-2.5 bottom-2.5 w-[3px] rounded-r-full bg-[#e25361]"
                      />
                    )}
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-[13px] font-semibold leading-snug text-[#18181b] dark:text-[#f8fafc] truncate">
                        {memo.title}
                      </span>
                      {hasMarkers && (
                        <span
                          title={`${memo.markers.length} marker${memo.markers.length > 1 ? "s" : ""}`}
                          className="shrink-0 mt-0.5 text-black/55 dark:text-white/65"
                        >
                          <MarkerPinIcon className="w-[15px] h-[15px]" />
                        </span>
                      )}
                    </div>
                    <div className="mt-1.5 flex items-center justify-between text-[11.5px] text-black/55 dark:text-white/55">
                      <span>{formatRelativeMemoTime(memo.createdAt)}</span>
                      <span className="tabular-nums font-medium">
                        {formatMemoClock(memo.durationSec)}
                      </span>
                    </div>
                  </button>
                );
              })
            )}
          </div>

          {/* Bottom Microphone Device Selector */}
          <div
            ref={micMenuRef}
            className="relative px-3 py-2.5 shrink-0 border-t border-black/[0.06] dark:border-white/[0.05]"
          >
            <button
              type="button"
              aria-haspopup="listbox"
              aria-expanded={isMicMenuOpen}
              onClick={() => setIsMicMenuOpen((prev) => !prev)}
              className="w-full h-8 px-2 rounded-[6px] hover:bg-black/[0.05] dark:hover:bg-white/[0.06] flex items-center justify-between gap-2 text-[12.5px] text-black/80 dark:text-white/85 transition-colors"
            >
              <span className="flex items-center gap-2 min-w-0">
                <Mic className="w-4 h-4 shrink-0 opacity-80" />
                <span className="truncate">{activeDeviceLabel}</span>
              </span>
              <ChevronDown className="w-3.5 h-3.5 shrink-0 opacity-70" />
            </button>

            <AnimatePresence>
              {isMicMenuOpen && (
                <motion.div
                  initial={
                    settings.reduceAllMotion || settings.animateContextualMenus === false
                      ? false
                      : { opacity: 0, y: 6, scale: 0.98 }
                  }
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={
                    settings.reduceAllMotion || settings.animateContextualMenus === false
                      ? undefined
                      : { opacity: 0, y: 4, scale: 0.98 }
                  }
                  transition={{
                    duration:
                      settings.reduceAllMotion || settings.animateContextualMenus === false
                        ? 0
                        : 0.16,
                  }}
                  role="listbox"
                  aria-label="Audio input device"
                  className="absolute left-3 right-3 bottom-12 z-40 rounded-[8px] border border-black/[0.1] dark:border-white/[0.12] bg-white/95 dark:bg-[#2b2f36]/95 backdrop-blur-xl shadow-xl p-1"
                >
                  {devices.map((dev) => {
                    const selected = dev.id === selectedDeviceId;
                    return (
                      <button
                        key={dev.id}
                        type="button"
                        role="option"
                        aria-selected={selected}
                        onClick={() => {
                          setSelectedDeviceId(dev.id);
                          setIsMicMenuOpen(false);
                        }}
                        className={`w-full px-2.5 py-2 rounded-[5px] text-left text-[12px] flex items-center justify-between gap-2 ${
                          selected
                            ? "bg-black/[0.06] dark:bg-white/[0.1] font-medium"
                            : "hover:bg-black/[0.04] dark:hover:bg-white/[0.06]"
                        }`}
                      >
                        <span className="truncate">{dev.label}</span>
                        {selected && <Check className="w-3.5 h-3.5 text-[#e25361] shrink-0" />}
                      </button>
                    );
                  })}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </aside>

        {/* Right Waveform & Transport Canvas */}
        <section
          className="flex-1 min-w-0 min-h-0 flex flex-col justify-between px-5 sm:px-7 pt-4 pb-5"
          style={mainSurfaceStyle}
        >
          {/* Canvas Header: Title + Share + More */}
          <div className="flex items-center justify-between gap-3 shrink-0">
            <div className="min-w-0 flex items-center gap-2.5">
              {isRecording ? (
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#e25361] animate-pulse" />
                  <h1 className="text-[19px] font-semibold tracking-[-0.015em] truncate">
                    {isRecordingPaused ? "Recording paused" : "Recording audio..."}
                  </h1>
                </div>
              ) : isRenaming && activeMemo ? (
                <input
                  type="text"
                  autoFocus
                  value={renameDraft}
                  onChange={(e) => setRenameDraft(e.target.value)}
                  onBlur={handleCommitRename}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") handleCommitRename();
                    if (e.key === "Escape") setIsRenaming(false);
                  }}
                  aria-label="Recording title"
                  className="h-8 px-2.5 rounded-[6px] border border-[#0078d4] dark:border-[#60cdff] bg-white dark:bg-black/30 text-[16px] font-semibold outline-none w-64"
                />
              ) : (
                <h1
                  data-testid="sound-memos-active-title"
                  onDoubleClick={() => {
                    if (!activeMemo) return;
                    setRenameDraft(activeMemo.title);
                    setIsRenaming(true);
                  }}
                  className="text-[19px] font-semibold tracking-[-0.015em] truncate"
                  title="Double-click to rename"
                >
                  {activeMemo ? activeMemo.title : "Sound Memos"}
                </h1>
              )}
            </div>

            {!isRecording && activeMemo && (
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => void handleExportOrShare("share")}
                  className="h-[32px] px-3 rounded-[6px] border border-black/[0.08] dark:border-white/[0.09] bg-black/[0.03] hover:bg-black/[0.06] dark:bg-white/[0.05] dark:hover:bg-white/[0.09] text-[12.5px] font-medium flex items-center gap-2 transition-colors"
                >
                  <Share2 className="w-3.5 h-3.5 opacity-85" />
                  <span>Share</span>
                </button>

                <div ref={moreMenuRef} className="relative">
                  <button
                    type="button"
                    aria-label="Recording options"
                    aria-haspopup="menu"
                    aria-expanded={isMoreMenuOpen}
                    onClick={() => setIsMoreMenuOpen((prev) => !prev)}
                    className="w-[32px] h-[32px] rounded-[6px] hover:bg-black/[0.06] dark:hover:bg-white/[0.08] flex items-center justify-center transition-colors"
                  >
                    <MoreHorizontal className="w-4 h-4" />
                  </button>

                  <AnimatePresence>
                    {isMoreMenuOpen && (
                      <motion.div
                        initial={
                          settings.reduceAllMotion || settings.animateContextualMenus === false
                            ? false
                            : { opacity: 0, y: -6, scale: 0.98 }
                        }
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={
                          settings.reduceAllMotion || settings.animateContextualMenus === false
                            ? undefined
                            : { opacity: 0, y: -4, scale: 0.98 }
                        }
                        transition={{
                          duration:
                            settings.reduceAllMotion || settings.animateContextualMenus === false
                              ? 0
                              : 0.16,
                        }}
                        role="menu"
                        className="absolute right-0 top-9 z-40 w-44 rounded-[8px] border border-black/[0.1] dark:border-white/[0.12] bg-white/95 dark:bg-[#2b2f36]/95 backdrop-blur-xl shadow-xl p-1"
                      >
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setRenameDraft(activeMemo.title);
                            setIsRenaming(true);
                            setIsMoreMenuOpen(false);
                          }}
                          className="w-full px-2.5 py-1.5 rounded-[5px] text-left text-[12.5px] flex items-center gap-2 hover:bg-black/[0.05] dark:hover:bg-white/[0.08]"
                        >
                          <Edit3 className="w-3.5 h-3.5 opacity-80" />
                          <span>Rename</span>
                        </button>
                        <button
                          type="button"
                          role="menuitem"
                          onClick={handleDuplicateMemo}
                          className="w-full px-2.5 py-1.5 rounded-[5px] text-left text-[12.5px] flex items-center gap-2 hover:bg-black/[0.05] dark:hover:bg-white/[0.08]"
                        >
                          <Plus className="w-3.5 h-3.5 opacity-80" />
                          <span>Duplicate</span>
                        </button>
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => void handleExportOrShare("export")}
                          className="w-full px-2.5 py-1.5 rounded-[5px] text-left text-[12.5px] flex items-center gap-2 hover:bg-black/[0.05] dark:hover:bg-white/[0.08]"
                        >
                          <Download className="w-3.5 h-3.5 opacity-80" />
                          <span>Export WAV</span>
                        </button>
                        <div className="my-1 border-t border-black/[0.07] dark:border-white/[0.08]" />
                        <button
                          type="button"
                          role="menuitem"
                          onClick={handleDeleteMemo}
                          className="w-full px-2.5 py-1.5 rounded-[5px] text-left text-[12.5px] flex items-center gap-2 text-[#d13438] dark:text-[#ff7b85] hover:bg-[#d13438]/10"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Delete</span>
                        </button>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>
            )}
          </div>

          {/* Center Waveform & Timeline Stage */}
          <div className="flex-1 min-h-0 flex flex-col justify-center py-4">
            {/* Timeline Ruler */}
            <div className="relative h-7 mb-1.5 select-none">
              <div className="flex items-start justify-between text-[11px] tabular-nums text-black/55 dark:text-white/55">
                {rulerTicks.map((tick, idx) => (
                  <div
                    key={tick.key}
                    className={`flex flex-col ${
                      idx === 0
                        ? "items-start"
                        : idx === rulerTicks.length - 1
                          ? "items-end"
                          : "items-center"
                    }`}
                  >
                    <span>{tick.label}</span>
                    {idx === 0 ? (
                      <span className="mt-1 w-2 h-1.5 border-l border-t border-black/30 dark:border-white/30" />
                    ) : idx === rulerTicks.length - 1 ? (
                      <span className="mt-1 w-2 h-1.5 border-r border-t border-black/30 dark:border-white/30" />
                    ) : (
                      <span className="mt-1 w-[1px] h-1.5 bg-black/25 dark:bg-white/25" />
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Interactive Waveform Canvas */}
            <div
              ref={waveformRef}
              data-testid="sound-memos-waveform"
              role="slider"
              aria-label="Audio playback position"
              aria-valuemin={0}
              aria-valuemax={Math.round(displayedDuration)}
              aria-valuenow={Math.round(displayedTime)}
              tabIndex={0}
              onPointerDown={handleWaveformPointerDown}
              onPointerMove={handleWaveformPointerMove}
              onPointerUp={handleWaveformPointerUp}
              onKeyDown={(e) => {
                if (!activeMemo || isRecording) return;
                if (e.key === "ArrowRight") {
                  setCurrentTimeSec((t) => Math.min(activeMemo.durationSec, t + 5));
                } else if (e.key === "ArrowLeft") {
                  setCurrentTimeSec((t) => Math.max(0, t - 5));
                }
              }}
              className={`relative flex-1 min-h-[150px] max-h-[300px] flex items-center cursor-pointer ${
                isRecording ? "cursor-default" : ""
              }`}
            >
              {/* Center Zero Axis */}
              <div
                aria-hidden="true"
                className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-[1px] bg-black/[0.1] dark:bg-white/[0.12] pointer-events-none"
              />

              {/* Symmetrical Mirrored Vertical Bars */}
              <div className="relative z-10 w-full h-[78%] flex items-center justify-between gap-[2px] px-0.5 pointer-events-none">
                {renderedPeaks.map((amp, idx) => {
                  const barPct = ((idx + 0.5) / renderedPeaks.length) * 100;
                  const isBeforePlayhead = barPct <= playheadPct;
                  const heightPct = Math.max(6, Math.round(amp * 100));
                  return (
                    <div
                      key={idx}
                      style={{ height: `${heightPct}%` }}
                      className={`w-[2px] rounded-full transition-colors duration-75 ${
                        isRecording && isBeforePlayhead
                          ? "bg-[#e25361]"
                          : isBeforePlayhead
                            ? "bg-[#18181b]/85 dark:bg-white/85"
                            : "bg-[#18181b]/20 dark:bg-white/20"
                      }`}
                    />
                  );
                })}
              </div>

              {/* Coral-Red Marker Pins on Waveform */}
              {!isRecording &&
                activeMemo?.markers.map((marker) => {
                  const leftPct =
                    displayedDuration > 0
                      ? Math.max(0, Math.min(100, (marker.timeSec / displayedDuration) * 100))
                      : 0;
                  return (
                    <button
                      key={marker.id}
                      type="button"
                      data-testid={`sound-memo-marker-${marker.id}`}
                      title={`Jump to marker (${formatMemoClock(marker.timeSec)})`}
                      onPointerDown={(ev) => ev.stopPropagation()}
                      onClick={(ev) => {
                        ev.stopPropagation();
                        setCurrentTimeSec(marker.timeSec);
                        if (audioRef.current) {
                          audioRef.current.currentTime = marker.timeSec;
                        }
                      }}
                      style={{ left: `${leftPct}%` }}
                      className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 z-20 w-3 h-10 flex items-center justify-center group"
                    >
                      <span className="w-[2.5px] h-7 rounded-full bg-[#e25361] group-hover:scale-y-125 transition-transform" />
                    </button>
                  );
                })}

              {/* White Playhead Needle with Pentagon Top Handle */}
              <div
                data-testid="sound-memos-playhead"
                style={{ left: `${playheadPct}%` }}
                className="absolute top-0 bottom-0 -translate-x-1/2 z-30 pointer-events-none flex flex-col items-center"
              >
                <div className="w-2.5 h-3 bg-[#18181b] dark:bg-white rounded-t-[2px] [clip-path:polygon(0%_0%,100%_0%,100%_68%,50%_100%,0%_68%)] shrink-0" />
                <div className="w-[2px] flex-1 bg-[#18181b] dark:bg-white shadow-[0_0_8px_rgba(0,0,0,0.35)]" />
              </div>
            </div>

            {/* Bottom Pan / Overview Track Bar */}
            <div className="mt-3 pt-1 shrink-0">
              <div className="w-full h-[3px] rounded-full bg-black/[0.06] dark:bg-white/[0.06] overflow-hidden">
                <div
                  style={{ width: `${Math.max(14, Math.min(100, playheadPct || 18))}%` }}
                  className="h-full rounded-full bg-black/35 dark:bg-white/45 transition-[width] duration-100"
                />
              </div>
            </div>
          </div>

          {/* Bottom Transport Controls */}
          <div className="pt-2 shrink-0 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4 sm:gap-6">
              {/* Record / Stop Coral Button */}
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  data-testid="sound-memos-record-btn"
                  aria-label={isRecording ? "Stop recording" : "Start recording"}
                  onClick={() => void startRecording()}
                  className="w-11 h-11 rounded-full bg-[#e25361] hover:bg-[#eb6370] active:scale-95 text-white flex items-center justify-center shadow-md transition-all"
                >
                  {isRecording ? (
                    <span className="w-3.5 h-3.5 rounded-[3px] bg-white" />
                  ) : (
                    <span className="w-[18px] h-[18px] rounded-full border-[2px] border-white flex items-center justify-center">
                      <span className="w-2 h-2 rounded-full bg-white" />
                    </span>
                  )}
                </button>

                {isRecording && (
                  <button
                    type="button"
                    aria-label={isRecordingPaused ? "Resume recording" : "Pause recording"}
                    onClick={handleTogglePauseRecording}
                    className="w-9 h-9 rounded-full bg-black/[0.07] hover:bg-black/[0.12] dark:bg-white/[0.09] dark:hover:bg-white/[0.14] flex items-center justify-center transition-colors"
                  >
                    {isRecordingPaused ? (
                      <Play className="w-4 h-4 ml-0.5" />
                    ) : (
                      <Pause className="w-4 h-4" />
                    )}
                  </button>
                )}
              </div>

              {/* Elapsed / Total Time Readout */}
              <div
                data-testid="sound-memos-timer"
                className="tabular-nums text-[14.5px] tracking-tight flex items-baseline gap-1.5"
              >
                <span className="font-bold text-[#18181b] dark:text-white">
                  {formatMemoPrecise(displayedTime)}
                </span>
                <span className="text-black/45 dark:text-white/45 font-medium">
                  / {formatMemoClock(activeMemo?.durationSec || 0)}
                </span>
              </div>
            </div>

            {/* Center Playback Controls */}
            <div className="flex items-center gap-3">
              <button
                type="button"
                data-testid="sound-memos-play-btn"
                aria-label={isPlaying ? "Pause playback" : "Play recording"}
                disabled={isRecording || !activeMemo}
                onClick={handleTogglePlayback}
                className="w-10 h-10 rounded-full bg-black/[0.07] hover:bg-black/[0.11] dark:bg-white/[0.09] dark:hover:bg-white/[0.14] disabled:opacity-40 flex items-center justify-center transition-colors"
              >
                {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
              </button>

              <button
                type="button"
                data-testid="sound-memos-prev-marker-btn"
                aria-label="Previous marker or start"
                disabled={isRecording || !activeMemo}
                onClick={handleSkipToPreviousMarkerOrStart}
                className="w-9 h-9 rounded-[6px] hover:bg-black/[0.06] dark:hover:bg-white/[0.08] disabled:opacity-40 flex items-center justify-center transition-colors"
              >
                <SkipBack className="w-4 h-4" />
              </button>
            </div>

            {/* Right Mark & Playback Options */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                data-testid="sound-memos-mark-btn"
                disabled={isRecording || !activeMemo}
                onClick={handleAddMarker}
                className="h-9 px-3 rounded-[6px] hover:bg-black/[0.06] dark:hover:bg-white/[0.08] disabled:opacity-40 text-[13px] font-medium flex items-center gap-2 transition-colors"
              >
                <MarkerPinIcon className="w-4 h-4 opacity-85" />
                <span>Mark</span>
              </button>

              <div ref={optionsMenuRef} className="relative">
                <button
                  type="button"
                  aria-label="Playback options"
                  aria-haspopup="menu"
                  aria-expanded={isOptionsMenuOpen}
                  onClick={() => setIsOptionsMenuOpen((prev) => !prev)}
                  className="w-9 h-9 rounded-[6px] hover:bg-black/[0.06] dark:hover:bg-white/[0.08] flex items-center justify-center transition-colors"
                >
                  <MoreHorizontal className="w-4 h-4" />
                </button>

                <AnimatePresence>
                  {isOptionsMenuOpen && (
                    <motion.div
                      initial={
                        settings.reduceAllMotion || settings.animateContextualMenus === false
                          ? false
                          : { opacity: 0, y: 6, scale: 0.98 }
                      }
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={
                        settings.reduceAllMotion || settings.animateContextualMenus === false
                          ? undefined
                          : { opacity: 0, y: 4, scale: 0.98 }
                      }
                      transition={{
                        duration:
                          settings.reduceAllMotion || settings.animateContextualMenus === false
                            ? 0
                            : 0.16,
                      }}
                      role="menu"
                      className="absolute right-0 bottom-11 z-40 w-48 rounded-[8px] border border-black/[0.1] dark:border-white/[0.12] bg-white/95 dark:bg-[#2b2f36]/95 backdrop-blur-xl shadow-xl p-1"
                    >
                      <div className="px-2.5 py-1 text-[11px] font-semibold text-black/50 dark:text-white/50">
                        Playback speed
                      </div>
                      {[0.5, 1, 1.25, 1.5, 2].map((speed) => (
                        <button
                          key={speed}
                          type="button"
                          role="menuitemradio"
                          aria-checked={playbackRate === speed}
                          onClick={() => {
                            setPlaybackRate(speed);
                            setIsOptionsMenuOpen(false);
                          }}
                          className="w-full px-2.5 py-1.5 rounded-[5px] text-left text-[12.5px] flex items-center justify-between hover:bg-black/[0.05] dark:hover:bg-white/[0.08]"
                        >
                          <span>{speed === 1 ? "1x (Normal)" : `${speed}x`}</span>
                          {playbackRate === speed && (
                            <Check className="w-3.5 h-3.5 text-[#e25361]" />
                          )}
                        </button>
                      ))}
                      {activeMemo && activeMemo.markers.length > 0 && (
                        <>
                          <div className="my-1 border-t border-black/[0.07] dark:border-white/[0.08]" />
                          <button
                            type="button"
                            role="menuitem"
                            onClick={handleClearMarkers}
                            className="w-full px-2.5 py-1.5 rounded-[5px] text-left text-[12.5px] text-[#d13438] dark:text-[#ff7b85] hover:bg-[#d13438]/10"
                          >
                            Clear all markers
                          </button>
                        </>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};

export default SoundMemos;
