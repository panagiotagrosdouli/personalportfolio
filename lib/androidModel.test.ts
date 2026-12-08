import {describe,it,expect} from "vitest";
import * as THREE from "three";
import {createAndroid,animateAndroid} from "./androidModel";
describe("articulated android",()=>{
 it("has human-scale geometry and independent anatomical pivots",()=>{
  const rig=createAndroid();rig.root.updateMatrixWorld(true);
  const bounds=new THREE.Box3().setFromObject(rig.root);
  expect(bounds.min.y).toBeGreaterThan(-.02);
  expect(bounds.max.y).toBeGreaterThan(1.7);
  expect(bounds.max.y).toBeLessThan(1.9);
  expect(rig.joints.get("neck_pitch")?.node.parent).toBe(rig.joints.get("neck_yaw")?.node);
  expect(rig.joints.get("r_wrist_pitch")?.node.parent).toBe(rig.joints.get("r_elbow")?.node);
  expect(rig.joints.size).toBeGreaterThan(30);
 });
 it("raises its arm, preserves planted feet and returns to idle",()=>{
  const rig=createAndroid(),hand=rig.joints.get("r_wrist_pitch")!.node,foot=rig.joints.get("r_ankle")!.node;
  const before=hand.getWorldPosition(new THREE.Vector3()),planted=foot.getWorldPosition(new THREE.Vector3());
  for(let i=0;i<110;i++)animateAndroid(rig,i/60,.5,true);
  expect(hand.getWorldPosition(new THREE.Vector3()).y).toBeGreaterThan(before.y+.12);
  expect(foot.getWorldPosition(new THREE.Vector3()).distanceTo(planted)).toBeLessThan(1e-6);
  for(let i=110;i<360;i++)animateAndroid(rig,i/60,0,false);
  expect(hand.getWorldPosition(new THREE.Vector3()).distanceTo(before)).toBeLessThan(.15);
 });
});
