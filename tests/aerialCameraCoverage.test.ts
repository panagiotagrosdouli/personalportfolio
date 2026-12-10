import {describe,it,expect} from "vitest";
import * as THREE from "three";
import {DOWNWARD_SENSOR_VERTICAL_FOV_DEG,expectedVerticalPixelTravel,focalPixelsFromVerticalFov} from "../lib/aerialCameraGeometry";
import {depthFeatureShift} from "../lib/rgbdTranslation";
import {predictedImageShift} from "../lib/aerialOpticalFlow";

describe("capture geometry for the actual simulated downward camera",()=>{
 const width=128,height=96,f=focalPixelsFromVerticalFov(height,DOWNWARD_SENSOR_VERTICAL_FOV_DEG);
 it("computes optics consistently with the Three.js camera and preserves correct image-row signs",()=>{
  const camera=new THREE.PerspectiveCamera(DOWNWARD_SENSOR_VERTICAL_FOV_DEG,width/height,.12,80);
  camera.up.set(0,0,-1);
  const a={x:1,y:6,z:2},delta={x:.4,y:.3,z:-.2};
  const b={x:a.x+delta.x,y:a.y+delta.y,z:a.z+delta.z};
  const point=new THREE.Vector3(1.7,.4,1.3);
  const project=(pose:typeof a)=>{
   camera.position.set(pose.x,pose.y,pose.z);
   camera.lookAt(pose.x,pose.y-1,pose.z);
   camera.updateMatrixWorld(true);
   const p=point.clone().project(camera);
   return {x:(p.x+1)*width/2-.5,y:(p.y+1)*height/2-.5};
  };
  const p=project(a),q=project(b);
  const s=depthFeatureShift(p.x,p.y,a.y-point.y,width,height,f,delta)!;
  expect(p.x+s.x).toBeCloseTo(q.x,8);
  expect(p.y+s.y).toBeCloseTo(q.y,8);
  const predicted=predictedImageShift(a,b,f)!;
  expect(predicted.x).toBeLessThan(0);
  expect(predicted.y).toBeLessThan(0);
 });
 it("retains greater than half-frame overlap in the observed high-speed 1.2 s sampling envelope",()=>{
  const travel=expectedVerticalPixelTravel(6.72,1.2,6,f);
  const legacy=expectedVerticalPixelTravel(6.72,1.2,6,focalPixelsFromVerticalFov(height,80));
  expect(travel).toBeLessThan(height/2);
  expect(legacy).toBeGreaterThan(height/2);
  expect(travel).toBeGreaterThan(0);
 });
 it("rejects malformed or nonphysical optics instead of producing nonfinite predictions",()=>{
  expect(()=>focalPixelsFromVerticalFov(height,180)).toThrow(RangeError);
  expect(()=>focalPixelsFromVerticalFov(0,120)).toThrow(RangeError);
  expect(()=>expectedVerticalPixelTravel(6,.5,0,f)).toThrow(RangeError);
 });
});
