"use client";

import React from "react";
import { Flame, Shield, ArrowRight, Crosshair, Dumbbell, MapPin } from "lucide-react";
import KronosHeroVisual from "@/components/KronosHeroVisual";

interface HeroSectionProps {
  onOpenTrial: () => void;
}

export default function HeroSection({ onOpenTrial }: HeroSectionProps) {
  return (
    <section className="relative min-h-[90vh] flex flex-col justify-between overflow-hidden bg-[#050506] pt-6 sm:pt-10 pb-14">
      {/* Architectural Obsidian Grid & Gold Dust Overlays */}
      <div className="absolute inset-0 bg-tactical-grid opacity-35 pointer-events-none" />
      <div className="absolute inset-0 bg-tactical-dots opacity-20 pointer-events-none" />

      {/* Warm 24K Gold Ambient Glow Orbs */}
      <div className="absolute top-12 -left-32 w-[420px] h-[420px] bg-[#b38728]/15 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute top-1/4 -right-32 w-[460px] h-[460px] bg-[#d4af37]/15 rounded-full blur-[140px] pointer-events-none" />

      {/* Main Content Container */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full relative z-10">
        {/* Top Status Badge */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-8">
          <div className="inline-flex items-center gap-2.5 px-4 py-1.5 bg-[#0e0e12]/90 border-l-4 border-[#d4af37] border-y border-r border-[#d4af37]/25 text-xs font-mono uppercase tracking-widest text-[#d1c9ba] shadow-[0_8px_24px_rgba(0,0,0,0.8)]">
            <span className="w-2 h-2 bg-[#f5d061] rounded-full animate-ping" />
            <span className="text-[#f5d061] font-bold">KANPUR DIVISION</span>
            <span className="text-[#6e675c]">|</span>
            <span>OP HOURS: 0500 - 2200 HRS</span>
          </div>

          <div className="hidden sm:flex items-center gap-2 text-xs font-mono text-[#9d9587] bg-[#0d0d11]/80 px-3.5 py-1.5 border border-[#d4af37]/20">
            <MapPin className="w-3.5 h-3.5 text-[#d4af37]" />
            <span>270 BHABA NAGAR, SANIGAWAN RD, KANPUR</span>
          </div>
        </div>

        {/* 2-Column 3D Gold & Black Hero */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          {/* Left Headlines & CTAs */}
          <div className="lg:col-span-6 text-center lg:text-left">
            <div className="inline-flex items-center justify-center lg:justify-start gap-2 mb-3 text-xs sm:text-sm font-mono tracking-[0.28em] uppercase text-[#d4af37] font-semibold">
              <Crosshair className="w-4 h-4 text-[#f5d061]" />
              <span>NO COMPROMISE // 100% RAW IRON</span>
            </div>

            <h1 className="font-bebas text-6xl sm:text-7xl md:text-8xl tracking-tight leading-[0.88] uppercase text-[#f5f3ee] text-glow-gold mb-5">
              FORGE YOUR <br />
              <span className="text-gold-metallic">INNER TITAN</span>
            </h1>

            <p className="max-w-xl mx-auto lg:mx-0 text-sm sm:text-base md:text-lg text-[#9d9587] font-body font-normal leading-relaxed tracking-wide mb-8">
              No excuses. Raw iron, hardcore discipline, and relentless strength at Kanpur&apos;s premier 24K battleground. Engineered for warriors who refuse to be mediocre.
            </p>

            {/* 3D Action CTA Buttons */}
            <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-4 sm:gap-5 mb-6">
              <button
                onClick={onOpenTrial}
                className="w-full sm:w-auto px-8 py-4 btn-3d-gold font-bebas text-2xl tracking-widest uppercase clip-chamfer flex items-center justify-center gap-3 group cursor-pointer"
              >
                <Flame className="w-6 h-6 fill-black" />
                <span>START FREE TRIAL</span>
                <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </button>

              <a
                href="#facilities"
                className="w-full sm:w-auto px-8 py-4 btn-3d-obsidian text-[#f5f3ee] hover:text-[#f5d061] font-bebas text-2xl tracking-widest uppercase clip-chamfer flex items-center justify-center gap-3"
              >
                <Dumbbell className="w-6 h-6 text-[#d4af37]" />
                <span>EXPLORE ARSENAL</span>
              </a>
            </div>

            {/* Credibility Callout */}
            <div className="inline-flex items-center gap-2 text-xs font-mono text-[#9d9587]">
              <Shield className="w-4 h-4 text-[#d4af37]" />
              <span>Zero Bullsh*t Policy • 4.6★ Rated on Google • First Session on the House</span>
            </div>
          </div>

          {/* Right Interactive 3D Gold & Black Kronos Artwork */}
          <div className="lg:col-span-6">
            <KronosHeroVisual />
          </div>
        </div>
      </div>

      {/* Bottom Gold Luxury Divider */}
      <div className="w-full h-2.5 hazard-stripes border-y border-[#d4af37]/30 mt-12" />
    </section>
  );
}
