import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { z } from "zod";

import { verifyAccessToken } from "@/lib/lemonsqueezy";
import { saveRecording } from "@/lib/storage";

export const runtime = "nodejs";

const payloadSchema = z.object({
  title: z.string().min(4).max(120)
});

async function resolveAuth() {
  const cookieStore = await cookies();
  const cookieToken = cookieStore.get("tr_access")?.value ?? null;

  if (cookieToken) {
    const claims = await verifyAccessToken(cookieToken);
    if (claims) {
      return claims;
    }
  }

  return null;
}

export async function POST(request: Request) {
  const auth = await resolveAuth();
  if (!auth) {
    const authHeader = request.headers.get("authorization");
    if (!authHeader?.toLowerCase().startsWith("bearer ")) {
      return NextResponse.json(
        { error: "Unauthorized. Purchase required before uploads are enabled." },
        { status: 401 }
      );
    }

    const bearerToken = authHeader.slice("bearer ".length).trim();
    const tokenClaims = await verifyAccessToken(bearerToken);
    if (!tokenClaims) {
      return NextResponse.json({ error: "Invalid access token." }, { status: 401 });
    }

    return handleUpload(request, tokenClaims.email);
  }

  return handleUpload(request, auth.email);
}

async function handleUpload(request: Request, ownerEmail: string) {
  const form = await request.formData();

  const titleResult = payloadSchema.safeParse({
    title: form.get("title")
  });

  if (!titleResult.success) {
    return NextResponse.json({ error: "Title is required and must be 4-120 chars." }, { status: 400 });
  }

  const cast = form.get("cast");
  if (!(cast instanceof File)) {
    return NextResponse.json({ error: "Missing cast file." }, { status: 400 });
  }

  const gif = form.get("gif");
  const mp4 = form.get("mp4");

  const recording = await saveRecording({
    title: titleResult.data.title,
    ownerEmail,
    cast: Buffer.from(await cast.arrayBuffer()),
    gif: gif instanceof File ? Buffer.from(await gif.arrayBuffer()) : null,
    mp4: mp4 instanceof File ? Buffer.from(await mp4.arrayBuffer()) : null
  });

  return NextResponse.json({
    id: recording.id,
    title: recording.title,
    shareUrl: `/r/${recording.id}`,
    castUrl: recording.castUrl,
    gifUrl: recording.gifUrl,
    mp4Url: recording.mp4Url,
    createdAt: recording.createdAt
  });
}
