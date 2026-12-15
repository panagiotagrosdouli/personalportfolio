import type {FlightVector} from "./dronePhysics";
const finite=(v:FlightVector)=>[v.x,v.y,v.z].every(Number.isFinite);
const distance=(a:FlightVector,b:FlightVector)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
const extrapolate=(p:FlightVector,v:FlightVector,t:number):FlightVector=>({x:p.x+v.x*t,y:p.y+v.y*t,z:p.z+v.z*t});
export const TRACK_HORIZON_SECONDS=2;
export type RangeCluster={center:FlightVector;radiusM:number;returns:number};
export type AerialTrack={id:number;position:FlightVector;velocity:FlightVector;radiusM:number;time:number;hits:number;misses:number;moving:boolean};
/** Single-link clusters of nearby range endpoints. These are geometric
 * hypotheses, not semantic detections, and can merge or split on occlusion. */
export function clusterRangeReturns(points:readonly FlightVector[]):RangeCluster[]{
 const samples=points.filter(finite).slice(0,120),used=new Set<number>(),out:RangeCluster[]=[];
 for(let i=0;i<samples.length;i++){
  if(used.has(i))continue;
  const group=[samples[i]];used.add(i);
  for(let j=0;j<group.length;j++)for(let k=0;k<samples.length;k++){
   if(!used.has(k)&&distance(group[j],samples[k])<=.85){used.add(k);group.push(samples[k]);}
  }
  if(group.length<2)continue;
  const center=group.reduce((p,q)=>({x:p.x+q.x/group.length,y:p.y+q.y/group.length,z:p.z+q.z/group.length}),{x:0,y:0,z:0});
  out.push({center,radiusM:Math.max(.35,...group.map(p=>distance(p,center))),returns:group.length});
 }
 return out.filter(c=>c.radiusM<=2).slice(0,24);
}
/** Bounded greedy nearest-predicted-position association and alpha-beta-like
 * velocity smoothing in the estimated world frame. No simulator object IDs. */
export class AerialObjectTracker{
 private tracks:AerialTrack[]=[];
 private nextId=1;
 private lastTime=-Infinity;
 clear(){this.tracks=[];this.lastTime=-Infinity;}
 update(clusters:readonly RangeCluster[],time:number){
  if(!Number.isFinite(time)||time<=this.lastTime)return this.snapshot();
  this.lastTime=time;
  const observations=clusters.filter(c=>finite(c.center)&&Number.isFinite(c.radiusM)&&c.radiusM>=.35&&c.radiusM<=2&&c.returns>=2).slice(0,24);
  this.tracks=this.tracks.filter(t=>time-t.time<=.8);
  const candidates:{track:number;observation:number;distance:number}[]=[];
  this.tracks.forEach((track,i)=>observations.forEach((obs,j)=>{
   const dt=time-track.time,d=distance(extrapolate(track.position,track.velocity,dt),obs.center);
   if(d<=.75+1.6*dt)candidates.push({track:i,observation:j,distance:d});
  }));
  candidates.sort((a,b)=>a.distance-b.distance||a.track-b.track||a.observation-b.observation);
  const matched=new Set<number>(),assigned=new Set<number>();
  for(const c of candidates){
   if(matched.has(c.track)||assigned.has(c.observation))continue;
   const t=this.tracks[c.track],o=observations[c.observation],dt=time-t.time;
   if(dt<=0)continue;
   const raw={x:(o.center.x-t.position.x)/dt,y:(o.center.y-t.position.y)/dt,z:(o.center.z-t.position.z)/dt};
   const speed=Math.hypot(raw.x,raw.y,raw.z),scale=Math.min(1,3/Math.max(.001,speed));
   const gain=t.hits===1?1:.45;
   const velocity={x:t.velocity.x*(1-gain)+raw.x*scale*gain,y:t.velocity.y*(1-gain)+raw.y*scale*gain,z:t.velocity.z*(1-gain)+raw.z*scale*gain};
   const hits=t.hits+1;
   this.tracks[c.track]={id:t.id,position:{...o.center},velocity,radiusM:Math.max(o.radiusM,.8*t.radiusM),time,hits,misses:0,moving:hits>=3&&Math.hypot(velocity.x,velocity.y,velocity.z)>.35};
   matched.add(c.track);assigned.add(c.observation);
  }
  this.tracks.forEach((t,i)=>{if(!matched.has(i))t.misses++;});
  observations.forEach((o,j)=>{
   if(assigned.has(j)||this.tracks.length>=32)return;
   this.tracks.push({id:this.nextId++,position:{...o.center},velocity:{x:0,y:0,z:0},radiusM:o.radiusM,time,hits:1,misses:0,moving:false});
  });
  return this.snapshot();
 }
 snapshot(){return this.tracks.map(t=>({...t,position:{...t.position},velocity:{...t.velocity}}));}
}
export type PredictedConflict={trackId:number;closestTime:number;separationM:number;envelopeM:number};
/** Constant-velocity relative-motion prediction. Use confirmed, recent
 * hypotheses only. The inflated envelope is heuristic, not a probability
 * or a certified separation guarantee. */
export function predictedConflict(tracks:readonly AerialTrack[],position:FlightVector,velocity:FlightVector,time:number,uncertaintyM:number):PredictedConflict|undefined{
 if(!finite(position)||!finite(velocity)||!Number.isFinite(time)||!Number.isFinite(uncertaintyM)||uncertaintyM<0||uncertaintyM>.65)return;
 let best:PredictedConflict|undefined;
 for(const t of tracks){
  const age=time-t.time;
  if(t.hits<3||!t.moving||!Number.isFinite(age)||age<0||age>.6||!finite(t.position)||!finite(t.velocity)||!Number.isFinite(t.radiusM)||t.radiusM<.35||t.radiusM>2)continue;
  const p=extrapolate(t.position,t.velocity,age),r={x:p.x-position.x,y:p.y-position.y,z:p.z-position.z};
  const v={x:t.velocity.x-velocity.x,y:t.velocity.y-velocity.y,z:t.velocity.z-velocity.z};
  const vv=v.x*v.x+v.y*v.y+v.z*v.z;
  const closestTime=vv>1e-8?Math.max(0,Math.min(TRACK_HORIZON_SECONDS,-(r.x*v.x+r.y*v.y+r.z*v.z)/vv)):0;
  const separationM=Math.hypot(r.x+v.x*closestTime,r.y+v.y*closestTime,r.z+v.z*closestTime);
  const envelopeM=1.2+t.radiusM+uncertaintyM+.25*(age+closestTime);
  if(separationM<=envelopeM&&(!best||closestTime<best.closestTime||closestTime===best.closestTime&&separationM<best.separationM))best={trackId:t.id,closestTime,separationM,envelopeM};
 }
 return best;
}
