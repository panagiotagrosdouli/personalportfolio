import {describe,it,expect} from "vitest";
import {createCourtyardSimulation,advanceCourtyardSimulation,simulationDiagnostics,scan,integrate,NX,NY} from "../lib/portfolioSlam";
describe("deterministic SLAM evaluation",()=>{
 it("reports paired online diagnostics and observed-cell occupancy overlap",()=>{
  const results=[];
  for(const seed of [2026,2027,2028])for(const sigma of [0,1.2,3])for(const closure of [false,true]){
   const sim=createCourtyardSimulation(seed,sigma,closure);
   const reference=new Float32Array(NX*NY);
   integrate(reference,sim.truth,scan(sim.truth));
   for(let tick=0;tick<960;tick++){
    if(advanceCourtyardSimulation(sim))integrate(reference,sim.truth,scan(sim.truth));
   }
   let intersection=0,union=0,observed=0;
   for(let i=0;i<reference.length;i++){
    if(Math.abs(reference[i])<.2)continue;
    observed++;
    const a=reference[i]>.7,b=sim.map[i]>.7;
    if(a||b)union++;
    if(a&&b)intersection++;
   }
   const d=simulationDiagnostics(sim);
   const iou=union?intersection/union:0;
   expect(d.samples).toBe(120);
   expect(Object.values(d).every(Number.isFinite)).toBe(true);
   expect(observed).toBeGreaterThan(0);
   expect(union).toBeGreaterThan(0);
   expect(iou).toBeGreaterThanOrEqual(0);
   expect(iou).toBeLessThanOrEqual(1);
   if(!closure)expect(d.loopClosures).toBe(0);
   results.push({seed,sigma,closure,observed,iou,...d,blockedSteps:sim.blockedSteps});
  }
  console.log("SLAM_BENCHMARK",JSON.stringify(results));
 },120000);
});
