// 品牌视觉常量 —— 与 ChinaStudyFree Web / 安卓色板一致
export const C = {
  bg: "#0B0D17",
  bgSoft: "#121527",
  card: "#161A2E",
  cardHi: "#1E2440",
  line: "rgba(255,255,255,0.10)",
  white: "#FFFFFF",
  ink: "#F4F6FF",
  muted: "#A6B0D6",
  dim: "#6E789E",
  green: "#58CC02",
  greenDark: "#3FA600",
  blue: "#1CB0F6",
  purple: "#8B5CF6",
  purpleLight: "#C084FC",
  orange: "#FF9600",
  gold: "#FFC800",
  red: "#FF4B4B",
  teal: "#00CD9C",
} as const;

export const FONT = '"NotoSansSC","Inter",sans-serif';
// 等宽/代码字体栈必须带中文回退，否则 Linux 下中文变方块
export const MONO = '"Inter","NotoSansSC",monospace';

export const FPS = 30;
export const WIDTH = 1920;
export const HEIGHT = 1080;
