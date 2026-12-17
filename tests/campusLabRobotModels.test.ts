import {describe,it,expect} from "vitest";
import * as THREE from "three";
import {createCampusLabRobots} from "../lib/campusLabRobotModels";
describe("campus laboratory mechanical models",()=>{
 it("preserves the four rotor pivots and two differential-drive wheel pivots",()=>{
  const models=createCampusLabRobots();
  expect(models.rotors.map(r=>r.position.toArray())).toEqual([[-.32,.105,-.32],[-.32,.105,.32],[.32,.105,-.32],[.32,.105,.32]]);
  expect(models.wheels.map(w=>w.position.toArray())).toEqual([[-.36,.17,0],[.36,.17,0]]);
  expect(models.rotors.every(r=>r.parent===models.drone)).toBe(true);
  expect(models.wheels.every(w=>w.parent===models.ugv)).toBe(true);
  const geos=new Set<THREE.BufferGeometry>(),mats=new Set<THREE.Material>();
  for(const root of [models.drone,models.ugv]){
   const bounds=new THREE.Box3().setFromObject(root);
   expect(bounds.isEmpty()).toBe(false);
   expect([...bounds.min.toArray(),...bounds.max.toArray()].every(Number.isFinite)).toBe(true);
   root.traverse(o=>{if(o instanceof THREE.Mesh){geos.add(o.geometry);for(const mat of Array.isArray(o.material)?o.material:[o.material])mats.add(mat);}});
  }
  geos.forEach(g=>g.dispose());mats.forEach(m=>m.dispose());
 });
});
