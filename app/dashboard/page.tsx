import { cookies, headers } from "next/headers";
import Link from "next/link";
import { AccessClaimForm } from "@/components/AccessClaimForm";
import { PricingTable } from "@/components/PricingTable";
import { RecordingPlayer } from "@/components/RecordingPlayer";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ACCESS_COOKIE_NAME, verifyAccessToken } from "@/lib/auth";
import { getCheckoutUrl } from "@/lib/lemonsqueezy";
import { listRecordingsByOwner, toPublicRecording } from "@/lib/storage";

function toOrigin(headerBag: Headers) {
  const host = headerBag.get("x-forwarded-host") ?? headerBag.get("host") ?? "localhost:3000";
  const proto = headerBag.get("x-forwarded-proto") ?? "http";
  return `${proto}://${host}`;
}

export default async function DashboardPage() {
  const cookieBag = await cookies();
  const headerBag = await headers();
  const origin = toOrigin(headerBag);
  const token = cookieBag.get(ACCESS_COOKIE_NAME)?.value;
  const grant = verifyAccessToken(token);
  const checkoutUrl = getCheckoutUrl();

  if (!grant) {
    return (
      <main className="mx-auto min-h-screen max-w-5xl px-6 py-16">
        <h1 className="text-4xl font-bold text-slate-100">Dashboard Locked</h1>
        <p className="mt-4 max-w-3xl text-slate-300">
          Terminal Recorder hosting is protected by a purchase-validated cookie. Complete checkout, then unlock this browser with
          your order ID and checkout email.
        </p>

        <div className="mt-8">
          <PricingTable checkoutUrl={checkoutUrl} />
        </div>

        <AccessClaimForm />
      </main>
    );
  }

  const recordings = await listRecordingsByOwner(grant.email);
  const rows = recordings.map((recording) => toPublicRecording(recording, origin));
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? origin;

  return (
    <main className="mx-auto min-h-screen max-w-6xl px-6 py-14">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-4xl font-bold text-slate-100">Your Recordings</h1>
          <p className="mt-2 text-slate-300">
            Logged in as <span className="font-semibold text-emerald-300">{grant.email}</span> on the {grant.plan} plan.
          </p>
        </div>
        <Link href="/">
          <Button variant="secondary">Back to landing page</Button>
        </Link>
      </div>

      <Card className="mt-8">
        <CardHeader>
          <CardTitle className="text-slate-100">CLI Upload Token</CardTitle>
          <CardDescription>
            Use this bearer token to upload recordings from your terminal. Keep it private; it grants upload access.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <pre className="overflow-x-auto rounded-lg border border-slate-800 bg-black/70 p-4 font-mono text-xs text-emerald-200 sm:text-sm">
            <code>{`export TR_ACCESS_TOKEN="${token}"
tr record --server "${appUrl}"`}</code>
          </pre>
        </CardContent>
      </Card>

      {rows.length === 0 ? (
        <Card className="mt-8">
          <CardHeader>
            <CardTitle className="text-slate-100">No recordings yet</CardTitle>
            <CardDescription>
              Run <code className="rounded bg-slate-800 px-2 py-1">tr record --server {appUrl}</code> to publish your first
              session.
            </CardDescription>
          </CardHeader>
        </Card>
      ) : (
        <section className="mt-8 grid gap-6">
          {rows.map((recording) => (
            <Card key={recording.id}>
              <CardHeader>
                <CardTitle className="text-slate-100">{recording.title}</CardTitle>
                <CardDescription>
                  Recorded {new Date(recording.createdAt).toLocaleString()} · {recording.plan} plan
                </CardDescription>
              </CardHeader>
              <CardContent>
                {recording.castUrl ? <RecordingPlayer castUrl={recording.castUrl} cols={recording.cols ?? 100} rows={recording.rows ?? 32} /> : null}

                <div className="mt-4 flex flex-wrap gap-3 text-sm">
                  <Link href={recording.shareUrl} className="rounded-md border border-slate-700 px-3 py-2 hover:bg-slate-800">
                    Open share page
                  </Link>
                  {recording.castUrl ? (
                    <a href={recording.castUrl} className="rounded-md border border-slate-700 px-3 py-2 hover:bg-slate-800">
                      Download cast
                    </a>
                  ) : null}
                  {recording.gifUrl ? (
                    <a href={recording.gifUrl} className="rounded-md border border-slate-700 px-3 py-2 hover:bg-slate-800">
                      Download GIF
                    </a>
                  ) : null}
                  {recording.mp4Url ? (
                    <a href={recording.mp4Url} className="rounded-md border border-slate-700 px-3 py-2 hover:bg-slate-800">
                      Download MP4
                    </a>
                  ) : null}
                </div>
              </CardContent>
            </Card>
          ))}
        </section>
      )}
    </main>
  );
}
