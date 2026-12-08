import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  Episode,
  EpisodeProgress,
  FluencyRecord,
  SeasonId,
  WrongItem,
} from '../types';
import { detectCurrentSeason } from '../theme/seasons';

interface AppState {
  seasonMode: 'auto' | SeasonId;
  particlesEnabled: boolean;
  xp: number;
  streakDays: number;
  lastActiveDate: string;
  progress: Record<string, EpisodeProgress>;
  customEpisodes: Episode[];
  wrongItems: WrongItem[];
  fluencyRecords: FluencyRecord[];

  // Actions
  setSeasonMode: (mode: 'auto' | SeasonId) => void;
  toggleParticles: () => void;
  getEffectiveSeason: () => SeasonId;
  addXp: (amount: number) => void;
  markStepDone: (
    episodeId: string,
    step: 'wordsDone' | 'dictationDone' | 'rpgDone' | 'shadowingDone',
    extra?: { wpm?: number; accuracy?: number }
  ) => void;
  addWrongItem: (item: Omit<WrongItem, 'addedAt' | 'reviewCount'>) => void;
  markWrongReviewed: (id: string) => void;
  removeWrongItem: (id: string) => void;
  addCustomEpisode: (ep: Episode) => void;
  removeCustomEpisode: (id: string) => void;
  addFluencyRecord: (rec: FluencyRecord) => void;
  exportBackup: () => string;
  importBackup: (json: string) => boolean;
}

const defaultProgress = (): EpisodeProgress => ({
  wordsDone: false,
  dictationDone: false,
  rpgDone: false,
  shadowingDone: false,
  bestWpm: 0,
  bestAccuracy: 0,
});

function todayKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      seasonMode: 'auto',
      particlesEnabled: true,
      xp: 0,
      streakDays: 1,
      lastActiveDate: todayKey(),
      progress: {},
      customEpisodes: [],
      wrongItems: [],
      fluencyRecords: [],

      setSeasonMode: (mode) => set({ seasonMode: mode }),
      toggleParticles: () =>
        set((s) => ({ particlesEnabled: !s.particlesEnabled })),
      getEffectiveSeason: () => {
        const mode = get().seasonMode;
        return mode === 'auto' ? detectCurrentSeason() : mode;
      },

      addXp: (amount) =>
        set((s) => {
          const today = todayKey();
          let streak = s.streakDays;
          if (s.lastActiveDate !== today) {
            const prev = new Date(s.lastActiveDate);
            const cur = new Date(today);
            const diffDays = Math.round(
              (cur.getTime() - prev.getTime()) / (1000 * 60 * 60 * 24)
            );
            streak = diffDays === 1 ? s.streakDays + 1 : 1;
          }
          return {
            xp: s.xp + amount,
            streakDays: streak,
            lastActiveDate: today,
          };
        }),

      markStepDone: (episodeId, step, extra) =>
        set((s) => {
          const prev = s.progress[episodeId] ?? defaultProgress();
          const next: EpisodeProgress = {
            ...prev,
            [step]: true,
            bestWpm: Math.max(prev.bestWpm, extra?.wpm ?? 0),
            bestAccuracy: Math.max(prev.bestAccuracy, extra?.accuracy ?? 0),
          };
          return {
            progress: { ...s.progress, [episodeId]: next },
          };
        }),

      addWrongItem: (item) =>
        set((s) => {
          if (s.wrongItems.some((w) => w.id === item.id)) return s;
          return {
            wrongItems: [
              { ...item, addedAt: Date.now(), reviewCount: 0 },
              ...s.wrongItems,
            ],
          };
        }),

      markWrongReviewed: (id) =>
        set((s) => ({
          wrongItems: s.wrongItems.map((w) =>
            w.id === id ? { ...w, reviewCount: w.reviewCount + 1 } : w
          ),
        })),

      removeWrongItem: (id) =>
        set((s) => ({
          wrongItems: s.wrongItems.filter((w) => w.id !== id),
        })),

      addCustomEpisode: (ep) =>
        set((s) => ({
          customEpisodes: [
            ...s.customEpisodes.filter((e) => e.id !== ep.id),
            { ...ep, isCustom: true },
          ],
        })),

      removeCustomEpisode: (id) =>
        set((s) => ({
          customEpisodes: s.customEpisodes.filter((e) => e.id !== id),
        })),

      addFluencyRecord: (rec) =>
        set((s) => ({
          fluencyRecords: [rec, ...s.fluencyRecords].slice(0, 30),
        })),

      exportBackup: () => {
        const s = get();
        return JSON.stringify(
          {
            xp: s.xp,
            streakDays: s.streakDays,
            lastActiveDate: s.lastActiveDate,
            progress: s.progress,
            customEpisodes: s.customEpisodes,
            wrongItems: s.wrongItems,
            fluencyRecords: s.fluencyRecords,
          },
          null,
          2
        );
      },

      importBackup: (json) => {
        try {
          const data = JSON.parse(json);
          if (typeof data !== 'object' || !data) return false;
          set((s) => ({
            xp: typeof data.xp === 'number' ? data.xp : s.xp,
            streakDays:
              typeof data.streakDays === 'number'
                ? data.streakDays
                : s.streakDays,
            progress: data.progress ?? s.progress,
            customEpisodes: Array.isArray(data.customEpisodes)
              ? data.customEpisodes
              : s.customEpisodes,
            wrongItems: Array.isArray(data.wrongItems)
              ? data.wrongItems
              : s.wrongItems,
            fluencyRecords: Array.isArray(data.fluencyRecords)
              ? data.fluencyRecords
              : s.fluencyRecords,
          }));
          return true;
        } catch {
          return false;
        }
      },
    }),
    {
      name: 'spoken-flow-storage-v1',
    }
  )
);

export function getEpisodeCompletion(p?: EpisodeProgress): number {
  if (!p) return 0;
  const done = [
    p.wordsDone,
    p.dictationDone,
    p.rpgDone,
    p.shadowingDone,
  ].filter(Boolean).length;
  return Math.round((done / 4) * 100);
}
