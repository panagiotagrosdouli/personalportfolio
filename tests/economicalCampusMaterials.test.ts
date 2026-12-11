import {describe,it,expect} from "vitest";
import * as THREE from "three";
import {EconomicalCampusMaterials} from "../lib/economicalCampusMaterials";
describe("adaptive display-only campus lighting",()=>{
 it("retains geometry, texture, color and restores the original material for the sensor camera",()=>{
  const geometry=new THREE.BoxGeometry(),map=new THREE.Texture(),source=new THREE.MeshStandardMaterial({color:0x669955,map,bumpMap:map});
  const mesh=new THREE.Mesh(geometry,source),scene=new THREE.Scene(),adaptive=new EconomicalCampusMaterials();
  scene.add(mesh);
  adaptive.render(scene,()=>{
   expect(mesh.material).toBeInstanceOf(THREE.MeshLambertMaterial);
   expect(mesh.material.map).toBe(map);
   expect(mesh.material.color.getHex()).toBe(source.color.getHex());
   expect(mesh.geometry).toBe(geometry);
  });
  expect(mesh.material).toBe(source);
  adaptive.dispose();source.dispose();geometry.dispose();map.dispose();
 });
 it("restores even if the display render fails, preserving custom and transmissive materials",()=>{
  const scene=new THREE.Scene(),g=new THREE.BoxGeometry(),standard=new THREE.MeshStandardMaterial(),glass=new THREE.MeshPhysicalMaterial({transmission:.7}),custom=new THREE.ShaderMaterial();
  const a=new THREE.Mesh(g,standard),b=new THREE.Mesh(g,glass),c=new THREE.Mesh(g,custom),adaptive=new EconomicalCampusMaterials();
  scene.add(a,b,c);
  expect(()=>adaptive.render(scene,()=>{expect(b.material).toBe(glass);expect(c.material).toBe(custom);throw new Error("render failed");})).toThrow("render failed");
  expect(a.material).toBe(standard);adaptive.dispose();standard.dispose();glass.dispose();custom.dispose();g.dispose();
 });
});
