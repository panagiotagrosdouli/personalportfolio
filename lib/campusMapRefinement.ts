import {MetricOccupancy,type MetricRay,type MetricPoint} from "./metricOccupancy";
import {mapToScene,SCENE_SCALE,type Pose,type Beam} from "./portfolioSlam";
import {optimizePoseGraph,relativePose,type PoseGraphEdge} from "./slamGraph";
import {registerCampusScan,type CampusScanFrame} from "./campusScanMatching";
import {indoorLoopCandidates,reciprocalIndoorLoop,indoorLoopEvidence} from "./campusLoopConstraints";
const MAX_FRAMES=8000,MAX_NODES=64;
const wrap=(a:number)=>Math.atan2(Math.sin(a),Math.cos(a));
type PackedFrame={pose:Pose;data:Float32Array;scan:number};
const unpack=(f:PackedFrame):Beam[]=>{const out:Beam[]=[];for(let i=0;i<f.data.length;i+=3)out.push({a:f.data[i],r:f.data[i+1],hit:f.data[i+2]===1});return out;};
const scanFrame=(f:PackedFrame):CampusScanFrame=>({pose:{...f.pose},scan:f.scan,beams:unpack(f)});
const poseDistance=(a:Pose,b:Pose)=>Math.hypot(a.x-b.x,a.y-b.y)*SCENE_SCALE;
function transformAfter(old:Pose,corrected:Pose,p:Pose):Pose{
 const q=relativePose(old,p),c=Math.cos(corrected.a),s=Math.sin(corrected.a);
 return {x:corrected.x+c*q.x-s*q.y,y:corrected.y+s*q.x+c*q.y,a:corrected.a+q.a};
}
/** A compact, bounded archive of the exact accepted static range scans.
 * No simulator truth or pre-filled public building map is retained here. */
