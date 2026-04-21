import Link from "next/link";

import DownloadCLI from "@/components/DownloadCLI";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { getSessionFromCookie } from "@/lib/auth";
import { listRecordingsByOwner } from "@/lib/storage";

const paymentLink = process.env.NEXT_PUBLIC_STRIPE_PAYMENT_LINK as string;

export default async function DashboardPage({
  searchParams
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const session = await getSessionFromCookie();

  if (!session) {
    const accessFlag = typeof params.access === "string" ? params.access : "";

    return (
      <main className="mx-auto flex min-h-screen max-w-4xl flex-col gap-6 px-5 py-10">
        <Card>
          <CardTitle>Dashboard Locked</CardTitle>
          <CardDescription className="mt-2">
            Purchase Pro with Stripe, then activate access using the same checkout email.
          </CardDescription>
          <CardContent className="space-y-4 text-sm text-zinc-300">
            <a href={paymentLink}>
              <Button>Buy Pro Access</Button>
            </a>

            <form action="/api/access/claim" method="post" className="space-y-3 rounded-lg border border-[#28364b] p-4">
              <label className="block text-xs uppercase tracking-wide text-zinc-400" htmlFor="email">
                Stripe Checkout Email
              </label>
              <Input
                id="email"
                name="email"
                type="email"
                placeholder="you@company.com"
                required
                autoComplete="email"
              />
              <Button type="submit">Activate Dashboard</Button>
            </form>

            {accessFlag === "denied" ? (
              <p className="rounded-md border border-red-400/30 bg-red-400/10 px-3 py-2 text-red-200">
                No completed purchase was found for this email yet. Once Stripe webhook delivery lands,
                activation succeeds immediately.
              </p>
            ) : null}
          </CardContent>
        </Card>

        <DownloadCLI />
      </main>
    );
  }

  const recordings = await listRecordingsByOwner(session.email);

  return (
    <main className="mx-auto flex min-h-screen max-w-5xl flex-col gap-6 px-5 py-10">
      <Card>
        <CardTitle className="flex flex-wrap items-center gap-2">
          Dashboard
          <Badge className="border-emerald-400/30 bg-emerald-400/10 text-emerald-200">Pro Active</Badge>
        </CardTitle>
        <CardDescription className="mt-1">
          Signed in as {session.email}. Use this API token for CLI uploads.
        </CardDescription>
        <CardContent className="space-y-3">
          <div className="rounded-md border border-[#293548] bg-[#0d1117] p-4">
            <p className="text-xs uppercase tracking-wide text-zinc-400">CLI API Token</p>
            <p className="mt-2 break-all font-mono text-sm text-blue-100">{session.token}</p>
            <p className="mt-2 text-xs text-zinc-400">
              Export with <code>TR_API_TOKEN</code> before running <code>tr record</code>.
            </p>
          </div>
          <a href={paymentLink} className="inline-flex">
            <Button variant="secondary">Manage Stripe Subscription</Button>
          </a>
        </CardContent>
      </Card>

      <DownloadCLI />

      <Card>
        <CardTitle>Hosted Recordings</CardTitle>
        <CardDescription className="mt-1">
          Every upload includes a public player and direct asset links.
        </CardDescription>
        <CardContent>
          {recordings.length === 0 ? (
            <p className="text-sm text-zinc-400">
              No recordings uploaded yet. Run <code>tr record --title "demo"</code> with your token.
            </p>
          ) : (
            <ul className="space-y-3">
              {recordings.map((recording) => (
                <li key={recording.id} className="rounded-lg border border-[#27354b] bg-[#0d1117] p-4">
                  <p className="font-semibold text-zinc-100">{recording.title}</p>
                  <p className="mt-1 text-xs text-zinc-400">
                    Uploaded {new Date(recording.createdAt).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" })}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-3 text-sm text-blue-200">
                    <Link href={`/r/${recording.id}`} className="underline underline-offset-4">
                      Open player
                    </Link>
                    <a href={`/api/recordings/${recording.id}/assets/cast`} className="underline underline-offset-4">
                      .cast
                    </a>
                    {recording.gifPath ? (
                      <a href={`/api/recordings/${recording.id}/assets/gif`} className="underline underline-offset-4">
                        .gif
                      </a>
                    ) : null}
                    {recording.mp4Path ? (
                      <a href={`/api/recordings/${recording.id}/assets/mp4`} className="underline underline-offset-4">
                        .mp4
                      </a>
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </main>
  );
}
