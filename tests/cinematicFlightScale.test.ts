import {describe,expect,it} from "vitest";
import {CINEMATIC_PREVIEW_TIME_SCALE,cinematicFlightScale,visibleFlightElapsed} from "../lib/experienceTiming";

describe("cinematic flight playback",()=>{
 it("uses physical-time pacing for first-visit and research flights",()=>{
  expect(cinematicFlightScale(true,true)).toBe(1);
  expect(cinematicFlightScale(false,true)).toBe(1);
  expect(cinematicFlightScale(false,false)).toBe(1);
  expect(visibleFlightElapsed(1/60,cinematicFlightScale(true,true))).toBeCloseTo(1/60,12);
 });
 it("preserves explicitly requested quick replay and bounded slow-frame progress",()=>{
  expect(cinematicFlightScale(true,false)).toBe(CINEMATIC_PREVIEW_TIME_SCALE);
  expect(visibleFlightElapsed(1/60,cinematicFlightScale(true,false))).toBeCloseTo(3/60,12);
  expect(visibleFlightElapsed(1,cinematicFlightScale(true,true))).toBeLessThanOrEqual(.12);
 });
});
