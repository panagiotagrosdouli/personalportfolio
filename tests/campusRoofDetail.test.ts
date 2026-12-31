import {describe,it,expect} from "vitest";
import {roofSeamSegments} from "../lib/campusRoofDetail";
const rect=(x0:number,x1:number,z0:number,z1:number)=>[{x:x0,z:z0},{x:x1,z:z0},{x:x1,z:z1},{x:x0,z:z1}];
describe("illustrative roof joints",()=>{
 it("joins adjacent roof cells but never bridges a gap or courtyard",()=>{
  const seams=roofSeamSegments([rect(0,4,0,6),rect(4,8,0,6),rect(10,12,0,6)],1,.2);
  const row=seams.filter(s=>s.z===2);
  expect(row).toHaveLength(2);expect(row[0].x).toBeCloseTo(4);expect(row[0].length).toBeCloseTo(7.6);
  expect(row[1].x).toBeCloseTo(11);expect(row[1].length).toBeCloseTo(1.6);
 });
 it("clips to a concave outline rather than its bounding rectangle",()=>{
  const outline=[{x:0,z:0},{x:8,z:0},{x:8,z:8},{x:6,z:8},{x:6,z:2},{x:2,z:2},{x:2,z:8},{x:0,z:8}];
  const seams=roofSeamSegments([outline],1,.2).filter(s=>s.z===5);
  expect(seams).toHaveLength(2);expect(seams[0].x).toBeCloseTo(1);expect(seams[1].x).toBeCloseTo(7);
  expect(roofSeamSegments([],1)).toEqual([]);
  expect(roofSeamSegments([outline],0)).toEqual([]);
 });
});
