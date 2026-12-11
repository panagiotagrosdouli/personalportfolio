import {describe,it,expect,vi} from "vitest";
import * as THREE from "three";
import {StaticBoxGeometryPool} from "../lib/staticBoxGeometryPool";
describe("scene-local immutable architecture geometry",()=>{
 it("shares only exact dimensions and preserves original positions, normals, UVs and indices",()=>{
  const pool=new StaticBoxGeometryPool(),a=pool.get(.22,1.4,.22),b=pool.get(.22,1.4,.22),c=pool.get(.22,1.400001,.22),original=new THREE.BoxGeometry(.22,1.4,.22);
  expect(a).toBe(b);expect(c).not.toBe(a);expect(pool.requests).toBe(3);expect(pool.size).toBe(2);
  for(const name of ["position","normal","uv"])expect(Array.from(a.getAttribute(name).array)).toEqual(Array.from(original.getAttribute(name).array));
  expect(Array.from(a.index!.array)).toEqual(Array.from(original.index!.array));
  const m=new THREE.MeshBasicMaterial({side:THREE.DoubleSide}),first=new THREE.Mesh(a,m),second=new THREE.Mesh(b,m);
  first.position.set(1,0,0);second.position.set(4,0,0);first.updateMatrixWorld();second.updateMatrixWorld();
  const ray=new THREE.Raycaster(new THREE.Vector3(1,0,2),new THREE.Vector3(0,0,-1));
  expect(ray.intersectObject(first).length).toBeGreaterThan(0);expect(ray.intersectObject(second)).toEqual([]);
  const dispose=vi.spyOn(a,"dispose");pool.dispose();pool.dispose();expect(dispose).toHaveBeenCalledTimes(1);expect(pool.size).toBe(0);
  original.dispose();m.dispose();
 });
});
