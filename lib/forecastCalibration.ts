import {createGroundPedestrian,observeGroundPedestrian,predictGroundPedestrian,predictExperimentalRecentCv,pedestrianAt,type PedestrianForecast} from "./groundPedestrian";
import {forecastObserved,segmentClearance} from "./predictionStudy";
import type {Point} from "./trajectoryDemo";

export const CALIBRATION_HORIZONS=[.25,.5,1,1.5,2] as const;
export const CALIBRATION_MODELS=["nominal-cv","recent-guarded","acceleration"] as const;
export type CalibrationModel=typeof CALIBRATION_MODELS[number];
export const ALPHA=.1;
const DT=.25,SCALE=.012,CLEARANCE=.228+.25+.06;
const TIMES=Array.from({length:9},(_,i)=>i*DT);
export type CalibrationTrial={seed:number;robot:Point;truth:Point[];models:Partial<Record<CalibrationModel,PedestrianForecast>>};

function random(seed:number){
 let state=seed>>>0;
 return ()=>{state=(state+0x6d2b79f5)>>>0;let z=state;z=Math.imul(z^(z>>>15),z|1);z^=z+Math.imul(z^(z>>>7),z|61);return ((z^(z>>>14))>>>0)/4294967296;};
}
/** Offline, stationary robot, perfect pose and no occlusion. Time-warp only
 * the synthetic actor trajectory, never the observation timestamps. */
export function calibrationTrial(seed:number,speed=1):CalibrationTrial{
 if(!Number.isSafeInteger(seed)||!Number.isFinite(speed)||speed<=0)throw Error("Invalid trial");
 const rng=random(seed),now=3+500*rng(),pose={x:60+170*rng(),y:270+120*rng(),a:0};
 const state=createGroundPedestrian(seed);
 for(let i=10;i>=0;i--)observeGroundPedestrian(state,now-i*DT,pose,pose,SCALE,()=>true,false,speed);
 const nominal=predictGroundPedestrian(state,now),recent=predictExperimentalRecentCv(state,now);
 const acceleration=state.history.length>=4&&now-state.history.at(-1)!.t<=.5?forecastObserved(state.history.map(p=>({...p,t:p.t-now})),TIMES,"acceleration",.12):undefined;
 const models:CalibrationTrial["models"]={};
 if(nominal)models["nominal-cv"]=nominal;
 if(recent)models["recent-guarded"]=recent;
 if(nominal&&acceleration)models.acceleration={points:acceleration.points,radii:[...nominal.radii]};
 return {seed,robot:{x:pose.x*SCALE,y:pose.y*SCALE},truth:TIMES.map(t=>pedestrianAt((now+t)*speed,SCALE)),models};
}
/** Simultaneous sampled-path score; not continuous trajectory coverage. */
export function trajectoryScore(trial:CalibrationTrial,model:CalibrationModel,horizon:number){
 const f=trial.models[model],n=Math.round(horizon/DT);
 if(!f||n<1||n>=TIMES.length)return null;
 let score=0;
 for(let i=0;i<=n;i++){
  const radius=f.radii[i],p=f.points[i],q=trial.truth[i];
  if(!p||!q||!Number.isFinite(radius)||radius<=0)return null;
  const error=Math.hypot(p.x-q.x,p.y-q.y);
  if(!Number.isFinite(error))return null;
  score=Math.max(score,error/radius);
 }
 return score;
}
/** ADE/FDE over future samples only, excluding the observed t=0 position.
 * No radius calibration can change the centre trajectory errors. */
