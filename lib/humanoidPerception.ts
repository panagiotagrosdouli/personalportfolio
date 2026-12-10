import * as THREE from "three";
/** The visor looks along local +Z; a Three.js camera looks along local -Z.
 * The synthetic optical centre is just in front of the authored visor. */
export function mountHumanoidCamera(head:THREE.Object3D,camera:THREE.PerspectiveCamera){
  head.updateWorldMatrix(true,false);
  camera.position.copy(head.localToWorld(new THREE.Vector3(0,.166,.155)));
  head.getWorldQuaternion(camera.quaternion);
  camera.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),Math.PI));
  camera.updateMatrixWorld(true);
}
/** Attention tracks the virtual cinematic camera, not a human detector. */
export function virtualCameraAttention(root:THREE.Object3D,eye:THREE.Vector3){
  const local=root.worldToLocal(eye.clone());
  const yaw=Math.atan2(local.x,local.z),pitch=Math.atan2(local.y-1.696,Math.hypot(local.x,local.z));
  return {horizontal:THREE.MathUtils.clamp(yaw/.32,-1,1),vertical:THREE.MathUtils.clamp(pitch/.13,-1,1)};
}
export type HumanoidSensorFrame={rgba:Uint8Array;width:number;height:number;ranges:Float32Array;channels:number;maxRange:number;behavior:string;visitor?:string;depth?:Float32Array};
export const HUMANOID_SENSOR_EVENT="pg-humanoid-sensor";

/** Simulation-assisted visitor surrogate: the cinematic eye is a proxy, not
 * an RGB detector. A pinhole frustum and scene-ray occlusion gate the
 * observation before it is provided to a time-domain tracking filter. */
export function observeVirtualVisitor(camera:THREE.PerspectiveCamera,proxy:THREE.Vector3,occluded:(origin:THREE.Vector3,direction:THREE.Vector3,range:number)=>boolean,maxRange=8){
 const delta=proxy.clone().sub(camera.position),range=delta.length();
 if(!Number.isFinite(range)||range<camera.near||range>maxRange)return;
 const local=delta.clone().applyQuaternion(camera.quaternion.clone().invert());
 const halfHeight=Math.tan(THREE.MathUtils.degToRad(camera.fov)/2),depth=-local.z;
 if(depth<=0||Math.abs(local.y)>depth*halfHeight||Math.abs(local.x)>depth*halfHeight*camera.aspect)return;
 if(occluded(camera.position,delta.normalize(),range))return;
 return {position:proxy.clone(),range,bearing:Math.atan2(local.x,depth)};
}
export type VisitorObservation=NonNullable<ReturnType<typeof observeVirtualVisitor>>;
export class VirtualVisitorTracker{
 private filtered:THREE.Vector3|undefined;
 private lastTime=-Infinity;
 private lastSeen=-Infinity;
 range:number|undefined;
 update(time:number,observation:VisitorObservation|undefined){
  if(!Number.isFinite(time)||time<this.lastTime)return;
  if(observation&&(![observation.position.x,observation.position.y,observation.position.z,observation.range,observation.bearing].every(Number.isFinite)||observation.range<=0))observation=undefined;
  if(observation){
   const elapsed=Math.max(0,time-this.lastTime);
   if(!this.filtered||time-this.lastSeen>1.6)this.filtered=observation.position.clone();
   else this.filtered.lerp(observation.position,1-Math.exp(-elapsed/0.4));
   this.lastSeen=time;this.range=observation.range;
  }else if(time-this.lastSeen>1.6){this.filtered=undefined;this.range=undefined;}
  this.lastTime=time;
 }
 attention(root:THREE.Object3D,time:number){
  return this.filtered&&time-this.lastSeen<=1.6?virtualCameraAttention(root,this.filtered):{horizontal:.35*Math.sin(time*1.1),vertical:0};
 }
 get status(){return this.filtered?"proxy tracked":"searching / proxy not visible";}
}
