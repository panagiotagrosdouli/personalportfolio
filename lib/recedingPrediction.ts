import {forecastObserved,createStudyCase,STUDY_SCENARIOS, type Observation,type StudyPolicy,type StudyScenario} from "./predictionStudy";
import type {Point} from "./trajectoryDemo";
export const CONTROL_DT=.25, MAX_SPEED=1, MAX_ACCEL=1, HORIZON=1.5, GOAL_Y=1.5, MAX_TIME=8;
const radius=.6,goalX=2.25;
export type NavigationState=Point&{vx:number;vy:number};
const norm=(x:number,y:number)=>Math.hypot(x,y);
const step=(s:NavigationState,v:Point):NavigationState=>{
 const dx=v.x-s.vx,dy=v.y-s.vy,scale=Math.min(1,MAX_ACCEL*CONTROL_DT/Math.max(1e-12,norm(dx,dy)));
 const vx=s.vx+dx*scale,vy=s.vy+dy*scale;
 return {x:s.x+(s.vx+vx)*CONTROL_DT/2,y:s.y+(s.vy+vy)*CONTROL_DT/2,vx,vy};
};
/**
 * Lower bound on separation for constant robot acceleration and a linear
 * obstacle segment. Each chord differs from the quadratic by at most
 * |v1 - v0| dt / (8 n²). Subtract that bound once from the minimum.
 */
export function acceleratedClearance(start:NavigationState,end:NavigationState,from:Point,to:Point){
 const subdivisions=4;
 const dvx=end.vx-start.vx,dvy=end.vy-start.vy;
 const rx=start.x-from.x,ry=start.y-from.y;
 const ux=start.vx*CONTROL_DT-(to.x-from.x),uy=start.vy*CONTROL_DT-(to.y-from.y);
 const ax=.5*dvx*CONTROL_DT,ay=.5*dvy*CONTROL_DT;
 let minSquared=Infinity,x=rx,y=ry;
 for(let j=1;j<=subdivisions;j++){
  const t=j/subdivisions;
  const nextX=rx+t*(ux+t*ax),nextY=ry+t*(uy+t*ay);
  const dx=nextX-x,dy=nextY-y,len=dx*dx+dy*dy;
  const u=len?Math.max(0,Math.min(1,-(x*dx+y*dy)/len)):0;
  minSquared=Math.min(minSquared,(x+u*dx)**2+(y+u*dy)**2);
  x=nextX;y=nextY;
 }
 return Math.max(0,Math.sqrt(minSquared)-norm(dvx,dvy)*CONTROL_DT/(8*subdivisions**2));
}
/** No truth enters this policy. Candidate controls include a complete braking
 * tail. The short horizon reduces extrapolation uncertainty; it is not a
 * real-world guarantee. All models use identical dynamics and candidate set. */
