import {forecastObserved,interpolatedClearance,segmentClearance,type Observation,type StudyPolicy} from "./predictionStudy";
import type {Pose,DriveCommand} from "./portfolioSlam";
import type {Point} from "./trajectoryDemo";
const SAMPLE=.25,HORIZON=2,MAX_AGE=1.25,MEASUREMENT_SIGMA=.12,ROBOT_RADIUS=.228,PERSON_RADIUS=.25,MAX_BRAKE=.96;
const norm=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.y-b.y);
const clamp=(x:number,l:number,h:number)=>Math.max(l,Math.min(h,x));
export type GroundPedestrianPolicy=StudyPolicy|"unprotected";
export type PedestrianForecast={points:Point[];radii:number[]};
export type PedestrianLimitReason="invalid-input"|"stale-nearby"|"no-stoppable-candidate"|"insufficient-clearance"|null;
export type PedestrianState={rng:number;history:Observation[];lastSample:number;observations:number;missed:number;limitedTicks:number;infeasibleTicks:number;blockedTicks:number;conflictTicks:number;minimumSeparationM:number|null;forecast?:PedestrianForecast;action:"unobserved"|"proceed"|"slow"|"hold"|"infeasible";lastMarginM:number|null;bestCandidateMarginM:number|null;limitReason:PedestrianLimitReason;forecastTicks:number;staleHoldTicks:number;clearanceRejectedTicks:number;unstoppableTicks:number;experimentalRecoveryTicks?:number;recedingClearanceTicks?:number};
export function createGroundPedestrian(seed:number):PedestrianState{return {rng:(seed^0x59ad32e1)>>>0,history:[],lastSample:-Infinity,observations:0,missed:0,limitedTicks:0,infeasibleTicks:0,blockedTicks:0,conflictTicks:0,minimumSeparationM:null,action:"unobserved",lastMarginM:null,bestCandidateMarginM:null,limitReason:null,forecastTicks:0,staleHoldTicks:0,clearanceRejectedTicks:0,unstoppableTicks:0};}
/** Simulator-only synthetic pedestrian follows a bounded lateral crossing in
 * the west walkway of the schematic courtyard. Metres in local map frame. */
export function pedestrianAt(time:number,scale:number):Point{
 return {x:(140+65*Math.sin(time*.72))*scale,y:(302+7*Math.sin(time*.37))*scale};
}
function random(s:PedestrianState){s.rng=(Math.imul(s.rng,1664525)+1013904223)>>>0;return(s.rng+.5)/4294967296;}
function noise(s:PedestrianState){return Math.sqrt(-2*Math.log(random(s)))*Math.cos(2*Math.PI*random(s));}
/** Independent simulated range/bearing target sensor, not camera detection.
 * Truth stays at the sensor boundary; reconstruct noisy local observations
 * using the robot's estimated pose. Static-map occlusion is checked only by
 * the sensor simulator. The dynamic actor is not inserted into static SLAM. */
