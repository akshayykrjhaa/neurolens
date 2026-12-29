"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { percent } from "@/lib/format";
import type { Sample } from "@/lib/schemas";

/** Four real test scans, laid out like a film sheet. Pointing at one lights up its heatmap. */
export function FilmSheet({ samples }: { samples: readonly Sample[] }) {
  const [active, setActive] = useState<Sample | undefined>(samples[0]);

  return (
    <div className="on-film rounded bg-film p-3 text-film-text sm:p-4">
      <ul className="grid grid-cols-2 gap-1.5" aria-label="Example scans">
        {samples.map((sample) => {
          const lit = sample.id === active?.id;
          return (
            <li key={sample.id}>
              <Link
                href={`/scan?sample=${sample.id}`}
                onPointerEnter={() => setActive(sample)}
                onFocus={() => setActive(sample)}
                aria-label={`Scan the ${sample.label} example`}
                className={`relative block aspect-square overflow-hidden after:absolute after:inset-0 after:border-2 ${
                  lit ? "after:border-[#7fd6e2]" : "after:border-transparent"
                }`}
              >
                <Image src={sample.image} alt="" fill sizes="(min-width: 1024px) 270px, 45vw" preload />
                <Image
                  src={sample.heatmap}
                  alt=""
                  fill
                  sizes="(min-width: 1024px) 270px, 45vw"
                  className={`transition-opacity duration-500 ${lit ? "opacity-90" : "opacity-0"}`}
                />
              </Link>
            </li>
          );
        })}
      </ul>
      {active ? (
        <p className="mt-3 min-h-14 text-base leading-snug" aria-live="polite">
          <span className="block font-semibold text-white">
            Model’s answer: {active.predicted}, {percent(active.confidence)} confident
          </span>
          Dataset label: {active.label}. Warm areas drove the answer.
        </p>
      ) : null}
    </div>
  );
}
