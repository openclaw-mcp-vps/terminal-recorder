"use client";

import { useEffect, useMemo, useState } from "react";
import { CheckCircle2, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

declare global {
  interface Window {
    LemonSqueezy?: {
      Url?: { Open: (url: string) => void };
    };
  }
}

export function PricingTable({ checkoutUrl }: { checkoutUrl: string }) {
  const [scriptReady, setScriptReady] = useState(false);

  useEffect(() => {
    const existing = document.querySelector<HTMLScriptElement>('script[src="https://app.lemonsqueezy.com/js/lemon.js"]');
    if (existing) {
      setScriptReady(true);
      return;
    }

    const script = document.createElement("script");
    script.src = "https://app.lemonsqueezy.com/js/lemon.js";
    script.async = true;
    script.onload = () => setScriptReady(true);
    document.body.appendChild(script);

    return () => {
      script.onload = null;
    };
  }, []);

  const proFeatures = useMemo(
    () => [
      "Unlimited recordings",
      "Automatic asciinema + GIF + MP4 pipeline",
      "Hosted share links with instant playback",
      "CLI upload token for CI/CD demo generation",
      "No watermark and no expiry"
    ],
    []
  );

  const freeFeatures = useMemo(
    () => [
      "Hosted recordings with 30-day retention",
      "Manual conversion fallback",
      "Community support"
    ],
    []
  );

  const openCheckout = () => {
    if (!checkoutUrl || checkoutUrl === "#pricing") {
      return;
    }

    if (window.LemonSqueezy?.Url?.Open) {
      window.LemonSqueezy.Url.Open(checkoutUrl);
      return;
    }

    window.open(checkoutUrl, "_blank", "noopener,noreferrer");
  };

  return (
    <div className="grid gap-6 md:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-slate-100">
            Free
            <span className="rounded-full border border-slate-700 px-2 py-0.5 text-xs text-slate-400">No card</span>
          </CardTitle>
          <CardDescription>Great for testing demo workflows before sharing publicly.</CardDescription>
        </CardHeader>
        <CardContent>
          <p className="mb-4 text-3xl font-bold text-slate-100">$0</p>
          <ul className="space-y-3 text-sm text-slate-300">
            {freeFeatures.map((feature) => (
              <li key={feature} className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 text-emerald-400" />
                <span>{feature}</span>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>

      <Card className="border-emerald-500/30 bg-emerald-950/20">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-emerald-200">
            Pro
            <Sparkles className="h-4 w-4" />
          </CardTitle>
          <CardDescription>Built for devtool teams shipping polished demos weekly.</CardDescription>
        </CardHeader>
        <CardContent>
          <p className="mb-4 text-3xl font-bold text-emerald-100">
            $5<span className="text-base font-medium text-emerald-300">/month</span>
          </p>
          <ul className="space-y-3 text-sm text-emerald-100/90">
            {proFeatures.map((feature) => (
              <li key={feature} className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 text-emerald-300" />
                <span>{feature}</span>
              </li>
            ))}
          </ul>

          <Button
            type="button"
            size="lg"
            className="mt-6 w-full"
            disabled={!checkoutUrl || checkoutUrl === "#pricing"}
            onClick={openCheckout}
          >
            {scriptReady ? "Start Pro Checkout" : "Loading Checkout"}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
