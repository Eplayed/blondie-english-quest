import React, { useMemo, useState } from 'react';
import {
  Map,
  Trophy,
  BookOpen,
  PlusCircle,
  Sparkles,
  Flame,
  Star,
  CheckCircle2,
  Play,
  Wand2,
} from 'lucide-react';
import { AppPage, Episode } from './types';
import {
  detectCurrentSeason,
  SEASON_ORDER,
  SEASON_THEMES,
} from './theme/seasons';
import { BUILTIN_EPISODES } from './data/episodes';
import { getEpisodeCompletion, useAppStore } from './store/useAppStore';
import { SeasonalCanvas } from './components/SeasonalCanvas';
import { EpisodeArena } from './components/EpisodeArena';
import { ImportStudio } from './components/ImportStudio';
import { FluencyLab } from './components/FluencyLab';
import { WrongNotebook } from './components/WrongNotebook';

export function App() {
  const {
    seasonMode,
    setSeasonMode,
    particlesEnabled,
    toggleParticles,
    xp,
    streakDays,
    progress,
    customEpisodes,
    wrongItems,
  } = useAppStore();

  const [page, setPage] = useState<AppPage>('home');
  const [activeEpisodeId, setActiveEpisodeId] = useState<string>('ep01');

  const autoSeason = detectCurrentSeason();
  const effectiveSeason = seasonMode === 'auto' ? autoSeason : seasonMode;
  const theme = SEASON_THEMES[effectiveSeason];
  const currentMonth = new Date().getMonth() + 1;

  const allEpisodes: Episode[] = useMemo(() => {
    return [...BUILTIN_EPISODES, ...customEpisodes].sort(
      (a, b) => a.order - b.order
    );
  }, [customEpisodes]);

  const activeEpisode =
    allEpisodes.find((e) => e.id === activeEpisodeId) ?? allEpisodes[0];

  const completedCount = allEpisodes.filter(
    (e) => getEpisodeCompletion(progress[e.id]) === 100
  ).length;

  const nextEpisodeToPlay =
    allEpisodes.find((e) => getEpisodeCompletion(progress[e.id]) < 100) ??
    allEpisodes[0];

  const openEpisode = (ep: Episode) => {
    setActiveEpisodeId(ep.id);
    setPage('episode');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div
      className="min-h-screen relative"
      style={{ background: theme.pageBg, color: theme.text }}
    >
      {/* Seasonal Floating Particles */}
      <SeasonalCanvas season={effectiveSeason} enabled={particlesEnabled} />

      <div className="relative z-10 max-w-6xl mx-auto px-4 py-4 sm:py-6 space-y-5">
        {/* Top Frosted Glass Navbar */}
        <header
          className="glass-panel rounded-3xl px-4 py-3.5 sm:px-5 flex flex-col lg:flex-row lg:items-center justify-between gap-3"
          style={{
            background: theme.glassBg,
            border: `1px solid ${theme.glassBorder}`,
          }}
        >
          {/* Brand */}
          <div className="flex items-center justify-between gap-3">
            <button
              onClick={() => setPage('home')}
              className="flex items-center gap-3 text-left cursor-pointer"
            >
              <div
                className="w-10 h-10 rounded-2xl flex items-center justify-center text-xl shadow-md animate-float-gentle shrink-0"
                style={{ background: theme.primaryGradient, color: '#fff' }}
              >
                {theme.icon}
              </div>
              <div>
                <div className="font-extrabold text-sm sm:text-base tracking-tight">
                  四季食光 · Spoken Flow
                </div>
                <div className="text-xs" style={{ color: theme.muted }}>
                  尚雯婕十篇啃料法 × Amy艾米饭
                </div>
              </div>
            </button>

            {/* Mobile XP Pill */}
            <div className="flex lg:hidden items-center gap-1.5 text-xs font-bold">
              <span
                className="px-2.5 py-1 rounded-full inline-flex items-center gap-1"
                style={{ background: theme.accentSoft, color: theme.accentText }}
              >
                <Flame className="w-3.5 h-3.5" /> {streakDays}天
              </span>
              <span
                className="px-2.5 py-1 rounded-full inline-flex items-center gap-1"
                style={{ background: theme.chipBg }}
              >
                <Star className="w-3.5 h-3.5 text-amber-400" /> {xp}
              </span>
            </div>
          </div>

          {/* Primary Navigation */}
          <nav className="flex items-center gap-1.5 overflow-x-auto pb-0.5 lg:pb-0">
            {[
              { id: 'home' as AppPage, label: '十集冒险', icon: Map },
              { id: 'fluency' as AppPage, label: '流利度验收', icon: Trophy },
              {
                id: 'notebook' as AppPage,
                label: `错题本${wrongItems.length ? ` (${wrongItems.length})` : ''}`,
                icon: BookOpen,
              },
              { id: 'import' as AppPage, label: '加新视频', icon: PlusCircle },
            ].map((nav) => {
              const Icon = nav.icon;
              const active =
                page === nav.id || (page === 'episode' && nav.id === 'home');
              return (
                <button
                  key={nav.id}
                  onClick={() => setPage(nav.id)}
                  className="px-3.5 py-2 rounded-2xl text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition"
                  style={{
                    background: active ? theme.primaryGradient : theme.chipBg,
                    color: active ? '#fff' : theme.text,
                  }}
                >
                  <Icon className="w-3.5 h-3.5" /> {nav.label}
                </button>
              );
            })}
          </nav>

          {/* Season Switcher + Desktop Stats */}
          <div className="flex flex-wrap items-center justify-between lg:justify-end gap-2">
            <div
              className="inline-flex items-center gap-1 p-1 rounded-2xl"
              style={{ background: theme.chipBg, border: `1px solid ${theme.glassBorder}` }}
              title="默认根据当前系统月份自动切换季节主题，也可手动体验四季氛围"
            >
              <button
                onClick={() => setSeasonMode('auto')}
                className="px-2 py-1 rounded-xl text-xs font-bold cursor-pointer transition"
                style={{
                  background: seasonMode === 'auto' ? theme.primarySolid : 'transparent',
                  color: seasonMode === 'auto' ? '#fff' : theme.muted,
                }}
              >
                自动
              </button>
              {SEASON_ORDER.map((sid) => {
                const s = SEASON_THEMES[sid];
                const active = seasonMode === sid;
                return (
                  <button
                    key={sid}
                    onClick={() => setSeasonMode(sid)}
                    className="w-7 h-7 rounded-xl text-sm flex items-center justify-center cursor-pointer transition"
                    style={{
                      background: active ? theme.primarySolid : 'transparent',
                    }}
                    title={s.name}
                  >
                    {s.icon}
                  </button>
                );
              })}
              <button
                onClick={toggleParticles}
                className="w-7 h-7 rounded-xl flex items-center justify-center cursor-pointer"
                style={{
                  color: particlesEnabled ? theme.accentText : theme.muted,
                }}
                title={particlesEnabled ? '关闭季节飘落粒子' : '开启季节飘落粒子'}
              >
                <Wand2 className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="hidden lg:flex items-center gap-1.5 text-xs font-bold">
              <span
                className="px-2.5 py-1.5 rounded-xl inline-flex items-center gap-1"
                style={{ background: theme.accentSoft, color: theme.accentText }}
              >
                <Flame className="w-3.5 h-3.5" /> {streakDays}天
              </span>
              <span
                className="px-2.5 py-1.5 rounded-xl inline-flex items-center gap-1"
                style={{ background: theme.chipBg }}
              >
                <Star className="w-3.5 h-3.5 text-amber-400" /> {xp} XP
              </span>
            </div>
          </div>
        </header>

        {/* Main Page Content */}
        <main>
          {page === 'home' && (
            <div className="space-y-5 animate-pop-in">
              {/* Seasonal Hero Banner */}
              <section
                className="glass-panel rounded-3xl p-5 sm:p-7 flex flex-col md:flex-row items-start md:items-center justify-between gap-5"
                style={{
                  background: theme.glassBg,
                  border: `1px solid ${theme.glassBorder}`,
                }}
              >
                <div className="space-y-2.5 max-w-2xl">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className="text-xs font-bold px-3 py-1 rounded-full inline-flex items-center gap-1.5"
                      style={{ background: theme.accentSoft, color: theme.accentText }}
                    >
                      {theme.icon} {theme.name}
                      {seasonMode === 'auto' ? `（当前 ${currentMonth} 月自动切换）` : '（手动预览）'}
                    </span>
                    <span className="text-xs" style={{ color: theme.muted }}>
                      {theme.foodTag}
                    </span>
                  </div>

                  <h1 className="text-xl sm:text-2xl font-extrabold leading-snug">
                    {theme.greeting}
                  </h1>
                  <p className="text-xs sm:text-sm leading-relaxed" style={{ color: theme.muted }}>
                    通过 <strong>Amy艾米饭（Blondie in China）</strong> 精选生活美食 Vlog，用「词块闪卡 → 盲听拆弹 → 情景 RPG → 同速影子跟读」啃透 10 集，像母语者一样自然开口！
                  </p>

                  {/* Ten-Episode Mastery Bar */}
                  <div className="pt-1 max-w-md space-y-1">
                    <div className="flex justify-between text-xs font-semibold">
                      <span style={{ color: theme.muted }}>十篇法则总进度</span>
                      <span style={{ color: theme.accentText }}>
                        已啃透 {completedCount} / {allEpisodes.length} 集
                      </span>
                    </div>
                    <div
                      className="w-full h-2 rounded-full overflow-hidden"
                      style={{ background: theme.accentSoft }}
                    >
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${Math.max(
                            4,
                            Math.round((completedCount / allEpisodes.length) * 100)
                          )}%`,
                          background: theme.primaryGradient,
                        }}
                      />
                    </div>
                  </div>
                </div>

                {nextEpisodeToPlay && (
                  <button
                    onClick={() => openEpisode(nextEpisodeToPlay)}
                    className="px-6 py-3.5 rounded-2xl text-sm font-extrabold text-white shadow-xl inline-flex items-center gap-2 cursor-pointer shrink-0 hover:scale-[1.02] transition"
                    style={{ background: theme.primaryGradient }}
                  >
                    <Play className="w-4 h-4 fill-current" />
                    开始啃 Lv.{nextEpisodeToPlay.order} {nextEpisodeToPlay.city}
                  </button>
                )}
              </section>

              {/* Episodes Grid */}
              <section className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                  <h2 className="text-base font-extrabold flex items-center gap-2">
                    <Sparkles className="w-4 h-4" style={{ color: theme.primarySolid }} />
                    十集口语绘本冒险（点击任意卡片开玩）
                  </h2>
                  <button
                    onClick={() => setPage('import')}
                    className="text-xs font-bold inline-flex items-center gap-1 cursor-pointer hover:underline"
                    style={{ color: theme.accentText }}
                  >
                    <PlusCircle className="w-3.5 h-3.5" /> 想学更多视频？一键添加新关卡
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
                  {allEpisodes.map((ep) => {
                    const p = progress[ep.id];
                    const pct = getEpisodeCompletion(p);
                    return (
                      <button
                        key={ep.id}
                        onClick={() => openEpisode(ep)}
                        className="glass-panel rounded-3xl p-4 text-left flex flex-col justify-between gap-3 cursor-pointer transition hover:scale-[1.02] hover:shadow-lg"
                        style={{
                          background: theme.glassBg,
                          color: theme.text,
                          border: `1.5px solid ${
                            pct === 100 ? theme.successColor : theme.glassBorder
                          }`,
                        }}
                      >
                        <div className="space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="text-2xl">{ep.badgeIcon}</span>
                            <span
                              className="text-xs font-bold px-2.5 py-0.5 rounded-full inline-flex items-center gap-1"
                              style={{
                                background:
                                  pct === 100
                                    ? 'rgba(16, 185, 129, 0.18)'
                                    : theme.accentSoft,
                                color:
                                  pct === 100
                                    ? theme.successColor
                                    : theme.accentText,
                              }}
                            >
                              {pct === 100 && <CheckCircle2 className="w-3 h-3" />}
                              {pct === 100 ? '已啃透' : `Lv.${ep.order}`}
                            </span>
                          </div>

                          <div>
                            <div className="text-sm font-extrabold leading-snug">
                              {ep.city}
                            </div>
                            <div
                              className="text-xs mt-1 line-clamp-2 leading-relaxed"
                              style={{ color: theme.muted }}
                            >
                              {ep.videoTitle}
                            </div>
                          </div>
                        </div>

                        <div className="space-y-2 pt-1">
                          <div
                            className="text-xs truncate"
                            style={{ color: theme.accentText }}
                          >
                            {ep.themeTag}
                          </div>

                          {/* 4-Step Mini Dots */}
                          <div className="flex items-center justify-between text-xs">
                            <div className="flex items-center gap-1">
                              {[
                                p?.wordsDone,
                                p?.dictationDone,
                                p?.rpgDone,
                                p?.shadowingDone,
                              ].map((ok, i) => (
                                <span
                                  key={i}
                                  className="w-2.5 h-2.5 rounded-full"
                                  style={{
                                    background: ok
                                      ? theme.successColor
                                      : theme.accentSoft,
                                  }}
                                  title={['词块', '盲听', 'RPG', '同速跟读'][i]}
                                />
                              ))}
                            </div>
                            <span className="font-bold" style={{ color: theme.muted }}>
                              {pct}%
                            </span>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Shang Wenjie Method Reminder Footer Card */}
              <section
                className="glass-panel rounded-3xl p-5 grid grid-cols-1 md:grid-cols-4 gap-3 text-xs"
                style={{
                  background: theme.glassBg,
                  border: `1px solid ${theme.glassBorder}`,
                }}
              >
                {[
                  { n: 'Step 1', t: '词块整进', d: '只背高实用度口语短语，拒绝孤立死记单词表。' },
                  { n: 'Step 2', t: '盲听听写', d: '不看原文先拼/写，彻底揪出连读与假听懂盲区。' },
                  { n: 'Step 3', t: '情景激活', d: '在点餐、砍价、旅行 RPG 里把句子真正说出来。' },
                  { n: 'Step 4', t: '同速复刻', d: '不纠结口音，追求 1.0x 原速脱口而出，跳过中译英。' },
                ].map((s) => (
                  <div
                    key={s.n}
                    className="p-3.5 rounded-2xl space-y-1"
                    style={{ background: theme.glassBgStrong }}
                  >
                    <div className="font-extrabold" style={{ color: theme.accentText }}>
                      {s.n} · {s.t}
                    </div>
                    <div style={{ color: theme.muted }}>{s.d}</div>
                  </div>
                ))}
              </section>
            </div>
          )}

          {page === 'episode' && activeEpisode && (
            <EpisodeArena
              episode={activeEpisode}
              theme={theme}
              onBack={() => setPage('home')}
            />
          )}

          {page === 'fluency' && (
            <FluencyLab episodes={allEpisodes} theme={theme} />
          )}

          {page === 'notebook' && <WrongNotebook theme={theme} />}

          {page === 'import' && (
            <ImportStudio
              theme={theme}
              nextOrder={allEpisodes.length + 1}
              onPlayEpisode={openEpisode}
            />
          )}
        </main>
      </div>
    </div>
  );
}

export default App;
