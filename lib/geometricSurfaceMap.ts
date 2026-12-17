/** Geometric surface labels from measured depth normals, not object recognition.
 * Height refers to the estimated local datum, not a measured ground plane.
 * Votes are descriptive support, not independent samples or probabilities. */
export type SurfaceLabel=0|1|2|3|4|5;
export const surfaceLabels=["unknown / ambiguous","near-datum horizontal","elevated horizontal","horizontal (height uncertain)","inclined","steep"] as const;
export const surfaceColors=[[145,153,163],[89,184,139],[97,164,231],[192,181,125],[232,178,78],[210,113,102]] as const;
export type SurfaceObservation={x:number;y:number;z:number;slopeDeg:number};
export function classifySurface(y:number,slopeDeg:number):SurfaceLabel{
 if(!Number.isFinite(y)||!Number.isFinite(slopeDeg)||slopeDeg<0||slopeDeg>90)return 0;
 if(slopeDeg<=12)return Math.abs(y)<=.25?1:y>=1.5?2:3;
 if(slopeDeg>=18&&slopeDeg<=55)return 4;
 if(slopeDeg>=65)return 5;
 return 0;
}
type Entry={x:number;y:number;z:number;votes:number[];first:number;last:number;maxPose2SigmaM:number};
export class GeometricSurfaceMap{
 private cells=new Map<string,Entry>();
 private lastTime=-Infinity;
 frames=0;rejectedFrames=0;capacityDrops=0;
 constructor(readonly resolution=.3,readonly capacity=12000){
  if(!Number.isFinite(resolution)||resolution<.05||resolution>2||!Number.isSafeInteger(capacity)||capacity<1||capacity>50000)throw RangeError("Invalid surface map configuration");
 }
 integrate(observations:readonly SurfaceObservation[],time:number,pose2SigmaM:number){
  if(!Number.isFinite(time)||time<0||time<=this.lastTime||!Number.isFinite(pose2SigmaM)||pose2SigmaM<0||pose2SigmaM>.65||observations.length>8192){this.rejectedFrames++;return 0;}
  this.lastTime=time;
  const frame=new Map<string,{x:number;y:number;z:number;label:SurfaceLabel}>();
  for(const p of observations){
   if(![p.x,p.y,p.z,p.slopeDeg].every(Number.isFinite)||Math.max(Math.abs(p.x),Math.abs(p.y),Math.abs(p.z))>512||p.slopeDeg<0||p.slopeDeg>90)continue;
   const x=Math.floor(p.x/this.resolution),y=Math.floor(p.y/this.resolution),z=Math.floor(p.z/this.resolution),id=[x,y,z].join(","),label=classifySurface(p.y,p.slopeDeg);
   const old=frame.get(id);
   if(old){if(old.label!==label)old.label=0;}else frame.set(id,{x,y,z,label});
  }
  let updated=0;
  for(const [id,p] of frame){
   let e=this.cells.get(id);
   if(!e){if(this.cells.size>=this.capacity){this.capacityDrops++;continue;}e={x:p.x,y:p.y,z:p.z,votes:[0,0,0,0,0,0],first:time,last:time,maxPose2SigmaM:pose2SigmaM};this.cells.set(id,e);}
   if(e.votes.reduce((a,b)=>a+b,0)>=1024)e.votes=e.votes.map(v=>Math.floor(v/2));
   e.votes[p.label]++;e.last=time;e.maxPose2SigmaM=Math.max(e.maxPose2SigmaM,pose2SigmaM);updated++;
  }
  if(updated)this.frames++;else this.rejectedFrames++;
  return updated;
 }
 clear(){this.cells.clear();this.lastTime=-Infinity;this.frames=0;this.rejectedFrames=0;this.capacityDrops=0;}
 snapshot(){
  const counts=[0,0,0,0,0,0],cells=[...this.cells.values()].map(e=>{
   const total=e.votes.reduce((a,b)=>a+b,0);
   let winner=1;for(let i=2;i<6;i++)if(e.votes[i]>e.votes[winner])winner=i;
   const support=total?e.votes[winner]/total:0;
   const label=(e.votes[winner]>=2&&support>=.75?winner:0) as SurfaceLabel;
   counts[label]++;
   return {x:(e.x+.5)*this.resolution,y:(e.y+.5)*this.resolution,z:(e.z+.5)*this.resolution,label,votes:[...e.votes],supportFraction:support,firstSeenS:e.first,lastSeenS:e.last,maxPose2SigmaM:e.maxPose2SigmaM};
  });
  return {schema:"pg-geometric-surface-map/1",scope:"Observed depth geometry only; height relative to assumed datum. No object identity, calibrated confidence, occupancy or navigation authorization.",frame:"estimated x-east y-up z-south, metres",resolutionM:this.resolution,frames:this.frames,rejectedFrames:this.rejectedFrames,capacityDrops:this.capacityDrops,labels:surfaceLabels,counts,cells};
 }
}
