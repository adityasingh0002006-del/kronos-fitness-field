"use client";

import React, { useState } from "react";
import {
  MapPin,
  Phone,
  Clock,
  Navigation,
  Compass,
  CheckCircle,
  ExternalLink,
  MessageSquare,
  Copy,
  Check,
} from "lucide-react";
import { TRIAL_PASS_WHATSAPP_MESSAGE, buildWhatsAppUrl } from "@/lib/whatsapp";

export default function LocationCard() {
  const [copied, setCopied] = useState(false);

  const address = "270 Bhaba Nagar, Sanigawan Rd, near Bank of Baroda ATM, Kanpur, Uttar Pradesh 208007";
  const phone = "+91 95806 50262";
  const googleMapsUrl = "https://www.google.com/maps/search/?api=1&query=270+Bhaba+Nagar+Sanigawan+Rd+near+Bank+of+Baroda+ATM+Kanpur";
  const whatsappUrl = buildWhatsAppUrl(TRIAL_PASS_WHATSAPP_MESSAGE);

  const handleCopyAddress = () => {
    navigator.clipboard.writeText(address);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <section id="location" className="py-20 lg:py-28 bg-[#050506] relative overflow-hidden">
      <div className="absolute inset-0 bg-tactical-grid opacity-20 pointer-events-none" />
      <div className="absolute -top-32 -left-32 w-80 h-80 bg-[#d4af37]/12 rounded-full blur-3xl pointer-events-none" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="text-center max-w-3xl mx-auto mb-16">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-[#121116] border border-[#d4af37]/30 text-xs font-mono text-[#f5d061] tracking-widest uppercase mb-3">
            <Compass className="w-3.5 h-3.5 text-[#d4af37]" />
            <span>HQ COORDINATES // PHYSICAL GROUND</span>
          </div>
          <h2 className="font-bebas text-5xl sm:text-6xl md:text-7xl tracking-tight uppercase text-[#f5f3ee] leading-none">
            LOCATE THE <span className="text-gold-metallic">BATTLEGROUND</span>
          </h2>
          <p className="text-[#9d9587] font-body text-sm sm:text-base mt-2">
            Situated on Sanigawan Road near Bank of Baroda ATM. Step into Kanpur&apos;s rawest strength arena.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left: Tactical Mission Dossier */}
          <div className="lg:col-span-6 card-3d-gold p-6 sm:p-8 clip-chamfer relative flex flex-col justify-between space-y-6">
            <div className="space-y-6">
              <div className="flex items-center justify-between border-b border-[#d4af37]/20 pb-4">
                <div>
                  <div className="font-bebas text-3xl text-[#f5f3ee] tracking-wider">
                    KRONOS FITNESS FIELD // HQ
                  </div>
                  <div className="font-mono text-xs text-[#f5d061] tracking-widest uppercase">
                    SECTOR: SANIGAWAN ROAD, KANPUR
                  </div>
                </div>
                <div className="w-3 h-3 bg-[#f5d061] rounded-full animate-ping" />
              </div>

              <div className="bg-[#0e0e13] border-l-4 border-[#d4af37] p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-mono tracking-wider text-[#9d9587] uppercase flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-[#d4af37]" /> EXACT PHYSICAL ADDRESS
                  </span>
                  <button
                    onClick={handleCopyAddress}
                    className="text-xs font-mono text-[#f5d061] hover:text-white flex items-center gap-1 transition-colors cursor-pointer"
                  >
                    {copied ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-400" /> Copied!
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" /> Copy
                      </>
                    )}
                  </button>
                </div>
                <p className="text-[#f5f3ee] font-medium text-sm sm:text-base leading-relaxed">
                  {address}
                </p>
                <div className="text-[11px] font-mono text-[#9d9587]">
                  Landmark: Exactly adjacent to Bank of Baroda ATM
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="bg-[#0e0e13] border border-[#d4af37]/25 p-4 clip-chamfer-sm">
                  <div className="flex items-center gap-2 text-xs font-mono text-[#f5d061] mb-1">
                    <Clock className="w-4 h-4" />
                    <span>MORNING SHIFT</span>
                  </div>
                  <div className="font-bebas text-2xl text-[#f5f3ee]">05:00 AM – 11:30 AM</div>
                  <div className="text-[11px] font-mono text-[#9d9587] mt-1">
                    Peak Powerlifting &amp; Empty Bars
                  </div>
                </div>

                <div className="bg-[#0e0e13] border border-[#d4af37]/25 p-4 clip-chamfer-sm">
                  <div className="flex items-center gap-2 text-xs font-mono text-[#d4af37] mb-1">
                    <Clock className="w-4 h-4" />
                    <span>EVENING SHIFT</span>
                  </div>
                  <div className="font-bebas text-2xl text-[#f5f3ee]">04:00 PM – 10:00 PM</div>
                  <div className="text-[11px] font-mono text-[#9d9587] mt-1">
                    Hypertrophy &amp; High-Octane Pump
                  </div>
                </div>
              </div>

              <div className="space-y-2 pt-2">
                {[
                  "Free dedicated two-wheeler and four-wheeler parking space",
                  "RO purified chilled water hydration station",
                  "Continuous high-output power backup for non-stop workouts",
                  "Air-conditioned & high-velocity industrial cooling fans",
                ].map((perk, i) => (
                  <div key={i} className="flex items-center gap-2 text-xs text-[#d1c9ba] font-mono">
                    <CheckCircle className="w-3.5 h-3.5 text-[#d4af37] shrink-0" />
                    <span>{perk}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-4 border-t border-[#d4af37]/20 flex flex-col sm:flex-row gap-3">
              <a
                href={`tel:${phone.replace(/\s+/g, "")}`}
                className="flex-1 py-3.5 px-4 btn-3d-gold font-bebas text-xl tracking-wider uppercase clip-chamfer-sm flex items-center justify-center gap-2"
              >
                <Phone className="w-4 h-4" />
                <span>CALL: {phone}</span>
              </a>

              {whatsappUrl ? (
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="py-3.5 px-5 btn-3d-obsidian text-[#f5d061] hover:bg-[#25D366] hover:text-black font-bebas text-xl tracking-wider uppercase clip-chamfer-sm flex items-center justify-center gap-2"
                >
                  <MessageSquare className="w-4 h-4" />
                  <span>WHATSAPP</span>
                </a>
              ) : (
                <span
                  title="Owner must configure NEXT_PUBLIC_GYM_WHATSAPP_NUMBER"
                  className="py-3.5 px-5 btn-3d-obsidian text-[#9d9587] font-bebas text-xl tracking-wider uppercase clip-chamfer-sm flex items-center justify-center gap-2 opacity-75 cursor-not-allowed"
                >
                  <MessageSquare className="w-4 h-4" />
                  <span>WHATSAPP UNCONFIGURED</span>
                </span>
              )}
            </div>
          </div>

          {/* Right: Radar & Map Viewport */}
          <div className="lg:col-span-6 card-3d-gold clip-chamfer overflow-hidden flex flex-col justify-between">
            <div className="bg-[#101014] px-4 py-3 border-b border-[#d4af37]/20 flex items-center justify-between text-xs font-mono">
              <div className="flex items-center gap-2 text-[#e7e2d8]">
                <Navigation className="w-4 h-4 text-[#f5d061] animate-spin" />
                <span className="font-bold">GRID GPS: 26.4172° N, 80.3789° E</span>
              </div>
              <span className="text-[#f5d061]">SATELLITE SYNC OK</span>
            </div>

            <div className="relative w-full h-[360px] sm:h-[420px] bg-[#08080a]">
              <iframe
                title="KRONOS Fitness Field Location Map"
                src="https://maps.google.com/maps?q=270+Bhaba+Nagar,+Sanigawan+Rd,+near+Bank+of+Baroda+ATM,+Kanpur&t=&z=16&ie=UTF8&iwloc=&output=embed"
                width="100%"
                height="100%"
                style={{ border: 0, filter: "invert(92%) hue-rotate(180deg) sepia(18%) contrast(1.15)" }}
                allowFullScreen={false}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                className="w-full h-full opacity-85 hover:opacity-100 transition-opacity"
              />

              <div className="absolute top-4 left-4 bg-[#070709]/92 backdrop-blur-sm border border-[#d4af37] p-3 text-xs font-mono text-[#e7e2d8] pointer-events-none max-w-xs">
                <div className="text-[#f5d061] font-bold uppercase flex items-center gap-1.5 mb-1">
                  <span className="w-2 h-2 bg-[#f5d061] rounded-full animate-ping" />
                  KRONOS FITNESS FIELD
                </div>
                <div className="text-[11px] text-[#9d9587]">
                  Near Bank of Baroda ATM, Sanigawan Road
                </div>
              </div>
            </div>

            <div className="p-4 bg-[#0e0e13] border-t border-[#d4af37]/20 flex items-center justify-between">
              <span className="text-xs font-mono text-[#9d9587]">
                Open in Google Maps for turn-by-turn navigation
              </span>
              <a
                href={googleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2 btn-3d-gold font-bebas text-lg tracking-wider clip-chamfer-sm"
              >
                <span>OPEN GPS DIRECTIONS</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
