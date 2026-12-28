import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { Backdrop } from "../components/Backdrop";
import { Pop } from "../components/Motion";
import { IconBook, IconCheck, IconFormula, IconWarn } from "../components/Icons";
import { C, FONT } from "../theme";

export const SCENE_TEACH_FRAMES = 180; // 6s

/**
 * 左：课前小课堂（分步卡片依次亮起） → 右：练习题（先弹教学完成提示，再作答正确）
 */
export const SceneTeachThenQuiz: React.FC = () => {
  const f = useCurrentFrame();
  const cards = [
    { tag: "第 1 步 · 理解概念", text: "什么是分数？", body: "把一个整体平均分成几份，取其中几份就是几分之几。", icon: IconBook, color: C.blue },
    { tag: "第 2 步 · 记住法则", text: "分子 ÷ 分母", body: "3/4 表示：平均分成 4 份，取其中的 3 份。", icon: IconFormula, color: C.purpleLight },
    { tag: "第 3 步 · 避开易错点", text: "必须「平均分」", body: "不平均分的切法，不能用分数表示。", icon: IconWarn, color: C.orange },
  ];
  // 作答阶段：第 85 帧后点击正确答案，第 105 帧后判对
  const answerPhase = f >= 80;
  const picked = f >= 100;
  const correct = f >= 112;
  const xpPop = interpolate(f, [112, 132], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  return (
    <AbsoluteFill style={{ fontFamily: FONT, color: C.white }}>
      <Backdrop variant="green" dim={0.85} />
      <AbsoluteFill style={{ padding: "70px 110px" }}>
        <Pop delay={2}>
          <div style={{ fontSize: 74, fontWeight: 700, letterSpacing: 3, textAlign: "center" }}>
            先学懂，再提问
          </div>
          <div style={{ fontSize: 32, color: C.muted, textAlign: "center", marginTop: 12 }}>
            每节课先讲明白概念、公式和易错点，翻完小课堂才进入答题
          </div>
        </Pop>

        <div style={{ display: "flex", gap: 56, marginTop: 50, justifyContent: "center", alignItems: "stretch" }}>
          {/* 左：课前小课堂 */}
          <Pop delay={10} y={40}>
            <div
              style={{
                width: 760,
                borderRadius: 34,
                padding: "32px 36px",
                background: C.card,
                border: "1.5px solid rgba(255,255,255,0.1)",
                boxShadow: "0 30px 80px rgba(0,0,0,0.4)",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 22 }}>
                <div style={{ fontSize: 30, fontWeight: 700, color: C.blue }}>课前小课堂</div>
                <div style={{ display: "flex", gap: 10 }}>
                  {[0, 1, 2].map((i) => (
                    <div
                      key={i}
                      style={{
                        width: 42,
                        height: 8,
                        borderRadius: 8,
                        background: f > i * 26 + 12 ? C.blue : "rgba(255,255,255,0.15)",
                      }}
                    />
                  ))}
                </div>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
                {cards.map((c, i) => {
                  const active = f >= i * 26 + 10;
                  return (
                    <div
                      key={c.tag}
                      style={{
                        opacity: active ? 1 : 0.28,
                        transform: `scale(${active ? 1 : 0.97})`,
                        display: "flex",
                        gap: 20,
                        padding: "22px 24px",
                        borderRadius: 24,
                        background: active ? `${c.color}16` : "rgba(255,255,255,0.03)",
                        border: `1.5px solid ${active ? c.color + "55" : "rgba(255,255,255,0.07)"}`,
                      }}
                    >
                      <div
                        style={{
                          width: 68,
                          height: 68,
                          borderRadius: 18,
                          background: `${c.color}24`,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          flexShrink: 0,
                        }}
                      >
                        <c.icon size={38} color={c.color} />
                      </div>
                      <div>
                        <div style={{ fontSize: 20, color: c.color, fontWeight: 700 }}>{c.tag}</div>
                        <div style={{ fontSize: 32, fontWeight: 700, marginTop: 2 }}>{c.text}</div>
                        <div style={{ fontSize: 23, color: C.muted, marginTop: 6 }}>{c.body}</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </Pop>

          {/* 右：练习题 */}
          <Pop delay={20} y={40}>
            <div
              style={{
                width: 760,
                borderRadius: 34,
                padding: "32px 36px",
                background: C.card,
                border: "1.5px solid rgba(255,255,255,0.1)",
                boxShadow: "0 30px 80px rgba(0,0,0,0.4)",
                position: "relative",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 26 }}>
                <div style={{ fontSize: 30, fontWeight: 700, color: answerPhase ? C.green : C.dim }}>
                  随堂练习
                </div>
                <div
                  style={{
                    padding: "6px 18px",
                    borderRadius: 999,
                    fontSize: 22,
                    fontWeight: 700,
                    background: answerPhase ? `${C.green}22` : "rgba(255,255,255,0.05)",
                    color: answerPhase ? C.green : C.dim,
                  }}
                >
                  {answerPhase ? "学完再练" : "看完讲解解锁"}
                </div>
              </div>

              <div style={{ fontSize: 36, fontWeight: 700, lineHeight: 1.45 }}>
                把一个月饼平均分成 4 份，取其中的 3 份，是几分之几？
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 18, marginTop: 32 }}>
                {["1/4", "2/4", "3/4", "4/3"].map((opt, i) => {
                  const isAnswer = i === 2;
                  const selected = picked && isAnswer;
                  const bg = selected ? (correct ? `${C.green}26` : `${C.blue}26`) : "rgba(255,255,255,0.04)";
                  const border = selected ? (correct ? C.green : C.blue) : "rgba(255,255,255,0.12)";
                  return (
                    <div
                      key={opt}
                      style={{
                        padding: "26px 28px",
                        borderRadius: 22,
                        background: bg,
                        border: `2.5px solid ${border}`,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        fontSize: 42,
                        fontWeight: 700,
                        fontFamily: FONT,
                        opacity: answerPhase ? 1 : 0.4,
                        transform: selected ? "scale(1.04)" : "scale(1)",
                      }}
                    >
                      <span>{opt}</span>
                      {selected && correct && (
                        <span
                          style={{
                            width: 44,
                            height: 44,
                            borderRadius: "50%",
                            background: C.green,
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                          }}
                        >
                          <IconCheck size={26} />
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* 答对奖励条 */}
              <div
                style={{
                  marginTop: 28,
                  height: 64,
                  borderRadius: 20,
                  background: correct ? `${C.green}20` : "rgba(255,255,255,0.03)",
                  border: `1.5px solid ${correct ? C.green + "66" : "transparent"}`,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 28,
                  fontWeight: 700,
                  color: C.green,
                  opacity: correct ? 1 : 0.35,
                }}
              >
                {correct ? `回答正确！ +10 XP · 理解到位` : "认真学完小课堂，题目就不难"}
              </div>

              {/* XP 飘字 */}
              {correct && (
                <div
                  style={{
                    position: "absolute",
                    right: 44,
                    top: 12 - xpPop * 60,
                    opacity: 1 - xpPop,
                    fontSize: 52,
                    fontWeight: 700,
                    color: C.gold,
                  }}
                >
                  +10 XP
                </div>
              )}
            </div>
          </Pop>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
