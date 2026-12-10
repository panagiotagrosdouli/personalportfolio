import {describe,expect,it} from "vitest";
import {retainMissionResult,type MissionResult} from "../lib/missionResult";
import {NX,NY} from "../lib/portfolioSlam";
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
});
