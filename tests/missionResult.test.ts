import {describe,expect,it} from "vitest";
import {retainMissionResult,serializeMissionResult,groundMetrics,type MissionResult} from "../lib/missionResult";
import {NX,NY,createCourtyardSimulation,advanceCourtyardSimulation} from "../lib/portfolioSlam";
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
