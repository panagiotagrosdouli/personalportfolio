import type {MetricPoint} from "./metricOccupancy";
const WINDOW_S=45,SHORT_WINDOW_S=15,BOOTSTRAP_MPS=.30,MAX_PLANNING_MPS=.45,PROGRESS_MARGIN=.08,RETURN_RESERVE_S=90;
type Progress={start:number;end:number;distance:number};
const finite=(p:MetricPoint)=>Number.isFinite(p.x)&&Number.isFinite(p.z);
/** Rolling effective route-progress estimate. Includes stopped/replanning
 * time, discounts pose jitter, never reads the simulated true pose or
 * traction. This is a conservative planning heuristic, not a certified
 * return-time bound. An empty or slow window cannot justify unlimited
 * exploration. */
export class CampusMissionBudget{
 private last?:{time:number;position:MetricPoint};
 private intervals:Progress[]=[];
 reset(time:number,position:MetricPoint){
  this.intervals=[];this.last=Number.isFinite(time)&&finite(position)?{time,position:{...position}}:undefined;
 }
 observe(time:number,position:MetricPoint){
  if(!Number.isFinite(time)||!finite(position))return;
  if(!this.last){this.reset(time,position);return;}
  const dt=time-this.last.time;if(dt<1)return;
  // Do not infer motion across a long discontinuity or unbounded pose jump.
  const displacement=Math.hypot(position.x-this.last.position.x,position.z-this.last.position.z);
  const traveled=dt<=3&&displacement<=1.5*dt?Math.max(0,displacement-PROGRESS_MARGIN):0;
  this.intervals.push({start:this.last.time,end:time,distance:traveled});
  this.last={time,position:{...position}};
  this.intervals=this.intervals.filter(q=>q.end>time-WINDOW_S);
 }
 private average(window:number){
  const end=this.last?.time;if(end===undefined)return {seconds:0,rate:0};
  let seconds=0,distance=0;
  for(const p of this.intervals){
   const dt=p.end-p.start,overlap=Math.max(0,p.end-Math.max(p.start,end-window));
   seconds+=overlap;distance+=p.distance*overlap/dt;
  }
  return {seconds,rate:seconds?distance/seconds:0};
 }
 get rateMps(){
  const short=this.average(SHORT_WINDOW_S),long=this.average(WINDOW_S);
  if(short.seconds<SHORT_WINDOW_S-1)return BOOTSTRAP_MPS;
  return Math.min(MAX_PLANNING_MPS,.70*Math.min(short.rate,long.rate));
 }
 remainingTravelM(remainingSeconds:number){
  if(!Number.isFinite(remainingSeconds))return 0;
  return Math.max(0,remainingSeconds-RETURN_RESERVE_S)*this.rateMps;
 }
 estimatedReturnSeconds(pathM:number){
  if(!Number.isFinite(pathM)||pathM<0||this.rateMps<=0)return null;
  return RETURN_RESERVE_S+pathM/this.rateMps;
 }
}
/** Count actual filter outcomes, not submitted observations. Sustained
 * rejection of independent fixes indicates localization disagreement,
 * not permission to override either sensor or estimator. */
export class IndependentFixWatchdog{
 attempts=0;accepted=0;rejected=0;consecutiveRejected=0;
 record(accepted:boolean){
  this.attempts++;
  if(accepted){this.accepted++;this.consecutiveRejected=0;}
  else{this.rejected++;this.consecutiveRejected++;}
  return this.consecutiveRejected>=5;
 }
}
