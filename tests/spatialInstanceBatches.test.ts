import {describe,it,expect} from "vitest";
import * as THREE from "three";
import {spatialInstanceBatches} from "../lib/spatialInstanceBatches";
describe("conservative spatial instance batching",()=>{
 it("preserves every instance exactly once, including negative coordinates and boundaries",()=>{
  const points=[{x:-32,z:0},{x:-.01,z:0},{x:0,z:0},{x:31.99,z:0},{x:32,z:0},{x:0,z:-32}];
  const groups=spatialInstanceBatches(points,32);
  expect(groups.map(g=>g.length)).toEqual([2,2,1,1]);
  expect(groups.flat()).toEqual(points);expect(groups.flat()[0]).toBe(points[0]);
  expect(spatialInstanceBatches([],32)).toEqual([]);
  expect(()=>spatialInstanceBatches(points,0)).toThrow();
  expect(()=>spatialInstanceBatches([{x:NaN,z:0}],32)).toThrow();
 });
 it("allows whole off-camera batches to be rejected without clipping long rotated panels",()=>{
  const geometry=new THREE.BoxGeometry(1,1,1),material=new THREE.MeshBasicMaterial();
  const data=[{x:0,z:-10,w:4,angle:.7},{x:95,z:-10,w:120,angle:.4},{x:190,z:-10,w:2,angle:0}];
  const cam=new THREE.PerspectiveCamera(60,1,.1,80);cam.updateMatrixWorld();
  const frustum=new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));
  const transform=new THREE.Object3D();
  const groups=spatialInstanceBatches(data,32).map(batch=>{
   const mesh=new THREE.InstancedMesh(geometry,material,batch.length);
   batch.forEach((p,i)=>{transform.position.set(p.x,0,p.z);transform.rotation.y=p.angle;transform.scale.set(p.w,3,1);transform.updateMatrix();mesh.setMatrixAt(i,transform.matrix);});
   mesh.computeBoundingSphere();mesh.updateMatrixWorld(true);
   const matrix=new THREE.Matrix4();
   for(let i=0;i<batch.length;i++){mesh.getMatrixAt(i,matrix);for(const x of [-.5,.5])for(const y of [-.5,.5])for(const z of [-.5,.5])expect(mesh.boundingSphere!.distanceToPoint(new THREE.Vector3(x,y,z).applyMatrix4(matrix))).toBeLessThanOrEqual(1e-5);}
   return mesh;
  });
  expect(frustum.intersectsObject(groups[0])).toBe(true);
  expect(frustum.intersectsObject(groups[2])).toBe(false);
  groups.forEach(g=>g.dispose());geometry.dispose();material.dispose();
 });
});
