import React from 'react';
import { Volume2, CheckCircle2, Trash2, BookOpen } from 'lucide-react';
import { SeasonTheme } from '../theme/seasons';
import { useAppStore } from '../store/useAppStore';
import { speakEnglish } from '../utils/speech';

interface Props {
  theme: SeasonTheme;
}

export const WrongNotebook: React.FC<Props> = ({ theme }) => {
  const { wrongItems, markWrongReviewed, removeWrongItem, addXp } = useAppStore();

  return (
    <div className="space-y-4 animate-pop-in">
      <div
        className="glass-panel rounded-3xl p-5 sm:p-6"
        style={{ background: theme.glassBg, border: `1px solid ${theme.glassBorder}` }}
      >
        <div className="flex items-center gap-2">
          <BookOpen className="w-5 h-5" style={{ color: theme.primarySolid }} />
          <h2 className="text-lg font-extrabold" style={{ color: theme.text }}>
            错题回炉本（{wrongItems.length} 句待强化）
          </h2>
        </div>
        <p className="text-xs sm:text-sm mt-1" style={{ color: theme.muted }}>
          在盲听拆弹中收藏的连读难点句都会汇总在这里，按 1天 / 3天 / 7天 间隔复听并同速跟读 3 遍即可彻底攻克！
        </p>
      </div>

      {wrongItems.length === 0 ? (
        <div
          className="glass-panel rounded-3xl p-10 text-center space-y-2"
          style={{ background: theme.glassBg, border: `1px solid ${theme.glassBorder}` }}
        >
          <div className="text-4xl">✨</div>
          <div className="text-sm font-bold" style={{ color: theme.text }}>
            错题本还是空的！
          </div>
          <div className="text-xs" style={{ color: theme.muted }}>
            去「盲听拆弹」遇到听不出的连读句时，点击“收进错题本”就会自动收录到这里。
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {wrongItems.map((item) => (
            <div
              key={item.id}
              className="glass-panel rounded-3xl p-5 space-y-2.5"
              style={{ background: theme.glassBg, border: `1px solid ${theme.glassBorder}` }}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span
                  className="text-xs font-bold px-2.5 py-0.5 rounded-full"
                  style={{ background: theme.accentSoft, color: theme.accentText }}
                >
                  {item.episodeCity} · 已复习 {item.reviewCount} 次
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => speakEnglish(item.en, 0.9)}
                    className="px-3 py-1.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                    style={{ background: theme.chipBg, color: theme.text }}
                  >
                    <Volume2 className="w-3.5 h-3.5" /> 0.9x 慢听
                  </button>
                  <button
                    onClick={() => speakEnglish(item.en, 1.0)}
                    className="px-3 py-1.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                    style={{ background: theme.accentSoft, color: theme.accentText }}
                  >
                    <Volume2 className="w-3.5 h-3.5" /> 1.0x 原速
                  </button>
                </div>
              </div>

              <div className="text-base font-bold" style={{ color: theme.text }}>
                {item.en}
              </div>
              <div className="text-xs" style={{ color: theme.muted }}>
                {item.zh}
              </div>
              <div className="text-xs p-2.5 rounded-xl" style={{ background: theme.glassBgStrong, color: theme.muted }}>
                💡 连读提示：{item.tip}
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  onClick={() => {
                    markWrongReviewed(item.id);
                    addXp(10);
                  }}
                  className="px-3.5 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1 cursor-pointer text-white"
                  style={{ background: theme.primaryGradient }}
                >
                  <CheckCircle2 className="w-3.5 h-3.5" /> 复习打卡 (+10 XP)
                </button>
                <button
                  onClick={() => removeWrongItem(item.id)}
                  className="p-2 rounded-xl text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                  title="彻底攻克并移出"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
