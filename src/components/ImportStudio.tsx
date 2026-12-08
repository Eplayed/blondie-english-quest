import React, { useState } from 'react';
import {
  Copy,
  Check,
  PlusCircle,
  Trash2,
  Download,
  Upload,
  Sparkles,
  FileJson,
} from 'lucide-react';
import { Episode } from '../types';
import { SeasonTheme } from '../theme/seasons';
import { useAppStore } from '../store/useAppStore';

interface Props {
  theme: SeasonTheme;
  nextOrder: number;
  onPlayEpisode: (ep: Episode) => void;
}

const AI_PROMPT_TEMPLATE = `请帮我把下面这段英文视频字幕转换成《四季食光》口语游戏网站的标准关卡 JSON。
要求：
1. 提炼 5 个最适合日常生活口语的高频词块（words），附带音标、中文、例句和使用小贴士；
2. 提炼 4-5 句最值得用尚雯婕“盲听+同速跟读”啃透的核心句子（sentences），附带连读/弱读提示（liaisonTip）、大致秒数（startSec）和母语朗读秒数（durationSec）；
3. 设计 1-2 幕贴合视频主题的情景对话 RPG（rpg），每幕给 3 个选项（1 个最地道 isBest: true，2 个偏中式或一般）。
4. 严格输出纯 JSON，不要加多余解释，结构如下：
{
  "id": "ep11",
  "order": 11,
  "bvid": "填B站BV号如BV1xxxxxxxxx",
  "videoTitle": "视频标题",
  "publishDate": "日期",
  "duration": "15:00",
  "city": "城市·主题名",
  "badgeIcon": "🍜",
  "themeTag": "主题1 · 主题2",
  "summary": "一句话介绍本集口语收获",
  "words": [{ "id": "ep11-w1", "phrase": "...", "phonetic": "...", "meaning": "...", "exampleEn": "...", "exampleZh": "...", "tip": "..." }],
  "sentences": [{ "id": "ep11-s1", "en": "...", "zh": "...", "liaisonTip": "...", "startSec": 60, "durationSec": 3.5, "keywords": ["..."] }],
  "rpg": [{ "id": "ep11-r1", "sceneDesc": "...", "speaker": "Amy", "avatar": "👱‍♀️", "promptEn": "...", "promptZh": "...", "options": [{ "textEn": "...", "textZh": "...", "isBest": true, "feedback": "..." }] }]
}

以下是视频字幕内容：
【在这里粘贴字幕】`;

const SAMPLE_NEW_EPISODE = (order: number): Episode => ({
  id: `ep${order}`,
  order,
  bvid: 'BV1gb1rzeEFW',
  videoTitle: `自定义扩展第 ${order} 集：周末咖啡店点单与闲聊`,
  publishDate: '自定义',
  duration: '12:30',
  city: '上海·咖啡时光',
  badgeIcon: '☕',
  themeTag: '点咖啡 · 闲聊破冰 · 日常寒暄',
  summary: '通过咖啡馆真实点单与偶遇闲聊，练熟点单定制与自然开启日常对话的口语。',
  words: [
    {
      id: `ep${order}-w1`,
      phrase: 'oat milk latte',
      phonetic: '/oʊt mɪlk ˈlɑːteɪ/',
      meaning: '燕麦拿铁',
      exampleEn: 'Can I grab an iced oat milk latte with less ice?',
      exampleZh: '能给我来一杯少冰的冰燕麦拿铁吗？',
      tip: '点单用 Can I grab a... 比 I want a... 礼貌且地道十倍！',
    },
    {
      id: `ep${order}-w2`,
      phrase: 'for here or to go',
      phonetic: '/fɔːr hɪər ɔːr tuː ɡoʊ/',
      meaning: '堂食还是打包带走',
      exampleEn: 'Is that for here or to go? — To go, please!',
      exampleZh: '堂食还是带走？——打包带走，谢谢！',
      tip: '英澳地区也常说 have here or takeaway。',
    },
  ],
  sentences: [
    {
      id: `ep${order}-s1`,
      en: 'Hey, could I grab an iced oat milk latte to go, please?',
      zh: '嗨，麻烦给我来一杯冰燕麦拿铁打包带走好吗？',
      liaisonTip: "could_I 连读成 /kʊdaɪ/；grab_an 连读。",
      startSec: 30,
      durationSec: 3.3,
      keywords: ['grab an iced', 'to go'],
    },
    {
      id: `ep${order}-s2`,
      en: 'This cozy little coffee shop has the best vibe in the neighborhood.',
      zh: '这家温馨的小咖啡馆氛围简直是这片街区最棒的。',
      liaisonTip: 'vibe 是现代口语超高频词，意为“氛围、调调”。',
      startSec: 95,
      durationSec: 3.6,
      keywords: ['cozy', 'best vibe'],
    },
  ],
  rpg: [
    {
      id: `ep${order}-r1`,
      sceneDesc: "周末上午走进街角咖啡馆，咖啡师微笑着问你今天喝点什么。",
      speaker: 'Barista',
      avatar: '☕',
      promptEn: "Morning! What can I get started for you today?",
      promptZh: '早上好！今天想来点什么？',
      options: [
        {
          textEn: "Hey! Could I grab an iced oat milk latte to go, please?",
          textZh: '嗨！麻烦来一杯冰燕麦拿铁打包带走好吗？',
          isBest: true,
          feedback: '自然又礼貌！Could I grab... 瞬间像在海外生活多年的老手。',
        },
        {
          textEn: 'Give me one coffee with oat milk and take away.',
          textZh: '给我一杯燕麦奶咖啡然后带走。',
          isBest: false,
          feedback: 'Give me 语气偏生硬，换成 Could I grab / Could I have 会友好很多！',
        },
      ],
    },
  ],
});

