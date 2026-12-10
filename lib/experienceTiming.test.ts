import {describe,it,expect} from "vitest";
import {createQuadrotorDynamicsState,stepQuadrotorDynamics,createRotorMotorState,stepRotorMotor} from "./dronePhysics";
import {CINEMATIC_PREVIEW_TIME_SCALE,simulationElapsed,acceptSimulationDemand,boundedSurveyElapsed,visibleFlightElapsed,landingHoldElapsed,landingHandoffReady,LANDING_HOLD_SECONDS} from "./experienceTiming";

describe("cinematic simulation timing",()=>{
 it("uses an explicit preview playback factor without changing physics steps",()=>{
  expect(CINEMATIC_PREVIEW_TIME_SCALE).toBe(3);
  const normal=createQuadrotorDynamicsState(),preview=createQuadrotorDynamicsState();
  for(let i=0;i<42;i++)stepQuadrotorDynamics(normal,{forward:0,right:0,climb:0,yaw:0},1/60);
  for(let i=0;i<14;i++)stepQuadrotorDynamics(preview,{forward:0,right:0,climb:0,yaw:0},simulationElapsed(1/60,CINEMATIC_PREVIEW_TIME_SCALE));
  expect(preview.simulationTime).toBe(normal.simulationTime);
  expect(preview.position).toEqual(normal.position);
  expect(preview.velocity).toEqual(normal.velocity);
 });
 it("limits accelerated survey displacement on a slow rendering frame without changing ordinary cadence",()=>{
  expect(boundedSurveyElapsed(1/60,2)).toBeCloseTo(1/30);
  expect(boundedSurveyElapsed(1/60,CINEMATIC_PREVIEW_TIME_SCALE)).toBeCloseTo(1/20);
  expect(boundedSurveyElapsed(.2,CINEMATIC_PREVIEW_TIME_SCALE)).toBe(.2);
  expect(boundedSurveyElapsed(.2,2)).toBe(.2);
  expect(boundedSurveyElapsed(.8,2)).toBe(.2);
  expect(boundedSurveyElapsed(.05,1)).toBeCloseTo(.05);
  expect(boundedSurveyElapsed(Number.NaN,2)).toBe(0);
 });
 it("waits for visible touchdown settling and actual motor rundown before handoff",()=>{
  const motors=Array.from({length:4},()=>({...createRotorMotorState(),angularVelocity:180}));
  expect(landingHoldElapsed(0,30)).toBe(.2);
  expect(landingHoldElapsed(.2,NaN)).toBe(.2);
  expect(landingHandoffReady(LANDING_HOLD_SECONDS,[0,0,0,40])).toBe(false);
  expect(landingHandoffReady(LANDING_HOLD_SECONDS,[0,0,0])).toBe(false);
  let hold=0;
  for(let i=0;i<80;i++){
   for(const motor of motors)stepRotorMotor(motor,0,1/60);
   hold=landingHoldElapsed(hold,1/60);
   if(i<45)expect(landingHandoffReady(hold,motors.map(m=>m.angularVelocity))).toBe(false);
  }
  expect(landingHandoffReady(hold,motors.map(m=>m.angularVelocity))).toBe(true);
 });
 it("bounds newly accepted work without deleting queued and in-flight work",()=>{
  expect(acceptSimulationDemand(10,.5,.25)).toBeCloseTo(.25);
  expect(acceptSimulationDemand(.2,1,0)).toBe(0);
  expect(acceptSimulationDemand(.2,0,0)).toBeCloseTo(.2);
 });
 it("rejects negative and non-finite elapsed times and scales",()=>{
  expect(simulationElapsed(-1,3)).toBe(0);
  expect(simulationElapsed(Number.NaN,3)).toBe(0);
  expect(simulationElapsed(1,Number.NaN)).toBe(1);
 });
});

import {completedMapHoldElapsed,SLAM_COMPLETION_HOLD_SECONDS} from "./experienceTiming";
it("keeps the finished map visible for a bounded presentation interval without jumping on slow frames",()=>{expect(completedMapHoldElapsed(0,10)).toBe(.25);expect(completedMapHoldElapsed(.4,0)).toBe(.4);expect(completedMapHoldElapsed(.4,NaN)).toBe(.4);let elapsed=0;for(let i=0;i<100;i++)elapsed=completedMapHoldElapsed(elapsed,1/60);expect(elapsed).toBe(SLAM_COMPLETION_HOLD_SECONDS);});

it("bounds visible flight advancement on dropped frames independently of touchdown timing",()=>{expect(visibleFlightElapsed(1/60,3)).toBeCloseTo(.05);expect(visibleFlightElapsed(.05,1)).toBeCloseTo(.05);expect(visibleFlightElapsed(.4,3)).toBe(.12);expect(visibleFlightElapsed(NaN,3)).toBe(0);});
