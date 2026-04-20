import type { Metadata } from "next";

import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://terminal-recorder.dev"),
  title: {
    default: "Terminal Recorder | One-command CLI Demo Recording",
    template: "%s | Terminal Recorder"
  },
  description:
    "Record terminal demos with one command. Terminal Recorder outputs asciinema, GIF, and MP4, then publishes a hosted share page instantly.",
  keywords: [
    "terminal recording",
    "asciinema",
    "developer demos",
    "CLI screen recorder",
    "gif terminal"
  ],
  openGraph: {
    title: "Terminal Recorder — one-command recording for CLI demos",
    description:
      "Run tr record, get asciinema + GIF + MP4, and share hosted playback in seconds.",
    type: "website",
    url: "https://terminal-recorder.dev"
  },
  twitter: {
    card: "summary_large_image",
    title: "Terminal Recorder",
    description:
      "One command to capture shell sessions and publish polished demo assets instantly."
  }
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <body className="bg-[#0d1117] text-slate-200 antialiased">{children}</body>
    </html>
  );
}
