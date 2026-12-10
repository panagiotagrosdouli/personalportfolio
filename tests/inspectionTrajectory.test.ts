import {describe,it,expect} from "vitest";
import {minimumJerkDuration,minimumJerkProgress,createSurveyGuidance,surveyGuidance} from "../lib/flightTrajectory";
describe("autonomous inspection reference",()=>{
 it("bounds the analytic rest-to-rest reference speed, acceleration and jerk",()=>{
  for(const d of [2,3,6,12]){
   const t=minimumJerkDuration(d,2,1.5,4);
   expect(1.875*d/t).toBeLessThanOrEqual(2+1e-10);
   expect(5.78*d/t**2).toBeLessThanOrEqual(1.5+1e-10);
   expect(60*d/t**3).toBeLessThanOrEqual(4+1e-10);
   expect(minimumJerkProgress(0,t)).toMatchObject({position:0,velocity:0,acceleration:0});
   expect(minimumJerkProgress(t,t)).toMatchObject({position:1,velocity:0,acceleration:0});
  }
 });
 it("starts a horizontal inspection from a smooth bounded reference",()=>{
  const state=createSurveyGuidance(),start={x:0,y:5.8,z:0},target={x:4,y:5.8,z:0},landing={x:0,y:.18,z:0};
  const command=surveyGuidance(state,[start,target,landing],start,{x:0,y:0,z:0},0,2,1/60,true);
  expect(state.legDuration).toBeGreaterThan(2);
  expect(command.velocityTarget.x).toBeGreaterThan(0);
  expect(command.velocityTarget.x).toBeLessThan(.01);
  expect(Math.abs(command.accelerationFeedforward.x)).toBeLessThan(.1);
  expect(state.index).toBe(1);
 });
});
