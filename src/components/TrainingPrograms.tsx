"use client";

import React, { useState } from "react";
import { Dumbbell, Zap, Flame, CheckCircle2, ChevronRight } from "lucide-react";

interface TrainingProgramsProps {
  onSelectProgram: (programName: string) => void;
}

export default function TrainingPrograms({ onSelectProgram }: TrainingProgramsProps) {
  const [activeTab, setActiveTab] = useState<number>(0);

  const programs = [
    {
      id: "powerlifting",
      title: "TITAN POWERLIFTING",
      subtitle: "THE HOLY TRINITY: SQUAT // BENCH // DEADLIFT",
      description:
        "Engineered for pure maximal strength. Train on IPF-spec power bars, competition racks, and calibrated steel plates. Master technique under heavy loads.",
      specs: [
        { label: "PRIMARY FOCUS", val: "Maximal 1RM Force" },
        { label: "EQUIPMENT", val: "Eleiko Style Bars, Monolifts, Calibrated Iron" },
        { label: "INTENSITY", val: "95% - 105% RPE 9-10" },
      ],
      features: [
        "Specialized deadlift dead-zone platforms",
        "Liquid & block gym chalk freely available",
        "Heavy duty safety spotter arms & bands",
        "Powerlifting coach form critiques",
      ],
      tag: "STRENGTH MATRIX",
    },
    {
      id: "bodybuilding",
      title: "HARDCORE HYPERTROPHY",
      subtitle: "MAXIMUM MUSCULAR TENSION & SANGUINE PUMP",
      description:
        "Brutal high-volume bodybuilding protocol. Isolating every muscle fiber through mechanical tension, deep metabolic stress, and peak contraction.",
      specs: [
        { label: "PRIMARY FOCUS", val: "Hypertrophy & Symmetry" },
        { label: "EQUIPMENT", val: "Dumbbells to 52.5KG, Pin & Plate Machines" },
        { label: "INTENSITY", val: "Failure + Rest-Pause Sets" },
      ],
      features: [
        "Heavy dumbbells from 2.5KG up to 52.5KG",
        "Multi-grip lat pulldowns & chest supported rows",
        "Cable crossover towers & preacher stations",
        "Posing mirrors with high-contrast stage lighting",
      ],
      tag: "MUSCLE FORGE",
    },
    {
      id: "conditioning",
      title: "TACTICAL CONDITIONING",
      subtitle: "RELENTLESS STAMINA & COMBAT WORK CAPACITY",
      description:
        "High-output metabolic conditioning that builds unbreakable lung capacity and grit. Push prowlers, whip heavy battle ropes, and hammer tires.",
      specs: [
        { label: "PRIMARY FOCUS", val: "Aerobic / Anaerobic Power" },
        { label: "EQUIPMENT", val: "Heavy Sleds, Battle Ropes, Slam Balls" },
        { label: "INTENSITY", val: "VO2 Max Burst & Grit" },
      ],
      features: [
        "25-meter heavy duty synthetic turf track",
        "Heavy prowler sleds & dragging harness",
        "Assault air bikes & concept rowers",
        "Hammer & 150KG tractor tire flipping station",
      ],
      tag: "BATTLE ZONE",
    },
    {
      id: "strength-combat",
      title: "COMBAT STRENGTH PROTOCOL",
      subtitle: "EXPLOSIVE ROTATIONAL POWER & GRAPPLING CORE",
      description:
        "Specialized training for combat athletes, martial artists, and anyone demanding explosive hips, unyielding grip strength, and iron neck stability.",
      specs: [
        { label: "PRIMARY FOCUS", val: "Explosive Torque & Grip" },
        { label: "EQUIPMENT", val: "Fat Gripz, Trap Bars, Heavy Bags" },
        { label: "INTENSITY", val: "Rate of Force Development (RFD)" },
      ],
      features: [
        "Axle bars and thick grip pull-up arrays",
        "Heavy boxing punch bags & speed stations",
        "Rotational landmine thruster complexes",
        "Farmer walk handles with plate loading",
      ],
      tag: "WARRIOR PROTOCOL",
    },
  ];

  const active = programs[activeTab];

  return (
    <section id="training" className="py-20 lg:py-28 bg-[#050506] relative overflow-hidden">
      <div className="absolute inset-0 bg-tactical-grid opacity-20 pointer-events-none" />
      <div className="absolute -bottom-48 -left-48 w-96 h-96 bg-[#d4af37]/10 rounded-full blur-3xl pointer-events-none" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="text-center max-w-3xl mx-auto mb-16">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 bg-[#111014] border border-[#d4af37]/30 text-xs font-mono text-[#f5d061] uppercase tracking-widest mb-3">
            <Flame className="w-3.5 h-3.5 text-[#d4af37]" />
            <span>DISCIPLINE OVER MOTIVATION</span>
          </div>
          <h2 className="font-bebas text-5xl sm:text-6xl md:text-7xl tracking-tight uppercase text-[#f5f3ee]">
            TRAINING <span className="text-gold-metallic">PROGRAMS</span>
          </h2>
          <p className="text-[#9d9587] font-body text-sm sm:text-base mt-2">
            Engineered strictly for results. Select your discipline and prepare to be pushed beyond your self-imposed limitations.
          </p>
        </div>

        {/* 3D Selector Tabs */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 mb-10">
          {programs.map((prog, idx) => (
            <button
              key={prog.id}
              onClick={() => setActiveTab(idx)}
              className={`p-4 border text-left transition-all duration-300 clip-chamfer-sm cursor-pointer ${
                activeTab === idx
                  ? "bg-gradient-to-br from-[#1f1a0f] to-[#0d0d10] border-[#f5d061] shadow-[0_12px_28px_rgba(212,175,55,0.22)] -translate-y-0.5"
                  : "bg-[#0c0c0f] border-[#d4af37]/20 hover:border-[#d4af37]/50 text-[#9d9587]"
              }`}
            >
              <div className="text-[10px] font-mono tracking-widest text-[#9d9587] mb-1">
                MODULE 0{idx + 1}
              </div>
              <div
                className={`font-bebas text-lg sm:text-xl tracking-wider uppercase ${
                  activeTab === idx ? "text-[#f5d061]" : "text-[#e7e2d8]"
                }`}
              >
                {prog.title}
              </div>
            </button>
          ))}
        </div>

        {/* Active 3D Program Showcase Card */}
        <div className="card-3d-gold p-6 sm:p-10 clip-chamfer relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-1 gold-shimmer-line" />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 px-3 py-1 bg-[#18150e] border border-[#d4af37]/35 text-[11px] font-mono tracking-widest text-[#f5d061] uppercase">
                <Zap className="w-3.5 h-3.5 text-[#f5d061]" />
                <span>{active.tag}</span>
              </div>

              <div>
                <h3 className="font-bebas text-4xl sm:text-5xl md:text-6xl text-[#f5f3ee] tracking-tight uppercase leading-none">
                  {active.title}
                </h3>
                <p className="font-mono text-xs sm:text-sm text-[#d4af37] tracking-wider mt-1.5 uppercase font-semibold">
                  {active.subtitle}
                </p>
              </div>

              <p className="text-[#d1c9ba] text-sm sm:text-base leading-relaxed">
                {active.description}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                {active.features.map((feat, fIdx) => (
                  <div key={fIdx} className="flex items-start gap-2.5 text-xs text-[#e7e2d8]">
                    <CheckCircle2 className="w-4 h-4 text-[#d4af37] shrink-0 mt-0.5" />
                    <span>{feat}</span>
                  </div>
                ))}
              </div>

              <div className="pt-4 flex flex-wrap items-center gap-4">
                <button
                  onClick={() => onSelectProgram(active.title)}
                  className="px-6 py-3.5 btn-3d-gold font-bebas text-xl tracking-wider uppercase clip-chamfer-sm flex items-center gap-2 cursor-pointer"
                >
                  <Dumbbell className="w-5 h-5" />
                  <span>TRAIN THIS PROTOCOL</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
                <span className="text-xs font-mono text-[#9d9587]">
                  Coaching included with all active memberships
                </span>
              </div>
            </div>

            <div className="lg:col-span-5 bg-[#070709] border border-[#d4af37]/25 p-6 clip-chamfer-sm space-y-4 shadow-[inset_0_1px_0_rgba(252,246,186,0.12)]">
              <div className="flex items-center justify-between border-b border-[#d4af37]/20 pb-3">
                <span className="font-mono text-xs text-[#9d9587] tracking-wider">
                  SPECIFICATION TELEMETRY
                </span>
                <span className="text-xs font-mono text-[#f5d061]">STATUS: VERIFIED</span>
              </div>

              {active.specs.map((sp, sIdx) => (
                <div key={sIdx} className="space-y-1">
                  <div className="text-[10px] font-mono tracking-widest text-[#9d9587] uppercase">
                    {sp.label}
                  </div>
                  <div className="font-mono text-sm font-semibold text-[#f5f3ee] bg-[#121216] px-3 py-2.5 border-l-2 border-[#d4af37]">
                    {sp.val}
                  </div>
                </div>
              ))}

              <div className="pt-4 border-t border-[#d4af37]/20 flex items-center justify-between text-xs font-mono text-[#9d9587]">
                <span>LOCATION: MAIN COMBAT RIG</span>
                <span className="text-[#f5d061]">UNRESTRICTED ACCESS</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
