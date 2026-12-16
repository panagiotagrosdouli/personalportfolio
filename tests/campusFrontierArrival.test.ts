import {describe,it,expect} from "vitest";
import {CampusFrontierArrival,frontierApproachSpeed} from "../lib/campusFrontierArrival";
describe("frontier arrival evidence",()=>{
 it("requires three distinct measured stopped observations and resets on motion",()=>{
  const a=new CampusFrontierArrival();
  expect(a.observe(1,1,.4,true,.5,0)).toBe("settling");
  expect(a.observe(2,1.2,.3,true,0,0)).toBe("settling");
  expect(a.observe(2,1.2,.3,true,0,0)).toBe("settling");
  expect(a.observe(3,1.4,.3,true,0,.2)).toBe("settling");
  expect(a.observe(4,1.6,.3,true,0,0)).toBe("settling");
  expect(a.observe(5,1.8,.3,true,0,0)).toBe("settling");
  expect(a.observe(6,2,.3,true,0,0)).toBe("settled");
  a.reset();expect(a.observe(7,2.2,.3,true,0,0)).toBe("settling");
 });
 it("does not accept an invalidated footprint, oscillation, or malformed measurement",()=>{
  const a=new CampusFrontierArrival();
  expect(a.observe(1,1,.2,false,0,0)).toBe("blocked");
  a.reset();expect(a.observe(2,2,.4,true,.1,0)).toBe("settling");
  expect(a.observe(3,3,.6,true,.1,0)).toBe("approach");
  expect(a.observe(4,7.2,.3,true,.1,0)).toBe("timeout");
  expect(a.observe(5,8,NaN,true,0,0)).toBe("blocked");
 });
 it("limits approach commands monotonically without bypassing the original stop region",()=>{
  expect(frontierApproachSpeed(.3,1.25)).toBe(0);
  expect(frontierApproachSpeed(.45,1.25)).toBeGreaterThan(0);
  expect(frontierApproachSpeed(.45,1.25)).toBeLessThan(frontierApproachSpeed(1,1.25));
  expect(frontierApproachSpeed(5,1.25)).toBe(1.25);
  expect(frontierApproachSpeed(NaN,1.25)).toBe(0);
 });
});
