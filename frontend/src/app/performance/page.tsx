import type { Metadata } from "next";
import { Suspense } from "react";
import { PerformanceReport } from "@/components/features/performance/PerformanceReport";

export const metadata: Metadata = { title: "Performance" };

export default function PerformancePage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <h1 className="mb-6 text-4xl font-bold">How accurate is it?</h1>
      <Suspense fallback={<p className="min-h-dvh text-ink-soft">Loading the test results…</p>}>
        <PerformanceReport />
      </Suspense>
    </div>
  );
}
