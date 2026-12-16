import {describe,it,expect} from "vitest";
import {createAirborneQuadrotorDynamicsState,createQuadrotorDynamicsState,stepQuadrotorDynamics} from "../lib/dronePhysics";
describe("airborne initial condition",()=>{
 it("starts at hover equilibrium without silently changing ground-start motor spool-up",()=>{
  const p={x:-3,y:1.5,z:9.125},ground=createQuadrotorDynamicsState(p),air=createAirborneQuadrotorDynamicsState(p);
  expect(ground.motors.every(m=>m.angularVelocity===0)).toBe(true);
  expect(air.motors.every(m=>m.angularVelocity>0)).toBe(true);
  for(let i=0;i<20;i++)stepQuadrotorDynamics(air,{forward:0,right:0,climb:0,yaw:0,yawTarget:0,velocityTarget:{x:0,y:0,z:0},environment:{groundHeight:0}},.1);
  expect(Math.abs(air.position.y-p.y)).toBeLessThan(.02);expect(Math.abs(air.velocity.y)).toBeLessThan(.02);
  expect(air.groundContactSteps).toBe(0);
 });
});
