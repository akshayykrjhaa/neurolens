import type { Metadata } from "next";

export const metadata: Metadata = { title: "About" };

const METHOD = [
  [
    "Split",
    "80% of each class trains the model and 20% tests it. The split uses a fixed seed, so anyone can recreate it.",
  ],
  ["Prepare", "Every image becomes grey, 128 by 128 pixels, with brightness scaled from 0 to 1."],
  [
    "Vary",
    "Training images get random brightness, contrast, flips and rotation. Test images are never changed.",
  ],
  [
    "Train",
    "VGG16 starts with what it learned from ImageNet. Its last convolution block and a new four-class head are trained on the MRI scans.",
  ],
  [
    "Test",
    "The finished model is scored on test scans with accuracy, a confusion matrix and ROC curves.",
  ],
] as const;

const LIMITS = [
  "It reads one flat image. Radiologists compare many slices, several scan types and the patient’s history.",
  "It learned from about 900 images from one dataset. Scans from another hospital or machine may give worse results.",
  "The dataset has no patient IDs, so slices from one patient could be in both the training and test sets. Real-world accuracy may be lower than the test score.",
  "It knows only four classes. Shown a stroke or another tumor type, it will still pick one of the four.",
  "The heatmap shows where the model looked. It does not outline the tumor, and it sometimes lights up empty background, which is a sign the model isn’t relying only on the brain.",
] as const;

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <h1 className="max-w-3xl text-4xl font-bold">
        A brain MRI classifier you can check for yourself
      </h1>
      <p className="mt-5 max-w-prose text-xl leading-relaxed text-ink-soft">
        Tumor type decides how a brain tumor is treated, and telling the types apart on an MRI takes
        specialist training. This project explores how far a standard neural network gets with that
        task, using open data and results anyone can reproduce.
      </p>

      <section className="mt-14">
        <h2 className="text-2xl font-bold">How it was built</h2>
        <ol className="mt-5 border-t border-line">
          {METHOD.map(([title, text], index) => (
            <li
              key={title}
              className="grid gap-x-8 gap-y-1 border-b border-line py-4 sm:grid-cols-[180px_1fr]"
            >
              <h3 className="text-lg font-bold">
                <span className="mr-2 text-teal">{index + 1}</span>
                {title}
              </h3>
              <p className="max-w-prose">{text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="mt-14 bg-surface p-5 sm:p-8">
        <h2 className="text-2xl font-bold">What it can’t do</h2>
        <ul className="mt-5 max-w-prose list-disc space-y-3 pl-5">
          {LIMITS.map((limit) => (
            <li key={limit}>{limit}</li>
          ))}
        </ul>
      </section>

      <section className="mt-14 grid gap-10 md:grid-cols-2">
        <div>
          <h2 className="text-2xl font-bold">The data</h2>
          <p className="mt-4 max-w-prose">
            Jamil, Nusrat and Khan, Abbas Ali (2025).{" "}
            <cite>
              Multi-Class Brain Tumor MRI Dataset: Glioma, Healthy Brain, Meningioma, and Pituitary
              Macroadenoma
            </cite>
            , V2. Mendeley Data. Licensed under{" "}
            <a
              className="text-teal underline underline-offset-4"
              href="https://creativecommons.org/licenses/by/4.0/"
            >
              CC BY 4.0
            </a>
            .
          </p>
          <p className="mt-3">
            <a
              className="text-teal underline underline-offset-4"
              href="https://doi.org/10.17632/82mtzd8x72.2"
            >
              doi.org/10.17632/82mtzd8x72.2
            </a>
          </p>
          <p className="mt-3 max-w-prose text-ink-soft">
            This project uses 1,137 of its images. The example scans on this site come from it.
          </p>
        </div>
        <div>
          <h2 className="text-2xl font-bold">Built with</h2>
          <p className="mt-4 max-w-prose">
            TensorFlow and Keras for the model, scikit-learn for evaluation, FastAPI for the
            prediction service and Next.js for this website.
          </p>
        </div>
      </section>
    </div>
  );
}
