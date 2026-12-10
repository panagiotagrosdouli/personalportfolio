/** Deterministic teaching example in metres and seconds. No trained model or real data. */
export type Point = { x: number; y: number };
export type Scenario = "straight" | "turn" | "brake";
export const FORECAST_DT = 0.25;
export const SCENARIOS = ["straight", "turn", "brake"] as const;
const origin = { x: 0, y: 0 };
export function syntheticTruth(t: number, scenario: Scenario): Point {
  if (t <= 0 || scenario === "straight") return { x: 1.5 * t, y: 0 };
  if (scenario === "turn") return { x: 3 * Math.sin(t / 2), y: 3 * (1 - Math.cos(t / 2)) };
  const time = Math.min(t, 2);
  return { x: 1.5 * time - 0.375 * time * time, y: 0 };
}
export function displacementErrors(prediction: readonly Point[], truth: readonly Point[]) {
  if (!prediction.length || prediction.length !== truth.length) throw new RangeError("Equal non-empty trajectories required");
  const errors = prediction.map((p, i) => Math.hypot(p.x - truth[i].x, p.y - truth[i].y));
  return { ade: errors.reduce((a, b) => a + b, 0) / errors.length, fde: errors[errors.length - 1] };
}
export function forecastExample(scenario: Scenario, horizon: number, noise: number) {
  if (!Number.isFinite(horizon) || horizon < 1 || horizon > 4 || !Number.isFinite(noise) || noise < 0 || noise > 0.6) throw new RangeError("Demo parameters out of range");
  const history = Array.from({ length: 9 }, (_, i) => syntheticTruth((i - 8) * FORECAST_DT, scenario));
  // The baseline uses only the last two observed positions, never the future truth.
  const a = history[history.length - 2], b = history[history.length - 1];
  const vx = (b.x - a.x) / FORECAST_DT, vy = (b.y - a.y) / FORECAST_DT;
  const times = Array.from({ length: Math.round(horizon / FORECAST_DT) }, (_, i) => (i + 1) * FORECAST_DT);
  const prediction = times.map(t => ({ x: b.x + vx * t, y: b.y + vy * t }));
  const truth = times.map(t => syntheticTruth(t, scenario));
  // Assumed isotropic velocity standard deviation; sigma(position) = t * sigma(velocity).
  // This is a sensitivity illustration, not a calibrated prediction interval.
  const sigma = times.map(t => t * noise);
  return { origin, history, times, prediction, truth, sigma, ...displacementErrors(prediction, truth) };
}
