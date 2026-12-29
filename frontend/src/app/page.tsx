import Link from "next/link";
import { Suspense } from "react";
import { AccuracyNote } from "@/components/features/home/AccuracyNote";
import { ClassGuide } from "@/components/features/home/ClassGuide";
import { FilmSheet } from "@/components/features/home/FilmSheet";
import { ScanSteps } from "@/components/features/home/ScanSteps";
import { buttonStyles } from "@/components/ui/button";
import { CLASSES } from "@/lib/classes";
import { sampleFor } from "@/lib/samples";

const HERO_SAMPLES = CLASSES.flatMap(({ name }) => sampleFor(name) ?? []);

export default function HomePage() {
  return (
    <>
      <section className="mx-auto grid max-w-6xl items-center gap-10 px-4 pb-16 pt-10 sm:px-6 lg:grid-cols-[1fr_minmax(0,540px)] lg:gap-14 lg:pt-14">
        <div>
          <h1 className="text-4xl font-bold sm:text-5xl lg:text-[3.5rem]">
            See how a neural network reads a brain MRI
          </h1>
          <p className="mt-5 max-w-[46ch] text-xl leading-relaxed text-ink-soft">
            Upload one MRI slice. NeuroLens tells you which of four classes it resembles, how sure
            it is, and which part of the image it relied on.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/scan" className={buttonStyles.primary}>
              Scan an image
            </Link>
            <Link href="/performance" className={buttonStyles.secondary}>
              Check its accuracy
            </Link>
          </div>
          <p className="mt-6 max-w-[46ch] text-base text-ink-soft">
            For learning only. It does not give a medical diagnosis.
          </p>
        </div>
        <FilmSheet samples={HERO_SAMPLES} />
      </section>

      <section className="bg-surface py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <h2 className="mb-8 text-3xl font-bold">What it can tell apart</h2>
          <ClassGuide />
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <h2 className="mb-8 text-3xl font-bold">What happens to a scan</h2>
        <ScanSteps />
      </section>

      <section className="on-film bg-film py-14 text-white">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="min-h-36 max-w-3xl">
            <Suspense fallback={<p className="text-film-text">Loading the test results…</p>}>
              <AccuracyNote />
            </Suspense>
          </div>
        </div>
      </section>
    </>
  );
}
