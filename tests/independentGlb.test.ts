import {describe,it,expect} from "vitest";
import {validateLocalGlb} from "../lib/independentGlb";
function glb(doc:unknown){
 const json=new TextEncoder().encode(JSON.stringify(doc));
 const n=Math.ceil(json.length/4)*4,b=new ArrayBuffer(20+n),v=new DataView(b);
 v.setUint32(0,0x46546c67,true);v.setUint32(4,2,true);v.setUint32(8,b.byteLength,true);v.setUint32(12,n,true);v.setUint32(16,0x4e4f534a,true);
 const bytes=new Uint8Array(b,20);bytes.fill(32);bytes.set(json);return b;
}
describe("independent local GLB preflight",()=>{
 it("accepts embedded glTF 2.0 JSON",()=>expect(validateLocalGlb(glb({asset:{version:"2.0"},buffers:[{byteLength:32}]})).asset.version).toBe("2.0"));
 it("rejects external buffer and texture URLs",()=>{
  for(const field of ["buffers","images"])expect(()=>validateLocalGlb(glb({asset:{version:"2.0"},[field]:[{uri:"https://example.com/data.bin"}]}))).toThrow("embedded");
 });
 it("rejects unsupported compressed extensions and corrupted headers",()=>{
  expect(()=>validateLocalGlb(glb({asset:{version:"2.0"},extensionsRequired:["KHR_draco_mesh_compression"]}))).toThrow("uncompressed");
  expect(()=>validateLocalGlb(new ArrayBuffer(32))).toThrow("Invalid");
 });
});
