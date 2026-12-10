import { describe,it,expect } from "vitest";
import { Vector3 } from "three";
import { createQuadrotorDynamicsState, createRotorMotorState, limitVelocityStep, modeledRotorPower, ROTOR_MAX_ANGULAR_SPEED, stepQuadrotorDynamics, stepRotorMotor } from "./dronePhysics";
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
describe("manual quadrotor dynamics",()=>{
 it("holds altitude near the hover thrust balance",()=>{
  const state=createQuadrotorDynamicsState({x:0,y:8,z:0});
  state.motor.angularVelocity=ROTOR_MAX_ANGULAR_SPEED*.682;
  for(let i=0;i<240;i++)stepQuadrotorDynamics(state,{forward:0,right:0,climb:0,yaw:0},1/120);
  expect(state.position.y).toBeCloseTo(8,1);
  expect(state.velocity.y).toBeCloseTo(0,1);
 });
 it("accelerates forward by tilting, then slows under aerodynamic drag",()=>{
  const state=createQuadrotorDynamicsState({x:0,y:8,z:0});
  state.motor.angularVelocity=ROTOR_MAX_ANGULAR_SPEED*.682;
  for(let i=0;i<120;i++)stepQuadrotorDynamics(state,{forward:1,right:0,climb:0,yaw:0},1/120);
  expect(state.position.z).toBeLessThan(0);
  expect(state.pitch).toBeLessThan(0);
  const forwardSpeed=Math.abs(state.velocity.z);
  for(let i=0;i<360;i++)stepQuadrotorDynamics(state,{forward:0,right:0,climb:0,yaw:0},1/120);
  expect(Math.abs(state.velocity.z)).toBeLessThan(forwardSpeed);
 });
 it("brakes horizontal and vertical momentum with counter-tilt and collective control",()=>{
  const coasting=createQuadrotorDynamicsState({x:0,y:8,z:0});
  const braking=createQuadrotorDynamicsState({x:0,y:8,z:0});
  coasting.motor.angularVelocity=braking.motor.angularVelocity=ROTOR_MAX_ANGULAR_SPEED*.682;
  for(let i=0;i<120;i++){
   stepQuadrotorDynamics(coasting,{forward:1,right:0,climb:0,yaw:0},1/120);
   stepQuadrotorDynamics(braking,{forward:1,right:0,climb:0,yaw:0},1/120);
  }
  for(let i=0;i<120;i++){
   stepQuadrotorDynamics(coasting,{forward:0,right:0,climb:0,yaw:0},1/120);
   stepQuadrotorDynamics(braking,{forward:0,right:0,climb:0,yaw:0,brake:true},1/120);
  }
  expect(Math.abs(braking.velocity.z)).toBeLessThan(Math.abs(coasting.velocity.z));
 });
 it("is deterministic across equivalent 30 Hz and 60 Hz render schedules",()=>{
  const at30=createQuadrotorDynamicsState({x:0,y:8,z:0});
  const at60=createQuadrotorDynamicsState({x:0,y:8,z:0});
  at30.motor.angularVelocity=at60.motor.angularVelocity=ROTOR_MAX_ANGULAR_SPEED*.682;
  for(let i=0;i<30;i++)stepQuadrotorDynamics(at30,{forward:.6,right:.2,climb:0,yaw:.3},1/30);
  for(let i=0;i<60;i++)stepQuadrotorDynamics(at60,{forward:.6,right:.2,climb:0,yaw:.3},1/60);
  for(const key of ["x","y","z"] as const){
   expect(at30.position[key]).toBeCloseTo(at60.position[key],6);
   expect(at30.velocity[key]).toBeCloseTo(at60.velocity[key],6);
  }
  expect(at30.yaw).toBeCloseTo(at60.yaw,6);
 });
});

describe("illustrative rotor electrical energy",()=>{
 it("uses a cubic speed-power law with electronics idle load",()=>{
  const motors=Array.from({length:4},()=>createRotorMotorState());
  expect(modeledRotorPower(motors)).toBe(12);
  for(const motor of motors)motor.angularVelocity=ROTOR_MAX_ANGULAR_SPEED/2;
  expect(modeledRotorPower(motors)).toBe(102);
 });
 it("integrates Wh at the physics step independently of rendering",()=>{
  const a=createQuadrotorDynamicsState(),b=createQuadrotorDynamicsState();
  const control={forward:0,right:0,climb:0,yaw:0};
  for(let i=0;i<30;i++)stepQuadrotorDynamics(a,control,1/30);
  for(let i=0;i<60;i++)stepQuadrotorDynamics(b,control,1/60);
  expect(a.energyUsedWh).toBeGreaterThan(0);
  expect(a.energyUsedWh).toBeCloseTo(b.energyUsedWh,8);
 });
});
