import { describe,it,expect } from "vitest";
import { Vector3 } from "three";
import { createRotorMotorState, limitVelocityStep, stepRotorMotor } from "./dronePhysics";
describe("illustrative drone acceleration",()=>{
 it("bounds vector acceleration in any direction",()=>{const v=new Vector3();limitVelocityStep(v,new Vector3(3,4,0),.1,10);expect(v.length()).toBeCloseTo(1);expect(v.x).toBeCloseTo(.6);});
 it("does not overshoot a target or advance at zero dt",()=>{const v=new Vector3(1,0,0),t=new Vector3(2,0,0);limitVelocityStep(v,t,0,10);expect(v.x).toBe(1);limitVelocityStep(v,t,1,10);expect(v.equals(t)).toBe(true);});
});
describe("frame-rate-independent rotor response",()=>{
 it("accelerates and decelerates toward commanded speed without an instantaneous jump",()=>{
  const state=createRotorMotorState();
  stepRotorMotor(state,1,.1);
  expect(state.angularVelocity).toBeGreaterThan(0);
  expect(state.angularVelocity).toBeLessThan(2*Math.PI*35);
  const spinningSpeed=state.angularVelocity;
  stepRotorMotor(state,0,.1);
  expect(state.angularVelocity).toBeLessThan(spinningSpeed);
  expect(state.angularVelocity).toBeGreaterThan(0);
 });
 it("produces the same phase and speed for equal elapsed time at different frame rates",()=>{
  const at30=createRotorMotorState();
  const at60=createRotorMotorState();
  for(let i=0;i<30;i++)stepRotorMotor(at30,.72,1/30);
  for(let i=0;i<60;i++)stepRotorMotor(at60,.72,1/60);
  expect(at30.angularVelocity).toBeCloseTo(at60.angularVelocity,8);
  expect(at30.phase).toBeCloseTo(at60.phase,8);
 });
 it("clamps throttle and leaves the rotor unchanged at zero elapsed time",()=>{
  const state=createRotorMotorState();
  stepRotorMotor(state,2,.1);
  const phase=state.phase,speed=state.angularVelocity;
  stepRotorMotor(state,-1,0);
  expect(state.phase).toBe(phase);
  expect(state.angularVelocity).toBe(speed);
 });
});
