import {describe,expect,it} from "vitest";
import {Buffer} from "node:buffer";
import * as THREE from "three";
import {createSurfaceMaps,applySurfaceMaps} from "../lib/campusMaterials";
describe("procedural PBR roughness",()=>{
 const fingerprint=(bytes:Uint8Array)=>{let h=2166136261;for(const b of bytes)h=Math.imul(h^b,16777619)>>>0;return h.toString(16).padStart(8,"0");};
 it("preserves the original 256px maps' byte fingerprints",()=>{
  const cases=[["concrete",5,["e476bfcf","e56e7ed3","64552bf8"]],["asphalt",11,["52ed843a","45bf648c","7854a15e"]],["grass",13,["de9e2032","9edf5c00","c8d769c3"]]] as const;
  for(const [kind,seed,expected] of cases){
   const maps=createSurfaceMaps(kind,seed,4);
   const textures=[maps.color,maps.height,maps.roughness];
   expect(textures.map(t=>fingerprint(t.image.data as Uint8Array))).toEqual([...expected]);
   textures.forEach(t=>t.dispose());
  }
 });

 it("uses deterministic linear data and shares UV repeats with albedo and bump",()=>{
  const a=createSurfaceMaps("concrete",5,4),b=createSurfaceMaps("concrete",5,4);
  expect(a.roughness.colorSpace).toBe(THREE.NoColorSpace);
  expect(Buffer.compare(Buffer.from(a.roughness.image.data as Uint8Array),Buffer.from(b.roughness.image.data as Uint8Array))).toBe(0);
  const material=new THREE.MeshStandardMaterial();
  applySurfaceMaps(material,a,6,.012);
  expect(material.roughnessMap?.repeat.toArray()).toEqual([6,6]);
  expect(material.map?.repeat.toArray()).toEqual([6,6]);
  expect(material.bumpMap?.repeat.toArray()).toEqual([6,6]);
  for(const t of [a,b]){t.color.dispose();t.height.dispose();t.roughness.dispose();}
  material.map?.dispose();material.bumpMap?.dispose();material.roughnessMap?.dispose();material.dispose();
 });
});

import {createCampusSurfaceData,createDisplayGrass,DISPLAY_GRASS_SIZE} from "../lib/campusSurfaceData";
import {surfaceTextures,createDisplayGrassTexture} from "../lib/campusMaterials";
import {loadCampusSurfaceData} from "../lib/campusSurfaceLoader";
it("preserves the complete worker payload and the synchronous fallback",async()=>{
 const direct=createCampusSurfaceData();
 const result=await loadCampusSurfaceData(new AbortController().signal,()=>{throw Error("worker unavailable");});
 expect(result.backend).toBe("synchronous");expect(result.data.length).toBe(direct.length);
 // Compare every byte, not millions of individual JS matcher operations.
 for(let i=0;i<direct.length;i++){
  expect(result.data[i].size).toBe(direct[i].size);
  for(const key of ["color","height","roughness"] as const)expect(Buffer.compare(Buffer.from(result.data[i][key]),Buffer.from(direct[i][key]))).toBe(0);
 }
 for(const d of result.data){const maps=surfaceTextures(d,4);expect(maps.color.image.data).toBe(d.color);expect(maps.height.image.data).toBe(d.height);expect(maps.roughness.image.data).toBe(d.roughness);Object.values(maps).forEach(t=>t.dispose());}
});
it("terminates pending preparation without generating fallback maps after cancellation",async()=>{
 const controller=new AbortController();
 let terminated=0;
 const worker={postMessage:()=>{},terminate:()=>{terminated++;}} as unknown as Worker;
 const result=loadCampusSurfaceData(controller.signal,()=>worker);
 controller.abort();
 await expect(result).rejects.toMatchObject({name:"AbortError"});
 expect(terminated).toBe(1);
});

it("accepts a complete worker response and terminates the worker after publication",async()=>{
 const data=createCampusSurfaceData(),displayGrass=createDisplayGrass(data[2].color);
 let terminated=0;
 const worker={onmessage:null as ((event:MessageEvent)=>void)|null,postMessage(){this.onmessage?.({data:{data,displayGrass,computeMs:12}} as MessageEvent);},terminate(){terminated++;}};
 const result=await loadCampusSurfaceData(new AbortController().signal,()=>worker as unknown as Worker);
 expect(result.backend).toBe("worker");expect(result.data).toBe(data);expect(terminated).toBe(1);
});

it("keeps the original sensor texture source separate from the larger display tile",()=>{
 const grass=createCampusSurfaceData()[2],before=grass.color.slice(),display=createDisplayGrass(grass.color),again=createDisplayGrass(grass.color);
 expect(display.length).toBe(DISPLAY_GRASS_SIZE**2*4);
 expect(Buffer.compare(Buffer.from(display),Buffer.from(again))).toBe(0);
 expect(Buffer.compare(Buffer.from(grass.color),Buffer.from(before))).toBe(0);
 const sensor=surfaceTextures(grass,4),tile=createDisplayGrassTexture(display,4);
 expect(tile.source).not.toBe(sensor.color.source);
 expect(tile.repeat.toArray()).toEqual([2.5,2.5]);
 expect(sensor.color.image.data).toBe(grass.color);
 expect(tile.image.data).toBe(display);
 expect(tile.colorSpace).toBe(sensor.color.colorSpace);
 const row=DISPLAY_GRASS_SIZE*4;
 expect(Buffer.compare(Buffer.from(display.subarray(0,1024)),Buffer.from(display.subarray(1024,2048)))).not.toBe(0);
 expect(row).toBe(2048);
 tile.dispose();Object.values(sensor).forEach(t=>t.dispose());
});

it("uses supported anisotropy for all surface channels without changing texel data",()=>{
 const data=createCampusSurfaceData()[0],maps=surfaceTextures(data,16);
 for(const t of Object.values(maps)){expect(t.anisotropy).toBe(8);expect(t.minFilter).toBe(THREE.LinearMipmapLinearFilter);t.dispose();}
 expect(maps.color.image.data).toBe(data.color);expect(maps.height.image.data).toBe(data.height);expect(maps.roughness.image.data).toBe(data.roughness);
});
