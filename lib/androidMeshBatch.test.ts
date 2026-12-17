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
 it("batches compatible meshes without merging UV-less geometry into textured layouts",()=>{
  const root=new THREE.Group(),mat=new THREE.MeshStandardMaterial();
  const withUV=new THREE.BoxGeometry(1,1,1),withoutUV=new THREE.BoxGeometry(1,1,1);withoutUV.deleteAttribute("uv");
  for(const [i,g] of [withUV,withUV,withoutUV,withoutUV].entries()){const m=new THREE.Mesh(g,mat);m.position.x=i*2;root.add(m);}
  const bounds=new THREE.Box3().setFromObject(root);
  expect(batchRigidAndroidMeshes(root)).toEqual({before:4,after:2});
  expect(root.children.filter(o=>o instanceof THREE.Mesh&&Boolean(o.geometry.getAttribute("uv")))).toHaveLength(1);
  const next=new THREE.Box3().setFromObject(root);expect(next.min.distanceTo(bounds.min)).toBeLessThan(1e-6);expect(next.max.distanceTo(bounds.max)).toBeLessThan(1e-6);
 });
});

it("retains instanced tread transforms and their geometry",()=>{
 const root=new THREE.Group(),g=new THREE.BoxGeometry(),m=new THREE.MeshStandardMaterial();
 const instances=new THREE.InstancedMesh(g,m,2);
 instances.setMatrixAt(0,new THREE.Matrix4().makeTranslation(3,0,0));instances.setMatrixAt(1,new THREE.Matrix4().makeTranslation(-3,0,0));instances.computeBoundingBox();root.add(instances);
 root.add(new THREE.Mesh(g,m),new THREE.Mesh(g,m));
 const before=new THREE.Box3().setFromObject(root);
 expect(batchRigidAndroidMeshes(root)).toEqual({before:3,after:2});
 expect(instances.parent).toBe(root);expect(instances.count).toBe(2);
 expect(new THREE.Box3().setFromObject(root).min.distanceTo(before.min)).toBeLessThan(1e-6);
 expect(new THREE.Box3().setFromObject(root).max.distanceTo(before.max)).toBeLessThan(1e-6);
});
