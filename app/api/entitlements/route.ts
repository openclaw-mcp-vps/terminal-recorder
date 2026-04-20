import { NextResponse } from "next/server";
import { z } from "zod";

import { signAccessToken } from "@/lib/lemonsqueezy";
import { findEntitlement, isEntitlementActive } from "@/lib/storage";

export const runtime = "nodejs";

const schema = z.object({
  email: z.string().email(),
  orderId: z.string().min(1)
});

async function parseRequest(request: Request) {
  const contentType = request.headers.get("content-type") ?? "";

  if (contentType.includes("application/json")) {
    return schema.safeParse(await request.json());
  }

  const formData = await request.formData();
  return schema.safeParse({
    email: formData.get("email"),
    orderId: formData.get("orderId")
  });
}

function wantsHtmlRedirect(request: Request) {
  const accept = request.headers.get("accept") ?? "";
  return accept.includes("text/html");
}

export async function POST(request: Request) {
  const parsed = await parseRequest(request);

  if (!parsed.success) {
    if (wantsHtmlRedirect(request)) {
      return NextResponse.redirect(new URL("/dashboard?unlock=invalid", request.url));
    }

    return NextResponse.json({ error: "Invalid email or order ID." }, { status: 400 });
  }

  const { email, orderId } = parsed.data;
  const entitlement = await findEntitlement(orderId, email);

  if (!entitlement || !isEntitlementActive(entitlement)) {
    if (wantsHtmlRedirect(request)) {
      return NextResponse.redirect(new URL("/dashboard?unlock=not-found", request.url));
    }

    return NextResponse.json(
      { error: "No active purchase found for this order ID and email." },
      { status: 404 }
    );
  }

  const token = await signAccessToken({
    email: entitlement.email,
    orderId: entitlement.orderId,
    plan: entitlement.plan
  });

  const response = wantsHtmlRedirect(request)
    ? NextResponse.redirect(new URL("/dashboard?unlock=ok", request.url))
    : NextResponse.json({ ok: true, plan: entitlement.plan });

  response.cookies.set({
    name: "tr_access",
    value: token,
    path: "/",
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: entitlement.plan === "pro" ? 60 * 60 * 24 * 365 : 60 * 60 * 24 * 30
  });

  return response;
}
