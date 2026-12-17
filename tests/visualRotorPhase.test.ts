import {describe,it,expect} from "vitest";
import {visualRotorPhase} from "../lib/dronePhysics";
describe("visual quadrotor phase convention",()=>{
 it("uses opposing adjacent rotor directions in the plant motor order",()=>{
  const motor={phase:1.2,angularVelocity:30};
  expect([0,1,2,3].map(i=>visualRotorPhase(i,motor))).toEqual([1.2,-1.2,-1.2,1.2]);
  expect(motor.phase).toBe(1.2);
  expect(visualRotorPhase(4,motor)).toBe(0);
  expect(visualRotorPhase(0,undefined)).toBe(0);
 });
});
