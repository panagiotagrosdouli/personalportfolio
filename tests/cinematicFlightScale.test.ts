import {describe,expect,it} from "vitest";
import {CINEMATIC_PREVIEW_TIME_SCALE,cinematicFlightScale,visibleFlightElapsed,flightTrackingElapsed} from "../lib/experienceTiming";
import {previewFrameUnderPressure} from "../lib/renderBudget";

describe("cinematic flight playback",()=>{
 it("keeps automatic flight at 3× and research at 1×",()=>{
  expect(cinematicFlightScale(true)).toBe(3);
  expect(cinematicFlightScale(false)).toBe(1);
  expect(visibleFlightElapsed(1/60,cinematicFlightScale(true))).toBeCloseTo(CINEMATIC_PREVIEW_TIME_SCALE/60,12);
 });
 it("tracks integrated movement rather than replaying stalled wall time",()=>{
  expect(flightTrackingElapsed(1/60,3/60)).toBeCloseTo(.05,12);
  expect(flightTrackingElapsed(1/60,0)).toBeCloseTo(1/60,12);
  expect(visibleFlightElapsed(1,cinematicFlightScale(true))).toBeLessThanOrEqual(.12);
  expect(flightTrackingElapsed(1,3)).toBe(.2);
 });
 it("detects preview pressure before the simulated frame cap while keeping research unchanged",()=>{
  expect(previewFrameUnderPressure(16.7,true)).toBe(false);
  expect(previewFrameUnderPressure(35,true)).toBe(true);
  expect(previewFrameUnderPressure(35,false)).toBe(false);
  expect(previewFrameUnderPressure(51,false)).toBe(true);
  expect(previewFrameUnderPressure(NaN,true)).toBe(false);
 });
});
