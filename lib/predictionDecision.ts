import {displacementErrors,type Point} from "./trajectoryDemo";
export type PredictionPolicy="position"|"velocity"|"inflated-velocity";
export const PREDICTION_POLICIES=["position","velocity","inflated-velocity"] as const;
/** Discrete illustrative collision checking in metres. Only observed history
 * enters the forecasts. Future reference is used exclusively for evaluation. */
export function comparePredictionDecisions(history:readonly Point[],times:readonly number[],truth:readonly Point[],dt:number,velocitySigma:number){
 if(history.length<2||times.length===0||times.length!==truth.length||!Number.isFinite(dt)||dt<=0||!Number.isFinite(velocitySigma)||velocitySigma<0||
  [...history,...truth].some(p=>!Number.isFinite(p.x)||!Number.isFinite(p.y))||times.some((t,i)=>!Number.isFinite(t)||t<=0||i>0&&t<=times[i-1]))throw new RangeError("Invalid experiment inputs");
 const origin=history[history.length-1],prev=history[history.length-2],vx=(origin.x-prev.x)/dt,vy=(origin.y-prev.y)/dt;
 const start={x:2.25,y:-1.5},radius=.6;
 const robot=times.map(t=>({x:start.x,y:start.y+t}));
 const distance=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.y-b.y);
 const nominalTruthClearance=Math.min(...truth.map((p,i)=>distance(p,robot[i])));
 const rows=PREDICTION_POLICIES.map(policy=>{
  const forecast=times.map(t=>policy==="position"?{...origin}:{x:origin.x+vx*t,y:origin.y+vy*t});
  const margins=forecast.map((p,i)=>distance(p,robot[i])-radius-(policy==="inflated-velocity"?2*velocitySigma*times[i]:0));
  const minimumMargin=Math.min(...margins),decision=minimumMargin<=0?"hold":"proceed";
  const executedClearance=Math.min(...truth.map((p,i)=>distance(p,decision==="hold"?start:robot[i])));
  return {policy,decision,minimumMargin,executedClearance,referenceConflict:nominalTruthClearance<=radius,executedConflict:executedClearance<=radius,...displacementErrors(forecast,truth)};
 });
 return {rows,radius,nominalTruthClearance,robot,start};
}
