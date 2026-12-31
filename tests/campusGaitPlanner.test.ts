import {describe,it,expect,vi} from "vitest";
import {MetricOccupancy} from "../lib/metricOccupancy";
import {planCampusGait} from "../lib/campusGaitPlanner";
import {sampleHumanoidRoute} from "../lib/humanoidRoute";
import {BALANCE_DT} from "../lib/humanoidBalance";
describe("map-conditioned gait clearance reuse",()=>{
 it("validates every sampled center and foot against the original map predicate",()=>{
  const map=new MetricOccupancy(.25,{x:-5,z:-5});
  expect(map.replaceRaster(new Float32Array(40*40).fill(-1),40,40,1)).toBe(true);
  const original=map.clear.bind(map),spy=vi.spyOn(map,"clear");
  const plan=planCampusGait(map,{x:0,z:0},[],.1,2);
  expect(plan).toBeDefined();if(!plan)return;
  const keys=spy.mock.calls.map(([c,r])=>c.i+","+c.j+","+r);
  expect(keys.length).toBe(new Set(keys).size);
  for(let k=0;k<=2*(plan.comX.length-1);k++){
   const p=sampleHumanoidRoute(plan,k*BALANCE_DT/2);
   expect(original(map.cell(p.center)!,.6)).toBe(true);
   for(const f of p.feet)expect(original(map.cell(f)!,.25)).toBe(true);
  }
  expect(map.revision).toBe(1);
 });
 it("does not convert unknown cells or parked robot positions into free space",()=>{
  const map=new MetricOccupancy(.25,{x:-5,z:-5});
  expect(planCampusGait(map,{x:0,z:0},[],.1,2)).toBeUndefined();
  map.replaceRaster(new Float32Array(40*40).fill(-1),40,40,1);
  expect(planCampusGait(map,{x:0,z:0},[{x:0,z:0}],.1,2)).toBeUndefined();
 });
});
