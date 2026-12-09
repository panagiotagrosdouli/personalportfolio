import {describe,it,expect} from "vitest";
import {renderPixelRatio} from "../lib/renderBudget";
describe("raster budget",()=>{
 it("bounds pixel work on high-DPI screens without increasing native resolution",()=>{
  for(const [w,h,dpr,cap,budget] of [[1440,900,2,1.35,1050000],[390,844,3,1,380000],[3840,2160,2,1.35,2400000]]){
   const ratio=renderPixelRatio(w,h,dpr,cap,budget);
   expect(ratio).toBeGreaterThan(0);expect(ratio).toBeLessThanOrEqual(dpr);expect(ratio).toBeLessThanOrEqual(cap);expect(w*h*ratio*ratio).toBeLessThanOrEqual(budget+1e-6);
  }
 });
 it("keeps a smaller native raster and respects adaptive quality ceilings",()=>{expect(renderPixelRatio(320,200,1,1.35,380000)).toBe(1);expect(renderPixelRatio(320,200,2,.5,380000)).toBe(.5);});
});
