import * as THREE from "three";
export function clearView(eye:THREE.Vector3,target:THREE.Vector3,clear:(p:THREE.Vector3)=>boolean,sample=new THREE.Vector3()){
 const distance=eye.distanceTo(target);
 if(!Number.isFinite(distance)||distance>1000)return false;
 const steps=Math.max(1,Math.ceil(distance/.12));
 for(let k=0;k<=steps;k++)if(!clear(sample.lerpVectors(eye,target,k/steps)))return false;
 return true;
}
export function findSlamEye(out:THREE.Vector3,target:THREE.Vector3,preferred:THREE.Vector3,clear:(p:THREE.Vector3)=>boolean,sample=new THREE.Vector3()){
 if(clearView(preferred,target,clear,sample)){out.copy(preferred);return "requested";}
 const angle=Math.atan2(preferred.z-target.z,preferred.x-target.x);
 for(const offset of [0,Math.PI/4,-Math.PI/4,Math.PI/2,-Math.PI/2,Math.PI]){
  for(const [radius,height] of [[2.3,3.8],[1.2,3.2],[.6,2.4]]){
   out.set(target.x+Math.cos(angle+offset)*radius,target.y+height,target.z+Math.sin(angle+offset)*radius);
   if(clearView(out,target,clear,sample))return "clear-angle";
  }
 }
 for(const height of [3,5,8,12,16]){
  out.set(target.x,target.y+height,target.z+.01);
  if(clearView(out,target,clear,sample))return "overhead";
 }
 return "blocked";
}
