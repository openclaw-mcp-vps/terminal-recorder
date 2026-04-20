"use client";

import { useEffect, useRef } from "react";

type TerminalPlayerProps = {
  castUrl: string;
};

export function TerminalPlayer({ castUrl }: TerminalPlayerProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let mounted = true;
    let player: { dispose?: () => void } | null = null;

    const boot = async () => {
      const module = await import("asciinema-player");
      if (!mounted || !containerRef.current) {
        return;
      }

      player = module.default.create(castUrl, containerRef.current, {
        preload: true,
        fit: "width",
        autoPlay: false,
        terminalFontSize: "small"
      });
    };

    void boot();

    return () => {
      mounted = false;
      player?.dispose?.();
      if (containerRef.current) {
        containerRef.current.innerHTML = "";
      }
    };
  }, [castUrl]);

  return <div ref={containerRef} className="overflow-hidden rounded-xl border border-slate-800" />;
}
