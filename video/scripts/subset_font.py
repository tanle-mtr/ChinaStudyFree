#!/usr/bin/env python3
"""
把开源 OFL 字体 NotoSansSC（可变字重）实例化为 Regular(400) 和 Bold(700)，
并只保留宣传片源码里实际出现的字符（+ ASCII 全集），生成两个几十 KB 的 TTF。

为什么做子集：
1) 原始字体 17MB，git 推送容易触发 502/504，且云端加载慢；
2) 子集后只有几十 KB，Remotion 用 FontFace 一次预载即可，跨平台字形完全一致；
3) 自动扫描 src/ 所有源码字符，改文案后重跑本脚本即可，不会漏字。

用法（本机，带 fontTools 的 Python310）：
  python scripts/subset_font.py <原始 NotoSansSC.ttf 路径>
"""
import glob
import os
import sys
from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

here = os.path.dirname(os.path.abspath(__file__))
root = os.path.abspath(os.path.join(here, ".."))
out_dir = os.path.join(root, "public", "fonts")
os.makedirs(out_dir, exist_ok=True)

src = sys.argv[1] if len(sys.argv) > 1 else "/tmp/fonts_dl/NotoSansSC.ttf"
if not os.path.exists(src):
    raise SystemExit(f"找不到字体文件: {src}")

chars = set(chr(i) for i in range(0x20, 0x7F))  # ASCII 可打印字符全集
chars.update("，。！？：；、（）【】《》「」“”‘’—…·×÷→←↑↓±≤≥%‰℃αβγπ∞≠≈")
for p in glob.glob(os.path.join(root, "src", "**", "*.ts*"), recursive=True):
    with open(p, encoding="utf-8") as f:
        chars.update(f.read())

text = "".join(sorted(chars))
print(f"收集字符 {len(chars)} 个")

for name, wght in [("NotoSansSC-Regular.ttf", 400), ("NotoSansSC-Bold.ttf", 700)]:
    font = TTFont(src)
    font = instancer.instantiateVariableFont(font, {"wght": wght}, inplace=True)
    opts = subset.Options()
    opts.layout_features = ["*"]
    opts.name_IDs = ["*"]
    opts.notdef_outline = True
    opts.recommended_glyphs = True
    sub = subset.Subsetter(options=opts)
    sub.populate(text=text)
    sub.subset(font)
    dest = os.path.join(out_dir, name)
    font.save(dest)
    size_kb = os.path.getsize(dest) / 1024
    print(f"已生成 {dest}（{size_kb:.1f} KB）")
