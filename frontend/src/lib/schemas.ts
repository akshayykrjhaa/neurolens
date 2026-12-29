import { z } from "zod";

const probability = z.number().min(0).max(1);

export const predictionSchema = z.object({
  label: z.string(),
  confidence: probability,
  probabilities: z.array(z.object({ name: z.string(), probability })),
  needs_review: z.boolean(),
  review_threshold: probability,
  heatmap: z.string().startsWith("data:image/png;base64,"),
  inference_ms: z.number(),
});

export const metricsSchema = z.object({
  class_names: z.array(z.string()),
  train_images: z.number(),
  test_images: z.number(),
  accuracy: probability,
  macro_f1: probability,
  macro_auc: probability,
  classes: z.array(
    z.object({
      name: z.string(),
      precision: probability,
      recall: probability,
      f1: probability,
      support: z.number(),
      roc: z.object({ auc: probability, fpr: z.array(z.number()), tpr: z.array(z.number()) }),
    }),
  ),
  confusion_matrix: z.array(z.array(z.number())),
  triage: z.array(z.object({ threshold: probability, coverage: probability, accuracy: probability })),
  history: z.object({
    train_loss: z.array(z.number()),
    val_loss: z.array(z.number()),
    train_accuracy: z.array(z.number()),
    val_accuracy: z.array(z.number()),
  }),
});

export const errorSchema = z.object({ detail: z.string() });

export const samplesSchema = z.array(
  z.object({
    id: z.string(),
    label: z.string(),
    image: z.string(),
    heatmap: z.string(),
    predicted: z.string(),
    confidence: probability,
  }),
);

export type Prediction = z.infer<typeof predictionSchema>;
export type Metrics = z.infer<typeof metricsSchema>;
export type Sample = z.infer<typeof samplesSchema>[number];
