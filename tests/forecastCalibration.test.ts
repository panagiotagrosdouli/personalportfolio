import {describe,it,expect} from "vitest";
import {calibrationTrial,conformalScale,runCalibrationStudy,trajectoryScore,wilson} from "../lib/forecastCalibration";

describe("offline sampled-path calibration",()=>{
 it("uses the finite-sample quantile and never contracts baseline radii",()=>{
  expect(conformalScale([1,2,3,4,5,6,7,8,9],.2)).toBe(8);
  expect(conformalScale(Array(20).fill(.2))).toBe(1);
  expect(conformalScale([1],.1)).toBeNull();
  expect(conformalScale([NaN])).toBeNull();
 });
 it("reproduces observations and retains physical future timestamps under speed shift",()=>{
  expect(calibrationTrial(123)).toEqual(calibrationTrial(123));
  expect(calibrationTrial(123,1.3).robot).toEqual(calibrationTrial(123).robot);
  expect(calibrationTrial(123,1.3).truth).not.toEqual(calibrationTrial(123).truth);
  const t=calibrationTrial(123);
  expect(t.truth).toHaveLength(9);
  if(t.models["nominal-cv"])expect(trajectoryScore(t,"nominal-cv",2)).toBeGreaterThanOrEqual(0);
 });
 it("keeps disjoint calibration seeds, matched populations and honest denominators",()=>{
  const result=runCalibrationStudy(50);
  expect(result.calibrationSeeds[1]).toBeLessThan(result.testSeeds[0]);
  expect(result.rows).toHaveLength(90);
  for(const r of result.rows){
   expect(r.usable).toBeLessThanOrEqual(r.total);
   expect(r.covered).toBeLessThanOrEqual(r.usable);
   expect(r.falseCertificate).toBeLessThanOrEqual(r.certified);
   expect(r.unnecessaryHold).toBeLessThanOrEqual(r.truthClear);
   if(r.calibrated&&r.multiplier!==null){
    const baseline=result.rows.find(x=>x.model===r.model&&x.horizon===r.horizon&&x.speed===r.speed&&!x.calibrated)!;
    expect(r.covered).toBeGreaterThanOrEqual(baseline.covered);
    expect(r.certified).toBeLessThanOrEqual(baseline.certified);
   }
  }
  expect(wilson(0,0)).toBeNull();
 });
});
