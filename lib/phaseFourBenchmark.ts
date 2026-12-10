import {createCourtyardSimulation,advanceCourtyardSimulation,courtyardRouteComplete,integrate,scan,CELL,NX,NY,SCENE_SCALE,simulationDiagnostics,type GroundWorld} from "./portfolioSlam";
import {WORLDS,moments} from "./phaseThreeBenchmark";
import type {ReferenceGrid} from "./relocalization";
export const FUSION_SEEDS=Array.from({length:10},(_,i)=>7101+i);
export const FUSION_POLICIES=["phase-iii","mapped-q","intersection","both"] as const;
export type FusionPolicy=typeof FUSION_POLICIES[number];
export function surveyReference(world:GroundWorld):ReferenceGrid{
 const cells=new Float32Array(NX*NY);for(const p of [{x:110,y:350,a:0},{x:160,y:260,a:0},{x:160,y:390,a:0}])for(let i=0;i<4;i++)integrate(cells,p,scan(p,world.segments));
 return {cells,width:NX,height:NY,cellSize:CELL};
}
/** Separate frozen evaluation protocol. Survey station poses are known in the
 * offline reference; the target's current pose is not available to the estimator. */
export function runFusionTrial(world:GroundWorld,seed:number,policy:FusionPolicy,condition:"nominal"|"low-traction"|"initial-pose-error"){
 const reference=condition==="initial-pose-error"?surveyReference(world):undefined;
 const sim=createCourtyardSimulation(seed,1.2,true,undefined,condition==="low-traction"?.15:.95,{robust:true,world,mappedProcessNoise:policy==="mapped-q"||policy==="both",correlationAware:policy==="intersection"||policy==="both",initialOffset:reference?{x:12,y:-8,a:.12}:undefined,initialReference:reference});
 const initialError=Math.hypot(sim.estimate.x-sim.truth.x,sim.estimate.y-sim.truth.y)*SCENE_SCALE;
 const start=performance.now();while(sim.steps<1500&&!courtyardRouteComplete(sim)&&sim.initialization?.status!=="hold")advanceCourtyardSimulation(sim);
 const computeMs=performance.now()-start,d=simulationDiagnostics(sim);
 return {world:world.id,seed,policy,condition,initialization:sim.initialization?.status??"assumed",initialErrorM:initialError,complete:courtyardRouteComplete(sim),steps:sim.steps,scans:sim.scans,rmse:sim.scans?d.positionRmse:null,meanNis:sim.nisSamples?sim.nisSum/sim.nisSamples:null,meanNees:sim.neesSamples?sim.neesSum/sim.neesSamples:null,loops:sim.loopClosures,blockedTicks:sim.blockedSteps,computeMs};
}
export function runFusionStudy(){return WORLDS.flatMap(w=>FUSION_SEEDS.flatMap(seed=>FUSION_POLICIES.flatMap(p=>(["nominal","low-traction","initial-pose-error"] as const).map(c=>runFusionTrial(w,seed,p,c)))));}
export type FusionTrial=ReturnType<typeof runFusionTrial>;
export function summarizeFusion(rows:readonly FusionTrial[]){return (["nominal","low-traction","initial-pose-error"] as const).flatMap(condition=>FUSION_POLICIES.map(policy=>{const r=rows.filter(x=>x.condition===condition&&x.policy===policy);return {condition,policy,n:r.length,complete:r.filter(x=>x.complete).length,held:r.filter(x=>x.initialization==="hold").length,rmse:moments(r.flatMap(x=>x.rmse===null?[]:[x.rmse])),nees:moments(r.flatMap(x=>x.meanNees===null?[]:[x.meanNees])),nis:moments(r.flatMap(x=>x.meanNis===null?[]:[x.meanNis]))};}));}
