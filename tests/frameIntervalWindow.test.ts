import {describe,it,expect} from "vitest";
import {FrameIntervalWindow} from "../lib/frameIntervalWindow";
describe("measured presentation intervals",()=>{
 it("excludes first frame, suspension and clock regression",()=>{
  const window=new FrameIntervalWindow();
  expect(window.observe(10)).toBe(false);expect(window.summary()).toBeNull();
  expect(window.observe(30)).toBe(true);expect(window.summary()).toMatchObject({samples:1,averageMs:20,fps:50,within60:0,within30:1});
  window.observe(100,false);window.observe(10000);expect(window.summary()).toBeNull();
  window.observe(10020);window.observe(10001);expect(window.summary()).toBeNull();
 });
 it("retains the newest 120 measured intervals and reports budget compliance",()=>{
  const window=new FrameIntervalWindow();let now=0;window.observe(now);
  for(let i=0;i<130;i++){now+=10;window.observe(now);}
  for(let i=0;i<60;i++){now+=40;window.observe(now);}
  expect(window.summary()).toMatchObject({samples:120,averageMs:25,medianMs:10,p95Ms:40,fps:40,within60:.5,within30:.5,slowFraction:0});
 });
});
