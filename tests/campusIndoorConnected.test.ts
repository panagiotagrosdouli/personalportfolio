import {describe,it,expect} from "vitest";
import {CampusIndoorConnected} from "../lib/campusIndoorConnected";
import {CampusIndoorPortal} from "../lib/campusIndoorPortal";
describe("continuous entry ownership",()=>{
 it("rejects initial and closed-entry continuation",()=>{
  const p=new CampusIndoorPortal("estimated","closed",6109,true);expect(p.takeContinuation()).toBeUndefined();
  const r=new CampusIndoorConnected(6109,"closed");while(!r.terminal&&r.steps<242)r.step();
  expect(r.stage).toBe("hold");expect(r.indoor).toBeUndefined();expect(r.portal.crossingRevision).toBeNull();
 });
 it("keeps the original map and estimator if the measured entry authorizes continuation",()=>{
  const r=new CampusIndoorConnected(6109);
  while(r.stage==="entry"&&r.steps<242)r.step();
  expect(["mapping","hold"]).toContain(r.stage);
  if(!r.indoor){expect(r.handoff).toBeNull();return;}
  const g=r.indoor.ground,revision=g.map.revision;
  expect(g.map).toBe(r.portal.map);expect(g.localization).toBe(r.portal.localization);
  expect(g.summary().archivedScans).toBe(revision);expect(r.portal.takeContinuation()).toBeUndefined();
  r.step();expect(g.map.revision).toBeGreaterThanOrEqual(revision);expect(g.summary().archivedScans).toBe(g.map.revision);
 });
});
