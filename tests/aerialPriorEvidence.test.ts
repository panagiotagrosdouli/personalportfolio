import {describe,it,expect} from "vitest";
import {captureAerialPriorEvidence} from "../lib/aerialPriorEvidence";
import {NX,NY} from "../lib/portfolioSlam";
describe("accepted aerial raster evidence",()=>{
 it("copies the exact accepted raster before ground integration",()=>{
  const map=new Float32Array(NX*NY);map[17]=-.18;map[42]=-.12;
  const captured=captureAerialPriorEvidence(map,true,2);
  expect(captured?.priorCells).toBe(2);
  expect(captured?.values).toEqual(Array.from(map));
  map[17]=-1;expect(captured?.values[17]).toBeCloseTo(-.18,7);
 });
 it("refuses rejected, malformed or miscounted handoff inputs",()=>{
  const map=new Float32Array(NX*NY);map[1]=-.18;
  expect(captureAerialPriorEvidence(map,false,1)).toBeUndefined();
  expect(captureAerialPriorEvidence(map,true,2)).toBeUndefined();
  expect(captureAerialPriorEvidence(new Float32Array(2),true,1)).toBeUndefined();
  for(const v of [NaN,Infinity,-1,1]){map[2]=v;expect(captureAerialPriorEvidence(map,true,2)).toBeUndefined();}
 });
});
