import {describe,it,expect} from "vitest";
import {matchImageFeatureCandidates,trackImageTranslation,trackImageTranslationMultiscale,flowVelocity,previewCameraChannel,predictedImageShift,type GrayFrame} from "../lib/aerialOpticalFlow";
function frame(dx=0,dy=0):GrayFrame{
 const width=128,height=96,pixels=new Uint8Array(width*height);let seed=2026;
 const base=new Uint8Array(width*height);for(let i=0;i<base.length;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;base[i]=seed>>>24;}
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){const a=x-dx,b=y-dy;if(a>=0&&a<width&&b>=0&&b<height)pixels[y*width+x]=base[b*width+a];}
 return {width,height,pixels};
}
describe("actual image correspondence",()=>{
 it("tracks an independently translated image and reports observed inlier vectors",()=>{const r=trackImageTranslation(frame(),frame(4,-3),4,-3,true);expect(r).toBeDefined();expect(r!.dx).toBeCloseTo(4,0);expect(r!.dy).toBeCloseTo(-3,0);expect(r!.features).toHaveLength(r!.tracks);expect(r!.tracks).toBeGreaterThanOrEqual(5);});
 it("rejects textureless observations and invalid frame pairs",()=>{const f={width:64,height:48,pixels:new Uint8Array(64*48)};expect(trackImageTranslation(f,f,0,0,true)).toBeUndefined();expect(trackImageTranslation(frame(),frame(),Infinity,0,true)).toBeUndefined();});
 it("uses the estimated altitude, not a scene object pose, for planar metric velocity",()=>{expect(flowVelocity({dx:4,dy:-3,tracks:10,spread:0},5,50,.5)).toEqual({x:-.8,z:-.6});});
});
describe("capture-time image pairing",()=>{
 it("reserves adjacent RGB opportunities and alternates overdue auxiliary sensors",()=>{
  for(const reduced of [false,true]){
   let rgb=0,last:"depth"|"forward"="forward";const channels:string[]=[];
   for(let i=0;i<12;i++){
    const channel=previewCameraChannel(rgb,10,10,reduced,true,true,last);channels.push(channel);
    if(channel==="rgb")rgb=Math.min(2,rgb+1);else{rgb=0;last=channel;}
   }
   expect(channels).toEqual(["rgb","rgb","depth","rgb","rgb","forward","rgb","rgb","depth","rgb","rgb","forward"]);
  }
 });
 it("does not reserve a failed auxiliary camera or a camera that is not due",()=>{
  expect(previewCameraChannel(2,10,10,true,false,false,"forward")).toBe("rgb");
  expect(previewCameraChannel(2,1,1,true,true,true,"forward")).toBe("rgb");
 });
 it("predicts pixel displacement from two captured estimates with the correct row convention",()=>{
  expect(predictedImageShift({x:1,y:5,z:2},{x:1.4,y:5,z:1.7},50)?.x).toBeCloseTo(-4);
  expect(predictedImageShift({x:1,y:5,z:2},{x:1.4,y:5,z:1.7},50)?.y).toBeCloseTo(-3);
  expect(predictedImageShift({x:1,y:0,z:2},{x:1,y:0,z:2},50)).toBeUndefined();
 });
});

describe("bounded multiscale image correspondence",()=>{
 it("recovers a known shift outside the single-scale search window without an exact prior",()=>{
  const r=trackImageTranslationMultiscale(frame(),frame(14,-10),0,0);
  expect(r).toBeDefined();expect(r!.dx).toBeCloseTo(14,0);expect(r!.dy).toBeCloseTo(-10,0);expect(r!.tracks).toBeGreaterThanOrEqual(5);
 });
 it("does not synthesize tracks in a flat scene",()=>{
  const f={width:128,height:96,pixels:new Uint8Array(128*96).fill(100)};
  expect(trackImageTranslationMultiscale(f,f,0,0)).toBeUndefined();
 });
});

