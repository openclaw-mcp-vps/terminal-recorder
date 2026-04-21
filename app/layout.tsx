import type { Metadata } from "next";
import { IBM_Plex_Mono, Space_Grotesk } from "next/font/google";

import "./globals.css";

const sans = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-sans"
});

const mono = IBM_Plex_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  weight: ["400", "500", "600"]
});

export const metadata: Metadata = {
  metadataBase: new URL("https://terminal-recorder.dev"),
  title: "Terminal Recorder — One-command CLI demo recording",
  description:
    "Record terminal demos with one command and instantly publish asciinema, GIF, and MP4 versions.",
  openGraph: {
    title: "Terminal Recorder",
    description:
      "One-command terminal recording with auto-generated asciinema + GIF + MP4 and hosted sharing.",
    url: "https://terminal-recorder.dev",
    siteName: "Terminal Recorder",
    type: "website"
  },
  twitter: {
    card: "summary_large_image",
    title: "Terminal Recorder",
    description:
      "Capture CLI walkthroughs in one command and ship shareable demos instantly."
  },
  keywords: [
    "terminal recorder",
    "asciinema hosting",
    "developer demos",
    "cli recording",
    "gif from terminal"
  ]
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${sans.variable} ${mono.variable}`}>
      <body className="font-[var(--font-sans)] text-zinc-100 antialiased">{children}</body>
    </html>
  );
}
