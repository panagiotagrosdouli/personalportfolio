import {describe,expect,it} from "vitest";
import * as THREE from "three";
import {createSurfaceMaps,applySurfaceMaps} from "../lib/campusMaterials";
describe("procedural PBR roughness",()=>{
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
