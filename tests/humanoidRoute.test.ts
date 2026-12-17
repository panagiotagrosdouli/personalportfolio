import {describe,expect,it} from "vitest";
import * as THREE from "three";
import {createAndroid,applyHumanoidRoute,sampleAndroidSoleError} from "../lib/androidModel";
import {assessHumanoidCorridor} from "../lib/humanoidHandoff";
import {NX,NY,index,mapToScene} from "../lib/portfolioSlam";
import {BALANCE_DT,COM_HEIGHT,GRAVITY} from "../lib/humanoidBalance";
import {buildHumanoidRoute,planHumanoidRoute,sampleHumanoidRoute,validLeg,humanoidCorridorDistance} from "../lib/humanoidRoute";
describe("map-constrained multi-step humanoid reference",()=>{
 it("selects several swept observed-free segments and preserves support",()=>{
  const map=new Float32Array(NX*NY).fill(-1),start={x:250,y:250},goal={x:295,y:250};
  const seed=assessHumanoidCorridor(map,start,goal),plan=planHumanoidRoute(map,seed);
  expect(plan?.points.length).toBeGreaterThan(2);if(!plan)throw Error("route");
  for(let i=1;i<plan.points.length;i++)expect(assessHumanoidCorridor(map,plan.points[i-1],plan.points[i]).status).toBe("candidate");
  for(let i=1;i<plan.comX.length-1;i++){
   const p=sampleHumanoidRoute(plan,i*BALANCE_DT),k=COM_HEIGHT/GRAVITY/BALANCE_DT**2;
   expect(p.center.x-k*(plan.comX[i-1]-2*plan.comX[i]+plan.comX[i+1])).toBeCloseTo(p.zmp.x,5);
   expect(p.center.z-k*(plan.comZ[i-1]-2*plan.comZ[i]+plan.comZ[i+1])).toBeCloseTo(p.zmp.z,5);
   expect(p.legs.every(validLeg)).toBe(true);
   if(p.support!=="double"){const j=p.support==="left"?0:1;expect(p.lift[j]).toBe(0);expect(p.zmp.x).toBeCloseTo(p.feet[j].x);expect(p.zmp.z).toBeCloseTo(p.feet[j].z);}
  }
 });
 it("generates gradual alternating turning footsteps, not root-yaw teleportation",()=>{
  const plan=buildHumanoidRoute([{x:250,y:250},{x:295,y:250},{x:295,y:295}]);expect(plan).toBeDefined();if(!plan)throw Error("route");
  expect(plan.steps.length).toBeGreaterThan(8);
  expect(plan.steps.every((s,i)=>i===0||s.side!==plan.steps[i-1].side)).toBe(true);
  expect(plan.steps.every(s=>Math.hypot(s.to.x-s.from.x,s.to.z-s.from.z)<=.37)).toBe(true);
  expect(plan.steps.every(s=>Math.abs(Math.atan2(Math.sin(s.to.yaw-s.from.yaw),Math.cos(s.to.yaw-s.from.yaw)))<=Math.PI/12+1e-6)).toBe(true);
 });
 it("never plans from unknown or weak prior-only cells",()=>{
  const map=new Float32Array(NX*NY).fill(-.18),seed=assessHumanoidCorridor(map,{x:250,y:250},{x:295,y:250});
  expect(planHumanoidRoute(map,seed)).toBeUndefined();
 });
});

it("applies the world-frame reference to the actual ankle joints at sampled times",()=>{
 const plan=buildHumanoidRoute([{x:250,y:250},{x:295,y:250},{x:295,y:295}]);if(!plan)throw Error("route");
 const rig=createAndroid();
 for(let i=0;i<=Math.floor(plan.duration/.12);i++){
  const p=applyHumanoidRoute(rig,plan,i*.12);rig.root.updateMatrixWorld(true);
  for(const [k,side] of ["l","r"].entries()){
   const ankle=rig.joints.get(side+"_ankle")!.node.getWorldPosition(new THREE.Vector3());
   expect(ankle.x).toBeCloseTo(p.feet[k].x,5);expect(ankle.z).toBeCloseTo(p.feet[k].z,5);
   expect(ankle.y).toBeCloseTo(.12+p.lift[k],5);
   expect(sampleAndroidSoleError(rig,p,k)).toBeLessThan(1e-5);
  }
 }
});

it("revalidates even the first segment against the current observed map",()=>{
 const map=new Float32Array(NX*NY).fill(-1),seed=assessHumanoidCorridor(map,{x:250,y:250},{x:295,y:250});
 expect(seed.status).toBe("candidate");
 map[index(270,250)]=1;
 expect(planHumanoidRoute(map,seed)).toBeUndefined();
 map[index(270,250)]=-.18;
 expect(planHumanoidRoute(map,seed)).toBeUndefined();
});

it("preserves exact swept-corridor distance and rejects malformed geometry",()=>{
 const path=[{x:250,y:250},{x:295,y:250},{x:295,y:295},{x:340,y:295}],distance=humanoidCorridorDistance(path);
 for(let i=0;i<64;i++)for(let j=0;j<64;j++){
  const q={x:-3+i*.06,z:-1+j*.05};
  let nearest=Infinity;
  for(let k=1;k<path.length;k++){
   const a=mapToScene(path[k-1].x,path[k-1].y),b=mapToScene(path[k].x,path[k].y),dx=b.x-a.x,dz=b.z-a.z;
   const t=Math.max(0,Math.min(1,((q.x-a.x)*dx+(q.z-a.z)*dz)/(dx*dx+dz*dz)));
   nearest=Math.min(nearest,Math.hypot(q.x-a.x-t*dx,q.z-a.z-t*dz));
  }
  expect(distance(q)).toBe(nearest);
 }
 expect(distance({x:NaN,z:0})).toBe(Infinity);
 expect(humanoidCorridorDistance([path[0],path[0]])({x:0,z:0})).toBe(Infinity);
 expect(humanoidCorridorDistance([])({x:0,z:0})).toBe(Infinity);
});


it("rejects non-finite gait timestamps instead of returning fabricated joint samples",()=>{
 const plan=buildHumanoidRoute([{x:250,y:250},{x:295,y:250}]);if(!plan)throw Error("route");
 for(const time of [NaN,Infinity,-Infinity])expect(()=>sampleHumanoidRoute(plan,time)).toThrow(RangeError);
 expect(sampleHumanoidRoute(plan,-1)).toEqual(sampleHumanoidRoute(plan,0));
 expect(sampleHumanoidRoute(plan,plan.duration+1)).toEqual(sampleHumanoidRoute(plan,plan.duration));
});

it("settles arm pose independently of the preceding playback sample",()=>{
 const plan=buildHumanoidRoute([{x:250,y:250},{x:295,y:250}]);if(!plan)throw Error("route");
 const rig=createAndroid(),fresh=createAndroid();
 const moving=Array.from({length:Math.ceil(plan.duration/.03)},(_,i)=>i*.03).find(t=>{const p=sampleHumanoidRoute(plan,t);return Math.abs(p.lift[0]-p.lift[1])>.015;});
 expect(moving).toBeDefined();
 applyHumanoidRoute(rig,plan,moving!);
 applyHumanoidRoute(rig,plan,plan.duration);
 applyHumanoidRoute(fresh,plan,plan.duration);
 for(const side of ["l","r"])for(const joint of ["shoulder_pitch","elbow"]){
  const key=side+"_"+joint;
  expect(rig.joints.get(key)!.node.quaternion.angleTo(fresh.joints.get(key)!.node.quaternion)).toBeLessThan(1e-6);
 }
});
