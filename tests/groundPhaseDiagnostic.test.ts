import {describe,expect,it} from "vitest";
import {createGroundPhaseDiagnostic,recordGroundPhaseTick} from "../lib/groundMissionStudy";

describe("offline ground phase diagnostics",()=>{
 it("partitions rotation requests by realized angular velocity and sums event deltas",()=>{
  const stats=createGroundPhaseDiagnostic();
  recordGroundPhaseTick(stats,{speed:0,turn:1},.4,0,0,0);
  recordGroundPhaseTick(stats,{speed:0,turn:-1},0,1,0,0);
  recordGroundPhaseTick(stats,{speed:0,turn:-1},.4,0,1,0);
  recordGroundPhaseTick(stats,{speed:5,turn:1},.4,0,0,1);
  recordGroundPhaseTick(stats,{speed:0,turn:0},0,0,0,0);
  expect(stats).toEqual({ticks:5,translationRequestedTicks:1,rotationOnlyRequestedTicks:3,rotationOnlyRealizedTicks:1,rotationOnlyStationaryTicks:1,rotationOnlyOppositeTicks:1,pedestrianInfeasibleTicks:1,pedestrianStaleHoldTicks:1,contactBlockedTicks:1});
  expect(stats.rotationOnlyRealizedTicks+stats.rotationOnlyStationaryTicks+stats.rotationOnlyOppositeTicks).toBe(stats.rotationOnlyRequestedTicks);
 });
 it("keeps independent phase counters isolated",()=>{
  const explore=createGroundPhaseDiagnostic(),returning=createGroundPhaseDiagnostic();
  recordGroundPhaseTick(returning,{speed:0,turn:1},.05,1,0,0);
  expect(explore.ticks).toBe(0);
  expect(returning.rotationOnlyStationaryTicks).toBe(1);
 });
});
