import {describe,it,expect} from "vitest";
import {createSurveyGuidance,surveyGuidance} from "../lib/flightTrajectory";
import {createMotionMonitor,boundedGroundCommand,commitGroundCommand} from "../lib/groundRobustness";
import {interpolateRouteCom,buildHumanoidRoute,sampleHumanoidRoute,validLeg} from "../lib/humanoidRoute";
import {BALANCE_DT} from "../lib/humanoidBalance";

describe("three-system motion regressions",()=>{
 it("finishes an airborne endpoint without requesting ground contact or downward motion",()=>{
  const start={x:0,y:8,z:0},end={x:0,y:4,z:0},zero={x:0,y:0,z:0};
  const state=createSurveyGuidance();
  surveyGuidance(state,[start,end],start,zero,0,2,1/60);
  state.legElapsed=state.legDuration;
  const control=surveyGuidance(state,[start,end],{...end,y:4.01},zero,0,2,1/60,false,false);
  expect(state.index).toBe(2);expect(control.velocityTarget).toEqual(zero);
 });
 it("still requires a physical landing gate at the ground endpoint",()=>{
  const start={x:0,y:4,z:0},end={x:0,y:.18,z:0},zero={x:0,y:0,z:0};
  const state=createSurveyGuidance();
  surveyGuidance(state,[start,end],start,zero,0,2,1/60);
  state.legElapsed=state.legDuration;
  const control=surveyGuidance(state,[start,end],end,zero,0,2,1/60,false,false);
  expect(state.index).toBe(1);expect(control.velocityTarget.y).toBeLessThan(0);
  surveyGuidance(state,[start,end],end,zero,0,2,1/60,false,true);
  expect(state.index).toBe(2);
 });
 it("brakes before reversing and ramps the opposite request",()=>{
  const m=createMotionMonitor(7);m.previousCommand=24;
  expect(boundedGroundCommand(m,-24,0,1/60).speed).toBe(0);
  expect(boundedGroundCommand(m,-24,0,1/60).speed).toBeCloseTo(-80/60);
 });
 it("restarts from the actual filtered stop instead of an accumulated request",()=>{
  const m=createMotionMonitor(7);m.previousCommand=120;
  commitGroundCommand(m,0,0);
  expect(boundedGroundCommand(m,120,0,1/60).speed).toBeCloseTo(80/60);
  expect(boundedGroundCommand(m,NaN,0,1/60)).toEqual({speed:0,turn:0});
 });
 it("preserves COM knots and avoids overshoot with continuous interior velocity",()=>{
  const values=Float64Array.from([0,1,1.4,.8,2]);
  for(let i=0;i<values.length;i++)expect(interpolateRouteCom(values,i)).toBeCloseTo(values[i],12);
  for(let i=0;i<values.length-1;i++)for(let j=0;j<=100;j++){
   const p=interpolateRouteCom(values,i+j/100);
   expect(p).toBeGreaterThanOrEqual(Math.min(values[i],values[i+1])-1e-12);
   expect(p).toBeLessThanOrEqual(Math.max(values[i],values[i+1])+1e-12);
  }
  const e=1e-5;
  for(let i=1;i<values.length-1;i++){
   const at=interpolateRouteCom(values,i),left=(at-interpolateRouteCom(values,i-e))/e,right=(interpolateRouteCom(values,i+e)-at)/e;
   expect(Math.abs(left-right)).toBeLessThan(1e-3);
  }
 });
 it("samples the actual humanoid reference at inter-knot times with valid stance and IK",()=>{
  const plan=buildHumanoidRoute([{x:250,y:250},{x:295,y:250}]);if(!plan)throw Error("route");
  for(let i=0;i<plan.comX.length-1;i++){
   const p=sampleHumanoidRoute(plan,(i+.5)*BALANCE_DT);
   expect(p.legs.every(validLeg)).toBe(true);
   if(p.support!=="double")expect(p.lift[p.support==="left"?0:1]).toBe(0);
  }
 });
});
