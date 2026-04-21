import { NextRequest, NextResponse } from "next/server";

import { getSessionFromRequest } from "@/lib/auth";
import { listRecordingsByOwner } from "@/lib/storage";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const session = await getSessionFromRequest(request);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const recordings = await listRecordingsByOwner(session.email);
  const origin = request.nextUrl.origin;

  return NextResponse.json({
    recordings: recordings.map((recording) => ({
      id: recording.id,
      title: recording.title,
      createdAt: recording.createdAt,
      expiresAt: recording.expiresAt,
      shareUrl: `${origin}/r/${recording.id}`,
      assets: {
        cast: `${origin}/api/recordings/${recording.id}/assets/cast`,
        gif: recording.gifPath ? `${origin}/api/recordings/${recording.id}/assets/gif` : null,
        mp4: recording.mp4Path ? `${origin}/api/recordings/${recording.id}/assets/mp4` : null
      }
    }))
  });
}
