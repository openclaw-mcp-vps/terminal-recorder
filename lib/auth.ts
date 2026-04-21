import { cookies } from "next/headers";
import { type NextRequest, NextResponse } from "next/server";

import { getAccessToken } from "@/lib/storage";

export const ACCESS_COOKIE_NAME = "tr_access_token";

const THIRTY_DAYS_IN_SECONDS = 60 * 60 * 24 * 30;

export async function getSessionFromCookie() {
  const cookieStore = await cookies();
  const token = cookieStore.get(ACCESS_COOKIE_NAME)?.value;
  if (!token) {
    return null;
  }

  return getAccessToken(token);
}

export async function getSessionFromRequest(request: NextRequest) {
  const header = request.headers.get("authorization");

  if (header?.startsWith("Bearer ")) {
    const tokenFromHeader = header.slice("Bearer ".length).trim();
    if (tokenFromHeader) {
      const bearerSession = await getAccessToken(tokenFromHeader);
      if (bearerSession) {
        return bearerSession;
      }
    }
  }

  const tokenFromCookie = request.cookies.get(ACCESS_COOKIE_NAME)?.value;
  if (!tokenFromCookie) {
    return null;
  }

  return getAccessToken(tokenFromCookie);
}

export function setAccessCookie(response: NextResponse, token: string) {
  response.cookies.set({
    name: ACCESS_COOKIE_NAME,
    value: token,
    path: "/",
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: THIRTY_DAYS_IN_SECONDS
  });
}
