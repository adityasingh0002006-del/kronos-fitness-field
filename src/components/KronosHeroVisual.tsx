"use client";

import React, { useState } from "react";

export default function KronosHeroVisual() {
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 50 });

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    setTilt({
      rx: (0.5 - py) * 10,
      ry: (px - 0.5) * 12,
      gx: px * 100,
      gy: py * 100,
    });
  };

  const handlePointerLeave = () => {
    setTilt({ rx: 0, ry: 0, gx: 50, gy: 50 });
  };

  return (
    <div
      className="relative w-full max-w-[500px] mx-auto aspect-[3/4] cursor-pointer select-none"
      style={{ perspective: "1200px" }}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
    >
      {/* Ambient 24K Gold Backlight Halo */}
      <div className="absolute -inset-4 bg-gradient-to-tr from-[#b38728]/25 via-[#f5d061]/15 to-transparent blur-2xl pointer-events-none rounded-sm" />

      {/* 3D Tilting Obsidian & Gold Frame */}
      <div
        className="relative w-full h-full overflow-hidden clip-chamfer border-2 border-[#d4af37]/60 bg-[#050506] shadow-[0_28px_70px_-15px_rgba(0,0,0,0.98),0_0_45px_-12px_rgba(212,175,55,0.4)] transition-transform duration-200 ease-out"
        style={{
          transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
          transformStyle: "preserve-3d",
        }}
      >
        <img
          src="/kronos-titan-gold.jpg"
          alt="KRONOS Fitness Field — 24K Gold & Obsidian Titan"
          className="w-full h-full object-cover object-top scale-[1.01]"
        />

        {/* Dynamic Cursor-Reactive Gold Specular Light */}
        <div
          className="pointer-events-none absolute inset-0 transition-opacity duration-300"
          style={{
            background: `radial-gradient(circle at ${tilt.gx}% ${tilt.gy}%, rgba(252, 246, 186, 0.22), transparent 55%)`,
          }}
        />

        {/* Subtle Dark Vignette for Depth */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#050506]/85 via-transparent to-[#050506]/25" />

        {/* Corner Gold Framing Accents */}
        <div className="pointer-events-none absolute top-0 left-0 w-10 h-10 border-t-2 border-l-2 border-[#f5d061]" />
        <div className="pointer-events-none absolute bottom-0 right-0 w-10 h-10 border-b-2 border-r-2 border-[#f5d061]" />

        {/* Top-Right Badge */}
        <div className="pointer-events-none absolute top-4 right-4 text-right font-mono text-[10px] text-[#d1c9ba] tracking-wider bg-black/75 px-3 py-1.5 border border-[#d4af37]/35 backdrop-blur-sm">
          <span className="text-[#f5d061] font-bold">KRONOS // TITAN OF IRON</span>
          <br />
          24K GOLD &amp; OBSIDIAN EDITION
        </div>

        {/* Bottom-Left HUD Caption */}
        <div className="pointer-events-none absolute bottom-4 left-4 flex items-center gap-2 text-[10px] font-mono text-[#f5d061] tracking-widest uppercase bg-black/75 px-3 py-1.5 border border-[#d4af37]/35 backdrop-blur-sm">
          <span className="inline-block w-2 h-2 bg-[#f5d061] animate-ping rounded-full" />
          <span>TIME IS IRON // NO EXCUSES</span>
        </div>
      </div>
    </div>
  );
}
