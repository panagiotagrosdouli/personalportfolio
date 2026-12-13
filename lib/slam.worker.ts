import {GROUND_SCENARIOS} from "./groundScenario";
import {createCourtyardSimulation,advanceCourtyardSimulation,type CourtyardSimulation} from "./portfolioSlam";
import {snapshotSimulation,type SlamWorkerRequest,type SlamWorkerResponse} from "./slamWorkerProtocol";
const scope=self as unknown as {onmessage:((event:MessageEvent<SlamWorkerRequest>)=>void)|null;postMessage:(message:SlamWorkerResponse,transfer?:Transferable[])=>void};
let simulation:CourtyardSimulation|undefined;
scope.onmessage=event=>{
 const message=event.data;
 if(message.type==="init"){
  const scenario=message.scenario??GROUND_SCENARIOS.nominal;
  simulation=createCourtyardSimulation(scenario.seed,scenario.rangeSigmaUnits,true,message.prior,scenario.friction,{robust:message.robust,pedestrianPolicy:message.pedestrianPolicy,recedingClearance:message.recedingClearance});
  scope.postMessage({type:"ready"});return;
 }
 if(!simulation)return;
 let scanned=false;
 for(let i=0;i<Math.max(0,Math.min(15,message.batch.steps));i++)scanned=advanceCourtyardSimulation(simulation,message.batch.command)||scanned;
 const snapshot=snapshotSimulation(simulation,scanned);
 scope.postMessage({type:"state",scanned,snapshot},snapshot.map?[snapshot.map.buffer as ArrayBuffer]:[]);
};
