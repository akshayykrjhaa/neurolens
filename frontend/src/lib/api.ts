import { errorSchema, metricsSchema, predictionSchema, type Metrics, type Prediction } from "./schemas";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:8000";

export class ApiError extends Error {}

const OFFLINE = "Can't reach the prediction service. Start the backend, then try again.";
const UNEXPECTED = "The prediction service sent an unexpected reply. Restart it and try again.";

async function request(path: string, init?: RequestInit): Promise<unknown> {
  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, init);
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") throw error;
    throw new ApiError(OFFLINE);
  }
  const body: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const parsed = errorSchema.safeParse(body);
    throw new ApiError(parsed.success ? parsed.data.detail : UNEXPECTED);
  }
  return body;
}

export async function predictScan(file: File, signal: AbortSignal): Promise<Prediction> {
  const parsed = predictionSchema.safeParse(
    await request("/api/predict", {
      method: "POST",
      headers: { "Content-Type": file.type },
      body: file,
      signal,
    }),
  );
  if (!parsed.success) throw new ApiError(UNEXPECTED);
  return parsed.data;
}

export async function fetchMetrics(): Promise<Metrics> {
  const parsed = metricsSchema.safeParse(await request("/api/metrics", { cache: "no-store" }));
  if (!parsed.success) throw new ApiError(UNEXPECTED);
  return parsed.data;
}
