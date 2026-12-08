export type SeasonId = 'spring' | 'summer' | 'autumn' | 'winter';

export type GameMode = 'words' | 'dictation' | 'rpg' | 'shadowing';

export type AppPage = 'home' | 'episode' | 'fluency' | 'import' | 'notebook';

export interface WordChunk {
  id: string;
  phrase: string;
  phonetic: string;
  meaning: string;
  exampleEn: string;
  exampleZh: string;
  tip: string;
}

export interface SentenceItem {
  id: string;
  en: string;
  zh: string;
  liaisonTip: string;
  startSec: number;
  durationSec: number;
  keywords: string[];
}

export interface RpgOption {
  textEn: string;
  textZh: string;
  isBest: boolean;
  feedback: string;
}

export interface RpgTurn {
  id: string;
  sceneDesc: string;
  speaker: string;
  avatar: string;
  promptEn: string;
  promptZh: string;
  options: RpgOption[];
}

export interface Episode {
  id: string;
  order: number;
  bvid: string;
  videoTitle: string;
  publishDate: string;
  duration: string;
  city: string;
  badgeIcon: string;
  themeTag: string;
  summary: string;
  words: WordChunk[];
  sentences: SentenceItem[];
  rpg: RpgTurn[];
  isCustom?: boolean;
}

export interface EpisodeProgress {
  wordsDone: boolean;
  dictationDone: boolean;
  rpgDone: boolean;
  shadowingDone: boolean;
  bestWpm: number;
  bestAccuracy: number;
}

export interface WrongItem {
  id: string;
  episodeId: string;
  episodeCity: string;
  en: string;
  zh: string;
  tip: string;
  addedAt: number;
  reviewCount: number;
}

export interface FluencyRecord {
  id: string;
  date: string;
  mode: 'impromptu60' | 'rapid3s' | 'shadowTest';
  topic: string;
  wpm: number;
  wordCount: number;
  chunksUsed: string[];
  transcript: string;
  score: number;
}
