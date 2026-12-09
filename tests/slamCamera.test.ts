import {describe,it,expect} from "vitest";
import * as THREE from "three";
import {clearView,findSlamEye} from "../lib/slamCamera";
const target=new THREE.Vector3(0,.6,0);
describe("SLAM camera visibility",()=>{
 it("rejects a collision-free eye behind a wall and finds a visible alternative",()=>{
  const wall=new THREE.Box3(new THREE.Vector3(-3,-.2,1.3),new THREE.Vector3(3,2.8,1.6)).expandByScalar(.18);
  const clear=(p:THREE.Vector3)=>!wall.containsPoint(p);
  const requested=new THREE.Vector3(0,1.7,4);
  expect(clear(requested)).toBe(true);
  expect(clearView(requested,target,clear)).toBe(false);
  const eye=new THREE.Vector3();
  expect(findSlamEye(eye,target,requested,clear)).not.toBe("blocked");
  expect(clearView(eye,target,clear)).toBe(true);
 });
 it("keeps an unobstructed requested camera",()=>{
  const requested=new THREE.Vector3(3,2,2),eye=new THREE.Vector3();
  expect(findSlamEye(eye,target,requested,()=>true)).toBe("requested");
  expect(eye.equals(requested)).toBe(true);
 });
 it("does not claim visibility when no clear view is possible",()=>{
  expect(findSlamEye(new THREE.Vector3(),target,new THREE.Vector3(0,2,4),()=>false)).toBe("blocked");
 });
});
