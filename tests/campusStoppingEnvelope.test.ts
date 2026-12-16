import {describe,it,expect} from "vitest";
import {MetricOccupancy} from "../lib/metricOccupancy";
import {campusPlanningRadius,campusStoppingRadius,limitCampusStoppingSpeed} from "../lib/campusStoppingEnvelope";
const bounds={west:0,east:10,north:0,south:10};
describe("campus measured-speed stopping envelope",()=>{
 it("does not discard existing velocity when a brake is requested",()=>{
  expect(campusStoppingRadius(.4,1.2,0)).toBeGreaterThan(campusStoppingRadius(.4,0,0));
  expect(campusStoppingRadius(.4,1.2,0)).toEqual(campusStoppingRadius(.4,-1.2,0));
  expect(campusStoppingRadius(.4,NaN,0)).toBe(Infinity);
 });
 it("limits speed near unknown space and commands braking when existing motion cannot fit",()=>{
  const g=new MetricOccupancy(.25),w=40,h=40,data=new Float32Array(w*h).fill(-1);
  // Known free cells through x=5 m; beyond this is still unknown.
  for(let j=0;j<h;j++)for(let i=20;i<w;i++)data[j*w+i]=0;
  expect(g.replaceRaster(data,w,h,1)).toBe(true);
  const position={x:4.125,z:5.125};
  const slow=limitCampusStoppingSpeed(g,position,.35,0,1.25,bounds);
  expect(slow.limited).toBe(true);expect(slow.brakingRequired).toBe(false);expect(slow.speedMps).toBeGreaterThan(0);expect(slow.speedMps).toBeLessThan(1.25);
  expect(limitCampusStoppingSpeed(g,position,.35,1.25,0,bounds)).toMatchObject({speedMps:0,brakingRequired:true});
  expect(limitCampusStoppingSpeed(g,{x:2.5,z:5},.35,0,1.25,bounds)).toMatchObject({speedMps:1.25,limited:false});
 });
 it("requires the same crawl clearance in planning as in the speed envelope",()=>{
  const g=new MetricOccupancy(.25),w=40,h=40,data=new Float32Array(w*h).fill(-1);
  for(let j=0;j<h;j++)for(let i=20;i<w;i++)data[j*w+i]=0;
  expect(g.replaceRaster(data,w,h,1)).toBe(true);
  const position={x:4.375,z:5.125},cell=g.cell(position)!;
  // A nominal footprint fits, but the crawl envelope crosses an unknown cell.
  expect(g.clear(cell,.4)).toBe(true);
  expect(g.clear(cell,campusPlanningRadius(.4))).toBe(false);
  expect(campusPlanningRadius(.4)).toBe(campusStoppingRadius(.4,0,.25));
  expect(campusPlanningRadius(.81)).toBe(Infinity);
  expect(limitCampusStoppingSpeed(g,position,.4,0,.25,bounds).speedMps).toBeLessThan(.25);
 });
 it("rejects unknown and out-of-geofence starting regions",()=>{
  const g=new MetricOccupancy(.25);
  expect(limitCampusStoppingSpeed(g,{x:5,z:5},.35,0,.5,bounds)).toMatchObject({speedMps:0,brakingRequired:true});
  g.replaceRaster(new Float32Array(40*40).fill(-1),40,40,1);
  expect(limitCampusStoppingSpeed(g,{x:.1,z:5},.35,0,.5,bounds)).toMatchObject({speedMps:0,brakingRequired:true});
 });
});
