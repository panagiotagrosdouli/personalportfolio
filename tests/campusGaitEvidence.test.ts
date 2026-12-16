import {describe,it,expect} from "vitest";
import {CampusGaitEvidence,gaitLipmResidual} from "../lib/campusGaitEvidence";
import {buildHumanoidRoute,sampleHumanoidRoute} from "../lib/humanoidRoute";
import {sceneToMap} from "../lib/portfolioSlam";
import {APPROACH_DISTANCE_M} from "../lib/humanoidBalance";
describe("independent reduced-order gait evidence",()=>{
 it("samples all phases, terminal reference and discrete LIPM consistency",()=>{
  const plan=buildHumanoidRoute([sceneToMap(0,0),sceneToMap(APPROACH_DISTANCE_M,0)])!;
  expect(plan).toBeDefined();
  const evidence=new CampusGaitEvidence();
  expect(evidence.summary(plan).endpointErrorM).toBeNull();
  for(let i=0;i<=Math.ceil(plan.duration*60);i++)evidence.sample(sampleHumanoidRoute(plan,Math.min(plan.duration,i/60)));
  const e=evidence.summary(plan);
  expect(e.observedStepIndices).toBe(plan.steps.length+1);
  expect(e.endpointErrorM).toBeLessThan(1e-8);
  expect(e.maxStanceDriftM).toBeLessThan(1e-8);
  expect(e.maxReferenceZmpDeviationM).toBeLessThan(1e-8);
  expect(gaitLipmResidual(plan)).toBeLessThan(1e-6);
 });
});
