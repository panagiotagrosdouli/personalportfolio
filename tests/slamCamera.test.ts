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

import {walls,route,mapToScene} from "../lib/portfolioSlam";
it("maintains a clear camera candidate along the synthetic courtyard route",()=>{
 const boxes=walls.map(([x,y,X,Y],i)=>{
  const a=mapToScene(x,y),b=mapToScene(X,Y),height=i===0?2.8:.48;
  return new THREE.Box3(new THREE.Vector3(Math.min(a.x,b.x),.04,Math.min(a.z,b.z)),new THREE.Vector3(Math.max(a.x,b.x),height+.04,Math.max(a.z,b.z))).expandByScalar(.26);
 });
 const clear=(p:THREE.Vector3)=>boxes.every(box=>!box.containsPoint(p));
 const eye=new THREE.Vector3();
 for(let i=1;i<route.length;i++)for(let k=0;k<=8;k++){
  const t=k/8,a=route[i-1],b=route[i],p=mapToScene(a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t);
  const target=new THREE.Vector3(p.x,.4,p.z);
  for(let n=0;n<8;n++){
   const angle=n*Math.PI/4,requested=new THREE.Vector3(p.x+3.2*Math.cos(angle)*Math.cos(.65),.7+3.2*Math.sin(.65),p.z+3.2*Math.sin(angle)*Math.cos(.65));
   expect(findSlamEye(eye,target,requested,clear)).not.toBe("blocked");
   expect(clearView(eye,target,clear)).toBe(true);
  }
 }
});
