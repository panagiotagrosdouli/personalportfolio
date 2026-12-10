import {describe,it,expect} from "vitest";
import {isCurrentVisionReply} from "../lib/visionReplyGate";
describe("vision worker reply lifecycle",()=>{
 it("accepts only the active image pair, including after an invalidated previous request",()=>{
  const retired={id:7,frame:"old"},current={id:9,frame:"new"};
  expect(isCurrentVisionReply(undefined,retired.id)).toBe(false);
  expect(isCurrentVisionReply(current,retired.id)).toBe(false);
  expect(isCurrentVisionReply(current,current.id)).toBe(true);
  expect(isCurrentVisionReply(current,NaN)).toBe(false);
 });
});
