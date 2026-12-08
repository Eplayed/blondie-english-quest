import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Tv,
  Upload,
  CheckCircle2,
  ExternalLink,
  Volume2,
} from 'lucide-react';
import { Episode, GameMode } from '../types';
import { SeasonTheme } from '../theme/seasons';
import { useAppStore } from '../store/useAppStore';
import { speakEnglish } from '../utils/speech';
import { WordCardsGame } from './games/WordCardsGame';
import { BlindDictationGame } from './games/BlindDictationGame';
import { SceneRpgGame } from './games/SceneRpgGame';
import { ShadowingGame } from './games/ShadowingGame';

interface Props {
  episode: Episode;
  theme: SeasonTheme;
  onBack: () => void;
}

const STEPS: { id: GameMode; label: string; short: string; key: 'wordsDone' | 'dictationDone' | 'rpgDone' | 'shadowingDone' }[] = [
  { id: 'words', label: '1. 词块闪卡', short: '词块', key: 'wordsDone' },
  { id: 'dictation', label: '2. 盲听拆弹', short: '盲听', key: 'dictationDone' },
  { id: 'rpg', label: '3. 情景 RPG', short: 'RPG', key: 'rpgDone' },
  { id: 'shadowing', label: '4. 同速跟读', short: '跟读', key: 'shadowingDone' },
];

