import {describe,it,expect} from "vitest";
import {submitSensorRead,captureOpticalState} from "../lib/asyncSensorReadback";
import {SensorCaptureGeneration} from "../lib/visionReplyGate";
describe("bounded asynchronous optical submission",()=>{
 it("waits for the first GPU read despite a synchronous sibling failure",async()=>{
  let complete!:(v:number)=>void;
  const first=submitSensorRead(()=>new Promise<number>(resolve=>{complete=resolve;}));
  const failed=submitSensorRead<number>(()=>{throw Error("target unavailable");});
  let done=false;const all=Promise.allSettled([first,failed]).then(result=>{done=true;return result;});
  await Promise.resolve();await Promise.resolve();expect(done).toBe(false);
  complete(7);const result=await all;expect(result[0]).toEqual({status:"fulfilled",value:7});expect(result[1].status).toBe("rejected");
 });
 it("copies capture-time pose, velocity, covariance and evaluation truth",()=>{
  const estimate={position:{x:1,y:6,z:2},velocity:{x:.5,y:0,z:0},covariance:[[.04,0,.09],[.04,0,.09],[.09,0,.09]]};
  const truth={x:1.1,y:6,z:2},capture=captureOpticalState(estimate,truth,4.2);
  estimate.position.x=9;estimate.velocity.x=8;estimate.covariance[2][0]=4;truth.x=11;
  expect(capture).toMatchObject({capturedAt:4.2,pose:{x:1,y:6,z:2},velocity:{x:.5,y:0,z:0},evaluationTruth:{x:1.1,y:6,z:2},pose2SigmaM:.6});
 });
 it("invalidates a pending batch across a lifecycle transition",async()=>{
  const generation=new SensorCaptureGeneration(),token=generation.capture();
  let resolve!:(v:number)=>void;const first=submitSensorRead(()=>new Promise<number>(r=>{resolve=r;}));
  const result=Promise.allSettled([first,submitSensorRead<number>(()=>{throw Error("depth unavailable");})]);
  generation.invalidate();resolve(3);await result;expect(generation.isCurrent(token)).toBe(false);
 });
});
