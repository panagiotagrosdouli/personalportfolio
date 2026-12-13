import {describe,it,expect} from "vitest";
import {renderPixelRatio,sharpCampusPixelRatio,previewContextAntialias} from "../lib/renderBudget";
describe("raster budget",()=>{
 it("bounds pixel work on high-DPI screens without increasing native resolution",()=>{
  for(const [w,h,dpr,cap,budget] of [[1440,900,2,1.35,1050000],[390,844,3,1,380000],[3840,2160,2,1.35,2400000]]){
   const ratio=renderPixelRatio(w,h,dpr,cap,budget);
   expect(ratio).toBeGreaterThan(0);expect(ratio).toBeLessThanOrEqual(dpr);expect(ratio).toBeLessThanOrEqual(cap);expect(w*h*ratio*ratio).toBeLessThanOrEqual(budget+1e-6);
  }
 });
 it("keeps a smaller native raster and respects adaptive quality ceilings",()=>{expect(renderPixelRatio(320,200,1,1.35,380000)).toBe(1);expect(renderPixelRatio(320,200,2,.5,380000)).toBe(.5);});
});

describe("sharp campus raster",()=>{
 it("never renders below CSS resolution on desktop or mobile even with tiny budgets",()=>{
  for(const [w,h,dpr] of [[1440,900,1],[390,844,3],[1920,1080,2],[3840,2160,1],[1280,720,NaN]]){
   const ratio=sharpCampusPixelRatio(w,h,dpr,.5,250000);
   expect(ratio).toBeGreaterThanOrEqual(1);
   if(dpr>=1.5)expect(ratio).toBeGreaterThanOrEqual(1.5);
  }
 });
 it("keeps the sharper native ratio when the soft budget permits it",()=>{
  expect(sharpCampusPixelRatio(390,844,3,2,4000000)).toBe(2);
  expect(sharpCampusPixelRatio(1440,900,1,2,4000000)).toBe(1);
 });
});

it("opts out of default-framebuffer multisampling only for accelerated presentation",()=>{
 expect(previewContextAntialias(true)).toBe(false);
 expect(previewContextAntialias(false)).toBe(true);
});
