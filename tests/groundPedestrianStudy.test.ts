import {describe,it,expect} from "vitest";
import {runGroundPedestrianTrial,PEDESTRIAN_POLICIES,PEDESTRIAN_EVALUATION_SEEDS} from "../lib/groundPedestrianStudy";
describe("matched dynamic ground experiment",()=>{
 it("runs each forecast policy with the same actor and evaluation seed without asserting unmeasured improvement",()=>{
  const rows=PEDESTRIAN_POLICIES.map(p=>runGroundPedestrianTrial(PEDESTRIAN_EVALUATION_SEEDS[0],p,2));
  expect(rows).toHaveLength(5);
  for(const r of rows){expect(r.simulationSeconds).toBeCloseTo(2);expect(r.observations).toBeGreaterThan(0);expect(r.progressM).toBeGreaterThanOrEqual(0);expect(r.minimumSeparationM).not.toBeNull();}
 });
});
