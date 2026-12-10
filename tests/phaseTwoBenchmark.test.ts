import {describe,it,expect} from "vitest";
import {PAIRED_EXPERIMENT_SEEDS,PAIRED_EXPERIMENT_SCENARIOS,runResearchExperiment,summarizeControlledRuns} from "../lib/researchExperiment";
describe("paired synthetic courtyard sensitivity benchmark",()=>{
 it("computes five matched seeds across nominal, noise and traction conditions",()=>{
  const results=PAIRED_EXPERIMENT_SCENARIOS.flatMap(scenario=>PAIRED_EXPERIMENT_SEEDS.map(seed=>runResearchExperiment(seed,scenario)));
  expect(results).toHaveLength(15);
  for(const r of results){expect(r.steps).toBeGreaterThan(0);expect(r.scans).toBeGreaterThan(0);expect(Number.isFinite(r.rmse)).toBe(true);expect(Number.isFinite(r.rawRmse)).toBe(true);expect(r.neesSamples).toBeGreaterThan(0);}
  const summary=summarizeControlledRuns(results);
  expect(summary.every(r=>r.n===5&&r.pairedDelta.n===5)).toBe(true);
  // Report outcomes, including failures; never assert that every degraded trial succeeds.
  console.log("PHASE_TWO_GROUND_BENCHMARK "+JSON.stringify({scope:"one fixed synthetic courtyard and route; pre-graph consistency statistics are not calibrated",runs:results.map(({truth,estimate,raw,...r})=>{void truth;void estimate;void raw;return r;}),summary}));
 },180000);
});
