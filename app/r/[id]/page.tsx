import type { Metadata } from "next";
import Link from "next/link";
import { Download, Video } from "lucide-react";
import { notFound } from "next/navigation";

import { TerminalPlayer } from "@/components/terminal-player";
import { getRecordingById } from "@/lib/storage";

type RecordingPageProps = {
  params: Promise<{ id: string }>;
};

export async function generateMetadata({ params }: RecordingPageProps): Promise<Metadata> {
  const { id } = await params;
  const recording = await getRecordingById(id);

  if (!recording) {
    return {
      title: "Recording Not Found"
    };
  }

  return {
    title: recording.title,
    description: `Watch ${recording.title} recorded with Terminal Recorder.`
  };
}

export default async function RecordingPage({ params }: RecordingPageProps) {
  const { id } = await params;
  const recording = await getRecordingById(id);

  if (!recording) {
    notFound();
  }

  return (
    <main className="mx-auto min-h-screen w-full max-w-5xl px-4 py-10 md:px-6">
      <section className="rounded-2xl border border-slate-800 bg-slate-950/70 p-6 md:p-8">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs uppercase tracking-wide text-emerald-300">Hosted Terminal Recording</p>
            <h1 className="mt-1 text-2xl font-bold text-slate-50 md:text-3xl">{recording.title}</h1>
            <p className="mt-2 text-sm text-slate-400">
              Captured on {new Date(recording.createdAt).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" })}
            </p>
          </div>
          <Link
            href="/dashboard"
            className="rounded-lg border border-slate-700 px-3 py-2 text-xs font-semibold text-slate-300 transition hover:border-slate-500"
          >
            Dashboard
          </Link>
        </div>

        <div className="mt-6">
          <TerminalPlayer castUrl={recording.castUrl} />
        </div>

        <div className="mt-6 grid gap-3 md:grid-cols-3">
          <a
            href={recording.castUrl}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-700 px-3 py-2 text-sm text-slate-200 transition hover:border-slate-500"
          >
            <Download className="h-4 w-4" />
            Download .cast
          </a>
          {recording.gifUrl ? (
            <a
              href={recording.gifUrl}
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-700 px-3 py-2 text-sm text-slate-200 transition hover:border-slate-500"
            >
              <Download className="h-4 w-4" />
              Download GIF
            </a>
          ) : (
            <div className="inline-flex items-center justify-center rounded-lg border border-slate-800 px-3 py-2 text-sm text-slate-500">
              GIF not generated
            </div>
          )}
          {recording.mp4Url ? (
            <a
              href={recording.mp4Url}
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-700 px-3 py-2 text-sm text-slate-200 transition hover:border-slate-500"
            >
              <Video className="h-4 w-4" />
              Download MP4
            </a>
          ) : (
            <div className="inline-flex items-center justify-center rounded-lg border border-slate-800 px-3 py-2 text-sm text-slate-500">
              MP4 not generated
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
