import crypto from "node:crypto";
import { jwtVerify, SignJWT } from "jose";
import { z } from "zod";

import type { Entitlement, PlanTier } from "@/lib/storage";

const ACCESS_TOKEN_SCHEMA = z.object({
  email: z.string().email(),
  plan: z.enum(["free", "pro"]),
  orderId: z.string().min(1)
});

const WEBHOOK_SCHEMA = z.object({
  meta: z.object({
    event_name: z.string()
  }),
  data: z.object({
    id: z.union([z.string(), z.number()]).transform((value) => String(value)),
    attributes: z.record(z.unknown())
  })
});

export type AccessTokenClaims = z.infer<typeof ACCESS_TOKEN_SCHEMA>;

type LemonWebhookPayload = z.infer<typeof WEBHOOK_SCHEMA>;

function getSecret() {
  return process.env.LEMON_SQUEEZY_WEBHOOK_SECRET ?? "dev-terminal-recorder-secret";
}

function getSecretKey(): Uint8Array {
  return new TextEncoder().encode(getSecret());
}

export function verifyWebhookSignature(rawBody: string, signatureHeader: string | null): boolean {
  if (!signatureHeader) {
    return false;
  }

  const signature = signatureHeader.replace("sha256=", "").trim();
  const expected = crypto.createHmac("sha256", getSecret()).update(rawBody).digest("hex");

  if (signature.length !== expected.length || signature.length % 2 !== 0) {
    return false;
  }

  try {
    return crypto.timingSafeEqual(Buffer.from(signature, "hex"), Buffer.from(expected, "hex"));
  } catch {
    return false;
  }
}

export function parseWebhookPayload(rawBody: string): LemonWebhookPayload | null {
  let json: unknown;
  try {
    json = JSON.parse(rawBody);
  } catch {
    return null;
  }

  const parsed = WEBHOOK_SCHEMA.safeParse(json);
  if (!parsed.success) {
    return null;
  }

  return parsed.data;
}

function planFromAttributes(attributes: Record<string, unknown>): PlanTier {
  const firstOrderItem = attributes.first_order_item;
  if (typeof firstOrderItem === "object" && firstOrderItem) {
    const variantName = (firstOrderItem as Record<string, unknown>).variant_name;
    if (typeof variantName === "string" && variantName.toLowerCase().includes("pro")) {
      return "pro";
    }
  }

  return "free";
}

export function entitlementFromWebhook(payload: LemonWebhookPayload): Entitlement | null {
  const attributes = payload.data.attributes;
  const status = typeof attributes.status === "string" ? attributes.status.toLowerCase() : "";

  if (!["paid", "active", "completed"].some((value) => status.includes(value))) {
    return null;
  }

  const emailCandidate =
    (typeof attributes.user_email === "string" && attributes.user_email) ||
    (typeof attributes.customer_email === "string" && attributes.customer_email) ||
    (typeof attributes.email === "string" && attributes.email) ||
    null;

  if (!emailCandidate) {
    return null;
  }

  const plan = planFromAttributes(attributes);
  const purchasedAt =
    (typeof attributes.created_at === "string" && attributes.created_at) || new Date().toISOString();
  const expiresAt =
    plan === "free" ? new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString() : null;

  return {
    orderId: payload.data.id,
    email: emailCandidate,
    plan,
    purchasedAt,
    expiresAt
  };
}

export async function signAccessToken(
  payload: AccessTokenClaims,
  expiresIn: string = payload.plan === "pro" ? "365d" : "30d"
): Promise<string> {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(expiresIn)
    .sign(getSecretKey());
}

export async function verifyAccessToken(token: string): Promise<AccessTokenClaims | null> {
  try {
    const { payload } = await jwtVerify(token, getSecretKey(), {
      algorithms: ["HS256"]
    });

    const parsed = ACCESS_TOKEN_SCHEMA.safeParse(payload);
    if (!parsed.success) {
      return null;
    }

    return parsed.data;
  } catch {
    return null;
  }
}
