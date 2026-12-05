import { NextRequest, NextResponse } from "next/server";

interface TriggerRequestBody {
  event?: string;
  webhookUrl?: string;
  authSecret?: string;
  payload?: Record<string, unknown>;
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as TriggerRequestBody;
    const event = body.event || "unknown";
    const envFallback =
      event === "trial_requested"
        ? process.env.N8N_LEAD_WEBHOOK_URL || process.env.N8N_WEBHOOK_URL
        : process.env.N8N_WEBHOOK_URL;

    const targetUrl = (body.webhookUrl || envFallback || "").trim();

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
          targetUrl,
          responseText: "Invalid n8n Webhook URL. Must start with http:// or https://",
        },
        { status: 400 }
      );
    }

    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      "X-Kronos-Event": event,
    };

    const secret = (body.authSecret || process.env.N8N_WEBHOOK_SECRET || "").trim();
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
      targetUrl: parsedUrl.toString(),
      responseText: responseText.slice(0, 600),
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
