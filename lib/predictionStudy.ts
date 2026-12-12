import {factorLinear} from "./slamRegistration";
import type {Point} from "./trajectoryDemo";
export const STUDY_SCENARIOS=["straight","turn","brake","accelerate","occlusion","crossing","multiple","noisy"] as const;
export type StudyScenario=typeof STUDY_SCENARIOS[number];
export const STUDY_POLICIES=["position","velocity","acceleration","uncertainty-cv"] as const;
export type StudyPolicy=typeof STUDY_POLICIES[number];
export type Observation=Point&{t:number};
export const STUDY_SEEDS=Array.from({length:20},(_,i)=>4101+i);
const TIMES=Array.from({length:13},(_,i)=>i*.25),RADIUS=.6;
function randomStream(seed:number){let x=seed>>>0;return ()=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return (x+.5)/4294967296;};}
function normal(random:()=>number){return Math.sqrt(-2*Math.log(random()))*Math.cos(2*Math.PI*random());}
const distance=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.y-b.y);
export function createStudyCase(scenario:StudyScenario,seed:number,duration=3){
 const times=duration===3?TIMES:Array.from({length:Math.round(duration/.25)+1},(_,i)=>i*.25);
 const random=randomStream(seed),sigma=scenario==="noisy"?.25:.05;
 const offset=(random()-.5)*.8,speed=1.2+.6*random();
 const reference=(t:number,agent:number):Point=>{
  if(agent===1)return {x:3.0-.65*t,y:1.6-.9*t};
  if(scenario==="turn"&&t>0)return {x:offset+2*speed*Math.sin(t/2),y:2*speed*(1-Math.cos(t/2))};
  if(scenario==="brake"&&t>0){const u=Math.min(t,2);return {x:offset+speed*(u-u*u/4),y:0};}
  if(scenario==="accelerate")return {x:offset+speed*t+.18*t*t,y:0};
  if(scenario==="crossing")return {x:offset+speed*t,y:.35};
  return {x:offset+speed*t,y:0};
 };
 const agents=scenario==="multiple"?2:1,history:Observation[][]=[],truth:Point[][]=[];
 for(let a=0;a<agents;a++){
  const h:Observation[]=[];
  for(let i=0;i<9;i++){
   const t=(i-8)*.25;
   if(scenario==="occlusion"&&i>=6||scenario==="noisy"&&i>0&&i<8&&random()<.25)continue;
   const p=reference(t,a);h.push({t,x:p.x+sigma*normal(random),y:p.y+sigma*normal(random)});
  }
  history.push(h);truth.push(times.map(t=>reference(t,a)));
 }
 return {history,truth,times:[...times],sigma};
}
/** Least squares with actual timestamps. Neither future positions nor simulator
 * scenario labels enter the forecast. Returns undefined for singular history. */
