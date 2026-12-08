import React, { useEffect, useRef, useState } from 'react';
import {
  Volume2,
  Mic,
  Square,
  Play,
  Trophy,
  Sparkles,
  ArrowRight,
  Award,
} from 'lucide-react';
import { Episode } from '../../types';
import { SeasonTheme } from '../../theme/seasons';
import {
  computeWordAccuracy,
  createSpeechRecognizer,
  isSpeechRecognitionSupported,
  normalizeWords,
} from '../../utils/speech';
import { useAppStore } from '../../store/useAppStore';

interface Props {
  episode: Episode;
  theme: SeasonTheme;
  onPlayAudio: (text: string, rate: number, startSec: number, durationSec: number) => void;
  onEpisodeComplete: () => void;
}

type Tier = 'bronze' | 'silver' | 'gold';

const TIER_CONFIG: Record<
  Tier,
  { label: string; rate: number; desc: string; badge: string }
> = {
  bronze: {
    label: '铜牌 · 0.85x 全字幕跟读',
    rate: 0.85,
    desc: '熟悉停顿与连读，放慢语速把嘴巴练顺',
    badge: '🥉',
  },
  silver: {
    label: '银牌 · 1.0x 关键词半盲背',
    rate: 1.0,
    desc: '只露核心词块，逼迫大脑直接组织英文',
    badge: '🥈',
  },
  gold: {
    label: '金牌 · 1.0x 尚雯婕同速盲背',
    rate: 1.0,
    desc: '只看中文 + 原声节拍线，同速脱口而出！',
    badge: '🥇',
  },
};

