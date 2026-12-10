import {describe,it,expect} from "vitest";
import * as THREE from "three";
import {mountHumanoidCamera,virtualCameraAttention,observeVirtualVisitor,VirtualVisitorTracker} from "../lib/humanoidPerception";
describe("head-mounted camera geometry",()=>{
 it("tracks the joint world position and authored positive-Z optical direction",()=>{
  const root=new THREE.Group(),head=new THREE.Group(),camera=new THREE.PerspectiveCamera();
  root.position.set(1,0,2);root.rotation.y=Math.PI/2;head.position.set(0,1.53,0);root.add(head);
  mountHumanoidCamera(head,camera);
  expect(camera.position.x).toBeCloseTo(1.155);expect(camera.position.y).toBeCloseTo(1.696);expect(camera.position.z).toBeCloseTo(2);
  const direction=camera.getWorldDirection(new THREE.Vector3());
  expect(direction.x).toBeCloseTo(1);expect(direction.z).toBeCloseTo(0);
 });
 it("tracks virtual camera direction and bounds attention",()=>{
  const root=new THREE.Group();
  expect(virtualCameraAttention(root,new THREE.Vector3(0,1.696,3)).horizontal).toBeCloseTo(0);
  expect(virtualCameraAttention(root,new THREE.Vector3(3,1.696,0)).horizontal).toBe(1);
 });
});

describe("simulation-assisted visitor perception",()=>{
 it("rejects targets behind the camera, outside the frustum or occluded",()=>{
  const camera=new THREE.PerspectiveCamera(60,4/3,.04,30),visible=()=>false;
  expect(observeVirtualVisitor(camera,new THREE.Vector3(0,0,-3),visible)?.range).toBeCloseTo(3);
  expect(observeVirtualVisitor(camera,new THREE.Vector3(0,0,3),visible)).toBeUndefined();
  expect(observeVirtualVisitor(camera,new THREE.Vector3(4,0,-3),visible)).toBeUndefined();
  expect(observeVirtualVisitor(camera,new THREE.Vector3(0,0,-3),()=>true)).toBeUndefined();
 });
 it("rejects out-of-order frames and reacquires after a real observation gap",()=>{
  const camera=new THREE.PerspectiveCamera(60,4/3,.04,30),tracker=new VirtualVisitorTracker();
  tracker.update(2,observeVirtualVisitor(camera,new THREE.Vector3(0,0,-3),()=>false));
  tracker.update(1,observeVirtualVisitor(camera,new THREE.Vector3(0,0,-6),()=>false));expect(tracker.range).toBeCloseTo(3);
  tracker.update(4,undefined);expect(tracker.range).toBeUndefined();
  tracker.update(5,observeVirtualVisitor(camera,new THREE.Vector3(0,0,-5),()=>false));expect(tracker.range).toBeCloseTo(5);
 });
 it("expires the tracked proxy after a bounded loss of observations",()=>{
  const camera=new THREE.PerspectiveCamera(60,4/3,.04,30),tracker=new VirtualVisitorTracker();
  tracker.update(0,observeVirtualVisitor(camera,new THREE.Vector3(0,0,-3),()=>false));
  expect(tracker.status).toBe("proxy tracked");
  tracker.update(1,undefined);expect(tracker.status).toBe("proxy tracked");
  tracker.update(2,undefined);expect(tracker.status).toContain("not visible");
 });
});
