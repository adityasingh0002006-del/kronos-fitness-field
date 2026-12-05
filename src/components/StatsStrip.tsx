"use client";

import React from "react";
import { Star, Clock, Dumbbell, Trophy, Skull } from "lucide-react";

export default function StatsStrip() {
  const stats = [
    {
      icon: Star,
      value: "4.6★",
      label: "GOOGLE RATED",
      detail: "62+ Verified Kanpur Warriors",
      badge: "ELITE BATTLEGROUND",
    },
    {
      icon: Clock,
      value: "05:00 - 22:00",
      label: "DAILY DEPLOYMENT",
      detail: "7 Days / Week • 365 Days a Year",
      badge: "NO DAYS OFF",
    },
    {
      icon: Dumbbell,
      value: "100%",
      label: "RAW CAST IRON",
      detail: "Olympic Bars • Bumper Plates • Cages",
      badge: "HEAVY LOADED",
    },
    {
      icon: Trophy,
      value: "12,000+ LBS",
      label: "CALIBRATED WEIGHTS",
      detail: "Dumbbells up to 52.5KG • Heavy Chalk",
      badge: "POWER MATRIX",
    },
  ];

  return (
    <section className="relative bg-[#070709] border-b border-[#d4af37]/25 py-10 lg:py-14 overflow-hidden">
      <div className="absolute inset-0 bg-tactical-grid opacity-25 pointer-events-none" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-7">
          {stats.map((item, idx) => {
            const Icon = item.icon;
            return (
              <div
                key={idx}
                className="relative card-3d-gold p-6 clip-chamfer group"
              >
                <div className="flex items-center justify-between mb-3">
                  <span className="text-[10px] font-mono tracking-widest text-[#9d9587] uppercase">
                    METRIC // 0{idx + 1}
                  </span>
                  <span className="text-[9px] font-mono font-bold bg-[#17140d] text-[#f5d061] px-2 py-0.5 border border-[#d4af37]/35">
                    {item.badge}
                  </span>
                </div>

                <div className="flex items-baseline gap-2 mb-2">
                  <div className="font-bebas text-4xl sm:text-5xl tracking-tight font-bold text-gold-metallic leading-none group-hover:scale-105 transition-transform origin-left">
                    {item.value}
                  </div>
                </div>

                <div className="font-bebas text-xl text-[#f5f3ee] tracking-wider uppercase mb-1 flex items-center gap-2">
                  <Icon className="w-4 h-4 text-[#d4af37]" />
                  <span>{item.label}</span>
                </div>
                <p className="text-xs text-[#9d9587] font-mono tracking-tight">
                  {item.detail}
                </p>

                <div className="absolute bottom-0 left-0 right-0 h-1 bg-[#1e1b14] group-hover:bg-gradient-to-r group-hover:from-[#aa771c] group-hover:via-[#fcf6ba] group-hover:to-[#aa771c] transition-all" />
              </div>
            );
          })}
        </div>

        <div className="mt-8 pt-6 border-t border-[#d4af37]/20 flex flex-col md:flex-row items-center justify-between gap-4 text-xs font-mono text-[#9d9587]">
          <div className="flex items-center gap-2">
            <Skull className="w-4 h-4 text-[#d4af37]" />
            <span className="text-[#f5f3ee] font-bold uppercase tracking-wider">KRONOS CREED:</span>
            <span>Pain is temporary. Quitting is forever. Respect the iron.</span>
          </div>
          <div className="flex items-center gap-4 text-[11px] text-[#d4af37]">
            <span>CERTIFIED TRAINERS</span>
            <span className="text-[#6e675c]">•</span>
            <span>POWERLIFTING APPROVED</span>
            <span className="text-[#6e675c]">•</span>
            <span>TURF COMBAT ZONE</span>
          </div>
        </div>
      </div>
    </section>
  );
}
