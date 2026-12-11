import {describe,expect,it} from "vitest";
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
  expect(a.roughness.image.data).toEqual(b.roughness.image.data);
  const material=new THREE.MeshStandardMaterial();
  applySurfaceMaps(material,a,6,.012);
  expect(material.roughnessMap?.repeat.toArray()).toEqual([6,6]);
  expect(material.map?.repeat.toArray()).toEqual([6,6]);
  expect(material.bumpMap?.repeat.toArray()).toEqual([6,6]);
  for(const t of [a,b]){t.color.dispose();t.height.dispose();t.roughness.dispose();}
  material.map?.dispose();material.bumpMap?.dispose();material.roughnessMap?.dispose();material.dispose();
 });
});
