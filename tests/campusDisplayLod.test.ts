import {describe,it,expect} from "vitest";
import * as THREE from "three";
import {withCampusDisplayLod} from "../lib/campusDisplayLod";
describe("display-only campus LOD",()=>{
 it("hides only distant visible trim and restores all original flags",()=>{
  const near=new THREE.Group(),far=new THREE.Group(),hidden=new THREE.Group();hidden.visible=false;
  const batches=[{mesh:near,center:new THREE.Vector3(10,0,0),radius:2,kind:"trim" as const},{mesh:far,center:new THREE.Vector3(40,0,0),radius:2,kind:"trim" as const},{mesh:hidden,center:new THREE.Vector3(40,0,0),radius:2,kind:"trim" as const}];
  expect(withCampusDisplayLod(batches,new THREE.Vector3(),true,()=>{expect(near.visible).toBe(true);expect(far.visible).toBe(false);expect(hidden.visible).toBe(false);})).toBe(1);
  expect(far.visible).toBe(true);expect(hidden.visible).toBe(false);
  expect(()=>withCampusDisplayLod(batches,new THREE.Vector3(),true,()=>{throw Error("render failed");})).toThrow("render failed");
  expect(far.visible).toBe(true);
  expect(withCampusDisplayLod(batches,new THREE.Vector3(),false,()=>expect(far.visible).toBe(true))).toBe(0);
 });
});
