"use client";

import React, { useState } from "react";
import Navbar from "@/components/Navbar";
import HeroSection from "@/components/HeroSection";
import StatsStrip from "@/components/StatsStrip";
import TrainingPrograms from "@/components/TrainingPrograms";
import Facilities from "@/components/Facilities";
import LocationCard from "@/components/LocationCard";
import Pricing from "@/components/Pricing";
import Footer from "@/components/Footer";
import TrialModal from "@/components/TrialModal";
import {
  TRIAL_PASS_WHATSAPP_MESSAGE,
  buildPlanWhatsAppMessage,
  buildProgramWhatsAppMessage,
  buildWhatsAppUrl,
} from "@/lib/whatsapp";

export default function Home() {
  const [modalOpen, setModalOpen] = useState(false);
  const [modalTitle, setModalTitle] = useState("1-DAY TRIAL PASS // WHATSAPP");
  const [modalSubtitle, setModalSubtitle] = useState(
    "Message the KRONOS owner directly on WhatsApp. Show the owner's APPROVED reply at the gym desk when you arrive."
  );
  const [modalMessage, setModalMessage] = useState(TRIAL_PASS_WHATSAPP_MESSAGE);

  const openWhatsAppOrFallback = (
    message: string,
    title: string,
    subtitle: string
  ) => {
    const whatsappUrl = buildWhatsAppUrl(message);
    if (whatsappUrl) {
      const opened = window.open(whatsappUrl, "_blank", "noopener,noreferrer");
      if (opened) {
        return;
      }
    }
    setModalMessage(message);
    setModalTitle(title);
    setModalSubtitle(subtitle);
    setModalOpen(true);
  };

  const handleOpenTrial = () => {
    openWhatsAppOrFallback(
      TRIAL_PASS_WHATSAPP_MESSAGE,
      "1-DAY TRIAL PASS // WHATSAPP",
      "Message the KRONOS owner directly on WhatsApp. Show the owner's APPROVED reply at the gym desk when you arrive."
    );
  };

  const handleSelectProgram = (programName: string) => {
    openWhatsAppOrFallback(
      buildProgramWhatsAppMessage(programName),
      `TRIAL ENQUIRY // ${programName}`,
      "Send this message on WhatsApp to schedule your 1-day trial session with the owner."
    );
  };

  const handleSelectPlan = (planTitle: string, duration: string) => {
    openWhatsAppOrFallback(
      buildPlanWhatsAppMessage(planTitle, duration),
      `MEMBERSHIP ENQUIRY // ${planTitle}`,
      "Connect directly with the KRONOS owner on WhatsApp for fee details and joining."
    );
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#050506] text-[#f5f3ee]">
      <Navbar onOpenTrial={handleOpenTrial} />

      <main className="flex-1">
        <HeroSection onOpenTrial={handleOpenTrial} />
        <StatsStrip />
        <TrainingPrograms onSelectProgram={handleSelectProgram} />
        <Facilities />
        <Pricing
          onSelectPlan={handleSelectPlan}
          onRequestTrial={handleOpenTrial}
        />
        <LocationCard />
      </main>

      <Footer />

      <TrialModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        message={modalMessage}
        title={modalTitle}
        subtitle={modalSubtitle}
      />
    </div>
  );
}
