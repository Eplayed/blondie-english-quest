import React, { useMemo, useState } from 'react';
import { Volume2, RotateCw, CheckCircle2, Sparkles, ArrowRight } from 'lucide-react';
import { Episode } from '../../types';
import { SeasonTheme } from '../../theme/seasons';
import { speakEnglish } from '../../utils/speech';
import { useAppStore } from '../../store/useAppStore';

interface Props {
  episode: Episode;
  theme: SeasonTheme;
  onComplete: () => void;
}

export const WordCardsGame: React.FC<Props> = ({ episode, theme, onComplete }) => {
  const { addXp, markStepDone } = useAppStore();
  const [phase, setPhase] = useState<'learn' | 'quiz' | 'done'>('learn');
  const [idx, setIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);

  // Quiz state
  const [quizIdx, setQuizIdx] = useState(0);
  const [selectedMeaning, setSelectedMeaning] = useState<string | null>(null);
  const [combo, setCombo] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);

  const words = episode.words;
  const current = words[idx];
  const quizWord = words[quizIdx];

  const quizOptions = useMemo(() => {
    if (!quizWord) return [];
    const others = words
      .filter((w) => w.id !== quizWord.id)
      .sort(() => Math.random() - 0.5)
      .slice(0, 3);
    return [quizWord, ...others].sort(() => Math.random() - 0.5);
  }, [quizIdx, words]);

  if (words.length === 0) {
    return (
      <div className="text-center py-8 text-sm" style={{ color: theme.muted }}>
        本集暂无词块数据，请直接进入下一关。
      </div>
    );
  }

  const handleNextCard = () => {
    setFlipped(false);
    if (idx + 1 < words.length) {
      setIdx(idx + 1);
    } else {
      setPhase('quiz');
      setQuizIdx(0);
    }
  };

  const handleAnswer = (meaning: string) => {
    if (selectedMeaning) return;
    setSelectedMeaning(meaning);
    const ok = meaning === quizWord.meaning;
    if (ok) {
      setCombo((c) => c + 1);
      setCorrectCount((c) => c + 1);
      addXp(15);
    } else {
      setCombo(0);
    }
  };

  const handleNextQuiz = () => {
    setSelectedMeaning(null);
    if (quizIdx + 1 < words.length) {
      setQuizIdx(quizIdx + 1);
    } else {
      markStepDone(episode.id, 'wordsDone');
      addXp(40);
      setPhase('done');
    }
  };

  if (phase === 'done') {
    return (
      <div className="text-center py-8 space-y-4 animate-pop-in">
        <div className="text-5xl">🎉</div>
        <h3 className="text-xl font-bold" style={{ color: theme.text }}>
          词块闪电战通关！
        </h3>
        <p className="text-sm" style={{ color: theme.muted }}>
          本轮掌握了 <strong>{words.length}</strong> 个高频口语词块，快测答对{' '}
          <strong>
            {correctCount}/{words.length}
          </strong>{' '}
          题（+40 XP）
        </p>
        <button
          onClick={onComplete}
          className="px-6 py-3 rounded-2xl text-sm font-bold text-white shadow-lg cursor-pointer inline-flex items-center gap-2 hover:opacity-95 transition"
          style={{ background: theme.primaryGradient }}
        >
          进入 Step 2：尚雯婕盲听拆弹 <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    );
  }

  if (phase === 'learn') {
    return (
      <div className="space-y-5 animate-pop-in">
        <div className="flex items-center justify-between text-xs" style={{ color: theme.muted }}>
          <span>Step 1 · 意群词块闪卡（点击翻转）</span>
          <span className="font-semibold" style={{ color: theme.text }}>
            {idx + 1} / {words.length}
          </span>
        </div>

        {/* Progress Bar */}
        <div className="w-full h-1.5 rounded-full overflow-hidden" style={{ background: theme.accentSoft }}>
          <div
            className="h-full rounded-full transition-all duration-300"
            style={{
              width: `${((idx + 1) / words.length) * 100}%`,
              background: theme.primaryGradient,
            }}
          />
        </div>

        {/* Interactive Flashcard */}
        <div
          onClick={() => setFlipped((f) => !f)}
          className="glass-panel rounded-3xl p-6 sm:p-8 min-h-[250px] flex flex-col justify-between cursor-pointer transition hover:scale-[1.005]"
          style={{
            background: theme.glassBgStrong,
            border: `1.5px solid ${theme.glassBorder}`,
          }}
        >
          <div className="flex items-center justify-between">
            <span
              className="text-xs font-semibold px-3 py-1 rounded-full"
              style={{ background: theme.accentSoft, color: theme.accentText }}
            >
              {flipped ? '释义与原句语境' : '地道口语词块'}
            </span>
            <button
              onClick={(e) => {
                e.stopPropagation();
                speakEnglish(flipped ? current.exampleEn : current.phrase, 0.95);
              }}
              className="p-2.5 rounded-full cursor-pointer transition hover:scale-105"
              style={{ background: theme.accentSoft, color: theme.accentText }}
              title="播放澳式发音"
            >
              <Volume2 className="w-4 h-4" />
            </button>
          </div>

          {!flipped ? (
            <div className="text-center my-6 space-y-2">
              <div className="text-2xl sm:text-3xl font-extrabold tracking-tight" style={{ color: theme.text }}>
                {current.phrase}
              </div>
              <div className="text-sm font-mono" style={{ color: theme.muted }}>
                {current.phonetic}
              </div>
              <div className="pt-4 text-xs inline-flex items-center gap-1.5" style={{ color: theme.accentText }}>
                <RotateCw className="w-3.5 h-3.5" /> 点击卡片查看中文释义和实用场景
              </div>
            </div>
          ) : (
            <div className="my-4 space-y-3 text-left">
              <div className="text-xl font-bold" style={{ color: theme.accentText }}>
                {current.meaning}
              </div>
              <div
                className="p-3.5 rounded-2xl space-y-1"
                style={{ background: theme.accentSoft }}
              >
                <div className="text-sm font-semibold leading-relaxed" style={{ color: theme.text }}>
                  “{current.exampleEn}”
                </div>
                <div className="text-xs" style={{ color: theme.muted }}>
                  {current.exampleZh}
                </div>
              </div>
              <div className="text-xs flex items-start gap-1.5" style={{ color: theme.muted }}>
                <Sparkles className="w-4 h-4 shrink-0 mt-0.5" style={{ color: theme.primarySolid }} />
                <span>{current.tip}</span>
              </div>
            </div>
          )}

          <div className="flex items-center justify-between pt-2 text-xs" style={{ color: theme.muted }}>
            <span>记词块不记孤立单词</span>
            <span>点击任意处翻面</span>
          </div>
        </div>

        {/* Footer Controls */}
        <div className="flex items-center justify-between gap-3">
          <button
            onClick={() => speakEnglish(current.phrase, 0.9)}
            className="px-4 py-2.5 rounded-2xl text-xs sm:text-sm font-semibold cursor-pointer inline-flex items-center gap-2"
            style={{ background: theme.chipBg, color: theme.text, border: `1px solid ${theme.glassBorder}` }}
          >
            <Volume2 className="w-4 h-4" /> 听发音
          </button>
          <button
            onClick={handleNextCard}
            className="px-6 py-2.5 rounded-2xl text-xs sm:text-sm font-bold text-white shadow-md cursor-pointer inline-flex items-center gap-2 hover:opacity-95 transition"
            style={{ background: theme.primaryGradient }}
          >
            {idx + 1 < words.length ? '下一个词块' : '开始词块快测'} <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    );
  }

  // Quiz Phase
  return (
    <div className="space-y-5 animate-pop-in">
      <div className="flex items-center justify-between text-xs">
        <span style={{ color: theme.muted }}>
          词块快测 {quizIdx + 1} / {words.length}
        </span>
        {combo > 1 && (
          <span
            className="px-2.5 py-0.5 rounded-full font-bold"
            style={{ background: theme.accentSoft, color: theme.accentText }}
          >
            🔥 {combo} 连击！
          </span>
        )}
      </div>

      <div
        className="rounded-3xl p-6 text-center space-y-3"
        style={{ background: theme.glassBgStrong, border: `1px solid ${theme.glassBorder}` }}
      >
        <div className="text-xs" style={{ color: theme.muted }}>
          选出下面这个地道表达最贴切的含义：
        </div>
        <div className="text-2xl font-extrabold" style={{ color: theme.text }}>
          {quizWord.phrase}
        </div>
        <button
          onClick={() => speakEnglish(quizWord.phrase, 0.95)}
          className="px-3 py-1.5 rounded-full text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
          style={{ background: theme.accentSoft, color: theme.accentText }}
        >
          <Volume2 className="w-3.5 h-3.5" /> 听读音
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {quizOptions.map((opt) => {
          const isPicked = selectedMeaning === opt.meaning;
          const isCorrect = opt.meaning === quizWord.meaning;
          let borderColor = theme.glassBorder;
          let bg = theme.chipBg;

          if (selectedMeaning) {
            if (isCorrect) {
              borderColor = '#10B981';
              bg = 'rgba(16, 185, 129, 0.16)';
            } else if (isPicked) {
              borderColor = '#EF4444';
              bg = 'rgba(239, 68, 68, 0.16)';
            }
          }

          return (
            <button
              key={opt.id}
              onClick={() => handleAnswer(opt.meaning)}
              disabled={Boolean(selectedMeaning)}
              className="p-4 rounded-2xl text-left text-sm font-semibold transition cursor-pointer flex items-center justify-between gap-2"
              style={{
                background: bg,
                border: `1.5px solid ${borderColor}`,
                color: theme.text,
              }}
            >
              <span>{opt.meaning}</span>
              {selectedMeaning && isCorrect && (
                <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
              )}
            </button>
          );
        })}
      </div>

      {selectedMeaning && (
        <div className="flex items-center justify-between pt-2 animate-pop-in">
          <div className="text-xs" style={{ color: theme.muted }}>
            例句：{quizWord.exampleEn}
          </div>
          <button
            onClick={handleNextQuiz}
            className="px-5 py-2.5 rounded-2xl text-xs sm:text-sm font-bold text-white cursor-pointer shrink-0"
            style={{ background: theme.primaryGradient }}
          >
            {quizIdx + 1 < words.length ? '下一题 →' : '完成词块战 →'}
          </button>
        </div>
      )}
    </div>
  );
};
