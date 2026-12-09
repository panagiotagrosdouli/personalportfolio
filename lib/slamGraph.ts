import type {Pose,Beam} from "./portfolioSlam";
import {solveLinear} from "./slamRegistration";
export type Keyframe={pose:Pose;beams:Beam[];scan:number};
const wrap=(a:number)=>Math.atan2(Math.sin(a),Math.cos(a));
export function relativePose(a:Pose,b:Pose):Pose{
 const x=b.x-a.x,y=b.y-a.y,c=Math.cos(a.a),s=Math.sin(a.a);
 return {x:c*x+s*y,y:-s*x+c*y,a:wrap(b.a-a.a)};
}
export function relativeError(a:Pose,b:Pose,truthA:Pose,truthB:Pose){
 const p=relativePose(a,b),q=relativePose(truthA,truthB);
 return {translation:Math.hypot(p.x-q.x,p.y-q.y),rotation:Math.abs(wrap(p.a-q.a))};
}
// Conservative local scan-to-scan registration. No simulator truth or route index is used.
export function detectRevisit(frames:Keyframe[],pose:Pose,beams:Beam[],scan:number){
 let best:{index:number;pose:Pose;rmse:number;overlap:number}|undefined;
 const hits=beams.filter(b=>b.hit);
 if(hits.length<20)return;
 for(let k=0;k<frames.length;k++){
  const f=frames[k];if(scan-f.scan<60||Math.hypot(pose.x-f.pose.x,pose.y-f.pose.y)>30)continue;
  const points=f.beams.filter(b=>b.hit).map(b=>({x:f.pose.x+b.r*Math.cos(f.pose.a+b.a),y:f.pose.y+b.r*Math.sin(f.pose.a+b.a)}));
  if(points.length<20)continue;
  for(const da of [-.04,-.02,0,.02,.04])for(const dx of [-8,-4,0,4,8])for(const dy of [-8,-4,0,4,8]){
   const p={x:pose.x+dx,y:pose.y+dy,a:pose.a+da};let sum=0,n=0;
   for(const b of hits){
    const x=p.x+b.r*Math.cos(p.a+b.a),y=p.y+b.r*Math.sin(p.a+b.a);
    let d=Infinity;for(const q of points)d=Math.min(d,(x-q.x)**2+(y-q.y)**2);
    if(d<100){sum+=d;n++;}
   }
   const overlap=n/hits.length,rmse=Math.sqrt(sum/Math.max(1,n));
   if(overlap<.8||rmse>5)continue;
   if(!best||rmse+10*(1-overlap)<best.rmse+10*(1-best.overlap))best={index:k,pose:p,rmse,overlap};
  }
 }
 return best;
}
// Anchored chain correction for a single loop constraint. This is a linearized
// endpoint correction, not a general nonlinear SE(2) graph optimizer.
export function correctChain(poses:Pose[],anchor:number,target:Pose):Pose[]{
 if(anchor<0||anchor>=poses.length-1)return poses.map(p=>({...p}));
 const end=poses[poses.length-1],dx=target.x-end.x,dy=target.y-end.y,da=wrap(target.a-end.a);
 return poses.map((p,i)=>{const t=Math.max(0,(i-anchor)/(poses.length-1-anchor));return {x:p.x+t*dx,y:p.y+t*dy,a:p.a+t*da};});
}


export type PoseGraphEdge={from:number;to:number;measurement:Pose;weight:number};
/** Anchored nonlinear SE(2) least squares, with a robust Huber loss on
 * relative pose residuals. Translation and rotation are scaled separately. */
export function optimizePoseGraph(initial:Pose[],edges:PoseGraphEdge[]):Pose[]{
 const poses=initial.map(p=>({...p})),n=3*(poses.length-1);
 if(n<3||!edges.length||n>210)return poses;
 const scales=[1/3,1/3,1/.035];
 const cost=(p:Pose[])=>{
  let value=0;
  for(const e of edges){if(!p[e.from]||!p[e.to])continue;
   const q=relativePose(p[e.from],p[e.to]);
   const r=Math.hypot((q.x-e.measurement.x)*scales[0],(q.y-e.measurement.y)*scales[1],wrap(q.a-e.measurement.a)*scales[2]);
   value+=e.weight*(r<=3?.5*r*r:3*(r-1.5));
  }
  return value;
 };
 for(let iteration=0;iteration<8;iteration++){
  const h=Array.from({length:n},()=>new Array<number>(n).fill(0)),g=new Array<number>(n).fill(0);
  for(const e of edges){
   const a=poses[e.from],b=poses[e.to];if(!a||!b)continue;
   const q=relativePose(a,b),c=Math.cos(a.a),s=Math.sin(a.a);
   const r=[q.x-e.measurement.x,q.y-e.measurement.y,wrap(q.a-e.measurement.a)];
   const norm=Math.hypot(...r.map((v,i)=>v*scales[i])),robust=e.weight*Math.min(1,3/Math.max(1e-9,norm));
   const jac=[[-c,-s,q.y,c,s,0],[s,-c,-q.x,-s,c,0],[0,0,-1,0,0,1]];
   const ids=[3*(e.from-1),3*(e.from-1)+1,3*(e.from-1)+2,3*(e.to-1),3*(e.to-1)+1,3*(e.to-1)+2];
   for(let k=0;k<3;k++){
    const weight=robust*scales[k]**2;
    for(let i=0;i<6;i++)if(ids[i]>=0){
     g[ids[i]]+=weight*jac[k][i]*r[k];
     for(let j=0;j<6;j++)if(ids[j]>=0)h[ids[i]][ids[j]]+=weight*jac[k][i]*jac[k][j];
    }
   }
  }
  for(let i=0;i<n;i++)h[i][i]+=.001;
  const delta=solveLinear(h,g.map(v=>-v));if(!delta)break;
  const before=cost(poses);let accepted=false;
  for(const step of [1,.5,.25,.125]){
   const next=poses.map((p,i)=>i===0?{...p}:{x:p.x+step*delta[3*(i-1)],y:p.y+step*delta[3*(i-1)+1],a:p.a+step*delta[3*(i-1)+2]});
   if(cost(next)<=before+1e-9){poses.splice(0,poses.length,...next);accepted=true;break;}
  }
  if(!accepted||Math.hypot(...delta)<1e-4)break;
 }
 return poses;
}

export type ScanGraphConstraint={fromScan:number;toScan:number;measurement:Pose;weight:number};
/** Propagate corrections at graph nodes to every retained scan, rather than
 * discarding measurements between keyframes. The original poses are frozen
 * until all graph nodes have been optimized. */
export function applyGraphCorrection(history:Keyframe[],nodes:Keyframe[],optimized:Pose[]){
 if(nodes.length<2||nodes.length!==optimized.length)return;
 let index=0;
 for(const f of history){
  if(f.scan<nodes[0].scan)continue;
  while(index+1<nodes.length-1&&f.scan>nodes[index+1].scan)index++;
  const left=nodes[index],right=nodes[index+1],a=optimized[index],b=optimized[index+1];
  const t=Math.max(0,Math.min(1,(f.scan-left.scan)/Math.max(1,right.scan-left.scan)));
  const da=wrap(a.a-left.pose.a),db=wrap(b.a-right.pose.a);
  f.pose={x:f.pose.x+(1-t)*(a.x-left.pose.x)+t*(b.x-right.pose.x),y:f.pose.y+(1-t)*(a.y-left.pose.y)+t*(b.y-right.pose.y),a:f.pose.a+da+t*wrap(db-da)};
 }
}
