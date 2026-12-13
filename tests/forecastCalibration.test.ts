import {describe,it,expect} from "vitest";
import {calibrationTrial,conformalScale,runCalibrationStudy,trajectoryScore,wilson,futureDisplacementErrors,type CalibrationTrial} from "../lib/forecastCalibration";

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

it("calculates future-only ADE and FDE without including the observed origin error",()=>{
 const trial:CalibrationTrial={seed:1,robot:{x:0,y:0},truth:[{x:0,y:0},{x:0,y:0},{x:0,y:0}],models:{"nominal-cv":{points:[{x:100,y:0},{x:3,y:4},{x:0,y:1}],radii:[1,1,1]}}};
 expect(futureDisplacementErrors(trial,"nominal-cv",.5)).toEqual({adeM:3,fdeM:1});
 expect(futureDisplacementErrors(trial,"acceleration",.5)).toBeNull();
 expect(futureDisplacementErrors(trial,"nominal-cv",2)).toBeNull();
 expect(futureDisplacementErrors(trial,"nominal-cv",.6)).toBeNull();
});
it("compares centre errors on identical available trials and exposes the unconditional availability-coverage fraction",()=>{
 const s=runCalibrationStudy(50);
 expect(s.commonForecastErrors).toHaveLength(45);
 for(const r of s.commonForecastErrors){
  const peers=s.commonForecastErrors.filter(p=>p.speed===r.speed&&p.horizon===r.horizon);
  expect(peers.every(p=>p.commonUsable===r.commonUsable)).toBe(true);
  expect(r.commonUsable).toBeLessThanOrEqual(s.rows.find(p=>p.model===r.model&&p.speed===r.speed&&p.horizon===r.horizon&&!p.calibrated)!.usable);
 }
 for(const r of s.rows){
  expect(r.availableAndCoveredFraction).toBe(r.covered/r.total);
  if(r.calibrated&&r.multiplier!==null){
   const b=s.rows.find(p=>p.model===r.model&&p.speed===r.speed&&p.horizon===r.horizon&&!p.calibrated)!;
   expect(r.meanAdeM).toBe(b.meanAdeM);
   expect(r.meanFinalErrorM).toBe(b.meanFinalErrorM);
  }
 }
});
