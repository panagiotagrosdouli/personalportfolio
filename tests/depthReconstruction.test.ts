import {describe,it,expect} from "vitest";
import {reconstructDownwardDepth,downwardDepthNormal,downwardDepthSampling} from "../lib/depthReconstruction";
import type {FlightVector} from "../lib/dronePhysics";
describe("estimated-frame RGB-D point reconstruction",()=>{
 it("backprojects bottom-up axial depth in the estimated north-aligned frame",()=>{const out:FlightVector[]=[];expect(reconstructDownwardDepth(new Float32Array([2,NaN,0,4]),2,2,90,{x:10,y:5,z:20},p=>out.push(p),1)).toBe(2);expect(out[0].x).toBeCloseTo(9);expect(out[0].y).toBeCloseTo(3);expect(out[0].z).toBeCloseTo(21);expect(out[1].x).toBeCloseTo(12);expect(out[1].y).toBeCloseTo(1);expect(out[1].z).toBeCloseTo(18);});
 it("does not fabricate missing returns or use a malformed frame",()=>{let n=0;expect(reconstructDownwardDepth(new Float32Array([NaN,Infinity,-1,90]),2,2,80,{x:0,y:5,z:0},()=>n++,1)).toBe(0);expect(reconstructDownwardDepth(new Float32Array(2),2,2,80,{x:0,y:5,z:0},()=>n++)).toBe(0);expect(n).toBe(0);});
});

describe("local measured surface geometry",()=>{
 it("recovers a horizontal plane and rejects a depth edge or missing neighbour",()=>{
  const d=new Float32Array(25).fill(5);
  expect(downwardDepthNormal(d,5,5,60,2,2)?.slopeDeg).toBeCloseTo(0);
  d[13]=20;expect(downwardDepthNormal(d,5,5,60,2,2)).toBeUndefined();
  d[13]=NaN;expect(downwardDepthNormal(d,5,5,60,2,2)).toBeUndefined();
  expect(downwardDepthNormal(d,5,5,60,0,2)).toBeUndefined();
 });
 it("recovers the known normal of a sloped plane from perspective axial samples",()=>{
  const w=9,h=9,f=h/(2*Math.tan(Math.PI/6)),a=Math.tan(20*Math.PI/180),d=new Float32Array(w*h);
  // y=-d and x=(u-cx)*d/f; plane y=a*x-5.
  for(let y=0;y<h;y++)for(let x=0;x<w;x++)d[y*w+x]=5/(1+a*(x+.5-w/2)/f);
  const out=downwardDepthNormal(d,w,h,60,4,4);
  expect(out?.slopeDeg).toBeCloseTo(20,4);
  expect(out?.normal.x).toBeCloseTo(-Math.sin(20*Math.PI/180),5);
 });
 it("reports finite encoding bounds separately from distance-dependent spatial sampling",()=>{
  const a=downwardDepthSampling(5,96,60)!,b=downwardDepthSampling(10,96,60)!;
  expect(b.pixelFootprintM).toBeCloseTo(a.pixelFootprintM*2);
  expect(b.axialQuantizationHalfStepM).toBe(a.axialQuantizationHalfStepM);
  expect(downwardDepthSampling(81,96,60)).toBeUndefined();
 });
});
