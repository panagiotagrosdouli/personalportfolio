import {describe,expect,it} from "vitest";
import {createGroundPhaseDiagnostic,recordGroundPhaseTick,groundFusionOptions,resolveGroundStudySeed,GROUND_FUSION_HOLDOUT_SEEDS} from "../lib/groundMissionStudy";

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


it("changes only the intended estimator switches for each paired offline ablation",()=>{
 expect(groundFusionOptions("baseline")).toEqual({mappedProcessNoise:false,correlationAware:false});
 expect(groundFusionOptions("mapped-process")).toEqual({mappedProcessNoise:true,correlationAware:false});
 expect(groundFusionOptions("covariance-intersection")).toEqual({mappedProcessNoise:false,correlationAware:true});
 expect(groundFusionOptions("combined")).toEqual({mappedProcessNoise:true,correlationAware:true});
});


it("retains the original scenario seed and validates additional seeds without silently truncating",()=>{
 expect(resolveGroundStudySeed("nominal")).toBe(2026);
 expect(resolveGroundStudySeed("noisy-lidar")).toBe(4017);
 expect(resolveGroundStudySeed("low-traction")).toBe(8041);
 for(const seed of GROUND_FUSION_HOLDOUT_SEEDS)expect(resolveGroundStudySeed("nominal",seed)).toBe(seed);
 for(const seed of [NaN,Infinity,-1,1.5,2**32])expect(()=>resolveGroundStudySeed("nominal",seed)).toThrow("Invalid ground study seed");
 expect(new Set(GROUND_FUSION_HOLDOUT_SEEDS).size).toBe(GROUND_FUSION_HOLDOUT_SEEDS.length);
});
