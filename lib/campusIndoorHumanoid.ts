import type {CampusIndoorMultifloor} from "./campusIndoorMultifloor";
import {indoorLayer} from "./campusIndoorSharedMap";
import {planCampusGait} from "./campusGaitPlanner";
import {CampusGaitEvidence,gaitLipmResidual} from "./campusGaitEvidence";
import {sampleHumanoidRoute,validLeg,type HumanoidRoutePlan} from "./humanoidRoute";
import {BALANCE_DT} from "./humanoidBalance";
import {mapToScene} from "./portfolioSlam";
import type {MetricPoint} from "./metricOccupancy";
import type {IndoorFloor} from "./campusIndoorWorld";
import {indoorSweptClear} from "./campusIndoorClearance";
import {withinCampusRegion} from "./campusRoutePlanner";
const distance=(a:MetricPoint,b:MetricPoint)=>Math.hypot(a.x-b.x,a.z-b.z);
const START=Object.freeze({x:4.625,z:9.125});
type LayerMeta=ReturnType<typeof indoorLayer>["meta"];
export type IndoorWalkingReceipt={
 schema:"pg-indoor-walking-reference/1";floor:IndoorFloor;status:"hold"|"reference-ready"|"evaluation-rejected";reason:string;
 map:LayerMeta|null;start:MetricPoint;uncertaintyM:number|null;route:MetricPoint[];distanceM:number;durationS:number;
 evidence:ReturnType<CampusGaitEvidence["summary"]>|null;lipmResidual:number|null;plantInvalidSamples:number|null;
};
/** Sequential handoff: only observed floor cells and a fixed schematic
 * humanoid start are used for planning. No actual humanoid localization,
 * force/contact simulation or floor-transfer capability is implied. */
export function indoorWalkingReference(run:CampusIndoorMultifloor,floor:IndoorFloor,preferRefined=false,onAccepted?:(plan:HumanoidRoutePlan)=>void):IndoorWalkingReceipt{
 const receipt:IndoorWalkingReceipt={schema:"pg-indoor-walking-reference/1",floor,status:"hold",reason:"Multi-floor return not authorized",map:null,start:{...START},uncertaintyM:null,route:[],distanceM:0,durationS:0,evidence:null,lipmResidual:null,plantInvalidSamples:null};
 const mission=floor===0?run.ground:run.upper;
 if(run.stage!=="reference-complete"||run.transfers.length!==2||!mission||mission.stage!=="reference-complete"||!mission.localization||mission.contacts!==0)return receipt;
 const {meta,map}=indoorLayer(mission,preferRefined),final=run.summary().finalEstimate;
 receipt.map=meta;
 if(!final||!Number.isSafeInteger(meta.revision)||meta.revision<mission.scans||mission.scans<12){receipt.reason="Invalid measured-map receipt";return receipt;}
 const uncertainty=mission.localization.uncertaintyM;
 receipt.uncertaintyM=uncertainty;
 if(!Number.isFinite(uncertainty)||uncertainty<0||uncertainty>.25){receipt.reason="Map pose uncertainty exceeds reference limit";return receipt;}
 const parked=floor===0?[final]:[],radius=.5+uncertainty,footRadius=.15+uncertainty;
 // Do not pass synthetic wall geometry into the gait planner.
 const plan=planCampusGait(map,{...START},parked,uncertainty,20);
 if(!plan){receipt.reason="No measured-free walking reference";return receipt;}
 const evidence=new CampusGaitEvidence();
 let previous:ReturnType<typeof sampleHumanoidRoute>|undefined,plantInvalid=0,mapInvalid=0;
 const known=(p:MetricPoint,r:number)=>{const c=map.cell(p);return !!c&&map.clear(c,r)&&withinCampusRegion(p,mission.world.bounds,r)&&parked.every(q=>distance(p,q)>r+.45);};
 for(let k=0;k<=2*(plan.comX.length-1);k++){
  const p=sampleHumanoidRoute(plan,k*BALANCE_DT/2);evidence.sample(p);
  if(!known(p.center,radius)||p.feet.some(f=>!known(f,footRadius))||!p.legs.every(validLeg)||p.hipHeight<.68)mapInvalid++;
  if(previous&&(!indoorSweptClear(map,previous.center,p.center,radius,mission.world.bounds)||p.feet.some((f,i)=>!indoorSweptClear(map,previous!.feet[i],f,footRadius,mission.world.bounds))))mapInvalid++;
  // Independent simulator evaluation, never fed to the planner.
  if(!mission.world.clear(p.center,.5)||p.feet.some(f=>!mission.world.clear(f,.15))||(floor===0&&distance(p.center,run.position)<.95))plantInvalid++;
  previous=p;
 }
 receipt.route=plan.points.map(p=>mapToScene(p.x,p.y));receipt.distanceM=plan.distanceM;receipt.durationS=plan.duration;
 receipt.evidence=evidence.summary(plan);receipt.lipmResidual=gaitLipmResidual(plan);receipt.plantInvalidSamples=plantInvalid;
 if(mapInvalid||!Number.isFinite(receipt.lipmResidual)||receipt.lipmResidual>1e-5||receipt.evidence.observedStepIndices!==plan.steps.length+1||(receipt.evidence.endpointErrorM??Infinity)>.025){receipt.reason="Reference clearance or numerical validation rejected";return receipt;}
 receipt.status=plantInvalid?"evaluation-rejected":"reference-ready";
 receipt.reason=plantInvalid?"Independent synthetic geometry evaluation rejected":"Measured-map walking reference validated; no physical execution";
 if(receipt.status==="reference-ready")onAccepted?.(plan);
 return receipt;
}

export type IndoorWalkingPlayback={receipt:IndoorWalkingReceipt;plan:HumanoidRoutePlan};
/** Keep rejected references out of the renderer. The original receipt API
 * remains unchanged; accepted plans are retained only for visual playback. */
export function prepareIndoorWalking(run:CampusIndoorMultifloor,floor:IndoorFloor,preferRefined=false){
 let plan:HumanoidRoutePlan|undefined;
 const receipt=indoorWalkingReference(run,floor,preferRefined,p=>{plan=p;});
 return {receipt,playback:plan?{receipt,plan} as IndoorWalkingPlayback:null};
}
