import {describe,it,expect} from "vitest";
import {createGroundDrive,stepGroundDrive,SCENE_SCALE} from "../lib/portfolioSlam";
import {resolveWheelContact,WHEEL_NORMAL_FORCE,MAX_WHEEL_TORQUE,GROUND_MASS,GROUND_TRACK,GROUND_YAW_INERTIA} from "../lib/groundMechanics";
describe("differential drive contact dynamics",()=>{
 it("limits the contact force and shaft torque and satisfies chassis Newton–Euler balances",()=>{
  const drive=createGroundDrive(.08),dt=1/60;
  let previousLinear=0,previousAngular=0,encoder=0,actual=0;
  for(let i=0;i<120;i++){
   const m=stepGroundDrive(drive,140,1.1,dt);
   expect(Math.abs(drive.leftTraction)).toBeLessThanOrEqual(.08*WHEEL_NORMAL_FORCE+1e-10);
   expect(Math.abs(drive.rightTraction)).toBeLessThanOrEqual(.08*WHEEL_NORMAL_FORCE+1e-10);
   expect(Math.max(Math.abs(drive.leftTorque),Math.abs(drive.rightTorque))).toBeLessThanOrEqual(MAX_WHEEL_TORQUE+1e-10);
   expect(GROUND_MASS*(m.linear-previousLinear)*SCENE_SCALE/dt).toBeCloseTo(drive.leftTraction+drive.rightTraction,8);
   expect(GROUND_YAW_INERTIA*(m.angular-previousAngular)/dt).toBeCloseTo((drive.leftTraction-drive.rightTraction)*GROUND_TRACK/2,8);
   previousLinear=m.linear;previousAngular=m.angular;encoder+=m.encoderDistance;actual+=m.linear*dt;
  }
  expect(encoder).toBeGreaterThan(actual);
 });
 it("does not accelerate the chassis on frictionless ground",()=>{
  const d=createGroundDrive(0);for(let i=0;i<60;i++)stepGroundDrive(d,140,0,1/60);
  expect(d.left).toBeGreaterThan(0);expect(d.contactLeft).toBe(0);
  expect(resolveWheelContact(1,2,0,0,.8).speed).toBe(1);
 });
});
