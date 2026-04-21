import { randomUUID } from "node:crypto";

import { NextRequest, NextResponse } from "next/server";

import { getSessionFromRequest } from "@/lib/auth";
import { createRecording, saveRecordingAsset } from "@/lib/storage";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const session = await getSessionFromRequest(request);
  if (!session) {
    return NextResponse.json(
      { error: "Unauthorized. Set Bearer token or dashboard cookie." },
      { status: 401 }
    );
  }

  const formData = await request.formData();
  const cast = formData.get("cast");
  const gif = formData.get("gif");
  const mp4 = formData.get("mp4");
  const rawTitle = formData.get("title");

  if (!(cast instanceof File)) {
    return NextResponse.json({ error: "Missing cast file in `cast` field." }, { status: 400 });
  }

  const recordingId = randomUUID();

  const castPath = await saveRecordingAsset({
    recordingId,
    fileName: "session.cast",
    bytes: Buffer.from(await cast.arrayBuffer())
  });

  const gifPath =
    gif instanceof File
      ? await saveRecordingAsset({
          recordingId,
          fileName: "session.gif",
          bytes: Buffer.from(await gif.arrayBuffer())
        })
      : null;

  const mp4Path =
    mp4 instanceof File
      ? await saveRecordingAsset({
          recordingId,
          fileName: "session.mp4",
          bytes: Buffer.from(await mp4.arrayBuffer())
        })
      : null;

  const recording = await createRecording({
    recordingId,
    ownerEmail: session.email,
    title: typeof rawTitle === "string" ? rawTitle : "Terminal session",
    castPath,
    gifPath,
    mp4Path,
    plan: session.plan
  });

  const origin = request.nextUrl.origin;

  return NextResponse.json({
    id: recording.id,
    title: recording.title,
    createdAt: recording.createdAt,
    expiresAt: recording.expiresAt,
    shareUrl: `${origin}/r/${recording.id}`,
    assets: {
      cast: `${origin}/api/recordings/${recording.id}/assets/cast`,
      gif: gifPath ? `${origin}/api/recordings/${recording.id}/assets/gif` : null,
      mp4: mp4Path ? `${origin}/api/recordings/${recording.id}/assets/mp4` : null
    }
  });
}
