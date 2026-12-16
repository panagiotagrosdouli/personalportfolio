import {describe,it,expect} from "vitest";
import {CampusIndoorMission} from "../lib/campusIndoorMission";
import {IndoorLocalization,indoorCovarianceFloor} from "../lib/campusIndoorLocalization";
import {SCENE_SCALE} from "../lib/portfolioSlam";
import {normalizedSquaredError} from "../lib/slamFusion";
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

describe("conservative indoor covariance and clearance",()=>{
 it("adds a positive diagonal correction without inventing a pose observation",()=>{
  const p=[[4,2,.001],[2,4,0],[.001,0,.0001]],q=indoorCovarianceFloor(p);
  expect(q[0][0]-p[0][0]).toBeGreaterThan(0);
  expect(q[0][1]).toBe(p[0][1]);expect(q[0][2]).toBe(p[0][2]);
  expect((q[0][0]-q[0][1])*SCENE_SCALE**2).toBeCloseTo(.06**2);
  expect(q[2][2]).toBeCloseTo(.025**2);
  expect(normalizedSquaredError([0,0,0],q)).toBe(0);
  expect(p[0][0]).toBe(4);
 });
 it("isolates the clearance and covariance ablations",()=>{
  const a=new CampusIndoorMission(0,"estimated",6109),b=new CampusIndoorMission(0,"estimated-buffered",6109),c=new CampusIndoorMission(0,"estimated-conservative",6109);
  expect(b.planningRadius).toBe(.68);expect(c.planningRadius).toBeGreaterThanOrEqual(.68);
  expect(a.localization?.conservative).toBe(false);expect(b.localization?.conservative).toBe(false);expect(c.localization?.conservative).toBe(true);
  expect(c.localization?.uncertaintyM).toBeGreaterThanOrEqual(.119999);
  expect(a.localization?.position).toEqual(c.localization?.position);
 });
});
