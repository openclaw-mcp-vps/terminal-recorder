import { cookies } from "next/headers";
import Link from "next/link";
import { ExternalLink, Lock, Video } from "lucide-react";

import { Pricing } from "@/components/pricing";
import { RecorderCli } from "@/components/recorder-cli";
import { Button } from "@/components/ui/button";
import { signAccessToken, verifyAccessToken } from "@/lib/lemonsqueezy";
import { listRecordingsByOwner } from "@/lib/storage";

export default async function DashboardPage() {
  const cookieStore = await cookies();
  const token = cookieStore.get("tr_access")?.value;
  const claims = token ? await verifyAccessToken(token) : null;

  if (!claims) {
    return (
      <main className="mx-auto min-h-screen w-full max-w-5xl px-4 py-12 md:px-6">
        <section className="rounded-2xl border border-slate-800 bg-slate-950/70 p-6 md:p-8">
          <p className="inline-flex items-center gap-2 rounded-full border border-amber-700/40 bg-amber-900/20 px-3 py-1 text-xs font-semibold text-amber-300">
            <Lock className="h-3.5 w-3.5" />
            Upload dashboard locked
          </p>
          <h1 className="mt-4 text-3xl font-bold text-slate-50">Unlock hosted recordings</h1>
          <p className="mt-3 max-w-2xl text-sm text-slate-300 md:text-base">
            Purchase Pro, then paste your Lemon Squeezy order ID and checkout email to activate cookie-based access on
            this browser.
          </p>

          <form
            action="/api/entitlements"
            method="post"
            className="mt-6 grid gap-3 rounded-xl border border-slate-800 bg-slate-900/60 p-4 md:grid-cols-3"
          >
            <label className="flex flex-col gap-1 text-xs text-slate-400 md:col-span-1">
              Checkout Email
              <input
                type="email"
                name="email"
                required
                className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 outline-none ring-emerald-500/50 transition focus:ring"
                placeholder="you@company.com"
              />
            </label>
            <label className="flex flex-col gap-1 text-xs text-slate-400 md:col-span-1">
              Order ID
              <input
                type="text"
                name="orderId"
                required
                className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-100 outline-none ring-emerald-500/50 transition focus:ring"
                placeholder="123456"
              />
            </label>
            <Button type="submit" className="h-fit self-end rounded-lg" size="default">
              Activate Access
            </Button>
          </form>
        </section>

        <div className="mt-8">
          <Pricing compact />
        </div>
      </main>
    );
  }

  const uploadToken = await signAccessToken(
    {
      email: claims.email,
      orderId: claims.orderId,
      plan: claims.plan
    },
    "12h"
  );

  const recordings = await listRecordingsByOwner(claims.email);
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

  return (
    <main className="mx-auto min-h-screen w-full max-w-5xl px-4 py-12 md:px-6">
      <section className="rounded-2xl border border-slate-800 bg-slate-950/70 p-6 md:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-emerald-300">Plan: {claims.plan}</p>
            <h1 className="mt-1 text-3xl font-bold text-slate-50">Recorder Dashboard</h1>
          </div>
          <Link
            href="/"
            className="rounded-lg border border-slate-700 px-3 py-2 text-xs font-semibold text-slate-300 transition hover:border-slate-500"
          >
            Back to Landing
          </Link>
        </div>

        <p className="mt-3 text-sm text-slate-400">
          Authenticated as {claims.email}. Upload API access is unlocked in this browser via a signed HTTP-only cookie.
        </p>

        <div className="mt-6">
          <RecorderCli apiBaseUrl={appUrl} uploadToken={uploadToken} />
        </div>
      </section>

      <section className="mt-8 rounded-2xl border border-slate-800 bg-slate-950/70 p-6">
        <div className="flex items-center gap-2 text-slate-100">
          <Video className="h-5 w-5 text-emerald-400" />
          <h2 className="text-xl font-semibold">Your hosted recordings</h2>
        </div>

        {recordings.length === 0 ? (
          <p className="mt-4 text-sm text-slate-400">
            No uploads yet. Run `tr record --title "release walkthrough"` with your `TR_ACCESS_TOKEN` to create the
            first hosted page.
          </p>
        ) : (
          <ul className="mt-4 space-y-3">
            {recordings.map((recording) => (
              <li
                key={recording.id}
                className="rounded-xl border border-slate-800 bg-slate-900/40 p-4 text-sm text-slate-300"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="font-semibold text-slate-100">{recording.title}</p>
                    <p className="text-xs text-slate-500">
                      {new Date(recording.createdAt).toLocaleString("en-US", {
                        dateStyle: "medium",
                        timeStyle: "short"
                      })}
                    </p>
                  </div>
                  <Link
                    href={`/r/${recording.id}`}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-200 transition hover:border-slate-500"
                  >
                    Open Playback
                    <ExternalLink className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
