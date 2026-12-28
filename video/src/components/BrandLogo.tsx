import React from "react";
import { Img, staticFile } from "remotion";

export const BrandLogo: React.FC<{ size?: number; radius?: number; glow?: boolean }> = ({
  size = 220,
  radius,
  glow = true,
}) => {
  const r = radius ?? size * 0.24;
  return (
    <div style={{ position: "relative", width: size, height: size }}>
      {glow && (
        <div
          style={{
            position: "absolute",
            inset: -size * 0.22,
            borderRadius: "50%",
            background:
              "radial-gradient(circle, rgba(139,92,246,0.55) 0%, rgba(28,176,246,0.35) 45%, transparent 72%)",
            filter: "blur(28px)",
          }}
        />
      )}
      <Img
        src={staticFile("logo.png")}
        style={{
          position: "relative",
          width: size,
          height: size,
          borderRadius: r,
          boxShadow: `0 ${size * 0.05}px ${size * 0.16}px rgba(0,0,0,0.45), 0 0 0 ${size * 0.012}px rgba(255,255,255,0.16)`,
        }}
      />
    </div>
  );
};
