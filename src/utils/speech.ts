// Speech synthesis (Aussie English preferred) + Speech Recognition + Accuracy scoring

export function speakEnglish(
  text: string,
  rate = 1.0,
  onEnd?: () => void
): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    onEnd?.();
    return;
  }

  window.speechSynthesis.cancel();
  const utter = new SpeechSynthesisUtterance(text);
  utter.rate = rate;
  utter.pitch = 1.02;

  const voices = window.speechSynthesis.getVoices();
  const preferred =
    voices.find((v) => /en-AU/i.test(v.lang) && /female|natasha|karen|catherine|google/i.test(v.name)) ||
    voices.find((v) => /en-AU/i.test(v.lang)) ||
    voices.find((v) => /en-GB/i.test(v.lang)) ||
    voices.find((v) => /^en/i.test(v.lang));

  if (preferred) {
    utter.voice = preferred;
    utter.lang = preferred.lang;
  } else {
    utter.lang = 'en-AU';
  }

  utter.onend = () => onEnd?.();
  utter.onerror = () => onEnd?.();
  window.speechSynthesis.speak(utter);
}

export function stopSpeaking(): void {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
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
