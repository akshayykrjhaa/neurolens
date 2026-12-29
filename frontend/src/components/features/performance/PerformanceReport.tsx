import { connection } from "next/server";
import type { ReactNode } from "react";
import { Notice } from "@/components/ui/Notice";
import { ApiError, fetchMetrics } from "@/lib/api";
import { percent } from "@/lib/format";
import type { Metrics } from "@/lib/schemas";
import { ClassTable } from "./ClassTable";
import { ConfusionMatrix } from "./ConfusionMatrix";
import { HistoryCharts } from "./HistoryCharts";
import { RocChart } from "./RocChart";
import { TriageExplorer } from "./TriageExplorer";

type SectionProps = { title: string; intro: string; children: ReactNode };

function Section({ title, intro, children }: SectionProps) {
  return (
    <section className="min-w-0 bg-surface p-5 sm:p-8">
      <h2 className="text-2xl font-bold">{title}</h2>
      <p className="mb-6 mt-2 max-w-prose text-ink-soft">{intro}</p>
      {children}
    </section>
  );
}

async function loadMetrics(): Promise<Metrics | string> {
  try {
    return await fetchMetrics();
  } catch (error) {
    if (error instanceof ApiError) return error.message;
    throw error;
  }
}

export async function PerformanceReport() {
  await connection();
  const metrics = await loadMetrics();
  if (typeof metrics === "string") {
    return (
      <Notice tone="danger" title="The results can’t be shown" role="alert">
        {metrics}
      </Notice>
    );
  }
  return (
    <div className="grid grid-cols-1 gap-6">
      <p className="mb-4 max-w-3xl text-2xl leading-snug">
        The model got <strong>{percent(metrics.accuracy, 1)}</strong> of {metrics.test_images} test
        scans right. It trained on {metrics.train_images} other scans and never saw these.
      </p>
      <Section
        title="Results for each class"
        intro="Recall is how many scans of a class the model finds. Precision is how often it is right when it names that class."
      >
        <ClassTable classes={metrics.classes} />
      </Section>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Section title="Where it gets confused" intro="Each cell counts test scans.">
          <ConfusionMatrix metrics={metrics} />
        </Section>
        <Section
          title="ROC curves"
          intro="Curves close to the top left are better. The dashed line is guessing."
        >
          <RocChart classes={metrics.classes} />
        </Section>
      </div>
      <Section
        title="What the confidence score is worth"
        intro="A stricter cut-off sends more scans to a person and makes the remaining answers more reliable."
      >
        <TriageExplorer rows={metrics.triage} total={metrics.test_images} />
      </Section>
      <Section
        title="How training went"
        intro="Validation scans were held back from training and used to decide when to stop."
      >
        <HistoryCharts history={metrics.history} />
      </Section>
    </div>
  );
}
