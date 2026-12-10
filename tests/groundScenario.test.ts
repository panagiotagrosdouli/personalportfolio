import {describe,expect,it} from "vitest";
import {GROUND_SCENARIOS} from "../lib/groundScenario";
import {createCourtyardSimulation,advanceCourtyardSimulation} from "../lib/portfolioSlam";
import {snapshotSimulation} from "../lib/slamWorkerProtocol";
describe("ground experiment scenarios",()=>{
 it("propagates actual noise, seed and contact friction into the engine",()=>{
  const noisy=GROUND_SCENARIOS["noisy-lidar"],low=GROUND_SCENARIOS["low-traction"];
  const create=(p:typeof noisy)=>createCourtyardSimulation(p.seed,p.rangeSigmaUnits,true,undefined,p.friction);
  const a=create(noisy),b=create(noisy),c=create(low);
  expect(a.rangeSigma).toBe(4.8);expect(c.drive.friction).toBe(.15);expect(a.beams).toEqual(b.beams);expect(c.beams).not.toEqual(a.beams);
  for(let i=0;i<32;i++){advanceCourtyardSimulation(a,{speed:35,turn:.3});advanceCourtyardSimulation(b,{speed:35,turn:.3});}
  expect(snapshotSimulation(a,true)).toEqual(snapshotSimulation(b,true));
 });
});