export function chooseNavigation(state:NavigationState,histories:readonly (readonly Observation[])[],policy:StudyPolicy,sigma:number,marginScale=1){
 const times=Array.from({length:7},(_,i)=>i*CONTROL_DT);
 const forecasts=histories.map(h=>forecastObserved(h,times,policy,sigma));
 const candidates:Point[]=[{x:0,y:0}];
 for(const speed of [.25,.5,.75,1])for(const x of [-.35,0,.35])candidates.push({x:speed*x,y:speed*Math.sqrt(1-x*x)});
 let best:{velocity:Point;score:number;clearance:number;next:NavigationState}|undefined;
 for(const v of candidates){
  let p=state;const path:NavigationState[]=[p];
  for(let i=1;i<times.length;i++){p=step(p,i<=2?v:{x:0,y:0});path.push(p);}
  if(path.some(q=>Math.abs(q.x-goalX)>.85||q.y>GOAL_Y+.2))continue;
  let clearance=Infinity;
  for(const f of forecasts){
   if(!f){clearance=-Infinity;break;}
   for(let i=1;i<times.length;i++)clearance=Math.min(clearance,acceleratedClearance(path[i-1],path[i],f.points[i-1],f.points[i])-radius-marginScale*Math.max(f.radii[i-1],f.radii[i]));
  }
  if(!(clearance>=0))continue;
  const next=path[1],score=2*(path[2].y-state.y)-.3*Math.abs(path[2].x-goalX)-.05*norm(v.x-state.vx,v.y-state.vy)+.025*Math.min(2,clearance);
  if(!best||score>best.score)best={velocity:v,score,clearance,next};
 }
 return best?{...best,feasible:true}:{velocity:{x:0,y:0},score:-Infinity,clearance:-Infinity,next:step(state,{x:0,y:0}),feasible:false};
}
export const NAV_SEEDS=Array.from({length:20},(_,i)=>6101+i);
export const NAV_POLICIES=["position","velocity","acceleration","uncertainty-cv"] as const;
export function runNavigationTrial(scenario:StudyScenario,seed:number,policy:StudyPolicy,marginScale=1){
 const c=createStudyCase(scenario,seed,MAX_TIME),history=c.history.map(h=>h.map(p=>({...p})));
 let state:NavigationState={x:goalX,y:-1.5,vx:0,vy:0},minimum=Infinity,holds=0,infeasible=0,falseStops=0,steps=0,forecastSum=0,forecastCount=0,finalSum=0,finalCount=0,covered=0,coverageN=0,computeMs=0;
 let rng=(seed^0x823712ab)>>>0;const rand=()=>{rng=(Math.imul(rng,1664525)+1013904223)>>>0;return(rng+.5)/4294967296;};
 const noise=()=>c.sigma*Math.sqrt(-2*Math.log(rand()))*Math.cos(2*Math.PI*rand());
 const trajectory=[{...state}];
 for(let k=0;k<c.times.length-1;k++){
  const now=c.times[k],relative=history.map(h=>h.filter(o=>o.t>=now-2.25).map(o=>({...o,t:o.t-now})));
  const start=performance.now(),decision=chooseNavigation(state,relative,policy,c.sigma,marginScale);computeMs+=performance.now()-start;
  const next=decision.next,hold=norm(decision.velocity.x,decision.velocity.y)<1e-6;holds+=Number(hold);infeasible+=Number(!decision.feasible);
  const nominal=step(state,{x:0,y:1});const nominalSafe=c.truth.every(t=>acceleratedClearance(state,nominal,t[k],t[k+1])>radius);
  falseStops+=Number(hold&&nominalSafe&&state.y<GOAL_Y-.05);
  minimum=Math.min(minimum,...c.truth.map(t=>acceleratedClearance(state,next,t[k],t[k+1])));
  for(let a=0;a<history.length;a++){
   const horizon=Math.min(6,c.times.length-1-k),times=Array.from({length:horizon+1},(_,i)=>i*CONTROL_DT),f=forecastObserved(relative[a],times,policy,c.sigma);
   if(f)for(let j=1;j<=horizon;j++){const d=norm(f.points[j].x-c.truth[a][k+j].x,f.points[j].y-c.truth[a][k+j].y);forecastSum+=d;forecastCount++;if(j===horizon){finalSum+=d;finalCount++;}if(policy==="uncertainty-cv"){coverageN++;covered+=Number(d<=f.radii[j]);}}
   // Simulation measurement boundary: observe only at the new current time.
   const t=c.times[k+1],p=c.truth[a][k+1];
   if(!(scenario==="occlusion"&&t<1.5)&&!(scenario==="noisy"&&rand()<.25))history[a].push({t,x:p.x+noise(),y:p.y+noise()});
  }
  state=next;trajectory.push({...state});steps++;
  if(state.y>=GOAL_Y-.05&&norm(state.vx,state.vy)<.15)break;
 }
 return {scenario,seed,policy,marginScale,steps,goal:state.y>=GOAL_Y-.05&&norm(state.vx,state.vy)<.15,conflict:minimum<=radius,nearMiss:minimum>radius&&minimum<=radius+.15,minimumClearance:minimum,progressM:state.y+1.5,travelTime:steps*CONTROL_DT,holds,infeasible,falseStops,ade:forecastCount?forecastSum/forecastCount:null,fde:finalCount?finalSum/finalCount:null,coverage:coverageN?covered/coverageN:null,computeMs,trajectory};
}
export const CALIBRATED_UNCERTAINTY_MARGIN=1.5;
export function runNavigationStudy(uncertaintyMargin=1){
 return STUDY_SCENARIOS.flatMap(s=>NAV_SEEDS.flatMap(seed=>NAV_POLICIES.map(p=>runNavigationTrial(s,seed,p,p==="uncertainty-cv"?uncertaintyMargin:1))));
}
export type NavigationTrial=ReturnType<typeof runNavigationTrial>;
export function summarizeNavigation(rows:readonly NavigationTrial[]){return NAV_POLICIES.map(policy=>{const r=rows.filter(x=>x.policy===policy),mean=(v:number[])=>v.length?v.reduce((a,b)=>a+b,0)/v.length:null;return {policy,n:r.length,goals:r.filter(x=>x.goal).length,safeGoals:r.filter(x=>x.goal&&!x.conflict).length,conflicts:r.filter(x=>x.conflict).length,nearMisses:r.filter(x=>x.nearMiss).length,progressM:mean(r.map(x=>x.progressM)),falseStops:mean(r.map(x=>x.falseStops)),computeMs:mean(r.map(x=>x.computeMs)),ade:mean(r.flatMap(x=>x.ade===null?[]:[x.ade])),fde:mean(r.flatMap(x=>x.fde===null?[]:[x.fde])),coverage:mean(r.flatMap(x=>x.coverage===null?[]:[x.coverage]))};});}
