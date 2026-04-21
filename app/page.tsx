import type { Metadata } from "next";
import { ArrowRight, CheckCircle2, Clock3, Film, Globe, Terminal } from "lucide-react";

import DownloadCLI from "@/components/DownloadCLI";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardTitle } from "@/components/ui/card";

const paymentLink = process.env.NEXT_PUBLIC_STRIPE_PAYMENT_LINK as string;

const faq = [
  {
    q: "What does `tr record` generate?",
    a: "A single command creates an asciinema cast, GIF preview, MP4 export, and a hosted share page URL."
  },
  {
    q: "How does retention work?",
    a: "Free uploads keep recordings for 30 days. Pro keeps every recording with no storage cap."
  },
  {
    q: "Can I embed recordings in docs?",
    a: "Yes. Every recording gets a public share URL plus direct links to cast, GIF, and MP4 assets for embeds."
  },
  {
    q: "Who is this for?",
    a: "Developer tool teams, documentation engineers, and DevRel teams that ship CLI tutorials every week."
  }
];

export const metadata: Metadata = {
  title: "Terminal Recorder — Capture and host CLI demos in one command",
  description:
    "Install the tr CLI, run tr record, and publish terminal demos instantly with asciinema, GIF, MP4, and hosted sharing.",
  openGraph: {
    title: "Terminal Recorder",
    description:
      "Hosted terminal recording for devtool teams. One command to capture and publish demos.",
    url: "https://terminal-recorder.dev",
    type: "website"
  }
};

export default function HomePage() {
  return (
    <main className="mx-auto max-w-6xl px-5 py-8 md:py-14">
      <header className="rounded-2xl border border-[#253347] bg-[#0f1828]/80 p-7 md:p-10">
        <div className="flex flex-wrap items-center gap-3">
          <Badge>Developer Productivity</Badge>
          <Badge className="border-emerald-400/30 bg-emerald-400/10 text-emerald-200">$5/mo Pro</Badge>
        </div>

        <h1 className="mt-5 max-w-4xl text-3xl font-bold leading-tight md:text-5xl">
          Terminal Recorder:
          <span className="text-blue-300"> record CLI demos once, publish everywhere</span>
        </h1>
        <p className="mt-4 max-w-3xl text-base text-zinc-300 md:text-lg">
          `tr record` captures your shell session and ships a polished recording bundle automatically:
          asciinema for docs, GIF for social, MP4 for product pages, and a hosted link for sharing.
        </p>

        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <a href={paymentLink}>
            <Button size="lg" className="w-full sm:w-auto">
              Buy Pro Access
              <ArrowRight className="h-4 w-4" />
            </Button>
          </a>
          <a href="/dashboard">
            <Button variant="secondary" size="lg" className="w-full sm:w-auto">
              Open Dashboard
            </Button>
          </a>
        </div>
      </header>

      <section className="mt-10 grid gap-4 md:grid-cols-3">
        <Card>
          <CardTitle className="flex items-center gap-2">
            <Clock3 className="h-4 w-4 text-blue-300" />
            Problem
          </CardTitle>
          <CardContent>
            <p className="text-sm text-zinc-300">
              VHS and local recording stacks are powerful, but each teammate must install fonts, renderers,
              and ffmpeg before they can ship one clean demo.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardTitle className="flex items-center gap-2">
            <Terminal className="h-4 w-4 text-blue-300" />
            Solution
          </CardTitle>
          <CardContent>
            <p className="text-sm text-zinc-300">
              Terminal Recorder standardizes capture in one CLI command and centralizes hosting so every demo
              has the same quality bar.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardTitle className="flex items-center gap-2">
            <Globe className="h-4 w-4 text-blue-300" />
            Outcome
          </CardTitle>
          <CardContent>
            <p className="text-sm text-zinc-300">
              Demo links are instantly shareable with teammates, docs, product marketing, and launch threads.
            </p>
          </CardContent>
        </Card>
      </section>

      <section className="mt-10 grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
        <Card>
          <CardTitle>Built for devtool teams</CardTitle>
          <CardDescription className="mt-1">
            Fast path from terminal workflow to polished public demo.
          </CardDescription>
          <CardContent className="space-y-4 text-sm text-zinc-300">
            <p className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" />
              Capture full shell session with timing data for accurate playback.
            </p>
            <p className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" />
              Auto-render `cast`, `gif`, and `mp4` outputs for docs, social posts, and sales pages.
            </p>
            <p className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" />
              Hosted recording URLs with instant previews and asset downloads.
            </p>
            <p className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" />
              Dashboard control over all recordings from your team account.
            </p>
          </CardContent>
        </Card>

        <DownloadCLI />
      </section>

      <section className="mt-10 grid gap-4 md:grid-cols-2">
        <Card>
          <CardTitle className="flex items-center gap-2">
            <Film className="h-4 w-4 text-blue-300" />
            Pricing
          </CardTitle>
          <CardContent className="space-y-3 text-sm">
            <div className="rounded-lg border border-[#27354b] bg-[#0d1117] p-4">
              <p className="font-semibold text-zinc-100">Free</p>
              <p className="mt-1 text-zinc-300">Recordings hosted for 30 days.</p>
            </div>
            <div className="rounded-lg border border-blue-500/40 bg-blue-500/10 p-4">
              <p className="font-semibold text-blue-100">Pro — $5/month</p>
              <p className="mt-1 text-zinc-200">Unlimited recordings, unlimited retention, dashboard access.</p>
              <a href={paymentLink} className="mt-3 inline-block">
                <Button>Upgrade with Stripe Checkout</Button>
              </a>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardTitle>FAQ</CardTitle>
          <CardContent className="space-y-4 text-sm">
            {faq.map((item) => (
              <div key={item.q}>
                <h3 className="font-medium text-zinc-100">{item.q}</h3>
                <p className="mt-1 text-zinc-300">{item.a}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      </section>
    </main>
  );
}
