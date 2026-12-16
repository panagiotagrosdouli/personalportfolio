import {describe,it,expect} from "vitest";
import {CampusIndoorMission,evaluateIndoorCoverage} from "../lib/campusIndoorMission";
describe("indoor retrospective evidence",()=>{
 it("archives detached accepted scans without changing the paired live experiment",()=>{
  const a=new CampusIndoorMission(0,"estimated-fine-replan",6109),b=new CampusIndoorMission(0,"estimated-fine-loop",6109);
  for(let i=0;i<20;i++){a.step();b.step();}
  expect(b.position).toEqual(a.position);expect(b.map.revision).toBe(a.map.revision);
  expect(b.map.counts).toEqual(a.map.counts);expect(b.summary().archivedScans).toBe(b.scans);
  expect(b.refinedMap).toBeUndefined();expect(b.summary().refinementStatus).toBe("collecting");
  const frame=b.localization?.acceptedFrame();expect(frame).toBeDefined();
  if(frame){frame.pose.x=999;expect(b.localization?.acceptedFrame()?.pose.x).not.toBe(999);}
  expect(evaluateIndoorCoverage(a)).toEqual(evaluateIndoorCoverage(b));
 });
});