export function futureDisplacementErrors(trial:CalibrationTrial,model:CalibrationModel,horizon:number){
 const f=trial.models[model],n=Math.round(horizon/DT);
 if(!f||!CALIBRATION_HORIZONS.some(h=>h===horizon)||n<1||n>=TIMES.length)return null;
 let sum=0,final=0;
 for(let i=1;i<=n;i++){
  const p=f.points[i],q=trial.truth[i];
  if(!p||!q)return null;
  final=Math.hypot(p.x-q.x,p.y-q.y);
  if(!Number.isFinite(final))return null;
  sum+=final;
 }
 return {adeM:sum/n,fdeM:final};
}
/** Split conformal finite-sample quantile, conservative floor at one. */
export function conformalScale(scores:readonly number[],alpha=ALPHA){
 if(!scores.length||!scores.every(s=>Number.isFinite(s)&&s>=0)||!(alpha>0&&alpha<1))return null;
 const rank=Math.ceil((scores.length+1)*(1-alpha));
 if(rank>scores.length)return null;
 return Math.max(1,[...scores].sort((a,b)=>a-b)[rank-1]);
}
function stationaryMargin(trial:CalibrationTrial,path:readonly Point[],radii:readonly number[],n:number){
 let margin=Infinity;
 for(let i=1;i<=n;i++)margin=Math.min(margin,segmentClearance(trial.robot,trial.robot,path[i-1],path[i])-CLEARANCE-Math.max(radii[i-1],radii[i]));
 return margin;
}
/** Wilson interval is descriptive for independently generated test trials. */
export function wilson(success:number,n:number){
 if(!n)return null;
 const z=1.96,p=success/n,d=1+z*z/n,center=(p+z*z/(2*n))/d,half=z*Math.sqrt(p*(1-p)/n+z*z/(4*n*n))/d;
 return [Math.max(0,center-half),Math.min(1,center+half)] as const;
}
export function runCalibrationStudy(count=1000){
 if(!Number.isSafeInteger(count)||count<20||count>5000)throw Error("Invalid study size");
 const calibration=Array.from({length:count},(_,i)=>calibrationTrial(10001+i));
 const population=[1,1.3,1.6].map(speed=>({speed,trials:Array.from({length:count},(_,i)=>calibrationTrial(90001+i,speed))}));
 // Match forecast availability across all models within each population.
 // Evaluate centre errors independently of the fitted radius multiplier.
 const common=population.flatMap(({speed,trials})=>CALIBRATION_HORIZONS.flatMap(horizon=>{
  const matched=trials.filter(t=>CALIBRATION_MODELS.every(model=>trajectoryScore(t,model,horizon)!==null&&futureDisplacementErrors(t,model,horizon)!==null));
  return CALIBRATION_MODELS.map(model=>{
   const errors=matched.map(t=>futureDisplacementErrors(t,model,horizon)!);
   return {model,horizon,speed,total:count,commonUsable:matched.length,meanAdeM:errors.length?errors.reduce((n,e)=>n+e.adeM,0)/errors.length:null,meanFdeM:errors.length?errors.reduce((n,e)=>n+e.fdeM,0)/errors.length:null};
  });
 }));
 const rows=CALIBRATION_MODELS.flatMap(model=>CALIBRATION_HORIZONS.flatMap(horizon=>{
  const scores=calibration.map(t=>trajectoryScore(t,model,horizon)).filter((v):v is number=>v!==null);
  const fitted=conformalScale(scores);
  return population.flatMap(({speed,trials})=>[false,true].map(calibrated=>{
   const multiplier=calibrated?fitted:1,n=Math.round(horizon/DT);
   let usable=0,covered=0,certified=0,falseCertificate=0,truthClear=0,unnecessaryHold=0,sumRadius=0,sumError=0,sumAde=0;
   for(const t of trials){
    const score=trajectoryScore(t,model,horizon),f=t.models[model];
    const errors=futureDisplacementErrors(t,model,horizon);
    if(score===null||!f||!errors||multiplier===null)continue;
    usable++;covered+=Number(score<=multiplier);
    const clear=stationaryMargin(t,t.truth,TIMES.map(()=>0),n)>=0;
    const certificate=stationaryMargin(t,f.points,f.radii.map(r=>r*multiplier),n)>=0;
    truthClear+=Number(clear);certified+=Number(certificate);falseCertificate+=Number(certificate&&!clear);unnecessaryHold+=Number(!certificate&&clear);
    sumRadius+=f.radii[n]*multiplier;sumError+=errors.fdeM;sumAde+=errors.adeM;
   }
   return {model,horizon,speed,calibrated,multiplier,calibrationUsable:scores.length,total:count,usable,covered,coverage:usable?covered/usable:null,availableAndCoveredFraction:covered/count,coverage95: wilson(covered,usable),certified,falseCertificate,truthClear,unnecessaryHold,meanFinalRadiusM:usable?sumRadius/usable:null,meanFinalErrorM:usable?sumError/usable:null,meanAdeM:usable?sumAde/usable:null};
  }));
 }));
 return {schema:"pg-forecast-calibration/1",scope:"Offline stationary clearance diagnostic, not mobility or safety validation. No thesis-trained models.",alpha:ALPHA,calibrationSeeds:[10001,10000+count],testSeeds:[90001,90000+count],count,rows,commonForecastErrors:common};
}
export type CalibrationStudy=ReturnType<typeof runCalibrationStudy>;
