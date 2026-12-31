import {describe,it,expect} from "vitest";
import * as THREE from "three";
import {CampusIndoorWorld} from "../lib/campusIndoorWorld";
import {CampusIndoorMission} from "../lib/campusIndoorMission";
import {createIndoorFixtureKit} from "../lib/campusIndoorFixtureV2";
describe("furnished indoor reference",()=>{
 it("retains default plant and exposes matching solid fixtures to sensing",()=>{
  const base=new CampusIndoorWorld(0),furnished=new CampusIndoorWorld(0,"sealed",true);
  expect(base.fixtures).toHaveLength(0);expect(furnished.fixtures).toHaveLength(6);
  expect(furnished.walls.length).toBe(base.walls.length+6);
  expect(furnished.clear(furnished.spawn)).toBe(true);
  for(const f of furnished.fixtures){
   const b=f.bounds;
   expect(furnished.walls.includes(b)).toBe(true);
   expect(furnished.clear({x:(b.west+b.east)/2,z:(b.north+b.south)/2})).toBe(false);
  }
  const origin={x:3,z:2};
  expect(furnished.ray(origin,Math.PI,4)?.range).toBeCloseTo(.9);
  expect(base.ray(origin,Math.PI,4)?.range).toBeCloseTo(2.5);
  expect(new CampusIndoorMission(0,"ideal",6109,undefined,undefined,true).summary().furnished).toBe(true);
 });
 it("keeps every visible cabinet within its conservative modeled footprint",()=>{
  const kit=createIndoorFixtureKit(),world=new CampusIndoorWorld(1,"sealed",true);
  const gs=new Set<THREE.BufferGeometry>(),ms=new Set<THREE.Material>();
  for(const f of world.fixtures){
   const root=kit.create(f),b=new THREE.Box3().setFromObject(root);
   expect(b.min.x).toBeCloseTo(f.bounds.west,5);expect(b.max.x).toBeCloseTo(f.bounds.east,5);
   expect(b.min.z).toBeCloseTo(f.bounds.north,5);expect(b.max.z).toBeCloseTo(f.bounds.south,5);
   expect(b.min.y).toBeCloseTo(0,5);expect(b.max.y).toBeCloseTo(f.height,5);
   root.traverse(o=>{if(o instanceof THREE.Mesh){gs.add(o.geometry);for(const mat of Array.isArray(o.material)?o.material:[o.material])ms.add(mat);}});
  }
  gs.forEach(g=>g.dispose());ms.forEach(m=>m.dispose());
 });
});
