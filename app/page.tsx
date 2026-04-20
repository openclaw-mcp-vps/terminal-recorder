import { ArrowRight, Clock3, HardDriveDownload, UploadCloud } from "lucide-react";
import Link from "next/link";

import { Pricing } from "@/components/pricing";
import { RecorderCli } from "@/components/recorder-cli";
import { Card } from "@/components/ui/card";

export default function HomePage() {
  return (
    <main className="terminal-grid min-h-screen">
      <div className="mx-auto max-w-6xl px-4 pb-20 pt-10 md:px-6">
        <header className="rounded-2xl border border-slate-800 bg-slate-950/70 p-6 md:p-10">
          <p className="inline-flex rounded-full border border-emerald-700/40 bg-emerald-800/20 px-3 py-1 text-xs font-semibold text-emerald-300">
            Terminal Recorder for DevTool Teams
          </p>
          <h1 className="mt-4 max-w-4xl text-3xl font-bold leading-tight text-slate-50 md:text-5xl">
            Terminal Recorder: one command to capture CLI demos and publish share-ready assets.
          </h1>
          <p className="mt-4 max-w-3xl text-sm text-slate-300 md:text-lg">
            Install the `tr` CLI and run `tr record`. We capture your terminal session locally, generate asciinema,
            GIF, and MP4 output, then host a polished playback page instantly.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400"
            >
              Open Dashboard
              <ArrowRight className="h-4 w-4" />
            </Link>
            <a
              href="#pricing"
              className="inline-flex items-center rounded-xl border border-slate-700 px-4 py-2 text-sm font-semibold text-slate-200 transition hover:border-slate-500"
            >
              View Pricing
            </a>
          </div>
        </header>

        <section className="mt-8 grid gap-4 md:grid-cols-3">
          <Card className="p-5">
            <Clock3 className="h-5 w-5 text-emerald-400" />
            <h2 className="mt-3 text-lg font-semibold text-slate-100">Problem</h2>
            <p className="mt-2 text-sm text-slate-400">
              VHS and ffmpeg workflows produce beautiful demos, but setup drift across contributors blocks consistent
              demo velocity.
            </p>
          </Card>
          <Card className="p-5">
            <HardDriveDownload className="h-5 w-5 text-emerald-400" />
            <h2 className="mt-3 text-lg font-semibold text-slate-100">Solution</h2>
            <p className="mt-2 text-sm text-slate-400">
              `tr record` bundles capture and export in one flow: one terminal session in, three output formats out.
            </p>
          </Card>
          <Card className="p-5">
            <UploadCloud className="h-5 w-5 text-emerald-400" />
            <h2 className="mt-3 text-lg font-semibold text-slate-100">Why teams pay</h2>
            <p className="mt-2 text-sm text-slate-400">
              Hosted links with retention controls remove handoffs. Devtool makers ship reproducible demos without
              editing video files.
            </p>
          </Card>
        </section>

        <section className="mt-8 grid gap-6 md:grid-cols-2">
          <div className="space-y-3 rounded-2xl border border-slate-800 bg-slate-950/60 p-6">
            <h2 className="text-2xl font-semibold text-slate-100">One-command workflow</h2>
            <p className="text-sm text-slate-400 md:text-base">
              Capture your CLI tutorial, then let Terminal Recorder generate playback artifacts and hosting links.
              Free users get 30-day retention. Pro keeps all recordings forever.
            </p>
            <ul className="space-y-2 text-sm text-slate-300">
              <li>• Works with any shell-based workflow (bash, zsh, fish).</li>
              <li>• Produces `.cast`, `.gif`, and `.mp4` without manual ffmpeg scripts.</li>
              <li>• Upload endpoint returns an instant share URL for docs and changelogs.</li>
            </ul>
          </div>
          <RecorderCli apiBaseUrl="https://terminal-recorder.dev" />
        </section>

        <div className="mt-10">
          <Pricing />
        </div>

        <section className="mt-10 rounded-2xl border border-slate-800 bg-slate-950/70 p-6">
          <h2 className="text-2xl font-semibold text-slate-100">FAQ</h2>
          <div className="mt-5 space-y-4 text-sm text-slate-300">
            <article>
              <h3 className="font-semibold text-slate-100">How is this different from VHS?</h3>
              <p className="mt-1 text-slate-400">
                VHS is excellent for scripted recordings, but teams still need local setup and conversion pipelines.
                Terminal Recorder centralizes hosting and removes per-user environment drift.
              </p>
            </article>
            <article>
              <h3 className="font-semibold text-slate-100">Can I keep recordings private?</h3>
              <p className="mt-1 text-slate-400">
                Yes. Use the dashboard to keep links internal until release. Share URLs can be generated only when you
                are ready.
              </p>
            </article>
            <article>
              <h3 className="font-semibold text-slate-100">What unlocks after purchase?</h3>
              <p className="mt-1 text-slate-400">
                Upload tokens and hosted playback management in the dashboard are behind purchase verification and an
                access cookie.
              </p>
            </article>
          </div>
        </section>
      </div>
    </main>
  );
}
