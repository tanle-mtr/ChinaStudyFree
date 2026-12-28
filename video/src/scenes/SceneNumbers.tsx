import React from "react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";
import { Backdrop } from "../components/Backdrop";
import { Eyebrow, Pop } from "../components/Motion";
import { IconBook, IconOffline, IconSpark } from "../components/Icons";
import { C, FONT } from "../theme";

export const SCENE_NUMBERS_FRAMES = 150; // 5s

const CountUp: React.FC<{ to: number; delay: number }> = ({ to, delay }) => {
  const f = useCurrentFrame();
  const v = interpolate(f - delay, [0, 42], [0, to], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.cubic),
  });
  return <span>{Math.round(v).toLocaleString("en-US")}</span>;
};

export const SceneNumbers: React.FC = () => {
  const stats = [
    { to: 148, unit: "本", label: "同步教材", sub: "语数英 · 理化生 · 政史地全学科", color: C.green },
    { to: 3412, unit: "节", label: "互动小课", sub: "每课配教学讲解与分步练习", color: C.blue },
    { to: 13450, unit: "道", label: "精选题目", sub: "题型丰富，解析详尽，答错进错题本", color: C.purpleLight },
  ];

  return (
    <AbsoluteFill style={{ fontFamily: FONT, color: C.white }}>
      <Backdrop variant="blue" />
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
        <Eyebrow text="海量正版大纲 · 持续更新" color={C.blue} delay={2} />
        <Pop delay={6}>
          <div style={{ fontSize: 88, fontWeight: 700, marginTop: 24, letterSpacing: 3 }}>
            从小学到大学，内容一次配齐
          </div>
        </Pop>

        <div style={{ display: "flex", gap: 56, marginTop: 76 }}>
          {stats.map((s, i) => (
            <Pop key={s.label} delay={14 + i * 10} y={60} scaleFrom={0.92}>
              <div
                style={{
                  width: 490,
                  padding: "48px 40px",
                  borderRadius: 36,
                  textAlign: "center",
                  background: `linear-gradient(180deg, ${C.cardHi}, ${C.card})`,
                  border: `1.5px solid ${s.color}40`,
                  boxShadow: "0 30px 80px rgba(0,0,0,0.38)",
                }}
              >
                <div
                  style={{
                    fontSize: 104,
                    fontWeight: 700,
                    color: s.color,
                    lineHeight: 1.15,
                    fontVariantNumeric: "tabular-nums",
                    letterSpacing: -2,
                    whiteSpace: "nowrap",
                  }}
                >
                  <CountUp to={s.to} delay={20 + i * 10} />
                  <span style={{ fontSize: 52, marginLeft: 8 }}>{s.unit}</span>
                </div>
                <div style={{ fontSize: 40, fontWeight: 700, marginTop: 20 }}>{s.label}</div>
                <div style={{ fontSize: 23, color: C.muted, marginTop: 14, lineHeight: 1.5 }}>{s.sub}</div>
              </div>
            </Pop>
          ))}
        </div>

        <div style={{ display: "flex", gap: 40, marginTop: 66 }}>
          <Pop delay={48} y={20}>
            <div style={{ display: "flex", alignItems: "center", gap: 16, fontSize: 32, color: C.muted, background: "rgba(255,255,255,0.05)", padding: "16px 34px", borderRadius: 999, border: `1px solid ${C.line}` }}>
              <IconBook size={32} color={C.blue} />
              人教 / 沪教 / 外研 / 北师大 等多出版社版本
            </div>
          </Pop>
          <Pop delay={56} y={20}>
            <div style={{ display: "flex", alignItems: "center", gap: 16, fontSize: 32, color: C.muted, background: "rgba(255,255,255,0.05)", padding: "16px 34px", borderRadius: 999, border: `1px solid ${C.line}` }}>
              <IconOffline size={32} color={C.green} />
              题目与教材全部本地内置 · 断网也能学
            </div>
          </Pop>
          <Pop delay={64} y={20}>
            <div style={{ display: "flex", alignItems: "center", gap: 16, fontSize: 32, color: C.muted, background: "rgba(255,255,255,0.05)", padding: "16px 34px", borderRadius: 999, border: `1px solid ${C.line}` }}>
              <IconSpark size={32} color={C.gold} />
              免费 AI 讲解随时问
            </div>
          </Pop>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
