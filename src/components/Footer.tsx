"use client";

import React from "react";
import { Flame, MapPin, Phone, Clock, ShieldAlert, ArrowUp } from "lucide-react";

export default function Footer() {
  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <footer className="bg-[#040405] border-t border-[#d4af37]/30 text-[#9d9587] relative overflow-hidden">
      <div className="w-full h-2 hazard-stripes border-b border-[#d4af37]/20" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 relative z-10">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10 mb-12">
          <div className="lg:col-span-2 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-br from-[#fcf6ba] via-[#d4af37] to-[#8a6419] flex items-center justify-center clip-chamfer shadow-[0_6px_18px_rgba(212,175,55,0.35)]">
                <Flame className="w-6 h-6 text-black fill-black" />
              </div>
              <span className="font-bebas text-3xl tracking-wider text-[#f5f3ee]">
                KRONOS <span className="text-gold-metallic">FITNESS FIELD</span>
              </span>
            </div>

            <p className="text-sm text-[#9d9587] max-w-sm leading-relaxed">
              Kanpur&apos;s hardcore raw iron battleground. Engineered for heavy lifting, powerlifting, athletic grit, and elite physical transformation.
            </p>

            <div className="p-3 bg-[#0c0c10] border-l-2 border-[#d4af37] text-[11px] font-mono text-[#9d9587] space-y-1">
              <div className="text-[#f5d061] font-bold flex items-center gap-1">
                <ShieldAlert className="w-3.5 h-3.5" /> BATTLEGROUND RULE #1:
              </div>
              <div>RE-RACK YOUR WEIGHTS. RESPECT THE WARRIORS AROUND YOU.</div>
            </div>
          </div>

          <div>
            <h4 className="font-bebas text-xl text-[#f5f3ee] tracking-wider mb-4 border-b border-[#d4af37]/20 pb-2">
              TACTICAL NAVIGATION
            </h4>
            <ul className="space-y-2.5 text-sm font-mono">
              <li>
                <a href="#training" className="hover:text-[#f5d061] transition-colors flex items-center gap-1.5">
                  <span className="text-[#8a6419]">//</span> Training Programs
                </a>
              </li>
              <li>
                <a href="#facilities" className="hover:text-[#f5d061] transition-colors flex items-center gap-1.5">
                  <span className="text-[#8a6419]">//</span> Iron Arsenal
                </a>
              </li>
              <li>
                <a href="#location" className="hover:text-[#f5d061] transition-colors flex items-center gap-1.5">
                  <span className="text-[#8a6419]">//</span> Location &amp; Map
                </a>
              </li>
              <li>
                <a href="#membership" className="hover:text-[#f5d061] transition-colors flex items-center gap-1.5">
                  <span className="text-[#8a6419]">//</span> Enlistment Plans
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-bebas text-xl text-[#f5f3ee] tracking-wider mb-4 border-b border-[#d4af37]/20 pb-2">
              HQ DISPATCH
            </h4>
            <ul className="space-y-3 text-xs font-mono">
              <li className="flex items-start gap-2">
                <MapPin className="w-4 h-4 text-[#d4af37] shrink-0 mt-0.5" />
                <span>270 Bhaba Nagar, Sanigawan Rd, near Bank of Baroda ATM, Kanpur, UP 208007</span>
              </li>
              <li className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-[#f5d061] shrink-0" />
                <a href="tel:+919580650262" className="hover:text-[#f5d061] font-bold text-[#e7e2d8]">
                  +91 95806 50262
                </a>
              </li>
              <li className="flex items-start gap-2">
                <Clock className="w-4 h-4 text-[#d4af37] shrink-0 mt-0.5" />
                <div>
                  <span className="text-[#e7e2d8]">05:00 AM – 10:00 PM</span>
                  <div className="text-[10px] text-[#6e675c]">Open 7 Days a Week</div>
                </div>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-bebas text-xl text-[#f5f3ee] tracking-wider mb-4 border-b border-[#d4af37]/20 pb-2">
              STATUS TELEMETRY
            </h4>
            <div className="space-y-3 font-mono text-xs">
              <div className="bg-[#0e0e13] p-3 border border-[#d4af37]/25 clip-chamfer-sm">
                <div className="text-[#f5d061] font-bold flex items-center gap-1.5 mb-1">
                  <span className="w-2 h-2 bg-[#f5d061] rounded-full animate-ping" />
                  ONLINE &amp; ACCEPTING RECRUITS
                </div>
                <div className="text-[10px] text-[#9d9587]">
                  Walk-ins, trial passes &amp; n8n automation active.
                </div>
              </div>

              <button
                onClick={scrollToTop}
                className="w-full py-2.5 btn-3d-obsidian text-[#f5d061] font-bebas text-base tracking-wider uppercase clip-chamfer-sm flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <span>BACK TO TOP</span>
                <ArrowUp className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        <div className="pt-8 border-t border-[#d4af37]/15 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs font-mono text-[#6e675c]">
          <div>
            © {new Date().getFullYear()} KRONOS FITNESS FIELD. ALL RIGHTS RESERVED. FORGED IN KANPUR.
          </div>
          <div className="flex items-center gap-4 text-[11px] text-[#9d9587]">
            <span>100% DISCIPLINE</span>
            <span>•</span>
            <span>ZERO EXCUSES</span>
            <span>•</span>
            <span>24K RAW IRON</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
