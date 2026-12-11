import {describe,it,expect} from "vitest";
import {runFlightStudy} from "../lib/flightStudy";
import {SURVEY_YAW_RATE} from "../lib/flightTrajectory";
describe("paired physical flight study",()=>{
 it("retains all 18 cases and enforces the heading-reference rate",()=>{
  const results=runFlightStudy();
  console.log("QUADROTOR_FLIGHT_STUDY "+JSON.stringify(results));
  expect(results).toHaveLength(18);
  expect(results.every(r=>r.samples>0&&Number.isFinite(r.endpointErrorM)&&Number.isFinite(r.peakSampledJerkMps3))).toBe(true);
  for(const r of results){expect(r.peakCommandSampledJerkMps3).not.toBeNull();expect(r.peakCommandSampledJerkMps3!).toBeLessThanOrEqual(16+1e-6);expect(Math.max(r.peakFreeFlightSampledJerkMps3??0,r.peakContactAdjacentSampledJerkMps3??0)).toBeCloseTo(r.peakSampledJerkMps3);}
  for(const r of results.filter(r=>r.policy==="rate-limited"))expect(r.peakReferenceYawRateDegS).toBeLessThanOrEqual(SURVEY_YAW_RATE*180/Math.PI+1e-6);
  expect(results.find(r=>r.scenario==="campus-lap"&&r.windScale===1&&r.policy==="rate-limited")?.contactVerified).toBe(true);
 },30000);
});