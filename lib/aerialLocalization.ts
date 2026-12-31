import type {FlightVector} from "./dronePhysics";
export type AerialAttitude={roll:number;pitch:number;yaw:number};
export type AerialTruth={position:FlightVector;velocity:FlightVector;roll:number;pitch:number;yaw:number};
export type AerialMeasurement={specificForce:FlightVector;gyro:AerialAttitude;attitude?:AerialAttitude;gnss?:FlightVector;barometer?:number};
const gravity=9.81,axes=["x","y","z"] as const;
const wrap=(a:number)=>Math.atan2(Math.sin(a),Math.cos(a));
const copy=(v:FlightVector)=>({...v});
const vector=(x=0,y=0,z=0)=>({x,y,z});
export function bodyToWorld(v:FlightVector,a:AerialAttitude):FlightVector{
 const cp=Math.cos(a.pitch),sp=Math.sin(a.pitch),cr=Math.cos(a.roll),sr=Math.sin(a.roll),cy=Math.cos(a.yaw),sy=Math.sin(a.yaw);
 const y=cp*v.y-sp*v.z,z=sp*v.y+cp*v.z,x=cr*v.x+sr*y,yy=-sr*v.x+cr*y;
 return vector(cy*x+sy*z,yy,-sy*x+cy*z);
}
export function worldToBody(v:FlightVector,a:AerialAttitude):FlightVector{
 const cp=Math.cos(a.pitch),sp=Math.sin(a.pitch),cr=Math.cos(a.roll),sr=Math.sin(a.roll),cy=Math.cos(a.yaw),sy=Math.sin(a.yaw);
 const x=cy*v.x-sy*v.z,z=sy*v.x+cy*v.z,xx=cr*x-sr*v.y,y=sr*x+cr*v.y;
 return vector(xx,cp*y+sp*z,-sp*y+cp*z);
}
export function createAerialSensors(initial:AerialTruth,seed=2026){
 return {rng:seed>>>0,previousVelocity:copy(initial.velocity),previousAttitude:{roll:initial.roll,pitch:initial.pitch,yaw:initial.yaw},time:0,lastGnss:-1,lastBarometer:-1,lastAttitude:-1};
}
export type AerialSensors=ReturnType<typeof createAerialSensors>;
function gaussian(s:AerialSensors){
 const u=()=>{s.rng=(Math.imul(s.rng,1664525)+1013904223)>>>0;return (s.rng+.5)/4294967296;};
 return Math.sqrt(-2*Math.log(u()))*Math.cos(2*Math.PI*u());
}
/** Simulated sensor boundary. Truth is used only to generate noisy measurements.
 * GNSS is local Cartesian and gyro measures Euler rates for this small-angle
 * model, not an actual navigation-grade IMU or geodetic receiver. */
export function sampleAerialSensors(s:AerialSensors,truth:AerialTruth,dt:number,gnssAvailable=true):AerialMeasurement{
 const h=Math.max(1e-6,dt);s.time+=h;
 const a={roll:truth.roll,pitch:truth.pitch,yaw:truth.yaw};
 const acceleration=vector(...axes.map(k=>(truth.velocity[k]-s.previousVelocity[k])/h) as [number,number,number]);
 acceleration.y+=gravity;
 const force=worldToBody(acceleration,a);
 const specificForce=vector(force.x+.012+.065*gaussian(s),force.y-.018+.065*gaussian(s),force.z+.01+.065*gaussian(s));
 const gyro={roll:wrap(a.roll-s.previousAttitude.roll)/h+.001+.004*gaussian(s),pitch:wrap(a.pitch-s.previousAttitude.pitch)/h-.001+.004*gaussian(s),yaw:wrap(a.yaw-s.previousAttitude.yaw)/h+.002+.004*gaussian(s)};
 s.previousVelocity=copy(truth.velocity);s.previousAttitude=a;
 const m:AerialMeasurement={specificForce,gyro};
 if(s.time-s.lastGnss>=.2-1e-6){s.lastGnss=s.time;const fix=vector(truth.position.x+.15*gaussian(s),truth.position.y+.27*gaussian(s),truth.position.z+.15*gaussian(s));if(gnssAvailable)m.gnss=fix;}
 if(s.time-s.lastBarometer>=.1-1e-6){s.lastBarometer=s.time;m.barometer=truth.position.y+.035+.055*gaussian(s);}
 if(s.time-s.lastAttitude>=.05-1e-6){s.lastAttitude=s.time;m.attitude={roll:a.roll+.004*gaussian(s),pitch:a.pitch+.004*gaussian(s),yaw:a.yaw+.008*gaussian(s)};}
 return m;
}
export function createAerialEstimator(initial:AerialTruth){
 return {position:copy(initial.position),velocity:copy(initial.velocity),attitude:{roll:initial.roll,pitch:initial.pitch,yaw:initial.yaw},covariance:axes.map(()=>[.04,0,.09]),samples:0,gnssUpdates:0,barometerUpdates:0,visualUpdates:0};
}
export type AerialEstimator=ReturnType<typeof createAerialEstimator>;
/** Three independent constant-acceleration Kalman blocks, coupled through
 * measured attitude. Only sensor observations enter the estimator. */
