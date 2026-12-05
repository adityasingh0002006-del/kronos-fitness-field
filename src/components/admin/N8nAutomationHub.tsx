"use client";

import React, { useState } from "react";
import {
  Workflow,
  Zap,
  CheckCircle2,
  AlertTriangle,
  Play,
  Save,
  Download,
  Trash2,
  Send,
  KeyRound,
  Link2,
  Activity,
  Users,
  BellRing,
  UserCheck,
} from "lucide-react";
import {
  Member,
  N8nConfig,
  N8nExecutionLog,
  clearN8nLogs,
  dispatchN8nEvent,
  getN8nConfig,
  getN8nLogs,
  saveN8nConfig,
} from "@/lib/kronos-store";

interface N8nAutomationHubProps {
  members: Member[];
  onNotify: (msg: string) => void;
  onLogsChange?: (logs: N8nExecutionLog[]) => void;
}

const WORKFLOW_TEMPLATE = {
  name: "KRONOS Fitness Field - Gym Automation Suite",
  nodes: [
    {
      parameters: {
        httpMethod: "POST",
        path: "kronos-gym-events",
        responseMode: "responseNode",
        options: {},
      },
      id: "kronos-webhook-trigger",
      name: "KRONOS Gym Webhook",
      type: "n8n-nodes-base.webhook",
      typeVersion: 2,
      position: [240, 340],
    },
    {
      parameters: {
        rules: {
          values: [
            {
              conditions: {
                conditions: [
                  {
                    leftValue: "={{ $json.body.event }}",
                    rightValue: "trial_requested",
                    operator: { type: "string", operation: "equals" },
                  },
                ],
                combinator: "and",
              },
              renameOutput: true,
              outputKey: "Lead Trial",
            },
            {
              conditions: {
                conditions: [
                  {
                    leftValue: "={{ $json.body.event }}",
                    rightValue: "trial_decision",
                    operator: { type: "string", operation: "equals" },
                  },
                ],
                combinator: "and",
              },
              renameOutput: true,
              outputKey: "Trial Decision",
            },
            {
              conditions: {
                conditions: [
                  {
                    leftValue: "={{ $json.body.event }}",
                    rightValue: "member_inducted",
                    operator: { type: "string", operation: "equals" },
                  },
                ],
                combinator: "and",
              },
              renameOutput: true,
              outputKey: "New Member",
            },
            {
              conditions: {
                conditions: [
                  {
                    leftValue: "={{ $json.body.event }}",
                    rightValue: "renewal_reminder",
                    operator: { type: "string", operation: "equals" },
                  },
                ],
                combinator: "and",
              },
              renameOutput: true,
              outputKey: "Renewal / Retention",
            },
          ],
        },
      },
      id: "kronos-event-router",
      name: "Route Gym Event",
      type: "n8n-nodes-base.switch",
      typeVersion: 3,
      position: [500, 340],
    },
    {
      parameters: {
        respondWith: "json",
        responseBody: "={{ { ok: true, event: $json.body.event, gym: 'KRONOS FITNESS FIELD' } }}",
      },
      id: "kronos-webhook-response",
      name: "Respond to KRONOS Admin",
      type: "n8n-nodes-base.respondToWebhook",
      typeVersion: 1.1,
      position: [820, 340],
    },
  ],
  connections: {
    "KRONOS Gym Webhook": {
      main: [[{ node: "Route Gym Event", type: "main", index: 0 }]],
    },
    "Route Gym Event": {
      main: [
        [{ node: "Respond to KRONOS Admin", type: "main", index: 0 }],
        [{ node: "Respond to KRONOS Admin", type: "main", index: 0 }],
        [{ node: "Respond to KRONOS Admin", type: "main", index: 0 }],
        [{ node: "Respond to KRONOS Admin", type: "main", index: 0 }],
      ],
    },
  },
};

