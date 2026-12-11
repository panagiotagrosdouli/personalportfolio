import {describe,it,expect} from "vitest";
import {isCurrentVisionReply,SensorCaptureGeneration} from "../lib/visionReplyGate";
describe("vision worker reply lifecycle",()=>{
 it("accepts only the active image pair, including after an invalidated previous request",()=>{
  const retired={id:7,frame:"old"},current={id:9,frame:"new"};
  expect(isCurrentVisionReply(undefined,retired.id)).toBe(false);
  expect(isCurrentVisionReply(current,retired.id)).toBe(false);
  expect(isCurrentVisionReply(current,current.id)).toBe(true);
  expect(isCurrentVisionReply(current,NaN)).toBe(false);
 });
});

describe("asynchronous sensor capture generation",()=>{
 it("rejects a pending capture after invalidation even if the viewer resumed",()=>{
  const gate=new SensorCaptureGeneration(),old=gate.capture();
  expect(gate.isCurrent(old)).toBe(true);gate.invalidate();
  const next=gate.capture();expect(gate.isCurrent(old)).toBe(false);expect(gate.isCurrent(next)).toBe(true);gate.invalidate();expect(gate.isCurrent(next)).toBe(false);
 });
});
