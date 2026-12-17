import {describe,it,expect} from "vitest";
import {roadsideStrip} from "../lib/campusEnvironmentV2";
describe("illustrative roadside finishes",()=>{
 const road=[{x:0,y:.035,z:0},{x:0,y:.035,z:5},{x:0,y:.035,z:10},{x:0,y:.035,z:15}];
 it("uses metre offsets, finite UVs and valid triangle indices",()=>{
  const s=roadsideStrip(road,-5,-3.1,()=>true);
  expect(s.length).toBe(15);
  expect(s.indices).toHaveLength(18);
  expect(s.indices.every(i=>i>=0&&i<s.positions.length/3)).toBe(true);
  for(let i=0;i<s.positions.length;i+=3){expect(s.positions[i]).toBeGreaterThanOrEqual(3.1);expect(s.positions[i]).toBeLessThanOrEqual(5);expect(s.positions[i+1]).toBeCloseTo(.038);}
  expect(s.uv.every(Number.isFinite)).toBe(true);
 });
 it("does not bridge rejected spans",()=>{
  const s=roadsideStrip(road,-5,-3.1,(_,z)=>z<6);
  expect(s.length).toBe(5);
  expect(s.indices).toHaveLength(6);
 });
 it("rejects malformed or degenerate input",()=>{
  expect(roadsideStrip([],0,1,()=>true).indices).toEqual([]);
  expect(roadsideStrip(road,3,2,()=>true).indices).toEqual([]);
  expect(roadsideStrip([road[0],road[0]],0,1,()=>true).indices).toEqual([]);
 });
});
