import {describe,it,expect,vi} from "vitest";
import * as THREE from "three";
import {batchRigidAndroidMeshes} from "../lib/androidMeshBatch";

describe("rigid airframe render batching",()=>{
 it("preserves world triangle geometry, shared resources and articulated rotors",()=>{
  const rig=new THREE.Group(),rotor=new THREE.Group();
  rig.position.set(1,2,-3);rig.rotation.y=.3;rotor.position.set(3,0,0);rig.add(rotor);
  const g=new THREE.BoxGeometry(1,1,1),solid=new THREE.MeshStandardMaterial(),transparent=new THREE.MeshStandardMaterial({transparent:true});
  const first=new THREE.Mesh(g,solid),second=new THREE.Mesh(g,solid),named=new THREE.Mesh(g,solid),blade=new THREE.Mesh(g,transparent),hub=new THREE.Mesh(g,solid);
  first.position.x=-2;second.position.x=2;second.rotation.y=.3;named.name="survey-sensor-housing";named.position.z=3;
  rig.add(first,second,named);rotor.add(blade,hub);
  rig.updateMatrixWorld(true);
  const triangles=(meshes:THREE.Mesh[])=>meshes.flatMap(mesh=>{
   const geo=mesh.geometry,position=geo.getAttribute("position"),index=geo.index;
   return Array.from({length:index?.count??position.count},(_,i)=>new THREE.Vector3().fromBufferAttribute(position,index?.getX(i)??i).applyMatrix4(mesh.matrixWorld));
  });
  const expected=triangles([first,second]),dispose=vi.spyOn(g,"dispose"),counts=batchRigidAndroidMeshes(rig,{rootOnly:true,preserveNamed:true,batchName:"Rigid quadrotor material batch"});
  expect(counts).toEqual({before:3,after:2});expect(rotor.children).toEqual([blade,hub]);expect(named.parent).toBe(rig);expect(dispose).not.toHaveBeenCalled();
  const batch=rig.getObjectByName("Rigid quadrotor material batch") as THREE.Mesh;
  rig.updateMatrixWorld(true);
  expect(batch.material).toBe(solid);const actual=triangles([batch]);
  expect(actual.length).toBe(expected.length);actual.forEach((v,i)=>expect(v.distanceTo(expected[i])).toBeLessThan(1e-6));
  rotor.rotation.z=.7;rig.updateMatrixWorld(true);expect(blade.parent).toBe(rotor);
  batch.geometry.dispose();g.dispose();solid.dispose();transparent.dispose();
 });
 it("does not merge different shadow flags or transparent meshes",()=>{
  const root=new THREE.Group(),geo=new THREE.BoxGeometry(),opaque=new THREE.MeshStandardMaterial(),glass=new THREE.MeshStandardMaterial({transparent:true});
  const a=new THREE.Mesh(geo,opaque),b=new THREE.Mesh(geo,opaque),c=new THREE.Mesh(geo,glass),d=new THREE.Mesh(geo,glass);
  b.castShadow=true;root.add(a,b,c,d);
  expect(batchRigidAndroidMeshes(root,{rootOnly:true,preserveNamed:true})).toEqual({before:4,after:4});
  expect(root.children).toEqual([a,b,c,d]);geo.dispose();opaque.dispose();glass.dispose();
 });
});

it("retains indexed triangles, normals and UVs with less merged buffer storage",()=>{
 const root=new THREE.Group(),g=new THREE.BoxGeometry(1,2,3,4,4,4),m=new THREE.MeshStandardMaterial();
 const parts=[new THREE.Mesh(g,m),new THREE.Mesh(g,m)];parts[1].position.set(2,1,-1);parts[1].rotation.y=.4;root.add(...parts);root.updateMatrixWorld(true);
 const read=(part:THREE.Mesh)=>{
  const geometry=part.geometry,normalMatrix=new THREE.Matrix3().getNormalMatrix(part.matrixWorld),p=geometry.getAttribute("position"),n=geometry.getAttribute("normal"),uv=geometry.getAttribute("uv");
  return Array.from({length:geometry.index?.count??p.count},(_,i)=>{const j=geometry.index?.getX(i)??i;return [...new THREE.Vector3().fromBufferAttribute(p,j).applyMatrix4(part.matrixWorld).toArray(),...new THREE.Vector3().fromBufferAttribute(n,j).applyNormalMatrix(normalMatrix).toArray(),uv.getX(j),uv.getY(j)];});
 };
 const expected=parts.flatMap(read);
 batchRigidAndroidMeshes(root);root.updateMatrixWorld(true);
 const merged=root.children[0] as THREE.Mesh;
 expect(merged.geometry.index).not.toBeNull();const actual=read(merged);
 expect(actual.length).toBe(expected.length);
 actual.forEach((v,i)=>v.forEach((x,j)=>expect(x).toBeCloseTo(expected[i][j],5)));
 const bytes=root.userData.rigidBatchGeometryBytes;
 expect(bytes.mergedBytes).toBeLessThan(bytes.expandedBytes);
 merged.geometry.dispose();m.dispose();
});