export function observeGroundPedestrian(s:PedestrianState,time:number,truth:Pose,estimate:Pose,scale:number,visible:(bearing:number,rangeUnits:number)=>boolean,experimentalExtendedRange=false,highRate=false){
 if(time-s.lastSample<(highRate?.05:SAMPLE)-1e-8)return;
 s.lastSample=time;
 const p=pedestrianAt(time,scale),dx=p.x-truth.x*scale,dy=p.y-truth.y*scale,range=Math.hypot(dx,dy),bearing=Math.atan2(dy,dx)-truth.a;
 // Offline sensor-range ablation only; noise, occlusion and dropout stay unchanged.
 if(range>.12&&range<=(experimentalExtendedRange?4.5:2.7)&&visible(bearing,range/scale)&&random(s)>.08){
  const r=Math.max(.05,range+.035*noise(s)),a=estimate.a+bearing+.014*noise(s);
  s.history.push({t:time,x:estimate.x*scale+r*Math.cos(a),y:estimate.y*scale+r*Math.sin(a)});s.observations++;
 }else s.missed++;
 // Retain latest observation even after an outage to avoid treating stale
 // near-field information as a confirmed clear scene.
 while(s.history.length>1&&(s.history.length>12||time-s.history[0].t>2.5))s.history.shift();
}
function validObservationHistory(history:readonly Observation[],time:number){
 return Number.isFinite(time)&&history.every((p,i)=>Number.isFinite(p.x)&&Number.isFinite(p.y)&&Number.isFinite(p.t)&&p.t<=time&&(i===0||p.t>history[i-1].t));
}
export function predictGroundPedestrian(s:PedestrianState,time:number,policy:StudyPolicy="uncertainty-cv"):PedestrianForecast|undefined{
 if(!validObservationHistory(s.history,time))return;
 const last=s.history.at(-1),age=last?time-last.t:Infinity;if(!last||age<0||age>MAX_AGE)return;
 const times=Array.from({length:Math.round(HORIZON/SAMPLE)+1},(_,i)=>i*SAMPLE),history=s.history.map(p=>({...p,t:p.t-time}));
 const f=forecastObserved(history,times,policy,MEASUREMENT_SIGMA);
 if(f&&f.points.every(p=>Number.isFinite(p.x+p.y))&&f.radii.every(Number.isFinite))return f;
 // One valid position cannot determine velocity or acceleration. Use a
 // bounded-motion envelope instead of inventing a speed estimate.
 return {points:times.map(()=>({x:last.x,y:last.y})),radii:times.map(t=>.24+1.2*(age+t))};
}
/** Offline candidate: a shorter observation window changes the centre
 * prediction but must not reduce the original uncertainty radius. This is
 * an empirical comparator, not a calibrated envelope or safety guarantee. */
export function predictExperimentalRecentCv(s:PedestrianState,time:number):PedestrianForecast|undefined{
 const baseline=predictGroundPedestrian(s,time);
 if(!baseline)return;
 const last=s.history.at(-1)!;
 if(time-last.t>.5||s.history.length<4||last.t-s.history[0].t<.75)return baseline;
 const history=s.history.filter(p=>p.t>=last.t-.75-1e-8).map(p=>({...p,t:p.t-time}));
 if(history.length<3)return baseline;
 const times=Array.from({length:Math.round(HORIZON/SAMPLE)+1},(_,i)=>i*SAMPLE);
 const recent=forecastObserved(history,times,"uncertainty-cv",MEASUREMENT_SIGMA);
 if(!recent||recent.points.length!==baseline.points.length||recent.radii.length!==baseline.radii.length||recent.points.some(p=>!Number.isFinite(p.x)||!Number.isFinite(p.y))||recent.radii.some(r=>!Number.isFinite(r)||r<0))return baseline;
 return {points:recent.points,radii:recent.radii.map((r,i)=>Math.max(r,baseline.radii[i]))};
}
/** Acceleration-limited candidate including a complete modeled braking tail.
 * This is a conservative planar approximation, not a physical guarantee. */
function candidatePath(pose:Pose,currentSpeed:number,targetSpeed:number,turn:number,scale:number,activeSteps=1,steerThroughPulse=false){
 const result:Point[]=[{x:pose.x*scale,y:pose.y*scale}];let v=currentSpeed*scale,a=pose.a,lastMotionStep=0;
 for(let i=1;i<=HORIZON/SAMPLE;i++){
  const desired=i<=activeSteps?targetSpeed*scale:0,next=v+clamp(desired-v,-MAX_BRAKE*SAMPLE,MAX_BRAKE*SAMPLE),d=(v+next)*SAMPLE/2,da=(steerThroughPulse?i<=activeSteps:i===1)?clamp(turn,-2.5,2.5)*SAMPLE:0,prev=result.at(-1)!;
  result.push({x:prev.x+d*Math.cos(a+da/2),y:prev.y+d*Math.sin(a+da/2)});if(Math.abs(v)>1e-6||Math.abs(next)>1e-6||Math.abs(da)>1e-6)lastMotionStep=i;a+=da;v=next;
 }
 return {points:result,stopped:Math.abs(v)<1e-6,lastMotionStep};
}
/** Local stopping envelope over an assumed command/braking latency.
 * Use a disk instead of a nominal arc: every heading is covered by the
 * total translation bound, including during braking. Speed uncertainty
 * uses the illustrative two-sigma ground-speed sensor margin, not a hard
 * physical bound. The existing 0.96 m/s² assumed braking is unchanged. */
