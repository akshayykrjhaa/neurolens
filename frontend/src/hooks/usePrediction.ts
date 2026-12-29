"use client";

import { useCallback, useRef, useState } from "react";
import { ApiError, predictScan } from "@/lib/api";
import type { Prediction, Sample } from "@/lib/schemas";

export type Scan = { name: string; url: string; trueLabel?: string };

export type ScanState =
  | { status: "empty" }
  | { status: "reading"; scan: Scan }
  | { status: "done"; scan: Scan; prediction: Prediction; finishedAt: Date }
  | { status: "failed"; scan?: Scan; message: string };

const ACCEPTED_TYPES = ["image/jpeg", "image/png"];
const MAX_BYTES = 10 * 1024 * 1024;

function problemWith(file: File): string | null {
  if (!ACCEPTED_TYPES.includes(file.type)) return "Choose a JPG or PNG image.";
  if (file.size > MAX_BYTES) return "The file is larger than 10 MB. Export a smaller copy.";
  return null;
}

/**
 * Runs one prediction at a time. Starting a new one cancels the last.
 *
 * There is no cleanup when the page is left on purpose: Next.js keeps visited pages alive, so a
 * scan that is still being read can finish and is there when the user comes back.
 */
export function usePrediction() {
  const [state, setState] = useState<ScanState>({ status: "empty" });
  const request = useRef<AbortController | null>(null);
  const objectUrl = useRef<string | null>(null);

  const release = useCallback(() => {
    request.current?.abort();
    if (objectUrl.current) URL.revokeObjectURL(objectUrl.current);
    objectUrl.current = null;
  }, []);

  const run = useCallback(async (scan: Scan, getFile: (signal: AbortSignal) => Promise<File>) => {
    const controller = new AbortController();
    request.current = controller;
    setState({ status: "reading", scan });
    try {
      const prediction = await predictScan(await getFile(controller.signal), controller.signal);
      if (controller.signal.aborted) return;
      setState({ status: "done", scan, prediction, finishedAt: new Date() });
    } catch (error) {
      if (controller.signal.aborted) return;
      const message =
        error instanceof ApiError ? error.message : "The scan could not be read. Try again.";
      setState({ status: "failed", scan, message });
    }
  }, []);

  const scanFile = useCallback(
    (file: File) => {
      release();
      const problem = problemWith(file);
      if (problem) {
        setState({ status: "failed", message: problem });
        return;
      }
      const url = URL.createObjectURL(file);
      objectUrl.current = url;
      void run({ name: file.name, url }, () => Promise.resolve(file));
    },
    [release, run],
  );

  const scanSample = useCallback(
    (sample: Sample) => {
      release();
      const scan = { name: `Example ${sample.id}`, url: sample.image, trueLabel: sample.label };
      void run(scan, async (signal) => {
        const response = await fetch(sample.image, { signal });
        if (!response.ok) throw new ApiError("The example image is missing.");
        return new File([await response.blob()], `${sample.id}.png`, { type: "image/png" });
      });
    },
    [release, run],
  );

  const reset = useCallback(() => {
    release();
    setState({ status: "empty" });
  }, [release]);

  return { state, scanFile, scanSample, reset };
}
