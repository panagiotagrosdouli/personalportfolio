import {describe,it,expect} from "vitest";
import {estimateDepthTranslation,depthFeatureShift} from "../lib/rgbdTranslation";
describe("known-orientation RGB-D translation",()=>{
 it("recovers metric translation including vertical motion and rejects an outlier",()=>{
  const width=64,height=48,focal=50,d0=5,d1=4.5,delta={x:.2,y:-.5,z:.3};
  const features=[[15,12],[25,12],[35,12],[15,22],[25,22],[35,22],[25,32],[35,32]].map(([x,y])=>{
   const X=(x+.5-width/2)*d0/focal,Z=-(y+.5-height/2)*d0/focal,u=(X-delta.x)*focal/d1+width/2-.5,v=-(Z-delta.z)*focal/d1+height/2-.5;
   return {x,y,dx:u-x,dy:v-y};
  });features[7].dx+=8;
  const r=estimateDepthTranslation(new Float32Array(width*height).fill(d0),new Float32Array(width*height).fill(d1),width,height,focal,features);
  expect(r?.tracks).toBe(7);expect(r?.delta.x).toBeCloseTo(delta.x,6);expect(r?.delta.y).toBeCloseTo(delta.y,6);expect(r?.delta.z).toBeCloseTo(delta.z,6);
 });
 it("does not recover translation from absent depth",()=>{const f=Array.from({length:8},(_,i)=>({x:4+i,y:5,dx:1,dy:1}));expect(estimateDepthTranslation(new Float32Array(400).fill(NaN),new Float32Array(400).fill(5),20,20,20,f)).toBeUndefined();});
});
it("rejects nonfinite metric reconstruction or search priors",()=>{
 const width=20,height=20,depth=new Float32Array(width*height).fill(5);
 const features=Array.from({length:8},(_,i)=>({x:4+i,y:5,dx:1,dy:1}));
 expect(estimateDepthTranslation(depth,depth,width,height,Number.MIN_VALUE,features)).toBeUndefined();
 expect(depthFeatureShift(8,8,5,width,height,Number.MAX_VALUE,{x:2,y:0,z:0})).toBeUndefined();
});
