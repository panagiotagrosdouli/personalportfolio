import {describe,it,expect} from "vitest";
import {createAerialVoxelMap,insertVoxelReturn,summarizeVoxelEvidence,exportObservedVoxels} from "../lib/aerialVoxelMap";
import {validateLocalPointCloud} from "../lib/localPointCloud";
describe("observed mapping provenance",()=>{
 it("tracks both sources and capture time independent of insertion order, and resets recycled slots",()=>{
  const m=createAerialVoxelMap(2,1);
  insertVoxelReturn(m,.1,.1,.1,{source:"range",time:5,pose2SigmaM:.3});
  insertVoxelReturn(m,.2,.1,.1,{source:"rgbd",time:3,pose2SigmaM:.2});
  expect(m.sourceMasks[0]).toBe(3);expect(m.firstSeen[0]).toBe(3);expect(m.lastSeen[0]).toBe(5);expect(m.maxPose2SigmaM[0]).toBeCloseTo(.3);
  insertVoxelReturn(m,1.1,.1,.1);
  expect(summarizeVoxelEvidence(m)).toMatchObject({retained:2,mixed:1,unknown:1,partial:1,rawReturns:3});
  insertVoxelReturn(m,2.1,.1,.1,{source:"rgbd",time:7,pose2SigmaM:.1});
  expect(m.sourceMasks[0]).toBe(1);expect(m.firstSeen[0]).toBe(7);expect(m.maxPose2SigmaM[0]).toBeCloseTo(.1);expect(m.untracked[0]).toBe(0);
  expect(summarizeVoxelEvidence(m)).toMatchObject({mixed:0,rgbdOnly:1,evictions:1});
 });
 it("exports a compatible binary PLY, preserving timestamps, source and uncertainty",()=>{
  const m=createAerialVoxelMap(2,.3);insertVoxelReturn(m,1,2,3,{source:"rgbd",time:6,pose2SigmaM:.4});
  const bytes=exportObservedVoxels(m),buffer=Uint8Array.from(bytes).buffer;
  expect(validateLocalPointCloud(buffer)).toBe(1);
  const i=bytes.length-39,v=new DataView(buffer);
  expect(v.getFloat32(i,true)).toBe(1);expect(bytes[i+15]).toBe(1);expect(v.getUint16(i+17,true)).toBe(1);expect(v.getFloat64(i+19,true)).toBe(6);expect(v.getFloat32(i+35,true)).toBeCloseTo(.4);
 });
});
