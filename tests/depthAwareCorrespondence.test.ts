import {describe,it,expect} from "vitest";
import * as THREE from "three";
import {depthFeatureShift,trackDepthTranslation} from "../lib/rgbdTranslation";
import {reconstructDownwardDepth} from "../lib/depthReconstruction";
import type {GrayFrame} from "../lib/aerialOpticalFlow";
import {createAerialEstimator,createAerialEvaluation,recordAerialEvaluation,summarizeAerialEvaluation} from "../lib/aerialLocalization";
describe("stabilized camera metric correspondence",()=>{
 it("agrees with Three.js projection and axial backprojection in the actual camera convention",()=>{
  const width=128,height=96,fov=80,f=height/(2*Math.tan(fov*Math.PI/360));
  const camera=new THREE.PerspectiveCamera(fov,width/height,.12,80);camera.up.set(0,0,-1);
  const a={x:1,y:6,z:2},delta={x:.4,y:.3,z:-.2},b={x:a.x+delta.x,y:a.y+delta.y,z:a.z+delta.z};
  const point=new THREE.Vector3(1.7,.4,1.3);
  const project=(pose:typeof a)=>{camera.position.set(pose.x,pose.y,pose.z);camera.lookAt(pose.x,pose.y-1,pose.z);camera.updateMatrixWorld(true);const p=point.clone().project(camera);return {x:(p.x+1)*width/2-.5,y:(p.y+1)*height/2-.5};};
  const p=project(a),q=project(b),shift=depthFeatureShift(p.x,p.y,a.y-point.y,width,height,f,delta)!;
  expect(p.x+shift.x).toBeCloseTo(q.x,9);expect(p.y+shift.y).toBeCloseTo(q.y,9);
  const depth=new Float32Array(width*height).fill(NaN);depth[30*width+40]=5;
  let observed:THREE.Vector3|undefined;reconstructDownwardDepth(depth,width,height,fov,a,v=>{observed=new THREE.Vector3(v.x,v.y,v.z);},1);
  const world=observed!;camera.position.set(a.x,a.y,a.z);camera.lookAt(a.x,a.y-1,a.z);camera.updateMatrixWorld(true);
  const projected=world.clone().project(camera);
  expect((projected.x+1)*width/2-.5).toBeCloseTo(40,8);expect((projected.y+1)*height/2-.5).toBeCloseTo(30,8);
 });
 it("matches separate depth layers whose pixel motions disagree and estimates one metric translation",()=>{
  const width=128,height=96,f=60,base=new Uint8Array(width*height),moved=new Uint8Array(width*height),d0=new Float32Array(width*height),d1=new Float32Array(width*height);let seed=173;
  for(let i=0;i<base.length;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;base[i]=seed>>>24;}
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
   const near=y<48,d=near?6:12,dx=near?-12:-6,dy=near?6:3,i=y*width+x;
   d0[i]=d;d1[i]=d;const sx=x-dx,sy=y-dy;
   if(sx>=0&&sx<width&&sy>=0&&sy<height&&(sy<48)===near)moved[i]=base[sy*width+sx];
  }
  const a:GrayFrame={width,height,pixels:base},b:GrayFrame={width,height,pixels:moved};
  const result=trackDepthTranslation(a,b,d0,d1,f,{x:1.05,y:0,z:.7});
  expect(result).toBeDefined();expect(result!.translation.delta.x).toBeCloseTo(1.2,1);expect(result!.translation.delta.z).toBeCloseTo(.6,1);
  expect(result!.translation.features.some(p=>p.y<45)).toBe(true);expect(result!.translation.features.some(p=>p.y>51)).toBe(true);
  expect(result!.translation.rmsResidualM).toBeLessThan(.12);
 });
 it("refuses flat RGB or invalid depth instead of inventing correspondences",()=>{
  const width=128,height=96,frame={width,height,pixels:new Uint8Array(width*height).fill(100)},depth=new Float32Array(width*height).fill(5);
  expect(trackDepthTranslation(frame,frame,depth,depth,60,{x:.1,y:0,z:0})).toBeUndefined();
  expect(depthFeatureShift(30,30,NaN,width,height,60,{x:0,y:0,z:0})).toBeUndefined();
 });
});

describe("localization evaluation only",()=>{
 it("reports time-weighted Euclidean RMSE without modifying either estimator",()=>{
  const truth={position:{x:0,y:5,z:0},velocity:{x:0,y:0,z:0},roll:0,pitch:0,yaw:0};
  const baseline=createAerialEstimator(truth),fused=createAerialEstimator(truth),e=createAerialEvaluation();
  expect(summarizeAerialEvaluation(e).fusedPositionRmseM).toBeNull();
  baseline.position.x=2;fused.position.x=1;baseline.velocity.z=4;fused.velocity.z=2;
  const before=JSON.stringify([baseline,fused]);recordAerialEvaluation(e,baseline,fused,truth,1);
  expect(JSON.stringify([baseline,fused])).toBe(before);
  baseline.position.x=4;fused.position.x=2;baseline.velocity.z=8;fused.velocity.z=4;
  recordAerialEvaluation(e,baseline,fused,truth,3);
  const out=summarizeAerialEvaluation(e);
  expect(out.samples).toBe(2);expect(out.seconds).toBe(4);
  expect(out.baselinePositionRmseM).toBeCloseTo(Math.sqrt(13));expect(out.fusedPositionRmseM).toBeCloseTo(Math.sqrt(13)/2);
  expect(out.baselineVelocityRmseMps).toBeCloseTo(Math.sqrt(52));expect(out.fusedVelocityRmseMps).toBeCloseTo(Math.sqrt(13));
 });
});