export const EpisodeArena: React.FC<Props> = ({ episode, theme, onBack }) => {
  const { progress } = useAppStore();
  const [mode, setMode] = useState<GameMode>('words');
  const [showVideo, setShowVideo] = useState(false);
  const [videoStartSec, setVideoStartSec] = useState<number>(
    episode.sentences[0]?.startSec ?? 0
  );

  // Optional local audio file for authentic original voice slicing
  const [localAudioUrl, setLocalAudioUrl] = useState<string | null>(null);
  const [localAudioName, setLocalAudioName] = useState<string>('');
  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const sliceTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (sliceTimerRef.current) clearTimeout(sliceTimerRef.current);
      if (localAudioUrl) URL.revokeObjectURL(localAudioUrl);
    };
  }, [localAudioUrl]);

  const epProgress = progress[episode.id];

  const handlePlayAudio = (
    text: string,
    rate: number,
    startSec: number,
    durationSec: number
  ) => {
    setVideoStartSec(startSec);
    if (localAudioUrl && audioElRef.current) {
      if (sliceTimerRef.current) clearTimeout(sliceTimerRef.current);
      const el = audioElRef.current;
      el.currentTime = startSec;
      el.playbackRate = rate;
      el.play().catch(() => speakEnglish(text, rate));
      sliceTimerRef.current = window.setTimeout(() => {
        el.pause();
      }, (durationSec / rate) * 1000 + 350);
    } else {
      speakEnglish(text, rate);
    }
  };

  const handleUploadLocalAudio = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (localAudioUrl) URL.revokeObjectURL(localAudioUrl);
    setLocalAudioUrl(URL.createObjectURL(file));
    setLocalAudioName(file.name);
  };

  return (
    <div className="space-y-5 animate-pop-in">
      {localAudioUrl && <audio ref={audioElRef} src={localAudioUrl} className="hidden" />}

      {/* Top Episode Bar */}
      <div
        className="glass-panel rounded-3xl p-4 sm:p-5 space-y-4"
        style={{ background: theme.glassBg, border: `1px solid ${theme.glassBorder}` }}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              onClick={onBack}
              className="p-2.5 rounded-2xl cursor-pointer transition hover:scale-105"
              style={{ background: theme.chipBg, color: theme.text }}
              title="返回首页"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xl">{episode.badgeIcon}</span>
                <h2 className="text-base sm:text-lg font-extrabold" style={{ color: theme.text }}>
                  Lv.{episode.order} {episode.city}
                </h2>
              </div>
              <div className="text-xs mt-0.5" style={{ color: theme.muted }}>
                {episode.videoTitle} · {episode.duration}
              </div>
            </div>
          </div>

          {/* Original Video & Local Audio Controls */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setShowVideo((v) => !v)}
              className="px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              style={{
                background: showVideo ? theme.primarySolid : theme.accentSoft,
                color: showVideo ? '#fff' : theme.accentText,
              }}
            >
              <Tv className="w-3.5 h-3.5" /> {showVideo ? '收起原片' : '看 B站原片'}
            </button>

            <label
              className="px-3.5 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              style={{ background: theme.chipBg, color: theme.text, border: `1px solid ${theme.glassBorder}` }}
              title="可选：导入本地原声 MP3/M4A 实现纯本地原声切片盲听，文件不会上传"
            >
              <Upload className="w-3.5 h-3.5" />
              {localAudioName ? '已挂载原声轨' : '挂载本地原声'}
              <input
                type="file"
                accept="audio/*"
                onChange={handleUploadLocalAudio}
                className="hidden"
              />
            </label>

            {episode.bvid && (
              <a
                href={`https://www.bilibili.com/video/${episode.bvid}`}
                target="_blank"
                rel="noreferrer"
                className="px-3 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1"
                style={{ background: theme.chipBg, color: theme.muted }}
              >
                B站 <ExternalLink className="w-3 h-3" />
              </a>
            )}
          </div>
        </div>

        {/* Optional Bilibili Embedded Player */}
        {showVideo && episode.bvid && (
          <div className="space-y-2 animate-pop-in">
            <div className="rounded-2xl overflow-hidden aspect-video bg-black/80">
              <iframe
                src={`https://player.bilibili.com/player.html?bvid=${episode.bvid}&t=${videoStartSec}&autoplay=0`}
                className="w-full h-full border-0"
                allowFullScreen
                title={episode.videoTitle}
              />
            </div>
            <div className="flex items-center justify-between text-xs" style={{ color: theme.muted }}>
              <span className="inline-flex items-center gap-1">
                <Volume2 className="w-3.5 h-3.5" /> 已定位到约 {videoStartSec} 秒处（支持在 B 站原片中感受真实语境）
              </span>
              {localAudioName && (
                <span style={{ color: theme.successColor }}>
                  本地音轨：{localAudioName}
                </span>
              )}
            </div>
          </div>
        )}

        {/* 4-Step Shang Wenjie Tabs */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
          {STEPS.map((st) => {
            const active = mode === st.id;
            const done = Boolean(epProgress?.[st.key]);
            return (
              <button
                key={st.id}
                onClick={() => setMode(st.id)}
                className="px-3 py-2.5 rounded-2xl text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 transition cursor-pointer"
                style={{
                  background: active ? theme.primaryGradient : theme.chipBg,
                  color: active ? '#fff' : theme.text,
                  border: active ? 'none' : `1px solid ${theme.glassBorder}`,
                }}
              >
                {done && <CheckCircle2 className="w-4 h-4 shrink-0" />}
                <span>{st.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Game Stage */}
      <div
        className="glass-panel rounded-3xl p-5 sm:p-6"
        style={{ background: theme.glassBg, border: `1px solid ${theme.glassBorder}` }}
      >
        {mode === 'words' && (
          <WordCardsGame
            episode={episode}
            theme={theme}
            onComplete={() => setMode('dictation')}
          />
        )}
        {mode === 'dictation' && (
          <BlindDictationGame
            episode={episode}
            theme={theme}
            onPlayAudio={handlePlayAudio}
            onComplete={() => setMode('rpg')}
          />
        )}
        {mode === 'rpg' && (
          <SceneRpgGame
            episode={episode}
            theme={theme}
            onComplete={() => setMode('shadowing')}
          />
        )}
        {mode === 'shadowing' && (
          <ShadowingGame
            episode={episode}
            theme={theme}
            onPlayAudio={handlePlayAudio}
            onEpisodeComplete={onBack}
          />
        )}
      </div>
    </div>
  );
};
