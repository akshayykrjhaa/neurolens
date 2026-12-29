import Link from "next/link";
import { connection } from "next/server";
import { fetchMetrics } from "@/lib/api";
import { percent } from "@/lib/format";

/** Reads the live evaluation results, so the home page can never quote a stale number. */
export async function AccuracyNote() {
  await connection();
  const metrics = await fetchMetrics().catch(() => null);
  if (!metrics) {
    return <p>Start the backend to see the latest test results here.</p>;
  }
  const weakest = metrics.classes.reduce((a, b) => (b.recall < a.recall ? b : a));
  return (
    <>
      <p className="text-3xl font-bold leading-tight tracking-tight sm:text-4xl">
        It named the right class for {percent(metrics.accuracy)} of {metrics.test_images} scans it
        had never seen.
      </p>
      <p className="mt-4 max-w-prose text-film-text">
        {weakest.name} is the hardest class: the model finds {percent(weakest.recall)} of them.{" "}
        <Link href="/performance" className="font-semibold text-white underline underline-offset-4">
          See every result
        </Link>
      </p>
    </>
  );
}
