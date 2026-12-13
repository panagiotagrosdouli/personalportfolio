import {describe,expect,it} from "vitest";
import {retainMissionResult,serializeMissionResult,groundMetrics,type MissionResult} from "../lib/missionResult";
import {NX,NY,createCampusEvidence,createCourtyardSimulation,advanceCourtyardSimulation} from "../lib/portfolioSlam";
import {RegisteredAerialMap} from "../lib/registeredAerialMap";
describe("retained mission evidence",()=>{
 it("copies the final map and bounds the trajectory without losing its endpoint",()=>{
  const result:MissionResult={map:new Float32Array(NX*NY),decision:{status:"hold",distanceM:0,clearanceM:.42,knownCells:0},trail:Array.from({length:2000},(_,i)=>({x:i,y:0,a:0})),groundPose:{x:0,z:0},scans:3,observedCells:0,priorCells:0,loops:0,rmse:0,simTime:12,explorationEnd:"budget"};
  const snapshot=retainMissionResult(result);
  result.map[0]=1;result.trail[0].x=5;
  expect(snapshot.map[0]).toBe(0);
  expect(snapshot.trail[0].x).toBe(0);
  expect(snapshot.trail.length).toBeLessThanOrEqual(500);
  expect(snapshot.trail.at(-1)?.x).toBe(1999);
 });
 it("exports an explicit versioned occupancy array and frame metadata",()=>{
  const result:MissionResult={map:new Float32Array(NX*NY),decision:{status:"hold",distanceM:0,clearanceM:.42,knownCells:0},trail:[],groundPose:{x:0,z:0},scans:0,observedCells:0,priorCells:0,loops:0,rmse:0,simTime:0,explorationEnd:"budget"};
  result.map[2]=NaN;
  const exported=JSON.parse(serializeMissionResult(result));
  expect(exported.schema).toBe("pg-robotics-mission/1");expect(exported.map).toHaveLength(NX*NY);expect(exported.map[2]).toBeNull();expect(exported.frame.metersPerUnit).toBe(.012);
 });
 it("accumulates travel at physics ticks, not on the retained bounded trail",()=>{
  const sim=createCourtyardSimulation();
  for(let i=0;i<60;i++)advanceCourtyardSimulation(sim,{speed:20,turn:0});
  const m=groundMetrics(sim);expect(m.truthTravelMeters).toBeGreaterThan(0);expect(m.onlineEstimateTravelMeters).toBeGreaterThan(0);expect(m.scanSamples).toBe(sim.scans);
 });
});

it("preserves the independent diagnostic frontier-target reason without calling it a completed return",()=>{
 const result:MissionResult={map:new Float32Array(NX*NY),decision:{status:"hold",distanceM:0,clearanceM:.42,knownCells:0},trail:[],groundPose:{x:0,z:0},scans:3,observedCells:0,priorCells:0,loops:0,rmse:0,simTime:28,explorationEnd:"frontier-target",independent:{phase:"hold",explorationEnd:"frontier-target",returnOutcome:"return-stalled",frontiersReached:1,frontiersRejected:0,home:{x:100,y:380},homeErrorUnits:100,elapsedSeconds:28}};
 const snapshot=JSON.parse(serializeMissionResult(retainMissionResult(result)));
 expect(snapshot.explorationEnd).toBe("frontier-target");
 expect(snapshot.independent.returnOutcome).toBe("return-stalled");
 expect(snapshot.decision.status).toBe("hold");
});

it("detaches nested aerial provenance and preserves the exported record after live mutations",()=>{
 const aerial=createCampusEvidence();
 aerial.localRegistration={x:0,z:0,kind:"launch-area-schematic"};
 const registered=new RegisteredAerialMap({x:0,z:0});
 registered.observe({x:0,y:0,z:0},4,.1,"rgbd");
 const prior=new Float32Array(NX*NY);
 aerial.aerialTransfer=registered.finish(prior).report;
 aerial.ground[0]=1;
 aerial.firstGroundScan[0]=3;
 const result:MissionResult={map:prior,decision:{status:"hold",distanceM:0,clearanceM:.42,knownCells:0},trail:[],groundPose:{x:0,z:0},scans:3,observedCells:0,priorCells:0,loops:0,rmse:0,simTime:12,explorationEnd:"budget",aerial};
 const snapshot=retainMissionResult(result);
 const before=serializeMissionResult(snapshot);
 const second=retainMissionResult(result);
 expect(aerial.aerialTransfer.cells).toHaveLength(1);
 aerial.aerialTransfer.cells[0].evidence.last=99;
 aerial.aerialTransfer.registration.x=12;
 aerial.aerialTransfer.accounting!.rawPriorCells=100;
 aerial.localRegistration.x=10;
 aerial.ground[0]=0;
 aerial.firstGroundScan[0]=100;
 expect(snapshot.aerial?.aerialTransfer?.cells[0].evidence.last).toBe(4);
 expect(snapshot.aerial?.aerialTransfer?.registration.x).toBe(0);
 expect(snapshot.aerial?.aerialTransfer?.accounting?.rawPriorCells).toBe(0);
 expect(snapshot.aerial?.localRegistration?.x).toBe(0);
 expect(snapshot.aerial?.ground[0]).toBe(1);
 expect(snapshot.aerial?.firstGroundScan[0]).toBe(3);
 expect(serializeMissionResult(snapshot)).toBe(before);
 expect(snapshot.aerial?.aerialTransfer?.cells).not.toBe(second.aerial?.aerialTransfer?.cells);
 expect(snapshot.aerial?.ground).not.toBe(second.aerial?.ground);
 expect(serializeMissionResult(second)).toBe(before);
});

it("retains native numeric arrays and nonfinite diagnostic values until serialization",()=>{
 const result:MissionResult={map:new Float32Array(NX*NY),decision:{status:"hold",distanceM:0,clearanceM:.42,knownCells:0},trail:[],groundPose:{x:0,z:0},scans:0,observedCells:0,priorCells:0,loops:0,rmse:Infinity,simTime:0,explorationEnd:"budget",aerial:createCampusEvidence()};
 result.map[0]=NaN;
 const snapshot=retainMissionResult(result);
 expect(ArrayBuffer.isView(snapshot.map)).toBe(true);
 expect(snapshot.map.BYTES_PER_ELEMENT).toBe(4);
 expect(snapshot.aerial?.firstGroundScan.BYTES_PER_ELEMENT).toBe(2);
 expect(snapshot.map[0]).toBeNaN();
 expect(snapshot.rmse).toBe(Infinity);
 const exported=JSON.parse(serializeMissionResult(snapshot));
 expect(exported.map[0]).toBeNull();
 expect(exported.rmse).toBeNull();
});
