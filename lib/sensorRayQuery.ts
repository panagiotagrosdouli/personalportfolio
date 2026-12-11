import * as THREE from "three";

/** Build a conservative broad phase for a batch of rays against static sensor
 * surfaces. Caller has updated world matrices and selected visible meshes.
 * This only excludes disjoint bounds: Three's original triangle raycast,
 * material side, near/far clipping, and stable input order remain authoritative.
 * Unknown/deforming/custom raycast objects bypass the broad phase. */
export function createSensorRayQuery(surfaces:readonly THREE.Mesh[]){
 const entries=surfaces.map(mesh=>{
  let local:THREE.Box3|null=null;
  if(mesh instanceof THREE.InstancedMesh&&mesh.raycast===THREE.InstancedMesh.prototype.raycast&&!mesh.morphTexture){
   mesh.computeBoundingBox();local=mesh.boundingBox;
  }else if(mesh.raycast===THREE.Mesh.prototype.raycast&&!(mesh instanceof THREE.SkinnedMesh)&&!mesh.morphTargetInfluences?.length&&mesh.geometry instanceof THREE.BufferGeometry){
   if(!mesh.geometry.boundingBox)mesh.geometry.computeBoundingBox();
   local=mesh.geometry.boundingBox;
  }
  if(!local||local.isEmpty())return {mesh,bounds:null};
  const bounds=local.clone().applyMatrix4(mesh.matrixWorld);
  const magnitude=Math.max(1,...bounds.min.toArray().map(Math.abs),...bounds.max.toArray().map(Math.abs));
  if(!Number.isFinite(magnitude))return {mesh,bounds:null};
  // Keep grazing and boundary rays in the exact narrow phase.
  bounds.expandByScalar(1e-7*magnitude);
  return {mesh,bounds};
 });
 const candidates:THREE.Mesh[]=[];
 let candidatesTested=0,potentialTests=0;
 return {
  get candidatesTested(){return candidatesTested;},
  get potentialTests(){return potentialTests;},
  intersect(raycaster:THREE.Raycaster,hits:THREE.Intersection[]){
   candidates.length=0;hits.length=0;
   potentialTests+=entries.length;
   for(const {mesh,bounds} of entries)if(!bounds||raycaster.ray.intersectsBox(bounds))candidates.push(mesh);
   candidatesTested+=candidates.length;
   return raycaster.intersectObjects(candidates,false,hits);
  }
 };
}
