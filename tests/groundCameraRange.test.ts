import {describe,it,expect} from "vitest";
import {cameraFrame,route} from "../lib/portfolioSlam";
describe("synthetic camera planar range",()=>{
 it("returns a vertically repeated range strip derived from camera rays",()=>{
  const pose={...route[0],a:-1.2};
  const image=cameraFrame(pose,160,80);
  expect(image.range.length).toBe(160*80*4);
  expect(image.range.slice(0,640)).toEqual(image.range.slice(640,1280));
  expect(new Set(image.range.filter((_,i)=>i%4===0)).size).toBeGreaterThan(1);
 });
});
