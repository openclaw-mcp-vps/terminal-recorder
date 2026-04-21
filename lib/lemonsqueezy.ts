import { createHmac, timingSafeEqual } from "node:crypto";

export type StripeWebhookEvent = {
  id: string;
  type: string;
  data: {
    object: Record<string, unknown>;
  };
};

export function verifyStripeSignature({
  payload,
  signature,
  secret
}: {
  payload: string;
  signature: string | null;
  secret: string;
}) {
  if (!signature) {
    return false;
  }

  const items = signature.split(",").reduce<Record<string, string[]>>((acc, item) => {
    const [key, value] = item.split("=");
    if (!key || !value) {
      return acc;
    }
    const list = acc[key] ?? [];
    list.push(value);
    acc[key] = list;
    return acc;
  }, {});

  const timestamp = items.t?.[0];
  const signatures = items.v1 ?? [];

  if (!timestamp || signatures.length === 0) {
    return false;
  }

  const signedPayload = `${timestamp}.${payload}`;
  const expected = createHmac("sha256", secret).update(signedPayload).digest("hex");

  return signatures.some((candidate) => {
    const a = Buffer.from(candidate, "utf8");
    const b = Buffer.from(expected, "utf8");

    if (a.length !== b.length) {
      return false;
    }

    return timingSafeEqual(a, b);
  });
}

export function extractCheckoutEmail(event: StripeWebhookEvent) {
  const object = event.data.object;

  if (
    event.type === "checkout.session.completed" ||
    event.type === "checkout.session.async_payment_succeeded"
  ) {
    const customerDetails = object.customer_details as { email?: string } | undefined;
    const customerEmail = object.customer_email as string | undefined;

    return customerDetails?.email || customerEmail || null;
  }

  if (event.type === "invoice.paid") {
    return (object.customer_email as string | undefined) ?? null;
  }

  return null;
}
