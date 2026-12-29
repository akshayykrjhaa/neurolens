import type { Metadata } from "next";
import { Suspense } from "react";
import { ScanWorkspace } from "@/components/features/scan/ScanWorkspace";

export const metadata: Metadata = { title: "Scan an MRI" };

export default function ScanPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <h1 className="mb-8 text-4xl font-bold">
        <span className="print:hidden">Scan an MRI</span>
        <span className="hidden print:inline">NeuroLens report</span>
      </h1>
      <Suspense fallback={<div className="aspect-square max-w-[540px] rounded bg-film" />}>
        <ScanWorkspace />
      </Suspense>
    </div>
  );
}
