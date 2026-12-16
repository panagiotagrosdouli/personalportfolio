import {describe,it,expect} from "vitest";
import {CampusIndoorConnected} from "../lib/campusIndoorConnected";
describe("aerial entry task observation",()=>{
 it("does not start ground mapping before aerial evidence",()=>{
  const r=new CampusIndoorConnected(6109,"open",true);
  expect(r.stage).toBe("aerial");for(let i=0;i<5;i++)r.step();
  expect(r.portal.map.revision).toBe(0);expect(r.handoff).toBeNull();
 });
 it("closed opening cannot authorize a ground mission",()=>{
  const r=new CampusIndoorConnected(6109,"closed",true);
  while(r.stage==="aerial"&&r.steps<1202)r.step();
  expect(r.stage).toBe("hold");expect(r.aerial?.receipt).toBeNull();expect(r.portal.scans).toBe(0);
 });
 it("keeps ground evidence separate even after a candidate observation",()=>{
  const r=new CampusIndoorConnected(6109,"open",true);
  while(r.stage==="aerial"&&r.steps<1202)r.step();
  expect(["entry","hold"]).toContain(r.stage);expect(r.portal.map.revision).toBe(0);
  if(r.stage==="entry"){expect(r.aerial?.receipt?.revision).toBe(16);expect(r.aerial?.plantRejectedSegments).toBe(0);}
 });
});
