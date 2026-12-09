import {describe,it,expect} from "vitest";
import {bodyRates,eulerRates,angularAcceleration,angularMomentum,attitudeTorque,groundContact,dragCoefficient,AIRFRAME_INERTIA} from "../lib/rigidBodyMechanics";
describe("coupled rigid-body mechanics",()=>{
 it("round trips rates and satisfies Euler rigid-body equation",()=>{
  const a={roll:.24,pitch:-.31,yaw:1.2},r={roll:.4,pitch:-.2,yaw:.7};
  const w=bodyRates(a,r),back=eulerRates(a,w);
  expect(back.roll).toBeCloseTo(r.roll,10);expect(back.pitch).toBeCloseTo(r.pitch,10);expect(back.yaw).toBeCloseTo(r.yaw,10);
  const dw=angularAcceleration(w,{x:0,y:0,z:0}),L=angularMomentum(w);
  // Torque-free rotational power and momentum magnitude are conserved instantaneously.
  expect(w.x*AIRFRAME_INERTIA.x*dw.x+w.y*AIRFRAME_INERTIA.y*dw.y+w.z*AIRFRAME_INERTIA.z*dw.z).toBeCloseTo(0,12);
  expect(L.x*AIRFRAME_INERTIA.x*dw.x+L.y*AIRFRAME_INERTIA.y*dw.y+L.z*AIRFRAME_INERTIA.z*dw.z).toBeCloseTo(0,12);
  const t=attitudeTorque({roll:0,pitch:0,yaw:0},{roll:0,pitch:0,yaw:0},{roll:2,pitch:3,yaw:4});
  expect(t.x).toBeCloseTo(3*AIRFRAME_INERTIA.x);expect(t.y).toBeCloseTo(4*AIRFRAME_INERTIA.y);expect(t.z).toBeCloseTo(-2*AIRFRAME_INERTIA.z);
 });
 it("satisfies a unilateral Coulomb impact and dissipates kinetic energy",()=>{
  const initial={x:3,y:-2,z:4},c=groundContact(initial,.65);
  expect(c.velocity.y).toBe(0);expect(c.tangentImpulse).toBeLessThanOrEqual(.65*c.normalImpulse);
  expect(Math.hypot(c.velocity.x,c.velocity.y,c.velocity.z)).toBeLessThan(Math.hypot(3,-2,4));
  expect(groundContact({x:1,y:.3,z:0}).velocity).toEqual({x:1,y:.3,z:0});
  expect(dragCoefficient(5)).toBeGreaterThan(dragCoefficient(0));
 });
});
