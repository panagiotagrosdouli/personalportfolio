import {describe,it,expect} from "vitest";
import {reconstructDownwardDepth} from "../lib/depthReconstruction";
import type {FlightVector} from "../lib/dronePhysics";
describe("estimated-frame RGB-D point reconstruction",()=>{
 it("backprojects bottom-up axial depth in the estimated north-aligned frame",()=>{const out:FlightVector[]=[];expect(reconstructDownwardDepth(new Float32Array([2,NaN,0,4]),2,2,90,{x:10,y:5,z:20},p=>out.push(p),1)).toBe(2);expect(out[0].x).toBeCloseTo(9);expect(out[0].y).toBeCloseTo(3);expect(out[0].z).toBeCloseTo(21);expect(out[1].x).toBeCloseTo(12);expect(out[1].y).toBeCloseTo(1);expect(out[1].z).toBeCloseTo(18);});
 it("does not fabricate missing returns or use a malformed frame",()=>{let n=0;expect(reconstructDownwardDepth(new Float32Array([NaN,Infinity,-1,90]),2,2,80,{x:0,y:5,z:0},()=>n++,1)).toBe(0);expect(reconstructDownwardDepth(new Float32Array(2),2,2,80,{x:0,y:5,z:0},()=>n++)).toBe(0);expect(n).toBe(0);});
});