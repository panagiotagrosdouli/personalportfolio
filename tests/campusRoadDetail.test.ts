import {describe,it,expect} from "vitest";
import {roadPaintGeometry,parkingPaintGeometry} from "../lib/campusRoadDetail";
describe("schematic metric surface markings",()=>{
 it("creates bounded paint strips and correctly sized dashes along a straight road",()=>{
  const paint=roadPaintGeometry([{x:0,y:.035,z:0},{x:20,y:.035,z:0}]);
  expect(paint.dashCount).toBe(4);
  expect(paint.positions.length%3).toBe(0);
  expect(paint.indices.every(i=>i>=0&&i<paint.positions.length/3)).toBe(true);
  for(let i=0;i<paint.positions.length;i+=3){
   expect(paint.positions[i]).toBeGreaterThanOrEqual(0);
   expect(paint.positions[i]).toBeLessThanOrEqual(20);
   expect(paint.positions[i+1]).toBeCloseTo(.043);
   expect(Math.abs(paint.positions[i+2])).toBeLessThan(3.1);
  }
  expect(Math.abs(paint.positions[2]-paint.positions[5])).toBeCloseTo(.1);
 });
 it("generates actual width parking stripes, not screen width lines",()=>{
  const p=parkingPaintGeometry(0,0,10.4);
  expect(p.dashCount).toBe(5);
  expect(p.positions[3]-p.positions[0]).toBeCloseTo(5.7);
  expect(p.indices.every(i=>i<p.positions.length/3)).toBe(true);
 });
 it("rejects degenerate and non-finite road inputs",()=>{
  expect(roadPaintGeometry([]).indices).toEqual([]);
  expect(roadPaintGeometry([{x:0,y:0,z:0},{x:NaN,y:0,z:0}]).indices).toEqual([]);
  expect(parkingPaintGeometry(0,5,0).indices).toEqual([]);
 });
});
