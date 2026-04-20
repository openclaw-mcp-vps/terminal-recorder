import { NextRequest, NextResponse } from "next/server";
import { readAccessGrantFromRequest } from "@/lib/auth";
import { listRecordingsByOwner, toPublicRecording } from "@/lib/storage";

export async function GET(request: NextRequest) {
  const grant = readAccessGrantFromRequest(request);
  if (!grant) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const recordings = await listRecordingsByOwner(grant.email);
  return NextResponse.json({
    recordings: recordings.map((recording) => toPublicRecording(recording, request.nextUrl.origin))
  });
}
