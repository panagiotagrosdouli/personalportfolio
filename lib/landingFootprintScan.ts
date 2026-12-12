import type {FlightVector} from "./dronePhysics";
type Center={x:number;z:number};
const OFFSETS=[[0,0],[-.2,0],[.2,0],[0,-.2],[0,.2],[-.2,-.2],[-.2,.2],[.2,-.2],[.2,.2]] as const;
const MAX_CORRECTION=.85,MAX_EXTRA_ATTEMPTS=2;
/** Keep the original local fan. After a miss, correct the aim using the closest
 * actual return. Bound both steering displacement and retries. Every actual
 * return (including obstacles) is retained; never relabel or renew a cell. */
export function scanLandingFootprint(centers:readonly Center[],cast:(target:Center)=>FlightVector|undefined){
 const returns:FlightVector[]=[];
 let attempts=0,coveredCenters=0,correctionAttempts=0;
 for(const center of centers){
  if(![center.x,center.z].every(Number.isFinite))continue;
  let best:{aim:Center;point:FlightVector;error:number}|undefined;
  const sample=(aim:Center)=>{
   attempts++;
   const p=cast(aim);
   if(!p||![p.x,p.y,p.z].every(Number.isFinite))return false;
   returns.push(p);
   const dx=center.x-p.x,dz=center.z-p.z,error=Math.hypot(dx,dz);
   if(!best||error<best.error)best={aim,point:p,error};
   return Math.abs(dx)<.249&&Math.abs(dz)<.249;
  };
  let covered=false;
  for(const [dx,dz] of OFFSETS){
   if(sample({x:center.x+dx,z:center.z+dz})){covered=true;break;}
  }
  for(let retry=0;!covered&&best&&retry<MAX_EXTRA_ATTEMPTS;retry++){
   const prior:{aim:Center;point:FlightVector;error:number}=best;
   const dx=prior.aim.x-prior.point.x,dz=prior.aim.z-prior.point.z;
   const norm=Math.hypot(dx,dz);
   if(!Number.isFinite(norm)||norm===0)break;
   const scale=Math.min(1,MAX_CORRECTION/norm);
   const aim={x:center.x+dx*scale,z:center.z+dz*scale};
   if(Math.hypot(aim.x-prior.aim.x,aim.z-prior.aim.z)<1e-6)break;
   correctionAttempts++;
   covered=sample(aim);
   if(best===prior)break;
  }
  if(covered)coveredCenters++;
 }
 return {returns,attempts,coveredCenters,requestedCenters:centers.length,correctionAttempts};
}

/** Both periodic and pre-gate acquisition share one capture clock. The
 * pre-gate path may use a bounded additional opportunity for a stale patch.
 * No repeat at the same timestamp; wall time and rendered frames are irrelevant. */
export function landingScanDue(now:number,last:number,reason:"periodic"|"pre-gate"){
 if(!Number.isFinite(now)||now<0||last!==-Infinity&&!Number.isFinite(last)||now<=last)return false;
 return now-last>=(reason==="pre-gate"?.25:.5);
}