export function advanceAerialEstimator(s:AerialEstimator,m:AerialMeasurement,dt:number){
 if(!Number.isFinite(dt)||dt<=0||![m.specificForce.x,m.specificForce.y,m.specificForce.z,m.gyro.roll,m.gyro.pitch,m.gyro.yaw].every(Number.isFinite))return s;
 const h=Math.min(.2,dt);
 const attitude=m.attitude&&[m.attitude.roll,m.attitude.pitch,m.attitude.yaw].every(Number.isFinite)?m.attitude:undefined;
 const gnss=m.gnss&&[m.gnss.x,m.gnss.y,m.gnss.z].every(Number.isFinite)?m.gnss:undefined;
 const barometer=m.barometer!==undefined&&Number.isFinite(m.barometer)?m.barometer:undefined;
 for(const k of ["roll","pitch","yaw"] as const){
  s.attitude[k]=wrap(s.attitude[k]+m.gyro[k]*h);
  if(attitude)s.attitude[k]=wrap(s.attitude[k]+.2*wrap(attitude[k]-s.attitude[k]));
 }
 const a=bodyToWorld(m.specificForce,s.attitude);a.y-=gravity;
 for(let i=0;i<3;i++){
  const k=axes[i],[p,c,v]=s.covariance[i],q=.22**2;
  s.position[k]+=s.velocity[k]*h+.5*a[k]*h*h;s.velocity[k]+=a[k]*h;
  s.covariance[i]=[p+2*h*c+h*h*v+q*h**3/3,c+h*v+q*h*h/2,v+q*h];
  const observe=(z:number,r:number)=>{
   const [pp,pc,pv]=s.covariance[i],den=pp+r,kp=pp/den,kv=pc/den,e=z-s.position[k];
   s.position[k]+=kp*e;s.velocity[k]+=kv*e;
   s.covariance[i]=[Math.max(1e-8,(1-kp)*pp),(1-kp)*pc,Math.max(1e-8,pv-kv*pc)];
  };
  if(gnss)observe(gnss[k],k==="y"?.27**2:.15**2);
  if(k==="y"&&barometer!==undefined)observe(barometer,.055**2);
 }
 s.samples++;if(gnss)s.gnssUpdates++;if(barometer!==undefined)s.barometerUpdates++;
 return s;
}
export function estimatedReturn(s:AerialEstimator,localOrigin:FlightVector,localDirection:FlightVector,range:number){
 const offset=bodyToWorld(vector(localOrigin.x+range*localDirection.x,localOrigin.y+range*localDirection.y,localOrigin.z+range*localDirection.z),s.attitude);
 return vector(s.position.x+offset.x,s.position.y+offset.y,s.position.z+offset.z);
}

/** Conservative horizontal velocity observation. The innovation gate
 * rejects large scale/parallax errors and covariance remains positive. */
export function updateAerialVisualVelocity(s:AerialEstimator,velocity:{x:number;z:number},variance:number){
 if(!Number.isFinite(velocity.x+velocity.z+variance)||variance<=0)return false;
 const innovation=Math.hypot(velocity.x-s.velocity.x,velocity.z-s.velocity.z);
 if(innovation>Math.max(1.2,3*Math.sqrt(variance)))return false;
 for(const i of [0,2]){
  const k=i===0?"x":"z",[p,c,v]=s.covariance[i],den=v+variance,kp=c/den,kv=v/den,error=velocity[k]-s.velocity[k];
  s.position[k]+=kp*error;s.velocity[k]+=kv*error;
  s.covariance[i]=[Math.max(1e-8,p-kp*c),c*(1-kv),Math.max(1e-8,v*(1-kv))];
 }
 s.visualUpdates++;return true;
}

type TimedAerialState={time:number;state:AerialEstimator;measurement?:AerialMeasurement;dt:number};
export type AerialLagHistory={entries:TimedAerialState[];lastVisualTime:number};
const cloneAerialEstimator=(s:AerialEstimator):AerialEstimator=>({...s,position:{...s.position},velocity:{...s.velocity},attitude:{...s.attitude},covariance:s.covariance.map(row=>[...row])});
export function createAerialLagHistory(s:AerialEstimator,time:number):AerialLagHistory{
 return {entries:[{time,state:cloneAerialEstimator(s),dt:0}],lastVisualTime:-Infinity};
}
/** Record the already sampled sensor observation, not a resampled truth state.
 * Keep at most three simulated seconds and 512 entries. */
