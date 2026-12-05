"use client";

import dynamic from "next/dynamic";
import React from "react";

const HeroCanvas = dynamic(() => import("./HeroCanvas"), {
  ssr: false,
  loading: () => (
    <div className="relative w-full h-[380px] sm:h-[460px] lg:h-[540px] flex flex-col items-center justify-center bg-[#070709] border border-[#d4af37]/30 overflow-hidden">
      <div className="flex flex-col items-center gap-4">
        <div className="relative w-16 h-16 border-2 border-[#d4af37] border-t-transparent animate-spin rounded-full flex items-center justify-center">
          <div className="w-8 h-8 border-2 border-[#fcf6ba] border-b-transparent animate-spin rounded-full" />
        </div>
        <div className="font-bebas tracking-widest text-[#f5d061] text-xl animate-pulse">
          INITIALIZING 3D GOLD IRON ENGINE...
        </div>
        <div className="font-mono text-xs text-[#9d9587]">CALIBRATING KRONOS FORGE</div>
      </div>
      <div className="absolute inset-0 bg-tactical-grid opacity-30 pointer-events-none" />
    </div>
  ),
});

export default function HeroCanvasWrapper() {
  return <HeroCanvas />;
}
