import {describe,it,expect} from "vitest";
import {trackImageTranslation,flowVelocity,type GrayFrame} from "../lib/aerialOpticalFlow";
function frame(dx=0,dy=0):GrayFrame{
 const width=128,height=96,pixels=new Uint8Array(width*height);let seed=2026;
 const base=new Uint8Array(width*height);for(let i=0;i<base.length;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;base[i]=seed>>>24;}
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){const a=x-dx,b=y-dy;if(a>=0&&a<width&&b>=0&&b<height)pixels[y*width+x]=base[b*width+a];}
 return {width,height,pixels};
}
describe("actual image correspondence",()=>{
 it("tracks an independently translated image and reports observed inlier vectors",()=>{const r=trackImageTranslation(frame(),frame(4,-3),4,-3,true);expect(r).toBeDefined();expect(r!.dx).toBeCloseTo(4,0);expect(r!.dy).toBeCloseTo(-3,0);expect(r!.features).toHaveLength(r!.tracks);expect(r!.tracks).toBeGreaterThanOrEqual(5);});
 it("rejects textureless observations and invalid frame pairs",()=>{const f={width:64,height:48,pixels:new Uint8Array(64*48)};expect(trackImageTranslation(f,f,0,0,true)).toBeUndefined();expect(trackImageTranslation(frame(),frame(),Infinity,0,true)).toBeUndefined();});
 it("uses the estimated altitude, not a scene object pose, for planar metric velocity",()=>{expect(flowVelocity({dx:4,dy:-3,tracks:10,spread:0},5,50,.5)).toEqual({x:-.8,z:-.6});});
});