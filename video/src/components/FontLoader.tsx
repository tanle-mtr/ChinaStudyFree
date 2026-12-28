import React, { useEffect, useState } from "react";
import { continueRender, delayRender, staticFile } from "remotion";

/**
 * 字体预载：子集化后的本地 TTF（Regular / Bold）用 FontFace 加载，
 * 并显式对中文字形做 document.fonts.load 预热，确保 Ubuntu 渲染无缺字方块。
 */
export const FontLoader: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [ready, setReady] = useState(false);
  const [handle] = useState(() => delayRender("加载字体"));

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const specs: Array<[string, string, string]> = [
          ["NotoSansSC", staticFile("fonts/NotoSansSC-Regular.ttf"), "400"],
          ["NotoSansSC", staticFile("fonts/NotoSansSC-Bold.ttf"), "700"],
        ];
        for (const [family, url, weight] of specs) {
          const face = new FontFace(family, `url(${url})`, { weight, style: "normal" });
          const loaded = await face.load();
          (document.fonts as unknown as { add: (f: FontFace) => void }).add(loaded);
        }
        // 预热中文字形，保证 canvas / 文字测量已用上真实字体
        await Promise.all([
          document.fonts.load('400 48px "NotoSansSC"', "聪聪学堂"),
          document.fonts.load('700 48px "NotoSansSC"', "聪聪学堂"),
        ]);
        await document.fonts.ready;
      } catch (e) {
        console.error("字体加载失败", e);
      }
      if (!cancelled) {
        setReady(true);
        continueRender(handle);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [handle]);

  if (!ready) return null;
  return <>{children}</>;
};
