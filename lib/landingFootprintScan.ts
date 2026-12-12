import type {FlightVector} from "./dronePhysics";
type Center={x:number;z:number};
const OFFSETS=[[0,0],[-.2,0],[.2,0],[0,-.2],[0,.2],[-.2,-.2],[-.2,.2],[.2,-.2],[.2,.2]] as const;
/** Actively sample the selected footprint. At grazing incidence a small
 * vertical estimation/range error can displace a return outside its intended
 * 0.5 m cell. Retry nearby aim points, recording every actual reconstructed
 * return (including obstacles and misses of the intended cell). No relabeling,
 * height projection, timestamp renewal without a return or synthetic filling. */
export function scanLandingFootprint(centers:readonly Center[],cast:(target:Center)=>FlightVector|undefined){
 const returns:FlightVector[]=[];
 let attempts=0,coveredCenters=0;
 for(const center of centers){
  if(![center.x,center.z].every(Number.isFinite))continue;
  for(const [dx,dz] of OFFSETS){
   attempts++;
   const p=cast({x:center.x+dx,z:center.z+dz});
   if(!p||![p.x,p.y,p.z].every(Number.isFinite))continue;
   returns.push(p);
   if(Math.abs(p.x-center.x)<.249&&Math.abs(p.z-center.z)<.249){coveredCenters++;break;}
  }
 }
 return {returns,attempts,coveredCenters,requestedCenters:centers.length};
}
