import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Mic,
  Square,
  Play,
  Trophy,
  Zap,
  CheckCircle2,
  Shuffle,
  Timer,
  Volume2,
  Award,
} from 'lucide-react';
import { Episode } from '../types';
import { SeasonTheme } from '../theme/seasons';
import {
  createSpeechRecognizer,
  isSpeechRecognitionSupported,
  normalizeWords,
  speakEnglish,
} from '../utils/speech';
import { useAppStore, getEpisodeCompletion } from '../store/useAppStore';

interface Props {
  episodes: Episode[];
  theme: SeasonTheme;
}

const IMPROMPTU_TOPICS = [
  {
    title: '向外国朋友安利你最爱的家乡早餐',
    prompt: 'Describe your dream hometown breakfast: what it tastes like, its texture, how much it costs, and why it hits the spot.',
    hintChunks: ['hit the spot', 'crispy on the outside', 'fresh out of the oven', 'what a steal'],
  },
  {
    title: '聊一次让你“彻底真香/打破偏见”的旅行或美食',
    prompt: 'Talk about a city or dish you underestimated at first, but it totally won you over and exceeded your expectations.',
    hintChunks: ['blown away', 'win me over', 'underrated gem', 'exceed expectations', 'sleep on'],
  },
  {
    title: '教老外吃一道地道中国菜（如火锅或过桥米线）',
    prompt: 'Walk a foreign friend step-by-step through how to eat hotpot or crossing-the-bridge noodles properly.',
    hintChunks: ['first off', 'piping hot', 'toss it in', 'soak up', 'the real deal'],
  },
  {
    title: '挑战用有限预算过精彩的一天',
    prompt: 'Explain how you would plan three proper meals on a tight budget in your city and get great bang for your buck.',
    hintChunks: ['on a tight budget', 'a proper meal', 'bang for your buck', 'what a steal'],
  },
  {
    title: '回忆一次累到腿软但超值得的挑战经历',
    prompt: 'Share a tough physical or personal challenge where you felt exhausted, pushed through, and felt it was worth every step.',
    hintChunks: ['pull an all-nighter', 'catch my breath', 'push through', 'worth every single step'],
  },
];

const RAPID_QUESTIONS = [
  {
    scene: '餐厅点单突发状况',
    en: "Sorry, we just sold out of the spicy noodles! Would you like to switch to something else?",
    zh: '抱歉，麻辣面刚刚卖完了！你想换成别的吗？',
    sample: "No worries! What's your most popular dish? I'd love something packed with flavor.",
  },
  {
    scene: '外国朋友问吃辣程度',
    en: "Whoa, is this chili oil super hot? I'm not sure if I can survive it!",
    zh: '哇，这个辣椒油超级辣吗？我不确定我扛不扛得住！',
    sample: "Honestly, start with just one tiny drop—the spice kicks in pretty fast!",
  },
  {
    scene: '街边买单聊性价比',
    en: "Wait, all these side dishes are free? Is this place always this generous?",
    zh: '等等，这些小菜全免费？这家店一直这么大方吗？',
    sample: "Yes, they're all on the house! You'll definitely never leave hungry here.",
  },
  {
    scene: '被问周末推荐去哪玩',
    en: "I only have one weekend left in China. Any underrated food city you'd recommend?",
    zh: '我在中国只剩一个周末了，有推荐什么被低估的美食城市吗？',
    sample: "Don't sleep on Yunnan or Shandong! They're total underrated gems and will blow you away.",
  },
];

