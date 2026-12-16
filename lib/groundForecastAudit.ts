import {forecastObserved,type Observation} from "./predictionStudy";
import {predictGroundPedestrian,predictExperimentalRecentCv,type PedestrianState} from "./groundPedestrian";
import type {Point} from "./trajectoryDemo";

const TIMES=Array.from({length:9},(_,i)=>i*.25);
const HORIZONS=[.25,.5,1,1.5,2] as const;
const MODELS=["uncertainty-cv","acceleration","recent-cv","recent-guarded"] as const;
type Model=typeof MODELS[number];
type Row={horizonSeconds:number;samples:number;sumErrorM:number;sumSquaredErrorM2:number;sumRadiusM:number;covered:number;radiusSamples:number};
function row(horizonSeconds:number):Row{return {horizonSeconds,samples:0,sumErrorM:0,sumSquaredErrorM2:0,sumRadiusM:0,covered:0,radiusSamples:0};}

/** Evaluation only. Actual future simulator positions are accepted only by
 * this diagnostic, never by the live predictor or control policy. Accuracy
 * comparisons share timestamps and use only already acquired observations.
 * No confidence interval is attributed to the uncalibrated alternatives. */
export class GroundForecastAudit {
 private rows=new Map<Model,Row[]>(MODELS.map(m=>[m,HORIZONS.map(row)]));
 private lastTime=-Infinity;
 private eligible=0;
 private compared=0;
 observe(state:PedestrianState|undefined,time:number,evaluationTruth:(t:number)=>Point){
  if(!state||!Number.isFinite(time)||time-this.lastTime<.25-1e-8)return;
  this.lastTime=time;this.eligible++;
  const history:Observation[]=state.history.map(p=>({...p,t:p.t-time}));
  const last=history.at(-1);
  if(!last||last.t>0||last.t<-.5||history.length<4||last.t-history[0].t<.75)return;
  const recent=history.filter(p=>p.t>=last.t-.75-1e-8);
  if(recent.length<3)return;
  const cv=predictGroundPedestrian(state,time),acc=forecastObserved(history,TIMES,"acceleration",.12),short=forecastObserved(recent,TIMES,"velocity",.12);
  const guarded=predictExperimentalRecentCv(state,time);
  if(!cv||!acc||!short||!guarded)return;
  const predictions=[cv,acc,short,guarded];
  if(predictions.some(f=>f.points.length!==TIMES.length||f.points.some(p=>!Number.isFinite(p.x)||!Number.isFinite(p.y))))return;
  if([cv,guarded].some(f=>f.radii.length!==TIMES.length||f.radii.some(r=>!Number.isFinite(r)||r<0)))return;
  const truth=HORIZONS.map(h=>evaluationTruth(time+h));
  if(truth.some(p=>!Number.isFinite(p.x)||!Number.isFinite(p.y)))return;
  this.compared++;
  MODELS.forEach((model,k)=>{
   const rows=this.rows.get(model)!;
   HORIZONS.forEach((h,j)=>{
    const i=Math.round(h/.25),p=predictions[k].points[i],q=truth[j],r=rows[j],e=Math.hypot(p.x-q.x,p.y-q.y);
    r.samples++;r.sumErrorM+=e;r.sumSquaredErrorM2+=e*e;
    if(model==="uncertainty-cv"||model==="recent-guarded"){const radius=predictions[k].radii[i];r.radiusSamples++;r.sumRadiusM+=radius;r.covered+=Number(e<=radius);}
   });
  });
 }
 result(){
  return {scope:"Paired observation-only forecasts; synthetic future truth for evaluation only; no calibration or controller authorization.",eligible:this.eligible,compared:this.compared,excluded:this.eligible-this.compared,models:MODELS.map(model=>({model,horizons:this.rows.get(model)!.map(r=>({seconds:r.horizonSeconds,samples:r.samples,meanErrorM:r.samples?r.sumErrorM/r.samples:null,rmseM:r.samples?Math.sqrt(r.sumSquaredErrorM2/r.samples):null,meanRadiusM:r.radiusSamples?r.sumRadiusM/r.radiusSamples:null,empiricalCoverage:r.radiusSamples?r.covered/r.radiusSamples:null}))}))};
 }
}
