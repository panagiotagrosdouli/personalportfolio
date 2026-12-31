import type {Object3D} from "three";
import {Quaternion,Vector3} from "three";

/** Display-only interpolation between the previous and current solver poses.
 * Sensors, acceptance and subsequent solver ticks retain the exact true pose.
 * A display frame trails the 60 Hz guidance solver by at most one tick. */
export class RenderPoseInterpolator {
 private readonly previousPosition=new Vector3();
 private readonly previousOrientation=new Quaternion();
 private readonly truePosition=new Vector3();
 private readonly trueOrientation=new Quaternion();
 private primed=false;
 private applied=false;
 capture(object:Object3D){this.previousPosition.copy(object.position);this.previousOrientation.copy(object.quaternion);this.primed=true;}
 reset(){this.primed=false;}
 apply(object:Object3D,alpha:number){
  if(!this.primed||this.applied||!Number.isFinite(alpha))return false;
  const t=Math.max(0,Math.min(1,alpha));
  this.truePosition.copy(object.position);this.trueOrientation.copy(object.quaternion);
  object.position.lerpVectors(this.previousPosition,this.truePosition,t);
  object.quaternion.slerpQuaternions(this.previousOrientation,this.trueOrientation,t);
  this.applied=true;
  return true;
 }
 restore(object:Object3D){
  if(!this.applied)return;
  object.position.copy(this.truePosition);object.quaternion.copy(this.trueOrientation);
  object.updateWorldMatrix(true,true);
  this.applied=false;
 }
}

/** The sensor transform is Ry(yaw) Rz(-roll) Rx(pitch). Three's default XYZ
 * would display a different orientation under simultaneous roll/pitch/yaw. */
export function applyAerialDisplayAttitude(object:Pick<Object3D,"rotation">,attitude:{roll:number;pitch:number;yaw:number}){
 object.rotation.set(attitude.pitch,attitude.yaw,-attitude.roll,"YZX");
}
/** Laboratory chassis faces local -Z; map heading 0 points along world +X.
 * Positive shaft travel rolls the displayed tire about local -X. */
export function applyGroundDisplayAttitude(chassis:Pick<Object3D,"rotation">,wheels:readonly Pick<Object3D,"rotation">[],heading:number,shaftAngles:readonly number[]){
 chassis.rotation.y=-Math.PI/2-heading;
 wheels.forEach((wheel,i)=>{wheel.rotation.x=-shaftAngles[i];});
}
