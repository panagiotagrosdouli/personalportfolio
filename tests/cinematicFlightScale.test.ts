import {describe,expect,it} from "vitest";
import {CINEMATIC_PREVIEW_TIME_SCALE,CINEMATIC_FLIGHT_TIME_SCALE,cinematicFlightScale,visibleFlightElapsed,flightTrackingElapsed} from "../lib/experienceTiming";
import {previewFrameUnderPressure,fullCinematicDisplay,sharpCampusPixelRatio} from "../lib/renderBudget";

describe("cinematic flight playback",()=>{
 it("uses a gentler 1.5× flight, preserves 3× ground playback and 1× research",()=>{
  expect(cinematicFlightScale(true)).toBe(1.5);
  expect(CINEMATIC_PREVIEW_TIME_SCALE).toBe(3);
  expect(visibleFlightElapsed(1/60,cinematicFlightScale(true))).toBeLessThan(visibleFlightElapsed(1/60,CINEMATIC_PREVIEW_TIME_SCALE));
  expect(cinematicFlightScale(false)).toBe(1);
  expect(visibleFlightElapsed(1/60,cinematicFlightScale(true))).toBeCloseTo(CINEMATIC_FLIGHT_TIME_SCALE/60,12);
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

it("starts accelerated and real-time flight with the same full cinematic display settings",()=>{
 const settings=fullCinematicDisplay();
 expect(settings).toEqual({antialias:true,powerPreference:"high-performance",rasterCeiling:2,rasterBudget:4000000,shadows:true,shadowIntervalMs:120});
 for(const automatic of [true,false]){
  const scale=cinematicFlightScale(automatic);
  expect(visibleFlightElapsed(1/60,scale)).toBeCloseTo(scale/60,12);
  expect(sharpCampusPixelRatio(390,844,3,settings.rasterCeiling,settings.rasterBudget)).toBe(2);
 }
});
