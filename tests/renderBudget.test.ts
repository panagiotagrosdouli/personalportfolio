import {describe,it,expect} from "vitest";
import {renderPixelRatio,sharpCampusPixelRatio,previewDisplayRatio,previewContextAntialias,automaticDisplayRatio} from "../lib/renderBudget";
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

it("preserves research AA while isolating the accelerated framebuffer candidate",()=>{
 expect(previewContextAntialias(true)).toBe(false);
 expect(previewContextAntialias(false)).toBe(true);
});

it("preserves the browser audit clarity floor at every accelerated display tier",()=>{
 for(const tier of ["normal","low","essential"] as const){
  for(const [w,h,dpr] of [[1440,860,1],[390,860,2],[320,640,3],[3840,2160,1],[768,1024,NaN]]){
   const ratio=previewDisplayRatio(w,h,dpr,tier);
   const floor=Math.min(1.5,Math.max(1,Number.isFinite(dpr)?dpr:1));
   expect(ratio).toBeGreaterThanOrEqual(floor);
   expect(ratio).toBeLessThanOrEqual(1.5);
  }
 }
});

it("keeps the first-visit display sharp even under measured load",()=>{
 for(const [w,h,dpr] of [[1440,860,1],[1920,1080,1],[390,844,3],[3840,2160,2],[1280,720,NaN],[320,200,2]]){
  const normal=automaticDisplayRatio(w,h,dpr,"normal",2,4_000_000);
  expect(normal).toBe(sharpCampusPixelRatio(w,h,dpr,2,4_000_000));
  const floor=Math.min(1.5,Math.max(1,Number.isFinite(dpr)?dpr:1));
  for(const [tier,budget] of [["low",650_000],["essential",280_000]] as const){
   const ratio=automaticDisplayRatio(w,h,dpr,tier,2,4_000_000);
   expect(ratio).toBeGreaterThanOrEqual(floor);
   expect(ratio).toBeLessThanOrEqual(1.5);
   expect(ratio).toBeLessThanOrEqual(normal);
   expect(w*h*ratio*ratio).toBeLessThanOrEqual(Math.max(budget,w*h*floor*floor)+1e-6);
  }
 }
});
