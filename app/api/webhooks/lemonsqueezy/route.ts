import { NextResponse } from "next/server";

import {
  entitlementFromWebhook,
  parseWebhookPayload,
  verifyWebhookSignature
} from "@/lib/lemonsqueezy";
import { upsertEntitlement } from "@/lib/storage";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const rawBody = await request.text();
  const signature = request.headers.get("x-signature") ?? request.headers.get("X-Signature");

  if (!verifyWebhookSignature(rawBody, signature)) {
    return NextResponse.json({ error: "Invalid webhook signature." }, { status: 401 });
  }

  const payload = parseWebhookPayload(rawBody);
  if (!payload) {
    return NextResponse.json({ error: "Malformed webhook payload." }, { status: 400 });
  }

  if (payload.meta.event_name === "order_created" || payload.meta.event_name === "order_updated") {
    const entitlement = entitlementFromWebhook(payload);
    if (entitlement) {
      await upsertEntitlement(entitlement);
    }
  }

  return NextResponse.json({ received: true });
}
