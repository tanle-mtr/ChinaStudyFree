import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { C } from "../theme";

/**
 * 统一深色科技感背景：极光径向渐变 + 缓慢漂移的光晕 + 细网格。
 * 所有动画由帧数驱动（纯函数），云端分片渲染每帧结果一致。
 */
export const Backdrop: React.FC<{
  variant?: "default" | "purple" | "green" | "blue";
  dim?: number;
}> = ({ variant = "default", dim = 1 }) => {
  const f = useCurrentFrame();
  const dx = Math.sin(f / 55) * 90;
  const dy = Math.cos(f / 70) * 60;
  const dx2 = Math.cos(f / 62) * 110;
  const opacity = 0.55 * dim;

  const palette =
    variant === "purple"
      ? ["rgba(139,92,246,0.45)", "rgba(28,176,246,0.25)"]
      : variant === "green"
      ? ["rgba(88,204,2,0.30)", "rgba(0,205,156,0.25)"]
      : variant === "blue"
      ? ["rgba(28,176,246,0.38)", "rgba(139,92,246,0.28)"]
      : ["rgba(139,92,246,0.35)", "rgba(28,176,246,0.28)"];

  return (
    <AbsoluteFill style={{ background: C.bg, overflow: "hidden" }}>
      {/* 主光晕 */}
      <div
        style={{
          position: "absolute",
          width: 1500,
          height: 1500,
          left: 210 + dx,
          top: -780 + dy,
          borderRadius: "50%",
          background: `radial-gradient(circle, ${palette[0]} 0%, transparent 65%)`,
          opacity,
          filter: "blur(40px)",
        }}
      />
      {/* 副光晕 */}
      <div
        style={{
          position: "absolute",
          width: 1300,
          height: 1300,
          left: -260 + dx2,
          top: 260 - dy,
          borderRadius: "50%",
          background: `radial-gradient(circle, ${palette[1]} 0%, transparent 65%)`,
          opacity: opacity * 0.9,
          filter: "blur(40px)",
        }}
      />
      {/* 底部绿光 */}
      <div
        style={{
          position: "absolute",
          width: 1200,
          height: 900,
          left: 1050 + dx * 0.5,
          top: 500,
          borderRadius: "50%",
          background: "radial-gradient(circle, rgba(88,204,2,0.18) 0%, transparent 65%)",
          filter: "blur(40px)",
        }}
      />
      {/* 细网格 */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          backgroundImage:
            "linear-gradient(rgba(255,255,255,0.035) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.035) 1px, transparent 1px)",
          backgroundSize: "64px 64px",
          maskImage: "radial-gradient(ellipse at center, black 30%, transparent 85%)",
          WebkitMaskImage: "radial-gradient(ellipse at center, black 30%, transparent 85%)",
        }}
      />
      {/* 暗角 */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: "radial-gradient(ellipse at center, transparent 45%, rgba(0,0,0,0.45) 100%)",
        }}
      />
    </AbsoluteFill>
  );
};
