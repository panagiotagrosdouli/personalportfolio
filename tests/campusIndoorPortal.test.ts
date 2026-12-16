import {describe,it,expect} from "vitest";
import {CampusIndoorWorld} from "../lib/campusIndoorWorld";
import {CampusIndoorPortal} from "../lib/campusIndoorPortal";
describe("continuous synthetic entry fixture",()=>{
 it("uses the same opening for range and body clearance, preserving the original sealed floor",()=>{
  const a=new CampusIndoorWorld(0,"open-entry"),b=new CampusIndoorWorld(0,"closed-entry"),original=new CampusIndoorWorld(0);
  expect(a.clear({x:.25,z:9.125})).toBe(true);expect(b.clear({x:.25,z:9.125})).toBe(false);expect(original.clear({x:-1,z:9.125})).toBe(false);
  expect(a.ray({x:-4.125,z:9.125},0)).toEqual({range:8,hit:false});
  expect(b.ray({x:-4.125,z:9.125},0)).toEqual({range:4.125,hit:true});
 });
 it("does not allow a closed portal to authorize crossing",()=>{
  const m=new CampusIndoorPortal("ideal","closed");
  while(!m.terminal&&m.steps<242)m.step();
  expect(m.stage).toBe("hold");expect(m.crossingRevision).toBeNull();expect(m.actualPosition.x).toBeLessThan(0);
 });
 it("keeps a single map and continuous bounded motion",()=>{
  const m=new CampusIndoorPortal("ideal","open"),map=m.map;
  for(let i=0;i<30&&!m.terminal;i++)m.step();
  expect(m.map).toBe(map);expect(m.map.revision).toBe(m.scans);expect(m.scans).toBeGreaterThan(0);
  expect(m.track.every((p,i)=>i===0||Math.hypot(p.x-m.track[i-1].x,p.z-m.track[i-1].z)<=.25000001)).toBe(true);
 });
});
