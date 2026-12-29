"use client";

import { useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { usePrediction } from "@/hooks/usePrediction";
import { findSample } from "@/lib/samples";
import { ResultPanel } from "./ResultPanel";
import { SamplePicker } from "./SamplePicker";
import { ScanViewer } from "./ScanViewer";

export function ScanWorkspace() {
  const { state, scanFile, scanSample, reset } = usePrediction();
  const sampleId = useSearchParams().get("sample");

  useEffect(() => {
    const sample = findSample(sampleId);
    if (!sample) return;
    scanSample(sample);
    // Use the link once. Otherwise coming back to this page would replace a newer result.
    window.history.replaceState(null, "", "/scan");
  }, [sampleId, scanSample]);

  return (
    <div className="grid grid-cols-1 gap-12">
      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[minmax(0,540px)_1fr] lg:gap-12 print:grid-cols-[260px_1fr] print:gap-8">
        <ScanViewer state={state} onFile={scanFile} />
        <div aria-live="polite" aria-busy={state.status === "reading"}>
          <ResultPanel state={state} onReset={reset} />
        </div>
      </div>
      <SamplePicker onPick={scanSample} />
    </div>
  );
}
