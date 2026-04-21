import { readFile } from "node:fs/promises";

import { type NextRequest, NextResponse } from "next/server";

import { getRecordingAssetPath, getRecordingById } from "@/lib/storage";

const MIME_BY_KIND: Record<string, string> = {
  cast: "application/x-asciicast",
  gif: "image/gif",
  mp4: "video/mp4"
};

export const runtime = "nodejs";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string; kind: string }> }
) {
  const { id, kind } = await context.params;
  if (!["cast", "gif", "mp4"].includes(kind)) {
    return NextResponse.json({ error: "Unsupported asset type." }, { status: 400 });
  }

  const recording = await getRecordingById(id);
  if (!recording) {
    return NextResponse.json({ error: "Recording not found." }, { status: 404 });
  }

  const path = await getRecordingAssetPath(recording, kind as "cast" | "gif" | "mp4");

  if (!path) {
    return NextResponse.json({ error: "Asset missing." }, { status: 404 });
  }

  const data = await readFile(path);

  return new NextResponse(data, {
    headers: {
      "Content-Type": MIME_BY_KIND[kind],
      "Cache-Control": "public, max-age=31536000, immutable"
    }
  });
}
