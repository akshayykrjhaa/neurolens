import Image from "next/image";
import { CLASSES } from "@/lib/classes";
import { sampleFor } from "@/lib/samples";

export function ClassGuide() {
  return (
    <dl className="border-t border-line">
      {CLASSES.map((item) => {
        const sample = sampleFor(item.name);
        return (
          <div
            key={item.name}
            className="grid grid-cols-[88px_1fr] gap-x-5 border-b border-line py-5 md:grid-cols-[112px_260px_1fr] md:gap-x-8"
          >
            <div className="row-span-2 md:row-span-1">
              {sample ? (
                <Image
                  src={sample.image}
                  alt={`MRI slice labelled ${item.name}`}
                  width={112}
                  height={112}
                  className="rounded bg-film"
                />
              ) : null}
            </div>
            <dt className="text-xl font-bold leading-tight">{item.name}</dt>
            <dd className="col-start-2 max-w-prose md:col-start-3">
              <p className="font-semibold">{item.summary}</p>
              <p className="mt-1 text-ink-soft">{item.detail}</p>
            </dd>
          </div>
        );
      })}
    </dl>
  );
}
