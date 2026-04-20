"use client";

import { motion } from "framer-motion";
import { ShieldCheck } from "lucide-react";
import Script from "next/script";
import { useMemo } from "react";

const features = {
  free: [
    "30-day hosted recording retention",
    "Unlimited local recording exports",
    "Asciinema + GIF + MP4 outputs",
    "1-click share links"
  ],
  pro: [
    "Unlimited hosted retention",
    "Unlimited recordings",
    "Priority upload bandwidth",
    "Workspace-wide team links"
  ]
};

type PricingProps = {
  compact?: boolean;
};

export function Pricing({ compact = false }: PricingProps) {
  const checkoutUrl = useMemo(() => {
    const variantOrCheckoutId = process.env.NEXT_PUBLIC_LEMON_SQUEEZY_PRODUCT_ID;
    if (!variantOrCheckoutId) {
      return null;
    }

    return `https://app.lemonsqueezy.com/checkout/buy/${variantOrCheckoutId}?embed=1`;
  }, []);

  return (
    <section id="pricing" className="space-y-4">
      <Script src="https://app.lemonsqueezy.com/js/lemon.js" strategy="lazyOnload" />
      {!compact && (
        <div className="max-w-2xl space-y-2">
          <h2 className="text-2xl font-semibold text-slate-100 md:text-3xl">Pricing that fits demo-heavy teams</h2>
          <p className="text-sm text-slate-400 md:text-base">
            Start free, keep every local export, and only pay when you need permanent hosted demos.
          </p>
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        <motion.article
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="rounded-2xl border border-slate-800 bg-slate-900/50 p-6"
        >
          <h3 className="text-lg font-semibold text-slate-100">Free</h3>
          <p className="mt-1 text-3xl font-bold text-slate-50">$0</p>
          <p className="mt-2 text-sm text-slate-400">Perfect for trying the one-command workflow.</p>
          <ul className="mt-5 space-y-2 text-sm text-slate-300">
            {features.free.map((item) => (
              <li key={item} className="flex items-start gap-2">
                <ShieldCheck className="mt-0.5 h-4 w-4 text-emerald-400" />
                {item}
              </li>
            ))}
          </ul>
        </motion.article>

        <motion.article
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.08 }}
          className="rounded-2xl border border-emerald-700/60 bg-gradient-to-b from-emerald-900/20 to-slate-900/70 p-6"
        >
          <h3 className="text-lg font-semibold text-slate-100">Pro</h3>
          <p className="mt-1 text-3xl font-bold text-slate-50">$5<span className="text-base text-slate-300">/month</span></p>
          <p className="mt-2 text-sm text-slate-300">Unlimited hosted recordings with zero retention cutoffs.</p>
          <ul className="mt-5 space-y-2 text-sm text-slate-100">
            {features.pro.map((item) => (
              <li key={item} className="flex items-start gap-2">
                <ShieldCheck className="mt-0.5 h-4 w-4 text-emerald-300" />
                {item}
              </li>
            ))}
          </ul>
          {checkoutUrl ? (
            <a
              href={checkoutUrl}
              className="lemonsqueezy-button mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400"
            >
              Upgrade to Pro
            </a>
          ) : (
            <div className="mt-6 rounded-xl border border-rose-800/60 bg-rose-950/40 px-4 py-2.5 text-xs text-rose-300">
              Set <code>NEXT_PUBLIC_LEMON_SQUEEZY_PRODUCT_ID</code> to enable checkout.
            </div>
          )}
        </motion.article>
      </div>
    </section>
  );
}