export default function N8nAutomationHub({
  members,
  onNotify,
  onLogsChange,
}: N8nAutomationHubProps) {
  const [config, setConfig] = useState<N8nConfig>(() => getN8nConfig());
  const [logs, setLogs] = useState<N8nExecutionLog[]>(() => getN8nLogs());
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [expandedLogId, setExpandedLogId] = useState<string | null>(null);

  const syncLogs = () => {
    const updated = getN8nLogs();
    setLogs(updated);
    onLogsChange?.(updated);
  };

  const handleSaveConfig = (e: React.FormEvent) => {
    e.preventDefault();
    saveN8nConfig(config);
    onNotify("n8n automation configuration saved.");
  };

  const handleTestWebhook = async () => {
    saveN8nConfig(config);
    setBusyAction("manual_test");
    const log = await dispatchN8nEvent(
      "manual_test",
      {
        message: "Connection ping from KRONOS Owner Command Center",
        activeMembersCount: members.length,
      },
      "Manual webhook connection test"
    );
    syncLogs();
    setBusyAction(null);
    onNotify(
      log.status === "success"
        ? `Webhook responded HTTP ${log.httpStatus}`
        : log.status === "simulated"
        ? "Simulated locally — add your live n8n Webhook URL to send HTTP requests."
        : `Webhook error: ${log.responseText || "Check URL"}`
    );
  };

  const handleRunCampaign = async (
    type: "renewal_reminder" | "inactive_checkin" | "trial_requested" | "member_inducted"
  ) => {
    saveN8nConfig(config);
    setBusyAction(type);

    if (type === "renewal_reminder") {
      await dispatchN8nEvent(
        "renewal_reminder",
        {
          totalTargets: members.length,
          targets: members.map((m) => ({
            name: m.name,
            phone: m.phone,
            trainer: m.trainer,
            dietStatus: m.dietStatus,
          })),
        },
        `Dispatched renewal reminder campaign (${members.length} athletes)`
      );
      onNotify(`Renewal reminder workflow triggered for ${members.length} athletes.`);
    } else if (type === "inactive_checkin") {
      const pendingOrInactive = members.filter((m) => m.dietStatus !== "Active");
      const targets = pendingOrInactive.length > 0 ? pendingOrInactive : members.slice(0, 2);
      await dispatchN8nEvent(
        "inactive_checkin",
        {
          totalTargets: targets.length,
          targets: targets.map((m) => ({
            name: m.name,
            phone: m.phone,
            trainer: m.trainer,
          })),
        },
        `Dispatched retention check-in (${targets.length} athletes)`
      );
      onNotify(`Retention check-in workflow triggered for ${targets.length} athletes.`);
    } else if (type === "trial_requested") {
      await dispatchN8nEvent(
        "trial_requested",
        {
          recruitId: `KRN-TEST-${Math.floor(100 + Math.random() * 900)}`,
          name: "Test Warrior (Kanpur)",
          phone: "+91 95806 50262",
          timeSlot: "05:00 AM - 08:00 AM (Dawn Iron)",
          discipline: "TITAN POWERLIFTING",
          source: "admin_simulator",
        },
        "Simulated website trial lead dispatch"
      );
      onNotify("Lead capture workflow test dispatched to n8n.");
    } else {
      await dispatchN8nEvent(
        "member_inducted",
        {
          name: members[0]?.name || "Alex Mercer",
          phone: members[0]?.phone || "9580650262",
          trainer: members[0]?.trainer || "Coach Vikram",
          dietPlanTitle: members[0]?.dietPlanTitle || "High-Protein Protocol",
        },
        "Simulated new member onboarding dispatch"
      );
      onNotify("New member onboarding workflow test dispatched.");
    }

    syncLogs();
    setBusyAction(null);
  };

  const handleDownloadWorkflow = () => {
    const blob = new Blob([JSON.stringify(WORKFLOW_TEMPLATE, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "kronos-gym-automation.json";
    a.click();
    URL.revokeObjectURL(url);
    onNotify("Downloaded kronos-gym-automation.json — import directly into n8n!");
  };

  const handleClearLogs = () => {
    clearN8nLogs();
    syncLogs();
    onNotify("Cleared n8n execution telemetry logs.");
  };

  const pipelineCards = [
    {
      id: "trial_requested" as const,
      title: "1. LEAD CAPTURE → TRIAL PASS",
      trigger: "AUTO: Website Free Trial Form",
      desc: "Captures warrior name, WhatsApp phone, preferred shift, and training discipline; sends instant pass & CRM row via n8n.",
      icon: Zap,
      btnLabel: "TEST LEAD FLOW",
    },
    {
      id: "member_inducted" as const,
      title: "2. MEMBER ONBOARDING → WELCOME KIT",
      trigger: "AUTO: Owner Inducts Athlete",
      desc: "Dispatches welcome message, assigned coach, diet plan notes, and 7-day split schedule automatically to WhatsApp/Email.",
      icon: UserCheck,
      btnLabel: "TEST ONBOARDING",
    },
    {
      id: "renewal_reminder" as const,
      title: "3. RENEWAL & BILLING GUARD",
      trigger: "MANUAL / CRON: Owner Broadcast",
      desc: "Sends your active athlete roster to n8n to trigger automated membership renewal links and front-desk follow-ups.",
      icon: BellRing,
      btnLabel: "RUN RENEWAL CAMPAIGN",
    },
    {
      id: "inactive_checkin" as const,
      title: "4. CHURN & RETENTION CHECK-IN",
      trigger: "MANUAL / CRON: Pending / Inactive",
      desc: "Targets athletes with pending or inactive plans and triggers a coach accountability message via n8n.",
      icon: Users,
      btnLabel: "RUN RETENTION FLOW",
    },
  ];

  return (
    <div className="space-y-8">
      {/* Top Webhook Configuration Card */}
      <div className="card-3d-gold p-6 sm:p-7 clip-chamfer">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-[#d4af37]/20 pb-5 mb-6">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 bg-gradient-to-br from-[#fcf6ba] to-[#b38728] text-black flex items-center justify-center clip-chamfer-sm">
              <Workflow className="w-6 h-6" />
            </div>
            <div>
              <h2 className="font-bebas text-3xl tracking-wider text-[#f5f3ee]">
                n8n <span className="text-gold-metallic">AUTOMATION ENGINE</span>
              </h2>
              <p className="text-xs font-mono text-[#9d9587]">
                Connect your n8n Cloud or self-hosted Webhook URL to automate leads, onboarding, and renewals.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleDownloadWorkflow}
              className="px-4 py-2.5 btn-3d-obsidian text-[#f5d061] font-bebas text-lg tracking-wider clip-chamfer-sm flex items-center gap-2 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>DOWNLOAD n8n JSON</span>
            </button>
            <button
              type="button"
              onClick={handleTestWebhook}
              disabled={busyAction === "manual_test"}
              className="px-5 py-2.5 btn-3d-gold font-bebas text-lg tracking-wider clip-chamfer-sm flex items-center gap-2 cursor-pointer disabled:opacity-60"
            >
              <Send className="w-4 h-4" />
              <span>{busyAction === "manual_test" ? "TESTING..." : "TEST WEBHOOK"}</span>
            </button>
          </div>
        </div>

        <form onSubmit={handleSaveConfig} className="space-y-5 font-mono text-xs">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div>
              <label className="block font-bold text-[#e7e2d8] uppercase mb-1.5 flex items-center gap-1.5">
                <Link2 className="w-3.5 h-3.5 text-[#d4af37]" />
                Master n8n Webhook URL *
              </label>
              <input
                type="url"
                value={config.webhookUrl}
                onChange={(e) => setConfig({ ...config, webhookUrl: e.target.value })}
                placeholder="https://your-instance.app.n8n.cloud/webhook/kronos-gym-events"
                className="w-full bg-[#08080a] border border-[#d4af37]/30 focus:border-[#f5d061] text-[#f5f3ee] px-3.5 py-2.5 outline-none"
              />
              <span className="text-[10px] text-[#6e675c] mt-1 block">
                Used for all events unless overridden below. Leave empty to run in local simulation mode.
              </span>
            </div>

            <div>
              <label className="block font-bold text-[#e7e2d8] uppercase mb-1.5 flex items-center gap-1.5">
                <KeyRound className="w-3.5 h-3.5 text-[#d4af37]" />
                Webhook Auth Secret (Optional Header: X-Kronos-Secret)
              </label>
              <input
                type="password"
                value={config.authSecret}
                onChange={(e) => setConfig({ ...config, authSecret: e.target.value })}
                placeholder="Optional shared secret token"
                className="w-full bg-[#08080a] border border-[#d4af37]/30 focus:border-[#f5d061] text-[#f5f3ee] px-3.5 py-2.5 outline-none"
              />
            </div>

            <div>
              <label className="block font-bold text-[#9d9587] uppercase mb-1.5">
                Lead Capture Webhook Override (Optional)
              </label>
              <input
                type="url"
                value={config.leadWebhookUrl}
                onChange={(e) => setConfig({ ...config, leadWebhookUrl: e.target.value })}
                placeholder="Optional separate n8n webhook for website leads"
                className="w-full bg-[#08080a] border border-[#d4af37]/20 focus:border-[#f5d061] text-[#f5f3ee] px-3.5 py-2.5 outline-none"
              />
            </div>

            <div>
              <label className="block font-bold text-[#9d9587] uppercase mb-1.5">
                Owner Campaigns Webhook Override (Optional)
              </label>
              <input
                type="url"
                value={config.ownerWebhookUrl}
                onChange={(e) => setConfig({ ...config, ownerWebhookUrl: e.target.value })}
                placeholder="Optional separate n8n webhook for owner actions"
                className="w-full bg-[#08080a] border border-[#d4af37]/20 focus:border-[#f5d061] text-[#f5f3ee] px-3.5 py-2.5 outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2">
            {[
              { key: "enabled" as const, label: "Automation Master Switch" },
              { key: "autoTriggerTrials" as const, label: "Auto-Fire Free Trial Leads" },
              { key: "autoTriggerDecisions" as const, label: "Auto-Fire Pass Allow/Deny" },
              { key: "autoTriggerMembers" as const, label: "Auto-Fire Member Updates" },
            ].map((toggle) => (
              <label
                key={toggle.key}
                className="flex items-center justify-between gap-2 bg-[#0a0a0d] border border-[#d4af37]/25 px-3.5 py-2.5 cursor-pointer hover:border-[#f5d061]"
              >
                <span className="text-[#e7e2d8] text-[11px]">{toggle.label}</span>
                <input
                  type="checkbox"
                  checked={config[toggle.key]}
                  onChange={(e) => setConfig({ ...config, [toggle.key]: e.target.checked })}
                  className="accent-[#d4af37] w-4 h-4 cursor-pointer"
                />
              </label>
            ))}
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              className="px-6 py-2.5 btn-3d-gold font-bebas text-xl tracking-wider clip-chamfer-sm flex items-center gap-2 cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>SAVE AUTOMATION SETTINGS</span>
            </button>
          </div>
        </form>
      </div>

      {/* 4 Automation Pipeline Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {pipelineCards.map((card) => {
          const Icon = card.icon;
          const isBusy = busyAction === card.id;
          return (
            <div key={card.id} className="card-3d-gold p-6 clip-chamfer flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="text-[10px] font-mono font-bold text-[#f5d061] bg-[#1a160c] border border-[#d4af37]/35 px-2.5 py-0.5 uppercase">
                    {card.trigger}
                  </span>
                  <Icon className="w-5 h-5 text-[#d4af37]" />
                </div>
                <h3 className="font-bebas text-2xl text-[#f5f3ee] tracking-wider mb-2">
                  {card.title}
                </h3>
                <p className="text-xs font-mono text-[#9d9587] leading-relaxed mb-5">
                  {card.desc}
                </p>
              </div>

              <button
                type="button"
                onClick={() => handleRunCampaign(card.id)}
                disabled={isBusy}
                className="w-full py-3 btn-3d-obsidian text-[#f5d061] hover:text-white font-bebas text-lg tracking-wider clip-chamfer-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                <Play className="w-4 h-4" />
                <span>{isBusy ? "DISPATCHING..." : card.btnLabel}</span>
              </button>
            </div>
          );
        })}
      </div>

      {/* Live Execution Telemetry */}
      <div className="card-3d-gold clip-chamfer overflow-hidden">
        <div className="p-4 sm:p-5 bg-[#0e0e13] border-b border-[#d4af37]/20 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Activity className="w-5 h-5 text-[#f5d061]" />
            <h3 className="font-bebas text-2xl tracking-wider text-[#f5f3ee]">
              n8n EXECUTION TELEMETRY
            </h3>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs font-mono text-[#9d9587]">{logs.length} EVENTS LOGGED</span>
            {logs.length > 0 && (
              <button
                type="button"
                onClick={handleClearLogs}
                className="px-2.5 py-1 bg-[#171212] hover:bg-red-900/60 text-red-400 border border-red-500/30 font-mono text-[11px] flex items-center gap-1 cursor-pointer"
              >
                <Trash2 className="w-3 h-3" />
                <span>CLEAR</span>
              </button>
            )}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left font-mono text-xs">
            <thead>
              <tr className="bg-[#08080a] border-b border-[#d4af37]/20 text-[#9d9587] text-[11px] uppercase tracking-wider">
                <th className="py-3 px-4">Time</th>
                <th className="py-3 px-4">Event</th>
                <th className="py-3 px-4">Summary</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Payload</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#d4af37]/10">
              {logs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-[#6e675c]">
                    NO n8n EXECUTIONS YET — CLICK &quot;TEST WEBHOOK&quot; OR SUBMIT A TRIAL FORM
                  </td>
                </tr>
              ) : (
                logs.map((log) => (
                  <React.Fragment key={log.id}>
                    <tr className="hover:bg-[#141318] transition-colors">
                      <td className="py-3 px-4 text-[#9d9587] whitespace-nowrap">
                        {new Date(log.timestamp).toLocaleTimeString()}
                      </td>
                      <td className="py-3 px-4 text-[#f5d061] font-bold">{log.event}</td>
                      <td className="py-3 px-4 text-[#e7e2d8]">{log.summary}</td>
                      <td className="py-3 px-4">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-bold uppercase border ${
                            log.status === "success"
                              ? "bg-emerald-950/60 border-emerald-500/50 text-emerald-400"
                              : log.status === "simulated"
                              ? "bg-[#1e1a0f] border-[#d4af37]/50 text-[#f5d061]"
                              : "bg-red-950/60 border-red-500/50 text-red-400"
                          }`}
                        >
                          {log.status === "success" ? (
                            <CheckCircle2 className="w-3 h-3" />
                          ) : (
                            <AlertTriangle className="w-3 h-3" />
                          )}
                          {log.status}
                          {log.httpStatus ? ` (${log.httpStatus})` : ""}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedLogId(expandedLogId === log.id ? null : log.id)
                          }
                          className="text-[#f5d061] hover:underline cursor-pointer"
                        >
                          {expandedLogId === log.id ? "HIDE" : "INSPECT"}
                        </button>
                      </td>
                    </tr>
                    {expandedLogId === log.id && (
                      <tr className="bg-[#060608]">
                        <td colSpan={5} className="p-4">
                          <div className="text-[10px] text-[#9d9587] mb-1">
                            TARGET: {log.targetUrl}
                          </div>
                          <pre className="text-[11px] text-[#e7e2d8] bg-[#0c0c10] p-3 border border-[#d4af37]/20 overflow-x-auto">
                            {JSON.stringify(
                              { payload: log.payload, response: log.responseText || null },
                              null,
                              2
                            )}
                          </pre>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
