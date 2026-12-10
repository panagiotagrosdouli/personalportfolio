import {advanceCourtyardSimulation,courtyardRouteComplete,createCourtyardSimulation,groundWorld,lawns,NX,NY,index,route,SCENE_SCALE,simulationDiagnostics,type GroundExperimentOptions,type GroundWorld} from "./portfolioSlam";
import {EXPERIMENT_MAX_STEPS} from "./researchExperiment";
/** Frozen evaluation seeds; 901–903 were used for controller development. */
export const EVALUATION_SEEDS=Array.from({length:20},(_,i)=>3101+i);
export const CALIBRATION_SEEDS=[901,902,903] as const;
export const WORLDS:readonly GroundWorld[]=[
 groundWorld("courtyard",lawns),
 groundWorld("rectangular-island",[[[300,155],[640,155],[640,330],[300,330]],lawns[1]]),
 groundWorld("two-islands",[[[315,155],[490,155],[490,325],[315,325]],[[535,160],[675,160],[640,325],[535,325]],lawns[1]]),
];
export const CONDITIONS=["nominal","noisy-lidar","low-traction","lidar-dropout","misregistered-prior","initial-pose-error","speed-sensor-dropout"] as const;
export type Condition=typeof CONDITIONS[number];
export type Policy="baseline"|"slip-aware";
export type Trial={seed:number;world:string;condition:Condition;policy:Policy;limitSteps:number;steps:number;complete:boolean;outcome:"complete"|"timeout"|"timeout-contact";waypoint:number;scans:number;blockedTicks:number;rmse:number;rawRmse:number;headingRmse:number;meanNis:number|null;meanNees:number|null;nisSamples:number;neesSamples:number;endpointErrorM:number;computeMs:number;observations:number};
function weakMisregisteredPrior(){const p=new Float32Array(NX*NY);for(let y=150;y<275;y+=5)for(let x=360;x<500;x+=5){const k=index(x,y);if(k>=0)p[k]=-.18;}return p;}
export function runPhaseThreeTrial(seed:number,world:GroundWorld,condition:Condition,policy:Policy,limitSteps=EXPERIMENT_MAX_STEPS):Trial{
 const robust=policy==="slip-aware",options:GroundExperimentOptions={robust,world};
 if(condition==="lidar-dropout")options.dropout=.25;
 if(condition==="initial-pose-error")options.initialOffset={x:12,y:-8,a:.12};
 if(condition==="speed-sensor-dropout")options.speedDropout=1;
 const sim=createCourtyardSimulation(seed,condition==="noisy-lidar"?4.8:1.2,true,condition==="misregistered-prior"?weakMisregisteredPrior():undefined,condition==="low-traction"?.15:.95,options);
 const start=performance.now();while(sim.steps<limitSteps&&!courtyardRouteComplete(sim))advanceCourtyardSimulation(sim);
 const computeMs=performance.now()-start,d=simulationDiagnostics(sim),complete=courtyardRouteComplete(sim),home=route[0];
 return {seed,world:world.id,condition,policy,limitSteps,steps:sim.steps,complete,outcome:complete?"complete":sim.blockedSteps?"timeout-contact":"timeout",waypoint:sim.waypoint,scans:sim.scans,blockedTicks:sim.blockedSteps,rmse:d.positionRmse,rawRmse:d.rawOdometryRmse,headingRmse:d.headingRmseDeg,meanNis:sim.nisSamples?sim.nisSum/sim.nisSamples:null,meanNees:sim.neesSamples?sim.neesSum/sim.neesSamples:null,nisSamples:sim.nisSamples,neesSamples:sim.neesSamples,endpointErrorM:Math.hypot(sim.truth.x-home.x,sim.truth.y-home.y)*SCENE_SCALE,computeMs,observations:sim.monitor?.observations??0};
}
export function moments(values:readonly number[]){
 const x=values.filter(Number.isFinite).sort((a,b)=>a-b),n=x.length;
 if(!n)return {n:0,mean:null,sd:null,median:null,normalApprox95:null};
 const mean=x.reduce((a,b)=>a+b,0)/n,sd=n>1?Math.sqrt(x.reduce((a,b)=>a+(b-mean)**2,0)/(n-1)):null;
 // Approximate normal interval for independent per-seed summaries, not per-scan samples.
 const half=sd===null?null:1.96*sd/Math.sqrt(n);
 return {n,mean,sd,median:(x[Math.floor((n-1)/2)]+x[Math.ceil((n-1)/2)])/2,normalApprox95:half===null?null:[mean-half,mean+half]};
}
export function summarizePhaseThree(rows:readonly Trial[]){
 const groups=new Map<string,Trial[]>();for(const r of rows){const key=[r.world,r.condition,r.policy,r.limitSteps].join("/");const list=groups.get(key)??[];list.push(r);groups.set(key,list);}
 return [...groups].map(([group,r])=>({group,n:r.length,complete:r.filter(x=>x.complete).length,timeoutContact:r.filter(x=>x.outcome==="timeout-contact").length,rmse:moments(r.map(x=>x.rmse)),endpoint:moments(r.map(x=>x.endpointErrorM)),nis:moments(r.flatMap(x=>x.meanNis===null?[]:[x.meanNis])),nees:moments(r.flatMap(x=>x.meanNees===null?[]:[x.meanNees]))}));
}
export function phaseThreeCsv(rows:readonly Trial[]){
 const keys=["seed","world","condition","policy","limitSteps","steps","complete","outcome","waypoint","scans","blockedTicks","rmse","rawRmse","headingRmse","meanNis","meanNees","nisSamples","neesSamples","endpointErrorM","computeMs","observations"] as const;
 return [keys.join(","),...rows.map(r=>keys.map(k=>r[k]??"").join(","))].join("\n");
}
