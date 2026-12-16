import {describe,it,expect} from "vitest";
import {MetricOccupancy} from "../lib/metricOccupancy";
import {walkingObservationRequest,requestedRegionEvidence,validGroundMapReceipt} from "../lib/campusCooperation";
import {estimateFrontierGain} from "../lib/campusRoutePlanner";
const bounds={west:0,east:20,north:0,south:20};
describe("task-directed ground observation",()=>{
 it("a task prior does not mutate or authorize the unknown map",()=>{
  const map=new MetricOccupancy(.25),request=walkingObservationRequest({x:2,z:5},bounds)!;
  const before=requestedRegionEvidence(map,request);
  expect(before.unknown).toBe(before.total);expect(before.free).toBe(0);
  expect(map.revision).toBe(0);expect(map.clear(map.cell({x:2,z:5})!, .5)).toBe(false);
  expect(Object.isFrozen(request.region)).toBe(true);
 });
 it("request-filtered gain cannot see through the first unknown cell or an occupied wall",()=>{
  const map=new MetricOccupancy(.25),w=80,h=80,data=new Float32Array(w*h).fill(0);
  for(let j=0;j<h;j++)for(let i=0;i<20;i++)data[j*w+i]=-1;
  expect(map.replaceRaster(data,w,h,1)).toBe(true);
  const p={x:3,z:10},near={west:5,east:6,north:0,south:20},far={west:7,east:10,north:0,south:20};
  expect(estimateFrontierGain(map,p,bounds,12,near)).toBeGreaterThan(0);
  expect(estimateFrontierGain(map,p,bounds,12,far)).toBe(0);
  for(let j=0;j<h;j++)data[j*w+20]=1;
  expect(map.replaceRaster(data,w,h,2)).toBe(true);
  expect(estimateFrontierGain(map,p,bounds,12,near)).toBe(0);
 });
 it("requires a returned, current and bounded measured ground map receipt",()=>{
  expect(validGroundMapReceipt(15,12,.2,true)).toBe(true);
  expect(validGroundMapReceipt(11,12,.2,true)).toBe(false);
  expect(validGroundMapReceipt(15,12,.26,true)).toBe(false);
  expect(validGroundMapReceipt(15,12,.2,false)).toBe(false);
  expect(validGroundMapReceipt(15,12,NaN,true)).toBe(false);
 });
});
