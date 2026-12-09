import {describe,it,expect} from "vitest";
import {createCourtyardSimulation,advanceCourtyardSimulation,SLAM_DT} from "../lib/portfolioSlam";
import {simulationElapsed} from "../lib/experienceTiming";
import {EXPERIMENT_SEEDS,experimentCsv} from "../lib/researchExperiment";
describe("research experiment protocol",()=>{
 it("uses distinct deterministic seeds",()=>expect(new Set(EXPERIMENT_SEEDS).size).toBe(3));
 it("retains equal ground state and observations under equal simulated time and different playback schedules",()=>{
  for(const seed of EXPERIMENT_SEEDS){
   const a=createCourtyardSimulation(seed),b=createCourtyardSimulation(seed);
   for(let i=0;i<56;i++)advanceCourtyardSimulation(a);
   let debt=0;
   for(let i=0;i<16;i++){debt+=simulationElapsed(SLAM_DT,3.5);while(debt+1e-9>=SLAM_DT){advanceCourtyardSimulation(b);debt-=SLAM_DT;}}
   expect(b.steps).toBe(a.steps);expect(b.truth).toEqual(a.truth);expect(b.estimate).toEqual(a.estimate);expect(b.beams).toEqual(a.beams);expect(b.map).toEqual(a.map);
  }
 });
 it("exports a header without fabricated rows",()=>expect(experimentCsv([]).split("\n")).toHaveLength(1));
});
