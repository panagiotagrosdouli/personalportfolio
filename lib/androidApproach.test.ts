import {describe,it,expect} from "vitest";
import * as THREE from "three";
import {androidApproachPose,androidDynamicApproachPose,createAndroid,animateAndroid,ANDROID_APPROACH_DURATION} from "./androidModel";
import {DYNAMIC_APPROACH_DURATION,portraitClockStep} from "./humanoidBalance";
describe("android approach contact",()=>{
 it("uses a non-anthropomorphic optical sensor head while retaining the articulated joint contract",()=>{
  const rig=createAndroid();
  expect(rig.root.userData.faceDesign).toBe("paired-optical-sensors");
  for(const name of ["left_eye","right_eye","left_lid","right_lid","jaw_open","neck_yaw","neck_pitch"]){
   expect(rig.joints.has(name)).toBe(true);
  }
 });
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
  // V9 adds preparation, support transfers and settling to the 2.4 s
  // legacy gait. Verify the live rig over its actual six-second trajectory.
  const dt=1/60;
  for(let i=0;i<=Math.ceil((DYNAMIC_APPROACH_DURATION+dt)/dt);i++){
   animateAndroid(rig,i*dt,0,true,false,true);
   const p=androidDynamicApproachPose(Math.min(DYNAMIC_APPROACH_DURATION,(i+1)*dt));
   rig.root.updateMatrixWorld(true);
   for(const [k,side] of ["l","r"].entries()){
    const ankle=rig.joints.get(side+"_ankle")!.node.getWorldPosition(new THREE.Vector3());
    expect(ankle.x).toBeCloseTo(k===0?-.105:.105,5);
    expect(ankle.y).toBeCloseTo(.12+p.lift[k],5);
    expect(ankle.z).toBeCloseTo(p.feet[k],5);
   }
  }
  expect(rig.root.position.z).toBeCloseTo(.54,4);
  const a=rig.joints.get("l_ankle")!.node.getWorldPosition(new THREE.Vector3());
  const b=rig.joints.get("r_ankle")!.node.getWorldPosition(new THREE.Vector3());
  expect(a.z).toBeCloseTo(b.z,4);expect(a.y).toBeCloseTo(b.y,4);
  expect(androidApproachPose(ANDROID_APPROACH_DURATION).forward).toBeCloseTo(.54);
  expect(androidDynamicApproachPose(DYNAMIC_APPROACH_DURATION).forward).toBeCloseTo(.54);
  const resting=rig.root.position.clone();
  for(let i=1;i<=240;i++)animateAndroid(rig,DYNAMIC_APPROACH_DURATION+2*dt+i*dt,0,true,false,true);
  expect(rig.root.position.distanceTo(resting)).toBeLessThan(1e-10);
 });
 it("completes the full gait and greeting under slow rendering without a hidden-tab jump",()=>{
  const rig=createAndroid(),frameSeconds=.5334;
  let clock=0,wall=0,complete=false;
  for(let i=0;i<60&&!complete;i++){
   if(i){wall+=frameSeconds;clock+=portraitClockStep(frameSeconds);}
   complete=animateAndroid(rig,clock,0,true,false,true);
  }
  expect(complete).toBe(true);
  expect(wall+2.5).toBeLessThan(30);
  expect(rig.root.position.z).toBeCloseTo(.54,6);
  expect(portraitClockStep(0)).toBe(0);
  expect(portraitClockStep(NaN)).toBe(0);
 });
});

import {resetAndroidMotion,type AndroidGesture} from "./androidModel";
it("keeps optional presentation gestures within joint limits and resets the pose",()=>{
 const rig=createAndroid();
 for(const gesture of ["nod","present-left","present-right","explain"] as AndroidGesture[]){
  for(let i=0;i<180;i++){
   animateAndroid(rig,i/60,0,false,false,false,undefined,0,gesture,i/60);
   for(const joint of rig.joints.values()){
    const angle=2*Math.atan2(new THREE.Vector3(joint.node.quaternion.x,joint.node.quaternion.y,joint.node.quaternion.z).dot(joint.axis),joint.node.quaternion.w);
    expect(angle).toBeGreaterThanOrEqual(joint.lower-1e-6);expect(angle).toBeLessThanOrEqual(joint.upper+1e-6);
   }
  }
  resetAndroidMotion(rig);expect(rig.root.position.length()).toBe(0);
 }
});

