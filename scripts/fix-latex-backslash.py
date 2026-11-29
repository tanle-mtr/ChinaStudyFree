#!/usr/bin/env python3
"""
一次性数据修复：修复题库 JSON 里被「JSON 转义吃掉」的 LaTeX 反斜杠。

坑点（三层，很隐蔽）
--------------------------------------------------------------------------------
1) JSON 字符串里这些字母开头的反斜杠是**合法**转义：
       \\b -> 退格符 U+0008     \\t -> 制表符
       \\f -> 换页符 U+000C     \\r -> 回车      \\n -> 换行
   所以上游写下 `\\times`（单反斜杠）时，JSON.parse **不报错**，
   但内容变成「制表符 + imes」——前端拿到的根本不是 LaTeX 命令，
   KaTeX 必然渲染失败（公式位置显示空白）。

   而 `\\d` / `\\p` / `\\c` 等开头的不是合法转义，JSON.parse 会**直接报错**，
   所以这类问题在数据里表现为「文件读不出来」，而不是静默损坏。

   正确形态是 JSON 文本里的**双反斜杠**（`\\\\times`），解析后才是 LaTeX 的 `\\times`。

2) 部分命令名本身就写错了：
       \\bdiv -> \\div（除号）      \\bdot -> \\cdot（乘号点）

3) 少量 `\\div` 被上游写成了 `\\u0000`（JSON 的 NUL 转义），解析后是空字符。
   实测 32 处**全部**在除法算式里（如 `$5 \\u0000 4 = 1$`），语义明确就是 `\\div`。

实测范围（output/math/quizzes）
--------------------------------------------------------------------------------
   单反斜杠形态 ~1654 处（times 1401 / text 156 / frac 66 / rightarrow 18 /
                        neq 6 / to 3 / ne 2 / theta 1 / rule 1 …）
   命令名错误      472 处（bdiv -> div、bdot -> cdot）
   \\u0000         32 处（-> div）

策略（与 fix-upstream-quiz-data.mjs 一致）
--------------------------------------------------------------------------------
   - 同时作用于 output/（工作副本）与 upstream/output/（原始副本）
   - **文本级**替换，不重新序列化 JSON（避免 key 顺序/缩进/转义变化把 diff 搞乱）
   - 替换后校验 JSON 仍合法，且解析结果里不再有退格符 / NUL / 错误命令名
   - 白名单机制：只修「作者确实用过」的 LaTeX 命令，避免误伤真正的换行/回车
"""
import json
import os
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ROOTS = [ROOT / "output", ROOT / "upstream" / "output"]

BACKSPACE = chr(8)
NUL = chr(0)
BS = chr(92)

# 命令名修正表：LaTeX 命令名错误 -> 正确名
CMD_FIX = {
    "bdiv": "div",   # \bdiv -> \div
    "bdot": "cdot",  # \bdot -> \cdot
}

# 白名单：这些命令在题库「双反斜杠形态」里出现过，说明作者确实想用它们。
# 只有命中白名单的单反斜杠形态才修，避免误伤真正的控制字符（如 \r\n 换行）。
WHITELIST = {
    "Big", "Box", "Delta", "Leftrightarrow", "Rightarrow", "alpha", "angle",
    "approx", "bar", "begin", "big", "bigcap", "bigcirc", "blacksquare", "c",
    "cap", "cdot", "cdots", "circ", "complement", "cong", "cos", "cup", "dfrac",
    "div", "dots", "end", "eta", "frac", "ge", "geq", "in", "infty", "int",
    "lambda", "le", "leftrightarrow", "lg", "lim", "ln", "log", "mathbb", "mid",
    "mu", "ne", "neq", "omega", "parallel", "perp", "pi", "pm", "rho",
    "rightarrow", "rightleftharpoons", "rule", "sin", "sqrt", "square", "subset",
    "subseteq", "sum", "tan", "text", "theta", "times", "to", "triangle",
    "underline", "uparrow", "varnothing", "vec", "x", "xrightarrow", "y",
}

# 匹配「反斜杠组 + 命令名」；用 (?<!\\) 判定是否单反斜杠（前面没有其他反斜杠）
CMD_RE = re.compile(r"(\\+)([a-zA-Z]+)")
NUL_RE = re.compile(re.escape(BS) + r"u0000")

