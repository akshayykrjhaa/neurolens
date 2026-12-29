"use client";

import { useState } from "react";
import { percent } from "@/lib/format";
import type { Metrics } from "@/lib/schemas";

export function TriageExplorer({ rows, total }: { rows: Metrics["triage"]; total: number }) {
  const [index, setIndex] = useState(() => Math.max(0, rows.findIndex((r) => r.threshold === 0.8)));
  const row = rows[index];
  if (!row) return null;
  const accepted = Math.round(row.coverage * total);
  return (
    <div>
      <fieldset>
        <legend className="mb-3 font-semibold">Accept answers with at least this confidence</legend>
        <div className="flex flex-wrap gap-2">
          {rows.map((item, i) => (
            <label
              key={item.threshold}
              className="cursor-pointer rounded-lg border border-line px-4 py-2 has-checked:border-teal has-checked:bg-teal has-checked:font-semibold has-checked:text-white has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-teal"
            >
              <input
                type="radio"
                name="threshold"
                className="sr-only"
                checked={i === index}
                onChange={() => setIndex(i)}
              />
              {percent(item.threshold)}
            </label>
          ))}
        </div>
      </fieldset>
      <p className="mt-6 max-w-prose text-xl leading-relaxed" aria-live="polite">
        {accepted === 0 ? (
          "No test scan reaches this confidence, so all of them go to a person."
        ) : (
          <>
            The model settles <strong>{accepted} of {total}</strong> scans and gets{" "}
            <strong>{percent(row.accuracy, 1)}</strong> of those right. The other{" "}
            <strong>{total - accepted}</strong> go to a person.
          </>
        )}
      </p>
    </div>
  );
}
