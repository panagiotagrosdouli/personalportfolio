import {describe,it,expect} from "vitest";
import {reconstructDownwardDepth} from "../lib/depthReconstruction";
import type {FlightVector} from "../lib/dronePhysics";
describe("estimated-frame RGB-D point reconstruction",()=>{
 it("backprojects bottom-up axial depth in the estimated north-aligned frame",()=>{const out:FlightVector[]=[];expect(reconstructDownwardDepth(new Float32Array([2,NaN,0,4]),2,2,90,{x:10,y:5,z:20},p=>out.push(p),1)).toBe(2);expect(out[0].x).toBeCloseTo(9);expect(out[0].y).toBeCloseTo(3);expect(out[0].z).toBeCloseTo(21);expect(out[1].x).toBeCloseTo(12);expect(out[1].y).toBeCloseTo(1);expect(out[1].z).toBeCloseTo(18);});
 it("does not fabricate missing returns or use a malformed frame",()=>{let n=0;expect(reconstructDownwardDepth(new Float32Array([NaN,Infinity,-1,90]),2,2,80,{x:0,y:5,z:0},()=>n++,1)).toBe(0);expect(reconstructDownwardDepth(new Float32Array(2),2,2,80,{x:0,y:5,z:0},()=>n++)).toBe(0);expect(n).toBe(0);});
});
import {axialDepthSigma,backprojectedPointSigma,estimateDepthNormals,normalSlopeDegrees} from "../lib/depthReconstruction";
/** Exact synthetic plane Y=-H+s*X seen by a downward pinhole camera: d=H/(1+s*u*t*aspect). */
function planeDepth(w:number,h:number,fov:number,H:number,s:number){
 const t=Math.tan(fov*Math.PI/360),a=w/h,d=new Float32Array(w*h);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++)d[y*w+x]=H/(1+s*(2*(x+.5)/w-1)*t*a);
 return d;
}
describe("depth uncertainty and surface normals",()=>{
 it("grows axial sigma quadratically and rejects invalid depth",()=>{
  expect(axialDepthSigma(10,{baseSigmaM:.01,quadraticPerM:.002})).toBeCloseTo(.21);
  expect(axialDepthSigma(20)).toBeGreaterThan(axialDepthSigma(10));
  expect(Number.isNaN(axialDepthSigma(-1))).toBe(true);
 });
 it("propagates pose, depth and quantisation sigma and degrades with range",()=>{
  const near=backprojectedPointSigma(32,32,5,64,64,90,.1)!,far=backprojectedPointSigma(32,32,40,64,64,90,.1)!;
  expect(far.y).toBeGreaterThan(near.y);expect(near.x).toBeGreaterThanOrEqual(.1);expect(near.y).toBeGreaterThanOrEqual(.1);
  const noPose=backprojectedPointSigma(32,32,10,64,64,90,0)!;
  expect(noPose.y).toBeCloseTo(axialDepthSigma(10));
  expect(backprojectedPointSigma(0,0,0,64,64,90)).toBeUndefined();expect(backprojectedPointSigma(0,0,5,64,64,200)).toBeUndefined();
 });
 it("recovers level ground as an upward normal",()=>{
  const n=estimateDepthNormals(planeDepth(16,16,80,10,0),16,16,80),i=(8*16+8)*3;
  expect(n[i]).toBeCloseTo(0,5);expect(n[i+1]).toBeCloseTo(1,5);expect(n[i+2]).toBeCloseTo(0,5);
  expect(normalSlopeDegrees(n[i+1])).toBeCloseTo(0,3);
 });
 it("recovers a known 20 degree slope exactly from backprojected geometry",()=>{
  const s=Math.tan(20*Math.PI/180),n=estimateDepthNormals(planeDepth(24,24,70,12,s),24,24,70,80,.5),i=(12*24+12)*3;
  expect(normalSlopeDegrees(n[i+1])).toBeCloseTo(20,3);
  expect(Math.hypot(n[i],n[i+1],n[i+2])).toBeCloseTo(1,5);
 });
 it("emits no normal across depth discontinuities, missing pixels or malformed input",()=>{
  const d=planeDepth(8,8,80,10,0);for(let y=0;y<8;y++)for(let x=4;x<8;x++)d[y*8+x]=4;
  const n=estimateDepthNormals(d,8,8,80);
  expect(Number.isNaN(n[(4*8+3)*3])).toBe(true);expect(Number.isNaN(n[(4*8+4)*3])).toBe(true);expect(Number.isNaN(n[(4*8+1)*3])).toBe(false);
  d[2*8+2]=NaN;expect(Number.isNaN(estimateDepthNormals(d,8,8,80)[(2*8+2)*3])).toBe(true);
  expect(estimateDepthNormals(new Float32Array(4),2,2,80).every(Number.isNaN)).toBe(true);
 });
});
