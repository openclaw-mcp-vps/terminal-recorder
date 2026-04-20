"use client";

import { useEffect, useRef } from "react";

interface RecordingPlayerProps {
  castUrl: string;
  cols?: number;
  rows?: number;
  autoPlay?: boolean;
}

export function RecordingPlayer({ castUrl, cols = 100, rows = 32, autoPlay = false }: RecordingPlayerProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let playerInstance: { dispose?: () => void } | undefined;

    const mount = async () => {
      if (!containerRef.current) {
        return;
      }

      containerRef.current.innerHTML = "";

      const module = await import("asciinema-player");
      playerInstance = module.default.create(castUrl, containerRef.current, {
        autoPlay,
        preload: true,
        fit: "width",
        cols,
        rows,
        terminalFontFamily: "var(--font-mono), monospace",
        terminalFontSize: "14px",
        theme: "asciinema"
      });
    };

    void mount();

    return () => {
      if (playerInstance?.dispose) {
        playerInstance.dispose();
      }
    };
  }, [autoPlay, castUrl, cols, rows]);

  return <div ref={containerRef} className="overflow-hidden rounded-lg border border-slate-800" />;
}
