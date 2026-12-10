import { describe, it, expect } from "vitest";
import { forecastExample, displacementErrors, syntheticTruth } from "../lib/trajectoryDemo";
describe("synthetic forecasting teaching example", () => {
  it("recovers constant velocity exactly", () => {
    const r = forecastExample("straight", 4, 0.25);
    expect(r.ade).toBeCloseTo(0); expect(r.fde).toBeCloseTo(0); expect(r.times).toHaveLength(16);
  });
  it("makes turning and braking errors visible without using future truth", () => {
    const a = forecastExample("turn", 4, 0.2), b = forecastExample("brake", 4, 0.2);
    expect(a.prediction).toEqual(b.prediction); expect(a.fde).toBeGreaterThan(0); expect(b.fde).toBeCloseTo(4.5);
    expect(syntheticTruth(4, "brake")).toEqual({ x: 1.5, y: 0 });
  });
  it("propagates assumed uncertainty independently of point errors", () => {
    const a = forecastExample("turn", 3, 0), b = forecastExample("turn", 3, 0.5);
    expect(a.ade).toBe(b.ade); expect(a.sigma.at(-1)).toBe(0); expect(b.sigma.at(-1)).toBe(1.5);
  });
  it("computes Euclidean ADE and FDE and rejects invalid input", () => {
    expect(displacementErrors([{x:0,y:0},{x:0,y:0}], [{x:3,y:4},{x:0,y:2}])).toEqual({ade:3.5,fde:2});
    expect(() => displacementErrors([], [])).toThrow();
    expect(() => forecastExample("turn", 0, 0.5)).toThrow();
  });
});
