import { SeasonId } from '../types';

export interface SeasonTheme {
  id: SeasonId;
  name: string;
  shortName: string;
  monthsLabel: string;
  icon: string;
  greeting: string;
  badgeText: string;
  foodTag: string;
  isDark: boolean;
  pageBg: string;
  glassBg: string;
  glassBgStrong: string;
  glassBorder: string;
  text: string;
  muted: string;
  primaryGradient: string;
  primarySolid: string;
  accentSoft: string;
  accentText: string;
  chipBg: string;
  successColor: string;
}

export function detectCurrentSeason(date: Date = new Date()): SeasonId {
  const m = date.getMonth() + 1;
  if (m >= 3 && m <= 5) return 'spring';
  if (m >= 6 && m <= 8) return 'summer';
  if (m >= 9 && m <= 11) return 'autumn';
  return 'winter';
}

export const SEASON_THEMES: Record<SeasonId, SeasonTheme> = {
  spring: {
    id: 'spring',
    name: '春季 · 樱风青野',
    shortName: '春季',
    monthsLabel: '3–5月',
    icon: '🌸',
    greeting: '春风正好，今天用尚雯婕四步法啃透一个场景！',
    badgeText: '樱花微风皮肤生效中',
    foodTag: '春笋 · 云南花宴 · 清晨集市',
    isDark: false,
    pageBg:
      'radial-gradient(circle at 12% 14%, rgba(251, 207, 232, 0.85) 0%, transparent 45%), radial-gradient(circle at 86% 20%, rgba(167, 243, 208, 0.65) 0%, transparent 42%), radial-gradient(circle at 50% 92%, rgba(254, 240, 138, 0.55) 0%, transparent 48%), linear-gradient(145deg, #FDF2F8 0%, #ECFDF5 100%)',
    glassBg: 'rgba(255, 255, 255, 0.78)',
    glassBgStrong: 'rgba(255, 255, 255, 0.92)',
    glassBorder: 'rgba(236, 72, 153, 0.22)',
    text: '#1F1722',
    muted: '#57465C',
    primaryGradient: 'linear-gradient(135deg, #EC4899 0%, #F472B6 100%)',
    primarySolid: '#DB2777',
    accentSoft: 'rgba(236, 72, 153, 0.12)',
    accentText: '#BE185D',
    chipBg: 'rgba(255, 255, 255, 0.78)',
    successColor: '#059669',
  },
  summer: {
    id: 'summer',
    name: '夏季 · 仲夏海盐夜',
    shortName: '夏季',
    monthsLabel: '6–8月',
    icon: '🍉',
    greeting: '夏夜微凉，来一场高燃盲听拆弹与同速跟读！',
    badgeText: '仲夏流萤皮肤生效中',
    foodTag: '夜市烧烤 · 冰爽芒市 · 泰山日出',
    isDark: true,
    pageBg:
      'radial-gradient(circle at 14% 16%, rgba(34, 211, 238, 0.35) 0%, transparent 42%), radial-gradient(circle at 86% 78%, rgba(129, 140, 248, 0.38) 0%, transparent 46%), radial-gradient(circle at 50% 10%, rgba(52, 211, 153, 0.22) 0%, transparent 40%), linear-gradient(145deg, #0B1120 0%, #172554 100%)',
    glassBg: 'rgba(30, 41, 59, 0.58)',
    glassBgStrong: 'rgba(15, 23, 42, 0.78)',
    glassBorder: 'rgba(148, 163, 184, 0.25)',
    text: '#F8FAFC',
    muted: '#CBD5E1',
    primaryGradient: 'linear-gradient(135deg, #06B6D4 0%, #3B82F6 100%)',
    primarySolid: '#22D3EE',
    accentSoft: 'rgba(34, 211, 238, 0.16)',
    accentText: '#67E8F9',
    chipBg: 'rgba(255, 255, 255, 0.10)',
    successColor: '#34D399',
  },
  autumn: {
    id: 'autumn',
    name: '秋季 · 银杏暖咖',
    shortName: '秋季',
    monthsLabel: '9–11月',
    icon: '🍁',
    greeting: '秋日暖阳，跟着 Amy 边逛吃中国边练出地道口语！',
    badgeText: '金秋银杏皮肤生效中',
    foodTag: '恩施早点 · 过桥米线 · 广州老味',
    isDark: false,
    pageBg:
      'radial-gradient(circle at 16% 12%, rgba(253, 186, 116, 0.72) 0%, transparent 45%), radial-gradient(circle at 85% 82%, rgba(252, 165, 165, 0.55) 0%, transparent 45%), radial-gradient(circle at 75% 18%, rgba(254, 240, 138, 0.65) 0%, transparent 40%), linear-gradient(145deg, #FFFBEB 0%, #FEF2F2 100%)',
    glassBg: 'rgba(255, 251, 245, 0.80)',
    glassBgStrong: 'rgba(255, 252, 247, 0.93)',
    glassBorder: 'rgba(217, 119, 6, 0.26)',
    text: '#2C190E',
    muted: '#6B4933',
    primaryGradient: 'linear-gradient(135deg, #D97706 0%, #EA580C 100%)',
    primarySolid: '#EA580C',
    accentSoft: 'rgba(234, 88, 12, 0.12)',
    accentText: '#C2410C',
    chipBg: 'rgba(255, 255, 255, 0.78)',
    successColor: '#059669',
  },
  winter: {
    id: 'winter',
    name: '冬季 · 极光雪境暖炉',
    shortName: '冬季',
    monthsLabel: '12–2月',
    icon: '❄️',
    greeting: '雪夜配辣锅，一口气同速跟读 5 句打通英文语感！',
    badgeText: '极光雪夜皮肤生效中',
    foodTag: '顶级辣椒 · 热腾米线 · 暖胃早餐',
    isDark: true,
    pageBg:
      'radial-gradient(circle at 12% 16%, rgba(56, 189, 248, 0.34) 0%, transparent 42%), radial-gradient(circle at 86% 20%, rgba(251, 113, 133, 0.28) 0%, transparent 38%), radial-gradient(circle at 52% 92%, rgba(99, 102, 241, 0.34) 0%, transparent 46%), linear-gradient(155deg, #0B132B 0%, #1C2541 100%)',
    glassBg: 'rgba(255, 255, 255, 0.09)',
    glassBgStrong: 'rgba(15, 23, 42, 0.72)',
    glassBorder: 'rgba(255, 255, 255, 0.20)',
    text: '#F8FAFC',
    muted: '#CBD5E1',
    primaryGradient: 'linear-gradient(135deg, #38BDF8 0%, #818CF8 100%)',
    primarySolid: '#38BDF8',
    accentSoft: 'rgba(56, 189, 248, 0.16)',
    accentText: '#7DD3FC',
    chipBg: 'rgba(255, 255, 255, 0.10)',
    successColor: '#34D399',
  },
};

export const SEASON_ORDER: SeasonId[] = ['spring', 'summer', 'autumn', 'winter'];
