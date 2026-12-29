const STEPS = [
  {
    title: "The image is prepared",
    text: "It is turned grey, resized to 128 by 128 pixels and its brightness is scaled from 0 to 1.",
  },
  {
    title: "VGG16 reads it",
    text: "A network pre-trained on ImageNet, with its last block retrained on brain MRI scans.",
  },
  {
    title: "It scores all four classes",
    text: "The scores add up to 100%. The highest one is the answer, and its score is the confidence.",
  },
  {
    title: "Unsure answers are flagged",
    text: "If confidence is low, the result asks for a person to look again.",
  },
] as const;

export function ScanSteps() {
  return (
    <ol className="grid gap-x-8 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
      {STEPS.map((step, index) => (
        <li key={step.title} className="border-t-2 border-teal pt-4">
          <h3 className="text-lg font-bold">
            <span className="mr-2 text-teal">{index + 1}</span>
            {step.title}
          </h3>
          <p className="mt-2 text-ink-soft">{step.text}</p>
        </li>
      ))}
    </ol>
  );
}
