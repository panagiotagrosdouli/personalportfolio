import {describe,it,expect} from "vitest";
import {MarkerMotionTracker,type MarkerMeasurement} from "../lib/markerMotionTracking";
const measurement=(x:number,z=2):MarkerMeasurement=>({position:{x,y:1.42,z},range:Math.hypot(x,z),pixels:12,varianceM2:.035**2});
describe("RGB-D marker tracking",()=>{
 it("tracks observed motion, predicts velocity and inflates uncertainty with horizon",()=>{
  const t=new MarkerMotionTracker();
  for(let i=0;i<9;i++)expect(t.update(i*.25,measurement(.3*i*.25))).toBe(true);
  const a=t.report(2),p=t.predict(2,.5)!;
  expect(a.state).toBe("observed");expect(a.observedFrames).toBe(9);
  expect(a.velocity!.x).toBeCloseTo(.3,1);expect(p.position.x).toBeCloseTo(.75,1);
  expect(p.radius95M).toBeGreaterThan(a.positionRadius95M!);
 });
 it("rejects outliers, duplicate timestamps, and invalid pixel evidence",()=>{
  const t=new MarkerMotionTracker();t.update(0,measurement(0));
  expect(t.update(.25,measurement(4))).toBe(false);
  expect(t.update(.25,measurement(0))).toBe(false);
  expect(t.update(.5,{...measurement(0),pixels:2})).toBe(false);
  expect(t.report(.5).rejectedFrames).toBe(2);expect(t.report(.5).observedFrames).toBe(1);
 });
 it("distinguishes coasting from loss and reacquires independently",()=>{
  const t=new MarkerMotionTracker();t.update(0,measurement(0));
  t.update(.5);expect(t.report(.5).state).toBe("coasting");expect(t.predict(.5,.3)).toBeDefined();
  t.update(1.7);expect(t.report(1.7).state).toBe("lost");expect(t.predict(1.7,.1)).toBeUndefined();
  expect(t.update(2,measurement(3))).toBe(true);expect(t.report(2).reacquisitions).toBe(1);expect(t.report(2).position!.x).toBe(3);
 });
 it("withholds expressive gestures with no fresh observed clearance",()=>{
  const t=new MarkerMotionTracker(),robot={x:0,y:0,z:0};
  expect(t.greetingAllowed(0,robot)).toBe(false);
  for(let i=0;i<6;i++)t.update(i*.25,measurement(0,2.4));
  expect(t.greetingAllowed(1.25,robot)).toBe(true);
  expect(t.greetingAllowed(1.25,{x:0,y:0,z:2.1})).toBe(false);
  expect(t.greetingAllowed(3,robot)).toBe(false);
 });
});
