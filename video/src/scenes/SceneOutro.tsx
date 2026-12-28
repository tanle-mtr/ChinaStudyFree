import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { Backdrop } from "../components/Backdrop";
import { BrandLogo } from "../components/BrandLogo";
import { Pop } from "../components/Motion";
import { IconCheck, IconGitHub, IconStar } from "../components/Icons";
import { C, FONT, MONO } from "../theme";

export const SCENE_OUTRO_FRAMES = 165; // 5.5s

export const SceneOutro: React.FC = () => {
  const f = useCurrentFrame();
  // 结尾不淡出到全黑，停在品牌画面
  const glowPulse = interpolate(Math.sin(f / 14), [-1, 1], [0.85, 1.15]);

  return (
    <AbsoluteFill style={{ fontFamily: FONT, color: C.white }}>
      <Backdrop variant="purple" dim={1.15} />
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
        <div style={{ transform: `scale(${glowPulse})` }}>
          <BrandLogo size={210} />
        </div>

        <Pop delay={6}>
          <div style={{ fontSize: 112, fontWeight: 700, marginTop: 38, letterSpacing: 6 }}>聪聪学堂</div>
        </Pop>
        <Pop delay={12}>
          <div style={{ fontSize: 40, color: C.muted, marginTop: 12, letterSpacing: 3 }}>
            让每一个孩子，都能免费学到好内容
          </div>
        </Pop>

        {/* 三大承诺 */}
        <div style={{ display: "flex", gap: 28, marginTop: 42 }}>
          {["完全免费", "无广告 · 无内购", "MIT 开源"].map((t, i) => (
            <Pop key={t} delay={18 + i * 7} y={24} scaleFrom={0.95}>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 12,
                  padding: "14px 30px",
                  borderRadius: 999,
                  background: `${C.green}1C`,
                  border: `1.5px solid ${C.green}55`,
                  fontSize: 30,
                  fontWeight: 700,
                  color: C.green,
                }}
              >
                <IconCheck size={26} color={C.green} />
                {t}
              </div>
            </Pop>
          ))}
        </div>

        {/* GitHub 地址条 */}
        <Pop delay={38} y={30}>
          <div
            style={{
              marginTop: 52,
              display: "flex",
              alignItems: "center",
              gap: 20,
              padding: "22px 42px",
              borderRadius: 26,
              background: "rgba(255,255,255,0.07)",
              border: "1.5px solid rgba(255,255,255,0.18)",
              fontFamily: MONO,
              fontSize: 36,
              fontWeight: 700,
              letterSpacing: 1,
              boxShadow: "0 24px 60px rgba(0,0,0,0.4)",
            }}
          >
            <IconGitHub size={42} color={C.white} />
            <span>github.com/tanle-mtr/ChinaStudyFree</span>
            <span
              style={{
                marginLeft: 10,
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                padding: "6px 18px",
                borderRadius: 14,
                background: C.gold,
                color: "#1B1B2A",
                fontSize: 28,
                fontFamily: FONT,
              }}
            >
              <IconStar size={24} color="#1B1B2A" />
              Star
            </span>
          </div>
        </Pop>

        <Pop delay={52}>
          <div style={{ marginTop: 28, fontSize: 26, color: C.dim, letterSpacing: 2 }}>
            Web · 桌面 · 安卓原生 · iOS 同步开放下载
          </div>
        </Pop>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
