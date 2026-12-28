import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { Backdrop } from "../components/Backdrop";
import { BrandLogo } from "../components/BrandLogo";
import { Eyebrow, Pop } from "../components/Motion";
import { C, FONT, MONO } from "../theme";

export const SCENE_INTRO_FRAMES = 135; // 4.5s

export const SceneIntro: React.FC = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const ring1 = interpolate(f, [0, 70], [0, 1], { extrapolateRight: "clamp" });
  const logoSpring = spring({ frame: f, fps, config: { damping: 13, stiffness: 130 } });
  const subOpacity = interpolate(f, [46, 66], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  return (
    <AbsoluteFill style={{ fontFamily: FONT, color: C.white }}>
      <Backdrop variant="purple" />
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
        {/* 脉冲光环 */}
        {[0, 0.22, 0.44].map((off, i) => {
          const p = (ring1 + off) % 1;
          return (
            <div
              key={i}
              style={{
                position: "absolute",
                top: 180,
                left: 960 - (250 + p * 520),
                width: (250 + p * 520) * 2,
                height: (250 + p * 520) * 2,
                borderRadius: "50%",
                border: `2px solid rgba(139,92,246,${0.35 * (1 - p)})`,
              }}
            />
          );
        })}
        {/* Logo */}
        <div style={{ transform: `scale(${0.5 + 0.5 * logoSpring})`, marginBottom: 44 }}>
          <BrandLogo size={250} />
        </div>

        <Eyebrow text="免费公益 · 全学段 AI 学习平台" color={C.green} delay={8} />

        {/* 主标题 */}
        <Pop delay={14} y={40}>
          <div
            style={{
              marginTop: 26,
              fontSize: 152,
              fontWeight: 700,
              letterSpacing: 8,
              lineHeight: 1.1,
              background: "linear-gradient(95deg, #FFFFFF 20%, #C4B5FD 65%, #7DD3FC 100%)",
              WebkitBackgroundClip: "text",
              backgroundClip: "text",
              color: "transparent",
            }}
          >
            聪聪学堂
          </div>
        </Pop>

        <div style={{ fontFamily: MONO, fontSize: 36, color: C.muted, letterSpacing: 6, marginTop: 14, opacity: subOpacity }}>
          ChinaStudyFree
        </div>

        <div style={{ display: "flex", gap: 26, marginTop: 46, opacity: subOpacity }}>
          {[
            ["四端同步", C.blue],
            ["四学段覆盖", C.purpleLight],
            ["完全免费", C.green],
            ["MIT 开源", C.gold],
          ].map(([t, col], i) => (
            <div
              key={i}
              style={{
                padding: "14px 32px",
                borderRadius: 20,
                background: "rgba(255,255,255,0.05)",
                border: `1.5px solid ${col}44`,
                fontSize: 30,
                fontWeight: 700,
                color: col as string,
                letterSpacing: 2,
              }}
            >
              {t}
            </div>
          ))}
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
