import {describe,it,expect} from "vitest";
import {rotorExposure} from "../lib/rotorExposure";
describe("display-only rotor exposure",()=>{
 it("shows stationary blades and fades them as angular sweep increases",()=>{
  expect(rotorExposure(0)).toEqual({sharpOpacity:1,sweepOpacity:0,sweptAngle:0});
  let previous=1;
  for(let speed=0;speed<=220;speed+=5){
   const r=rotorExposure(speed);
   expect(r.sharpOpacity).toBeLessThanOrEqual(previous);
   expect(r.sweepOpacity).toBeGreaterThanOrEqual(0);
   expect(r.sweepOpacity).toBeLessThanOrEqual(.16);
   previous=r.sharpOpacity;
  }
  expect(rotorExposure(220).sharpOpacity).toBe(0);
  expect(rotorExposure(-220)).toEqual(rotorExposure(220));
 });
});
