import {describe,it,expect} from "vitest";
import {MetricOccupancy} from "../lib/metricOccupancy";
import {indoorClearanceReport,indoorSweptClear} from "../lib/campusIndoorClearance";
import {CampusIndoorMission} from "../lib/campusIndoorMission";
const bounds={west:0,east:10,north:0,south:10};
describe("guarded indoor exploration",()=>{
 it("distinguishes unknown and occupied cells without writing evidence",()=>{
  const map=new MetricOccupancy(.25,{x:0,z:0},128,"cell-disk");
  const p={x:5.125,z:5.125},values=new Float32Array(40*40).fill(-1);
  values[20*40+23]=0;values[23*40+20]=1;
  expect(map.replaceRaster(values,40,40,1)).toBe(true);
  const a=indoorClearanceReport(map,p,.58),b=indoorClearanceReport(map,p,.68),c=indoorClearanceReport(map,p,.86);
  expect(a).toEqual(b);expect(c!.free).toBeGreaterThan(a!.free);
  expect(c!.unknown).toBe(1);expect(c!.occupied).toBe(1);expect(map.revision).toBe(1);
 });
 it("checks corner cells even when a short diagonal crosses them only at the corner",()=>{
  const map=new MetricOccupancy(.25,{x:0,z:0},128,"cell-disk"),data=new Float32Array(40*40).fill(-1);
  const a={x:2.125,z:2.125},b={x:2.375,z:2.375};
  expect(map.replaceRaster(data,40,40,1)).toBe(true);
  expect(indoorSweptClear(map,a,b,.1,bounds)).toBe(true);
  // Cell (10,7) intersects the side cell (9,8) at a corner,
  // but does not intersect either of the diagonal endpoint cells.
  data[7*40+10]=0;expect(map.replaceRaster(data,40,40,2)).toBe(true);
  expect(indoorSweptClear(map,a,b,.1,bounds)).toBe(false);
  expect(indoorSweptClear(map,b,a,.1,bounds)).toBe(false);
 });
 it("uses a separate larger exploration envelope only in the opt-in case",()=>{
  const old=new CampusIndoorMission(0,"estimated-conservative",6109),m=new CampusIndoorMission(0,"estimated-guarded",6109);
  expect(old.explorationRadius).toBe(old.planningRadius);expect(m.explorationRadius-m.planningRadius).toBeCloseTo(.18);
  expect(m.summary().returnRescans).toBe(0);
  for(let i=0;i<12&&!m.terminal;i++)m.step();
  expect(m.scans).toBeGreaterThan(0);expect(m.contacts).toBe(0);
 });
});
