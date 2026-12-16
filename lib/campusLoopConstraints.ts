import {relativePose,type PoseGraphEdge} from "./slamGraph";
import {registerCampusScan,type CampusScanFrame} from "./campusScanMatching";
import {SCENE_SCALE,type Pose} from "./portfolioSlam";
const wrap=(a:number)=>Math.atan2(Math.sin(a),Math.cos(a));
const distance=(a:Pose,b:Pose)=>Math.hypot(a.x-b.x,a.y-b.y)*SCENE_SCALE;
export function loopResidual(poses:readonly Pose[],edge:PoseGraphEdge){
 const q=relativePose(poses[edge.from],poses[edge.to]);
 return Math.hypot((q.x-edge.measurement.x)*SCENE_SCALE,(q.y-edge.measurement.y)*SCENE_SCALE,.5*wrap(q.a-edge.measurement.a));
}
/** Only propose temporally separated revisits with an intervening excursion.
 * Pair selection uses estimated poses, never a floor plan or truth. */
export function indoorLoopCandidates(nodes:readonly CampusScanFrame[]){
 const pairs:{from:number;to:number;distance:number}[]=[];
 for(let to=2;to<nodes.length;to++)for(let from=0;from<to-1;from++){
  if(nodes[to].scan-nodes[from].scan<60)continue;
  const d=distance(nodes[from].pose,nodes[to].pose);if(d>1.5)continue;
  if(!nodes.slice(from+1,to).some(n=>distance(nodes[from].pose,n.pose)>1.5))continue;
  pairs.push({from,to,distance:d});
 }
 // Prefer the actual home pair when eligible; otherwise nearest revisits.
 pairs.sort((a,b)=>Number(b.from===0&&b.to===nodes.length-1)-Number(a.from===0&&a.to===nodes.length-1)||a.distance-b.distance||a.from-b.from||a.to-b.to);
 const selected:typeof pairs=[],degree=new Map<number,number>();
 for(const pair of pairs){
  if((degree.get(pair.from)??0)>=3||(degree.get(pair.to)??0)>=3)continue;
  if(selected.some(p=>Math.abs(p.from-pair.from)<=1&&Math.abs(p.to-pair.to)<=1))continue;
  selected.push(pair);for(const n of [pair.from,pair.to])degree.set(n,(degree.get(n)??0)+1);
  if(selected.length===24)break;
 }
 return selected;
}
/** Reciprocal measured registration; inverse constraints must agree.
 * This reduces some aliasing risks but cannot certify data association. */
export function reciprocalIndoorLoop(nodes:readonly CampusScanFrame[],from:number,to:number):PoseGraphEdge|undefined{
 const a=nodes[from],b=nodes[to];if(!a||!b||to<=from)return;
 const forward=registerCampusScan(b.pose,b.beams,a),reverse=registerCampusScan(a.pose,a.beams,b);
 if(!forward||!reverse)return;
 for(const f of [forward,reverse])if(f.overlap<.75||f.observability<.08||f.rmseM>.09)return;
 const q=relativePose(a.pose,forward.pose),r=relativePose(reverse.pose,b.pose);
 if(distance(q,r)>.04||Math.abs(wrap(q.a-r.a))>.035)return;
 const edge={from,to,measurement:{x:(q.x+r.x)/2,y:(q.y+r.y)/2,a:q.a+.5*wrap(r.a-q.a)},weight:6};
 const prior=relativePose(a.pose,b.pose),correction=distance(prior,edge.measurement);
 if(loopResidual(nodes.map(n=>n.pose),edge)<.005||correction>.25||Math.abs(wrap(prior.a-edge.measurement.a))>.08)return;
 return edge;
}
export function indoorLoopEvidence(initial:readonly Pose[],optimized:readonly Pose[],edges:readonly PoseGraphEdge[]){
 if(!edges.length)return;
 const before=edges.map(e=>loopResidual(initial,e)),after=edges.map(e=>loopResidual(optimized,e));
 const rms=(v:number[])=>Math.sqrt(v.reduce((n,x)=>n+x*x,0)/v.length),b=rms(before),a=rms(after);
 return {constraints:edges.length,beforeM:b,afterM:a,accepted:Number.isFinite(a)&&b>=.005&&a<=.75*b&&after.every((v,i)=>v<=before[i]+.015)};
}
