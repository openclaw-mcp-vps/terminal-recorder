"use client";

import { Check, Copy, TerminalSquare } from "lucide-react";
import { useMemo, useState } from "react";

type RecorderCliProps = {
  apiBaseUrl: string;
  uploadToken?: string;
};

export function RecorderCli({ apiBaseUrl, uploadToken }: RecorderCliProps) {
  const [copied, setCopied] = useState(false);

  const commandBlock = useMemo(() => {
    const lines = [
      "curl -fsSL https://terminal-recorder.dev/install.sh | bash",
      `export TR_API_URL=${apiBaseUrl}`,
      uploadToken
        ? `export TR_ACCESS_TOKEN=${uploadToken}`
        : "# Unlock uploads in /dashboard to get TR_ACCESS_TOKEN",
      "tr record --title \"CLI onboarding demo\""
    ];

    return lines.join("\n");
  }, [apiBaseUrl, uploadToken]);

  async function copyCommands() {
    await navigator.clipboard.writeText(commandBlock);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  return (
    <section className="rounded-2xl border border-slate-800 bg-slate-950/70 p-6">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-100">
          <TerminalSquare className="h-4 w-4 text-emerald-400" />
          CLI workflow
        </div>
        <button
          type="button"
          onClick={copyCommands}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-700 px-3 py-1.5 text-xs text-slate-300 transition hover:border-slate-500"
        >
          {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <pre className="overflow-x-auto rounded-xl bg-[#070b11] p-4 text-xs leading-6 text-emerald-200">
        <code>{commandBlock}</code>
      </pre>
      <p className="mt-3 text-xs text-slate-400">
        `tr record` captures the shell, then creates `.cast`, `.gif`, and `.mp4` outputs. If `TR_ACCESS_TOKEN` is
        set, it uploads and prints a public share URL automatically.
      </p>
    </section>
  );
}
