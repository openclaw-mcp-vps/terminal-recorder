import type { Metadata } from "next";
import { JetBrains_Mono, Space_Grotesk } from "next/font/google";
import "./globals.css";

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-space"
});

const jetBrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono"
});

const siteName = "Terminal Recorder";
const siteDescription =
  "One-command terminal demo capture. Run tr record to produce asciinema, GIF, MP4, and hosted share links in minutes.";
const siteUrl = "https://terminal-recorder.dev";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Terminal Recorder | One-command CLI demo recording",
    template: "%s | Terminal Recorder"
  },
  description: siteDescription,
  openGraph: {
    type: "website",
    title: siteName,
    description: siteDescription,
    url: siteUrl,
    siteName,
    images: [
      {
        url: "/og-terminal-recorder.svg",
        width: 1200,
        height: 630,
        alt: "Terminal Recorder screenshot"
      }
    ]
  },
  twitter: {
    card: "summary_large_image",
    title: siteName,
    description: siteDescription,
    images: ["/og-terminal-recorder.svg"]
  },
  robots: {
    index: true,
    follow: true
  },
  keywords: [
    "terminal recorder",
    "asciinema hosting",
    "CLI demo recording",
    "developer marketing videos",
    "GIF from terminal"
  ]
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <head>
        <link
          rel="stylesheet"
          href="https://cdn.jsdelivr.net/npm/asciinema-player@3.10.0/dist/bundle/asciinema-player.css"
        />
      </head>
      <body
        className={`${spaceGrotesk.variable} ${jetBrainsMono.variable} bg-[var(--bg)] text-[var(--text)] antialiased`}
        style={{ fontFamily: "var(--font-space), sans-serif" }}
      >
        {children}
      </body>
    </html>
  );
}
