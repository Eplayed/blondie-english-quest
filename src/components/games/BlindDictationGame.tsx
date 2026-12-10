import React, { useEffect, useMemo, useState } from 'react';
import {
  Volume2,
  RotateCcw,
  Keyboard,
  Puzzle,
  BookmarkPlus,
  CheckCircle2,
  ArrowRight,
  Sparkles,
} from 'lucide-react';
import { Episode } from '../../types';
import { SeasonTheme } from '../../theme/seasons';
import { computeOrderedWordAccuracy } from '../../utils/speech';
import { useAppStore } from '../../store/useAppStore';

interface Props {
  episode: Episode;
  theme: SeasonTheme;
  onPlayAudio: (text: string, rate: number, startSec: number, durationSec: number) => void;
  onComplete: () => void;
}

export const BlindDictationGame: React.FC<Props> = ({
  episode,
  theme,
  onPlayAudio,
  onComplete,
}) => {
  const { addXp, markStepDone, addWrongItem } = useAppStore();
  const [idx, setIdx] = useState(0);
  const [mode, setMode] = useState<'tiles' | 'typing'>('tiles');
  const [rate, setRate] = useState<number>(1.0);
  const [showHint, setShowHint] = useState(false);

  // Tiles mode state
  const [picked, setPicked] = useState<string[]>([]);
  const [pool, setPool] = useState<string[]>([]);

  // Typing mode state
  const [typedText, setTypedText] = useState('');
  const [checkedResult, setCheckedResult] = useState<{
    passed: boolean;
    score: number;
    matchedTargetIndices?: Set<number>;
  } | null>(null);
  const [revealAnswer, setRevealAnswer] = useState(false);
  const [savedWrong, setSavedWrong] = useState(false);
  const [allDone, setAllDone] = useState(false);

  const sentences = episode.sentences;
  const current = sentences[idx];
  const normalizeTile = (w: string) =>
    w
      .toLowerCase()
      .replace(/['’]/g, "'")
      .replace(/[^a-z0-9'-]/g, '');

  const targetTileTokens = useMemo(
    () => (current ? current.en.split(/\s+/).map(normalizeTile) : []),
    [current]
  );

  // Initialize tiles whenever sentence changes
  useEffect(() => {
    if (!current) return;
    const rawWords = current.en.split(/\s+/);
    const shuffled = [...rawWords].sort(() => Math.random() - 0.5);
    setPool(shuffled);
    setPicked([]);
    setTypedText('');
    setCheckedResult(null);
    setRevealAnswer(false);
    setShowHint(false);
    setSavedWrong(false);
  }, [idx, current]);

  // Tab shortcut to replay audio
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Tab' && current && !allDone) {
        e.preventDefault();
        onPlayAudio(current.en, rate, current.startSec, current.durationSec);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [current, rate, allDone, onPlayAudio]);

  if (!current) return null;

  const playCurrent = () => {
    onPlayAudio(current.en, rate, current.startSec, current.durationSec);
  };

  const handlePickTile = (wordIdx: number) => {
    if (checkedResult?.passed) return;
    const w = pool[wordIdx];
    const nextPool = pool.filter((_, i) => i !== wordIdx);
    const nextPicked = [...picked, w];
    setPool(nextPool);
    setPicked(nextPicked);

    if (nextPool.length === 0) {
      const pickedTokens = nextPicked.map(normalizeTile);
      const exactMatch =
        pickedTokens.length === targetTileTokens.length &&
        pickedTokens.every((t, i) => t === targetTileTokens[i]);
      const posMatches = targetTileTokens.filter(
        (t, i) => pickedTokens[i] === t
      ).length;
      const posScore =
        targetTileTokens.length > 0
          ? Math.round((posMatches / targetTileTokens.length) * 100)
          : 0;
      setCheckedResult({ passed: exactMatch, score: exactMatch ? 100 : posScore });
      if (exactMatch) {
        addXp(25);
      }
    }
  };

  const handleRemoveTile = (wordIdx: number) => {
    if (checkedResult?.passed) return;
    const w = picked[wordIdx];
    setPicked(picked.filter((_, i) => i !== wordIdx));
    setPool([...pool, w]);
    setCheckedResult(null);
  };

  const handleCheckTyping = () => {
    const { score, matchedTargetIndices } = computeOrderedWordAccuracy(
      current.en,
      typedText
    );
    const passed = score >= 90;
    setCheckedResult({ passed, score, matchedTargetIndices });
    if (passed) addXp(30);
  };

  const handleSaveWrong = () => {
    addWrongItem({
      id: current.id,
      episodeId: episode.id,
      episodeCity: episode.city,
      en: current.en,
      zh: current.zh,
      tip: current.liaisonTip,
    });
    setSavedWrong(true);
  };

  const handleNext = () => {
    if (idx + 1 < sentences.length) {
      setIdx(idx + 1);
    } else {
      markStepDone(episode.id, 'dictationDone');
      addXp(50);
      setAllDone(true);
    }
  };

  if (allDone) {
    return (
      <div className="text-center py-8 space-y-4 animate-pop-in">
        <div className="text-5xl">🎧</div>
        <h3 className="text-xl font-bold" style={{ color: theme.text }}>
          尚雯婕 Step 2 · 盲听拆弹全部通关！
        </h3>
        <p className="text-sm" style={{ color: theme.muted }}>
          你已彻底消除本集 {sentences.length} 个核心句子的“假听懂”盲区（+50 XP）！
        </p>
        <button
          onClick={onComplete}
          className="px-6 py-3 rounded-2xl text-sm font-bold text-white shadow-lg cursor-pointer inline-flex items-center gap-2"
          style={{ background: theme.primaryGradient }}
        >
          进入 Step 3：情景对话 RPG <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    );
  }

  // Ordered match indices for typing mode highlight
  const matchedIndices = checkedResult?.matchedTargetIndices ?? new Set<number>();

  return (
    <div className="space-y-4 animate-pop-in">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span style={{ color: theme.muted }}>
          Step 2 · 盲听拆弹 {idx + 1} / {sentences.length}（按 <kbd className="px-1.5 py-0.5 rounded font-mono" style={{ background: theme.accentSoft }}>Tab</kbd> 随时重听）
        </span>

        <div className="flex items-center gap-1.5">
          <button
            onClick={() => {
              setMode('tiles');
              setCheckedResult(null);
            }}
            className="px-2.5 py-1 rounded-xl font-semibold inline-flex items-center gap-1 cursor-pointer transition"
            style={{
              background: mode === 'tiles' ? theme.primarySolid : theme.chipBg,
              color: mode === 'tiles' ? '#fff' : theme.text,
            }}
          >
            <Puzzle className="w-3.5 h-3.5" /> 词砖拼句
          </button>
          <button
            onClick={() => {
              setMode('typing');
              setCheckedResult(null);
            }}
            className="px-2.5 py-1 rounded-xl font-semibold inline-flex items-center gap-1 cursor-pointer transition"
            style={{
              background: mode === 'typing' ? theme.primarySolid : theme.chipBg,
              color: mode === 'typing' ? '#fff' : theme.text,
            }}
          >
            <Keyboard className="w-3.5 h-3.5" /> 硬核盲打
          </button>
        </div>
      </div>

      {/* Audio Player Card */}
      <div
        className="rounded-3xl p-5 flex flex-col sm:flex-row items-center justify-between gap-4"
        style={{ background: theme.glassBgStrong, border: `1px solid ${theme.glassBorder}` }}
      >
        <div className="flex items-center gap-3">
          <button
            onClick={playCurrent}
            className="w-12 h-12 rounded-2xl text-white flex items-center justify-center shadow-lg cursor-pointer hover:scale-105 transition shrink-0"
            style={{ background: theme.primaryGradient }}
            title="播放本句音频"
          >
            <Volume2 className="w-5 h-5" />
          </button>
          <div>
            <div className="text-sm font-bold" style={{ color: theme.text }}>
              先盲听，不要偷看原文！
            </div>
            <div className="text-xs mt-0.5" style={{ color: theme.muted }}>
              {showHint ? `中文大意：${current.zh}` : '点击右侧可切换语速或查看中文提示'}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {[0.75, 0.9, 1.0].map((r) => (
            <button
              key={r}
              onClick={() => {
                setRate(r);
                onPlayAudio(current.en, r, current.startSec, current.durationSec);
              }}
              className="px-2.5 py-1 rounded-xl text-xs font-bold cursor-pointer"
              style={{
                background: rate === r ? theme.accentSoft : theme.chipBg,
                color: rate === r ? theme.accentText : theme.muted,
                border: `1px solid ${rate === r ? theme.primarySolid : theme.glassBorder}`,
              }}
            >
              {r}x
            </button>
          ))}
          <button
            onClick={() => setShowHint((h) => !h)}
            className="px-2.5 py-1 rounded-xl text-xs font-semibold cursor-pointer"
            style={{ background: theme.chipBg, color: theme.text }}
          >
            {showHint ? '隐藏提示' : '中文提示'}
          </button>
        </div>
      </div>

      {/* Mode A: Word Tiles */}
      {mode === 'tiles' ? (
        <div className="space-y-3">
          <div
            className="min-h-[84px] p-4 rounded-2xl flex flex-wrap gap-2 items-start"
            style={{
              background: theme.glassBgStrong,
              border: `1.5px dashed ${
                checkedResult
                  ? checkedResult.passed
                    ? '#10B981'
                    : '#F59E0B'
                  : theme.glassBorder
              }`,
            }}
          >
            {picked.length === 0 ? (
              <span className="text-xs" style={{ color: theme.muted }}>
                听完音频后，依次点击下方词砖拼出完整英文句子……
              </span>
            ) : (
              picked.map((w, i) => {
                const tileToken = normalizeTile(w);
                const isPosRight = tileToken === targetTileTokens[i];
                const tileBg = checkedResult
                  ? checkedResult.passed || isPosRight
                    ? '#10B981'
                    : '#EF4444'
                  : theme.primarySolid;
                return (
                  <button
                    key={`${w}-${i}`}
                    onClick={() => handleRemoveTile(i)}
                    className="px-3 py-1.5 rounded-xl text-xs sm:text-sm font-bold text-white cursor-pointer transition hover:opacity-85"
                    style={{
                      background: tileBg,
                    }}
                    title={
                      checkedResult && !checkedResult.passed
                        ? isPosRight
                          ? '这个词位置正确'
                          : '这个词位置不对，点击撤回调整'
                        : '点击撤回此词'
                    }
                  >
                    {w}
                  </button>
                );
              })
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            {pool.map((w, i) => (
              <button
                key={`${w}-${i}`}
                onClick={() => handlePickTile(i)}
                className="px-3 py-1.5 rounded-xl text-xs sm:text-sm font-semibold cursor-pointer transition hover:scale-105"
                style={{
                  background: theme.chipBg,
                  color: theme.text,
                  border: `1px solid ${theme.glassBorder}`,
                }}
              >
                {w}
              </button>
            ))}
          </div>

          {picked.length > 0 && !checkedResult?.passed && (
            <button
              onClick={() => {
                setPool([...current.en.split(/\s+/)].sort(() => Math.random() - 0.5));
                setPicked([]);
                setCheckedResult(null);
              }}
              className="text-xs inline-flex items-center gap-1 cursor-pointer"
              style={{ color: theme.muted }}
            >
              <RotateCcw className="w-3.5 h-3.5" /> 重新排列
            </button>
          )}
        </div>
      ) : (
        /* Mode B: Hardcore Blind Typing */
        <div className="space-y-3">
          <textarea
            value={typedText}
            onChange={(e) => setTypedText(e.target.value)}
            rows={3}
            placeholder="听完原声后，在这里逐字听写你听到的英文句子..."
            className="w-full p-4 rounded-2xl text-sm outline-none resize-none"
            style={{
              background: theme.glassBgStrong,
              color: theme.text,
              border: `1.5px solid ${theme.glassBorder}`,
            }}
          />
          <div className="flex items-center justify-between gap-2">
            <button
              onClick={() => setTypedText(current.en)}
              className="text-xs underline cursor-pointer"
              style={{ color: theme.muted }}
            >
              实在听不出，看参考答案
            </button>
            <button
              onClick={handleCheckTyping}
              disabled={!typedText.trim()}
              className="px-5 py-2 rounded-2xl text-xs sm:text-sm font-bold text-white cursor-pointer disabled:opacity-40"
              style={{ background: theme.primaryGradient }}
            >
              核对听写结果
            </button>
          </div>
        </div>
      )}

      {/* Result & Shang Wenjie Liaison Analysis */}
      {checkedResult && (
        <div
          className="rounded-2xl p-4 space-y-2.5 animate-pop-in"
          style={{
            background: checkedResult.passed
              ? 'rgba(16, 185, 129, 0.14)'
              : 'rgba(245, 158, 11, 0.14)',
            border: `1px solid ${checkedResult.passed ? '#10B981' : '#F59E0B'}`,
          }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-bold" style={{ color: theme.text }}>
              <CheckCircle2
                className="w-4 h-4"
                style={{ color: checkedResult.passed ? '#10B981' : '#F59E0B' }}
              />
              {checkedResult.passed
                ? `精准听出！（语序 100% 正确）`
                : mode === 'tiles'
                ? `语序有误（位置正确率 ${checkedResult.score}%）— 标红词砖位置不对，点击可撤回重排！`
                : `接近了（按语序匹配度 ${checkedResult.score}%），标黄处是你漏听或顺序不对的词：`}
            </div>
            <div className="flex items-center gap-1.5">
              {mode === 'tiles' && !checkedResult.passed && (
                <button
                  onClick={() => setRevealAnswer((r) => !r)}
                  className="px-2.5 py-1 rounded-xl text-xs font-semibold cursor-pointer"
                  style={{ background: theme.chipBg, color: theme.text }}
                >
                  {revealAnswer ? '隐藏答案' : '偷看正确语序'}
                </button>
              )}
              <button
                onClick={handleSaveWrong}
                disabled={savedWrong}
                className="px-2.5 py-1 rounded-xl text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                style={{ background: theme.chipBg, color: theme.text }}
              >
                <BookmarkPlus className="w-3.5 h-3.5" />
                {savedWrong ? '已加入错题本' : '收进错题本'}
              </button>
            </div>
          </div>

          {/* Highlighted reference sentence (hidden in failed tile mode unless user reveals) */}
          {(checkedResult.passed || mode === 'typing' || revealAnswer) && (
            <>
              <div className="text-sm font-semibold leading-relaxed" style={{ color: theme.text }}>
                {mode === 'typing'
                  ? current.en.split(/\s+/).map((w, i) => {
                      const hit = matchedIndices.has(i);
                      return (
                        <span
                          key={i}
                          className="mr-1.5 px-1 rounded"
                          style={{
                            background: hit ? 'transparent' : 'rgba(245, 158, 11, 0.35)',
                          }}
                        >
                          {w}
                        </span>
                      );
                    })
                  : current.en}
              </div>
              <div className="text-xs" style={{ color: theme.muted }}>
                中文：{current.zh}
              </div>
              <div
                className="text-xs pt-2 border-t flex items-start gap-1.5"
                style={{ borderColor: theme.glassBorder, color: theme.text }}
              >
                <Sparkles className="w-4 h-4 shrink-0 mt-0.5" style={{ color: theme.primarySolid }} />
                <span>
                  <strong>连读/拆解小贴士：</strong>
                  {current.liaisonTip}
                </span>
              </div>
            </>
          )}

          <div className="flex justify-end gap-2 pt-1">
            {mode === 'tiles' && !checkedResult.passed && (
              <button
                onClick={() => {
                  setPool([...current.en.split(/\s+/)].sort(() => Math.random() - 0.5));
                  setPicked([]);
                  setCheckedResult(null);
                  setRevealAnswer(false);
                }}
                className="px-4 py-2 rounded-2xl text-xs sm:text-sm font-bold cursor-pointer inline-flex items-center gap-1.5"
                style={{ background: theme.chipBg, color: theme.text }}
              >
                <RotateCcw className="w-3.5 h-3.5" /> 重新拼这句
              </button>
            )}
            {(checkedResult.passed || mode === 'typing' || revealAnswer) && (
              <button
                onClick={handleNext}
                className="px-5 py-2 rounded-2xl text-xs sm:text-sm font-bold text-white cursor-pointer inline-flex items-center gap-1.5"
                style={{ background: theme.primaryGradient }}
              >
                {idx + 1 < sentences.length ? '听下一句' : '完成盲听拆弹'} <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
