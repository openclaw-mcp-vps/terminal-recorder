import { NextRequest, NextResponse } from "next/server";

import { setAccessCookie } from "@/lib/auth";
import { createAccessToken } from "@/lib/storage";

export const runtime = "nodejs";

function isFormRequest(request: NextRequest) {
  const contentType = request.headers.get("content-type") || "";
  return (
    contentType.includes("application/x-www-form-urlencoded") ||
    contentType.includes("multipart/form-data")
  );
}

export async function POST(request: NextRequest) {
  const formRequest = isFormRequest(request);

  let email = "";

  if (formRequest) {
    const formData = await request.formData();
    email = String(formData.get("email") || "").trim().toLowerCase();
  } else {
    const body = (await request.json().catch(() => ({}))) as { email?: string };
    email = String(body.email || "").trim().toLowerCase();
  }

  if (!email) {
    if (formRequest) {
      return NextResponse.redirect(new URL("/dashboard?access=denied", request.url), 303);
    }
    return NextResponse.json({ error: "Email is required." }, { status: 400 });
  }

  const tokenRecord = await createAccessToken(email);

  if (!tokenRecord) {
    if (formRequest) {
      return NextResponse.redirect(new URL("/dashboard?access=denied", request.url), 303);
    }
    return NextResponse.json({ error: "No successful purchase found for this email." }, { status: 404 });
  }

  if (formRequest) {
    const response = NextResponse.redirect(new URL("/dashboard", request.url), 303);
    setAccessCookie(response, tokenRecord.token);
    return response;
  }

  const response = NextResponse.json({
    status: "ok",
    email: tokenRecord.email,
    token: tokenRecord.token
  });
  setAccessCookie(response, tokenRecord.token);
  return response;
}
