import Link from "next/link";
import { notFound } from "next/navigation";
import { headers } from "next/headers";
import { RecordingPlayer } from "@/components/RecordingPlayer";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getRecordingById, toPublicRecording } from "@/lib/storage";

function toOrigin(headerBag: Headers) {
  const host = headerBag.get("x-forwarded-host") ?? headerBag.get("host") ?? "localhost:3000";
  const proto = headerBag.get("x-forwarded-proto") ?? "http";
  return `${proto}://${host}`;
}

export default async function RecordingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const record = await getRecordingById(id);

  if (!record) {
    notFound();
  }

  const headerBag = await headers();
  const publicRecord = toPublicRecording(record, toOrigin(headerBag));

  return (
    <main className="mx-auto min-h-screen max-w-5xl px-6 py-14">
      <Link href="/" className="text-sm text-slate-400 hover:text-slate-200">
        ← Back to home
      </Link>

      <h1 className="mt-4 text-4xl font-bold text-slate-100">{publicRecord.title}</h1>
      <p className="mt-2 text-sm text-slate-400">Published {new Date(publicRecord.createdAt).toLocaleString()}</p>

      <Card className="mt-6">
        <CardHeader>
          <CardTitle className="text-slate-100">Terminal Playback</CardTitle>
          <CardDescription>
            Interactive asciinema playback with downloadable artifact formats for docs and social posting.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {publicRecord.castUrl ? (
            <RecordingPlayer castUrl={publicRecord.castUrl} cols={publicRecord.cols ?? 100} rows={publicRecord.rows ?? 32} autoPlay />
          ) : (
            <p className="text-sm text-slate-300">No cast file available for this recording.</p>
          )}

          <div className="mt-5 flex flex-wrap gap-3 text-sm">
            {publicRecord.castUrl ? (
              <a className="rounded-md border border-slate-700 px-3 py-2 hover:bg-slate-800" href={publicRecord.castUrl}>
                Download .cast
              </a>
            ) : null}
            {publicRecord.gifUrl ? (
              <a className="rounded-md border border-slate-700 px-3 py-2 hover:bg-slate-800" href={publicRecord.gifUrl}>
                Download .gif
              </a>
            ) : null}
            {publicRecord.mp4Url ? (
              <a className="rounded-md border border-slate-700 px-3 py-2 hover:bg-slate-800" href={publicRecord.mp4Url}>
                Download .mp4
              </a>
            ) : null}
          </div>
        </CardContent>
      </Card>
    </main>
  );
}
