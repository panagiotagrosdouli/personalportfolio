import {describe,it,expect} from "vitest";
import * as THREE from "three";
import {androidApproachPose,createAndroid,animateAndroid,ANDROID_APPROACH_DURATION} from "./androidModel";
describe("android approach contact",()=>{
 it("reconstructs both requested ankle targets throughout the approach",()=>{
  for(let i=0;i<=240;i++){
   const p=androidApproachPose(i/100);
   for(const [k,leg] of [p.left,p.right].entries()){
    const z=p.forward-.40*Math.sin(leg.hip)-.39*Math.sin(leg.hip+leg.knee);
    const y=p.hipHeight-.40*Math.cos(leg.hip)-.39*Math.cos(leg.hip+leg.knee);
    expect(z).toBeCloseTo(p.feet[k],4);expect(y).toBeCloseTo(p.lift[k],4);
    expect(leg.hip+leg.knee+leg.ankle).toBeCloseTo(0,8);
   }
  }
 });
 it("finishes with both feet together and a stationary root",()=>{
  const rig=createAndroid();
  for(let i=0;i<=180;i++)animateAndroid(rig,i/60,0,true,false,true);
  expect(rig.root.position.z).toBeCloseTo(.54,4);
  const a=rig.joints.get("l_ankle")!.node.getWorldPosition(new THREE.Vector3());
  const b=rig.joints.get("r_ankle")!.node.getWorldPosition(new THREE.Vector3());
  expect(a.z).toBeCloseTo(b.z,4);expect(a.y).toBeCloseTo(b.y,4);
  expect(androidApproachPose(ANDROID_APPROACH_DURATION).forward).toBeCloseTo(.54);
 });
});
