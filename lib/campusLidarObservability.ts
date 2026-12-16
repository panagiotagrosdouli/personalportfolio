import type {Beam} from "./portfolioSlam";
import {SCENE_SCALE} from "./portfolioSlam";
/** Range-only geometry diagnostic in the sensor frame. The eigenvalue ratio
 * describes the diversity of available translation normals, not the
 * correspondence Hessian, full SE(2) observability, or calibrated covariance.
 * No assumed campus geometry or true pose is used. */
export function lidarGeometry(beams:readonly Beam[]){
 const hits=beams.filter(b=>b.hit&&Number.isFinite(b.a)&&Number.isFinite(b.r)&&b.r>0).length;
 let xx=0,xy=0,yy=0,segments=0;
 for(let i=0;i<beams.length;i++){
  const a=beams[i],b=beams[(i+1)%beams.length];
  if(!a.hit||!b.hit||![a.a,a.r,b.a,b.r].every(Number.isFinite)||a.r<=0||b.r<=0)continue;
  const gap=Math.abs(Math.atan2(Math.sin(b.a-a.a),Math.cos(b.a-a.a)));
  if(gap>Math.PI/30)continue;
  const dx=(b.r*Math.cos(b.a)-a.r*Math.cos(a.a))*SCENE_SCALE,dy=(b.r*Math.sin(b.a)-a.r*Math.sin(a.a))*SCENE_SCALE,length=Math.hypot(dx,dy);
  // Same metric segment-length band as the campus registration adapter.
  if(length<.7*.035||length>24*.035)continue;
  const nx=-dy/length,ny=dx/length;
  xx+=nx*nx;xy+=nx*ny;yy+=ny*ny;segments++;
 }
 const diversity=segments?Math.max(0,(xx+yy-Math.hypot(xx-yy,2*xy))/(xx+yy)):null;
 return {hits,segments,diversity};
}
export class CampusLidarObservability{
 comparisons=0;insufficientReturns=0;weakReferenceGeometry=0;fitUnavailable=0;fitsAccepted=0;fitsRejected=0;
 lastGeometry:ReturnType<typeof lidarGeometry>|null=null;
 record(current:readonly Beam[],reference:readonly Beam[],result:"unavailable"|"accepted"|"rejected"){
  this.comparisons++;
  const geometry=lidarGeometry(reference),hits=current.filter(b=>b.hit).length;
  this.lastGeometry=geometry;
  if(result==="accepted")this.fitsAccepted++;
  else if(result==="rejected")this.fitsRejected++;
  else if(hits<24||geometry.segments<12)this.insufficientReturns++;
  else if(geometry.diversity===null||geometry.diversity<.06)this.weakReferenceGeometry++;
  else this.fitUnavailable++;
 }
 summary(){return {comparisons:this.comparisons,insufficientReturns:this.insufficientReturns,weakReferenceGeometry:this.weakReferenceGeometry,fitUnavailable:this.fitUnavailable,fitsAccepted:this.fitsAccepted,fitsRejected:this.fitsRejected,lastGeometry:this.lastGeometry};}
}
