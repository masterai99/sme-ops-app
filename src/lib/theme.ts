// 色票 —— 淺灰底、白卡、01hr 品牌墨綠(#2F6B52)為主色。
// 沿用原本 token 名，換值即可讓所有畫面一起換皮。
// 注意：accent（品牌綠）與 green（#059669，語意上的「成功／已核准」）是兩個不同的色，別合併。
export const C = {
  bg: '#F0F2F5',
  bg2: '#E4E7EC',
  surface: '#FFFFFF',
  surfaceAlt: '#E9ECF1',
  track: '#DCE0E6',

  border: 'rgba(0,0,0,0.08)',
  borderStrong: 'rgba(0,0,0,0.14)',

  text: '#1E293B', // t1
  textSecondary: '#475569', // t2
  textMuted: '#64748B', // t3

  accent: '#2F6B52', // 墨綠 —— 01hr 品牌主色（與 App 圖示同色）
  blue: '#2563EB',
  purple: '#7C3AED',
  green: '#059669',
  orange: '#EA580C',
  red: '#DC2626',
  pink: '#DB2777',
  yellow: '#D97706',

  // 語意別名（值刻意與對應色族相同）
  danger: '#DC2626', // = red
  warning: '#EA580C', // = orange
  info: '#2563EB', // = blue

  // -dim 淡底
  accentDim: 'rgba(47,107,82,0.10)',
  blueDim: 'rgba(37,99,235,0.10)',
  purpleDim: 'rgba(124,58,237,0.10)',
  greenDim: 'rgba(5,150,105,0.10)',
  orangeDim: 'rgba(234,88,12,0.10)',
  redDim: 'rgba(220,38,38,0.10)',
  yellowDim: 'rgba(217,119,6,0.10)',
  pinkDim: 'rgba(219,39,119,0.10)',
  dangerDim: 'rgba(220,38,38,0.10)',
  warningDim: 'rgba(234,88,12,0.10)',
  infoDim: 'rgba(37,99,235,0.10)',

  // 卡片漸層（起→訖）
  plainCard: ['#FFFFFF', '#F7F8FA'] as const,
  greenCard: ['#EAF3EE', '#E0EDE5'] as const, // 品牌綠調重點卡（打卡等）
  sandCard: ['#FDF3E7', '#FBEEDD'] as const, // 暖色調（待辦／待簽核）
  brandCard: ['rgba(47,107,82,0.08)', 'rgba(47,107,82,0.02)'] as const, // 個人卡漸層

  // 品牌漸層（主要按鈕，白字對比 ≥ 4.7:1）
  brand: ['#3A7F63', '#2A5F49'] as const,

  navBar: '#FFFFFF', // 底部膠囊
  white: '#FFFFFF',
} as const;

/** 某個 accent 對應的 -dim 底。 */
export function dimOf(color: string): string {
  switch (color) {
    case C.accent:
      return C.accentDim;
    case C.blue:
      return C.blueDim;
    case C.purple:
      return C.purpleDim;
    case C.green:
      return C.greenDim;
    case C.orange:
      return C.orangeDim;
    case C.red:
      return C.redDim;
    case C.yellow:
      return C.yellowDim;
    case C.pink:
      return C.pinkDim;
    default:
      return 'rgba(0,0,0,0.05)';
  }
}

export const Radii = { sm: 10, md: 14, lg: 18, xl: 22, pill: 999 } as const;
export const Gap = { xs: 4, sm: 8, md: 12, lg: 16, xl: 22, xxl: 28 } as const;

/** 底部浮動導覽預留的高度（內容捲動區底部留白）。 */
export const NAV_SPACE = 112;
