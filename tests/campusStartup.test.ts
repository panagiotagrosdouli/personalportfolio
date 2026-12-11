import {describe,it,expect} from "vitest";
import * as THREE from "three";
import {awaitingCampusAssets,freezeStaticCampusTransforms} from "../lib/campusStartup";
describe("campus startup resource readiness",()=>{
 it("waits only for actual pending assets, using existing deadlines",()=>{
  expect(awaitingCampusAssets(0,"loading","ready","ready")).toBe(true);
  expect(awaitingCampusAssets(250,"mapped","loading","ready")).toBe(true);
  expect(awaitingCampusAssets(250,"mapped","ready","ready")).toBe(false);
  expect(awaitingCampusAssets(250,"illustrative-fallback","unavailable","ready")).toBe(false);
  expect(awaitingCampusAssets(20000,"loading","loading","ready")).toBe(true);
  expect(awaitingCampusAssets(20001,"loading","loading","ready")).toBe(false);
  expect(awaitingCampusAssets(4000,"mapped","ready","loading")).toBe(true);
  expect(awaitingCampusAssets(4001,"mapped","ready","loading")).toBe(false);
 });
 it("preserves nested world matrices and ray hits while unrelated objects move",()=>{
  const scene=new THREE.Scene(),root=new THREE.Group(),nested=new THREE.Group(),moving=new THREE.Group();
  scene.add(root,moving);root.position.set(1,0,0);root.rotation.y=.4;nested.position.set(2,0,0);root.add(nested);
  const geo=new THREE.BoxGeometry(1,1,1),mat=new THREE.MeshBasicMaterial({side:THREE.DoubleSide}),mesh=new THREE.Mesh(geo,mat);nested.add(mesh);
  scene.updateMatrixWorld(true);
  const original=mesh.matrixWorld.clone(),center=mesh.getWorldPosition(new THREE.Vector3()),ray=new THREE.Raycaster(center.clone().add(new THREE.Vector3(0,0,5)),new THREE.Vector3(0,0,-1));
  const hits=ray.intersectObject(mesh).map(hit=>hit.distance);expect(hits.length).toBeGreaterThan(0);
  expect(freezeStaticCampusTransforms(root)).toBe(3);
  moving.position.x=9;scene.updateMatrixWorld(true);
  expect(mesh.matrixWorld.equals(original)).toBe(true);expect(ray.intersectObject(mesh).map(hit=>hit.distance)).toEqual(hits);
  expect(moving.matrixAutoUpdate).toBe(true);expect(moving.getWorldPosition(new THREE.Vector3()).x).toBe(9);
  root.visible=false;scene.updateMatrixWorld(true);root.visible=true;expect(mesh.matrixWorld.equals(original)).toBe(true);
  geo.dispose();mat.dispose();
 });
});