export class CampusMapArchive{
 private frames:PackedFrame[]=[];
 private overflow=false;
 get count(){return this.frames.length;}
 get complete(){return !this.overflow;}
 multiLoopDiagnostics:{candidates:number;constraints:number;beforeM:number|null;afterM:number|null;accepted:boolean}|null=null;
 add(frame:CampusScanFrame){
  if(this.overflow)return false;
  if(this.frames.length>=MAX_FRAMES||!Number.isSafeInteger(frame.scan)||frame.scan!==(this.frames.at(-1)?.scan??0)+1||!Object.values(frame.pose).every(Number.isFinite)||!frame.beams.length||frame.beams.length>720||frame.beams.some(b=>!Number.isFinite(b.a)||!Number.isFinite(b.r)||b.r<=0||typeof b.hit!=="boolean")){this.overflow=true;return false;}
  const data=new Float32Array(frame.beams.length*3);
  for(let i=0;i<frame.beams.length;i++){const b=frame.beams[i];data.set([b.a,b.r,Number(b.hit)],i*3);}
  this.frames.push({pose:{...frame.pose},data,scan:frame.scan});return true;
 }
 /** Require a non-adjacent measured home registration and bounded residual.
  * The pose chain is approximate because online fused estimates are
  * correlated. Do not treat this correction as covariance calibration. */
 begin(map:MetricOccupancy){
  if(this.overflow||this.frames.length<60)return;
  const first=this.frames[0],last=this.frames[this.frames.length-1];
  if(map.revision!==last.scan||poseDistance(first.pose,last.pose)>1.5)return;
  const fit=registerCampusScan(last.pose,unpack(last),scanFrame(first));
  if(!fit||fit.overlap<.75||fit.observability<.08||fit.rmseM>.09)return;
  return this.refine(map,fit.pose);
 }
 /** Multi-constraint retrospective experiment. Keep the existing single
  * home-closure path unchanged. Graph nodes and pair attempts are bounded. */
 beginMulti(map:MetricOccupancy){
  if(this.overflow||this.frames.length<60||map.revision!==this.frames.at(-1)?.scan)return;
  const frames=this.frames,n=Math.min(MAX_NODES,frames.length),indices=Array.from({length:n},(_,i)=>Math.round(i*(frames.length-1)/(n-1)));
  const nodes=indices.map(i=>scanFrame(frames[i])),initial=nodes.map(f=>({...f.pose}));
  const candidates=indoorLoopCandidates(nodes),loops:PoseGraphEdge[]=[];
  for(const p of candidates){const edge=reciprocalIndoorLoop(nodes,p.from,p.to);if(edge)loops.push(edge);}
  this.multiLoopDiagnostics={candidates:candidates.length,constraints:loops.length,beforeM:null,afterM:null,accepted:false};
  if(loops.length<2)return;
  const edges:PoseGraphEdge[]=initial.slice(1).map((p,i)=>({from:i,to:i+1,measurement:relativePose(initial[i],p),weight:1}));
  const optimized=optimizePoseGraph(initial,[...edges,...loops]),e=indoorLoopEvidence(initial,optimized,loops);
  if(!e)return;
  this.multiLoopDiagnostics={candidates:candidates.length,constraints:loops.length,beforeM:e.beforeM,afterM:e.afterM,accepted:false};
  if(!e.accepted||optimized.some((p,i)=>!Object.values(p).every(Number.isFinite)||poseDistance(initial[i],p)>.35||Math.abs(wrap(p.a-initial[i].a))>.09))return;
  this.multiLoopDiagnostics.accepted=true;
  const corrected:Pose[]=[];let k=0;
  for(let i=0;i<frames.length;i++){
   while(k+1<indices.length-1&&i>indices[k+1])k++;
   const t=(i-indices[k])/Math.max(1,indices[k+1]-indices[k]),a=initial[k],b=initial[k+1],u=optimized[k],v=optimized[k+1],p=frames[i].pose;
   const da=wrap(u.a-a.a),db=wrap(v.a-b.a);
   corrected.push({x:p.x+(1-t)*(u.x-a.x)+t*(v.x-b.x),y:p.y+(1-t)*(u.y-a.y)+t*(v.y-b.y),a:p.a+da+t*wrap(db-da)});
  }
  return new CampusMapReplay(map,frames,corrected,e.beforeM,e.afterM);
 }
 /** Deterministic optimization entry for an already independently accepted
  * terminal registration. Production calls this only from begin(). */
 refine(map:MetricOccupancy,target:Pose){
  if(this.overflow||this.frames.length<2||map.revision!==this.frames.at(-1)?.scan||!Object.values(target).every(Number.isFinite))return;
  const frames=this.frames,last=frames[frames.length-1],before=poseDistance(last.pose,target)+.5*Math.abs(wrap(last.pose.a-target.a));
  if(before<.005||before>.25||Math.abs(wrap(last.pose.a-target.a))>.08)return;
  const n=Math.min(MAX_NODES,frames.length),indices=Array.from({length:n},(_,i)=>Math.round(i*(frames.length-1)/(n-1))),initial=indices.map(i=>({...frames[i].pose}));
  const edges:PoseGraphEdge[]=initial.slice(1).map((p,i)=>({from:i,to:i+1,measurement:relativePose(initial[i],p),weight:1}));
  edges.push({from:0,to:n-1,measurement:relativePose(initial[0],target),weight:12});
  const optimized=optimizePoseGraph(initial,edges),end=optimized[n-1],after=poseDistance(end,target)+.5*Math.abs(wrap(end.a-target.a));
  if(!Number.isFinite(after)||after>before*.75||optimized.some((p,i)=>!Object.values(p).every(Number.isFinite)||poseDistance(initial[i],p)>.35||Math.abs(wrap(p.a-initial[i].a))>.09))return;
  const corrected:Pose[]=[];let k=0;
  for(let i=0;i<frames.length;i++){
   while(k+1<indices.length-1&&i>indices[k+1])k++;
   const t=(i-indices[k])/Math.max(1,indices[k+1]-indices[k]),a=initial[k],b=initial[k+1],u=optimized[k],v=optimized[k+1],p=frames[i].pose;
   const da=wrap(u.a-a.a),db=wrap(v.a-b.a);
   corrected.push({x:p.x+(1-t)*(u.x-a.x)+t*(v.x-b.x),y:p.y+(1-t)*(u.y-a.y)+t*(v.y-b.y),a:p.a+da+t*wrap(db-da)});
  }
  return new CampusMapReplay(map,frames,corrected,before,after);
 }
}
export class CampusMapReplay{
 readonly result:MetricOccupancy;
 readonly correctedTrack:MetricPoint[]=[];
 processed=0;
 failed=false;
 private readonly sourceRevision:number;
 constructor(source:MetricOccupancy,private readonly frames:readonly PackedFrame[],private readonly corrected:readonly Pose[],readonly residualBeforeM:number,readonly residualAfterM:number){
  this.sourceRevision=source.revision;this.result=new MetricOccupancy(source.resolution,{...source.origin},source.maxTiles,source.clearanceGeometry);
 }
 get total(){return this.frames.length;}
 get done(){return this.failed||this.processed===this.total;}
 get sourceMapRevision(){return this.sourceRevision;}
 /** Rebuild in bounded batches; the old live map stays untouched until the
  * replay completes and the receiver checks its new observed-free home. */
 advance(maxScans=2){
  if(this.done)return;
  const limit=Math.min(this.total,this.processed+Math.max(1,Math.min(8,Math.floor(maxScans)||1)));
  while(this.processed<limit){
   const f=this.frames[this.processed],p=this.corrected[this.processed],origin=mapToScene(p.x,p.y),rays:MetricRay[]=[];
   for(let i=0;i<f.data.length;i+=3){const a=p.a+f.data[i],r=f.data[i+1]*SCENE_SCALE;rays.push({end:{x:origin.x+r*Math.cos(a),z:origin.z+r*Math.sin(a)},hit:f.data[i+2]===1});}
   if(!this.result.integrateScan(origin,rays,this.sourceRevision+this.processed+1)){this.failed=true;return;}
   this.correctedTrack.push(origin);this.processed++;
  }
 }
 correctedPose(current:Pose){const i=this.total-1;return transformAfter(this.frames[i].pose,this.corrected[i],current);}
}
