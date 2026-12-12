import {describe,it,expect} from "vitest";
import {observedGroundSweep} from "../lib/observedGroundSweep";
describe("observed ground sweep",()=>{
 const points=[{x:1,y:1},{x:1.6,y:1}];
 it("requires the complete swept footprint including interior segment",()=>{
  const map=new Float32Array(40*40).fill(-1);
  expect(observedGroundSweep(map,40,40,.1,points,.24)).toBe(true);
  for(const value of [0,1,NaN]){map[10*40+13]=value;expect(observedGroundSweep(map,40,40,.1,points,.24)).toBe(false);}
 });
 it("rejects unknown side clearance and out of bounds",()=>{
  const map=new Float32Array(40*40).fill(-1);map[12*40+13]=0;
  expect(observedGroundSweep(map,40,40,.1,points,.24)).toBe(false);
  expect(observedGroundSweep(map,40,40,.1,[{x:.05,y:1}],.24)).toBe(false);
  expect(observedGroundSweep(map,40,40,.1,[{x:NaN,y:1}],.24)).toBe(false);
 });
});
