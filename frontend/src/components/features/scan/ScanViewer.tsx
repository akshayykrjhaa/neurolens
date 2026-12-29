"use client";

import Image from "next/image";
import { useId, useRef, useState } from "react";
import type { ScanState } from "@/hooks/usePrediction";

type ScanViewerProps = { state: ScanState; onFile: (file: File) => void };

export function ScanViewer({ state, onFile }: ScanViewerProps) {
  const input = useRef<HTMLInputElement>(null);
  const sliderId = useId();
  const [dragging, setDragging] = useState(false);
  const [strength, setStrength] = useState(80);
  const scan = state.status === "empty" ? undefined : state.scan;
  const reading = state.status === "reading";

  return (
    <div
      className="on-film film-print rounded bg-film p-3 text-film-text sm:p-4"
      onDragOver={(event) => {
        event.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(event) => {
        event.preventDefault();
        setDragging(false);
        const file = event.dataTransfer.files[0];
        if (file) onFile(file);
      }}
    >
      <div
        className={`relative aspect-square overflow-hidden border ${
          dragging ? "border-[#7fd6e2]" : "border-film-line"
        }`}
      >
        {scan ? (
          <Image src={scan.url} alt="The scan being read" fill unoptimized className="object-contain" />
        ) : null}
        {state.status === "done" ? (
          <Image
            src={state.prediction.heatmap}
            alt="Heatmap of the areas that drove the answer"
            fill
            unoptimized
            className="object-contain"
            style={{ opacity: strength / 100 }}
          />
        ) : null}
        {reading ? (
          <div
            aria-hidden
            className="sweep absolute inset-x-0 top-0 h-1/5 border-b-2 border-[#7fd6e2] bg-linear-to-b from-transparent to-[#7fd6e2]/25"
          />
        ) : null}
        <input
          ref={input}
          type="file"
          accept="image/jpeg,image/png"
          hidden
          aria-label="MRI image"
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) onFile(file);
            event.target.value = "";
          }}
        />
        {scan ? null : (
          <button
            type="button"
            onClick={() => input.current?.click()}
            className="absolute inset-0 grid w-full place-content-center gap-2 px-6 text-center -outline-offset-4! hover:bg-white/5"
          >
            <span className="text-2xl font-bold text-white">Drop an MRI slice here</span>
            <span>or click to choose a JPG or PNG, up to 10 MB</span>
          </button>
        )}
      </div>

      <div className="mt-3 flex min-h-11 flex-wrap items-center justify-between gap-x-6 gap-y-2 print:hidden">
        {state.status === "done" ? (
          <label htmlFor={sliderId} className="flex flex-1 items-center gap-3">
            Heatmap
            <input
              id={sliderId}
              type="range"
              min={0}
              max={100}
              value={strength}
              onChange={(event) => setStrength(Number(event.target.value))}
              className="h-11 min-w-28 flex-1 accent-[#7fd6e2]"
            />
          </label>
        ) : (
          <p className="text-base">Scans are read in memory and never saved.</p>
        )}
        {scan ? (
          <button
            type="button"
            onClick={() => input.current?.click()}
            className="rounded py-2 font-semibold text-white underline underline-offset-4"
          >
            Choose another image
          </button>
        ) : null}
      </div>
    </div>
  );
}
