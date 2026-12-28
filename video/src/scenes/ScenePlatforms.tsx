import React from "react";
import { AbsoluteFill, useCurrentFrame, interpolate } from "remotion";
import { Backdrop } from "../components/Backdrop";
import { Eyebrow, Pop } from "../components/Motion";
import { IconGlobe, IconMonitor, IconPhone, IconTablet } from "../components/Icons";
import { C, FONT } from "../theme";

export const SCENE_PLATFORMS_FRAMES = 150; // 5s

const PLATFORMS = [
  { name: "Web 网页", desc: "浏览器即开即学", Icon: IconGlobe, color: C.blue, tag: "PWA" },
  { name: "桌面端", desc: "Windows / macOS / Linux", Icon: IconMonitor, color: C.purpleLight, tag: "原生体验" },
  { name: "安卓", desc: "纯原生 · 零 WebView", Icon: IconPhone, color: C.green, tag: "仅 1.7 MB" },
  { name: "iOS", desc: "iPhone / iPad 都能学", Icon: IconTablet, color: C.orange, tag: "移动端" },
];

const STAGES = [
  { name: "小学", sub: "1–6 年级", color: C.green },
  { name: "初中", sub: "7–9 年级", color: C.blue },
  { name: "高中", sub: "10–12 年级", color: C.purpleLight },
  { name: "大学", sub: "多学科专业", color: C.orange },
];

export const ScenePlatforms: React.FC = () => {
  const f = useCurrentFrame();
  const underline = interpolate(f, [15, 45], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  return (
    <AbsoluteFill style={{ fontFamily: FONT, color: C.white }}>
      <Backdrop variant="default" />
      <AbsoluteFill style={{ padding: "78px 120px", alignItems: "center" }}>
        <Eyebrow text="四端 × 四学段" color={C.blue} delay={2} />
        <Pop delay={6}>
          <div style={{ fontSize: 84, fontWeight: 700, marginTop: 24, letterSpacing: 3, position: "relative" }}>
            一套学习体验，处处都能学
            <div
              style={{
                position: "absolute",
                left: 0,
                bottom: -14,
                height: 6,
                borderRadius: 6,
                width: `${underline * 100}%`,
                background: `linear-gradient(90deg, ${C.green}, ${C.blue}, ${C.purple})`,
              }}
            />
          </div>
        </Pop>

        {/* 四端卡片 */}
        <div style={{ display: "flex", gap: 40, marginTop: 64 }}>
          {PLATFORMS.map((p, i) => (
            <Pop key={p.name} delay={14 + i * 8} y={60} scaleFrom={0.9}>
              <div
                style={{
                  width: 360,
                  padding: "40px 34px",
                  borderRadius: 32,
                  background: `linear-gradient(165deg, ${C.cardHi} 0%, ${C.card} 100%)`,
                  border: `1.5px solid ${p.color}33`,
                  boxShadow: `0 24px 60px rgba(0,0,0,0.35), inset 0 1px 0 rgba(255,255,255,0.08)`,
                }}
              >
                <div
                  style={{
                    width: 96,
                    height: 96,
                    borderRadius: 26,
                    background: `${p.color}20`,
                    border: `1.5px solid ${p.color}44`,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <p.Icon size={52} color={p.color} />
                </div>
                <div style={{ marginTop: 28, fontSize: 42, fontWeight: 700 }}>{p.name}</div>
                <div style={{ marginTop: 10, fontSize: 25, color: C.muted }}>{p.desc}</div>
                <div
                  style={{
                    marginTop: 22,
                    display: "inline-block",
                    padding: "6px 16px",
                    borderRadius: 999,
                    background: `${p.color}1E`,
                    color: p.color,
                    fontSize: 21,
                    fontWeight: 700,
                  }}
                >
                  {p.tag}
                </div>
              </div>
            </Pop>
          ))}
        </div>

        {/* 学段条 */}
        <div style={{ display: "flex", gap: 34, marginTop: 64, alignItems: "center" }}>
          <Pop delay={42} y={24}>
            <div style={{ fontSize: 32, color: C.muted, marginRight: 8 }}>覆盖学段</div>
          </Pop>
          {STAGES.map((s, i) => (
            <Pop key={s.name} delay={44 + i * 7} y={30} scaleFrom={0.95}>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 18,
                  padding: "20px 34px",
                  borderRadius: 22,
                  background: "rgba(255,255,255,0.045)",
                  border: `1.5px solid ${s.color}44`,
                }}
              >
                <div style={{ fontSize: 36, fontWeight: 700, color: s.color }}>{s.name}</div>
                <div style={{ fontSize: 25, color: C.muted }}>{s.sub}</div>
              </div>
            </Pop>
          ))}
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
