import { NextRequest, NextResponse } from "next/server";
import { getRecordingById, readAsset, resolveAssetFromFilename } from "@/lib/storage";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ recordingId: string; filename: string }> }
) {
  const params = await context.params;
  const recording = await getRecordingById(params.recordingId);
  if (!recording) {
    return new NextResponse("Not found", { status: 404 });
  }

  const filename = decodeURIComponent(params.filename);
  const asset = resolveAssetFromFilename(recording, filename);
  if (!asset) {
    return new NextResponse("File not found", { status: 404 });
  }

  const buffer = await readAsset(asset);
  if (!buffer) {
    return new NextResponse("Unable to load file", { status: 404 });
  }

  return new NextResponse(new Uint8Array(buffer), {
    status: 200,
    headers: {
      "content-type": asset.contentType,
      "cache-control": "public, max-age=31536000, immutable"
    }
  });
}
