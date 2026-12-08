import React, { useState } from 'react';
import { Volume2, Mic, CheckCircle2, Sparkles, ArrowRight, Heart } from 'lucide-react';
import { Episode, RpgOption } from '../../types';
import { SeasonTheme } from '../../theme/seasons';
import {
  computeWordAccuracy,
  createSpeechRecognizer,
  isSpeechRecognitionSupported,
  speakEnglish,
} from '../../utils/speech';
import { useAppStore } from '../../store/useAppStore';

interface Props {
  episode: Episode;
  theme: SeasonTheme;
  onComplete: () => void;
}

export const SceneRpgGame: React.FC<Props> = ({ episode, theme, onComplete }) => {
  const { addXp, markStepDone } = useAppStore();
  const [turnIdx, setTurnIdx] = useState(0);
  const [chosen, setChosen] = useState<RpgOption | null>(null);
  const [affinity, setAffinity] = useState(60);
  const [speakingBonus, setSpeakingBonus] = useState<string | null>(null);
  const [listening, setListening] = useState(false);
  const [done, setDone] = useState(false);

  const turns = episode.rpg;
  const turn = turns[turnIdx];

  if (!turn) {
    return (
      <div className="text-center py-8 space-y-4">
        <p className="text-sm" style={{ color: theme.muted }}>
          本集暂无情景对话，可直接进入同速影子跟读！
        </p>
        <button
          onClick={onComplete}
          className="px-5 py-2.5 rounded-2xl text-sm font-bold text-white cursor-pointer"
          style={{ background: theme.primaryGradient }}
        >
          进入 Step 4：同速影子跟读 →
        </button>
      </div>
    );
  }

  const handleChoose = (opt: RpgOption) => {
    if (chosen) return;
    setChosen(opt);
    speakEnglish(opt.textEn, 0.98);
    if (opt.isBest) {
      setAffinity((a) => Math.min(100, a + 20));
      addXp(30);
    } else {
      addXp(10);
    }
  };

  const handleSpeakChosen = () => {
    if (!chosen) return;
    if (!isSpeechRecognitionSupported()) {
      setSpeakingBonus('当前浏览器不支持实时语音识别，已为你大声跟读打卡 +10 XP！');
      addXp(10);
      return;
    }

    const rec = createSpeechRecognizer(false);
    if (!rec) return;
    setListening(true);
    setSpeakingBonus('正在聆听你的口语回应...');

    rec.onresult = (ev: any) => {
      const text = ev.results?.[0]?.[0]?.transcript || '';
      if (ev.results?.[0]?.isFinal) {
        const acc = computeWordAccuracy(chosen.textEn, text);
        setSpeakingBonus(`识别到：“${text}” · 表达匹配度 ${acc}%（口语实操 +15 XP！）`);
        addXp(15);
        setListening(false);
      }
    };
    rec.onerror = () => {
      setListening(false);
      setSpeakingBonus('未检测到麦克风声音，请检查浏览器麦克风权限或再试一次。');
    };
    rec.onend = () => setListening(false);
    rec.start();
  };

  const handleNext = () => {
    setChosen(null);
    setSpeakingBonus(null);
    if (turnIdx + 1 < turns.length) {
      setTurnIdx(turnIdx + 1);
    } else {
      markStepDone(episode.id, 'rpgDone');
      addXp(40);
      setDone(true);
    }
  };

  if (done) {
    return (
      <div className="text-center py-8 space-y-4 animate-pop-in">
        <div className="text-5xl">🎭</div>
        <h3 className="text-xl font-bold" style={{ color: theme.text }}>
          情景对话 RPG 完美通关！
        </h3>
        <p className="text-sm" style={{ color: theme.muted }}>
          NPC 好感度达到 <strong>{affinity}%</strong>，地道表达已成功激活（+40 XP）！
        </p>
        <button
          onClick={onComplete}
          className="px-6 py-3 rounded-2xl text-sm font-bold text-white shadow-lg cursor-pointer inline-flex items-center gap-2"
          style={{ background: theme.primaryGradient }}
        >
          挑战最终 Boss：尚雯婕同速影子跟读 <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4 animate-pop-in">
      <div className="flex items-center justify-between text-xs">
        <span style={{ color: theme.muted }}>
          Step 3 · 情景对话 RPG（幕 {turnIdx + 1} / {turns.length}）
        </span>
        <span
          className="px-2.5 py-1 rounded-full font-bold inline-flex items-center gap-1"
          style={{ background: theme.accentSoft, color: theme.accentText }}
        >
          <Heart className="w-3.5 h-3.5 fill-current" /> 聊天好感度 {affinity}%
        </span>
      </div>

      {/* Scene Background */}
      <div
        className="rounded-2xl px-4 py-2.5 text-xs font-medium"
        style={{ background: theme.accentSoft, color: theme.text }}
      >
        🎬 场景设定：{turn.sceneDesc}
      </div>

      {/* NPC Dialogue Bubble */}
      <div
        className="rounded-3xl p-5 flex items-start gap-3.5"
        style={{ background: theme.glassBgStrong, border: `1px solid ${theme.glassBorder}` }}
      >
        <div
          className="w-12 h-12 rounded-2xl flex items-center justify-center text-2xl shrink-0"
          style={{ background: theme.accentSoft }}
        >
          {turn.avatar}
        </div>
        <div className="flex-1 space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold" style={{ color: theme.accentText }}>
              {turn.speaker}
            </span>
            <button
              onClick={() => speakEnglish(turn.promptEn, 0.96)}
              className="px-2.5 py-1 rounded-full text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
              style={{ background: theme.accentSoft, color: theme.accentText }}
            >
              <Volume2 className="w-3.5 h-3.5" /> 听 TA 说
            </button>
          </div>
          <div className="text-base font-bold leading-snug" style={{ color: theme.text }}>
            “{turn.promptEn}”
          </div>
          <div className="text-xs" style={{ color: theme.muted }}>
            {turn.promptZh}
          </div>
        </div>
      </div>

      {/* Player Options */}
      <div className="space-y-2.5">
        <div className="text-xs font-semibold" style={{ color: theme.muted }}>
          轮到你接话了！选出最地道、最自然的英文回应：
        </div>
        {turn.options.map((opt, idx) => {
          const isPicked = chosen?.textEn === opt.textEn;
          let border = theme.glassBorder;
          let bg = theme.chipBg;
          if (chosen) {
            if (opt.isBest) {
              border = '#10B981';
              bg = 'rgba(16, 185, 129, 0.14)';
            } else if (isPicked) {
              border = '#F59E0B';
              bg = 'rgba(245, 158, 11, 0.14)';
            }
          }
          return (
            <button
              key={idx}
              onClick={() => handleChoose(opt)}
              disabled={Boolean(chosen)}
              className="w-full p-4 rounded-2xl text-left transition cursor-pointer hover:scale-[1.005]"
              style={{ background: bg, border: `1.5px solid ${border}` }}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="space-y-1">
                  <div className="text-sm font-bold" style={{ color: theme.text }}>
                    {opt.textEn}
                  </div>
                  <div className="text-xs" style={{ color: theme.muted }}>
                    {opt.textZh}
                  </div>
                </div>
                {chosen && opt.isBest && (
                  <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
                )}
              </div>
            </button>
          );
        })}
      </div>

      {/* Feedback & Voice Act-out Bonus */}
      {chosen && (
        <div
          className="rounded-2xl p-4 space-y-3 animate-pop-in"
          style={{ background: theme.glassBgStrong, border: `1px solid ${theme.glassBorder}` }}
        >
          <div className="text-xs sm:text-sm flex items-start gap-2" style={{ color: theme.text }}>
            <Sparkles className="w-4 h-4 shrink-0 mt-0.5" style={{ color: theme.primarySolid }} />
            <span>{chosen.feedback}</span>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t" style={{ borderColor: theme.glassBorder }}>
            <button
              onClick={handleSpeakChosen}
              disabled={listening}
              className="px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              style={{ background: theme.accentSoft, color: theme.accentText }}
            >
              <Mic className="w-3.5 h-3.5" />
              {listening ? '正在听你说...' : '🎙️ 趁热打铁大声念一遍 (+15 XP)'}
            </button>

            <button
              onClick={handleNext}
              className="px-5 py-2 rounded-2xl text-xs sm:text-sm font-bold text-white cursor-pointer inline-flex items-center gap-1.5"
              style={{ background: theme.primaryGradient }}
            >
              {turnIdx + 1 < turns.length ? '下一幕对话' : '完成 RPG 实战'} <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          {speakingBonus && (
            <div className="text-xs font-medium" style={{ color: theme.successColor }}>
              {speakingBonus}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
