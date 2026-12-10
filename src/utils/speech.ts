import { AUDIO_MANIFEST } from '../data/audioManifest';

// Universal mobile-proof speech player:
// 1. Primary: Pre-generated authentic Australian neural MP3 files (works on iOS Safari, WeChat, Android, Desktop).
// 2. Fallback: Mobile-hardened Web Speech API for custom-imported episodes without MP3 files.

let sharedAudio: HTMLAudioElement | null = null;
let activeEndCallback: (() => void) | null = null;
let cachedVoices: SpeechSynthesisVoice[] = [];

function normalizeAudioKey(text: string): string {
  return text.trim().replace(/\s+/g, ' ');
}

function getSharedAudio(): HTMLAudioElement | null {
  if (typeof window === 'undefined') return null;
  if (!sharedAudio) {
    const el = document.createElement('audio');
    el.preload = 'auto';
    el.setAttribute('playsinline', '');
    el.setAttribute('webkit-playsinline', '');
    sharedAudio = el;
  }
  return sharedAudio;
}

// Pre-warm speechSynthesis voices for custom episodes fallback
if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  const loadVoices = () => {
    cachedVoices = window.speechSynthesis.getVoices() || [];
  };
  loadVoices();
  if (typeof window.speechSynthesis.addEventListener === 'function') {
    window.speechSynthesis.addEventListener('voiceschanged', loadVoices);
  }
}

function speakWithBrowserTTS(
  text: string,
  rate = 1.0,
  onEnd?: () => void
): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    onEnd?.();
    return;
  }

  const synth = window.speechSynthesis;
  const doSpeak = () => {
    const utter = new SpeechSynthesisUtterance(text);
    utter.rate = rate;
    utter.pitch = 1.0;

    const voices = cachedVoices.length ? cachedVoices : synth.getVoices();
    const preferred =
      voices.find(
        (v) =>
          /en-AU/i.test(v.lang) &&
          /female|natasha|karen|catherine|google/i.test(v.name)
      ) ||
      voices.find((v) => /en-AU/i.test(v.lang)) ||
      voices.find((v) => /en-GB/i.test(v.lang)) ||
      voices.find((v) => /en-US/i.test(v.lang)) ||
      voices.find((v) => /^en/i.test(v.lang));

    if (preferred) {
      utter.voice = preferred;
      utter.lang = preferred.lang;
    } else {
      // en-US has the widest fallback support on mobile Android/iOS
      utter.lang = 'en-US';
    }

    utter.onend = () => onEnd?.();
    utter.onerror = () => onEnd?.();

    try {
      synth.speak(utter);
    } catch {
      onEnd?.();
    }
  };

  // Avoid iOS Safari silent-drop bug: only call cancel() if currently speaking/pending
  if (synth.speaking || synth.pending) {
    synth.cancel();
    window.setTimeout(doSpeak, 60);
  } else {
    doSpeak();
  }
}

export function stopSpeaking(): void {
  if (sharedAudio) {
    try {
      sharedAudio.pause();
      sharedAudio.currentTime = 0;
    } catch {}
    sharedAudio.onended = null;
    sharedAudio.onerror = null;
  }
  activeEndCallback = null;

  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    if (window.speechSynthesis.speaking || window.speechSynthesis.pending) {
      window.speechSynthesis.cancel();
    }
  }
}

