"use client";

import React, { useState } from "react";
import {
  X,
  Flame,
  ShieldAlert,
  MessageSquare,
  Ticket,
  User,
  Phone,
  Clock,
  Dumbbell,
  Workflow,
} from "lucide-react";
import confetti from "canvas-confetti";
import {
  dispatchN8nEvent,
  getN8nConfig,
  getTrialRequests,
  saveTrialRequests,
} from "@/lib/kronos-store";

interface TrialModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultPlan?: string;
}

export default function TrialModal({ isOpen, onClose, defaultPlan }: TrialModalProps) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [timeSlot, setTimeSlot] = useState("05:00 AM - 08:00 AM (Dawn Iron)");
  const [discipline, setDiscipline] = useState(defaultPlan || "TITAN POWERLIFTING");
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [recruitId, setRecruitId] = useState("");
  const [n8nStatus, setN8nStatus] = useState<string>("Dispatching to n8n...");

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim()) return;

    const randomId = `KRN-${Math.floor(1000 + Math.random() * 9000)}-${new Date().getFullYear()}`;
    const newRequest = {
      id: randomId,
      name: name.trim(),
      phone: phone.trim(),
      timeSlot,
      discipline,
      status: "Pending" as const,
      requestedAt: new Date().toISOString(),
    };

    saveTrialRequests([newRequest, ...getTrialRequests()]);
    setRecruitId(randomId);
    setIsSubmitted(true);

    try {
      confetti({
        particleCount: 80,
        spread: 70,
        origin: { y: 0.6 },
        colors: ["#d4af37", "#fcf6ba", "#b38728"],
      });
    } catch {
      // ignore
    }

    const config = getN8nConfig();
    if (config.autoTriggerTrials) {
      const log = await dispatchN8nEvent(
        "trial_requested",
        {
          recruitId: randomId,
          name: newRequest.name,
          phone: newRequest.phone,
          timeSlot: newRequest.timeSlot,
          discipline: newRequest.discipline,
          source: "kronos_website_trial_modal",
        },
        `Lead captured: ${newRequest.name} (${newRequest.phone})`
      );
      setN8nStatus(
        log.status === "success"
          ? "Synced to n8n Automation Pipeline"
          : log.status === "simulated"
          ? "Logged in n8n Telemetry (Ready for live webhook)"
          : "Queued locally (Check n8n webhook)"
      );
    } else {
      setN8nStatus("Saved to Owner Dashboard");
    }
  };

  const handleResetAndClose = () => {
    setIsSubmitted(false);
    setName("");
    setPhone("");
    onClose();
  };

  const whatsappMessage = `Hi KRONOS Fitness Field! I claimed my Free Battle Pass (Recruit ID: ${recruitId}). Name: ${name}, Phone: ${phone}, Time Slot: ${timeSlot}, Track: ${discipline}. See you on the battleground!`;
  const whatsappUrl = `https://wa.me/919580650262?text=${encodeURIComponent(whatsappMessage)}`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/85 backdrop-blur-md">
      <div className="relative w-full max-w-lg card-3d-gold border-2 border-[#d4af37] clip-chamfer p-6 sm:p-8 box-glow-gold">
        <button
          onClick={handleResetAndClose}
          className="absolute top-4 right-4 p-2 bg-[#141418] border border-[#d4af37]/30 text-[#9d9587] hover:text-black hover:bg-[#f5d061] transition-colors clip-chamfer-sm cursor-pointer"
          aria-label="Close modal"
        >
          <X className="w-5 h-5" />
        </button>

        {!isSubmitted ? (
          <div>
            <div className="flex items-center gap-2 mb-2">
              <div className="w-8 h-8 bg-gradient-to-br from-[#fcf6ba] to-[#b38728] text-black flex items-center justify-center clip-chamfer-sm">
                <Flame className="w-5 h-5 fill-black" />
              </div>
              <span className="font-mono text-xs text-[#f5d061] tracking-widest uppercase">
                ENLISTMENT PROTOCOL // 1-DAY PASS
              </span>
            </div>

            <h3 className="font-bebas text-3xl sm:text-4xl text-[#f5f3ee] tracking-wider uppercase mb-1">
              CLAIM YOUR <span className="text-gold-metallic">BATTLE PASS</span>
            </h3>
            <p className="text-xs font-mono text-[#9d9587] mb-6">
              Step inside KRONOS Fitness Field for a no-bullsh*t raw iron training session.
            </p>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-mono uppercase text-[#e7e2d8] tracking-wider mb-1.5 flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5 text-[#d4af37]" /> Warrior Full Name
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Vikram Singh"
                  className="w-full px-4 py-3 bg-[#09090c] border border-[#d4af37]/30 text-[#f5f3ee] font-medium focus:border-[#f5d061] focus:outline-none clip-chamfer-sm text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-mono uppercase text-[#e7e2d8] tracking-wider mb-1.5 flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 text-[#f5d061]" /> Phone Number (WhatsApp Enabled)
                </label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="w-full px-4 py-3 bg-[#09090c] border border-[#d4af37]/30 text-[#f5f3ee] font-medium focus:border-[#f5d061] focus:outline-none clip-chamfer-sm text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-mono uppercase text-[#e7e2d8] tracking-wider mb-1.5 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-[#d4af37]" /> Preferred Deployment Slot
                </label>
                <select
                  value={timeSlot}
                  onChange={(e) => setTimeSlot(e.target.value)}
                  className="w-full px-4 py-3 bg-[#09090c] border border-[#d4af37]/30 text-[#e7e2d8] font-medium focus:border-[#f5d061] focus:outline-none clip-chamfer-sm text-sm"
                >
                  <option>05:00 AM - 08:00 AM (Dawn Iron)</option>
                  <option>08:00 AM - 11:30 AM (Mid-Morning Surge)</option>
                  <option>04:00 PM - 07:00 PM (Prime Power Hour)</option>
                  <option>07:00 PM - 10:00 PM (Night Iron Protocol)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-mono uppercase text-[#e7e2d8] tracking-wider mb-1.5 flex items-center gap-1.5">
                  <Dumbbell className="w-3.5 h-3.5 text-[#d4af37]" /> Training Focus
                </label>
                <select
                  value={discipline}
                  onChange={(e) => setDiscipline(e.target.value)}
                  className="w-full px-4 py-3 bg-[#09090c] border border-[#d4af37]/30 text-[#e7e2d8] font-medium focus:border-[#f5d061] focus:outline-none clip-chamfer-sm text-sm"
                >
                  <option>TITAN POWERLIFTING (Squat/Bench/Deadlift)</option>
                  <option>HARDCORE HYPERTROPHY (Bodybuilding)</option>
                  <option>TACTICAL CONDITIONING (Sleds/Turf)</option>
                  <option>COMBAT STRENGTH &amp; GRIP</option>
                  <option>GENERAL HEALTH &amp; SHREDDING</option>
                </select>
              </div>

              <button
                type="submit"
                className="w-full mt-6 py-4 btn-3d-gold font-bebas text-2xl tracking-widest uppercase clip-chamfer flex items-center justify-center gap-2 cursor-pointer"
              >
                <ShieldAlert className="w-5 h-5" />
                <span>GENERATE BATTLE PASS</span>
              </button>

              <div className="text-center text-[10px] font-mono text-[#9d9587]">
                100% Free • No Credit Card Required • Instant n8n Dispatch
              </div>
            </form>
          </div>
        ) : (
          <div className="space-y-6 text-center">
            <div className="w-16 h-16 bg-gradient-to-br from-[#fcf6ba] to-[#b38728] text-black mx-auto flex items-center justify-center clip-chamfer box-glow-gold">
              <Ticket className="w-8 h-8" />
            </div>

            <div>
              <div className="inline-block bg-emerald-950/60 text-emerald-400 border border-emerald-500/40 px-3 py-1 text-xs font-mono uppercase tracking-wider mb-2">
                ✓ REQUEST SENT FOR APPROVAL
              </div>
              <h3 className="font-bebas text-4xl text-[#f5f3ee] tracking-wider uppercase">
                WELCOME TO THE CULT, {name.toUpperCase()}
              </h3>
              <p className="text-xs font-mono text-[#9d9587] mt-1">
                Your 1-Day Trial Pass request is queued in the Owner Command Center.
              </p>
              <div className="mt-2 inline-flex items-center gap-1.5 text-[11px] font-mono text-[#f5d061] bg-[#16130b] px-2.5 py-1 border border-[#d4af37]/30">
                <Workflow className="w-3.5 h-3.5" />
                <span>{n8nStatus}</span>
              </div>
            </div>

            <div className="bg-[#09090c] border-2 border-dashed border-[#d4af37] p-5 clip-chamfer-sm text-left space-y-3 relative overflow-hidden">
              <div className="flex items-center justify-between border-b border-[#d4af37]/20 pb-2">
                <span className="font-bebas text-xl text-[#f5d061]">KRONOS BATTLE PASS</span>
                <span className="font-mono text-xs font-bold text-[#f5f3ee] bg-[#17161d] px-2 py-0.5 border border-[#d4af37]/30">
                  {recruitId}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs font-mono">
                <div>
                  <span className="text-[#6e675c] text-[10px] block">WARRIOR</span>
                  <span className="text-[#f5f3ee] font-semibold">{name}</span>
                </div>
                <div>
                  <span className="text-[#6e675c] text-[10px] block">PHONE</span>
                  <span className="text-[#f5f3ee] font-semibold">{phone}</span>
                </div>
                <div>
                  <span className="text-[#6e675c] text-[10px] block">SLOT</span>
                  <span className="text-[#e7e2d8]">{timeSlot.split(" ")[0]}</span>
                </div>
                <div>
                  <span className="text-[#6e675c] text-[10px] block">VENUE</span>
                  <span className="text-[#f5d061]">270 Bhaba Nagar, Kanpur</span>
                </div>
              </div>

              <div className="pt-2 flex flex-col items-center gap-1 border-t border-[#d4af37]/20">
                <div className="w-full h-8 flex items-center justify-between gap-1 px-2 opacity-80">
                  {Array.from({ length: 36 }).map((_, i) => (
                    <div
                      key={i}
                      className={`h-full ${
                        i % 3 === 0 ? "w-1 bg-[#d4af37]" : i % 2 === 0 ? "w-0.5 bg-[#fcf6ba]" : "w-1.5 bg-zinc-700"
                      }`}
                    />
                  ))}
                </div>
                <div className="font-mono text-[9px] text-[#9d9587] tracking-[0.3em]">
                  {recruitId} // PRESENT AT DESK
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-3.5 bg-[#25D366] hover:bg-[#20bd5a] text-black font-bebas text-xl tracking-wider uppercase clip-chamfer-sm transition-all flex items-center justify-center gap-2 font-bold"
              >
                <MessageSquare className="w-5 h-5" />
                <span>CONFIRM ON WHATSAPP (+91 95806 50262)</span>
              </a>

              <button
                onClick={handleResetAndClose}
                className="w-full py-3 btn-3d-obsidian text-[#e7e2d8] font-bebas text-lg tracking-wider uppercase clip-chamfer-sm cursor-pointer"
              >
                CLOSE DISPATCH
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
