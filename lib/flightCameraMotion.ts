import type {PerspectiveCamera,Quaternion,Vector3} from "three";
export const FLIGHT_CAMERA_LINEAR_SPEED=24;
export const FLIGHT_CAMERA_ANGULAR_SPEED=70*Math.PI/180;
/** Final camera governor. The previous eye must be clear. Limit the whole
 * proposed motion, including recovery, then sweep for collisions. The look
 * quaternion uses the actual accepted eye and a shortest-arc angular bound.
 * This is a cinematic camera constraint, not a physical UAV controller. */
export function boundFlightCamera(previousEye:Vector3,previousOrientation:Quaternion,proposal:Vector3,target:Vector3,camera:PerspectiveCamera,dt:number,clear:(p:Vector3)=>boolean,sample:Vector3){
 const elapsed=Number.isFinite(dt)?Math.max(0,Math.min(.2,dt)):0;
 const distance=previousEye.distanceTo(proposal);
 const travel=Math.min(distance,FLIGHT_CAMERA_LINEAR_SPEED*elapsed);
 camera.position.lerpVectors(previousEye,proposal,distance>0?travel/distance:0);
 // Keep the accepted endpoint separate from the caller's scratch sample.
 const end=camera.position.clone();
 const steps=Math.max(1,Math.ceil(travel/.12));
 for(let i=1;i<=steps;i++){
  sample.lerpVectors(previousEye,end,i/steps);
  if(!clear(sample)){camera.position.lerpVectors(previousEye,end,(i-1)/steps);break;}
 }
 camera.lookAt(target);
 const angle=previousOrientation.angleTo(camera.quaternion),limit=FLIGHT_CAMERA_ANGULAR_SPEED*elapsed;
 if(angle>limit)camera.quaternion.slerp(previousOrientation,1-limit/angle);
}