import {createAerialEstimator,createAerialLagHistory,advanceAerialLagHistory,advanceAerialEstimator,fuseAerialIntervalVelocity,updateAerialVisualVelocity} from "../lib/aerialLocalization";
describe("fixed-lag visual velocity correction",()=>{
 const initial={position:{x:0,y:5,z:0},velocity:{x:0,y:0,z:0},roll:0,pitch:0,yaw:0};
 const measurement={specificForce:{x:1,y:9.81,z:0},gyro:{roll:0,pitch:0,yaw:0}};
 it("replays sensor updates after the measurement midpoint rather than correcting current velocity",()=>{
  const delayed=createAerialEstimator(initial),history=createAerialLagHistory(delayed,0),reference=createAerialEstimator(initial);
  for(let i=1;i<=20;i++){
   advanceAerialLagHistory(history,delayed,measurement,.05,i*.05);
   advanceAerialEstimator(reference,measurement,.05);
   if(i===10)expect(updateAerialVisualVelocity(reference,{x:.7,z:0},.16+(.5*.4/2)**2)).toBe(true);
  }
  expect(fuseAerialIntervalVelocity(history,delayed,{x:.7,z:0},.16,.3,.7)).toBe("accepted");
  expect(delayed.position.x).toBeCloseTo(reference.position.x,10);
  expect(delayed.velocity.x).toBeCloseTo(reference.velocity.x,10);
  expect(delayed.covariance[0][0]).toBeCloseTo(reference.covariance[0][0],10);
  expect(delayed.samples).toBe(20);expect(delayed.visualUpdates).toBe(1);
 });
 it("rejects outliers, duplicate corrections and future observations without modifying state",()=>{
  const state=createAerialEstimator(initial),history=createAerialLagHistory(state,0);
  for(let i=1;i<=20;i++)advanceAerialLagHistory(history,state,measurement,.05,i*.05);
  const before=JSON.stringify(state);
  expect(fuseAerialIntervalVelocity(history,state,{x:100,z:0},.16,.3,.7)).toBe("innovation-rejected");
  expect(fuseAerialIntervalVelocity(history,state,{x:0,z:0},.16,.9,1.1)).toBe("outside-history");
  expect(JSON.stringify(state)).toBe(before);
  expect(fuseAerialIntervalVelocity(history,state,{x:.5,z:0},.16,.3,.7)).toBe("accepted");
  expect(fuseAerialIntervalVelocity(history,state,{x:.5,z:0},.16,.3,.7)).toBe("outside-history");
  expect(state.visualUpdates).toBe(1);
 });
 it("bounds retained history and rejects stale pairs",()=>{
  const state=createAerialEstimator(initial),history=createAerialLagHistory(state,0);
  for(let i=1;i<=500;i++)advanceAerialLagHistory(history,state,measurement,.01,i*.01);
  expect(history.entries.length).toBeLessThanOrEqual(512);
  expect(history.entries[0].time).toBeGreaterThanOrEqual(2);
  expect(fuseAerialIntervalVelocity(history,state,{x:1,z:0},.16,.3,.7)).toBe("outside-history");
 });
});

it("retains the baseline tracks for seeded pixel translations and per-feature priors",()=>{
 let count=0,hash=2166136261;
 for(let seed=1;seed<=12;seed++){
  const width=128,height=96,pixels=new Uint8Array(width*height);let s=seed;
  for(let i=0;i<pixels.length;i++){s=(Math.imul(s,1664525)+1013904223)>>>0;pixels[i]=s>>>24;}
  for(const [dx,dy] of [[4,-3],[0,0],[-7,6],[12,-9]]){
   const moved=new Uint8Array(pixels.length);
   for(let y=0;y<height;y++)for(let x=0;x<width;x++){const a=x-dx,b=y-dy;if(a>=0&&a<width&&b>=0&&b<height)moved[y*width+x]=pixels[b*width+a];}
   for(const backward of [false,true])for(const perFeature of [false,true]){
    const tracks=matchImageFeatureCandidates({width,height,pixels},{width,height,pixels:moved},dx-2,dy+1,backward,perFeature?(x,y)=>({x:dx-2+x%3,y:dy+1-y%3}):undefined);
    count+=tracks.length;
    const signature=tracks.map(f=>[f.x,f.y,Math.round(f.dx*1e6),Math.round(f.dy*1e6)].join(",")).join(";")+"|";
    for(let i=0;i<signature.length;i++)hash=Math.imul(hash^signature.charCodeAt(i),16777619)>>>0;
   }
  }
 }
 expect(count).toBe(6948);expect(hash).toBe(3293030399);
},30000);