export function recedingStopEnvelope(currentSpeed:number,targetSpeed:number,scale:number){
 if(![currentSpeed,targetSpeed,scale].every(Number.isFinite)||scale<=0)return;
 const speed=Math.max(Math.abs(currentSpeed)+6,Math.abs(targetSpeed))*scale;
 const latency=.125+1/60;
 const stopSeconds=latency+speed/MAX_BRAKE;
 const travelM=speed*latency+speed*speed/(2*MAX_BRAKE);
 if(!Number.isFinite(stopSeconds)||!Number.isFinite(travelM)||stopSeconds>HORIZON)return;
 return {speedMps:speed,stopSeconds,travelM};
}
/** Original sampled forecast evaluated over the actual local stop horizon.
 * The maximum adjacent radius is retained, including in the clipped final
 * interval. The whole robot translation disk is checked against every
 * segment; no prediction radius is contracted. */
function localForecastMargin(origin:Point,f:PedestrianForecast,horizon:number,bodyMargin:number){
 let margin=Infinity;
 for(let i=1;i<f.points.length&&(i-1)*SAMPLE<horizon;i++){
  const a=f.points[i-1],b=f.points[i],u=Math.min(1,(horizon-(i-1)*SAMPLE)/SAMPLE);
  const end={x:a.x+u*(b.x-a.x),y:a.y+u*(b.y-a.y)};
  margin=Math.min(margin,segmentClearance(origin,origin,a,end)-bodyMargin-Math.max(f.radii[i-1],f.radii[i]));
 }
 return margin;
}
type RecoveryCheck=(command:DriveCommand,points:readonly Point[],radiusM:number)=>boolean;
export type ExperimentalRecoveryMode="reverse"|"arc"|"stopping-window"|"braking-relative"|"goal-relative"|"goal-relative-turn";
function forecastMargin(points:readonly Point[],forecast:PedestrianForecast,pose2SigmaM:number,through=points.length-1){
 let margin=Infinity;
 for(let i=1;i<=through;i++)margin=Math.min(margin,segmentClearance(points[i-1],points[i],forecast.points[i-1],forecast.points[i])-ROBOT_RADIUS-PERSON_RADIUS-pose2SigmaM-.06-Math.max(forecast.radii[i-1],forecast.radii[i]));
 return margin;
}
/** Diagnostic-only pointwise relative-risk criterion. A candidate may have
 * negative distant margins; it is NOT an absolutely safe trajectory.
 * Require every continuous segment to be no worse than braking in place,
 * a nonnegative immediate interval, and improvement of the worst margin. */
export function improvesBrakingMargin(candidate:readonly number[],braking:readonly number[]){
 if(!candidate.length||candidate.length!==braking.length||!candidate.every(Number.isFinite)||!braking.every(Number.isFinite))return false;
 return candidate[0]>=0&&candidate.every((m,i)=>m>=braking[i])&&Math.min(...candidate)>=Math.min(...braking)+.01;
}
function segmentMargins(points:readonly Point[],forecast:PedestrianForecast,pose2SigmaM:number,pad=0){
 return points.slice(1).map((p,i)=>segmentClearance(points[i],p,forecast.points[i],forecast.points[i+1])-ROBOT_RADIUS-PERSON_RADIUS-pose2SigmaM-.06-Math.max(forecast.radii[i],forecast.radii[i+1])-pad);
}
/** Offline ranking only, applied AFTER all relative-risk and static filters.
 * Rank the first command interval and the full modeled stop by progress
 * toward the estimated route target (all coordinates in metres).
 * Do not interpret the rank as a physical safety or reachability proof. */
