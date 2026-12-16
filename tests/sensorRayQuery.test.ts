import {describe,it,expect} from "vitest";
import * as THREE from "three";
import {createSensorRayQuery} from "../lib/sensorRayQuery";

describe("conservative static sensor ray broad phase",()=>{
 it("preserves all exact hits, including rotated meshes, instances, inside and grazing rays",()=>{
  const geometry=new THREE.BoxGeometry(2,2,2),material=new THREE.MeshBasicMaterial({side:THREE.DoubleSide});
  const group=new THREE.Group(),meshes:THREE.Mesh[]=[];
  for(let i=0;i<36;i++){const m=new THREE.Mesh(geometry,material);m.position.set((i%6)*5-10,0,Math.floor(i/6)*5-10);m.rotation.y=i*.13;group.add(m);meshes.push(m);}
  const instances=new THREE.InstancedMesh(geometry,material,2);
  instances.setMatrixAt(0,new THREE.Matrix4().makeTranslation(3,0,3));instances.setMatrixAt(1,new THREE.Matrix4().makeTranslation(-3,0,-3));group.add(instances);meshes.push(instances);
  group.position.set(1,2,-1);group.rotation.y=.17;group.updateMatrixWorld(true);
  const reference=new THREE.Raycaster(),query=createSensorRayQuery(meshes),hits:THREE.Intersection[]=[];
  for(const near of [0,.5])for(const far of [8,80])for(let x=-16;x<=16;x+=2)for(let z=-16;z<=16;z+=2){
   reference.near=near;reference.far=far;reference.set(new THREE.Vector3(x,9,z),new THREE.Vector3(.08,-1,.03).normalize());
   const expected=reference.intersectObjects(meshes,false);
   const actual=query.intersect(reference,hits);
   expect(actual.map(h=>[h.object.id,h.instanceId,h.distance,h.faceIndex])).toEqual(expected.map(h=>[h.object.id,h.instanceId,h.distance,h.faceIndex]));
  }
  const corner=new THREE.Mesh(geometry,material);corner.updateMatrixWorld(true);
  const local=createSensorRayQuery([corner]);
  for(const origin of [new THREE.Vector3(0,0,0),new THREE.Vector3(1,1,5)]){
   reference.near=0;reference.far=80;reference.set(origin,new THREE.Vector3(0,0,-1));
   expect(local.intersect(reference,hits).map(h=>h.distance)).toEqual(reference.intersectObject(corner,false).map(h=>h.distance));
  }
  expect(query.candidatesTested).toBeLessThan(query.potentialTests/2);
  geometry.dispose();material.dispose();instances.dispose();
 });
 it("does not exclude a custom raycast outside its geometry bounds",()=>{
  const mesh=new THREE.Mesh(new THREE.BoxGeometry(),new THREE.MeshBasicMaterial());
  mesh.position.x=100;mesh.updateMatrixWorld(true);
  mesh.raycast=(_ray,hits)=>{hits.push({distance:2,point:new THREE.Vector3(0,0,-2),object:mesh});};
  const ray=new THREE.Raycaster(new THREE.Vector3(),new THREE.Vector3(0,0,-1));
  expect(createSensorRayQuery([mesh]).intersect(ray,[])[0]?.distance).toBe(2);
  mesh.geometry.dispose();mesh.material.dispose();
 });
});

it("prunes a large hierarchy while retaining exact hits and stable ties with unknown objects",()=>{
 const geometry=new THREE.BoxGeometry(1,1,1),material=new THREE.MeshBasicMaterial({side:THREE.DoubleSide});
 const meshes:THREE.Mesh[]=[];
 for(let z=0;z<32;z++)for(let x=0;x<32;x++){
  const mesh=new THREE.Mesh(geometry,material);mesh.position.set(x*3,0,z*3);mesh.updateMatrixWorld(true);meshes.push(mesh);
 }
 const coincident=new THREE.Mesh(geometry,material);coincident.updateMatrixWorld(true);meshes.splice(1,0,coincident);
 const custom=new THREE.Mesh(geometry,material);custom.position.x=1000;custom.updateMatrixWorld(true);
 custom.raycast=(_ray,hits)=>{hits.push({distance:4,point:new THREE.Vector3(),object:custom});};
 meshes.splice(9,0,custom);
 const query=createSensorRayQuery(meshes),hits:THREE.Intersection[]=[];
 for(let x=0;x<32;x+=3)for(let z=0;z<32;z+=3){
  const ray=new THREE.Raycaster(new THREE.Vector3(x*3,4,z*3),new THREE.Vector3(0,-1,0));
  const signature=(values:THREE.Intersection[])=>values.map(h=>[h.object.id,h.distance,h.faceIndex]);
  expect(signature(query.intersect(ray,hits))).toEqual(signature(ray.intersectObjects(meshes,false)));
 }
 expect(query.boundsTests).toBeLessThan(query.potentialTests/4);
 geometry.dispose();material.dispose();
});

it("prunes beyond finite sensor range while keeping boundary, inside and custom hits",()=>{
 const geometry=new THREE.BoxGeometry(2,2,2),material=new THREE.MeshBasicMaterial({side:THREE.DoubleSide});
 const meshes:THREE.Mesh[]=[];
 for(let i=0;i<64;i++){const m=new THREE.Mesh(geometry,material);m.position.z=-i*4;m.updateMatrixWorld(true);meshes.push(m);}
 const custom=new THREE.Mesh(geometry,material);custom.position.z=-1000;custom.updateMatrixWorld(true);
 custom.raycast=(_ray,hits)=>{hits.push({distance:2,point:new THREE.Vector3(0,0,-2),object:custom});};
 meshes.push(custom);
 const query=createSensorRayQuery(meshes),hits:THREE.Intersection[]=[];
 for(const far of [0,1,3,7,8]){
  const ray=new THREE.Raycaster(new THREE.Vector3(),new THREE.Vector3(0,0,-1),0,far);
  const sig=(a:THREE.Intersection[])=>a.map(h=>[h.object.id,h.distance,h.faceIndex]);
  expect(sig(query.intersect(ray,hits))).toEqual(sig(ray.intersectObjects(meshes,false)));
 }
 expect(query.candidatesTested).toBeLessThan(query.potentialTests/8);
 geometry.dispose();material.dispose();
});


it("retains original narrow-phase behavior for non-unit rays",()=>{
 const geometry=new THREE.BoxGeometry(2,2,2),material=new THREE.MeshBasicMaterial({side:THREE.DoubleSide});
 const meshes=Array.from({length:40},(_,i)=>{const mesh=new THREE.Mesh(geometry,material);mesh.position.z=-i*4;mesh.updateMatrixWorld(true);return mesh;});
 const ray=new THREE.Raycaster(new THREE.Vector3(0,0,3),new THREE.Vector3(0,0,-2),0,15);
 const signature=(hits:THREE.Intersection[])=>hits.map(h=>[h.object.id,h.distance,h.faceIndex]);
 expect(signature(createSensorRayQuery(meshes).intersect(ray,[]))).toEqual(signature(ray.intersectObjects(meshes,false)));
 geometry.dispose();material.dispose();
});
