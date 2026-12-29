"use client";

import { percent } from "@/lib/format";
import type { Metrics } from "@/lib/schemas";
import { LineChart } from "./LineChart";

const COLORS = ["var(--series-1)", "var(--series-2)", "var(--series-3)", "var(--series-4)"];
const TICKS = [0, 0.25, 0.5, 0.75, 1];

export function RocChart({ classes }: { classes: Metrics["classes"] }) {
  return (
    <LineChart
      label="ROC curve for each class. The areas under the curves are in the table above."
      series={classes.map(({ name, roc }, index) => ({
        name,
        color: COLORS[index % COLORS.length],
        points: roc.fpr.map((x, i) => [x, roc.tpr[i]] as const),
      }))}
      xTicks={TICKS}
      yTicks={TICKS}
      xLabel="False alarms"
      yLabel="Correctly found"
      formatX={(value) => percent(value)}
      formatY={(value) => percent(value)}
      diagonal
    />
  );
}
