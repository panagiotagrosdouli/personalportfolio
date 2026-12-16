import {describe,it,expect} from "vitest";
import {CampusIndoorMultifloor} from "../lib/campusIndoorMultifloor";
import {indoorWalkingReference,prepareIndoorWalking} from "../lib/campusIndoorHumanoid";
describe("indoor measured-map humanoid handoff",()=>{
 it("rejects unobserved, incomplete or unavailable floor maps",()=>{
  const run=new CampusIndoorMultifloor();
  for(const floor of [0,1] as const){const r=indoorWalkingReference(run,floor,true);expect(r.status).toBe("hold");expect(r.route).toEqual([]);expect(r.map).toBeNull();}
  expect(run.ground.map.revision).toBe(0);expect(prepareIndoorWalking(run,0).playback).toBeNull();
 });
 it("does not mutate the accepted floor maps during reference planning",()=>{
  const run=new CampusIndoorMultifloor(6109);
  while(!run.terminal&&run.steps<7002)run.step();
  expect(run.stage).toBe("reference-complete");
  const g=run.ground.map.revision,u=run.upper?.map.revision;
  for(const floor of [0,1] as const){
   const {receipt:r,playback}=prepareIndoorWalking(run,floor);
   expect(!!playback).toBe(r.status==="reference-ready");if(playback)expect(playback.plan.duration).toBe(r.durationS);
   expect(r.map?.floor).toBe(floor);expect(r.map?.kind).toBe("online");
   if(r.status==="reference-ready"){expect(r.distanceM).toBeGreaterThan(0);expect(r.plantInvalidSamples).toBe(0);expect(r.evidence?.endpointErrorM).toBeLessThanOrEqual(.025);}
  }
  expect(run.ground.map.revision).toBe(g);expect(run.upper?.map.revision).toBe(u);
 },30000);
});
