import { NextRequest, NextResponse } from "next/server";
import { issueAccessToken, setAccessCookie } from "@/lib/auth";
import { findOrder } from "@/lib/storage";

interface ClaimBody {
  orderId?: string;
  email?: string;
}

function normalize(value: string | undefined) {
  return value?.trim();
}

export async function POST(request: NextRequest) {
  let body: ClaimBody = {};

  const contentType = request.headers.get("content-type") ?? "";
  if (contentType.includes("application/json")) {
    body = (await request.json()) as ClaimBody;
  } else if (contentType.includes("form")) {
    const form = await request.formData();
    body = {
      orderId: typeof form.get("orderId") === "string" ? String(form.get("orderId")) : undefined,
      email: typeof form.get("email") === "string" ? String(form.get("email")) : undefined
    };
  }

  const orderId = normalize(body.orderId);
  const email = normalize(body.email)?.toLowerCase();

  if (!orderId || !email) {
    return NextResponse.json({ error: "orderId and email are required" }, { status: 400 });
  }

  const order = await findOrder(orderId, email);
  if (!order) {
    return NextResponse.json({ error: "No active purchase found for that order/email pair." }, { status: 404 });
  }

  const token = issueAccessToken({
    plan: "pro",
    email: order.email,
    orderId: order.orderId,
    expiresInDays: 365
  });

  const response = NextResponse.json({ ok: true, message: "Access unlocked. Pro features are now enabled." });
  setAccessCookie(response, token, 365 * 24 * 60 * 60);
  return response;
}
