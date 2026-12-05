"use client";

import React from "react";
import { X, Flame, MessageSquare, Phone, MapPin, AlertTriangle } from "lucide-react";
import { buildWhatsAppUrl } from "@/lib/whatsapp";

interface TrialModalProps {
  isOpen: boolean;
  onClose: () => void;
  message: string;
  title?: string;
  subtitle?: string;
}

export default function TrialModal({
  isOpen,
  onClose,
  message,
  title = "1-DAY TRIAL PASS // WHATSAPP",
  subtitle = "Message the KRONOS owner directly on WhatsApp. Show the owner's APPROVED reply at the gym desk when you arrive.",
}: TrialModalProps) {
  if (!isOpen) return null;

  const whatsappUrl = buildWhatsAppUrl(message);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/85 backdrop-blur-md">
      <div className="relative w-full max-w-lg card-3d-gold border-2 border-[#d4af37] clip-chamfer p-6 sm:p-8 box-glow-gold">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 bg-[#141418] border border-[#d4af37]/30 text-[#9d9587] hover:text-black hover:bg-[#f5d061] transition-colors clip-chamfer-sm cursor-pointer"
          aria-label="Close modal"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="space-y-5">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-gradient-to-br from-[#fcf6ba] to-[#b38728] text-black flex items-center justify-center clip-chamfer-sm">
              <Flame className="w-5 h-5 fill-black" />
            </div>
            <span className="font-mono text-xs text-[#f5d061] tracking-widest uppercase">
              DIRECT OWNER CONVERSATION
            </span>
          </div>

          <div>
            <h3 className="font-bebas text-3xl sm:text-4xl text-[#f5f3ee] tracking-wider uppercase mb-1">
              {title}
            </h3>
            <p className="text-xs font-mono text-[#9d9587] leading-relaxed">
              {subtitle}
            </p>
          </div>

          {/* Prefilled WhatsApp Message Preview */}
          <div className="bg-[#09090c] border-2 border-dashed border-[#d4af37]/60 p-4 clip-chamfer-sm space-y-2">
            <div className="text-[10px] font-mono uppercase tracking-widest text-[#f5d061]">
              PREFILLED WHATSAPP MESSAGE
            </div>
            <p className="text-xs sm:text-sm font-mono text-[#e7e2d8] leading-relaxed">
              &ldquo;{message}&rdquo;
            </p>
          </div>

          {whatsappUrl ? (
            <div className="space-y-3">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={onClose}
                className="w-full py-4 bg-[#25D366] hover:bg-[#20bd5a] text-black font-bebas text-2xl tracking-wider uppercase clip-chamfer-sm transition-all flex items-center justify-center gap-2 font-bold"
              >
                <MessageSquare className="w-5 h-5" />
                <span>OPEN WHATSAPP &amp; SEND MESSAGE</span>
              </a>
              <p className="text-center text-[11px] font-mono text-[#9d9587]">
                Works with mobile WhatsApp and desktop WhatsApp Web. The owner will reply APPROVED or NOT APPROVED.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="bg-[#161209] border border-[#d4af37]/40 p-4 clip-chamfer-sm flex items-start gap-3 text-left">
                <AlertTriangle className="w-5 h-5 text-[#f5d061] shrink-0 mt-0.5" />
                <div className="text-xs font-mono text-[#d1c9ba] space-y-1">
                  <div className="text-[#f5d061] font-bold uppercase">
                    WhatsApp Number Not Configured
                  </div>
                  <p className="text-[#9d9587]">
                    The gym owner must set <code className="text-[#f5f3ee]">NEXT_PUBLIC_GYM_WHATSAPP_NUMBER</code> in the environment configuration. In the meantime, call the gym desk or visit in person.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <a
                  href="tel:+919580650262"
                  className="py-3.5 px-4 btn-3d-gold font-bebas text-xl tracking-wider uppercase clip-chamfer-sm flex items-center justify-center gap-2"
                >
                  <Phone className="w-4 h-4" />
                  <span>CALL GYM DESK</span>
                </a>
                <a
                  href="#location"
                  onClick={onClose}
                  className="py-3.5 px-4 btn-3d-obsidian text-[#f5d061] font-bebas text-xl tracking-wider uppercase clip-chamfer-sm flex items-center justify-center gap-2"
                >
                  <MapPin className="w-4 h-4" />
                  <span>VIEW LOCATION</span>
                </a>
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={onClose}
            className="w-full py-2.5 btn-3d-obsidian text-[#9d9587] hover:text-[#f5f3ee] font-bebas text-lg tracking-wider uppercase clip-chamfer-sm cursor-pointer"
          >
            CLOSE
          </button>
        </div>
      </div>
    </div>
  );
}