# ── 精确修复规则（语义级残留：源码里是 `\b` 形态但不是命令名）────────────────
# 1) "$18 \b \\div 0.6 = 30$" → "$18 \\div 0.6 = 30$"（原文多了一个无效符号）
# 2) "$35 + 9 \text{ \b \b } 45$" → "$35 + 9 \\text{ ? } 45$"（填空占位符）
# 3) "\text{___}" → "\underline{\quad}"（下划线在 \text 里非法，KaTeX 报错）
# 4) "\big竞" → "\bigcirc"（中英混排笔误，本该是圆圈）
EXACT_FIXES = [
    (re.compile(re.escape(BS) + r"b\s+" + re.escape(BS + BS) + r"div"),
     BS + BS + "div"),
    (re.compile(re.escape(BS) + r"text\{\s*" + re.escape(BS) + r"b\s*"
                + re.escape(BS) + r"b\s*\}"),
     BS + BS + "text{ ? }"),
    # \text{___} / \text{_} → \underline{\quad}（填空横线的正确写法）
    # 第 2 步已把所有单反斜杠统一成双反斜杠，这里只需匹配双反斜杠形态。
    # 注意替换串在 **JSON 文本** 里也必须转义：
    #   JSON 里的 "\\\\underline{\\quad}" 解析后才是 LaTeX 的 "\underline{\quad}"
    #   （裸 \q 在 JSON 里是非法转义，会让整个文件解析失败）
    (re.compile(re.escape(BS + BS) + r"text\{_+\}"),
     BS + BS + "underline{" + BS + BS + "quad}"),
    # \big竞 → \bigcirc（中英混排笔误）
    (re.compile(re.escape(BS + BS) + r"big竞"),
     BS + BS + "bigcirc"),
]


def fix_text(text: str):
    """文本级修复，返回 (新文本, 修改处数)"""
    changed = 0

    # 1) \u0000（JSON 的 NUL 转义）-> \\div
    def _nul(_m):
        nonlocal changed
        changed += 1
        return BS + BS + "div"

    text = NUL_RE.sub(_nul, text)

    # 2) 反斜杠 + 命令名（先把单反斜杠统一成双反斜杠）
    def _cmd(m: re.Match):
        nonlocal changed
        slashes, cmd = m.group(1), m.group(2)
        is_single = len(slashes) == 1
        fixed = CMD_FIX.get(cmd, cmd)
        if not is_single:
            # 已是双反斜杠：只在命令名错误时改
            if fixed == cmd:
                return m.group(0)
            changed += 1
            return BS + BS + fixed
        # 单反斜杠：只有白名单命中才修（真正的 \r\n 换行等不在白名单）
        if cmd not in WHITELIST:
            return m.group(0)
        changed += 1
        return BS + BS + fixed

    text = CMD_RE.sub(_cmd, text)

    # 3) 语义级精确修复（必须在第 2 步之后：此时反斜杠已统一为双反斜杠形态）
    #     - "$18 \b \\div 0.6 = 30$"  → "$18 \\div 0.6 = 30$"（原文多了一个无效符号）
    #     - "$35 + 9 \text{ \b \b } 45$" → "$35 + 9 \\text{ ? } 45$"（填空占位）
    #     - "\text{___}" → "\underline{\quad}"（下划线在 \text 里非法）
    #     - "\big竞" → "\bigcirc"（中英混排笔误）
    for pat, rep in EXACT_FIXES:
        # 用 lambda 返回替换串，避免 Python 把 \q / \u 等当转义序列
        text, n = pat.subn(lambda _m, r=rep: r, text)
        changed += n

    return text, changed


def scan_bad(obj, acc=None):
    """深遍历，统计解析结果里的残留问题"""
    if acc is None:
        acc = {"backspace": 0, "nul": 0, "badCmd": 0}
    if isinstance(obj, str):
        if BACKSPACE in obj:
            acc["backspace"] += 1
        if NUL in obj:
            acc["nul"] += 1
        if BS + "bdiv" in obj or BS + "bdot" in obj:
            acc["badCmd"] += 1
    elif isinstance(obj, list):
        for x in obj:
            scan_bad(x, acc)
    elif isinstance(obj, dict):
        for x in obj.values():
            scan_bad(x, acc)
    return acc


def main():
    files = 0
    hits = 0
    skipped = 0

    for root in ROOTS:
        quizzes = root / "math" / "quizzes"
        if not quizzes.is_dir():
            print(f"⚠️  目录不存在，跳过：{quizzes}")
            skipped += 1
            continue
        for p in sorted(quizzes.rglob("*.json")):
            orig = p.read_text(encoding="utf-8")
            if ("u0000" not in orig and "bdiv" not in orig
                    and "bigcirc" not in orig and "bdot" not in orig
                    and BS + "t" not in orig and BS + "f" not in orig
                    and BS + "r" not in orig and BS + "n" not in orig):
                continue

            text, changed = fix_text(orig)
            if changed == 0:
                continue

            # 校验 1：仍是合法 JSON
            try:
                parsed = json.loads(text)
            except Exception as e:
                print(f"❌ 替换后 JSON 非法，跳过: {p.relative_to(ROOT)} — {e}")
                skipped += 1
                continue
            # 校验 2：解析结果里不再有退格符 / NUL / 错误命令名
            bad = scan_bad(parsed)
            if bad["backspace"] or bad["nul"] or bad["badCmd"]:
                print(f"❌ 仍有残留 {bad}，跳过: {p.relative_to(ROOT)}")
                skipped += 1
                continue

            p.write_text(text, encoding="utf-8")
            files += 1
            hits += changed
            print(f"✅ {p.relative_to(ROOT)} 修复 {changed} 处")

    print(f"\n共修复 {hits} 处，涉及 {files} 个文件" + (f"，跳过 {skipped} 个" if skipped else ""))
    if hits == 0 and skipped:
        sys.exit(1)


if __name__ == "__main__":
    main()
