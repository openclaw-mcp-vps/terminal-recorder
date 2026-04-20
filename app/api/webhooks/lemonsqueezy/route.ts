import { NextRequest, NextResponse } from "next/server";
import { parseOrderFromWebhook, verifyLemonSignature } from "@/lib/lemonsqueezy";
import { upsertOrder } from "@/lib/storage";

export async function POST(request: NextRequest) {
  const signature = request.headers.get("x-signature");
  const rawBody = await request.text();

  if (!verifyLemonSignature(rawBody, signature)) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }

  let payload: unknown;
  try {
    payload = JSON.parse(rawBody) as unknown;
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const order = parseOrderFromWebhook(payload);
  if (!order) {
    return NextResponse.json({ received: true, ignored: true });
  }

  await upsertOrder({
    orderId: order.orderId,
    email: order.email,
    status: order.status,
    plan: order.plan,
    eventName: order.eventName
  });

  return NextResponse.json({ received: true });
}
