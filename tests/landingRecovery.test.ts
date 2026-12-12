import {describe,it,expect} from "vitest";
import {createLandingRecovery,landingRecoveryDecision,LANDING_RECOVERY_BUDGET_S} from "../lib/landingRecovery";
import type {LandingAssessment} from "../lib/landingAssessment";
const stale:LandingAssessment={status:"hold",reason:"stale-observations",tested:1,scanTime:1};
const candidate:LandingAssessment={status:"candidate",tested:1,scanTime:2,candidate:{x:0,z:0,coverage:1,slopeDeg:0,reliefM:0,uncertaintyM:.2,clearanceM:1.7,score:1}};
describe("bounded landing recovery",()=>{
 it("brakes during stale evidence and restarts only after a new candidate",()=>{
  const state=createLandingRecovery();
  expect(landingRecoveryDecision(state,stale,.25,false)).toBe("brake");
  expect(landingRecoveryDecision(state,candidate,.25,false)).toBe("restart-leg");
  expect(landingRecoveryDecision(state,candidate,.25,false)).toBe("continue");
  expect(state.usedSeconds).toBe(.25);
 });
 it("enforces cumulative budget across repeated dropouts",()=>{
  const state=createLandingRecovery();
  for(let i=0;i<LANDING_RECOVERY_BUDGET_S/.25;i++){
   expect(landingRecoveryDecision(state,stale,.25,false)).toBe("brake");
   expect(landingRecoveryDecision(state,candidate,.25,false)).toBe("restart-leg");
  }
  expect(landingRecoveryDecision(state,stale,.25,false)).toBe("abort");
 });
 it("does not recover contact, unsafe terrain, missing evidence or invalid time",()=>{
  const state=createLandingRecovery();
  expect(landingRecoveryDecision(state,stale,.25,true)).toBe("abort");
  for(const reason of ["uncertainty","no-eligible-patch","insufficient-observations"] as const)expect(landingRecoveryDecision(state,{...stale,reason},.25,false)).toBe("abort");
  expect(landingRecoveryDecision(state,undefined,.25,false)).toBe("abort");
  expect(landingRecoveryDecision(state,stale,NaN,false)).toBe("abort");
  expect(state.usedSeconds).toBe(0);
 });
});
