import {describe,it,expect} from "vitest";
import {cornerTrim,cornerTurnDegrees,windowAssembly} from "../lib/campusFacadeV2";
describe("illustrative campus facade assemblies",()=>{
 it("places glazing behind projecting frames and sill",()=>{
  const parts=windowAssembly(3.2,1.16);
  const pane=parts.find(p=>p.finish==="glazing")!;
  const sill=parts.find(p=>p.finish==="plaster"&&p.v<0)!;
  expect(pane.n+pane.depth/2).toBeLessThan(sill.n+sill.depth/2);
  expect(parts.filter(p=>p.finish==="frame").length).toBeGreaterThan(5);
  expect(parts.every(p=>p.width>0&&p.height>0&&p.depth>0&&p.n+p.depth/2<=.35)).toBe(true);
 });
 it("does not produce parts for invalid window dimensions",()=>{
  expect(windowAssembly(NaN,1)).toEqual([]);
  expect(windowAssembly(0,1)).toEqual([]);
 });
 it("adds trim only at real changes of direction",()=>{
  const a={x:0,y:0},b={x:2,y:0};
  expect(cornerTurnDegrees(a,b,{x:3,y:0})).toBeCloseTo(0);
  expect(cornerTurnDegrees(a,b,{x:2,y:2})).toBeCloseTo(90);
  expect(cornerTrim(6,0,0)).toEqual([]);
  expect(cornerTrim(6,90,0)).toHaveLength(2);
  expect(cornerTrim(6,90,90)).toHaveLength(4);
  expect(cornerTrim(1,90,90)).toEqual([]);
 });
});
