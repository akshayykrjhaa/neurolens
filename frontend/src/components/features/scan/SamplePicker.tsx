import Image from "next/image";
import { SAMPLES } from "@/lib/samples";
import type { Sample } from "@/lib/schemas";

export function SamplePicker({ onPick }: { onPick: (sample: Sample) => void }) {
  return (
    <section className="print:hidden">
      <h2 className="text-xl font-bold">No scan to hand? Try an example</h2>
      <p className="mt-1 max-w-prose text-ink-soft">
        These come from the test set, picked at random. The model never trained on them.
      </p>
      <ul className="mt-4 grid grid-cols-4 gap-3 lg:grid-cols-8">
        {SAMPLES.map((sample) => (
          <li key={sample.id}>
            <button type="button" onClick={() => onPick(sample)} className="group w-full text-left">
              <Image
                src={sample.image}
                alt=""
                width={140}
                height={140}
                className="aspect-square w-full rounded bg-film group-hover:outline-3 group-hover:outline-teal"
              />
              <span className="mt-1.5 block text-sm leading-tight">{sample.label}</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
