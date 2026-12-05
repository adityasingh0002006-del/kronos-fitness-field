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

export default function Home() {
  const [trialOpen, setTrialOpen] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<string>("TITAN POWERLIFTING");

  const handleOpenTrial = (planName?: string) => {
    if (planName) {
      setSelectedPlan(planName);
    }
    setTrialOpen(true);
  };

  const handleCloseTrial = () => {
    setTrialOpen(false);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#050506] text-[#f5f3ee]">
      <Navbar onOpenTrial={() => handleOpenTrial("JOIN THE CULT TRIAL")} />

      <main className="flex-1">
        <HeroSection onOpenTrial={() => handleOpenTrial("HERO FREE TRIAL")} />
        <StatsStrip />
        <TrainingPrograms onSelectProgram={(prog) => handleOpenTrial(prog)} />
        <Facilities />
        <Pricing onSelectPlan={(plan) => handleOpenTrial(plan)} />
        <LocationCard />
      </main>

      <Footer />

      <TrialModal
        isOpen={trialOpen}
        onClose={handleCloseTrial}
        defaultPlan={selectedPlan}
      />
    </div>
  );
}
