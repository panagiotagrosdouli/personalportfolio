import {describe,it,expect} from "vitest";
import {CONDITIONS,EVALUATION_SEEDS,CALIBRATION_SEEDS,WORLDS,runPhaseThreeTrial,moments,phaseThreeCsv} from "../lib/phaseThreeBenchmark";
import {runResearchExperiment} from "../lib/researchExperiment";
describe("phase III reproducibility",()=>{
 it("freezes disjoint calibration/evaluation seeds and independent geometry",()=>{
  expect(new Set(EVALUATION_SEEDS).size).toBe(20);expect(EVALUATION_SEEDS.some(s=>CALIBRATION_SEEDS.some(c=>c===s))).toBe(false);
  expect(new Set(WORLDS.map(w=>JSON.stringify(w.segments))).size).toBe(3);expect(CONDITIONS.length).toBe(7);
 });
 it("preserves the original 25-second protocol exactly",()=>{
  const a=runResearchExperiment(2026),b=runPhaseThreeTrial(2026,WORLDS[0],"nominal","baseline");
  expect(b.steps).toBe(a.steps);expect(b.rmse).toBe(a.rmse);expect(b.rawRmse).toBe(a.rawRmse);expect(b.complete).toBe(a.complete);
  expect(phaseThreeCsv([b])).toContain("2026,courtyard,nominal,baseline,1500");
 },30000);
 it("reports failed trials and sample summaries instead of inventing completion",()=>{
  const b=runPhaseThreeTrial(3101,WORLDS[1],"speed-sensor-dropout","slip-aware",120);
  expect(b.complete).toBe(false);expect(b.outcome).not.toBe("complete");expect(b.observations).toBe(0);
  expect(moments([1,2,3])).toMatchObject({n:3,mean:2,sd:1,median:2});
 });
});
