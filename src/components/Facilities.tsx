"use client";

import React from "react";
import { Dumbbell, Shield, Check, Flame, Award, Wrench } from "lucide-react";

export default function Facilities() {
  const facilityItems = [
    {
      title: "OLYMPIC POWER PLATFORMS",
      tagline: "IPF-SPEC HARDWOOD & HIGH-DENSITY DROP RUBBER",
      desc: "No shaker cups and quiet zones. Drop heavy barbells from lockouts without anyone telling you to keep it down. Equipped with competition Eleiko and Texas style bars.",
      metric: "4 PLATFORMS",
      badge: "DROP ZONE APPROVED",
      icon: Award,
    },
    {
      title: "50KG+ HEAVY DUMBBELL ARSENAL",
      tagline: "SOLID STEEL / NO LOOSE PLATES",
      desc: "Complete rack progression starting from 2.5KG all the way to massive 52.5KG bells for crushing chest presses, heavy kroc rows, and walking lunges.",
      metric: "2.5KG - 52.5KG",
      badge: "UNBROKEN PAIRS",
      icon: Dumbbell,
    },
    {
      title: "HEAVY DUTY POWER CAGES",
      tagline: "SAFETY SPOTTERS & CHIN PULL-UP ARRAYS",
      desc: "Commercial gauge box-section steel cages with laser-cut hole spacing, band peg attachments, and rock-solid safety pins for training alone without fear.",
      metric: "6 HEAVY CAGES",
      badge: "MAX CAPACITY 1000LBS",
      icon: Shield,
    },
    {
      title: "25M TACTICAL TURF & PROWLER RUN",
      tagline: "HIGH DENSITY SPRINT & DRAGGING CORRIDOR",
      desc: "Custom indoor turf strip tailored for loaded prowler pushes, heavy sled drags, overhead yoke walks, and explosive sandbag carries.",
      metric: "25 METERS",
      badge: "HIGH TRACTION",
      icon: Flame,
    },
    {
      title: "CHALK & GRIP TORTURE STATION",
      tagline: "BLOCK CHALK, AXLE BARS & PINCH BLOCKS",
      desc: "We promote chalk. Grip the raw knurl with maximum friction. We provide block gym chalk, axle fat bars, pinch grip hubs, and forearm blast rollers.",
      metric: "UNLIMITED CHALK",
      badge: "RAW GRIP ONLY",
      icon: Wrench,
    },
    {
      title: "CABLE MATRIX & PIN LOADED ARSENAL",
      tagline: "DUAL ADJUSTABLE PULLEYS & ISO-LATERAL MACHINES",
      desc: "High-grade smooth ball-bearing cable systems, seated chest-supported T-bar rows, plate-loaded hack squats, and 45-degree leg presses.",
      metric: "18+ STATIONS",
      badge: "ISOLATION PERFECTION",
      icon: Dumbbell,
    },
  ];

  return (
    <section id="facilities" className="py-20 lg:py-28 bg-[#08080b] relative overflow-hidden border-t border-[#d4af37]/20">
      <div className="absolute inset-0 bg-tactical-grid opacity-20 pointer-events-none" />
      <div className="absolute top-1/2 -right-32 w-80 h-80 bg-[#d4af37]/10 rounded-full blur-3xl pointer-events-none" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-16 gap-6">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-[#121116] border border-[#d4af37]/30 text-xs font-mono text-[#f5d061] tracking-widest uppercase mb-3">
              <span>FACILITY TELEMETRY</span>
              <span>//</span>
              <span className="text-[#d4af37]">THE BATTLEGROUND</span>
            </div>
            <h2 className="font-bebas text-5xl sm:text-6xl md:text-7xl tracking-tight uppercase text-[#f5f3ee] leading-none">
              THE HARDCORE <span className="text-gold-metallic">ARSENAL</span>
            </h2>
            <p className="text-[#9d9587] font-body text-sm sm:text-base mt-2 max-w-xl">
              Constructed for athletes who demand authentic commercial iron over cheap fitness club gimmicks.
            </p>
          </div>

          <div className="hidden lg:flex items-center gap-3 font-mono text-xs text-[#d1c9ba] border border-[#d4af37]/30 bg-[#101014] px-4 py-3 clip-chamfer-sm shadow-[0_8px_24px_rgba(0,0,0,0.6)]">
            <span className="w-2.5 h-2.5 bg-[#f5d061] rounded-full animate-pulse" />
            <span>FACILITY STATUS: 100% OPERATIONAL // SANIGAWAN ROAD</span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {facilityItems.map((item, idx) => {
            const Icon = item.icon;
            return (
              <div
                key={idx}
                className="card-3d-gold p-6 sm:p-7 clip-chamfer group relative flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-4">
                    <span className="text-[10px] font-mono tracking-widest text-[#f5d061] bg-[#1d180d] border border-[#d4af37]/35 px-2 py-0.5 uppercase">
                      {item.badge}
                    </span>
                    <span className="font-mono text-xs font-bold text-[#d4af37] bg-[#121216] px-2.5 py-0.5 border border-[#d4af37]/25">
                      {item.metric}
                    </span>
                  </div>

                  <div className="flex items-center gap-3 mb-3">
                    <div className="w-10 h-10 bg-gradient-to-br from-[#231d11] to-[#111115] border border-[#d4af37]/40 group-hover:from-[#f5d061] group-hover:to-[#b38728] text-[#f5d061] group-hover:text-black flex items-center justify-center transition-all duration-300 clip-chamfer-sm">
                      <Icon className="w-5 h-5" />
                    </div>
                    <h3 className="font-bebas text-2xl text-[#f5f3ee] tracking-wider group-hover:text-[#f5d061] transition-colors leading-tight">
                      {item.title}
                    </h3>
                  </div>

                  <p className="font-mono text-[11px] text-[#9d9587] uppercase tracking-wider mb-3">
                    {item.tagline}
                  </p>

                  <p className="text-[#d1c9ba] text-xs sm:text-sm leading-relaxed mb-6">
                    {item.desc}
                  </p>
                </div>

                <div className="pt-4 border-t border-[#d4af37]/15 flex items-center justify-between text-[11px] font-mono text-[#9d9587]">
                  <span className="flex items-center gap-1.5 text-[#d1c9ba]">
                    <Check className="w-3.5 h-3.5 text-[#d4af37]" /> Available Daily
                  </span>
                  <span className="text-[#f5d061] group-hover:translate-x-1 transition-transform">
                    INSPECT ARSENAL →
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-14 w-full h-2 hazard-stripes border-y border-[#d4af37]/30" />
      </div>
    </section>
  );
}
