import {describe,it,expect} from "vitest";
import * as THREE from "three";
import {CampusMetricWorld} from "../lib/campusMetricWorld";
import {createCampusExteriorModel} from "../lib/campusExteriorModel";
import {CampusIndoorWorld,INDOOR_WALL_HEIGHT} from "../lib/campusIndoorWorld";
import {createIndoorExteriorCutaway} from "../lib/campusIndoorModel";
import {createCinematicDrone} from "../lib/cinematicDroneModel";
function release(root:THREE.Object3D){
 const gs=new Set<THREE.BufferGeometry>(),ms=new Set<THREE.Material>(),ts=new Set<THREE.Texture>();
 root.traverse(o=>{if(o instanceof THREE.Mesh){gs.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material]){ms.add(m);for(const value of Object.values(m))if(value instanceof THREE.Texture)ts.add(value);}}});
 gs.forEach(g=>g.dispose());ms.forEach(m=>m.dispose());ts.forEach(t=>t.dispose());
}
describe("shared production scene models",()=>{
 it("preserves the metric building shell and locates road finishes outside the plant",()=>{
  const world=new CampusMetricWorld([{x:0,z:0},{x:20,z:0},{x:20,z:12},{x:0,z:12}]);
  const {root,building}=createCampusExteriorModel(world);
  const b=new THREE.Box3().setFromObject(building);
  expect(b.min.x).toBeCloseTo(0);expect(b.min.y).toBeCloseTo(0);expect(b.min.z).toBeCloseTo(0);
  expect(b.max.x).toBeCloseTo(20);expect(b.max.y).toBeCloseTo(9);expect(b.max.z).toBeCloseTo(12);
  for(const name of ["Illustrative west access road","Illustrative pedestrian pavement"]){
   const patch=root.getObjectByName(name)!;expect(patch).toBeDefined();
   expect(new THREE.Box3().setFromObject(patch).max.x).toBeLessThan(world.bounds.west);
  }
  expect(root.children.filter(o=>o instanceof THREE.InstancedMesh).length).toBeGreaterThan(1);
  release(root);
 });
 it("shortens walls without moving the real fixture models",()=>{
  const world=new CampusIndoorWorld(0,"sealed",true),model=createIndoorExteriorCutaway(world);
  expect(model.walls.length).toBe(world.walls.length-world.fixtures.length);
  const furniture=model.root.children.filter(o=>o.name.startsWith("Synthetic ")&&o instanceof THREE.Group&&["Synthetic storage","Synthetic workbench"].includes(o.name));
  expect(furniture.length).toBe(6);
  const before=furniture.map(o=>new THREE.Box3().setFromObject(o).max.y);
  model.setCutaway(.46);
  expect(model.walls.every(w=>Math.abs(new THREE.Box3().setFromObject(w).max.y-INDOOR_WALL_HEIGHT*.46)<1e-5)).toBe(true);
  expect(furniture.map(o=>new THREE.Box3().setFromObject(o).max.y)).toEqual(before);
  release(model.root);
 });
 it("retains the independent cinematic motor pivots and sensor housing",()=>{
  const {rig,rotorParts,airframeCounts}=createCinematicDrone();
  expect(rotorParts).toHaveLength(4);
  expect(rotorParts.map(p=>p.direction)).toEqual([1,-1,-1,1]);
  expect(rotorParts.every(p=>p.axis==="z"&&p.node.parent?.parent===rig)).toBe(true);
  expect(rig.getObjectByName("survey-sensor-housing")).toBeDefined();
  expect(airframeCounts.after).toBeLessThan(airframeCounts.before);
  release(rig);
 });
});

it("adds finite broad landscape colour without altering the flat physical ground",()=>{
 const world=new CampusMetricWorld([{x:0,z:0},{x:20,z:0},{x:20,z:12},{x:0,z:12}]);
 const {root}=createCampusExteriorModel(world);
 const ground=root.children.find(o=>o instanceof THREE.Mesh&&o.geometry instanceof THREE.PlaneGeometry&&o.geometry.getAttribute("color")) as THREE.Mesh;
 expect(ground).toBeDefined();
 const positions=ground.geometry.getAttribute("position"),colors=ground.geometry.getAttribute("color");
 expect(colors.count).toBe(positions.count);
 expect(Array.from(colors.array).every(Number.isFinite)).toBe(true);
 expect(new Set(Array.from(colors.array)).size).toBeGreaterThan(6);
 const bounds=new THREE.Box3().setFromObject(ground);
 expect(bounds.min.y).toBeCloseTo(0,5);expect(bounds.max.y).toBeCloseTo(0,5);
 release(root);
});
