import {describe,it,expect} from "vitest";
import {Vector3} from "three";
import {surveyLapLength,timedSurveyCruise,timedSurveySpeed,SURVEY_MAX_SPEED,SURVEY_CORNER_SPEED,boundedSurveyStep,SURVEY_MAX_FRAME_DISTANCE} from "./timedSurvey";
describe("time-budgeted perimeter",()=>{
 it("excludes vertical legs from perimeter length",()=>{
  const route=[[0,0,0],[0,6,0],[10,6,0],[10,6,10],[0,6,10],[0,6,0],[0,0,0]].map(p=>new Vector3(...p));
  expect(surveyLapLength(route)).toBeCloseTo(40);
 });
 it("does not demand unlimited speed to meet the deadline",()=>{expect(timedSurveyCruise(500)).toBe(SURVEY_MAX_SPEED);});
 it("slows for corners and stops at gates",()=>{
  expect(timedSurveySpeed(100,0,100,18,false,0)).toBeCloseTo(SURVEY_CORNER_SPEED);
  expect(timedSurveySpeed(0,1,0,18,true,Infinity)).toBe(0);
  expect(timedSurveySpeed(10,1,10,18,true,Infinity)).toBeLessThanOrEqual(2);
 });
});

it("bounds visible motion after a slow render frame without speeding normal frames",()=>{
 expect(boundedSurveyStep(1.5,18)*18).toBeCloseTo(SURVEY_MAX_FRAME_DISTANCE);
 expect(boundedSurveyStep(1/60,18)).toBeCloseTo(1/60);
 expect(boundedSurveyStep(0,18)).toBe(0);
});
