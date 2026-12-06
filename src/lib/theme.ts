// 色票 —— 沿用 Flutter 版 app_theme.dart 的暖紙白／墨黑／單一綠。
// 狀態色克制（磚紅／赭黃／靛藍），不是科技感的艷色。
export const C = {
  bg: '#FBFAF6', // 暖紙白
  surface: '#FFFFFF',
  surfaceAlt: '#F5F3ED',
  track: '#EBE8E0',

  border: 'rgba(23,21,15,0.10)',
  borderStrong: 'rgba(23,21,15,0.20)',

  text: '#17150F',
  textSecondary: '#5D584C',
  textMuted: '#96907F',

  accent: '#2F6B52', // 唯一主綠
  danger: '#B3472F', // 磚紅
  warning: '#8A6126', // 赭黃
  info: '#3C5A80', // 靛藍
  purple: '#5E4C7A',
  pink: '#8A4A5C',

  // -dim 底：色票同一家族的淡底
  accentDim: '#E6F0EA',
  dangerDim: '#F8E9E5',
  warningDim: '#F7EEDF',
  infoDim: '#E9EEF6',

  // 卡片三階漸層（起→訖）
  greenCard: ['#E7F0EA', '#DCEAE0'] as const,
  sandCard: ['#F6EFDF', '#F1E7D2'] as const,
  plainCard: ['#FFFFFF', '#F7F5EF'] as const,

  navBar: '#17150F', // 底部膠囊
  white: '#FFFFFF',
} as const;

/** 某個 accent 對應的 -dim 底。 */
export function dimOf(color: string): string {
  switch (color) {
    case C.accent:
      return C.accentDim;
    case C.danger:
      return C.dangerDim;
    case C.warning:
      return C.warningDim;
    case C.info:
      return C.infoDim;
    default:
      return C.surfaceAlt;
  }
}

export const Radii = { sm: 10, md: 14, lg: 18, xl: 22, pill: 999 } as const;
export const Gap = { xs: 4, sm: 8, md: 12, lg: 16, xl: 22, xxl: 28 } as const;

/** 底部浮動導覽預留的高度（內容捲動區底部留白）。 */
export const NAV_SPACE = 112;
