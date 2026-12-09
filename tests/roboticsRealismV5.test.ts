import {describe,it,expect} from "vitest";
import {trackImageTranslation,flowVelocity} from "../lib/aerialOpticalFlow";
import {createAerialEstimator,updateAerialVisualVelocity} from "../lib/aerialLocalization";
import {createAerialVoxelMap,insertVoxelReturn,buildObservedSurface} from "../lib/aerialVoxelMap";
import {androidApproachPose} from "../lib/androidModel";
import {wordJawEnvelope} from "../lib/speechArticulation";

describe("image-based navigation",()=>{
 it("tracks translated textured pixels and rejects featureless images",()=>{
  const width=128,height=96,pixels=new Uint8Array(width*height);
  let seed=11;for(let i=0;i<pixels.length;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;pixels[i]=seed>>>24;}
  for(const [dx,dy] of [[5,-3],[-7,6],[0,0],[12,-9]]){
   const current=new Uint8Array(width*height);
   for(let y=0;y<height;y++)for(let x=0;x<width;x++){const u=x-dx,v=y-dy;if(u>=0&&u<width&&v>=0&&v<height)current[y*width+x]=pixels[v*width+u];}
   const flow=trackImageTranslation({width,height,pixels},{width,height,pixels:current},dx*.7,dy*.7);
   expect(flow).toBeDefined();expect(Math.abs(flow!.dx-dx)).toBeLessThan(.1);expect(Math.abs(flow!.dy-dy)).toBeLessThan(.1);expect(flow!.tracks).toBeGreaterThan(10);
  }
  const blank={width,height,pixels:new Uint8Array(width*height)};
  expect(trackImageTranslation(blank,blank)).toBeUndefined();
 });
 it("converts pixel translation with correct signs and gates gross velocity errors",()=>{
  const v=flowVelocity({dx:-5,dy:3,tracks:15,spread:.2},5,50,.25)!;
  expect(v.x).toBeCloseTo(2);expect(v.z).toBeCloseTo(1.2);
  const e=createAerialEstimator({position:{x:0,y:5,z:0},velocity:{x:1.9,y:0,z:1.1},roll:0,pitch:0,yaw:0});
  expect(updateAerialVisualVelocity(e,v,.16)).toBe(true);
  expect(e.visualUpdates).toBe(1);expect(e.velocity.x).toBeGreaterThan(1.9);
  expect(updateAerialVisualVelocity(e,{x:40,z:-30},.16)).toBe(false);
  expect(e.visualUpdates).toBe(1);
 });
});
describe("observed-only surface reconstruction",()=>{
 it("triangulates a sampled plane but does not bridge absent cells or height discontinuities",()=>{
  const map=createAerialVoxelMap(64,.3);
  for(let x=0;x<3;x++)for(let z=0;z<3;z++)insertVoxelReturn(map,(x+.5)*.3,.05,(z+.5)*.3);
  insertVoxelReturn(map,3,.05,3);insertVoxelReturn(map,1.05,1.2,.15);
  const indices=buildObservedSurface(map);
  expect(indices.length/3).toBe(8);expect([...indices].every(i=>i<9)).toBe(true);
  expect(buildObservedSurface(map,2)).toHaveLength(6);
 });
});
describe("kinematic humanoid support and speech",()=>{
 it("compensates lateral pelvis translation while keeping ankles planted",()=>{
  for(let i=0;i<=240;i++){
   const p=androidApproachPose(i/100,true);
   for(const [k,leg] of [p.left,p.right].entries()){
    const down=.40*Math.cos(leg.hip)+.39*Math.cos(leg.hip+leg.knee);
    const x=p.lateral+down*Math.sin(leg.roll),y=p.hipHeight-down*Math.cos(leg.roll);
    const z=p.forward-.40*Math.sin(leg.hip)-.39*Math.sin(leg.hip+leg.knee);
    expect(x).toBeCloseTo(0,4);expect(y).toBeCloseTo(p.lift[k],4);expect(z).toBeCloseTo(p.feet[k],4);
    expect(leg.roll+leg.ankleRoll).toBeCloseTo(0,8);
   }
  }
  expect(androidApproachPose(.3,true).lateral).toBeGreaterThan(.05);
  expect(androidApproachPose(.9,true).lateral).toBeLessThan(-.05);
 });
 it("has bounded word-conditioned articulation and closes after a word",()=>{
  expect(wordJawEnvelope("map",.08)).toBeGreaterThan(wordJawEnvelope("mmm",.08));
  expect(wordJawEnvelope("robot",0)).toBe(0);
  expect(wordJawEnvelope("robot",1)).toBe(0);
  for(let i=0;i<100;i++){const a=wordJawEnvelope("engineering",i/100);expect(a).toBeGreaterThanOrEqual(0);expect(a).toBeLessThanOrEqual(.24);}
 });
});
