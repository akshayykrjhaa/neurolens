"use client";

import { Notice } from "@/components/ui/Notice";
import { buttonStyles } from "@/components/ui/button";
import type { ScanState } from "@/hooks/usePrediction";
import { classInfo } from "@/lib/classes";
import { percent } from "@/lib/format";
import type { Prediction } from "@/lib/schemas";

type DoneState = Extract<ScanState, { status: "done" }>;

function ProbabilityBars({ prediction }: { prediction: Prediction }) {
  const ranked = prediction.probabilities.toSorted((a, b) => b.probability - a.probability);
  return (
    <dl className="grid gap-3">
      {ranked.map(({ name, probability }) => (
        <div key={name}>
          <div className="flex justify-between gap-4">
            <dt className={name === prediction.label ? "font-semibold" : undefined}>{name}</dt>
            <dd className="tabular-nums">{percent(probability, 1)}</dd>
          </div>
          <div aria-hidden className="film-print mt-1 h-2 bg-teal-wash">
            <div
              className="h-full rounded-r-[4px] bg-teal"
              style={{ width: percent(probability, 1) }}
            />
          </div>
        </div>
      ))}
    </dl>
  );
}

function Verdict({ prediction }: { prediction: Prediction }) {
  const threshold = percent(prediction.review_threshold);
  return prediction.needs_review ? (
    <Notice tone="caution" title="Needs a human look">
      Confidence is below {threshold}, so this answer is not reliable enough to stand alone.
    </Notice>
  ) : (
    <Notice tone="neutral" title="Above the confidence cut-off">
      Confidence is {threshold} or higher. The model can still be wrong, so this is not a finding.
    </Notice>
  );
}

function Result({ state, onReset }: { state: DoneState; onReset: () => void }) {
  const { prediction, scan, finishedAt } = state;
  return (
    <div className="grid gap-6">
      <div>
        <p className="text-ink-soft">This scan most resembles</p>
        <h2 className="mt-1 text-4xl font-bold">{prediction.label}</h2>
        <p className="mt-2 text-xl">{percent(prediction.confidence, 1)} confidence</p>
      </div>
      <Verdict prediction={prediction} />
      <ProbabilityBars prediction={prediction} />
      <p className="text-ink-soft">{classInfo(prediction.label)?.detail}</p>
      {scan.trueLabel ? (
        <p>
          Dataset label: <strong>{scan.trueLabel}</strong>.{" "}
          {scan.trueLabel === prediction.label
            ? "The model got this one right."
            : "The model got this one wrong."}
        </p>
      ) : null}
      <p className="hidden print:block">
        File: {scan.name}. Read on {finishedAt.toLocaleString()}. NeuroLens is a student project.
        This report is not a medical diagnosis.
      </p>
      <div className="flex flex-wrap gap-3 print:hidden">
        <button type="button" onClick={() => window.print()} className={buttonStyles.primary}>
          Print report
        </button>
        <button type="button" onClick={onReset} className={buttonStyles.secondary}>
          Clear scan
        </button>
      </div>
      <p className="text-base text-ink-soft print:hidden">
        Read in {prediction.inference_ms} ms. This is not a medical diagnosis.
      </p>
    </div>
  );
}

export function ResultPanel({ state, onReset }: { state: ScanState; onReset: () => void }) {
  if (state.status === "done") return <Result state={state} onReset={onReset} />;
  if (state.status === "failed") {
    return (
      <Notice tone="danger" title="This scan wasn’t read" role="alert">
        {state.message}
      </Notice>
    );
  }
  if (state.status === "reading") {
    return <p className="text-xl font-semibold">Reading the scan…</p>;
  }
  return (
    <div className="max-w-prose">
      <h2 className="text-2xl font-bold">Your result will appear here</h2>
      <ul className="mt-4 list-disc space-y-2 pl-5 text-ink-soft">
        <li>Use one slice, exported as an image. DICOM files are not supported.</li>
        <li>Skull and brain should fill most of the image, as in the examples.</li>
        <li>It always picks one of four classes, even for conditions it has never seen.</li>
        <li>Remove any patient name printed on the image before you upload it.</li>
      </ul>
    </div>
  );
}
