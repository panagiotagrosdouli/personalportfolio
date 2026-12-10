import {describe,it,expect} from "vitest";
import {summarizeAerialRanges} from "../lib/aerialRangeDisplay";
describe("aerial range display",()=>{
 it("encodes measured near/far returns and keeps misses distinct",()=>{
  const result=summarizeAerialRanges(new Float32Array([1,5,10,NaN,11,0]),10);
  expect(result.hits).toBe(3);expect(result.misses).toBe(3);
  expect(result.min).toBe(1);expect(result.max).toBe(10);
  expect(result.intensities).toEqual([230,128,0,-1,-1,-1]);
 });
 it("does not invent a minimum or maximum when there are no returns",()=>{
  expect(summarizeAerialRanges([NaN,Infinity],10)).toMatchObject({hits:0,min:null,max:null});
 });
});
