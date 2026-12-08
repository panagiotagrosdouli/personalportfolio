import {describe,it,expect} from "vitest";
import * as THREE from "three";
import {batchRigidAndroidMeshes} from "./androidMeshBatch";
describe("rigid android mesh batching",()=>{
 it("preserves world bounds, articulated children and transparent geometry",()=>{
  const root=new THREE.Group(),joint=new THREE.Group();joint.position.set(1,2,3);root.add(joint);
  const material=new THREE.MeshStandardMaterial(),geometry=new THREE.BoxGeometry(1,1,1);
  for(const x of [-1,1]){const mesh=new THREE.Mesh(geometry,material);mesh.position.x=x;joint.add(mesh);}
  const transparent=new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({transparent:true,opacity:.5}));root.add(transparent);
  const before=new THREE.Box3().setFromObject(root);
  expect(batchRigidAndroidMeshes(root)).toEqual({before:3,after:2});
  const after=new THREE.Box3().setFromObject(root);
  expect(after.min.distanceTo(before.min)).toBeLessThan(1e-6);
  expect(after.max.distanceTo(before.max)).toBeLessThan(1e-6);
  expect(transparent.parent).toBe(root);expect(joint.parent).toBe(root);
  joint.rotation.y=Math.PI/2;root.updateMatrixWorld(true);
  expect(joint.children).toHaveLength(1);
 });
});
