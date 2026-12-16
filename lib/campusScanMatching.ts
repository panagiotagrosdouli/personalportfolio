import {refinePointToLine} from "./slamRegistration";
import type {Pose,Beam} from "./portfolioSlam";
import {SCENE_SCALE} from "./portfolioSlam";
export type CampusScanFrame={pose:Pose;beams:Beam[];scan:number};
const REGISTRATION_UNIT_M=.035,scale=SCENE_SCALE/REGISTRATION_UNIT_M;
const poseScaled=(p:Pose,s:number)=>({x:p.x*s,y:p.y*s,a:p.a});
const beamScaled=(b:Beam)=>({...b,r:b.r*scale});
/** Reuse the robust point-to-line estimator at a campus sensor scale.
 * Compare only observed scan frames, not the public footprint or truth.
 * A poorly observed wall segment is allowed to yield no correction. */
export function registerCampusScan(prior:Pose,beams:Beam[],reference:CampusScanFrame){
 const fit=refinePointToLine(poseScaled(prior,scale),beams.map(beamScaled),poseScaled(reference.pose,scale),reference.beams.map(beamScaled));
 if(!fit||fit.overlap<.65||fit.observability<.06||fit.rmse*REGISTRATION_UNIT_M>.13)return;
 return {...fit,pose:poseScaled(fit.pose,1/scale),rmseM:fit.rmse*REGISTRATION_UNIT_M};
}
/** A bounded spatial keyframe store for non-adjacent scan registration.
 * These are local pose constraints, not retrospective global pose graph SLAM.
 * The launch anchor is retained, and old reference data never grows without bound. */
export class CampusScanReferences{
 private frames:CampusScanFrame[]=[];
 get count(){return this.frames.length;}
 add(frame:CampusScanFrame){
  if(!Number.isSafeInteger(frame.scan)||frame.scan<1||!Object.values(frame.pose).every(Number.isFinite)||frame.beams.length<12)return;
  const previous=this.frames.at(-1);
  if(previous&&(frame.scan<=previous.scan||Math.hypot(frame.pose.x-previous.pose.x,frame.pose.y-previous.pose.y)*SCENE_SCALE<1&&Math.abs(Math.atan2(Math.sin(frame.pose.a-previous.pose.a),Math.cos(frame.pose.a-previous.pose.a)))<.35))return;
  this.frames.push({pose:{...frame.pose},beams:frame.beams.map(b=>({...b})),scan:frame.scan});
  if(this.frames.length>512)this.frames.splice(1,1);
 }
 match(prior:Pose,beams:Beam[],scan:number){
  const candidates=this.frames.filter(f=>scan-f.scan>=30&&Math.hypot(prior.x-f.pose.x,prior.y-f.pose.y)*SCENE_SCALE<2.5)
   .sort((a,b)=>Math.hypot(a.pose.x-prior.x,a.pose.y-prior.y)-Math.hypot(b.pose.x-prior.x,b.pose.y-prior.y)).slice(0,3);
  let best:ReturnType<typeof registerCampusScan>&{referenceScan:number}|undefined;
  for(const f of candidates){const fit=registerCampusScan(prior,beams,f);
   if(fit&&(!best||fit.rmseM+.2*(1-fit.overlap)<best.rmseM+.2*(1-best.overlap)))best={...fit,referenceScan:f.scan};
  }
  return best;
 }
}
