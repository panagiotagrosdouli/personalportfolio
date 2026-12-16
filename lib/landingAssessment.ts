import {reconstructDownwardDepth} from "./depthReconstruction";
/** Local observed-height evidence, not an obstacle-free certificate.
 * Coordinates are the illustrative navigation frame, in metres. */
export type LandingCandidate={x:number;z:number;coverage:number;slopeDeg:number;reliefM:number;uncertaintyM:number;clearanceM:number;score:number};
export type LandingAssessment={status:"candidate";candidate:LandingCandidate;tested:number;scanTime:number}|{status:"hold";reason:"insufficient-observations"|"stale-observations"|"uncertainty"|"no-eligible-patch";tested:number;scanTime:number};
const CELL=.5,SIDE=25,HALF=(SIDE-1)*CELL/2;
/** Identical circular footprint and row-major iteration for every candidate.
 * Compute the geometric membership once, not once per candidate patch. */
function footprintOffsets(radius:number){
 const r=Math.ceil(radius/CELL),offsets:{dx:number;dy:number;index:number;x:number;z:number}[]=[];
 for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++)
  if(Math.hypot(dx,dy)*CELL<=radius)offsets.push({dx,dy,index:dy*SIDE+dx,x:dx*CELL,z:dy*CELL});
 return offsets;
}
export class LandingSurvey{
 private count=new Uint16Array(SIDE*SIDE);
 private sum=new Float64Array(SIDE*SIDE);
 private minimum=new Float32Array(SIDE*SIDE).fill(Infinity);
 private maximum=new Float32Array(SIDE*SIDE).fill(-Infinity);
 private lastDepthScanTime: number | undefined;
 private lastRangeScanTime: number | undefined;
 private observedAt=new Float64Array(SIDE*SIDE).fill(-Infinity);
 constructor(readonly origin:{x:number;z:number}){}
 observe(x:number,y:number,z:number,time?:number){
  if(![x,y,z,this.origin.x,this.origin.z].every(Number.isFinite))return false;
  const i=Math.round((x-this.origin.x+HALF)/CELL),j=Math.round((z-this.origin.z+HALF)/CELL);
  if(i<0||j<0||i>=SIDE||j>=SIDE)return false;
  const k=j*SIDE+i;
  if(time!==undefined){if(!Number.isFinite(time)||time<0||time<this.observedAt[k])return false;this.observedAt[k]=time;}
  if(this.count[k]<65535){this.count[k]++;this.sum[k]+=y;}
  this.minimum[k]=Math.min(this.minimum[k],y);this.maximum[k]=Math.max(this.maximum[k],y);
  return true;
 }
 /** North-aligned down camera; reconstruct using estimated translation only.
  * Axial depth is simulated geometry, not a calibrated range image. */
 observeDownDepth(depth:Float32Array,width:number,height:number,fovDeg:number,pose:{x:number;y:number;z:number},time:number){
  if(!Number.isInteger(width)||!Number.isInteger(height)||width<=0||height<=0||depth.length!==width*height)return;
  if(![fovDeg,pose.x,pose.y,pose.z,time].every(Number.isFinite)||fovDeg<=0||fovDeg>=180||time<0||
     (this.lastDepthScanTime!==undefined&&time<=this.lastDepthScanTime))return;
  let observed=false;
  reconstructDownwardDepth(depth,width,height,fovDeg,pose,p=>{if(this.observe(p.x,p.y,p.z,time))observed=true;},2);
  if(observed)this.lastDepthScanTime=time;
 }
 /** Targets are in the estimated map. Only reconstructed returns renew cells. */
 footprintCenters(target:{x:number;z:number},uncertaintyM:number){
  if(![target.x,target.z,uncertaintyM].every(Number.isFinite)||uncertaintyM<0||uncertaintyM>.65)return [];
  const radius=1.5+uncertaintyM+CELL/Math.sqrt(2);
  return footprintOffsets(radius).map(p=>({x:target.x+p.x,z:target.z+p.z}));
 }
 /** Diagnostic counts use the same cell centers and freshness rule as assessment. */
 footprintFreshness(target:{x:number;z:number},uncertaintyM:number,now:number,maxAge=4){
  const centers=this.footprintCenters(target,uncertaintyM);
  let fresh=0,stale=0,unknown=0,oldestAgeS:number|null=null;
  for(const p of centers){
   const i=Math.round((p.x-this.origin.x+HALF)/CELL),j=Math.round((p.z-this.origin.z+HALF)/CELL);
   if(i<0||j<0||i>=SIDE||j>=SIDE||!this.count[j*SIDE+i]){unknown++;continue;}
   const age=now-this.observedAt[j*SIDE+i];
   if(Number.isFinite(age))oldestAgeS=Math.max(oldestAgeS??0,age);
   if(Number.isFinite(age)&&age>=0&&age<=maxAge)fresh++;else stale++;
  }
  return {required:centers.length,fresh,stale,unknown,oldestAgeS};
 }
 observeRangeFrame(points:readonly {x:number;y:number;z:number}[],time:number){
  if(!Number.isFinite(time)||time<0||this.lastRangeScanTime!==undefined&&time<=this.lastRangeScanTime)return;
  let observed=false;for(const p of points)if(this.observe(p.x,p.y,p.z,time))observed=true;
  if(observed)this.lastRangeScanTime=time;
 }
 assess(uncertaintyM:number,freshness?:{now:number;maxAge:number},target?:{x:number;z:number}):LandingAssessment{
  const latest=Math.max(this.lastDepthScanTime??-Infinity,this.lastRangeScanTime??-Infinity),scanTime=Number.isFinite(latest)?latest:0;
  const hold=(reason:"insufficient-observations"|"stale-observations"|"uncertainty"|"no-eligible-patch",tested=0):LandingAssessment=>({status:"hold",reason,tested,scanTime});
  if(!Number.isFinite(uncertaintyM)||uncertaintyM<0||uncertaintyM>.65)return hold("uncertainty");
  if(target&&![target.x,target.z].every(Number.isFinite))return hold("no-eligible-patch");
  if(!this.count.some(n=>n>0))return hold("insufficient-observations");
  if(freshness){
   const {now,maxAge}=freshness;
   const age=now-scanTime;
   if(!Number.isFinite(latest)||!Number.isFinite(age)||!Number.isFinite(maxAge)||age<0||maxAge<0||age>maxAge)return hold("stale-observations");
  }
  const radius=1.5+uncertaintyM+CELL/Math.sqrt(2),offsets=footprintOffsets(radius);
  let best:LandingCandidate|undefined,tested=0,stale=false;
  for(let j=6;j<=18;j++)for(let i=6;i<=18;i++){
   const x=(i-12)*CELL,z=(j-12)*CELL;if(Math.hypot(x,z)>2.5||target&&Math.hypot(this.origin.x+x-target.x,this.origin.z+z-target.z)>1e-6)continue;tested++;
   let total=0,known=0,invalid=false,min=Infinity,max=-Infinity,sx=0,sz=0,sxx=0,szz=0,sy=0;
   for(const offset of offsets){
    total++;
    const k=j*SIDE+i+offset.index;
    if(!this.count[k]){invalid=true;continue;}
    if(freshness&&(freshness.now-this.observedAt[k]>freshness.maxAge||freshness.now<this.observedAt[k])){stale=true;invalid=true;continue;}
    const h=this.sum[k]/this.count[k];known++;
    if(Math.abs(h)>.22||this.maximum[k]-this.minimum[k]>.24||this.maximum[k]>.30){invalid=true;continue;}
    min=Math.min(min,h);max=Math.max(max,h);sx+=offset.x*h;sz+=offset.z*h;sxx+=offset.x**2;szz+=offset.z**2;sy+=h;
   }
   if(invalid||known!==total||!known||!sxx||!szz)continue;
   const slopeDeg=Math.atan(Math.hypot(sx/sxx,sz/szz))*180/Math.PI,reliefM=max-min;
   if(slopeDeg>7||reliefM>.24||Math.abs(sy/known)>.15)continue;
   const score=1-reliefM/.24-slopeDeg/7-.08*Math.hypot(x,z)-uncertaintyM;
   const candidate={x:this.origin.x+x,z:this.origin.z+z,coverage:known/total,slopeDeg,reliefM,uncertaintyM,clearanceM:radius-CELL/Math.sqrt(2),score};
   if(!best||score>best.score)best=candidate;
  }
  return best?{status:"candidate",candidate:best,tested,scanTime}:hold(stale?"stale-observations":"no-eligible-patch",tested);
 }
}

