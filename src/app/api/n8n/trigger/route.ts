import { NextRequest, NextResponse } from "next/server";

interface TriggerRequestBody {
  event?: string;
  webhookUrl?: string;
  authSecret?: string;
  payload?: Record<string, unknown>;
}

function isSameOrigin(req: NextRequest): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return false;
  try {
    return new URL(origin).origin.toLowerCase() === req.nextUrl.origin.toLowerCase();
  } catch {
    return false;
  }
}

export async function POST(req: NextRequest) {
  try {
    if (!isSameOrigin(req)) return NextResponse.json({ ok: false, message: "Request rejected" }, { status: 403 });
    const body = (await req.json()) as TriggerRequestBody;
    const event = typeof body.event === "string" ? body.event : "unknown";
    const publicTrialEvent = event === "trial_requested";
    if (!publicTrialEvent) return NextResponse.json({ ok: false, message: "Admin webhook events are handled by the local FastAPI dashboard." }, { status: 410 });
    const envFallback =
      event === "trial_requested"
        ? process.env.N8N_LEAD_WEBHOOK_URL || process.env.N8N_WEBHOOK_URL
        : process.env.N8N_WEBHOOK_URL;

    const targetUrl = (publicTrialEvent ? envFallback || "" : body.webhookUrl || envFallback || "").trim();

    if (!targetUrl) {
      return NextResponse.json({
        ok: true,
        status: "simulated",
        targetUrl: "simulation://configure-n8n-webhook",
        message:
          "No live n8n Webhook URL configured yet. Event recorded in local telemetry; add your n8n Webhook URL in Owner Command > n8n Automation.",
      });
    }

    let parsedUrl: URL;
    try {
      parsedUrl = new URL(targetUrl);
      if (parsedUrl.protocol !== "http:" && parsedUrl.protocol !== "https:") {
        throw new Error("Invalid protocol");
      }
    } catch {
      return NextResponse.json(
        {
          ok: false,
          status: "error",
          targetUrl: publicTrialEvent ? "configured" : targetUrl,
          responseText: "Invalid n8n Webhook URL. Must start with http:// or https://",
        },
        { status: 400 }
      );
    }

    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      "X-Kronos-Event": event,
    };

    const secret = (publicTrialEvent ? process.env.N8N_WEBHOOK_SECRET || "" : body.authSecret || process.env.N8N_WEBHOOK_SECRET || "").trim();
    if (secret) {
      headers["X-Kronos-Secret"] = secret;
    }

    const n8nResponse = await fetch(parsedUrl.toString(), {
      method: "POST",
      headers,
      body: JSON.stringify(body.payload || { event }),
      signal: AbortSignal.timeout(10000),
    });

    const responseText = await n8nResponse.text();

    return NextResponse.json({
      ok: n8nResponse.ok,
      status: n8nResponse.ok ? "success" : "error",
      httpStatus: n8nResponse.status,
      targetUrl: publicTrialEvent ? "configured" : parsedUrl.toString(),
      responseText: publicTrialEvent
        ? n8nResponse.ok ? "Trial request received." : "Trial request could not be delivered."
        : responseText.slice(0, 600),
    });
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        status: "error",
        responseText:
          error instanceof Error ? error.message : "Failed to dispatch webhook to n8n",
      },
      { status: 500 }
    );
  }
}
