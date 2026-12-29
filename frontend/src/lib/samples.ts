import raw from "./samples.json";
import { samplesSchema, type Sample } from "./schemas";

/** Test-set scans picked at random by `python -m ml.export_samples`. */
export const SAMPLES: readonly Sample[] = samplesSchema.parse(raw);

export function findSample(id: string | null): Sample | undefined {
  return SAMPLES.find((sample) => sample.id === id);
}

export function sampleFor(label: string): Sample | undefined {
  return SAMPLES.find((sample) => sample.label === label);
}