/** Existing mission speed budget, applied on both sides of the contact impulse. */
export const TOUCHDOWN_SPEED_LIMIT = .25;

/** Physical touchdown evidence before any presentation-only velocity reset. */
export function touchdownEligible(position:{x:number;y:number;z:number},velocity:{x:number;y:number;z:number},tilt:number,normalForce:number,target:{x:number;z:number},peakImpactSpeedMps:number|null){
 if(peakImpactSpeedMps===null||!Number.isFinite(peakImpactSpeedMps)||peakImpactSpeedMps<=0||peakImpactSpeedMps>TOUCHDOWN_SPEED_LIMIT)return false;
 return [position.x,position.y,position.z,velocity.x,velocity.y,velocity.z,tilt,normalForce,target.x,target.z].every(Number.isFinite)&&Math.abs(position.y-.18)<=.003&&Math.hypot(position.x-target.x,position.z-target.z)<=.10&&Math.hypot(velocity.x,velocity.y,velocity.z)<=TOUCHDOWN_SPEED_LIMIT&&Math.abs(tilt)<=7*Math.PI/180&&normalForce>0;
}

/** In the live survey a waypoint cannot end flight while motors are loaded.
 * A short loss of a single foot during load transfer restarts the support dwell. */
export function landingPhase(body:import("./dronePhysics").QuadrotorDynamicsState,target:{x:number;z:number}){
 const t=body.contactTelemetry;
 const tilt=Math.acos(Math.max(-1,Math.min(1,Math.cos(body.pitch)*Math.cos(body.roll))));
 if((t.peakImpactSpeedMps??0)>TOUCHDOWN_SPEED_LIMIT)return "rejected";
 if(!touchdownEligible(body.position,body.velocity,tilt,body.groundNormalForce,target,t.peakImpactSpeedMps))return "approach";
 return t.supportFeet===4&&Number.isFinite(t.supportSeconds)&& (t.supportSeconds??0)>=.2&&body.motors.length===4&&body.motors.every(m=>Number.isFinite(m.angularVelocity)&&m.angularVelocity>=0&&m.angularVelocity<1)?"settled":"unloading";
}
