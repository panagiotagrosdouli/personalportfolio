import {describe,it,expect} from "vitest";
import {localAvoidance,crossingObstacle,type AvoidanceScan} from "../lib/aerialAvoidance";
const p={x:0,y:5,z:0},goal={x:0,y:5,z:8};
const input={time:1,position:p,velocity:{x:0,y:0,z:0},goal,uncertaintyM:.2};
const scan=(clearances:AvoidanceScan["clearances"]):AvoidanceScan=>({time:.9,heading:0,clearances});
describe("local measured-range avoidance",()=>{
 it("continues on clear observed rays at bounded speed",()=>{
  const result=localAvoidance(scan([9,9,9]),input);
  expect(result.kind).toBe("advance");
  expect(result.velocityTarget.z).toBeGreaterThan(0);
  expect(Math.hypot(result.velocityTarget.x,result.velocityTarget.z)).toBeLessThanOrEqual(2);
 });
 it("chooses the observed clearer lateral sector instead of the blocked front",()=>{
  const left=localAvoidance(scan([7,2.4,4]),input),right=localAvoidance(scan([4,2.4,7]),input);
  expect(left.kind).toBe("detour-left");expect(left.velocityTarget.x).toBeLessThan(0);
  expect(right.kind).toBe("detour-right");expect(right.velocityTarget.x).toBeGreaterThan(0);
  expect(Math.hypot(left.velocityTarget.x,left.velocityTarget.z)).toBeLessThanOrEqual(1.15);
 });
 it("commands braking for near obstacles and insufficient stopping distance",()=>{
  for(const result of [localAvoidance(scan([9,1,9]),input),localAvoidance(scan([9,4,9]),{...input,velocity:{x:0,y:0,z:5}}),localAvoidance(scan([2,2,2]),input)]){
   expect(result.kind).toBe("hold");expect(result.velocityTarget).toEqual({x:0,y:0,z:0});
  }
 });
 it("fails closed for missing, stale, future, misaligned or invalid scans and uncertain localization",()=>{
  const valid=scan([9,9,9]);
  for(const sample of [undefined,{...valid,time:0},{...valid,time:2},{...valid,heading:1},scan([9,NaN,9]),scan([10,9,9])])expect(localAvoidance(sample,input).kind).toBe("hold");
  expect(localAvoidance(valid,{...input,uncertaintyM:.66}).kind).toBe("hold");
  expect(localAvoidance(valid,{...input,uncertaintyM:NaN}).kind).toBe("hold");
 });
 it("keeps the deterministic obstacle crossing perpendicular to route heading",()=>{
  const anchor={x:10,y:5,z:10};
  const start=crossingObstacle(anchor,0,0),cross=crossingObstacle(anchor,0,Math.PI/(2*.65)),end=crossingObstacle(anchor,0,Math.PI/.65);
  expect(start.x).toBeCloseTo(12.8);expect(cross.x).toBeCloseTo(10);expect(end.x).toBeCloseTo(7.2);
  expect(start.z).toBe(10);expect(end.y).toBe(5);
  expect(crossingObstacle(anchor,Math.PI/2,1)).toEqual(crossingObstacle(anchor,Math.PI/2,1));
 });
});
