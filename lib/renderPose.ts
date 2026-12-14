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
