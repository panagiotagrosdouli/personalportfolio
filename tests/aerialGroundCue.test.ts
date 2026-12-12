import {describe,it,expect} from "vitest";
import {aerialGroundCue} from "../lib/aerialGroundCue";
describe("display-only drone grounding",()=>{
 it("fades monotonically with altitude on the local mapped plane",()=>{
  let last=Infinity;
  for(let i=0;i<100;i++){
   const cue=aerialGroundCue(.18+i*.0232,true,true,false);
   expect(cue.opacity).toBeLessThanOrEqual(last);
   expect(cue.opacity).toBeGreaterThanOrEqual(0);
   expect(cue.scale).toBeGreaterThanOrEqual(1);
   expect(cue.scale).toBeLessThanOrEqual(1.45);
   last=cue.opacity;
  }
  expect(aerialGroundCue(.18,true,true,false).opacity).toBe(.30);
 });
 it("does not draw for unknown ground, hidden drone, full shadows or invalid altitude",()=>{
  for(const height of [NaN,Infinity,-1,.1,2.5,12])expect(aerialGroundCue(height,true,true,false).opacity).toBe(0);
  expect(aerialGroundCue(.3,false,true,false).opacity).toBe(0);
  expect(aerialGroundCue(.3,true,false,false).opacity).toBe(0);
  expect(aerialGroundCue(.3,true,true,true).opacity).toBe(0);
 });
});
