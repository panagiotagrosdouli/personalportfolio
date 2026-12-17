import {describe,it,expect,vi} from "vitest";
import {nativeDisplayRatio,displayDimensionLimits,createNativeDisplayResize} from "../lib/nativeDisplay";
describe("device-native display sampling",()=>{
 it("preserves native resolution on desktop, mobile, Retina and 4K without a soft pixel budget",()=>{
  for(const [w,h,dpr] of [[1440,900,2],[390,844,3],[3840,2160,1],[3840,2160,2],[768,1024,1.25]])expect(nativeDisplayRatio(w,h,dpr,{width:8192,height:8192})).toBe(dpr);
  for(const dpr of [0,NaN,Infinity,-1,.75])expect(nativeDisplayRatio(100,100,dpr)).toBe(1);
 });
 it("only limits dimensions that exceed actual GL capabilities",()=>{
  expect(nativeDisplayRatio(3840,2160,3,{width:8192,height:4096})).toBe(4096/2160);
  expect(nativeDisplayRatio(100,100,2,{width:NaN,height:0})).toBe(2);
  const gl={MAX_VIEWPORT_DIMS:1,MAX_RENDERBUFFER_SIZE:2,MAX_TEXTURE_SIZE:3,getParameter:(key:number)=>key===1?new Int32Array([8192,4096]):key===2?4096:2048};
  expect(displayDimensionLimits(gl)).toEqual({width:2048,height:2048});
 });
});

it("resizes once for each CSS or DPR change without changing camera on identical input",()=>{
 const gl={MAX_VIEWPORT_DIMS:1,MAX_RENDERBUFFER_SIZE:2,MAX_TEXTURE_SIZE:3,getParameter:(key:number)=>key===1?new Int32Array([8192,8192]):8192};
 const renderer={getContext:()=>gl as unknown as WebGL2RenderingContext,setDrawingBufferSize:vi.fn()};
 const camera={aspect:1,updateProjectionMatrix:vi.fn()};
 const resize=createNativeDisplayResize(renderer,camera);
 expect(resize(0,200,2)).toBe(false);expect(resize(400,200,2)).toBe(true);
 expect(resize(400,200,2)).toBe(false);expect(resize(400,200,3)).toBe(true);
 expect(resize(600,200,3)).toBe(true);expect(camera.aspect).toBe(3);
 expect(renderer.setDrawingBufferSize.mock.calls).toEqual([[400,200,2],[400,200,3],[600,200,3]]);
 expect(camera.updateProjectionMatrix).toHaveBeenCalledTimes(3);
});
