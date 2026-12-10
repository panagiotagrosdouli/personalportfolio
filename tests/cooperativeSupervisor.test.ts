import {describe,expect,it} from "vitest";
import {cooperativeAuthorization,cooperativeEvidence} from "../lib/cooperativeSupervisor";
import {createCampusEvidence} from "../lib/portfolioSlam";
import type {GroundMissionEvidence} from "../lib/autonomousGroundMission";
const ground:GroundMissionEvidence={phase:"hold",returnOutcome:"returned",explorationEnd:"budget",frontiersReached:1,frontiersRejected:0,home:{x:1,y:2},homeErrorUnits:1,elapsedSeconds:40};
describe("guarded cooperative handoff",()=>{
 it("requires selected landing, registered prior and successful estimated return",()=>{
  const aerial=createCampusEvidence();expect(cooperativeAuthorization(aerial,2,ground,50,.1).allowed).toBe(false);
  aerial.localRegistration={x:0,z:0,kind:"launch-area-schematic"};
  aerial.landing={status:"candidate",tested:1,scanTime:40,candidate:{x:0,z:0,coverage:1,slopeDeg:0,reliefM:0,uncertaintyM:.1,clearanceM:1.6,score:.9}};
  expect(cooperativeAuthorization(aerial,2,ground,50,.1).allowed).toBe(false);
  aerial.landingExecuted=true;
  expect(cooperativeAuthorization(aerial,0,ground,50,.1).allowed).toBe(false);
  expect(cooperativeAuthorization(aerial,2,{...ground,returnOutcome:"return-stalled"},50,.1).allowed).toBe(false);
  expect(cooperativeAuthorization(aerial,2,ground,5,.1).allowed).toBe(false);
  expect(cooperativeAuthorization(aerial,2,ground,50,.1).allowed).toBe(true);
  expect(cooperativeAuthorization(aerial,2,ground,50,.3).allowed).toBe(false);
  expect(cooperativeAuthorization(aerial,2,{...ground,homeErrorUnits:4},50,.1).allowed).toBe(false);
  expect(cooperativeEvidence(aerial,2,ground,50,40,undefined).humanoid).toBe("hold");
 });
});
