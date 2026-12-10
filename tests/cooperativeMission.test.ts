import {describe,it,expect} from "vitest";
import {missionMapProjection,humanoidMapCommand} from "../lib/cooperativeMission";
import {mapToScene,SCENE_SCALE} from "../lib/portfolioSlam";
import {APPROACH_DISTANCE_M} from "../lib/humanoidBalance";
describe("cooperative robot mission",()=>{
 it("centres the planned route and preserves orientation and aspect",()=>{
  const project=missionMapProjection([{x:-20,z:-10},{x:20,z:10}],220,180);
  expect(project({x:0,z:0})).toEqual({x:110,y:90});
  expect(project({x:10,z:0}).x-110).toBeCloseTo(project({x:0,z:10}).y-90);
 });
 it("converts a real map corridor to a humanoid start, goal and forward heading",()=>{
  const start={x:100,y:120},goal={x:100+APPROACH_DISTANCE_M/SCENE_SCALE,y:120};
  const command=humanoidMapCommand({status:"candidate",start,goal,distanceM:APPROACH_DISTANCE_M,clearanceM:.42,knownCells:10})!;
  expect(command.start).toEqual(mapToScene(start.x,start.y));
  expect(command.goal).toEqual(mapToScene(goal.x,goal.y));
  expect(command.yaw).toBeCloseTo(Math.PI/2);
  expect(command.distance).toBeCloseTo(APPROACH_DISTANCE_M);
 });
 it("does not issue a motion command for unknown or insufficient free space",()=>{
  expect(humanoidMapCommand(undefined)).toBeUndefined();
  expect(humanoidMapCommand({status:"hold",distanceM:0,clearanceM:.42,knownCells:0})).toBeUndefined();
 });
});
