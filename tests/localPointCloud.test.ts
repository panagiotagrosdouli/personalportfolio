import {describe,it,expect} from "vitest";
import {validateLocalPointCloud} from "../lib/localPointCloud";
function ply(count:number,bytes:number,extra=""){
 const header=new TextEncoder().encode("ply\nformat binary_little_endian 1.0\nelement vertex "+count+"\nproperty float x\nproperty float y\nproperty float z\n"+extra+"end_header\n");
 const all=new Uint8Array(header.length+bytes);all.set(header);return all.buffer;
}
describe("local SfM point cloud input",()=>{
 it("accepts bounded vertex-only binary PLY",()=>expect(validateLocalPointCloud(ply(3,36))).toBe(3));
 it("rejects malformed or oversized allocations",()=>{
  expect(()=>validateLocalPointCloud(ply(4,36))).toThrow("payload");
  expect(()=>validateLocalPointCloud(ply(1000001,0))).toThrow("count");
  expect(()=>validateLocalPointCloud(ply(3,36,"element face 1\nproperty list uchar int vertex_indices\n"))).toThrow("vertex-only");
 });
});
