"use client";

import { useEffect, useRef, useState } from "react";

type RecordingPlayerProps = {
  castSrc: string;
  gifSrc?: string | null;
  mp4Src?: string | null;
  poster?: string;
};

export default function RecordingPlayer({
  castSrc,
  gifSrc,
  mp4Src,
  poster
}: RecordingPlayerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [rendered, setRendered] = useState(false);

  useEffect(() => {
    let mounted = true;
    let dispose: (() => void) | undefined;

    const run = async () => {
      if (!containerRef.current) {
        return;
      }

      const player = await import("asciinema-player");
      const created = player.create(castSrc, containerRef.current, {
        theme: "asciinema",
        fit: "width",
        autoPlay: false,
        preload: true,
        poster: poster ?? "npt:0:10"
      }) as unknown as { dispose?: () => void };

      if (mounted) {
        setRendered(true);
      }

      dispose = created?.dispose;
    };

    void run();

    return () => {
      mounted = false;
      if (dispose) {
        dispose();
      }
      if (containerRef.current) {
        containerRef.current.innerHTML = "";
      }
    };
  }, [castSrc, poster]);

  return (
    <div className="space-y-4">
      <div
        ref={containerRef}
        className="overflow-hidden rounded-xl border border-[#2d3a52] bg-[#0d1117]"
      />

      {!rendered && gifSrc ? (
        <img
          src={gifSrc}
          alt="Animated terminal capture"
          className="w-full rounded-lg border border-[#2d3a52]"
        />
      ) : null}

      {mp4Src ? (
        <video
          controls
          preload="metadata"
          className="w-full rounded-lg border border-[#2d3a52]"
          src={mp4Src}
        />
      ) : null}
    </div>
  );
}
