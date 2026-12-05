"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ShieldAlert,
  ArrowLeft,
  UserCheck,
  AlertOctagon,
  CheckCircle2,
  Eye,
  EyeOff,
  Shield,
  KeyRound,
} from "lucide-react";

export default function AdminLoginPage() {
  const router = useRouter();
  const [adminId, setAdminId] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    setTimeout(() => {
      const cleanId = adminId.trim().toLowerCase();
      const cleanPass = password.trim();

      if (cleanId === "admin" && cleanPass === "kronos2026") {
        if (typeof window !== "undefined") {
          localStorage.setItem("kronos_staff_auth", "true");
          localStorage.setItem("kronos_staff_user", "Owner // Command Admin");
        }
        router.push("/admin");
      } else {
        setError("Access Denied. Unauthorized Personnel.");
        setLoading(false);
      }
    }, 350);
  };

  const handleFillDemo = () => {
    setAdminId("admin");
    setPassword("kronos2026");
    setError(null);
  };

  return (
    <div className="min-h-screen bg-[#050506] text-[#f5f3ee] flex flex-col justify-between relative overflow-hidden bg-tactical-grid selection:bg-[#d4af37] selection:text-black">
      {/* 24K Gold Ambient Glow Elements */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-4xl h-72 bg-[#d4af37]/12 blur-[140px] pointer-events-none" />
      <div className="absolute -bottom-24 -right-24 w-96 h-96 bg-[#b38728]/15 blur-[150px] pointer-events-none" />

      {/* Top Header Bar */}
      <header className="border-b border-[#d4af37]/25 bg-[#09090b]/90 backdrop-blur-md px-4 sm:px-8 py-3.5 flex items-center justify-between z-10">
        <Link
          href="/"
          className="flex items-center gap-2.5 text-[#9d9587] hover:text-[#f5d061] transition-colors group font-mono text-xs uppercase tracking-wider"
          id="staff-back-to-base-top"
        >
          <div className="w-7 h-7 bg-[#121216] border border-[#d4af37]/35 group-hover:border-[#f5d061] flex items-center justify-center transition-colors">
            <ArrowLeft className="w-3.5 h-3.5 group-hover:-translate-x-0.5 transition-transform" />
          </div>
          <span>&larr; Back to Base (Home)</span>
        </Link>

        <div className="flex items-center gap-2 font-mono text-[11px] text-[#9d9587]">
          <span className="w-2 h-2 rounded-full bg-[#f5d061] animate-ping" />
          <span className="text-[#f5d061] font-bold">OWNER COMMAND CLEARANCE</span>
          <span className="hidden sm:inline text-[#6e675c]">{"//"}</span>
          <span className="hidden sm:inline">n8n AUTOMATION ENABLED</span>
        </div>
      </header>

      {/* Center 3D Gold & Black Command Card */}
      <main className="flex-1 flex items-center justify-center px-4 py-12 sm:py-16 relative z-10">
        <div className="w-full max-w-md">
          <div className="relative card-3d-gold border-2 border-[#d4af37]/60 box-glow-gold clip-chamfer overflow-hidden">
            <div className="h-2 w-full hazard-stripes" />

            <div className="p-6 sm:p-8 pb-5 text-center border-b border-[#d4af37]/20 bg-[#0d0c09]/80">
              <div className="w-16 h-16 mx-auto mb-4 bg-gradient-to-br from-[#231d11] to-[#0a0a0c] border-2 border-[#d4af37] flex items-center justify-center clip-chamfer shadow-[0_0_25px_rgba(212,175,55,0.35)]">
                <ShieldAlert className="w-8 h-8 text-[#f5d061]" />
              </div>

              <div className="inline-block px-2.5 py-0.5 mb-2 bg-[#d4af37]/15 border border-[#d4af37]/45 text-[#f5d061] text-[10px] font-mono font-bold uppercase tracking-widest">
                OWNER CLEARANCE // RESTRICTED ACCESS
              </div>

              <h1 className="font-bebas text-3xl sm:text-4xl tracking-wider text-[#f5f3ee]">
                OWNER <span className="text-gold-metallic">COMMAND LOGIN</span>
              </h1>

              <p className="text-[#9d9587] text-xs sm:text-sm font-mono mt-1">
                KRONOS Fitness Field &amp; n8n Automation Control Gateway.
              </p>
            </div>

            <div className="p-6 sm:p-8 pt-6">
              {error && (
                <div
                  className="mb-6 p-3.5 bg-red-950/50 border border-red-500/60 text-red-300 flex items-center gap-3"
                  role="alert"
                >
                  <AlertOctagon className="w-5 h-5 shrink-0 text-red-400" />
                  <div className="text-xs font-mono font-bold tracking-wide">
                    {error}
                  </div>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-5">
                <div>
                  <label className="block text-xs font-mono font-bold text-[#e7e2d8] uppercase tracking-wider mb-2 flex items-center justify-between">
                    <span className="flex items-center gap-1.5">
                      <UserCheck className="w-3.5 h-3.5 text-[#d4af37]" />
                      Owner ID / Callsign
                    </span>
                    <span className="text-[10px] text-[#9d9587] font-normal">
                      DEMO: admin
                    </span>
                  </label>
                  <input
                    type="text"
                    required
                    value={adminId}
                    onChange={(e) => setAdminId(e.target.value)}
                    placeholder="admin"
                    className="w-full bg-[#09090c] border border-[#d4af37]/30 focus:border-[#f5d061] text-[#f5f3ee] px-4 py-3 font-mono text-sm tracking-wide placeholder-[#6e675c] outline-none transition-all"
                    id="admin-id-input"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono font-bold text-[#e7e2d8] uppercase tracking-wider mb-2 flex items-center justify-between">
                    <span className="flex items-center gap-1.5">
                      <KeyRound className="w-3.5 h-3.5 text-[#d4af37]" />
                      Secret Key / Password
                    </span>
                    <span className="text-[10px] text-[#9d9587] font-normal">
                      DEMO: kronos2026
                    </span>
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? "text" : "password"}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="kronos2026"
                      className="w-full bg-[#09090c] border border-[#d4af37]/30 focus:border-[#f5d061] text-[#f5f3ee] px-4 py-3 font-mono text-sm tracking-wide placeholder-[#6e675c] outline-none transition-all pr-12"
                      id="admin-password-input"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#9d9587] hover:text-[#f5d061] transition-colors p-1 cursor-pointer"
                      aria-label={showPassword ? "Hide secret key" : "Show secret key"}
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3.5 px-4 btn-3d-gold font-bebas text-2xl tracking-wider clip-chamfer flex items-center justify-center gap-2 disabled:opacity-50 mt-2 font-bold cursor-pointer"
                  id="admin-submit-btn"
                >
                  <Shield className="w-5 h-5" />
                  <span>
                    {loading ? "AUTHENTICATING OWNER..." : "ACCESS COMMAND CENTER"}
                  </span>
                </button>
              </form>

              <div className="mt-6 pt-4 border-t border-[#d4af37]/20">
                <button
                  type="button"
                  onClick={handleFillDemo}
                  className="w-full py-2.5 px-3 bg-[#12100b] hover:bg-[#1c180f] border border-dashed border-[#d4af37]/50 text-[#f5d061] hover:border-[#f5d061] text-xs font-mono flex items-center justify-center gap-2 transition-all cursor-pointer"
                  id="autofill-admin-btn"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Auto-Fill Owner Credentials (admin / kronos2026)</span>
                </button>
              </div>

              <div className="mt-6 text-center">
                <Link
                  href="/"
                  className="inline-flex items-center gap-2 text-[#9d9587] hover:text-[#f5d061] font-mono text-xs transition-colors py-1 group"
                  id="staff-back-to-base-link"
                >
                  <ArrowLeft className="w-3.5 h-3.5 group-hover:-translate-x-1 transition-transform text-[#d4af37]" />
                  <span>Back to Base (Return to Website)</span>
                </Link>
              </div>
            </div>
          </div>

          <div className="mt-4 text-center font-mono text-[10px] text-[#6e675c] tracking-wider uppercase">
            AUDIT LOGGED {"//"} OWNER ONLY {"//"} KRONOS COMMAND
          </div>
        </div>
      </main>

      <footer className="border-t border-[#d4af37]/20 bg-[#040405] py-3 px-4 text-center font-mono text-[11px] text-[#9d9587]">
        KRONOS COMMAND CENTER &copy; 2026 {"//"} OWNER ACCESS ONLY {"//"} SANIGAWAN RD, KANPUR
      </footer>
    </div>
  );
}
