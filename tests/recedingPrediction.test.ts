import {describe,it,expect} from "vitest";
import {acceleratedClearance,chooseNavigation,runNavigationTrial,CONTROL_DT,MAX_ACCEL} from "../lib/recedingPrediction";
describe("bounded prediction-aware receding horizon",()=>{
 it("bounds curved clearance against a dense sample and detects an off-chord contact",()=>{
  const start={x:0,y:0,vx:1,vy:.125},end={x:.25,y:0,vx:1,vy:-.125};
  for(const y of [.0039,.015,-.02,.6]){
   const obstacle={x:.125,y};
   const reference=Math.min(...Array.from({length:4097},(_,i)=>{
    const u=i/4096;
    return Math.hypot(.25*u-obstacle.x,.03125*u*(1-u)-obstacle.y);
   }));
   const bound=acceleratedClearance(start,end,obstacle,obstacle);
   expect(bound).toBeLessThanOrEqual(reference+1e-12);
   const chordError=.25*CONTROL_DT/(8*4**2);
   const sampleError=CONTROL_DT*Math.hypot(1,.125)/(2*4096);
   expect(reference-bound).toBeLessThanOrEqual(2*chordError+sampleError+1e-12);
  }
  const contact={x:.125,y:.0078125};
  expect(acceleratedClearance(start,end,contact,contact)).toBe(0);
 });
 it("progresses in a clear scene and respects acceleration",()=>{const p={x:2.25,y:-1.5,vx:0,vy:0},h=[[-1,-.5,0].map(t=>({x:20+t,y:20,t}))];const a=chooseNavigation(p,h,"uncertainty-cv",.05);expect(a.feasible).toBe(true);expect(a.next.y).toBeGreaterThan(p.y);expect(Math.hypot(a.next.vx,a.next.vy)).toBeLessThanOrEqual(MAX_ACCEL*CONTROL_DT+1e-9);});
 it("brakes instead of teleporting after missing observations",()=>{const a=chooseNavigation({x:2.25,y:0,vx:0,vy:1},[[]],"velocity",.05);expect(a.feasible).toBe(false);expect(a.next.vy).toBeCloseTo(.75);expect(a.next.y).toBeGreaterThan(0);});
 it("executes multiple observation/decision cycles with finite evidence",()=>{const r=runNavigationTrial("multiple",6101,"uncertainty-cv");expect(r.steps).toBeGreaterThan(1);expect(r.minimumClearance).toBeGreaterThanOrEqual(0);expect(r.trajectory).toHaveLength(r.steps+1);for(let i=1;i<r.trajectory.length;i++)expect(Math.hypot(r.trajectory[i].vx-r.trajectory[i-1].vx,r.trajectory[i].vy-r.trajectory[i-1].vy)).toBeLessThanOrEqual(.25000001);});
});