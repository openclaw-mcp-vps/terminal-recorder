import { createHmac, timingSafeEqual } from "node:crypto";
import type { NextRequest, NextResponse } from "next/server";

export const ACCESS_COOKIE_NAME = "tr_access";

export type AccessPlan = "pro" | "free";

export interface AccessGrant {
  plan: AccessPlan;
  email: string;
  orderId?: string;
  exp: number;
}

function getCookieSecret() {
  return process.env.ACCESS_COOKIE_SECRET ?? process.env.LEMON_SQUEEZY_WEBHOOK_SECRET ?? "terminal-recorder-dev-secret";
}

function signPayload(payload: string) {
  return createHmac("sha256", getCookieSecret()).update(payload).digest("base64url");
}

export function issueAccessToken(input: {
  plan: AccessPlan;
  email: string;
  orderId?: string;
  expiresInDays?: number;
}) {
  const exp = Date.now() + (input.expiresInDays ?? (input.plan === "pro" ? 365 : 30)) * 24 * 60 * 60 * 1000;
  const payload = {
    plan: input.plan,
    email: input.email.trim().toLowerCase(),
    orderId: input.orderId,
    exp
  } satisfies AccessGrant;
  const serialized = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return `${serialized}.${signPayload(serialized)}`;
}

export function verifyAccessToken(token: string | null | undefined): AccessGrant | null {
  if (!token) {
    return null;
  }

  const [serialized, signature] = token.split(".");
  if (!serialized || !signature) {
    return null;
  }

  const expected = signPayload(serialized);
  const actualBuffer = Buffer.from(signature);
  const expectedBuffer = Buffer.from(expected);

  if (actualBuffer.length !== expectedBuffer.length || !timingSafeEqual(actualBuffer, expectedBuffer)) {
    return null;
  }

  let payload: AccessGrant;
  try {
    payload = JSON.parse(Buffer.from(serialized, "base64url").toString("utf8")) as AccessGrant;
  } catch {
    return null;
  }

  if (!payload.email || !payload.plan || typeof payload.exp !== "number") {
    return null;
  }

  if (payload.exp <= Date.now()) {
    return null;
  }

  return payload;
}

export function extractAccessTokenFromRequest(request: NextRequest) {
  const fromCookie = request.cookies.get(ACCESS_COOKIE_NAME)?.value;
  if (fromCookie) {
    return fromCookie;
  }

  const authHeader = request.headers.get("authorization");
  if (!authHeader) {
    return null;
  }

  if (!authHeader.toLowerCase().startsWith("bearer ")) {
    return null;
  }

  return authHeader.slice(7).trim();
}

export function readAccessGrantFromRequest(request: NextRequest) {
  return verifyAccessToken(extractAccessTokenFromRequest(request));
}

export function setAccessCookie(response: NextResponse, token: string, maxAgeSeconds: number) {
  response.cookies.set(ACCESS_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: maxAgeSeconds
  });
}

export function clearAccessCookie(response: NextResponse) {
  response.cookies.set(ACCESS_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0
  });
}

export function retentionDaysForPlan(plan: AccessPlan) {
  return plan === "pro" ? null : 30;
}
