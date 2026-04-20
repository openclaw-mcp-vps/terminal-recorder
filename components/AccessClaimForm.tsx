"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import { Button } from "@/components/ui/button";

export function AccessClaimForm() {
  const [orderId, setOrderId] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLoading(true);
    setMessage(null);
    setError(null);

    try {
      const response = await fetch("/api/access/claim", {
        method: "POST",
        headers: {
          "content-type": "application/json"
        },
        body: JSON.stringify({ orderId, email })
      });

      const body = (await response.json()) as { message?: string; error?: string };

      if (!response.ok) {
        setError(body.error ?? "Unable to verify purchase right now.");
      } else {
        setMessage(body.message ?? "Access granted. Refreshing dashboard...");
        window.location.reload();
      }
    } catch {
      setError("Network error while verifying your order. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={submit} className="mt-6 space-y-4 rounded-xl border border-slate-800 bg-slate-900/60 p-5">
      <p className="text-sm text-slate-300">
        Already purchased? Enter your Lemon Squeezy order ID and checkout email to unlock this browser with a secure cookie.
      </p>

      <div className="grid gap-3 md:grid-cols-2">
        <label className="text-sm text-slate-300">
          Order ID
          <input
            className="mt-1 w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100 outline-none ring-emerald-400/70 transition focus:ring-2"
            value={orderId}
            onChange={(event) => setOrderId(event.target.value)}
            placeholder="123456"
            required
          />
        </label>

        <label className="text-sm text-slate-300">
          Checkout Email
          <input
            type="email"
            className="mt-1 w-full rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100 outline-none ring-emerald-400/70 transition focus:ring-2"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="team@company.com"
            required
          />
        </label>
      </div>

      <Button type="submit" disabled={loading}>
        {loading ? "Verifying..." : "Unlock Dashboard"}
      </Button>

      {message ? <p className="text-sm text-emerald-300">{message}</p> : null}
      {error ? <p className="text-sm text-rose-300">{error}</p> : null}
    </form>
  );
}
