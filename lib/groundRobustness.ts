/** Experimental ground-speed observation and conservative command policy.
 * All quantities are map units, seconds and radians. No true pose, friction
 * parameter or motor contact state enters the estimator/controller. */
export type MotionMonitor={rng:number;slip:number;speed:number;yawRate:number;missing:number;previousCommand:number;previousTurn:number;observations:number};
export function createMotionMonitor(seed:number):MotionMonitor{return {rng:(seed^0x7f4a7c15)>>>0,slip:0,speed:0,yawRate:0,missing:0,previousCommand:0,previousTurn:0,observations:0};}
const clamp=(v:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,v));
export const SPEED_SIGMA_UNITS=3; // 0.036 m/s at the illustrative 0.012 m/unit scale
export const SAFE_BRAKING_UNITS=80; // assumed minimum achievable braking; NOT a guarantee
/** Idealized independent scalar ground-speed sensor, not pixel optical flow.
 * Simulator truth is accepted only at this measurement boundary. */
export function simulateGroundSpeed(m:MotionMonitor,bodySpeed:number,dropout=.02){
 const random=()=>{m.rng=(Math.imul(m.rng,1664525)+1013904223)>>>0;return (m.rng+.5)/4294967296;};
 if(random()<dropout)return undefined;
 return bodySpeed+SPEED_SIGMA_UNITS*Math.sqrt(-2*Math.log(random()))*Math.cos(2*Math.PI*random());
}
/** Fuse wheel increments with independent speed observations. The residual
 * is a slip proxy (it also contains sensor noise), not an estimate of mu. */
export function observeGroundMotion(m:MotionMonitor,wheelDistance:number,groundSpeed:number|undefined,wheelTurn:number,gyroTurn:number,dt:number){
 const wheelSpeed=wheelDistance/dt;
 m.yawRate+=.35*(gyroTurn/dt-m.yawRate);
 if(groundSpeed===undefined||!Number.isFinite(groundSpeed)){
  m.missing++;return {distance:wheelDistance,translationSigma:.35+Math.abs(wheelDistance)*.5,angularSigma:.002+Math.abs(wheelTurn-gyroTurn)};
 }
 m.missing=0;m.observations++;
 const disagreement=Math.abs(wheelSpeed-groundSpeed);
 const slip=clamp((disagreement-2*SPEED_SIGMA_UNITS)/Math.max(20,Math.abs(wheelSpeed)),0,1);
 m.slip+=.12*(slip-m.slip);
 // The speed sensor is a separate measurement; disagreement raises wheel variance.
 const wheelSigma=2+Math.abs(wheelSpeed)*(.025+m.slip),vWheel=wheelSigma**2,vGround=SPEED_SIGMA_UNITS**2;
 const speed=(wheelSpeed*vGround+groundSpeed*vWheel)/(vWheel+vGround);
 m.speed=speed;
 return {distance:speed*dt,translationSigma:Math.hypot(.10,Math.sqrt(vWheel*vGround/(vWheel+vGround))*dt,.1*disagreement*dt),angularSigma:Math.hypot(.001,Math.abs(wheelTurn-gyroTurn))};
}
/** Reduce acceleration and turning demand without reading the simulator's mu.
 * A long measurement outage yields a stop. The stopping envelope still
 * needs sufficient observed ranges and actual available friction. */
export function boundedGroundCommand(m:MotionMonitor,speed:number,turn:number,dt:number){
 if(![speed,turn,dt,m.slip,m.previousCommand,m.yawRate].every(Number.isFinite)||dt<=0){m.previousCommand=0;m.previousTurn=0;return {speed:0,turn:0};}
 const cap=140*(1-.5*m.slip),target=m.missing>=12?0:clamp(speed,-cap,cap);
 const previous=m.previousCommand;
 // Braking requests are immediate; opposite-direction acceleration must
 // begin from zero, not bypass the acceleration limit at a sign change.
 const limited=target*previous<0?0:Math.abs(target)<Math.abs(previous)?target:clamp(target,previous-80*dt,previous+80*dt);
 m.previousCommand=limited;
 m.previousTurn=m.missing>=12?0:clamp(turn-.65*m.yawRate,-1.8,1.8);
 return {speed:limited,turn:m.previousTurn};
}
/** Commit the actual post-filter request, not the pre-filter target. A
 * clearance hold must not leave the acceleration limiter wound up. */
export function commitGroundCommand(m:MotionMonitor,speed:number,turn:number){
 m.previousCommand=Number.isFinite(speed)?speed:0;
 m.previousTurn=Number.isFinite(turn)?turn:0;
}
