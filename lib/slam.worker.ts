import {createCourtyardSimulation,advanceCourtyardSimulation,type CourtyardSimulation} from "./portfolioSlam";
import {snapshotSimulation,type SlamWorkerRequest,type SlamWorkerResponse} from "./slamWorkerProtocol";
const scope=self as unknown as {onmessage:((event:MessageEvent<SlamWorkerRequest>)=>void)|null;postMessage:(message:SlamWorkerResponse,transfer?:Transferable[])=>void};
let simulation:CourtyardSimulation|undefined;
scope.onmessage=event=>{
 const message=event.data;
 if(message.type==="init"){
  simulation=createCourtyardSimulation(2026,1.2,true,message.prior);
  scope.postMessage({type:"ready"});return;
 }
 if(!simulation)return;
 let scanned=false;
 for(let i=0;i<Math.max(0,Math.min(15,message.batch.steps));i++)scanned=advanceCourtyardSimulation(simulation,message.batch.command)||scanned;
 const snapshot=snapshotSimulation(simulation,scanned);
 scope.postMessage({type:"state",scanned,snapshot},snapshot.map?[snapshot.map.buffer as ArrayBuffer]:[]);
};
