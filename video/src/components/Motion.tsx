import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig, Easing } from "remotion";

/**
 * 通用弹性入场容器：按 delay 帧延迟，spring 弹性上浮 + 淡入。
 */
export const Pop: React.FC<{
  delay?: number;
  y?: number;
  x?: number;
  scaleFrom?: number;
  duration?: number;
  style?: React.CSSProperties;
  children: React.ReactNode;
}> = ({ delay = 0, y = 50, x = 0, scaleFrom = 0.94, duration = 24, style, children }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const local = Math.max(0, f - delay);
  const s = spring({ frame: local, fps, config: { damping: 16, stiffness: 150, mass: 0.8 } });
  const opacity = interpolate(f - delay, [0, Math.min(10, duration)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const translateY = (1 - s) * y;
  const translateX = (1 - s) * x;
  const scale = scaleFrom + (1 - scaleFrom) * s;
  return (
    <div
      style={{
        opacity,
        transform: `translate(${translateX}px, ${translateY}px) scale(${scale})`,
        ...style,
      }}
    >
      {children}
    </div>
  );
};

/** 场景淡入 + 淡出包装，让场景切换柔和 */
export const SceneFade: React.FC<{
  durationInFrames: number;
  fadeIn?: number;
  fadeOut?: number;
  style?: React.CSSProperties;
  children: React.ReactNode;
}> = ({ durationInFrames, fadeIn = 14, fadeOut = 14, style, children }) => {
  const f = useCurrentFrame();
  const opacity = interpolate(
    f,
    [0, fadeIn, durationInFrames - fadeOut, durationInFrames - 1],
    [0, 1, 1, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.inOut(Easing.quad) },
  );
  return (
    <div style={{ width: "100%", height: "100%", opacity, position: "relative", ...style }}>
      {children}
    </div>
  );
};

/** 顶部小标签徽章 */
export const Eyebrow: React.FC<{ text: string; color?: string; delay?: number }> = ({
  text,
  color = "#58CC02",
  delay = 0,
}) => (
  <Pop delay={delay} y={16}>
    <div
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 14,
        padding: "10px 26px",
        borderRadius: 999,
        border: `1.5px solid ${color}55`,
        background: `${color}18`,
        color,
        fontSize: 28,
        fontWeight: 700,
        letterSpacing: 4,
      }}
    >
      <span style={{ width: 10, height: 10, borderRadius: "50%", background: color }} />
      {text}
    </div>
  </Pop>
);
