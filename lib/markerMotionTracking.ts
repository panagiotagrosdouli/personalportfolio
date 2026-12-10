import type {FlightVector} from "./dronePhysics";
export type MarkerMeasurement={position:FlightVector;range:number;pixels:number;varianceM2:number};
export type MarkerMotionState="unseen"|"observed"|"coasting"|"lost";
export type MotionPrediction={horizonS:number;position:FlightVector;radius95M:number};
type AxisState={p:number;v:number;pp:number;pv:number;vv:number};
const AXES=["x","y","z"] as const;
const Q=.8**2,MAX_AGE=1.6,MAX_HORIZON=.8,CHI2_99_3D=11.345,MAX_SPEED=3;
const finite=(v:FlightVector)=>[v.x,v.y,v.z].every(Number.isFinite);
const clamp=(v:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,v));
function predictAxis(a:AxisState,dt:number):AxisState{
 return {p:a.p+a.v*dt,v:a.v,pp:a.pp+2*dt*a.pv+dt*dt*a.vv+Q*dt**3/3,pv:a.pv+dt*a.vv+Q*dt*dt/2,vv:a.vv+Q*dt};
}
function correctAxis(a:AxisState,z:number,r:number):AxisState{
 const innovation=z-a.p,den=a.pp+r,kp=a.pp/den,kv=a.pv/den;
 return {p:a.p+kp*innovation,v:a.v+kv*innovation,pp:Math.max(1e-8,a.pp-kp*a.pp),pv:(1-kp)*a.pv,vv:Math.max(1e-8,a.vv-kv*a.pv)};
}
export type MarkerTrackingReport={state:MarkerMotionState;ageS:number|null;observedFrames:number;rejectedFrames:number;reacquisitions:number;position:FlightVector|null;velocity:FlightVector|null;positionRadius95M:number|null;lastInnovationNis:number|null};
/** Three independent constant-velocity Kalman blocks for a *single known
 * synthetic marker*. Measurements must originate in the RGB-D detector.
 * No object transforms enter the filter, and no missing frame is treated as
 * a detection. Process and measurement variances are illustrative models. */
export class MarkerMotionTracker{
 private axes:AxisState[]|undefined;
 private lastTime=-Infinity;
 private lastSeen=-Infinity;
 private accepted=0;
 private rejected=0;
 private reacquired=0;
 private nis:number|null=null;
 private rangeValue:number|undefined;
 private everSeen=false;
 update(time:number,observation?:MarkerMeasurement){
  if(!Number.isFinite(time)||time<0||time<=this.lastTime)return false;
  const dt=Number.isFinite(this.lastTime)?time-this.lastTime:0;
  if(time-this.lastSeen>MAX_AGE){this.axes=undefined;this.rangeValue=undefined;}
  else if(this.axes)this.axes=this.axes.map(a=>predictAxis(a,dt));
  this.lastTime=time;
  if(!observation)return false;
  const {position,range,pixels,varianceM2}=observation;
  if(!finite(position)||!Number.isFinite(range)||range<=0||range>8||!Number.isInteger(pixels)||pixels<4||!Number.isFinite(varianceM2)||varianceM2<=0){this.rejected++;return false;}
  const r=clamp(varianceM2,.025**2,.5**2);
  if(!this.axes){
   if(this.everSeen)this.reacquired++;
   this.axes=AXES.map(k=>({p:position[k],v:0,pp:r,pv:0,vv:1.2**2}));
   this.nis=null;
  }else{
   this.nis=this.axes.reduce((n,a,i)=>n+(position[AXES[i]]-a.p)**2/(a.pp+r),0);
   if(this.nis>CHI2_99_3D){this.rejected++;return false;}
   const next=this.axes.map((a,i)=>correctAxis(a,position[AXES[i]],r));
   if(Math.hypot(...next.map(a=>a.v))>MAX_SPEED){this.rejected++;return false;}
   this.axes=next;
  }
  this.everSeen=true;this.lastSeen=time;this.rangeValue=range;this.accepted++;return true;
 }
 private at(time:number){
  if(!this.axes||!Number.isFinite(time)||time<this.lastTime||time-this.lastSeen>MAX_AGE)return;
  return this.axes.map(a=>predictAxis(a,time-this.lastTime));
 }
 get range(){return this.rangeValue;}
 report(time:number):MarkerTrackingReport{
  const a=this.at(time),age=Number.isFinite(this.lastSeen)?Math.max(0,time-this.lastSeen):null;
  const vector=(k:"p"|"v")=>a?{x:a[0][k],y:a[1][k],z:a[2][k]}:null;
  return {state:a?(age!==null&&age<=.1?"observed":"coasting"):this.everSeen?"lost":"unseen",ageS:age,observedFrames:this.accepted,rejectedFrames:this.rejected,reacquisitions:this.reacquired,position:vector("p"),velocity:vector("v"),positionRadius95M:a?Math.sqrt(7.815*Math.max(...a.map(v=>v.pp))):null,lastInnovationNis:this.nis};
 }
 predict(time:number,horizonS:number):MotionPrediction|undefined{
  const a=this.at(time);
  if(!a||!Number.isFinite(horizonS)||horizonS<0||horizonS>MAX_HORIZON||time-this.lastSeen+horizonS>MAX_AGE)return;
  const p=a.map(v=>predictAxis(v,horizonS));
  return {horizonS,position:{x:p[0].p,y:p[1].p,z:p[2].p},radius95M:Math.sqrt(7.815*Math.max(...p.map(v=>v.pp)))};
 }
 /** Conservative *observed target* personal-space gate for expressive motion.
  * A lost target cannot authorize greeting. Not a full-body collision sensor. */
 greetingAllowed(time:number,root:FlightVector,minDistanceM=.8){
  if(!finite(root)||!Number.isFinite(minDistanceM)||minDistanceM<=0)return false;
  const report=this.report(time),prediction=this.predict(time,.35);
  if(!report.position||report.ageS===null||report.ageS>1.2||!prediction)return false;
  const lower=Math.hypot(root.x-prediction.position.x,root.z-prediction.position.z)-prediction.radius95M;
  return lower>=minDistanceM;
 }
}