export function advanceAerialLagHistory(history:AerialLagHistory,s:AerialEstimator,m:AerialMeasurement,dt:number,time:number){
 // Reject duplicate or out-of-order time before touching the live filter.
 if(!Number.isFinite(time)||time<=history.entries[history.entries.length-1].time)return;
 // Own the capture-time observation: delayed replay must not see mutations
 // made by the producer after this call.
 const measurement:AerialMeasurement={
  specificForce:{...m.specificForce},gyro:{...m.gyro},
  attitude:m.attitude?{...m.attitude}:undefined,
  gnss:m.gnss?{...m.gnss}:undefined,barometer:m.barometer
 };
 const before=s.samples;
 advanceAerialEstimator(s,measurement,dt);
 // Invalid required sensor data or timestep did not advance the filter.
 if(s.samples===before)return;
 history.entries.push({time,state:cloneAerialEstimator(s),measurement,dt});
 while(history.entries.length>1&&(history.entries.length>512||time-history.entries[0].time>3))history.entries.shift();
}
/** The image-pair velocity is an interval average, approximated at the midpoint.
 * Correct the retained filter state nearest that time and replay the recorded
 * IMU/GNSS/barometer measurements. No delayed observation is applied directly
 * to the current velocity; no future or out-of-order correction is accepted.
 * This is fixed-lag replay of the reduced-order filter, not full VIO. */
export function fuseAerialIntervalVelocity(history:AerialLagHistory,s:AerialEstimator,velocity:{x:number;z:number},variance:number,start:number,end:number):"accepted"|"outside-history"|"innovation-rejected"|"invalid"{
 if(![start,end,velocity.x,velocity.z,variance].every(Number.isFinite)||end<=start||end-start>2||variance<=0)return "invalid";
 const midpoint=(start+end)/2,entries=history.entries,latest=entries[entries.length-1];
 if(start<entries[0].time||end>latest.time+1e-6||latest.time-end>1.2||midpoint<=history.lastVisualTime)return "outside-history";
 let index=0;
 for(let i=1;i<entries.length;i++)if(Math.abs(entries[i].time-midpoint)<Math.abs(entries[index].time-midpoint))index=i;
 if(Math.abs(entries[index].time-midpoint)>.1||entries[index].time<=history.lastVisualTime)return "outside-history";
 const corrected=cloneAerialEstimator(entries[index].state);
 // Model discrepancy for the interval average and timestamp quantization.
 // A floor of 0.5 m/s^2 is a declared conservative modeling assumption.
 const intervalVariance=variance+(.5*(end-start)/2)**2+(.5*Math.abs(entries[index].time-midpoint))**2;
 if(!updateAerialVisualVelocity(corrected,velocity,intervalVariance))return "innovation-rejected";
 entries[index].state=cloneAerialEstimator(corrected);
 for(let i=index+1;i<entries.length;i++){
  const entry=entries[i];
  if(entry.measurement)advanceAerialEstimator(corrected,entry.measurement,entry.dt);
  entry.state=cloneAerialEstimator(corrected);
 }
 Object.assign(s,corrected);
 history.lastVisualTime=entries[index].time;
 return "accepted";
}

/** Evaluation only: time-weighted errors against simulator truth. Neither
 * this accumulator nor its ground truth is an estimator measurement. */
export function createAerialEvaluation(){return {seconds:0,samples:0,baselinePositionSquared:0,fusedPositionSquared:0,baselineVelocitySquared:0,fusedVelocitySquared:0};}
export type AerialEvaluation=ReturnType<typeof createAerialEvaluation>;
export function recordAerialEvaluation(e:AerialEvaluation,baseline:AerialEstimator,fused:AerialEstimator,truth:AerialTruth,dt:number){
 const squared=(a:FlightVector,b:FlightVector)=> (a.x-b.x)**2+(a.y-b.y)**2+(a.z-b.z)**2;
 const errors=[squared(baseline.position,truth.position),squared(fused.position,truth.position),squared(baseline.velocity,truth.velocity),squared(fused.velocity,truth.velocity)];
 if(!Number.isFinite(dt)||dt<=0||!errors.every(Number.isFinite))return;
 e.seconds+=dt;e.samples++;e.baselinePositionSquared+=errors[0]*dt;e.fusedPositionSquared+=errors[1]*dt;e.baselineVelocitySquared+=errors[2]*dt;e.fusedVelocitySquared+=errors[3]*dt;
}
export function summarizeAerialEvaluation(e:AerialEvaluation){
 const rms=(v:number)=>e.seconds>0?Math.sqrt(v/e.seconds):null;
 return {seconds:e.seconds,samples:e.samples,baselinePositionRmseM:rms(e.baselinePositionSquared),fusedPositionRmseM:rms(e.fusedPositionSquared),baselineVelocityRmseMps:rms(e.baselineVelocitySquared),fusedVelocityRmseMps:rms(e.fusedVelocitySquared)};
}
