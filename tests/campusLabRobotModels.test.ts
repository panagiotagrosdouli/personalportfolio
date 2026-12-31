import {describe,it,expect} from "vitest";
import * as THREE from "three";
import {createCampusLabRobots} from "../lib/campusLabRobotModels";
import {applyAerialDisplayAttitude,applyGroundDisplayAttitude} from "../lib/renderPose";
import {bodyToWorld} from "../lib/aerialLocalization";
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

it("matches visual UAV orientation to the sensor body-to-world transform",()=>{
 const object=new THREE.Group(),attitude={roll:.32,pitch:-.27,yaw:1.13};
 applyAerialDisplayAttitude(object,attitude);
 for(const axis of [[1,0,0],[0,1,0],[0,0,1]]){
  const v=new THREE.Vector3(axis[0],axis[1],axis[2]),expected=bodyToWorld(v,attitude),actual=v.clone().applyQuaternion(object.quaternion);
  expect(actual.distanceTo(new THREE.Vector3(expected.x,expected.y,expected.z))).toBeLessThan(1e-12);
 }
});
it("aligns chassis front with the ground heading and rolls forward tires in the contact-consistent direction",()=>{
 const chassis=new THREE.Group(),wheels=[new THREE.Group(),new THREE.Group()];
 for(const heading of [0,Math.PI/2,-Math.PI/3,Math.PI]){
  applyGroundDisplayAttitude(chassis,wheels,heading,[.2,.3]);
  const front=new THREE.Vector3(0,0,-1).applyQuaternion(chassis.quaternion);
  expect(front.distanceTo(new THREE.Vector3(Math.cos(heading),0,Math.sin(heading)))).toBeLessThan(1e-12);
  for(const wheel of wheels)expect(new THREE.Vector3(0,-.17,0).applyQuaternion(wheel.quaternion).z).toBeGreaterThan(0);
 }
});
