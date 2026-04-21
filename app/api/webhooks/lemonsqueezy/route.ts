import { NextRequest, NextResponse } from "next/server";

import { extractCheckoutEmail, type StripeWebhookEvent, verifyStripeSignature } from "@/lib/lemonsqueezy";
import { upsertPaidCustomer } from "@/lib/storage";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const payload = await request.text();
  const secret = process.env.STRIPE_WEBHOOK_SECRET;

  if (secret) {
    const signature = request.headers.get("stripe-signature");
    const valid = verifyStripeSignature({
      payload,
      signature,
      secret
    });

    if (!valid) {
      return NextResponse.json({ error: "Invalid webhook signature." }, { status: 400 });
    }
  }

  let event: StripeWebhookEvent;
  try {
    event = JSON.parse(payload) as StripeWebhookEvent;
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const email = extractCheckoutEmail(event);
  if (!email) {
    return NextResponse.json({ status: "ignored", reason: "Event does not include checkout email." });
  }

  await upsertPaidCustomer({
    email,
    source: "stripe",
    eventId: event.id
  });

  return NextResponse.json({ status: "ok" });
}