export const ImportStudio: React.FC<Props> = ({ theme, nextOrder, onPlayEpisode }) => {
  const {
    customEpisodes,
    addCustomEpisode,
    removeCustomEpisode,
    exportBackup,
    importBackup,
  } = useAppStore();

  const [jsonInput, setJsonInput] = useState('');
  const [statusMsg, setStatusMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [copiedPrompt, setCopiedPrompt] = useState(false);

  const handleCopyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(AI_PROMPT_TEMPLATE);
      setCopiedPrompt(true);
      setTimeout(() => setCopiedPrompt(false), 2000);
    } catch {
      setStatusMsg({ ok: false, text: '复制失败，请手动选中下方 Prompt 复制。' });
    }
  };

  const handleFillSample = () => {
    setJsonInput(JSON.stringify(SAMPLE_NEW_EPISODE(nextOrder), null, 2));
    setStatusMsg({
      ok: true,
      text: '已填入一个完整示范关卡 JSON！你可以直接点「立即导入并游玩」体验无限扩充效果。',
    });
  };

  const handleImportEpisode = () => {
    try {
      const parsed = JSON.parse(jsonInput);
      if (
        !parsed ||
        !parsed.videoTitle ||
        !Array.isArray(parsed.words) ||
        !Array.isArray(parsed.sentences)
      ) {
        setStatusMsg({
          ok: false,
          text: 'JSON 缺少必要字段（至少需要 videoTitle、words 数组、sentences 数组）。',
        });
        return;
      }
      const ep: Episode = {
        id: parsed.id || `custom-${Date.now()}`,
        order: typeof parsed.order === 'number' ? parsed.order : nextOrder,
        bvid: parsed.bvid || '',
        videoTitle: parsed.videoTitle,
        publishDate: parsed.publishDate || '自定义',
        duration: parsed.duration || '15:00',
        city: parsed.city || `新关卡 ${nextOrder}`,
        badgeIcon: parsed.badgeIcon || '🎬',
        themeTag: parsed.themeTag || '自定义口语素材',
        summary: parsed.summary || '自定义导入的口语学习关卡。',
        words: parsed.words,
        sentences: parsed.sentences,
        rpg: Array.isArray(parsed.rpg) ? parsed.rpg : [],
        isCustom: true,
      };
      addCustomEpisode(ep);
      setStatusMsg({
        ok: true,
        text: `🎉 已成功添加关卡「Lv.${ep.order} ${ep.city}」！现在就可以直接去玩！`,
      });
      setJsonInput('');
    } catch (e: any) {
      setStatusMsg({
        ok: false,
        text: `JSON 解析失败：${e?.message || '请检查括号或引号格式'}`,
      });
    }
  };

  const handleDownloadBackup = () => {
    const data = exportBackup();
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `spoken-flow-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleUploadBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const ok = importBackup(String(reader.result || ''));
      setStatusMsg({
        ok,
        text: ok ? '✅ 学习进度与自定义关卡备份已恢复！' : '备份文件格式无效。',
      });
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-5 animate-pop-in">
      {/* Intro Banner */}
      <div
        className="glass-panel rounded-3xl p-5 sm:p-6 space-y-2"
        style={{ background: theme.glassBg, border: `1px solid ${theme.glassBorder}` }}
      >
        <div className="flex items-center gap-2">
          <Sparkles className="w-5 h-5" style={{ color: theme.primarySolid }} />
          <h2 className="text-lg sm:text-xl font-extrabold" style={{ color: theme.text }}>
            关卡工坊 · 无限添加新视频（零代码扩容）
          </h2>
        </div>
        <p className="text-xs sm:text-sm leading-relaxed" style={{ color: theme.muted }}>
          学完前 10 条视频后，你可以随时添加第 11、12……条任意英文视频！支持<strong>网页一键导入（立即可玩）</strong>，也支持把 JSON 文件直接放进 GitHub 仓库的{' '}
          <code className="px-1.5 py-0.5 rounded font-mono" style={{ background: theme.accentSoft }}>
            src/data/episodes/ep11.json
          </code>{' '}
          并推送，网站会自动扫描上线。
        </p>
      </div>

      {/* Step 1: Copy AI Prompt */}
      <div
        className="glass-panel rounded-3xl p-5 space-y-3"
        style={{ background: theme.glassBg, border: `1px solid ${theme.glassBorder}` }}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-bold" style={{ color: theme.text }}>
            第 1 步：把任意视频字幕变成游戏关卡 JSON（30 秒搞定）
          </h3>
          <button
            onClick={handleCopyPrompt}
            className="px-3.5 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer text-white"
            style={{ background: theme.primaryGradient }}
          >
            {copiedPrompt ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            {copiedPrompt ? '已复制 AI 转换 Prompt' : '一键复制 AI 转换 Prompt'}
          </button>
        </div>
        <pre
          className="text-xs p-3.5 rounded-2xl overflow-x-auto max-h-40 whitespace-pre-wrap font-mono leading-relaxed"
          style={{ background: theme.glassBgStrong, color: theme.muted }}
        >
          {AI_PROMPT_TEMPLATE}
        </pre>
      </div>

      {/* Step 2: Paste & Import JSON */}
      <div
        className="glass-panel rounded-3xl p-5 space-y-3"
        style={{ background: theme.glassBg, border: `1px solid ${theme.glassBorder}` }}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-bold flex items-center gap-1.5" style={{ color: theme.text }}>
            <FileJson className="w-4 h-4" /> 第 2 步：粘贴关卡 JSON，立刻添加到主页地图
          </h3>
          <button
            onClick={handleFillSample}
            className="px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer"
            style={{ background: theme.accentSoft, color: theme.accentText }}
          >
            填入一个示范新关卡体验
          </button>
        </div>

        <textarea
          value={jsonInput}
          onChange={(e) => setJsonInput(e.target.value)}
          rows={8}
          placeholder="把 AI 生成的 JSON 粘贴在这里..."
          className="w-full p-4 rounded-2xl text-xs font-mono outline-none resize-y"
          style={{
            background: theme.glassBgStrong,
            color: theme.text,
            border: `1px solid ${theme.glassBorder}`,
          }}
        />

        {statusMsg && (
          <div
            className="text-xs p-3 rounded-xl font-medium"
            style={{
              background: statusMsg.ok
                ? 'rgba(16, 185, 129, 0.15)'
                : 'rgba(239, 68, 68, 0.15)',
              color: theme.text,
            }}
          >
            {statusMsg.text}
          </div>
        )}

        <div className="flex justify-end">
          <button
            onClick={handleImportEpisode}
            disabled={!jsonInput.trim()}
            className="px-6 py-2.5 rounded-2xl text-xs sm:text-sm font-bold text-white inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
            style={{ background: theme.primaryGradient }}
          >
            <PlusCircle className="w-4 h-4" /> 立即导入并解锁关卡
          </button>
        </div>
      </div>

      {/* Custom Episodes List & Backup Tools */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div
          className="glass-panel rounded-3xl p-5 space-y-3"
          style={{ background: theme.glassBg, border: `1px solid ${theme.glassBorder}` }}
        >
          <h3 className="text-sm font-bold" style={{ color: theme.text }}>
            已导入的自定义关卡（{customEpisodes.length}）
          </h3>
          {customEpisodes.length === 0 ? (
            <p className="text-xs" style={{ color: theme.muted }}>
              还没有导入自定义视频，可以点上方“填入一个示范新关卡体验”试试看！
            </p>
          ) : (
            <div className="space-y-2">
              {customEpisodes.map((ep) => (
                <div
                  key={ep.id}
                  className="p-3 rounded-2xl flex items-center justify-between gap-2"
                  style={{ background: theme.glassBgStrong }}
                >
                  <button
                    onClick={() => onPlayEpisode(ep)}
                    className="text-left flex-1 cursor-pointer"
                  >
                    <div className="text-xs font-bold" style={{ color: theme.text }}>
                      {ep.badgeIcon} Lv.{ep.order} {ep.city}
                    </div>
                    <div className="text-xs truncate" style={{ color: theme.muted }}>
                      {ep.videoTitle}
                    </div>
                  </button>
                  <button
                    onClick={() => removeCustomEpisode(ep.id)}
                    className="p-2 rounded-xl text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                    title="删除此自定义关卡"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div
          className="glass-panel rounded-3xl p-5 space-y-3"
          style={{ background: theme.glassBg, border: `1px solid ${theme.glassBorder}` }}
        >
          <h3 className="text-sm font-bold" style={{ color: theme.text }}>
            跨设备存档同步（导出 / 恢复 JSON）
          </h3>
          <p className="text-xs leading-relaxed" style={{ color: theme.muted }}>
            GitHub Pages 是纯静态网站，进度默认存在本机浏览器。换手机或电脑时，可随时一键导出存档并在新设备恢复。
          </p>
          <div className="flex flex-wrap gap-2 pt-1">
            <button
              onClick={handleDownloadBackup}
              className="px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              style={{ background: theme.accentSoft, color: theme.accentText }}
            >
              <Download className="w-3.5 h-3.5" /> 导出我的存档
            </button>
            <label
              className="px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              style={{ background: theme.chipBg, color: theme.text, border: `1px solid ${theme.glassBorder}` }}
            >
              <Upload className="w-3.5 h-3.5" /> 恢复存档
              <input type="file" accept=".json" onChange={handleUploadBackup} className="hidden" />
            </label>
          </div>
        </div>
      </div>
    </div>
  );
};
