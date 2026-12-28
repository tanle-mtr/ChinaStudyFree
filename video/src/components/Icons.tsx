import React from "react";
import { C } from "../theme";

/**
 * 全套内联 SVG 图标 —— 不用任何 emoji（Linux 渲染 emoji 易变方块/字体不一致）。
 */
export type IconProps = { size?: number; color?: string; strokeWidth?: number };
type P = IconProps;

const Svg: React.FC<IconProps & { children: React.ReactNode; viewBox?: string }> = ({
  size = 48,
  color = C.white,
  strokeWidth = 2,
  children,
  viewBox = "0 0 24 24",
}) => (
  <svg
    width={size}
    height={size}
    viewBox={viewBox}
    fill="none"
    stroke={color}
    strokeWidth={strokeWidth}
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    {children}
  </svg>
);

export const IconGlobe: React.FC<P> = (p) => (
  <Svg {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="M3 12h18M12 3a15 15 0 0 1 0 18M12 3a15 15 0 0 0 0 18" />
  </Svg>
);

export const IconMonitor: React.FC<P> = (p) => (
  <Svg {...p}>
    <rect x="3" y="4" width="18" height="13" rx="2" />
    <path d="M8 21h8M12 17v4" />
  </Svg>
);

export const IconPhone: React.FC<P> = (p) => (
  <Svg {...p}>
    <rect x="6" y="2" width="12" height="20" rx="3" />
    <path d="M11 18h2" />
  </Svg>
);

export const IconTablet: React.FC<P> = (p) => (
  <Svg {...p}>
    <rect x="4" y="2" width="16" height="20" rx="2.5" />
    <path d="M10 18.5h4" />
  </Svg>
);

export const IconBook: React.FC<P> = (p) => (
  <Svg {...p}>
    <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
    <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
    <path d="M8 7h8M8 11h5" />
  </Svg>
);

export const IconGrad: React.FC<P> = (p) => (
  <Svg {...p}>
    <path d="M2 9l10-5 10 5-10 5L2 9z" />
    <path d="M6 11.5V17c0 1.5 2.7 3 6 3s6-1.5 6-3v-5.5M22 9v6" />
  </Svg>
);

export const IconBulb: React.FC<P> = (p) => (
  <Svg {...p}>
    <path d="M9 18h6M10 21h4" />
    <path d="M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1.2 2.1h4.6c.2-.9.6-1.6 1.2-2.1A6 6 0 0 0 12 3z" />
  </Svg>
);

export const IconFormula: React.FC<P> = (p) => (
  <Svg {...p}>
    <rect x="3" y="3" width="18" height="18" rx="4" />
    <path d="M7 9h10M7 15h10M11 7l2 4" />
  </Svg>
);

export const IconWarn: React.FC<P> = (p) => (
  <Svg {...p}>
    <path d="M12 3L2 20h20L12 3z" />
    <path d="M12 10v4M12 17h.01" />
  </Svg>
);

export const IconHeart: React.FC<P> = (p) => (
  <Svg {...p}>
    <path
      d="M12 20.5l-7.6-7.6a4.6 4.6 0 0 1 6.5-6.5L12 7.5l1.1-1.1a4.6 4.6 0 0 1 6.5 6.5L12 20.5z"
      fill={p.color ?? C.red}
      stroke="none"
    />
  </Svg>
);

export const IconFlame: React.FC<P> = (p) => (
  <Svg {...p}>
    <path
      d="M12 2c1 4 5 5.5 5 10a5 5 0 0 1-10 0c0-2 1-3.5 2-4.5.2 1.2.8 2 2 2.5-.5-3 .5-5.5 1-8z"
      fill={p.color ?? C.orange}
      stroke="none"
    />
  </Svg>
);

export const IconGem: React.FC<P> = (p) => (
  <Svg {...p}>
    <path d="M6 3h12l3 6-9 12L3 9l3-6z" fill="rgba(28,176,246,0.28)" stroke={C.blue} />
    <path d="M3 9h18M12 21L8 9l4-6 4 6-4 12" stroke={C.blue} strokeWidth={1.6} />
  </Svg>
);

export const IconTrophy: React.FC<P> = (p) => (
  <Svg {...p}>
    <path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4z" />
    <path d="M7 6H4v2a3 3 0 0 0 3 3M17 6h3v2a3 3 0 0 1-3 3" />
  </Svg>
);

export const IconCloud: React.FC<P> = (p) => (
  <Svg {...p}>
    <path d="M17.5 19H6a4.5 4.5 0 0 1-.5-9A6 6 0 0 1 17 8a4 4 0 0 1 .5 11z" />
    <path d="M12 12v6M9.5 14.5L12 12l2.5 2.5" />
  </Svg>
);

export const IconOffline: React.FC<P> = (p) => (
  <Svg {...p}>
    <path d="M2 8.5a15 15 0 0 1 20 0M5.5 12a10 10 0 0 1 13 0M9 15.5a5 5 0 0 1 6 0" />
    <circle cx="12" cy="19" r="1.2" fill={p.color ?? C.white} />
    <path d="M3 3l18 18" stroke={p.color ?? C.white} strokeWidth={2.6} />
  </Svg>
);

export const IconShield: React.FC<P> = (p) => (
  <Svg {...p}>
    <path d="M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6l8-3z" />
    <path d="M9 12l2 2 4-4" />
  </Svg>
);

export const IconGitHub: React.FC<P> = (p) => {
  // GitHub 官方 Octocat 简化 path（白色剪影风格）
  return (
    <svg width={p.size ?? 48} height={p.size ?? 48} viewBox="0 0 24 24" fill={p.color ?? C.white}>
      <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.56 0-.28-.01-1.02-.02-2-3.2.7-3.88-1.54-3.88-1.54-.52-1.33-1.28-1.68-1.28-1.68-1.04-.71.08-.7.08-.7 1.15.08 1.76 1.18 1.76 1.18 1.03 1.76 2.69 1.25 3.35.96.1-.75.4-1.25.72-1.54-2.55-.29-5.23-1.28-5.23-5.68 0-1.26.45-2.28 1.18-3.09-.12-.29-.51-1.46.11-3.04 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.78 0c2.2-1.49 3.16-1.18 3.16-1.18.63 1.58.24 2.75.12 3.04.73.81 1.18 1.83 1.18 3.09 0 4.41-2.69 5.38-5.25 5.67.41.35.77 1.05.77 2.12 0 1.53-.01 2.76-.01 3.14 0 .31.21.67.8.56A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5z" />
    </svg>
  );
};

export const IconStar: React.FC<{ size?: number; color?: string }> = ({ size = 40, color = C.gold }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4 6.1 20.5l1.2-6.5L2.5 9.4l6.6-.9L12 2.5z" />
  </svg>
);

export const IconCheck: React.FC<IconProps> = ({ size = 32, color = C.white, strokeWidth = 3.5 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
    <path d="M4 12.5l5 5L20 6.5" />
  </svg>
);

export const IconSpark: React.FC<IconProps> = ({ size = 40, color = C.gold }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill={color}>
    <path d="M12 1l2.4 7.6L22 11l-7.6 2.4L12 21l-2.4-7.6L2 11l7.6-2.4L12 1z" />
  </svg>
);

export const IconRefresh: React.FC<P> = (p) => (
  <Svg {...p}>
    <path d="M20 11a8 8 0 0 0-14-4L3 10M3 4v6h6M4 13a8 8 0 0 0 14 4l3-3M21 20v-6h-6" />
  </Svg>
);