export function recoveryGoalProgress(points:readonly Point[],goal:Point){
 if(points.length<2||![goal.x,goal.y].every(Number.isFinite)||points.some(p=>![p.x,p.y].every(Number.isFinite)))return -Infinity;
 const before=norm(points[0],goal);
 return .5*(before-norm(points[1],goal))+.5*(before-norm(points[points.length-1],goal));
}
export function limitForPedestrian(s:PedestrianState,time:number,pose:Pose,currentSpeed:number,command:DriveCommand,pose2SigmaM:number,scale:number,policy:StudyPolicy="uncertainty-cv",experimentalRecovery?:RecoveryCheck,recoveryMode:ExperimentalRecoveryMode="reverse",experimentalRecentCv=false,experimentalGoal?:Point,experimentalTurnRequested=false,recedingCheck?:RecoveryCheck):DriveCommand{
 const stop=()=>({speed:0,turn:0}),last=s.history.at(-1);
 s.forecast=undefined;s.lastMarginM=null;s.bestCandidateMarginM=null;s.limitReason=null;
 if(![time,pose.x,pose.y,pose.a,currentSpeed,command.speed,command.turn,pose2SigmaM,scale].every(Number.isFinite)||scale<=0||pose2SigmaM<0||!validObservationHistory(s.history,time)){s.action="infeasible";s.limitReason="invalid-input";s.infeasibleTicks++;return stop();}
 const forecast=experimentalRecentCv&&policy==="uncertainty-cv"?predictExperimentalRecentCv(s,time):predictGroundPedestrian(s,time,policy);s.forecast=forecast;
 // Offline-only rotation comparator. The circular planar model does not
 // increase its nominal radius when rotating, but wheel slip and stale
 // observations prevent claiming that actual rotation is risk-free.
 // No translation command; require near-rest measured speed, explicit
 // planner rotation and an observed full stopping footprint with extra pad.
 const rotation=():DriveCommand|undefined=>{
  if(recoveryMode!=="goal-relative-turn"||policy!=="uncertainty-cv"||!experimentalTurnRequested||!experimentalRecovery||command.speed!==0||Math.abs(command.turn)<=.05||Math.abs(currentSpeed)>2)return;
  const candidate={speed:0,turn:clamp(command.turn,-.8,.8)},path=candidatePath(pose,currentSpeed,0,candidate.turn,scale,1,true);
  if(!path.stopped||!experimentalRecovery(candidate,path.points,ROBOT_RADIUS+pose2SigmaM+.06+.04))return;
  // For a current forecast, do not introduce a negative immediate margin
  // even though the full stationary forecast may itself be infeasible.
  if(forecast&&!(forecastMargin(path.points,forecast,pose2SigmaM,1)-.04>=0))return;
  s.experimentalRecoveryTicks=(s.experimentalRecoveryTicks??0)+1;s.action="slow";return candidate;
 };
 if(!forecast){
  if(last&&norm({x:pose.x*scale,y:pose.y*scale},last)<3.2){s.action="hold";s.limitReason="stale-nearby";s.staleHoldTicks++;s.limitedTicks+=Number(Math.abs(command.speed)>1);return rotation()??stop();}
  s.action="unobserved";return command;
 }
 s.forecastTicks++;
 // Retain full-horizon baseline first. For a rejected nominal command,
 // verify a conservative translation disk over the modeled local stopping
 // interval, including 125 ms latency and one physics tick. The motion
 // filter is re-evaluated every tick, not once per forecast sample.
 const receding=():DriveCommand|undefined=>{
  if(!recedingCheck||policy!=="uncertainty-cv"||!last||s.history.length<3||time-last.t<0||time-last.t>SAMPLE+1e-8||Math.abs(command.speed)<=1&&Math.abs(command.turn)<=.05)return;
  const age=time-last.t,origin={x:pose.x*scale,y:pose.y*scale};
  for(const fraction of [1,.75,.5,.25]){
   const candidate={speed:command.speed*fraction,turn:clamp(command.turn,-1.2,1.2)};
   if(Math.abs(candidate.speed)<=1&&Math.abs(currentSpeed)>2)continue;
   const envelope=recedingStopEnvelope(currentSpeed,candidate.speed,scale);
   if(!envelope)continue;
   const pad=candidate.turn===0?0:.025;
   const staticRadius=ROBOT_RADIUS+pose2SigmaM+.06+pad+envelope.travelM;
   const bodyMargin=staticRadius+PERSON_RADIUS;
   const reachMargin=norm(origin,last)-bodyMargin-.24-1.2*(age+envelope.stopSeconds);
   const margin=Math.min(localForecastMargin(origin,forecast,envelope.stopSeconds,bodyMargin),reachMargin);
   if(!Number.isFinite(margin)||margin<0||!recedingCheck(candidate,[origin],staticRadius))continue;
   s.recedingClearanceTicks=(s.recedingClearanceTicks??0)+1;s.lastMarginM=margin;s.action="slow";s.limitedTicks+=Number(Math.abs(command.speed)>1&&fraction<1);return candidate;
  }
 };
 // Only decrease the requested translation; the global planner owns goals.
 // Use the identical forecast and candidate set across all comparison models.
 for(const fraction of [1,.75,.5,.25,0]){
  const candidate={speed:command.speed*fraction,turn:fraction===0?0:command.turn},path=candidatePath(pose,currentSpeed,candidate.speed,candidate.turn,scale);
  if(!path.stopped)continue;
  const margin=forecastMargin(path.points,forecast,pose2SigmaM);
  if(Number.isFinite(margin))s.bestCandidateMarginM=Math.max(s.bestCandidateMarginM??-Infinity,margin);
  if(!Number.isFinite(margin)||margin<0)continue;
  s.lastMarginM=margin;s.action=fraction===1?"proceed":fraction===0?"hold":"slow";s.limitedTicks+=Number(fraction<1&&Math.abs(command.speed)>1);return fraction===0?receding()??rotation()??candidate:candidate;
 }
 const local=receding();if(local)return local;
 const rotate=rotation();if(rotate)return rotate;
 // Diagnostic-only escape candidates, after the unchanged baseline rejects
 // every command including hold. Re-evaluated at each plant tick. Candidate
 // baseline and arc horizons remain 2 s. The separate offline windowed
 // comparator changes the evaluated interval, not radius or braking bounds.
 // Braking-relative compares risk against stopping; it can retain negative
 // distant margins and is not authorized for the live controller.
 if(experimentalRecovery&&policy==="uncertainty-cv"&&(Math.abs(command.speed)>1||Math.abs(command.turn)>.05)){
  let best:{command:DriveCommand;margin:number;rank:number}|undefined;
  const goalAware=recoveryMode==="goal-relative"||recoveryMode==="goal-relative-turn",windowed=recoveryMode==="stopping-window",relative=recoveryMode==="braking-relative"||goalAware,curved=recoveryMode!=="reverse";
  // A windowed trial requires an actual fresh observation. It uses the
  // original predicted radius AND a separate last-observation reach disc.
  // The illustrative 1.2 m/s actor bound is not a measured real-world bound.
  const age=last?time-last.t:Infinity;
  const reachable=(windowed||relative)&&last&&age>=0&&age<=SAMPLE&&s.history.length>=3?
   {points:forecast.points.map(()=>({x:last.x,y:last.y})),radii:forecast.points.map((_,i)=>.24+1.2*(age+i*SAMPLE))}:undefined;
  const brakingPath=relative?candidatePath(pose,currentSpeed,0,0,scale):undefined;
  const brakingMargins=brakingPath?.stopped?segmentMargins(brakingPath.points,forecast,pose2SigmaM):undefined;
  const speeds=curved?[-24,-36,-48,24,36,48]:[-24,-36,-48],turns=curved?[0,-1.2,1.2]:[0];
  for(const speed of speeds)for(const activeSteps of windowed||relative?[1,2,3,4]:[2,3,4])for(const turn of turns){
   const candidate={speed,turn},path=candidatePath(pose,currentSpeed,speed,turn,scale,activeSteps,curved);
   if(!path.stopped)continue;
   // Windowed alternatives must contain the complete modeled stop and
   // another sample interval. No permission is inferred beyond that window.
   const through=windowed?path.lastMotionStep+1:path.points.length-1;
   if(through>=path.points.length||windowed&&!reachable)continue;
   const arcPad=turn===0?0:.025;
   let margin:number;
   if(relative){
    if(!reachable||!brakingMargins)continue;
    const candidateMargins=segmentMargins(path.points,forecast,pose2SigmaM,arcPad);
    if(!improvesBrakingMargin(candidateMargins,brakingMargins))continue;
    // Independent observed-position reach envelope during the first
    // sample interval; later negative margins are deliberately retained
    // as relative-risk outcomes, never as safety certificates.
    if(!(forecastMargin(path.points,reachable,pose2SigmaM,1)-arcPad>=0))continue;
    margin=Math.min(...candidateMargins);
   }else{
    margin=Math.min(forecastMargin(path.points,forecast,pose2SigmaM,through),reachable?forecastMargin(path.points,reachable,pose2SigmaM,through):Infinity)-arcPad;
    if(!Number.isFinite(margin)||margin<0)continue;
   }
   if(!experimentalRecovery(candidate,path.points,ROBOT_RADIUS+pose2SigmaM+.06+arcPad))continue;
   // Only the explicit goal-aware offline arm changes selection order.
   // Goal is from the planner's estimated path, not simulator truth.
   // Missing/invalid goals cannot authorize new recovery motion.
   const rank=goalAware?(experimentalGoal?recoveryGoalProgress(path.points,experimentalGoal):-Infinity):margin;
   if(!Number.isFinite(rank))continue;
   if(!best||rank>best.rank||(goalAware&&rank===best.rank&&margin>best.margin))best={command:candidate,margin,rank};
  }
  if(best){s.experimentalRecoveryTicks=(s.experimentalRecoveryTicks??0)+1;s.lastMarginM=best.margin;s.action="slow";s.limitedTicks++;return best.command;}
 }
 s.action="infeasible";s.infeasibleTicks++;s.limitReason=s.bestCandidateMarginM===null?"no-stoppable-candidate":"insufficient-clearance";
 if(s.limitReason==="no-stoppable-candidate")s.unstoppableTicks++;else s.clearanceRejectedTicks++;
 s.limitedTicks+=Number(Math.abs(command.speed)>1);return stop();
}
/** Simulation truth is used only to model physical contact and evaluate
 * realized separation, never for predicted controls. */