export const FluencyLab: React.FC<Props> = ({ episodes, theme }) => {
  const { progress, fluencyRecords, addFluencyRecord, addXp } = useAppStore();
  const [tab, setTab] = useState<'impromptu' | 'rapid' | 'checklist'>('impromptu');

  // Impromptu 60s State
  const [topicIdx, setTopicIdx] = useState(0);
  const [running60, setRunning60] = useState(false);
  const [secLeft, setSecLeft] = useState(60);
  const [transcript, setTranscript] = useState('');
  const [manualText, setManualText] = useState('');
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [latestScore, setLatestScore] = useState<{
    wordCount: number;
    wpm: number;
    chunksUsed: string[];
    level: string;
  } | null>(null);

  // Rapid 3s State
  const [rapidIdx, setRapidIdx] = useState(0);
  const [rapidCountdown, setRapidCountdown] = useState<number | null>(null);
  const [rapidSpoken, setRapidSpoken] = useState('');
  const [showRapidSample, setShowRapidSample] = useState(false);

  // Real-world blind test checklist
  const [blindChecks, setBlindChecks] = useState<Record<string, boolean>>({});

  const timerRef = useRef<number | null>(null);
  const startRef = useRef<number>(0);
  const recRef = useRef<any>(null);
  const mrRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (audioUrl) URL.revokeObjectURL(audioUrl);
    };
  }, [audioUrl]);

  // Aggregate all learned phrases for automatic chunk detection
  const allPhrases = useMemo(
    () => episodes.flatMap((ep) => ep.words.map((w) => w.phrase.toLowerCase())),
    [episodes]
  );

  // Compute overall Fluency Metrics
  const completedEpisodes = episodes.filter(
    (ep) => getEpisodeCompletion(progress[ep.id]) === 100
  ).length;
  const bestShadowWpm = Math.max(
    0,
    ...Object.values(progress).map((p) => p.bestWpm || 0)
  );
  const bestImpromptuWords = Math.max(
    0,
    ...fluencyRecords
      .filter((r) => r.mode === 'impromptu60')
      .map((r) => r.wordCount)
  );

  const fluencyRank =
    completedEpisodes >= 8 && bestImpromptuWords >= 100 && bestShadowWpm >= 120
      ? 'B2 · 日常流利达标 🏆'
      : completedEpisodes >= 4 || bestImpromptuWords >= 65
      ? 'B1+ · 日常顺畅进阶 🚀'
      : completedEpisodes >= 1 || bestImpromptuWords >= 30
      ? 'A2+ · 破冰开口中 🌱'
      : '新手启航 · 开始啃第 1 集 ✨';

  const topic = IMPROMPTU_TOPICS[topicIdx];

  const finishImpromptu = (finalTranscript?: string) => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    try {
      recRef.current?.stop();
    } catch {}
    try {
      if (mrRef.current && mrRef.current.state !== 'inactive') {
        mrRef.current.stop();
      }
    } catch {}
    setRunning60(false);

    const text = (finalTranscript ?? (transcript || manualText)).trim();
    const elapsedSec = Math.max(5, Math.round((Date.now() - startRef.current) / 1000));
    const words = normalizeWords(text);
    const wordCount = words.length;
    const wpm = Math.round((wordCount / elapsedSec) * 60);
    const lower = text.toLowerCase();
    const used = Array.from(
      new Set(allPhrases.filter((ph) => ph.length > 4 && lower.includes(ph)))
    );

    const level =
      wordCount >= 100 && wpm >= 115
        ? '流利达标（B2 级脱稿输出！）'
        : wordCount >= 60
        ? '沟通顺畅（B1+ 级，继续提速！）'
        : '成功破冰（建议多串联学过的词块继续拉长输出）';

    setLatestScore({ wordCount, wpm, chunksUsed: used, level });
    if (wordCount > 0) {
      addFluencyRecord({
        id: `rec-${Date.now()}`,
        date: new Date().toLocaleDateString(),
        mode: 'impromptu60',
        topic: topic.title,
        wpm,
        wordCount,
        chunksUsed: used,
        transcript: text,
        score: Math.min(100, Math.round((wordCount / 110) * 70 + used.length * 10)),
      });
      addXp(60);
    }
  };

  const startImpromptu = async () => {
    setLatestScore(null);
    setTranscript('');
    setManualText('');
    setSecLeft(60);
    if (audioUrl) {
      URL.revokeObjectURL(audioUrl);
      setAudioUrl(null);
    }

    startRef.current = Date.now();
    setRunning60(true);

    timerRef.current = window.setInterval(() => {
      setSecLeft((s) => {
        if (s <= 1) {
          finishImpromptu();
          return 0;
        }
        return s - 1;
      });
    }, 1000);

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
          setAudioUrl(URL.createObjectURL(blob));
          stream.getTracks().forEach((t) => t.stop());
        };
        mrRef.current = mr;
        mr.start();
      }
    } catch {}

    if (isSpeechRecognitionSupported()) {
      const rec = createSpeechRecognizer(true);
      if (rec) {
        recRef.current = rec;
        rec.onresult = (ev: any) => {
          let all = '';
          for (let i = 0; i < ev.results.length; i++) {
            all += ev.results[i][0].transcript + ' ';
          }
          setTranscript(all.trim());
        };
        rec.onerror = () => {};
        try {
          rec.start();
        } catch {}
      }
    }
  };

  const startRapidChallenge = () => {
    const q = RAPID_QUESTIONS[rapidIdx];
    setShowRapidSample(false);
    setRapidSpoken('');
    setRapidCountdown(null);

    speakEnglish(q.en, 1.0, () => {
      // Immediately start 3-second response countdown!
      setRapidCountdown(3);
      let left = 3;
      const t = window.setInterval(() => {
        left -= 1;
        setRapidCountdown(left);
        if (left <= 0) {
          clearInterval(t);
        }
      }, 1000);

      if (isSpeechRecognitionSupported()) {
        const rec = createSpeechRecognizer(false);
        if (rec) {
          rec.onresult = (ev: any) => {
            const text = ev.results?.[0]?.[0]?.transcript || '';
            setRapidSpoken(text);
            if (ev.results?.[0]?.isFinal) {
              addXp(25);
            }
          };
          try {
            rec.start();
          } catch {}
        }
      }
    });
  };

  return (
    <div className="space-y-5 animate-pop-in">
      {/* Dashboard Metrics */}
      <div
        className="glass-panel rounded-3xl p-5 sm:p-6 space-y-4"
        style={{ background: theme.glassBg, border: `1px solid ${theme.glassBorder}` }}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Trophy className="w-5 h-5" style={{ color: theme.primarySolid }} />
              <h2 className="text-lg sm:text-xl font-extrabold" style={{ color: theme.text }}>
                流利度验收中心（Fluency Lab）
              </h2>
            </div>
            <p className="text-xs sm:text-sm mt-1" style={{ color: theme.muted }}>
              不靠感觉，用「语速 WPM + 60 秒脱稿词数 + 3 秒接话反应 + 站外盲测」4 项硬标准验证你是否达到日常流利。
            </p>
          </div>
          <span
            className="px-4 py-2 rounded-2xl text-xs sm:text-sm font-extrabold"
            style={{ background: theme.accentSoft, color: theme.accentText }}
          >
            当前评级：{fluencyRank}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="p-3.5 rounded-2xl" style={{ background: theme.glassBgStrong }}>
            <div className="text-xs" style={{ color: theme.muted }}>十篇法则通关</div>
            <div className="text-xl font-extrabold mt-1" style={{ color: theme.text }}>
              {completedEpisodes} / {episodes.length} 集
            </div>
          </div>
          <div className="p-3.5 rounded-2xl" style={{ background: theme.glassBgStrong }}>
            <div className="text-xs" style={{ color: theme.muted }}>同速最高语速</div>
            <div className="text-xl font-extrabold mt-1" style={{ color: theme.accentText }}>
              {bestShadowWpm} <span className="text-xs font-normal">WPM (达标 120+)</span>
            </div>
          </div>
          <div className="p-3.5 rounded-2xl" style={{ background: theme.glassBgStrong }}>
            <div className="text-xs" style={{ color: theme.muted }}>60 秒脱稿最高</div>
            <div className="text-xl font-extrabold mt-1" style={{ color: theme.text }}>
              {bestImpromptuWords} <span className="text-xs font-normal">词 (达标 100+)</span>
            </div>
          </div>
          <div className="p-3.5 rounded-2xl" style={{ background: theme.glassBgStrong }}>
            <div className="text-xs" style={{ color: theme.muted }}>已完成验收次数</div>
            <div className="text-xl font-extrabold mt-1" style={{ color: theme.text }}>
              {fluencyRecords.length} 次
            </div>
          </div>
        </div>

        {/* Sub-mode tabs */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
          <button
            onClick={() => setTab('impromptu')}
            className="py-2.5 px-3 rounded-2xl text-xs sm:text-sm font-bold cursor-pointer inline-flex items-center justify-center gap-1.5"
            style={{
              background: tab === 'impromptu' ? theme.primaryGradient : theme.chipBg,
              color: tab === 'impromptu' ? '#fff' : theme.text,
            }}
          >
            <Timer className="w-4 h-4" /> ① 60 秒脱稿即兴考
          </button>
          <button
            onClick={() => setTab('rapid')}
            className="py-2.5 px-3 rounded-2xl text-xs sm:text-sm font-bold cursor-pointer inline-flex items-center justify-center gap-1.5"
            style={{
              background: tab === 'rapid' ? theme.primaryGradient : theme.chipBg,
              color: tab === 'rapid' ? '#fff' : theme.text,
            }}
          >
            <Zap className="w-4 h-4" /> ② 3 秒突发抢答考
          </button>
          <button
            onClick={() => setTab('checklist')}
            className="py-2.5 px-3 rounded-2xl text-xs sm:text-sm font-bold cursor-pointer inline-flex items-center justify-center gap-1.5"
            style={{
              background: tab === 'checklist' ? theme.primaryGradient : theme.chipBg,
              color: tab === 'checklist' ? '#fff' : theme.text,
            }}
          >
            <Award className="w-4 h-4" /> ③ 真实世界终极盲测
          </button>
        </div>
      </div>

      {/* Tab 1: 60s Impromptu Speaking */}
      {tab === 'impromptu' && (
        <div
          className="glass-panel rounded-3xl p-5 sm:p-6 space-y-4 animate-pop-in"
          style={{ background: theme.glassBg, border: `1px solid ${theme.glassBorder}` }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold px-3 py-1 rounded-full" style={{ background: theme.accentSoft, color: theme.accentText }}>
              脱稿流利度验收：目标 60 秒 ≥ 100 词
            </span>
            <button
              onClick={() => setTopicIdx((i) => (i + 1) % IMPROMPTU_TOPICS.length)}
              disabled={running60}
              className="px-3 py-1.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
              style={{ background: theme.chipBg, color: theme.text }}
            >
              <Shuffle className="w-3.5 h-3.5" /> 换一个生活题目
            </button>
          </div>

          <div className="p-5 rounded-2xl space-y-2" style={{ background: theme.glassBgStrong }}>
            <h3 className="text-base sm:text-lg font-extrabold" style={{ color: theme.text }}>
              🎯 {topic.title}
            </h3>
            <p className="text-xs sm:text-sm" style={{ color: theme.muted }}>
              {topic.prompt}
            </p>
            <div className="flex flex-wrap items-center gap-1.5 pt-2">
              <span className="text-xs" style={{ color: theme.muted }}>可尝试自然用出：</span>
              {topic.hintChunks.map((ch) => (
                <span
                  key={ch}
                  className="px-2 py-0.5 rounded-lg text-xs font-semibold"
                  style={{ background: theme.accentSoft, color: theme.accentText }}
                >
                  {ch}
                </span>
              ))}
            </div>
          </div>

          {/* Timer & Action */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="text-3xl font-black font-mono tabular-nums" style={{ color: secLeft <= 10 ? '#EF4444' : theme.text }}>
              00:{String(secLeft).padStart(2, '0')}
            </div>

            {!running60 ? (
              <button
                onClick={startImpromptu}
                className="px-6 py-3 rounded-2xl text-sm font-bold text-white shadow-lg inline-flex items-center gap-2 cursor-pointer"
                style={{ background: theme.primaryGradient }}
              >
                <Mic className="w-4 h-4" /> 开始 60 秒脱稿挑战
              </button>
            ) : (
              <button
                onClick={() => finishImpromptu()}
                className="px-6 py-3 rounded-2xl text-sm font-bold text-white bg-rose-500 shadow-lg inline-flex items-center gap-2 cursor-pointer"
              >
                <Square className="w-4 h-4 fill-current" /> 提前结束并出分
              </button>
            )}
          </div>

          {/* Live Transcript or Manual Fallback */}
          <div className="p-4 rounded-2xl space-y-2" style={{ background: theme.glassBgStrong }}>
            <div className="text-xs font-semibold" style={{ color: theme.muted }}>
              {isSpeechRecognitionSupported()
                ? '🎙️ 实时语音转写（说英文会自动出现）：'
                : '当前浏览器不支持实时转写，你可以边录音边在下方补记关键词统计词数：'}
            </div>
            {isSpeechRecognitionSupported() ? (
              <div className="text-sm min-h-[54px] leading-relaxed" style={{ color: theme.text }}>
                {transcript || '点击「开始 60 秒脱稿挑战」后直接开口说英文...'}
              </div>
            ) : (
              <textarea
                value={manualText}
                onChange={(e) => setManualText(e.target.value)}
                rows={3}
                placeholder="可选：贴入你的口述内容以自动统计词数与词块命中..."
                className="w-full p-2 rounded-xl text-sm outline-none bg-transparent"
                style={{ color: theme.text }}
              />
            )}
          </div>

          {latestScore && (
            <div
              className="p-5 rounded-2xl space-y-3 animate-pop-in"
              style={{
                background: theme.glassBgStrong,
                border: `1.5px solid ${theme.primarySolid}`,
              }}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-base font-extrabold" style={{ color: theme.accentText }}>
                  🏅 验收结果：{latestScore.level}
                </div>
                {audioUrl && (
                  <button
                    onClick={() => new Audio(audioUrl).play()}
                    className="px-3.5 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                    style={{ background: theme.accentSoft, color: theme.accentText }}
                  >
                    <Play className="w-3.5 h-3.5" /> 回放我的 60 秒录音
                  </button>
                )}
              </div>
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="p-2.5 rounded-xl" style={{ background: theme.accentSoft }}>
                  <div className="text-xs" style={{ color: theme.muted }}>输出总词数</div>
                  <div className="text-lg font-extrabold" style={{ color: theme.text }}>{latestScore.wordCount} 词</div>
                </div>
                <div className="p-2.5 rounded-xl" style={{ background: theme.accentSoft }}>
                  <div className="text-xs" style={{ color: theme.muted }}>自然语速</div>
                  <div className="text-lg font-extrabold" style={{ color: theme.text }}>{latestScore.wpm} WPM</div>
                </div>
                <div className="p-2.5 rounded-xl" style={{ background: theme.accentSoft }}>
                  <div className="text-xs" style={{ color: theme.muted }}>主动命中词块</div>
                  <div className="text-lg font-extrabold" style={{ color: theme.accentText }}>{latestScore.chunksUsed.length} 个</div>
                </div>
              </div>
              {latestScore.chunksUsed.length > 0 && (
                <div className="text-xs" style={{ color: theme.successColor }}>
                  ✨ 你在脱稿中自然用出了：{latestScore.chunksUsed.join('、')}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Tab 2: 3s Rapid Response */}
      {tab === 'rapid' && (
        <div
          className="glass-panel rounded-3xl p-5 sm:p-6 space-y-4 animate-pop-in"
          style={{ background: theme.glassBg, border: `1px solid ${theme.glassBorder}` }}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold px-3 py-1 rounded-full" style={{ background: theme.accentSoft, color: theme.accentText }}>
              突发反应测试：听完问题 3 秒内必须开口接话！
            </span>
            <button
              onClick={() => {
                setRapidIdx((i) => (i + 1) % RAPID_QUESTIONS.length);
                setShowRapidSample(false);
                setRapidSpoken('');
                setRapidCountdown(null);
              }}
              className="px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer inline-flex items-center gap-1"
              style={{ background: theme.chipBg, color: theme.text }}
            >
              <Shuffle className="w-3.5 h-3.5" /> 下一道突发题
            </button>
          </div>

          <div className="p-5 rounded-2xl space-y-2" style={{ background: theme.glassBgStrong }}>
            <div className="text-xs font-bold" style={{ color: theme.accentText }}>
              ⚡ 场景：{RAPID_QUESTIONS[rapidIdx].scene}
            </div>
            <div className="text-base sm:text-lg font-bold" style={{ color: theme.text }}>
              “{RAPID_QUESTIONS[rapidIdx].en}”
            </div>
            <div className="text-xs" style={{ color: theme.muted }}>
              {RAPID_QUESTIONS[rapidIdx].zh}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={startRapidChallenge}
              className="px-6 py-3 rounded-2xl text-sm font-bold text-white shadow-lg inline-flex items-center gap-2 cursor-pointer"
              style={{ background: theme.primaryGradient }}
            >
              <Volume2 className="w-4 h-4" /> 播放提问并开启 3 秒抢答！
            </button>
            <button
              onClick={() => setShowRapidSample((s) => !s)}
              className="px-4 py-3 rounded-2xl text-xs font-semibold cursor-pointer"
              style={{ background: theme.chipBg, color: theme.text }}
            >
              {showRapidSample ? '隐藏参考接话' : '看地道参考接话'}
            </button>
          </div>

          {rapidCountdown !== null && (
            <div className="text-sm font-extrabold" style={{ color: rapidCountdown > 0 ? theme.accentText : theme.successColor }}>
              {rapidCountdown > 0
                ? `⏱️ 黄金反应倒计时：${rapidCountdown} 秒！立刻开口接话！`
                : '🎙️ 时间到！即使先说一句 "Well, honestly..." 也是极佳的母语缓冲策略！'}
            </div>
          )}

          {rapidSpoken && (
            <div className="p-3.5 rounded-2xl text-sm" style={{ background: theme.glassBgStrong, color: theme.text }}>
              你的即时回应：“{rapidSpoken}”
            </div>
          )}

          {showRapidSample && (
            <div className="p-4 rounded-2xl text-xs sm:text-sm" style={{ background: theme.accentSoft, color: theme.text }}>
              <strong>地道示范接话：</strong>“{RAPID_QUESTIONS[rapidIdx].sample}”
            </div>
          )}
        </div>
      )}

      {/* Tab 3: Real-World Blind Test Checklist */}
      {tab === 'checklist' && (
        <div
          className="glass-panel rounded-3xl p-5 sm:p-6 space-y-3 animate-pop-in"
          style={{ background: theme.glassBg, border: `1px solid ${theme.glassBorder}` }}
        >
          <h3 className="text-base font-bold" style={{ color: theme.text }}>
            🌍 真实世界“流利毕业”终极盲测清单（满足 3 项即真正达标）
          </h3>
          {[
            {
              id: 'c1',
              title: '盲测 1：无字幕看 Amy 第 11 条陌生新视频',
              desc: '找一条你从未学过的新视频，全程关闭中英字幕，能听懂 80% 以上并口头复述大意。',
            },
            {
              id: 'c2',
              title: '盲测 2：10 分钟全英文语音 AI 实战聊天',
              desc: '用 Gemini Live / ChatGPT Voice 设定角色“澳洲美食博主来你城市旅游”，连续纯英聊满 10 分钟不切中文。',
            },
            {
              id: 'c3',
              title: '盲测 3：尚雯婕同速 10 篇全通关',
              desc: '网站内全部 10 集四步法均达 100%，且金牌盲背平均语速稳定在 120–150 WPM。',
            },
            {
              id: 'c4',
              title: '盲测 4：不再“先想中文再翻译”',
              desc: '在日常自言自语或点餐/介绍美食时，大脑能直接蹦出 blown away / on the house / hit the spot 等整块英文。',
            },
          ].map((item) => {
            const checked = Boolean(blindChecks[item.id]);
            return (
              <button
                key={item.id}
                onClick={() =>
                  setBlindChecks((prev) => ({ ...prev, [item.id]: !prev[item.id] }))
                }
                className="w-full p-4 rounded-2xl text-left flex items-start gap-3 cursor-pointer transition"
                style={{
                  background: checked ? 'rgba(16, 185, 129, 0.14)' : theme.glassBgStrong,
                  border: `1px solid ${checked ? '#10B981' : theme.glassBorder}`,
                }}
              >
                <CheckCircle2
                  className="w-5 h-5 shrink-0 mt-0.5"
                  style={{ color: checked ? '#10B981' : theme.muted }}
                />
                <div>
                  <div className="text-sm font-bold" style={{ color: theme.text }}>
                    {item.title}
                  </div>
                  <div className="text-xs mt-0.5" style={{ color: theme.muted }}>
                    {item.desc}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
