import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { readAccessGrantFromRequest } from "@/lib/auth";
import { createRecording, saveAsset, toPublicRecording } from "@/lib/storage";

function readNumeric(field: FormDataEntryValue | null) {
  if (typeof field !== "string") {
    return undefined;
  }

  const value = Number(field);
  if (!Number.isFinite(value)) {
    return undefined;
  }

  return value;
}

async function maybeSaveAsset(recordingId: string, field: FormDataEntryValue | null) {
  if (!field || typeof field === "string") {
    return undefined;
  }

  const buffer = Buffer.from(await field.arrayBuffer());
  if (!buffer.byteLength) {
    return undefined;
  }

  return saveAsset({
    recordingId,
    filename: field.name,
    contentType: field.type || "application/octet-stream",
    bytes: buffer
  });
}

export async function POST(request: NextRequest) {
  const grant = readAccessGrantFromRequest(request);
  if (!grant) {
    return NextResponse.json({ error: "Unauthorized. Provide access cookie or bearer token." }, { status: 401 });
  }

  const form = await request.formData();
  const castFile = form.get("cast");
  if (!castFile || typeof castFile === "string") {
    return NextResponse.json({ error: "Missing required cast file." }, { status: 400 });
  }

  const recordingId = randomUUID();
  const [cast, gif, mp4] = await Promise.all([
    maybeSaveAsset(recordingId, castFile),
    maybeSaveAsset(recordingId, form.get("gif")),
    maybeSaveAsset(recordingId, form.get("mp4"))
  ]);

  const titleField = form.get("title");
  const title =
    typeof titleField === "string" && titleField.trim().length > 0
      ? titleField.trim()
      : `Terminal recording ${new Date().toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" })}`;

  const recording = await createRecording({
    id: recordingId,
    title,
    ownerEmail: grant.email,
    plan: grant.plan,
    assets: {
      cast,
      gif,
      mp4
    },
    command: typeof form.get("command") === "string" ? String(form.get("command")) : undefined,
    cols: readNumeric(form.get("cols")),
    rows: readNumeric(form.get("rows")),
    durationSeconds: readNumeric(form.get("durationSeconds"))
  });

  const publicRecord = toPublicRecording(recording, request.nextUrl.origin);

  return NextResponse.json({
    ok: true,
    recording: publicRecord
  });
}