export function speakEnglish(
  text: string,
  rate = 1.0,
  onEnd?: () => void
): void {
  const key = normalizeAudioKey(text);
  const relPath = AUDIO_MANIFEST[key];
  const audio = getSharedAudio();

  // Stop any previous playback cleanly
  if (sharedAudio) {
    try {
      sharedAudio.pause();
    } catch {}
    sharedAudio.onended = null;
    sharedAudio.onerror = null;
  }
  activeEndCallback = onEnd ?? null;

  if (relPath && audio) {
    const baseHref =
      window.location.pathname.endsWith('/') ||
      window.location.pathname.endsWith('.html')
        ? window.location.href
        : `${window.location.origin}${window.location.pathname}/`;
    const resolvedUrl = new URL(relPath, baseHref).href;
    const clampedRate = Math.min(1.5, Math.max(0.5, rate));

    const applyRate = () => {
      try {
        audio.defaultPlaybackRate = clampedRate;
        audio.playbackRate = clampedRate;
      } catch {}
    };

    // Must set src and invoke play() synchronously inside user click/tap gesture for iOS Safari & WeChat!
    if (audio.src !== resolvedUrl) {
      audio.src = resolvedUrl;
    } else {
      try {
        audio.currentTime = 0;
      } catch {}
    }

    applyRate();
    audio.onloadedmetadata = applyRate;
    audio.onplay = applyRate;

    audio.onended = () => {
      const cb = activeEndCallback;
      activeEndCallback = null;
      cb?.();
    };

    audio.onerror = () => {
      const cb = activeEndCallback;
      activeEndCallback = null;
      speakWithBrowserTTS(text, rate, cb ?? undefined);
    };

    const playPromise = audio.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {
        const cb = activeEndCallback;
        activeEndCallback = null;
        speakWithBrowserTTS(text, rate, cb ?? undefined);
      });
    }
    return;
  }

  // Fallback for custom-imported episodes without pre-generated MP3
  speakWithBrowserTTS(text, rate, onEnd);
}

export function normalizeWords(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/['’]/g, "'")
    .replace(/[^a-z0-9'\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);
}

export function computeWordAccuracy(target: string, spoken: string): number {
  const targetWords = normalizeWords(target);
  const spokenWords = normalizeWords(spoken);
  if (targetWords.length === 0) return 0;
  if (spokenWords.length === 0) return 0;

  const spokenBag = [...spokenWords];
  let matched = 0;

  for (const tw of targetWords) {
    const idx = spokenBag.findIndex(
      (sw) => sw === tw || (tw.length > 4 && sw.startsWith(tw.slice(0, 4)))
    );
    if (idx !== -1) {
      matched++;
      spokenBag.splice(idx, 1);
    }
  }

  return Math.min(100, Math.round((matched / targetWords.length) * 100));
}

// Strict word-order matching using Longest Common Subsequence (for dictation & sentence ordering)
export function computeOrderedWordAccuracy(
  target: string,
  input: string
): { score: number; matchedTargetIndices: Set<number> } {
  const a = normalizeWords(target);
  const b = normalizeWords(input);
  const m = a.length;
  const n = b.length;
  if (m === 0 || n === 0) {
    return { score: 0, matchedTargetIndices: new Set() };
  }

  const dp: number[][] = Array.from({ length: m + 1 }, () =>
    Array(n + 1).fill(0)
  );
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (a[i - 1] === b[j - 1]) {
        dp[i][j] = dp[i - 1][j - 1] + 1;
      } else {
        dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1]);
      }
    }
  }

  // Backtrack to find which target word positions matched in order
  const matchedTargetIndices = new Set<number>();
  let i = m;
  let j = n;
  while (i > 0 && j > 0) {
    if (a[i - 1] === b[j - 1]) {
      matchedTargetIndices.add(i - 1);
      i--;
      j--;
    } else if (dp[i - 1][j] >= dp[i][j - 1]) {
      i--;
    } else {
      j--;
    }
  }

  // Penalize extra stray words if user typed way more words than target
  const lcsLen = dp[m][n];
  const denom = Math.max(m, n);
  const score = Math.min(100, Math.round((lcsLen / denom) * 100));
  return { score, matchedTargetIndices };
}

export interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start: () => void;
  stop: () => void;
  onresult: ((ev: any) => void) | null;
  onerror: ((ev: any) => void) | null;
  onend: (() => void) | null;
}

export function isSpeechRecognitionSupported(): boolean {
  if (typeof window === 'undefined') return false;
  const w = window as any;
  return Boolean(w.SpeechRecognition || w.webkitSpeechRecognition);
}

export function createSpeechRecognizer(
  continuous = false
): SpeechRecognitionLike | null {
  if (typeof window === 'undefined') return null;
  const w = window as any;
  const Ctor = w.SpeechRecognition || w.webkitSpeechRecognition;
  if (!Ctor) return null;
  const rec: SpeechRecognitionLike = new Ctor();
  rec.lang = 'en-AU';
  rec.continuous = continuous;
  rec.interimResults = true;
  return rec;
}
