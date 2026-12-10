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
export type HumanoidSensorFrame={rgba:Uint8Array;width:number;height:number;ranges:Float32Array;channels:number;maxRange:number;behavior:string};
export const HUMANOID_SENSOR_EVENT="pg-humanoid-sensor";