export function pedestrianClearance(before:Pose,after:Pose,time:number,dt:number,scale:number){
 return interpolatedClearance([{x:before.x*scale,y:before.y*scale},{x:after.x*scale,y:after.y*scale}],[pedestrianAt(time,scale),pedestrianAt(time+dt,scale)]);
}
export function pedestrianContact(clearance:number){return clearance<=ROBOT_RADIUS+PERSON_RADIUS;}
export function recordPedestrianContact(s:PedestrianState,clearance:number,blocked:boolean){
 if(!Number.isFinite(clearance))return;
 s.minimumSeparationM=Math.min(s.minimumSeparationM??Infinity,clearance);s.conflictTicks+=Number(pedestrianContact(clearance));s.blockedTicks+=Number(blocked);
}
export function summarizeGroundPedestrian(s:PedestrianState){
 return {experimentalRecoveryTicks:s.experimentalRecoveryTicks??0,recedingClearanceTicks:s.recedingClearanceTicks??0,observations:s.observations,missed:s.missed,limitedTicks:s.limitedTicks,infeasibleTicks:s.infeasibleTicks,blockedTicks:s.blockedTicks,conflictTicks:s.conflictTicks,minimumSeparationM:s.minimumSeparationM,action:s.action,bestCandidateMarginM:s.bestCandidateMarginM,limitReason:s.limitReason,forecastTicks:s.forecastTicks,staleHoldTicks:s.staleHoldTicks,clearanceRejectedTicks:s.clearanceRejectedTicks,unstoppableTicks:s.unstoppableTicks};
}
