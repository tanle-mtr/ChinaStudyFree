/**
 * grade.test.ts —— 选择题答案判定的回归测试。
 *
 * 背景（PR #19）：当 `answer` 直接存选项内容且以字母开头时（如 "an apple"，
 * 选项 ["a apple", "an apple"]），旧实现先 charAt(0) 取到 "A"，
 * 反查分支因 "A" 已匹配 /^[A-D]$/ 被跳过，导致正确答案（选项 B）被判错。
 * 相关实现三端同源：packages/core/src/grade.ts / iOS Domain/Grade.swift /
 * web components/question/ChoiceQuestion.tsx，改动必须同步。
 *
 * 注意：choice 题的 userAnswer 是选项字母（A/B/C/D），不是选项内容。
 */
import { describe, expect, it } from "vitest";
import { gradeAnswer } from "../grade";
import type { Question } from "../types";

function choice(answer: string, options: string[]): Question {
  return {
    id: 1,
    type: "choice",
    question: "选择正确的一项",
    options,
    answer,
    explanation: "",
  } as unknown as Question;
}

describe("gradeAnswer / choice", () => {
  it("答案为单字母时按字母判定（回归：原有行为不变）", () => {
    const q = choice("B", ["A. 甲", "B. 乙", "C. 丙", "D. 丁"]);
    expect(gradeAnswer(q, "B")).toBe(true);
    expect(gradeAnswer(q, "A")).toBe(false);
  });

  it("答案带选项前缀时退回首字母（回归：原有行为不变）", () => {
    const q = choice("B. 60秒", ["A. 30秒", "B. 60秒", "C. 90秒"]);
    expect(gradeAnswer(q, "B")).toBe(true);
    expect(gradeAnswer(q, "A")).toBe(false);
  });

  it("答案为选项内容且以字母开头时反查下标（PR #19 核心用例）", () => {
    // 旧实现：correct = "AN APPLE".charAt(0) = "A" → 误判选项 A 为正确
    const q = choice("an apple", ["a apple", "an apple"]);
    expect(gradeAnswer(q, "B")).toBe(true);
    expect(gradeAnswer(q, "A")).toBe(false);
  });

  it("答案为完整选项内容时反查下标（通用场景）", () => {
    const q = choice("○○○○○○", ["△△△", "○○○○○○", "×××"]);
    expect(gradeAnswer(q, "B")).toBe(true);
    expect(gradeAnswer(q, "A")).toBe(false);
  });

  it("选项带字母前缀、答案为纯内容时仍能反查", () => {
    const q = choice("an apple", ["A. a apple", "B. an apple"]);
    expect(gradeAnswer(q, "B")).toBe(true);
    expect(gradeAnswer(q, "A")).toBe(false);
  });
});
