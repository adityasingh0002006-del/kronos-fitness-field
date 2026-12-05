"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Flame,
  LogOut,
  Users,
  UserPlus,
  Shield,
  Edit2,
  Trash2,
  CheckCircle2,
  X,
  Search,
  Calendar,
  Utensils,
  Workflow,
} from "lucide-react";
import {
  Member,
  TrialRequest,
  getMembers,
  getTrialRequests,
  saveMembers,
  saveTrialRequests,
  INITIAL_SPLITS,
  INITIAL_MEALS,
  DEMO_MEMBERS,
  DaySplit,
  dispatchN8nEvent,
  getN8nConfig,
  getN8nLogs,
} from "@/lib/kronos-store";
import N8nAutomationHub from "@/components/admin/N8nAutomationHub";

export default function AdminDashboardPage() {
  const router = useRouter();
  const [authorized, setAuthorized] = useState(false);
  const [activeSection, setActiveSection] = useState<"operations" | "n8n">("operations");
  const [members, setMembers] = useState<Member[]>(() => {
    if (typeof window !== "undefined") {
      return getMembers();
    }
    return DEMO_MEMBERS;
  });
  const [trialRequests, setTrialRequests] = useState<TrialRequest[]>(() => getTrialRequests());
  const [n8nLogCount, setN8nLogCount] = useState<number>(() => getN8nLogs().length);
  const [searchQuery, setSearchQuery] = useState("");
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingMember, setEditingMember] = useState<Member | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // New Member Form State
  const [newName, setNewName] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [newPassword, setNewPassword] = useState("iron123");
  const [newTrainer, setNewTrainer] = useState("Coach Vikram");
  const [newDietStatus, setNewDietStatus] = useState<"Active" | "Pending" | "Inactive">("Active");
  const [newDietTitle, setNewDietTitle] = useState("High-Protein Muscle Protocol");
  const [newDietNotes, setNewDietNotes] = useState(
    "High protein meal schedule with eggs, oats, chicken/paneer, and whey."
  );
  const [splitMonday, setSplitMonday] = useState("Chest & Triceps");
  const [splitTuesday, setSplitTuesday] = useState("Back & Biceps");
  const [splitWednesday, setSplitWednesday] = useState("Legs");
  const [splitThursday, setSplitThursday] = useState("Shoulders & Abs");
  const [splitFriday, setSplitFriday] = useState("Arms");
  const [splitSaturday, setSplitSaturday] = useState("Conditioning");
  const [splitSunday, setSplitSunday] = useState("Rest");

  useEffect(() => {
    if (typeof window === "undefined") return;
    const isStaff = localStorage.getItem("kronos_staff_auth") === "true";
    if (!isStaff) {
      router.replace("/admin/login");
      return;
    }
    setAuthorized(true);
  }, [router]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 3500);
  };

  const handleLogout = () => {
    if (typeof window !== "undefined") {
      localStorage.removeItem("kronos_staff_auth");
      localStorage.removeItem("kronos_staff_user");
    }
    router.push("/");
  };

  const handleDeleteMember = (phone: string, name: string) => {
    if (window.confirm(`CONFIRM REMOVAL: Expel athlete "${name}" (${phone}) from KRONOS roster?`)) {
      const updated = members.filter((m) => m.phone !== phone);
      setMembers(updated);
      saveMembers(updated);
      showToast(`Athlete "${name}" removed from active roster.`);
    }
  };

  const handleTrialRequestDecision = async (requestId: string, status: "Allowed" | "Denied") => {
    const target = trialRequests.find((r) => r.id === requestId);
    const updated = trialRequests.map((request) =>
      request.id === requestId ? { ...request, status } : request
    );
    setTrialRequests(updated);
    saveTrialRequests(updated);
    showToast(`Day pass request ${status.toLowerCase()} successfully.`);

    const cfg = getN8nConfig();
    if (cfg.autoTriggerDecisions && target) {
      await dispatchN8nEvent(
        "trial_decision",
        {
          recruitId: target.id,
          name: target.name,
          phone: target.phone,
          timeSlot: target.timeSlot,
          discipline: target.discipline,
          decision: status,
        },
        `Trial pass ${status} for ${target.name} (${target.phone})`
      );
      setN8nLogCount(getN8nLogs().length);
    }
  };

  const handleCreateMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newPhone.trim()) return;

    if (members.some((m) => m.phone === newPhone.trim())) {
      alert(`Athlete with phone ${newPhone} already exists!`);
      return;
    }

    const customSplits: DaySplit[] = [
      { day: "Monday", target: splitMonday || "Chest & Triceps", focus: "Heavy Compound Warfare", exercises: INITIAL_SPLITS[0].exercises },
      { day: "Tuesday", target: splitTuesday || "Back & Biceps", focus: "Lat Width & Posterior Density", exercises: INITIAL_SPLITS[1].exercises },
      { day: "Wednesday", target: splitWednesday || "Legs", focus: "Quad Destruction & Hamstring Torque", exercises: INITIAL_SPLITS[2].exercises },
      { day: "Thursday", target: splitThursday || "Shoulders & Abs", focus: "Deltoid Boulder Caps & Core Shield", exercises: INITIAL_SPLITS[3].exercises },
      { day: "Friday", target: splitFriday || "Arms", focus: "Arm Pump Overload", exercises: INITIAL_SPLITS[4].exercises },
      { day: "Saturday", target: splitSaturday || "Conditioning", focus: "Metabolic Conditioning", exercises: INITIAL_SPLITS[5].exercises },
      { day: "Sunday", target: splitSunday || "Rest", focus: "Tissue Repair & Nutrition", exercises: INITIAL_SPLITS[6].exercises },
    ];

    const newMember: Member = {
      id: newPhone.trim(),
      name: newName.trim(),
      phone: newPhone.trim(),
      password: newPassword.trim() || "iron123",
      trainer: newTrainer,
      dietStatus: newDietStatus,
      dietPlanTitle: newDietTitle.trim() || "Active High-Protein Plan",
      dietNotes: newDietNotes.trim() || "Follow daily macro recommendations.",
      joinDate: new Date().toISOString().split("T")[0],
      splits: customSplits,
      meals: INITIAL_MEALS,
    };

    const updated = [newMember, ...members];
    setMembers(updated);
    saveMembers(updated);

    setNewName("");
    setNewPhone("");
    setNewPassword("iron123");
    setIsAddModalOpen(false);
    showToast(`Athlete "${newMember.name}" inducted & dispatched to n8n!`);

    const cfg = getN8nConfig();
    if (cfg.autoTriggerMembers) {
      await dispatchN8nEvent(
        "member_inducted",
        {
          name: newMember.name,
          phone: newMember.phone,
          trainer: newMember.trainer,
          dietStatus: newMember.dietStatus,
          dietPlanTitle: newMember.dietPlanTitle,
          dietNotes: newMember.dietNotes,
          weeklySplit: newMember.splits.map((s) => `${s.day}: ${s.target}`),
        },
        `Inducted new athlete: ${newMember.name} (${newMember.phone})`
      );
      setN8nLogCount(getN8nLogs().length);
    }
  };

  const handleUpdateMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMember) return;

    const updated = members.map((m) => (m.phone === editingMember.phone ? editingMember : m));
    setMembers(updated);
    saveMembers(updated);
    const saved = editingMember;
    setEditingMember(null);
    showToast(`Member profile for "${saved.name}" updated.`);

    const cfg = getN8nConfig();
    if (cfg.autoTriggerMembers) {
      await dispatchN8nEvent(
        "member_updated",
        {
          name: saved.name,
          phone: saved.phone,
          trainer: saved.trainer,
          dietStatus: saved.dietStatus,
          dietPlanTitle: saved.dietPlanTitle,
          dietNotes: saved.dietNotes,
        },
        `Updated athlete profile: ${saved.name}`
      );
      setN8nLogCount(getN8nLogs().length);
    }
  };

  const filteredMembers = members.filter(
    (m) =>
      m.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.phone.includes(searchQuery) ||
      m.trainer.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (!authorized) {
    return (
      <div className="min-h-screen bg-[#050506] text-[#f5d061] flex items-center justify-center font-mono text-xs">
        VERIFYING OWNER CLEARANCE...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#050506] text-[#f5f3ee] flex flex-col relative bg-tactical-grid selection:bg-[#d4af37] selection:text-black">
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-[#0d0c09] border-2 border-[#d4af37] text-[#f5d061] px-4 py-3 shadow-[0_14px_35px_rgba(0,0,0,0.95)] flex items-center gap-3 font-mono text-xs clip-chamfer-sm">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* TOP 3D GOLD & BLACK OWNER HEADER */}
      <header className="sticky top-0 z-40 bg-[#070709]/95 backdrop-blur-md border-b border-[#d4af37]/30 shadow-[0_15px_40px_rgba(0,0,0,0.9)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-3 group">
            <div className="w-10 h-10 bg-gradient-to-br from-[#fcf6ba] via-[#d4af37] to-[#8a6419] flex items-center justify-center clip-chamfer shadow-[0_6px_18px_rgba(212,175,55,0.35)]">
              <Shield className="w-6 h-6 text-black" />
            </div>
            <div className="flex flex-col">
              <div className="font-bebas text-xl sm:text-2xl tracking-wider text-[#f5f3ee] flex items-center gap-2">
                <span className="text-gold-metallic">OWNER COMMAND</span>
                <span className="text-[#6e675c]">|</span>
                <span>KRONOS FITNESS FIELD</span>
              </div>
              <span className="font-mono text-[9px] text-[#9d9587] tracking-widest uppercase -mt-0.5">
                ADMIN OPERATIONS &amp; n8n AUTOMATION HUB {"//"} KANPUR HQ
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-3 sm:gap-4">
            <div className="hidden sm:flex items-center gap-2 bg-[#16130b] border border-[#d4af37]/40 px-3 py-1.5 font-mono text-xs text-[#f5d061]">
              <span className="w-2 h-2 rounded-full bg-[#f5d061] animate-ping" />
              <span>OWNER ROOT ACCESS</span>
            </div>

            <button
              onClick={handleLogout}
              className="flex items-center gap-2 px-3.5 py-1.5 btn-3d-obsidian text-[#e7e2d8] hover:text-[#f5d061] font-mono text-xs uppercase tracking-wider clip-chamfer-sm cursor-pointer"
              id="admin-logout-btn"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>LOGOUT</span>
            </button>
          </div>
        </div>
        <div className="h-1.5 w-full hazard-stripes" />
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* STATS OVERVIEW CARDS */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="card-3d-gold p-4 clip-chamfer">
            <div className="text-[10px] font-mono text-[#9d9587] uppercase tracking-wider">
              TOTAL ATHLETES
            </div>
            <div className="font-bebas text-4xl text-gold-metallic mt-1 flex items-baseline justify-between">
              <span>{members.length}</span>
              <Users className="w-5 h-5 text-[#d4af37]" />
            </div>
            <div className="text-[11px] font-mono text-emerald-400 mt-1">
              Active Battle Roster
            </div>
          </div>

          <div className="card-3d-gold p-4 clip-chamfer">
            <div className="text-[10px] font-mono text-[#9d9587] uppercase tracking-wider">
              STAFF TRAINERS
            </div>
            <div className="font-bebas text-4xl text-[#f5f3ee] mt-1 flex items-baseline justify-between">
              <span>3 COACHES</span>
              <Shield className="w-5 h-5 text-[#d4af37]" />
            </div>
            <div className="text-[11px] font-mono text-[#9d9587] mt-1">
              Vikram, Rakesh &amp; Amit
            </div>
          </div>

          <div className="card-3d-gold p-4 clip-chamfer">
            <div className="text-[10px] font-mono text-[#9d9587] uppercase tracking-wider">
              ACTIVE DIET PLANS
            </div>
            <div className="font-bebas text-4xl text-[#f5f3ee] mt-1 flex items-baseline justify-between">
              <span>{members.filter((m) => m.dietStatus === "Active").length}</span>
              <Utensils className="w-5 h-5 text-[#f5d061]" />
            </div>
            <div className="text-[11px] font-mono text-[#9d9587] mt-1">
              High-Protein Protocols
            </div>
          </div>

          <div
            onClick={() => setActiveSection("n8n")}
            className="card-3d-gold p-4 clip-chamfer cursor-pointer"
          >
            <div className="text-[10px] font-mono text-[#9d9587] uppercase tracking-wider">
              n8n AUTOMATIONS
            </div>
            <div className="font-bebas text-4xl text-gold-metallic mt-1 flex items-baseline justify-between">
              <span>{n8nLogCount} RUNS</span>
              <Workflow className="w-5 h-5 text-[#f5d061]" />
            </div>
            <div className="text-[11px] font-mono text-[#f5d061] mt-1 flex items-center gap-1">
              <Flame className="w-3 h-3" /> Click to Manage Workflows
            </div>
          </div>
        </div>

        {/* SECTION TAB SWITCHER */}
        <div className="flex flex-wrap items-center gap-3 border-b border-[#d4af37]/20 pb-4">
          <button
            type="button"
            onClick={() => setActiveSection("operations")}
            className={`px-6 py-3 font-bebas text-xl tracking-wider clip-chamfer-sm flex items-center gap-2 cursor-pointer ${
              activeSection === "operations"
                ? "btn-3d-gold"
                : "btn-3d-obsidian text-[#9d9587] hover:text-[#f5d061]"
            }`}
          >
            <Users className="w-5 h-5" />
            <span>GYM OPERATIONS &amp; ROSTER</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSection("n8n")}
            className={`px-6 py-3 font-bebas text-xl tracking-wider clip-chamfer-sm flex items-center gap-2 cursor-pointer ${
              activeSection === "n8n"
                ? "btn-3d-gold"
                : "btn-3d-obsidian text-[#9d9587] hover:text-[#f5d061]"
            }`}
          >
            <Workflow className="w-5 h-5" />
            <span>n8n AUTOMATION HUB</span>
          </button>
        </div>

        {activeSection === "n8n" ? (
          <N8nAutomationHub
            members={members}
            onNotify={showToast}
            onLogsChange={(logs) => setN8nLogCount(logs.length)}
          />
        ) : (
          <>
            {/* CONTROLS BAR */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 card-3d-gold p-4 clip-chamfer">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-[#9d9587] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search member by name, phone or trainer..."
                  className="w-full bg-[#08080b] border border-[#d4af37]/30 text-[#f5f3ee] pl-10 pr-4 py-2 font-mono text-xs placeholder-[#6e675c] focus:outline-none focus:border-[#f5d061]"
                  id="admin-search-input"
                />
              </div>

              <button
                onClick={() => setIsAddModalOpen(true)}
                className="px-5 py-2.5 btn-3d-gold font-bebas text-xl tracking-wider clip-chamfer flex items-center justify-center gap-2 font-bold cursor-pointer"
                id="open-add-member-modal-btn"
              >
                <UserPlus className="w-5 h-5" />
                <span>ADD NEW MEMBER</span>
              </button>
            </div>

            {/* 1-DAY PASS REQUESTS */}
            <div className="card-3d-gold clip-chamfer overflow-hidden">
              <div className="p-4 sm:p-5 bg-[#0e0e13] border-b border-[#d4af37]/20 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Calendar className="w-5 h-5 text-[#f5d061]" />
                  <h3 className="font-bebas text-2xl tracking-wider text-[#f5f3ee]">
                    1-DAY PASS REQUESTS
                  </h3>
                </div>
                <span className="text-xs font-mono text-[#9d9587]">
                  {trialRequests.filter((request) => request.status === "Pending").length} PENDING REVIEW
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left font-mono text-xs">
                  <thead>
                    <tr className="bg-[#08080a] border-b border-[#d4af37]/20 text-[#9d9587] text-[11px] uppercase tracking-wider">
                      <th className="py-3.5 px-4 font-bold">Applicant</th>
                      <th className="py-3.5 px-4 font-bold">Phone</th>
                      <th className="py-3.5 px-4 font-bold">Preferred Slot</th>
                      <th className="py-3.5 px-4 font-bold">Focus</th>
                      <th className="py-3.5 px-4 font-bold">Status</th>
                      <th className="py-3.5 px-4 font-bold text-right">Decision</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#d4af37]/10">
                    {trialRequests.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-8 text-center text-[#6e675c] font-mono">
                          NO DAY PASS REQUESTS YET
                        </td>
                      </tr>
                    ) : (
                      trialRequests.map((request) => (
                        <tr key={request.id} className="hover:bg-[#131217] transition-colors">
                          <td className="py-4 px-4">
                            <div className="font-bebas text-xl text-[#f5f3ee]">{request.name}</div>
                            <div className="text-[10px] text-[#6e675c]">{request.id}</div>
                          </td>
                          <td className="py-4 px-4 text-[#e7e2d8]">{request.phone}</td>
                          <td className="py-4 px-4 text-[#e7e2d8]">{request.timeSlot}</td>
                          <td className="py-4 px-4 text-[#e7e2d8]">{request.discipline}</td>
                          <td className="py-4 px-4">
                            <span
                              className={`inline-flex items-center gap-1 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider border ${
                                request.status === "Allowed"
                                  ? "bg-emerald-950/60 border-emerald-500 text-emerald-400"
                                  : request.status === "Denied"
                                  ? "bg-red-950/60 border-red-500 text-red-400"
                                  : "bg-[#1e190d] border-[#d4af37] text-[#f5d061]"
                              }`}
                            >
                              {request.status}
                            </span>
                          </td>
                          <td className="py-4 px-4 text-right">
                            {request.status === "Pending" ? (
                              <div className="flex items-center justify-end gap-2">
                                <button
                                  onClick={() => handleTrialRequestDecision(request.id, "Allowed")}
                                  className="px-2.5 py-1.5 bg-emerald-950/60 hover:bg-emerald-600 text-emerald-400 hover:text-white border border-emerald-500/50 transition-colors clip-chamfer-sm cursor-pointer"
                                  title="Allow day pass"
                                >
                                  <CheckCircle2 className="w-3.5 h-3.5 inline mr-1" /> ALLOW
                                </button>
                                <button
                                  onClick={() => handleTrialRequestDecision(request.id, "Denied")}
                                  className="px-2.5 py-1.5 bg-red-950/60 hover:bg-red-600 text-red-400 hover:text-white border border-red-500/50 transition-colors clip-chamfer-sm cursor-pointer"
                                  title="Deny day pass"
                                >
                                  <X className="w-3.5 h-3.5 inline mr-1" /> DENY
                                </button>
                              </div>
                            ) : (
                              <span className="text-[#6e675c]">DECISION RECORDED</span>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* REGISTERED MEMBERS TABLE */}
            <div className="card-3d-gold clip-chamfer overflow-hidden">
              <div className="p-4 sm:p-5 bg-[#0e0e13] border-b border-[#d4af37]/20 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Users className="w-5 h-5 text-[#f5d061]" />
                  <h3 className="font-bebas text-2xl tracking-wider text-[#f5f3ee]">
                    REGISTERED ATHLETES ROSTER
                  </h3>
                </div>
                <span className="text-xs font-mono text-[#9d9587]">
                  SHOWING {filteredMembers.length} OF {members.length} ATHLETES
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left font-mono text-xs" id="members-table">
                  <thead>
                    <tr className="bg-[#08080a] border-b border-[#d4af37]/20 text-[#9d9587] text-[11px] uppercase tracking-wider">
                      <th className="py-3.5 px-4 font-bold">Athlete Name</th>
                      <th className="py-3.5 px-4 font-bold">Phone / Member ID</th>
                      <th className="py-3.5 px-4 font-bold">Assigned Trainer</th>
                      <th className="py-3.5 px-4 font-bold">Diet Status</th>
                      <th className="py-3.5 px-4 font-bold">Enrolled Date</th>
                      <th className="py-3.5 px-4 font-bold text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#d4af37]/10">
                    {filteredMembers.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-8 text-center text-[#6e675c] font-mono">
                          NO ATHLETES FOUND MATCHING QUERY
                        </td>
                      </tr>
                    ) : (
                      filteredMembers.map((m) => (
                        <tr key={m.phone} className="hover:bg-[#131217] transition-colors group">
                          <td className="py-4 px-4 font-semibold text-[#f5f3ee] group-hover:text-[#f5d061] transition-colors">
                            <div className="flex items-center gap-2">
                              <span className="w-2 h-2 rounded-full bg-[#d4af37]" />
                              <span className="font-bebas text-xl">{m.name}</span>
                            </div>
                          </td>

                          <td className="py-4 px-4 text-[#e7e2d8]">
                            <span className="px-2 py-1 bg-[#08080a] border border-[#d4af37]/25 text-[#e7e2d8]">
                              {m.phone}
                            </span>
                          </td>

                          <td className="py-4 px-4">
                            <span className="inline-flex items-center gap-1.5 text-[#e7e2d8] font-bold">
                              <Shield className="w-3.5 h-3.5 text-[#d4af37]" />
                              {m.trainer}
                            </span>
                          </td>

                          <td className="py-4 px-4">
                            <span
                              className={`inline-flex items-center gap-1 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider border ${
                                m.dietStatus === "Active"
                                  ? "bg-emerald-950/60 border-emerald-500 text-emerald-400"
                                  : m.dietStatus === "Pending"
                                  ? "bg-[#1e190d] border-[#d4af37] text-[#f5d061]"
                                  : "bg-zinc-900 border-zinc-700 text-zinc-400"
                              }`}
                            >
                              <CheckCircle2 className="w-3 h-3" />
                              {m.dietStatus}
                            </span>
                          </td>

                          <td className="py-4 px-4 text-[#9d9587]">
                            {m.joinDate || "2024-01-15"}
                          </td>

                          <td className="py-4 px-4 text-right">
                            <div className="flex items-center justify-end gap-2">
                              <button
                                onClick={() => setEditingMember(m)}
                                className="p-1.5 bg-[#16151c] hover:bg-[#f5d061] text-[#e7e2d8] hover:text-black border border-[#d4af37]/30 transition-colors clip-chamfer-sm cursor-pointer"
                                title="Edit Member"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => handleDeleteMember(m.phone, m.name)}
                                className="p-1.5 bg-[#191112] hover:bg-red-600 text-red-400 hover:text-white border border-red-500/40 transition-colors clip-chamfer-sm cursor-pointer"
                                title="Delete Member"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </main>

      {/* ADD NEW MEMBER MODAL */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm overflow-y-auto">
          <div className="relative w-full max-w-2xl card-3d-gold border-2 border-[#d4af37] box-glow-gold clip-chamfer my-8">
            <div className="h-2 w-full hazard-stripes" />

            <div className="p-6 border-b border-[#d4af37]/20 flex items-center justify-between bg-[#0e0d0b]">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 bg-gradient-to-br from-[#fcf6ba] to-[#b38728] text-black flex items-center justify-center font-bold">
                  <UserPlus className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bebas text-2xl tracking-wider text-[#f5f3ee]">
                    INDUCT NEW KRONOS ATHLETE
                  </h3>
                  <p className="text-[#9d9587] text-xs font-mono">
                    Auto-syncs onboarding payload to n8n when saved.
                  </p>
                </div>
              </div>

              <button onClick={() => setIsAddModalOpen(false)} className="text-[#9d9587] hover:text-white p-1 cursor-pointer">
                <X className="w-6 h-6" />
              </button>
            </div>

            <form onSubmit={handleCreateMember} className="p-6 space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-mono font-bold text-[#e7e2d8] uppercase mb-1">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="e.g. Vikramaditya Singh"
                    className="w-full bg-[#09090c] border border-[#d4af37]/30 text-[#f5f3ee] px-3 py-2.5 font-mono text-xs focus:border-[#f5d061] outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono font-bold text-[#e7e2d8] uppercase mb-1">
                    Phone / Member ID *
                  </label>
                  <input
                    type="tel"
                    required
                    value={newPhone}
                    onChange={(e) => setNewPhone(e.target.value)}
                    placeholder="e.g. 9876543210"
                    className="w-full bg-[#09090c] border border-[#d4af37]/30 text-[#f5f3ee] px-3 py-2.5 font-mono text-xs focus:border-[#f5d061] outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono font-bold text-[#e7e2d8] uppercase mb-1">
                    Access Code
                  </label>
                  <input
                    type="text"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="iron123"
                    className="w-full bg-[#09090c] border border-[#d4af37]/30 text-[#f5f3ee] px-3 py-2.5 font-mono text-xs focus:border-[#f5d061] outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono font-bold text-[#e7e2d8] uppercase mb-1">
                    Assigned Trainer
                  </label>
                  <select
                    value={newTrainer}
                    onChange={(e) => setNewTrainer(e.target.value)}
                    className="w-full bg-[#09090c] border border-[#d4af37]/30 text-[#f5f3ee] px-3 py-2.5 font-mono text-xs focus:border-[#f5d061] outline-none"
                  >
                    <option value="Coach Vikram">Coach Vikram (Head Strength)</option>
                    <option value="Coach Rakesh">Coach Rakesh (Hypertrophy &amp; Conditioning)</option>
                    <option value="Coach Amit">Coach Amit (Powerlifting Specialist)</option>
                  </select>
                </div>
              </div>

              <div className="pt-2 border-t border-[#d4af37]/20">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-mono font-bold text-[#f5d061] uppercase tracking-wider flex items-center gap-1.5">
                    <Utensils className="w-3.5 h-3.5" />
                    Nutrition &amp; Diet Plan
                  </span>

                  <label className="flex items-center gap-2 cursor-pointer text-xs font-mono text-[#e7e2d8]">
                    <span>STATUS:</span>
                    <select
                      value={newDietStatus}
                      onChange={(e) =>
                        setNewDietStatus(e.target.value as "Active" | "Pending" | "Inactive")
                      }
                      className="bg-[#09090c] border border-[#d4af37]/30 text-[#f5d061] px-2 py-1 text-xs font-mono outline-none"
                    >
                      <option value="Active">Active Plan</option>
                      <option value="Pending">Pending Review</option>
                      <option value="Inactive">Inactive</option>
                    </select>
                  </label>
                </div>

                <div className="space-y-2">
                  <input
                    type="text"
                    value={newDietTitle}
                    onChange={(e) => setNewDietTitle(e.target.value)}
                    placeholder="Diet Plan Title"
                    className="w-full bg-[#09090c] border border-[#d4af37]/30 text-[#f5f3ee] px-3 py-2 font-mono text-xs focus:border-[#f5d061] outline-none"
                  />
                  <textarea
                    rows={2}
                    value={newDietNotes}
                    onChange={(e) => setNewDietNotes(e.target.value)}
                    placeholder="Diet notes & instructions..."
                    className="w-full bg-[#09090c] border border-[#d4af37]/30 text-[#f5f3ee] px-3 py-2 font-mono text-xs focus:border-[#f5d061] outline-none resize-none"
                  />
                </div>
              </div>

              <div className="pt-2 border-t border-[#d4af37]/20">
                <div className="text-xs font-mono font-bold text-[#f5d061] uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5" />
                  7-Day Workout Split Assignment
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-mono">
                  {[
                    { label: "Mon", val: splitMonday, set: setSplitMonday },
                    { label: "Tue", val: splitTuesday, set: setSplitTuesday },
                    { label: "Wed", val: splitWednesday, set: setSplitWednesday },
                    { label: "Thu", val: splitThursday, set: setSplitThursday },
                    { label: "Fri", val: splitFriday, set: setSplitFriday },
                    { label: "Sat", val: splitSaturday, set: setSplitSaturday },
                    { label: "Sun", val: splitSunday, set: setSplitSunday },
                  ].map((d) => (
                    <div key={d.label}>
                      <span className="text-[10px] text-[#9d9587] block">{d.label}:</span>
                      <input
                        type="text"
                        value={d.val}
                        onChange={(e) => d.set(e.target.value)}
                        className="w-full bg-[#09090c] border border-[#d4af37]/25 text-[#f5f3ee] px-2 py-1 text-xs"
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-4 border-t border-[#d4af37]/20 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 btn-3d-obsidian text-[#9d9587] font-mono text-xs uppercase cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 btn-3d-gold font-bebas text-xl tracking-wider clip-chamfer font-bold cursor-pointer"
                >
                  SAVE &amp; INDUCT ATHLETE
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT MEMBER MODAL */}
      {editingMember && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm overflow-y-auto">
          <div className="relative w-full max-w-lg card-3d-gold border-2 border-[#d4af37] box-glow-gold clip-chamfer my-8">
            <div className="h-2 w-full hazard-stripes" />

            <div className="p-6 border-b border-[#d4af37]/20 flex items-center justify-between bg-[#0e0d0b]">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 bg-gradient-to-br from-[#fcf6ba] to-[#b38728] text-black flex items-center justify-center font-bold">
                  <Edit2 className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bebas text-2xl tracking-wider text-[#f5f3ee]">
                    EDIT ATHLETE: {editingMember.name}
                  </h3>
                  <p className="text-[#9d9587] text-xs font-mono">
                    Modify assigned coach and diet protocol parameters.
                  </p>
                </div>
              </div>

              <button onClick={() => setEditingMember(null)} className="text-[#9d9587] hover:text-white p-1 cursor-pointer">
                <X className="w-6 h-6" />
              </button>
            </div>

            <form onSubmit={handleUpdateMember} className="p-6 space-y-4 font-mono text-xs">
              <div>
                <label className="block font-bold text-[#e7e2d8] uppercase mb-1">Athlete Name</label>
                <input
                  type="text"
                  required
                  value={editingMember.name}
                  onChange={(e) => setEditingMember({ ...editingMember, name: e.target.value })}
                  className="w-full bg-[#09090c] border border-[#d4af37]/30 text-[#f5f3ee] px-3 py-2 outline-none focus:border-[#f5d061]"
                />
              </div>

              <div>
                <label className="block font-bold text-[#e7e2d8] uppercase mb-1">Assigned Trainer</label>
                <select
                  value={editingMember.trainer}
                  onChange={(e) => setEditingMember({ ...editingMember, trainer: e.target.value })}
                  className="w-full bg-[#09090c] border border-[#d4af37]/30 text-[#f5f3ee] px-3 py-2 outline-none focus:border-[#f5d061]"
                >
                  <option value="Coach Vikram">Coach Vikram (Head Strength)</option>
                  <option value="Coach Rakesh">Coach Rakesh (Hypertrophy &amp; Conditioning)</option>
                  <option value="Coach Amit">Coach Amit (Powerlifting Specialist)</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-[#e7e2d8] uppercase mb-1">Diet Status</label>
                <select
                  value={editingMember.dietStatus}
                  onChange={(e) =>
                    setEditingMember({
                      ...editingMember,
                      dietStatus: e.target.value as "Active" | "Pending" | "Inactive",
                    })
                  }
                  className="w-full bg-[#09090c] border border-[#d4af37]/30 text-[#f5f3ee] px-3 py-2 outline-none focus:border-[#f5d061]"
                >
                  <option value="Active">Active Plan</option>
                  <option value="Pending">Pending Review</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-[#e7e2d8] uppercase mb-1">Diet Plan Title</label>
                <input
                  type="text"
                  value={editingMember.dietPlanTitle || ""}
                  onChange={(e) =>
                    setEditingMember({ ...editingMember, dietPlanTitle: e.target.value })
                  }
                  className="w-full bg-[#09090c] border border-[#d4af37]/30 text-[#f5f3ee] px-3 py-2 outline-none focus:border-[#f5d061]"
                />
              </div>

              <div>
                <label className="block font-bold text-[#e7e2d8] uppercase mb-1">
                  Diet Notes &amp; Directives
                </label>
                <textarea
                  rows={3}
                  value={editingMember.dietNotes || ""}
                  onChange={(e) =>
                    setEditingMember({ ...editingMember, dietNotes: e.target.value })
                  }
                  className="w-full bg-[#09090c] border border-[#d4af37]/30 text-[#f5f3ee] px-3 py-2 outline-none focus:border-[#f5d061] resize-none"
                />
              </div>

              <div className="pt-4 border-t border-[#d4af37]/20 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setEditingMember(null)}
                  className="px-4 py-2 btn-3d-obsidian text-[#9d9587] uppercase cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 btn-3d-gold font-bebas text-xl tracking-wider clip-chamfer font-bold cursor-pointer"
                >
                  UPDATE ATHLETE
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <footer className="border-t border-[#d4af37]/20 bg-[#040405] py-4 px-4 text-center font-mono text-xs text-[#9d9587] mt-12">
        KRONOS COMMAND CENTER {"//"} 270 BHABA NAGAR, SANIGAWAN RD, KANPUR {"//"} OWNER &amp; n8n AUTOMATION DATABASE
      </footer>
    </div>
  );
}
