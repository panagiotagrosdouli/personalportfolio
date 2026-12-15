import {describe,it,expect} from "vitest";
import {captureHoldTarget,positionHoldCommand,type HoldEstimate} from "../lib/manualFlightAssist";
import {FixedSurveyClock,SURVEY_CONTROL_STEP} from "../lib/fixedSurveyClock";
import {createQuadrotorDynamicsState,stepQuadrotorDynamics,campusWind} from "../lib/dronePhysics";

const estimate:HoldEstimate={position:{x:2,y:5,z:3},velocity:{x:0,y:0,z:0},yaw:.4,uncertaintyM:.5};
describe("manual flight position assist",()=>{
 it("copies the estimated position and heading, rather than a mutable truth reference",()=>{
  const input={...estimate,position:{...estimate.position}};
  const target=captureHoldTarget(input)!;
  input.position.x+=10;
  expect(target.position).toEqual(estimate.position);
  expect(target.yaw).toBe(.4);
 });
 it("issues bounded commands toward the captured estimate and preserves heading",()=>{
  const target=captureHoldTarget(estimate)!;
  const command=positionHoldCommand(target,{...estimate,position:{x:12,y:9,z:13}})!;
  expect(command.velocityTarget.x).toBeLessThan(0);
  expect(command.velocityTarget.z).toBeLessThan(0);
  expect(Math.hypot(command.velocityTarget.x,command.velocityTarget.z)).toBeCloseTo(1.8);
  expect(command.velocityTarget.y).toBe(-.8);
  expect(command.yawTarget).toBe(.4);
  expect(positionHoldCommand(target,estimate)?.velocityTarget).toEqual({x:0,y:0,z:0});
 });
 it("does not capture or continue assisted hold using unusable localization",()=>{
  const target=captureHoldTarget(estimate)!;
  for(const bad of [undefined,{...estimate,uncertaintyM:2.1},{...estimate,uncertaintyM:NaN},{...estimate,position:{...estimate.position,y:.18}},{...estimate,velocity:{x:NaN,y:0,z:0}}]){
   expect(captureHoldTarget(bad)).toBeUndefined();
   expect(positionHoldCommand(target,bad)).toBeUndefined();
  }
 });
 it("uses the same physical trajectory for different render rates under fixed-step manual commands",()=>{
  const run=(frames:number[])=>{
   const clock=new FixedSurveyClock(),body=createQuadrotorDynamicsState({x:0,y:5,z:0});
   for(const dt of frames)for(let tick=0,n=clock.advance(dt);tick<n;tick++){
    stepQuadrotorDynamics(body,{forward:.4,right:.1,climb:0,yaw:.15,environment:{wind:campusWind(body.position,body.simulationTime),groundHeight:.18,distributedGear:true}},SURVEY_CONTROL_STEP);
   }
   expect(body.simulationTime).toBeCloseTo(2,8);
   return body;
  };
  const expected=run(Array(120).fill(1/60));
  for(const schedule of [Array(60).fill(1/30),Array(240).fill(1/120),Array.from({length:40},()=>[.007,.013,.03]).flat()]){
   const actual=run(schedule);
   expect(actual.position).toEqual(expected.position);
   expect(actual.velocity).toEqual(expected.velocity);
   expect(actual.motors).toEqual(expected.motors);
   expect(actual.energyUsedWh).toBe(expected.energyUsedWh);
  }
 });
});