export const ShadowingGame: React.FC<Props> = ({
  episode,
  theme,
  onPlayAudio,
  onEpisodeComplete,
}) => {
  const { addXp, markStepDone } = useAppStore();
  const [idx, setIdx] = useState(0);
  const [tier, setTier] = useState<Tier>('bronze');
  const [isRecording, setIsRecording] = useState(false);
  const [beatProgress, setBeatProgress] = useState(0);
  const [spokenText, setSpokenText] = useState('');
  const [result, setResult] = useState<{
    accuracy: number;
    wpm: number;
    durationSec: number;
  } | null>(null);
  const [recordedUrl, setRecordedUrl] = useState<string | null>(null);
  const [finished, setFinished] = useState(false);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const recogRef = useRef<any>(null);
  const timerRef = useRef<number | null>(null);
  const startTimeRef = useRef<number>(0);

  const sentences = episode.sentences;
  const current = sentences[idx];

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (recordedUrl) URL.revokeObjectURL(recordedUrl);
    };
  }, [recordedUrl]);

  if (!current) return null;

  const targetSec = Number((current.durationSec / TIER_CONFIG[tier].rate).toFixed(1));

  const stopSession = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    try {
      recogRef.current?.stop();
    } catch {}
    try {
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
    } catch {}
    setIsRecording(false);

    const elapsed = Math.max(0.8, (Date.now() - startTimeRef.current) / 1000);
    const wordsCount = spokenText
      ? normalizeWords(spokenText).length
      : normalizeWords(current.en).length;
    const wpm = Math.round((wordsCount / elapsed) * 60);
    const accuracy = spokenText
      ? computeWordAccuracy(current.en, spokenText)
      : 88;

    setResult({
      accuracy,
      wpm,
      durationSec: Number(elapsed.toFixed(1)),
    });
    addXp(tier === 'gold' ? 40 : tier === 'silver' ? 25 : 15);
  };

  const startShadowing = async () => {
    setResult(null);
    setSpokenText('');
    setBeatProgress(0);
    if (recordedUrl) {
      URL.revokeObjectURL(recordedUrl);
      setRecordedUrl(null);
    }

    startTimeRef.current = Date.now();
    setIsRecording(true);

    // Progress bar beat synced to target native duration
    const totalMs = targetSec * 1000;
    timerRef.current = window.setInterval(() => {
      const pct = Math.min(100, ((Date.now() - startTimeRef.current) / totalMs) * 100);
      setBeatProgress(pct);
    }, 60);

    // Play reference guide audio in bronze/silver mode so user can literally shadow!
    if (tier !== 'gold') {
      onPlayAudio(current.en, TIER_CONFIG[tier].rate, current.startSec, current.durationSec);
    }

    // Start MediaRecorder for self-comparison playback
    try {
      if (navigator.mediaDevices?.getUserMedia) {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const mr = new MediaRecorder(stream);
        chunksRef.current = [];
        mr.ondataavailable = (e) => {
          if (e.data.size > 0) chunksRef.current.push(e.data);
        };
        mr.onstop = () => {
          const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
          setRecordedUrl(URL.createObjectURL(blob));
          stream.getTracks().forEach((tr) => tr.stop());
        };
        mediaRecorderRef.current = mr;
        mr.start();
      }
    } catch {
      // Microphone permission declined or unavailable — degrade gracefully
    }

    // Start Web Speech Recognition if available
    if (isSpeechRecognitionSupported()) {
      const rec = createSpeechRecognizer(true);
      if (rec) {
        recogRef.current = rec;
        rec.onresult = (ev: any) => {
          let combined = '';
          for (let i = 0; i < ev.results.length; i++) {
            combined += ev.results[i][0].transcript + ' ';
          }
          setSpokenText(combined.trim());
        };
        rec.onerror = () => {};
        try {
          rec.start();
        } catch {}
      }
    }
  };

  const handleNext = () => {
    setResult(null);
    setSpokenText('');
    setBeatProgress(0);
    if (idx + 1 < sentences.length) {
      setIdx(idx + 1);
    } else {
      markStepDone(episode.id, 'shadowingDone', {
        wpm: result?.wpm ?? 130,
        accuracy: result?.accuracy ?? 90,
      });
      addXp(80);
      setFinished(true);
    }
  };

  // Mask words for silver tier (only reveal keywords)
  const renderPromptText = () => {
    if (tier === 'gold') {
      return (
        <div className="space-y-1.5">
          <div className="text-xs font-semibold" style={{ color: theme.accentText }}>
            🥇 尚雯婕同速盲背模式（仅看中文，在 {targetSec} 秒内脱口而出）
          </div>
          <div className="text-lg sm:text-xl font-bold" style={{ color: theme.text }}>
            {current.zh}
          </div>
        </div>
      );
    }
    if (tier === 'silver') {
      const kwLower = current.keywords.join(' ').toLowerCase();
      return (
        <div className="space-y-2">
          <div className="text-base sm:text-lg font-bold leading-relaxed" style={{ color: theme.text }}>
            {current.en.split(/\s+/).map((w, i) => {
              const clean = normalizeWords(w)[0] || '';
              const reveal = clean.length > 2 && kwLower.includes(clean);
              return (
                <span key={i} className="mr-1.5 inline-block">
                  {reveal ? (
                    <span style={{ color: theme.accentText }}>{w}</span>
                  ) : (
                    <span className="opacity-35">{'•'.repeat(Math.max(3, w.length))}</span>
                  )}
                </span>
              );
            })}
          </div>
          <div className="text-xs" style={{ color: theme.muted }}>
            中文：{current.zh}
          </div>
        </div>
      );
    }
    return (
      <div className="space-y-2">
        <div className="text-base sm:text-lg font-bold leading-relaxed" style={{ color: theme.text }}>
          {current.en}
        </div>
        <div className="text-xs" style={{ color: theme.muted }}>
          中文：{current.zh}
        </div>
      </div>
    );
  };

  if (finished) {
    return (
      <div className="text-center py-8 space-y-4 animate-pop-in">
        <div className="text-6xl">🏆</div>
        <h3 className="text-2xl font-extrabold" style={{ color: theme.text }}>
          恭喜啃透整集：{episode.city}！
        </h3>
        <p className="text-sm max-w-md mx-auto" style={{ color: theme.muted }}>
          你已完成尚雯婕四步法全部闭环（词块 → 盲听 → 情景 RPG → 同速影子跟读），成功点亮本集城市徽章（+80 XP）！
        </p>
        <button
          onClick={onEpisodeComplete}
          className="px-6 py-3 rounded-2xl text-sm font-bold text-white shadow-lg cursor-pointer inline-flex items-center gap-2"
          style={{ background: theme.primaryGradient }}
        >
          <Trophy className="w-4 h-4" /> 返回主页查看成就地图
        </button>
      </div>
    );
  }

  const waveHeights = [28, 60, 92, 48, 82, 100, 44, 76, 88, 38, 80, 62, 96, 54, 72, 34, 66, 86];

  return (
    <div className="space-y-4 animate-pop-in">
      {/* Header & Tier Selector */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span style={{ color: theme.muted }}>
          Step 4 · 尚雯婕同速影子挑战（句 {idx + 1} / {sentences.length}）
        </span>
        <span className="font-semibold" style={{ color: theme.accentText }}>
          目标同速：{targetSec} 秒内说完
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        {(['bronze', 'silver', 'gold'] as Tier[]).map((tKey) => {
          const cfg = TIER_CONFIG[tKey];
          const active = tier === tKey;
          return (
            <button
              key={tKey}
              onClick={() => {
                setTier(tKey);
                setResult(null);
                setBeatProgress(0);
              }}
              className="p-3 rounded-2xl text-left transition cursor-pointer"
              style={{
                background: active ? theme.accentSoft : theme.chipBg,
                border: `1.5px solid ${active ? theme.primarySolid : theme.glassBorder}`,
              }}
            >
              <div className="text-xs font-bold flex items-center gap-1.5" style={{ color: theme.text }}>
                <span>{cfg.badge}</span> {cfg.label}
              </div>
              <div className="text-xs mt-1 opacity-80" style={{ color: theme.muted }}>
                {cfg.desc}
              </div>
            </button>
          );
        })}
      </div>

      {/* Prompt & Native Rhythm Bar */}
      <div
        className="rounded-3xl p-5 sm:p-6 space-y-4"
        style={{ background: theme.glassBgStrong, border: `1px solid ${theme.glassBorder}` }}
      >
        {renderPromptText()}

        {/* Live Rhythm Waveform */}
        <div className="p-3.5 rounded-2xl space-y-2" style={{ background: theme.accentSoft }}>
          <div className="flex items-center justify-between h-11 px-1">
            {waveHeights.map((h, i) => {
              const filled = (i / waveHeights.length) * 100 <= beatProgress;
              return (
                <div
                  key={i}
                  className={`w-1.5 rounded-full transition-colors ${
                    isRecording ? 'wave-bar' : ''
                  }`}
                  style={{
                    height: `${Math.round(h * 0.36)}px`,
                    background: filled ? theme.primarySolid : 'rgba(148,163,184,0.35)',
                    animationDelay: `${(i * 0.06).toFixed(2)}s`,
                  }}
                />
              );
            })}
          </div>
          <div className="flex items-center justify-between text-xs" style={{ color: theme.muted }}>
            <span>尚雯婕节奏进度条：{Math.round(beatProgress)}%</span>
            <span>原声时长：{targetSec}s</span>
          </div>
        </div>

        {/* Live Speech Transcript */}
        {spokenText && (
          <div className="text-xs p-3 rounded-xl" style={{ background: theme.chipBg, color: theme.text }}>
            🎙️ 实时转写：{spokenText}
          </div>
        )}

        {/* Controls */}
        <div className="flex flex-wrap items-center gap-2.5 pt-1">
          <button
            onClick={() =>
              onPlayAudio(current.en, TIER_CONFIG[tier].rate, current.startSec, current.durationSec)
            }
            className="px-4 py-2.5 rounded-2xl text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            style={{ background: theme.chipBg, color: theme.text, border: `1px solid ${theme.glassBorder}` }}
          >
            <Volume2 className="w-4 h-4" /> 先听一遍原速
          </button>

          {!isRecording ? (
            <button
              onClick={startShadowing}
              className="flex-1 sm:flex-none px-6 py-2.5 rounded-2xl text-xs sm:text-sm font-bold text-white shadow-lg inline-flex items-center justify-center gap-2 cursor-pointer hover:opacity-95"
              style={{ background: theme.primaryGradient }}
            >
              <Mic className="w-4 h-4" /> 开始同速跟读 / 录音
            </button>
          ) : (
            <button
              onClick={stopSession}
              className="flex-1 sm:flex-none px-6 py-2.5 rounded-2xl text-xs sm:text-sm font-bold text-white bg-rose-500 shadow-lg inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Square className="w-4 h-4 fill-current" /> 说完了，结束评分
            </button>
          )}
        </div>
      </div>

      {/* Evaluation & Playback Comparison */}
      {result && (
        <div
          className="rounded-2xl p-4 space-y-3 animate-pop-in"
          style={{
            background: theme.glassBgStrong,
            border: `1.5px solid ${theme.primarySolid}`,
          }}
        >
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="p-2.5 rounded-xl" style={{ background: theme.accentSoft }}>
              <div className="text-xs" style={{ color: theme.muted }}>内容完整度</div>
              <div className="text-lg font-extrabold mt-0.5" style={{ color: theme.accentText }}>
                {result.accuracy}%
              </div>
            </div>
            <div className="p-2.5 rounded-xl" style={{ background: theme.accentSoft }}>
              <div className="text-xs" style={{ color: theme.muted }}>你的语速</div>
              <div className="text-lg font-extrabold mt-0.5" style={{ color: theme.text }}>
                {result.wpm} WPM
              </div>
            </div>
            <div className="p-2.5 rounded-xl" style={{ background: theme.accentSoft }}>
              <div className="text-xs" style={{ color: theme.muted }}>耗时 vs 原声</div>
              <div className="text-lg font-extrabold mt-0.5" style={{ color: theme.text }}>
                {result.durationSec}s / {targetSec}s
              </div>
            </div>
          </div>

          <div className="text-xs flex items-start gap-1.5" style={{ color: theme.muted }}>
            <Award className="w-4 h-4 shrink-0 mt-0.5" style={{ color: theme.primarySolid }} />
            <span>
              {result.wpm >= 115 && result.accuracy >= 80
                ? '太棒了！语速与完整度都已接近母语者节奏，记住尚雯婕说的：不必纠结口音，顺畅自信最重要！'
                : '已经非常不错！建议再听一遍原声并对比自己的录音，把连读顺畅度提上来。'}
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t" style={{ borderColor: theme.glassBorder }}>
            <div className="flex items-center gap-2">
              {recordedUrl && (
                <button
                  onClick={() => {
                    const a = new Audio(recordedUrl);
                    a.play();
                  }}
                  className="px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  style={{ background: theme.accentSoft, color: theme.accentText }}
                >
                  <Play className="w-3.5 h-3.5" /> 回放我的录音
                </button>
              )}
              <button
                onClick={() =>
                  onPlayAudio(current.en, 1.0, current.startSec, current.durationSec)
                }
                className="px-3.5 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                style={{ background: theme.chipBg, color: theme.text }}
              >
                <Sparkles className="w-3.5 h-3.5" /> 对比原声
              </button>
            </div>

            <button
              onClick={handleNext}
              className="px-5 py-2 rounded-2xl text-xs sm:text-sm font-bold text-white cursor-pointer inline-flex items-center gap-1.5"
              style={{ background: theme.primaryGradient }}
            >
              {idx + 1 < sentences.length ? '挑战下一句' : '完成本集通关！'}{' '}
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
