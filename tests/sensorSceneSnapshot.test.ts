import {describe,it,expect,vi} from "vitest";
import * as THREE from "three";
import {freezeSensorSceneMatrices} from "../lib/sensorSceneSnapshot";
describe("capture-time scene snapshot",()=>{
 it("updates transformed descendants once and restores normal matrix updates",()=>{
  const scene=new THREE.Scene(),parent=new THREE.Group(),object=new THREE.Object3D();
  scene.add(parent);parent.add(object);parent.position.x=4;object.position.y=3;
  const spy=vi.spyOn(scene,"updateMatrixWorld");
  const restore=freezeSensorSceneMatrices(scene);
  expect(scene.matrixWorldAutoUpdate).toBe(false);expect(spy).toHaveBeenCalledTimes(1);
  expect(new THREE.Vector3().setFromMatrixPosition(object.matrixWorld).toArray()).toEqual([4,3,0]);
  restore();expect(scene.matrixWorldAutoUpdate).toBe(true);
  parent.position.x=7;scene.updateMatrixWorld();
  expect(new THREE.Vector3().setFromMatrixPosition(object.matrixWorld).toArray()).toEqual([7,3,0]);
 });
 it("does not override an externally managed scene's matrix policy",()=>{
  const scene=new THREE.Scene();scene.matrixWorldAutoUpdate=false;
  const spy=vi.spyOn(scene,"updateMatrixWorld"),restore=freezeSensorSceneMatrices(scene);
  expect(spy).not.toHaveBeenCalled();restore();expect(scene.matrixWorldAutoUpdate).toBe(false);
 });
});
