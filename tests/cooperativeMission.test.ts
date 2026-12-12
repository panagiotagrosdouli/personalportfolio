import {describe,it,expect} from "vitest";
import {missionMapProjection,humanoidMapCommand,copySensorImage} from "../lib/cooperativeMission";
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

it("reuses only the 2D presentation buffer while preserving exact flipped sensor pixels",()=>{
 let allocations=0;const frames:number[][]=[],dataset:Record<string,string>={};
 const ctx={canvas:{dataset},createImageData:(width:number,height:number)=>{allocations++;return {width,height,data:new Uint8ClampedArray(width*height*4)};},putImageData:(image:ImageData)=>{frames.push(Array.from(image.data));}} as unknown as CanvasRenderingContext2D;
 const first=Uint8Array.from({length:16},(_,i)=>i),second=Uint8Array.from({length:16},(_,i)=>255-i);
 copySensorImage(ctx,first,2,2);copySensorImage(ctx,second,2,2);
 expect(allocations).toBe(1);expect(frames[0]).toEqual([...first.slice(8),...first.slice(0,8)]);expect(frames[1]).toEqual([...second.slice(8),...second.slice(0,8)]);
 copySensorImage(ctx,Uint8Array.of(1,2,3,4),2,2);
 expect(allocations).toBe(2);expect(frames[2]).toEqual([0,0,0,0,0,0,0,0,1,2,3,4,0,0,0,0]);
 copySensorImage(ctx,new Uint8Array(4),1,1);expect(allocations).toBe(3);expect(dataset.sensorFrame).toBe("available");
});
