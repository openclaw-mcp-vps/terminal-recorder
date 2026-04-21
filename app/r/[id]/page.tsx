import type { Metadata } from "next";
import { notFound } from "next/navigation";

import RecordingPlayer from "@/components/RecordingPlayer";
import { Card, CardContent, CardDescription, CardTitle } from "@/components/ui/card";
import { getRecordingById } from "@/lib/storage";

export async function generateMetadata({
  params
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const recording = await getRecordingById(id);

  if (!recording) {
    return {
      title: "Recording not found"
    };
  }

  return {
    title: `${recording.title} | Terminal Recorder`,
    description: "Hosted terminal recording with cast playback, GIF, and MP4 downloads."
  };
}

export default async function RecordingPage({
  params
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const recording = await getRecordingById(id);

  if (!recording) {
    notFound();
  }

  const castSrc = `/api/recordings/${recording.id}/assets/cast`;
  const gifSrc = recording.gifPath ? `/api/recordings/${recording.id}/assets/gif` : null;
  const mp4Src = recording.mp4Path ? `/api/recordings/${recording.id}/assets/mp4` : null;

  return (
    <main className="mx-auto min-h-screen max-w-5xl px-5 py-10">
      <Card>
        <CardTitle>{recording.title}</CardTitle>
        <CardDescription className="mt-1">
          Published {new Date(recording.createdAt).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" })}
        </CardDescription>
        <CardContent className="space-y-4">
          <RecordingPlayer castSrc={castSrc} gifSrc={gifSrc} mp4Src={mp4Src} />
          <div className="flex flex-wrap gap-3 text-sm text-blue-200">
            <a href={castSrc} className="underline underline-offset-4">
              Download cast
            </a>
            {gifSrc ? (
              <a href={gifSrc} className="underline underline-offset-4">
                Download GIF
              </a>
            ) : null}
            {mp4Src ? (
              <a href={mp4Src} className="underline underline-offset-4">
                Download MP4
              </a>
            ) : null}
          </div>
        </CardContent>
      </Card>
    </main>
  );
}
