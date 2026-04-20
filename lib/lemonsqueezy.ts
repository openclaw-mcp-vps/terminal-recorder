import { createHmac, timingSafeEqual } from "node:crypto";

export interface LemonOrderPayload {
  orderId: string;
  email: string;
  status: "active" | "inactive";
  plan: "pro";
  eventName: string;
}

export function getCheckoutUrl() {
  const explicit = process.env.NEXT_PUBLIC_LEMON_SQUEEZY_CHECKOUT_URL;
  if (explicit) {
    return explicit;
  }

  const productId = process.env.NEXT_PUBLIC_LEMON_SQUEEZY_PRODUCT_ID;
  if (!productId) {
    return "#pricing";
  }

  return `https://app.lemonsqueezy.com/checkout/buy/${productId}?embed=1`;
}

export function verifyLemonSignature(rawBody: string, signatureHeader: string | null) {
  const secret = process.env.LEMON_SQUEEZY_WEBHOOK_SECRET;
  if (!secret || !signatureHeader) {
    return false;
  }

  const expected = createHmac("sha256", secret).update(rawBody).digest("hex");
  const expectedBuffer = Buffer.from(expected, "utf8");
  const signatureBuffer = Buffer.from(signatureHeader, "utf8");

  if (expectedBuffer.length !== signatureBuffer.length) {
    return false;
  }

  return timingSafeEqual(expectedBuffer, signatureBuffer);
}

export function parseOrderFromWebhook(payload: unknown): LemonOrderPayload | null {
  if (!payload || typeof payload !== "object") {
    return null;
  }

  const webhookPayload = payload as {
    meta?: { event_name?: string };
    data?: {
      id?: string | number;
      attributes?: {
        user_email?: string;
        customer_email?: string;
        status?: string;
      };
    };
  };

  const eventName = webhookPayload.meta?.event_name;
  const orderId = String(webhookPayload.data?.id ?? "").trim();
  const email =
    webhookPayload.data?.attributes?.user_email?.trim().toLowerCase() ??
    webhookPayload.data?.attributes?.customer_email?.trim().toLowerCase() ??
    "";

  if (!eventName || !orderId || !email) {
    return null;
  }

  const cancelledEvent =
    eventName.includes("subscription_cancelled") || eventName.includes("subscription_expired") || eventName.includes("order_refunded");

  const status = cancelledEvent ? "inactive" : "active";

  return {
    orderId,
    email,
    status,
    plan: "pro",
    eventName
  };
}
