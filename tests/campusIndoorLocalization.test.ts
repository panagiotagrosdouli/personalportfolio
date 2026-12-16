import {describe,it,expect} from "vitest";
import {CampusIndoorMission} from "../lib/campusIndoorMission";
import {IndoorLocalization} from "../lib/campusIndoorLocalization";
import {CampusIndoorWorld} from "../lib/campusIndoorWorld";
describe("indoor estimated pose ablation",()=>{
 it("propagates noisy increments independently of absolute plant pose and is deterministic",()=>{
  const a=new IndoorLocalization({x:2,z:9},6109),b=new IndoorLocalization({x:2,z:9},6109);
  a.observeMotion(.25,.2);b.observeMotion(.25,.2);
  expect(a.summary()).toEqual(b.summary());expect(a.position.x).not.toBe(2.25);expect(a.uncertaintyM).toBeGreaterThan(0);
  const w=new CampusIndoorWorld(0);expect(a.scan(w,{x:2.245,z:9.05},.2,1).length).toBeGreaterThan(150);
  expect(a.summary().rmseM).not.toBeNull();
 });
 it("keeps the original ideal mode and clearance ablation separate",()=>{
  const a=new CampusIndoorMission(0),b=new CampusIndoorMission(0,"ideal-buffered"),e=new CampusIndoorMission(0,"estimated");
  expect(a.planningRadius).toBe(.48);expect(b.planningRadius).toBe(.68);
  expect(a.summary().localization).toBeNull();expect(b.summary().localization).toBeNull();
  for(let i=0;i<12;i++)e.step();
  expect(e.scans).toBeGreaterThan(0);expect(e.summary().localization).not.toBeNull();
  expect(e.map.counts.free).toBeGreaterThan(0);
 });
});
