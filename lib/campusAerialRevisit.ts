import type {CampusMetricWorld} from "./campusMetricWorld";
import type {FlightVector} from "./dronePhysics";
import type {MetricPoint} from "./metricOccupancy";
const d=(a:MetricPoint,b:MetricPoint)=>Math.hypot(a.x-b.x,a.z-b.z);
const key=(x:number,y:number,z:number)=>Math.floor(x/2)+","+Math.floor(y/2)+","+Math.floor(z/2);
export type RevisitPlan={target:FlightVector;route:FlightVector[];missingSamples:number;estimatedSeconds:number;estimatedWh:number};
/** Use the public shell as a survey target, not a sensor-derived free map.
 * Estimated points determine which surface samples have weak observation
 * support. Additional legs stay at the prior roof clearance altitude,
 * descending only at a prior-exterior standoff. Collision enforcement and
 * the ordinary flight controller remain independent. */
export function planAerialRevisit(world:CampusMetricWorld,observed:Iterable<FlightVector>,home:FlightVector,visited:readonly MetricPoint[],remainingSeconds:number,remainingWh:number,meanPowerW:number):RevisitPlan|undefined{
 if(![home.x,home.y,home.z,remainingSeconds,remainingWh,meanPowerW].every(Number.isFinite)||home.y<world.height+3||remainingSeconds<=0||remainingWh<=0||meanPowerW<=0||visited.length>=4)return;
 const voxels=new Set<string>();
 for(const p of observed)if([p.x,p.y,p.z].every(Number.isFinite))voxels.add(key(p.x,p.y,p.z));
 if(!voxels.size)return;
 const seen=(p:FlightVector)=>{
  // Inspect a local neighbourhood rather than confusing a quantization
  // boundary with missing data. This is a coarse support heuristic.
  for(const x of [-.65,0,.65])for(const y of [-.65,0,.65])for(const z of [-.65,0,.65])if(voxels.has(key(p.x+x,p.y+y,p.z+z)))return true;
  return false;
 };
 const poly=world.outline,area=poly.reduce((n,a,i)=>{const b=poly[(i+1)%poly.length];return n+a.x*b.z-a.z*b.x;},0),orientation=Math.sign(area);
 let best:RevisitPlan|undefined,bestScore=-Infinity;
 for(let i=0;i<poly.length;i++){
  const a=poly[i],b=poly[(i+1)%poly.length],length=d(a,b);if(length<2)continue;
  const dx=(b.x-a.x)/length,dz=(b.z-a.z)/length;
  const n=Math.max(1,Math.ceil(length/8));
  for(let j=0;j<n;j++){
   const along=(j+.5)*length/n,p={x:a.x+dx*along,z:a.z+dz*along};
   const target={x:p.x+orientation*dz*8,y:5.8,z:p.z-orientation*dx*8};
   if(!world.groundClear(target,2)||visited.some(q=>d(q,target)<8))continue;
   let missing=0;for(const t of [-2,0,2])for(const y of [2,4.5,7]){
    const f=Math.max(0,Math.min(length,along+t));if(!seen({x:a.x+dx*f,y,z:a.z+dz*f}))missing++;
   }
   if(missing<3)continue;
   const estimatedSeconds=2*d(home,target)/2.8+42,estimatedWh=estimatedSeconds*Math.max(160,meanPowerW*1.25)/3600;
   if(estimatedSeconds+35>remainingSeconds||estimatedWh+3>remainingWh)continue;
   const score=missing/(1+.018*d(home,target));
   if(score>bestScore){bestScore=score;best={target,route:[{...target,y:home.y},target,{...target,y:home.y},{...home}],missingSamples:missing,estimatedSeconds,estimatedWh};}
  }
 }
 return best;
}
