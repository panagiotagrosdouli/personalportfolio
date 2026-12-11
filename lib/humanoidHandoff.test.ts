import {describe,it,expect} from "vitest";
import {assessHumanoidCorridor,selectHumanoidCorridor,drawHumanoidHandoff,APPROACH_CLEARANCE_M} from "./humanoidHandoff";
import {APPROACH_DISTANCE_M} from "./humanoidBalance";
import {NX,NY,CELL,SCENE_SCALE,index} from "./portfolioSlam";
const start={x:402.5,y:252.5},goal={x:start.x+APPROACH_DISTANCE_M/SCENE_SCALE,y:start.y};
describe("frozen-map humanoid handoff",()=>{
 it("selects a known-free metric corridor, not an arbitrary animation",()=>{
  const map=new Float32Array(NX*NY).fill(-1);
  const result=selectHumanoidCorridor(map,start);
  expect(result.status).toBe("candidate");
  if(result.status==="candidate"){expect(result.start).toEqual(start);expect(Math.hypot(result.goal.x-result.start.x,result.goal.y-result.start.y)*SCENE_SCALE).toBeCloseTo(APPROACH_DISTANCE_M);expect(result.knownCells).toBeGreaterThan(0);}
 });
 it("rejects unknown, occupied, weak aerial-only and nonfinite swept cells",()=>{
  for(const value of [0,1,-.18,NaN]){const map=new Float32Array(NX*NY).fill(-1);map[index(start.x+2*CELL,start.y+5*CELL)]=value;expect(assessHumanoidCorridor(map,start,goal).status).toBe("hold");}
  expect(selectHumanoidCorridor(new Float32Array(NX*NY).fill(-.18),start).status).toBe("hold");
 });
 it("preserves the occupancy visualization palette without per-cell temporary arrays",()=>{
  const map=new Float32Array(NX*NY);map.set([-1,1,-.18,0,NaN]);
  const pixels=new Uint8ClampedArray(NX*NY*4);
  const ctx={createImageData:()=>({data:pixels}),putImageData:()=>{}} as unknown as CanvasRenderingContext2D;
  drawHumanoidHandoff(ctx,map,{status:"hold",distanceM:0,clearanceM:APPROACH_CLEARANCE_M,knownCells:0});
  expect(Array.from(pixels.slice(0,20))).toEqual([52,103,105,255,219,229,224,255,89,78,115,255,14,25,32,255,14,25,32,255]);
 });
 it("rejects out-of-map and incompatible gait lengths",()=>{
  const map=new Float32Array(NX*NY).fill(-1);
  expect(assessHumanoidCorridor(map,{x:2,y:2},{x:2+APPROACH_DISTANCE_M/SCENE_SCALE,y:2}).status).toBe("hold");
  expect(assessHumanoidCorridor(map,start,{x:start.x+1,y:start.y}).status).toBe("hold");
  expect(assessHumanoidCorridor(map,start,goal).clearanceM).toBe(APPROACH_CLEARANCE_M);
 });
});
