"use client";

import { percent } from "@/lib/format";
import type { Metrics } from "@/lib/schemas";
import { LineChart } from "./LineChart";

function byEpoch(values: readonly number[]) {
  return values.map((value, index) => [index + 1, value] as const);
}

function epochTicks(count: number): number[] {
  const last = Math.max(2, count);
  const step = Math.max(1, Math.ceil((last - 1) / 6));
  const ticks = Array.from({ length: Math.ceil((last - 1) / step) }, (_, i) => 1 + i * step);
  // Drop a tick that would crowd the last one.
  return [...ticks.filter((tick) => last - tick >= step / 2), last];
}

function HistoryTable({ history }: { history: Metrics["history"] }) {
  return (
    <div className="mt-4 overflow-x-auto" tabIndex={0} role="region" aria-label="Training history">
      <table className="w-full min-w-[34rem] text-right tabular-nums">
        <thead className="border-b-2 border-ink">
          <tr>
            {["Epoch", "Training accuracy", "Validation accuracy", "Training loss", "Validation loss"].map(
              (title) => (
                <th key={title} scope="col" className="px-2 py-2">
                  {title}
                </th>
              ),
            )}
          </tr>
        </thead>
        <tbody>
          {history.train_loss.map((loss, i) => (
            <tr key={i} className="border-b border-line">
              <th scope="row" className="px-2 py-1.5">{i + 1}</th>
              <td className="px-2">{percent(history.train_accuracy[i], 1)}</td>
              <td className="px-2">{percent(history.val_accuracy[i], 1)}</td>
              <td className="px-2">{loss.toFixed(3)}</td>
              <td className="px-2">{history.val_loss[i].toFixed(3)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function HistoryCharts({ history }: { history: Metrics["history"] }) {
  const xTicks = epochTicks(history.train_loss.length);
  const maxLoss = Math.ceil(Math.max(...history.train_loss, ...history.val_loss) * 2) / 2;
  const shared = { xTicks, xLabel: "Epoch", formatX: (value: number) => String(value) };
  return (
    <div>
      <div className="grid grid-cols-1 gap-10 md:grid-cols-2">
      <LineChart
        {...shared}
        label="Training and validation accuracy for each epoch"
        series={[
          { name: "Training", color: "var(--series-1)", points: byEpoch(history.train_accuracy) },
          { name: "Validation", color: "var(--series-2)", points: byEpoch(history.val_accuracy) },
        ]}
        yTicks={[0, 0.25, 0.5, 0.75, 1]}
        yLabel="Accuracy"
        formatY={(value) => percent(value)}
      />
      <LineChart
        {...shared}
        label="Training and validation loss for each epoch"
        series={[
          { name: "Training", color: "var(--series-1)", points: byEpoch(history.train_loss) },
          { name: "Validation", color: "var(--series-2)", points: byEpoch(history.val_loss) },
        ]}
        yTicks={[0, maxLoss / 4, maxLoss / 2, (3 * maxLoss) / 4, maxLoss]}
        yLabel="Loss"
        formatY={(value) => value.toFixed(2)}
      />
      </div>
      <details className="mt-6">
        <summary className="cursor-pointer font-semibold text-teal">Show these numbers</summary>
        <HistoryTable history={history} />
      </details>
    </div>
  );
}
