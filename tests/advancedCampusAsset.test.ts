import {describe,it,expect} from "vitest";
import {readFileSync} from "node:fs";
import {validateLocalGlb} from "../lib/independentGlb";
describe("bundled advanced DUTH asset",()=>{
 it("contains the architecture and separate site geometry, with actual indexed triangles",()=>{
  const data=readFileSync("public/models/campus/duth-advanced-campus.glb");
  const buffer=Uint8Array.from(data).buffer;
  const gltf=validateLocalGlb(buffer);
  expect(gltf.meshes).toHaveLength(10);
  expect(gltf.nodes.some((n:{name:string})=>n.name==="Architecture")).toBe(true);
  expect(gltf.meshes.reduce((sum:number,m:{primitives:{indices:number}[]})=>sum+m.primitives.reduce((n,p)=>n+gltf.accessors[p.indices].count/3,0),0)).toBe(13936);
  expect(gltf.buffers[0].byteLength).toBeGreaterThan(0);
  expect(data.byteLength).toBeLessThan(700_000);
 });
});