// Restore the useful authored-rig assertions from historical PR #134
// against the current batched optical-head android, not the old geometry.
it("retains human-scale geometry and independent anatomical joint hierarchy",()=>{
 const rig=createAndroid();rig.root.updateMatrixWorld(true);
 const bounds=new THREE.Box3().setFromObject(rig.root);
 expect(bounds.min.y).toBeGreaterThan(-.03);
 expect(bounds.min.y).toBeLessThan(.03);
 expect(bounds.max.y).toBeGreaterThan(1.7);
 expect(bounds.max.y).toBeLessThan(1.9);
 expect(rig.joints.get("neck_pitch")?.node.parent).toBe(rig.joints.get("neck_yaw")?.node);
 for(const side of ["l","r"]){
  const node=(name:string)=>rig.joints.get(side+"_"+name)!.node;
  expect(node("wrist_pitch").parent).toBe(node("elbow"));
  expect(node("knee").parent).toBe(node("hip"));
  expect(node("ankle").parent).toBe(node("knee"));
  expect(node("ankle_roll").parent).toBe(node("ankle"));
 }
 expect(rig.joints.size).toBeGreaterThan(30);
 for(const joint of rig.joints.values()){
  expect(joint.axis.length()).toBeCloseTo(1,8);
  expect(Number.isFinite(joint.lower)&&Number.isFinite(joint.upper)&&joint.lower<=joint.upper).toBe(true);
 }
});
it("raises the greeting arm and settles while both authored soles stay planted",()=>{
 const rig=createAndroid();
 const position=(name:string)=>rig.joints.get(name)!.node.getWorldPosition(new THREE.Vector3());
 // Establish the current idle reference before the gesture.
 for(let i=0;i<120;i++)animateAndroid(rig,i/60,0,false);
 const hand=position("r_wrist_pitch"),feet=["l_ankle_roll","r_ankle_roll"].map(position);
 let maxLift=0;
 for(let i=120;i<360;i++){
  animateAndroid(rig,i/60,.5,true);
  maxLift=Math.max(maxLift,position("r_wrist_pitch").y-hand.y);
  for(const [j,name] of ["l_ankle_roll","r_ankle_roll"].entries())expect(position(name).distanceTo(feet[j])).toBeLessThan(1e-6);
 }
 expect(maxLift).toBeGreaterThan(.12);
 for(let i=360;i<600;i++)animateAndroid(rig,i/60,0,false);
 expect(position("r_wrist_pitch").distanceTo(hand)).toBeLessThan(.15);
});
it("rejects nonfinite presentation frames atomically and resumes the same valid trajectory",()=>{
 const a=createAndroid(),b=createAndroid();
 const snapshot=(rig:ReturnType<typeof createAndroid>)=>({position:rig.root.position.toArray(),quaternions:Array.from(rig.joints.values(),j=>j.node.quaternion.toArray())});
 animateAndroid(a,0,.2,true,false,true);animateAndroid(b,0,.2,true,false,true);
 const initial=snapshot(a);
 for(const [time,attention,jaw,vertical,gestureTime] of [[NaN,.2,0,0,0],[Infinity,.2,0,0,0],[-1,.2,0,0,0],[.1,NaN,0,0,0],[.1,.2,Infinity,0,0],[.1,.2,0,NaN,0],[.1,.2,0,0,Infinity]]){
  expect(animateAndroid(a,time,attention,true,true,true,jaw,vertical,"explain",gestureTime)).toBe(false);
  expect(snapshot(a)).toEqual(initial);
 }
 animateAndroid(a,1/60,.2,true,false,true);animateAndroid(b,1/60,.2,true,false,true);
 expect(snapshot(a)).toEqual(snapshot(b));
});
