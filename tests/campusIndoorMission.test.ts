import {describe,it,expect} from "vitest";
import {CampusIndoorWorld} from "../lib/campusIndoorWorld";
import {CampusIndoorMission,evaluateIndoorCoverage} from "../lib/campusIndoorMission";
describe("synthetic indoor reference geometry",()=>{
 it("uses the same wall geometry for range and clearance, leaving door openings",()=>{
  const w=new CampusIndoorWorld(0);
  expect(w.clear({x:6,z:7})).toBe(false);expect(w.clear({x:4,z:7})).toBe(true);
  expect(w.ray({x:6,z:9},-Math.PI/2)).toEqual({range:1.75,hit:true});
  expect(w.ray({x:4,z:9},-Math.PI/2)?.range).toBe(8);
  expect(new CampusIndoorWorld(1).clear({x:13.5,z:3})).toBe(false);
  expect(w.clear({x:13.5,z:3})).toBe(true);
 });
 it("starts unknown and keeps distinct floor evidence",()=>{
  const a=new CampusIndoorMission(0),b=new CampusIndoorMission(1);
  expect(evaluateIndoorCoverage(a).observedFraction).toBe(0);
  for(let i=0;i<24;i++)a.step();
  expect(a.scans).toBeGreaterThan(0);expect(a.contacts).toBe(0);
  expect(a.map.counts.free).toBeGreaterThan(0);expect(b.map.revision).toBe(0);
  expect(a.summary().scope).toContain("ideal known pose");
 });
 it("retains a deterministic scan and path history without a floor-plan prior",()=>{
  const a=new CampusIndoorMission(0),b=new CampusIndoorMission(0);
  for(let i=0;i<32;i++){a.step();b.step();}
  expect(a.summary()).toEqual(b.summary());expect(a.track).toEqual(b.track);
  expect(a.track.every(p=>a.world.clear(p))).toBe(true);
  expect(a.distanceM).toBeGreaterThan(0);
 });
});
