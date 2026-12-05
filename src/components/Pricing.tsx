"use client";

import React from "react";
import { Flame, Check, Shield, Zap, ArrowRight, ShieldCheck } from "lucide-react";

interface PricingProps {
  onSelectPlan: (planTitle: string, duration: string) => void;
  onRequestTrial: () => void;
}

export default function Pricing({ onSelectPlan, onRequestTrial }: PricingProps) {
  const plans = [
    {
      id: "1-month",
      title: "1 MONTH",
      price: "ENQUIRE",
      period: "MONTHLY ACCESS",
      subtitle: "FLEXIBLE MONTH-TO-MONTH RAW IRON ACCESS",
      popular: false,
      badge: "SHORT TERM",
      features: [
        "Full access 05:00 AM – 10:00 PM daily",
        "Olympic power platforms & 25m turf zone",
        "Dumbbells from 2.5KG up to 52.5KG",
        "Floor coach guidance & form checks",
      ],
      cta: "ENQUIRE ON WHATSAPP",
    },
    {
      id: "3-months",
      title: "3 MONTHS",
      price: "₹3,499",
      period: "QUARTERLY // TITAN PROTOCOL",
      subtitle: "THE SWEET SPOT FOR SERIOUS HYPERTROPHY & GAINS",
      popular: true,
      badge: "MOST DEPLOYED",
      features: [
        "Unrestricted access 0500 - 2200 daily",
        "Periodized strength & powerlifting program",
        "Nutritional macronutrient blueprint for Kanpur athletes",
        "Bi-weekly body composition & 1RM tracking",
        "Complimentary locker storage access",
      ],
      cta: "ENQUIRE FOR 3 MONTHS",
    },
    {
      id: "6-months",
      title: "6 MONTHS",
      price: "ENQUIRE",
      period: "HALF-YEAR // IRON DISCIPLINE",
      subtitle: "COMMITTED HALF-YEAR STRENGTH & CONDITIONING",
      popular: false,
      badge: "TRANSFORMATION",
      features: [
        "Unrestricted access 0500 - 2200 daily",
        "Structured hypertrophy & strength progression",
        "Trainer check-ins & routine recalibration",
        "Full powerlifting, turf & conditioning access",
      ],
      cta: "ENQUIRE ON WHATSAPP",
    },
    {
      id: "12-months",
      title: "12 MONTHS",
      price: "₹10,999",
      period: "ANNUAL // CULT WARRIOR",
      subtitle: "LIFELONG BROTHERHOOD OF HARDCORE IRON",
      popular: false,
      badge: "MAX VALUE",
      features: [
        "365 Days non-stop access (No blackouts)",
        "Dedicated VIP locker assignment",
        "Quarterly private masterclass with competition lifters",
        "Official KRONOS Raw Iron heavyweight tee",
        "Guest passes for 4 warrior sparring partners per year",
      ],
      cta: "ENQUIRE FOR 12 MONTHS",
    },
  ];

  return (
    <section id="membership" className="py-20 lg:py-28 bg-[#070709] relative overflow-hidden border-t border-[#d4af37]/20">
      <div className="absolute inset-0 bg-tactical-grid opacity-20 pointer-events-none" />
      <div className="absolute top-1/3 -left-32 w-80 h-80 bg-[#d4af37]/12 rounded-full blur-3xl pointer-events-none" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="text-center max-w-3xl mx-auto mb-16">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-[#121116] border border-[#d4af37]/30 text-xs font-mono text-[#f5d061] tracking-widest uppercase mb-3">
            <Shield className="w-3.5 h-3.5 text-[#d4af37]" />
            <span>COMMITTED ENLISTMENT // NO CONTRACT TRAPS</span>
          </div>
          <h2 className="font-bebas text-5xl sm:text-6xl md:text-7xl tracking-tight uppercase text-[#f5f3ee] leading-none">
            CHOOSE YOUR <span className="text-gold-metallic">ENLISTMENT</span>
          </h2>
          <p className="text-[#9d9587] font-body text-sm sm:text-base mt-2">
            Four membership durations tailored to your commitment: 1 Month, 3 Months, 6 Months, and 12 Months.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6 items-stretch">
          {plans.map((plan) => (
            <div
              key={plan.id}
              className={`relative card-3d-gold p-6 sm:p-7 clip-chamfer flex flex-col justify-between ${
                plan.popular
                  ? "xl:-translate-y-3 border-[#f5d061]/70 box-glow-gold"
                  : ""
              }`}
            >
              {plan.popular && (
                <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 btn-3d-gold font-bebas text-sm tracking-widest px-4 py-0.5 clip-chamfer-sm uppercase font-bold flex items-center gap-1.5">
                  <Flame className="w-3.5 h-3.5 fill-black" />
                  <span>WARRIOR CHOICE</span>
                </div>
              )}

              <div>
                <div className="flex items-center justify-between mb-4">
                  <span className="text-[10px] font-mono tracking-widest text-[#9d9587] uppercase">
                    {plan.badge}
                  </span>
                  <ShieldCheck className={`w-5 h-5 ${plan.popular ? "text-[#f5d061]" : "text-[#8a6419]"}`} />
                </div>

                <h3 className="font-bebas text-3xl sm:text-4xl text-[#f5f3ee] tracking-wider uppercase mb-1">
                  {plan.title}
                </h3>
                <p className="text-xs font-mono text-[#9d9587] tracking-tight mb-6">
                  {plan.subtitle}
                </p>

                <div className="bg-[#060608] p-4 border border-[#d4af37]/25 clip-chamfer-sm mb-6">
                  <div className="flex flex-wrap items-baseline gap-2">
                    <span className="font-bebas text-4xl sm:text-5xl text-gold-metallic tracking-tight leading-none">
                      {plan.price}
                    </span>
                    <span className="text-[11px] font-mono text-[#9d9587] uppercase">
                      / {plan.period}
                    </span>
                  </div>
                  <div className="text-[10px] font-mono text-[#6e675c] mt-1">
                    {plan.price === "ENQUIRE"
                      ? "Contact gym on WhatsApp for current fee details"
                      : "GST & Facilities Access Included"}
                  </div>
                </div>

                <div className="space-y-3 mb-8">
                  {plan.features.map((feat, fIdx) => (
                    <div key={fIdx} className="flex items-start gap-2.5 text-xs text-[#e7e2d8]">
                      <Check className="w-4 h-4 text-[#d4af37] shrink-0 mt-0.5" />
                      <span>{feat}</span>
                    </div>
                  ))}
                </div>
              </div>

              <button
                onClick={() => onSelectPlan(plan.title, plan.period)}
                className={`w-full py-4 font-bebas text-xl tracking-wider uppercase clip-chamfer-sm flex items-center justify-center gap-2 cursor-pointer ${
                  plan.popular
                    ? "btn-3d-gold"
                    : "btn-3d-obsidian text-[#f5d061] hover:text-white"
                }`}
              >
                <span>{plan.cta}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>

        <div className="mt-14 p-6 card-3d-gold clip-chamfer flex flex-col md:flex-row items-center justify-between gap-4 text-center md:text-left">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-[#1c180f] border border-[#d4af37]/40 text-[#f5d061] flex items-center justify-center shrink-0 clip-chamfer-sm">
              <Zap className="w-6 h-6" />
            </div>
            <div>
              <div className="font-bebas text-2xl text-[#f5f3ee] tracking-wider">
                100% UNCOMPROMISED DISCIPLINE GUARANTEE
              </div>
              <p className="text-xs text-[#9d9587] font-mono">
                Not sure yet? Request a 1-day trial pass directly with the owner on WhatsApp before joining.
              </p>
            </div>
          </div>
          <button
            onClick={onRequestTrial}
            className="px-6 py-2.5 btn-3d-gold font-bebas text-lg tracking-wider clip-chamfer-sm shrink-0 cursor-pointer"
          >
            CLAIM 1-DAY TRIAL PASS
          </button>
        </div>
      </div>
    </section>
  );
}
