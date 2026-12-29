export type ClassInfo = {
  name: string;
  summary: string;
  detail: string;
};

export const CLASSES: readonly ClassInfo[] = [
  {
    name: "Glioma",
    summary: "Grows from the glial cells that support neurons.",
    detail:
      "Gliomas start inside the brain or spinal cord and range from slow-growing to aggressive. On MRI their edges are often irregular, with swelling around them.",
  },
  {
    name: "Meningioma",
    summary: "Grows from the membranes around the brain.",
    detail:
      "Most meningiomas are benign and slow-growing. They usually sit against the skull or the folds between brain regions, with a clear outline.",
  },
  {
    name: "Pituitary Macroadenoma",
    summary: "Grows in the pituitary gland and is 10 mm or larger.",
    detail:
      "These are usually benign. Because of where they sit, at the base of the brain, they can affect hormones and press on the optic nerves.",
  },
  {
    name: "Healthy",
    summary: "No tumor labelled in the slice.",
    detail:
      "This only means the slice resembles the healthy scans the model learned from. It cannot rule out a tumor in another slice, or any other condition.",
  },
];

export function classInfo(name: string): ClassInfo | undefined {
  return CLASSES.find((item) => item.name === name);
}