export function forecastObserved(history:readonly Observation[],times:readonly number[],policy:StudyPolicy,sigma:number){
 if(!history.length||!Number.isFinite(sigma)||sigma<0||history.some((p,i)=>![p.x,p.y,p.t].every(Number.isFinite)||p.t>0||i>0&&p.t<=history[i-1].t)||times.some((t,i)=>!Number.isFinite(t)||t<0||i>0&&t<=times[i-1]))return;
 const degree=policy==="position"?0:policy==="acceleration"?2:1,n=degree+1;
 if(history.length<n)return;
 if(degree===0){const p=history[history.length-1];return {points:times.map(()=>({x:p.x,y:p.y})),radii:times.map(()=>0)};}
 const basis=(t:number)=>Array.from({length:n},(_,i)=>t**i);
 const h=Array.from({length:n},()=>new Array<number>(n).fill(0)),bx=new Array<number>(n).fill(0),by=new Array<number>(n).fill(0);
 for(const p of history){const b=basis(p.t);for(let i=0;i<n;i++){bx[i]+=b[i]*p.x;by[i]+=b[i]*p.y;for(let j=0;j<n;j++)h[i][j]+=b[i]*b[j];}}
 const solve=factorLinear(h);if(!solve)return;
 const cx=solve(bx),cy=solve(by);if(!cx||!cy)return;
 const dot=(a:number[],b:number[])=>a.reduce((s,v,i)=>s+v*b[i],0);
 const points=times.map(t=>{const b=basis(t);return {x:dot(b,cx),y:dot(b,cy)};});
 const radii=times.map(t=>{
  if(policy!=="uncertainty-cv")return 0;
  const b=basis(t),v=solve(b);if(!v)return Infinity;
  // 2-D Gaussian radial 95% factor for the assumed isotropic model; an
  // additional acceleration-model error floor is a prior, not calibration.
  return Math.sqrt(5.991)*Math.hypot(sigma*Math.sqrt(Math.max(0,dot(b,v))),.5*.35*(t-history[history.length-1].t)**2);
 });
 return {points,radii};
}
/** Minimum separation of piecewise-linear relative motion, including t=0. */
/** Same continuous minimum as the original two-point path calculation. */
export function segmentClearance(a0:Point,a1:Point,b0:Point,b1:Point){
 const x=a0.x-b0.x,y=a0.y-b0.y,dx=a1.x-b1.x-x,dy=a1.y-b1.y-y;
 const den=dx*dx+dy*dy,u=den?Math.max(0,Math.min(1,-(x*dx+y*dy)/den)):0;
 return Math.min(Math.hypot(x,y),Math.hypot(x+u*dx,y+u*dy));
}
export function interpolatedClearance(a:readonly Point[],b:readonly Point[]){
 if(a.length!==b.length||!a.length)throw Error("Equal non-empty paths required");
 let min=distance(a[0],b[0]);for(let i=1;i<a.length;i++){
  const x=a[i-1].x-b[i-1].x,y=a[i-1].y-b[i-1].y,dx=a[i].x-b[i].x-x,dy=a[i].y-b[i].y-y;
  const den=dx*dx+dy*dy,u=den?Math.max(0,Math.min(1,-(x*dx+y*dy)/den)):0;
  min=Math.min(min,Math.hypot(x+u*dx,y+u*dy));
 }return min;
}
function conservativeMargin(a:readonly Point[],b:readonly Point[],radii:readonly number[]){
 let margin=distance(a[0],b[0])-RADIUS-radii[0];
 for(let i=1;i<a.length;i++)margin=Math.min(margin,segmentClearance(a[i-1],a[i],b[i-1],b[i])-RADIUS-Math.max(radii[i-1],radii[i]));
 return margin;
}
export function decideFromHistory(history:readonly (readonly Observation[])[],times:readonly number[],policy:StudyPolicy,sigma:number){
 const start={x:2.25,y:-1.5},proceed=times.map(t=>({x:start.x,y:start.y+t}));
 const forecasts=history.map(h=>forecastObserved(h,times,policy,sigma));
 const margin=forecasts.every(f=>!!f)?Math.min(...forecasts.map(f=>f?conservativeMargin(f.points,proceed,f.radii):-Infinity)):-Infinity;
 const hold=!(margin>0);
 return {forecasts,hold,proceed,executed:hold?times.map(()=>({...start})):proceed,margin};
}
export function runPredictionTrial(scenario:StudyScenario,seed:number,policy:StudyPolicy){
 const c=createStudyCase(scenario,seed),start=performance.now(),decision=decideFromHistory(c.history,c.times,policy,c.sigma),computeMs=performance.now()-start;
 let count=0,sum=0,final=0,agents=0,misses=0,covered=0,coverageCount=0;
 for(let a=0;a<c.truth.length;a++){
  const f=decision.forecasts[a];if(!f)continue;agents++;
  for(let i=1;i<c.times.length;i++){const d=distance(f.points[i],c.truth[a][i]);sum+=d;count++;if(policy==="uncertainty-cv"){coverageCount++;covered+=Number(d<=f.radii[i]);}if(i===c.times.length-1){final+=d;misses+=Number(d>1);}}
 }
 const proceedClearance=Math.min(...c.truth.map(p=>interpolatedClearance(p,decision.proceed)));
 const executedClearance=Math.min(...c.truth.map(p=>interpolatedClearance(p,decision.executed)));
 return {scenario,seed,policy,agents,forecastAgents:agents,totalAgents:c.truth.length,ade:count?sum/count:null,fde:agents?final/agents:null,misses,covered,coverageCount,hold:decision.hold,referenceConflict:proceedClearance<=RADIUS,executedConflict:executedClearance<=RADIUS,falseStop:decision.hold&&proceedClearance>RADIUS,executedClearance,progressM:decision.hold?0:c.times[c.times.length-1],computeMs};
}
export type PredictionTrial=ReturnType<typeof runPredictionTrial>;
export function summarizePrediction(rows:readonly PredictionTrial[]){
 return STUDY_POLICIES.map(policy=>{
  const r=rows.filter(x=>x.policy===policy),n=r.length,mean=(x:number[])=>x.length?x.reduce((a,b)=>a+b,0)/x.length:null;
  const forecast=r.reduce((a,b)=>a+b.forecastAgents,0),coverage=r.reduce((a,b)=>a+b.coverageCount,0);
  return {policy,n,ade:mean(r.flatMap(x=>x.ade===null?[]:[x.ade])),fde:mean(r.flatMap(x=>x.fde===null?[]:[x.fde])),missRate:forecast?r.reduce((a,b)=>a+b.misses,0)/forecast:null,coverage:coverage?r.reduce((a,b)=>a+b.covered,0)/coverage:null,conflicts:r.filter(x=>x.executedConflict).length,falseStops:r.filter(x=>x.falseStop).length,holds:r.filter(x=>x.hold).length,minimumClearance:mean(r.map(x=>x.executedClearance)),progress:mean(r.map(x=>x.progressM)),computeMs:mean(r.map(x=>x.computeMs))};
 });
}
export function runPredictionStudy(){return STUDY_SCENARIOS.flatMap(s=>STUDY_SEEDS.flatMap(seed=>STUDY_POLICIES.map(policy=>runPredictionTrial(s,seed,policy))));}
export function predictionStudyCsv(rows:readonly PredictionTrial[]){
 const keys=["scenario","seed","policy","totalAgents","forecastAgents","ade","fde","misses","covered","coverageCount","hold","referenceConflict","executedConflict","falseStop","executedClearance","progressM","computeMs"] as const;
 return [keys.join(","),...rows.map(r=>keys.map(k=>r[k]??"").join(","))].join("\n");
}
