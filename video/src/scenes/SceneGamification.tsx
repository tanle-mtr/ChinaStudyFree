import React from "react";
import { AbsoluteFill } from "remotion";
import { Backdrop } from "../components/Backdrop";
import { Pop } from "../components/Motion";
import {
  IconCloud, IconFlame, IconGem, IconHeart, IconShield, IconTrophy, IconBook, IconGitHub,
} from "../components/Icons";
import { C, FONT } from "../theme";

export const SCENE_GAME_FRAMES = 150; // 5s

const ITEMS = [
  { title: "经验与等级", desc: "答对得经验，连击加成", Icon: IconFlame, color: C.orange },
  { title: "红心挑战", desc: "珍惜每次作答机会", Icon: IconHeart, color: C.red },
  { title: "宝石商城", desc: "赚宝石兑换装扮护盾", Icon: IconGem, color: C.blue },
  { title: "错题复习", desc: "科学遗忘曲线反复练", Icon: IconBook, color: C.purpleLight },
  { title: "每周联赛", desc: "和同级伙伴一起冲榜", Icon: IconTrophy, color: C.gold },
  { title: "云同步存档", desc: "登录 GitHub 换机接着学", Icon: IconCloud, color: C.teal },
];

export const SceneGamification: React.FC = () => {
  return (
    <AbsoluteFill style={{ fontFamily: FONT, color: C.white }}>
      <Backdrop variant="default" />
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
        <Pop delay={2}>
          <div style={{ fontSize: 84, fontWeight: 700, letterSpacing: 3 }}>
            像玩游戏一样，爱上学习
          </div>
        </Pop>
        <Pop delay={8}>
          <div style={{ fontSize: 32, color: C.muted, marginTop: 14, textAlign: "center" }}>
            完整游戏化激励体系 · 所有学习数据只属于你自己
          </div>
        </Pop>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(3, 470px)",
            gap: "34px 40px",
            marginTop: 60,
            justifyContent: "center",
          }}
        >
          {ITEMS.map((it, i) => (
            <Pop key={it.title} delay={12 + i * 7} y={44} scaleFrom={0.9}>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 24,
                  padding: "30px 32px",
                  borderRadius: 28,
                  background: C.card,
                  border: `1.5px solid ${it.color}33`,
                  boxShadow: "0 20px 50px rgba(0,0,0,0.35)",
                }}
              >
                <div
                  style={{
                    width: 88,
                    height: 88,
                    borderRadius: 24,
                    background: `${it.color}1E`,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexShrink: 0,
                  }}
                >
                  <it.Icon size={50} color={it.color} />
                </div>
                <div>
                  <div style={{ fontSize: 34, fontWeight: 700 }}>{it.title}</div>
                  <div style={{ fontSize: 23, color: C.muted, marginTop: 8 }}>{it.desc}</div>
                </div>
              </div>
            </Pop>
          ))}
        </div>

        <Pop delay={62} y={20}>
          <div style={{ display: "flex", gap: 36, marginTop: 50, alignItems: "center" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 14, fontSize: 27, color: C.muted }}>
              <IconShield size={32} color={C.green} />
              隐私优先 · 同步码只存哈希
            </div>
            <div style={{ width: 2, height: 28, background: C.line }} />
            <div style={{ display: "flex", alignItems: "center", gap: 14, fontSize: 27, color: C.muted }}>
              <IconGitHub size={30} color={C.white} />
              支持 GitHub 授权登录，四端进度互通
            </div>
          </div>
        </Pop>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
