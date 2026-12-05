"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  Flame,
  Menu,
  X,
  Phone,
  ShieldAlert,
  ArrowUpRight,
  Shield,
  Workflow,
} from "lucide-react";

interface NavbarProps {
  onOpenTrial: () => void;
}

export default function Navbar({ onOpenTrial }: NavbarProps) {
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMobileMenuOpen(false);
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, []);

  const navLinks = [
    { name: "TRAINING", href: "#training" },
    { name: "FACILITIES", href: "#facilities" },
    { name: "LOCATION", href: "#location" },
    { name: "MEMBERSHIP", href: "#membership" },
  ];

  return (
    <>
      {/* Top Luxury Gold & Black Status Ribbon */}
      <div className="bg-[#070709] border-b border-[#d4af37]/20 text-[11px] font-mono py-1.5 px-4 flex items-center justify-between text-[#9d9587]">
        <div className="flex items-center gap-2">
          <span className="inline-block w-2 h-2 bg-[#f5d061] animate-pulse rounded-sm" />
          <span className="text-[#f5d061] font-bold tracking-wider">
            KANPUR BATTLEGROUND ACTIVE
          </span>
          <span className="hidden sm:inline text-[#6e675c]">//</span>
          <span className="hidden sm:inline">5:00 AM – 10:00 PM DAILY</span>
        </div>
        <div className="flex items-center gap-4">
          <a
            href="tel:+919580650262"
            className="flex items-center gap-1 hover:text-[#f5d061] transition-colors"
          >
            <Phone className="w-3 h-3 text-[#d4af37]" />
            <span className="font-semibold text-[#e7e2d8]">+91 95806 50262</span>
          </a>
          <span className="hidden md:inline-flex items-center gap-1 bg-[#18140c] text-[#f5d061] px-2 py-0.5 border border-[#d4af37]/35 text-[9px] font-bold uppercase tracking-wider">
            <Workflow className="w-2.5 h-2.5" />
            n8n AUTOMATED
          </span>
        </div>
      </div>

      {/* Main 3D Obsidian & Gold Navbar */}
      <header
        className={`sticky top-0 z-50 transition-all duration-300 ${
          scrolled
            ? "bg-[#050506]/95 backdrop-blur-md border-b border-[#d4af37]/35 shadow-[0_14px_40px_rgba(0,0,0,0.95)]"
            : "bg-[#050506]/85 backdrop-blur-sm border-b border-[#d4af37]/20"
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
          {/* Brand Logo */}
          <Link href="/" className="flex items-center gap-3 group">
            <div className="w-10 h-10 bg-gradient-to-br from-[#fcf6ba] via-[#d4af37] to-[#8a6419] flex items-center justify-center clip-chamfer shadow-[0_6px_18px_rgba(212,175,55,0.35)] group-hover:scale-105 transition-transform">
              <Flame className="w-6 h-6 text-black fill-black" />
            </div>
            <div className="flex flex-col">
              <div className="font-bebas text-2xl sm:text-3xl tracking-widest text-[#f5f3ee] leading-none flex items-center gap-2">
                <span>KRONOS</span>
                <span className="text-gold-metallic">FITNESS</span>
                <span className="text-[10px] bg-[#16140f] text-[#f5d061] px-1.5 py-0.5 font-mono border border-[#d4af37]/35">
                  FIELD
                </span>
              </div>
              <span className="font-mono text-[9px] text-[#9d9587] tracking-[0.25em] uppercase mt-0.5">
                KANPUR // 24K RAW IRON BATTLEGROUND
              </span>
            </div>
          </Link>

          {/* Desktop Nav Links */}
          <nav className="hidden md:flex items-center gap-8">
            {navLinks.map((link) => (
              <a
                key={link.name}
                href={link.href}
                className="font-bebas text-lg tracking-wider text-[#9d9587] hover:text-[#f5d061] transition-colors relative group py-1"
              >
                {link.name}
                <span className="absolute bottom-0 left-0 w-0 h-0.5 bg-gradient-to-r from-[#d4af37] to-[#fcf6ba] group-hover:w-full transition-all duration-300" />
              </a>
            ))}
          </nav>

          {/* Top-Right Action Suite: Free Trial + Owner / Admin Command ONLY */}
          <div className="flex items-center gap-3">
            <button
              onClick={onOpenTrial}
              className="hidden lg:inline-flex items-center gap-2 px-5 py-2.5 btn-3d-gold font-bebas text-lg tracking-wider clip-chamfer cursor-pointer"
            >
              <ShieldAlert className="w-4 h-4" />
              <span>JOIN THE CULT</span>
              <ArrowUpRight className="w-4 h-4" />
            </button>

            <Link
              href="/admin/login"
              className="hidden sm:inline-flex items-center gap-2 px-4 py-2.5 btn-3d-obsidian text-[#f5d061] hover:text-white font-bebas text-lg tracking-wider clip-chamfer-sm"
              id="portal-link-admin"
            >
              <Shield className="w-4 h-4 text-[#d4af37]" />
              <span>OWNER COMMAND</span>
            </Link>

            {/* Mobile Hamburger Button */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden p-2.5 bg-[#121216] border border-[#d4af37]/35 text-[#f5d061] hover:text-white transition-colors clip-chamfer-sm"
              aria-label="Toggle navigation menu"
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden bg-[#070709] border-b border-[#d4af37]/25 px-4 pt-4 pb-6 space-y-4">
            <div className="grid grid-cols-1 gap-2">
              {navLinks.map((link) => (
                <a
                  key={link.name}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="px-4 py-3 bg-[#101014] border-l-2 border-[#d4af37] font-bebas text-xl text-[#f5f3ee] hover:bg-[#17161d] flex items-center justify-between"
                >
                  <span>{link.name}</span>
                  <span className="text-xs font-mono text-[#9d9587]">
                    // 0{navLinks.indexOf(link) + 1}
                  </span>
                </a>
              ))}
            </div>

            <div className="pt-2 border-t border-[#d4af37]/20 space-y-2.5">
              <Link
                href="/admin/login"
                onClick={() => setMobileMenuOpen(false)}
                className="w-full py-3 px-4 btn-3d-obsidian text-[#f5d061] font-bebas text-xl tracking-wider flex items-center justify-between clip-chamfer-sm"
              >
                <span className="flex items-center gap-2">
                  <Shield className="w-4 h-4 text-[#d4af37]" />
                  <span>OWNER / ADMIN COMMAND</span>
                </span>
                <span className="text-xs font-mono">&rarr;</span>
              </Link>

              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenTrial();
                }}
                className="w-full py-3.5 btn-3d-gold font-bebas text-2xl tracking-wider clip-chamfer flex items-center justify-center gap-2 cursor-pointer"
              >
                <ShieldAlert className="w-5 h-5" />
                <span>JOIN THE CULT // START TRIAL</span>
              </button>
            </div>
          </div>
        )}
      </header>
    </>
  );
}
