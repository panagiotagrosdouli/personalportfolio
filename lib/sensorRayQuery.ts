import * as THREE from "three";

type BoundedEntry={index:number;bounds:THREE.Box3};
type RayNode={bounds:THREE.Box3;entries:BoundedEntry[]}|{bounds:THREE.Box3;left:RayNode;right:RayNode};
/** Conservative median-split hierarchy over the current world bounds. */
function buildRayNode(entries:BoundedEntry[]):RayNode{
 const bounds=new THREE.Box3();for(const entry of entries)bounds.union(entry.bounds);
 if(entries.length<=8)return {bounds,entries};
 const size=bounds.getSize(new THREE.Vector3());
 const axis=size.x>=size.y&&size.x>=size.z?"x":size.y>=size.z?"y":"z";
 entries.sort((a,b)=>(a.bounds.min[axis]+a.bounds.max[axis])-(b.bounds.min[axis]+b.bounds.max[axis])||a.index-b.index);
 const middle=Math.floor(entries.length/2);
 return {bounds,left:buildRayNode(entries.slice(0,middle)),right:buildRayNode(entries.slice(middle))};
}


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
  const {min,max}=bounds;
  const magnitude=Math.max(1,Math.abs(min.x),Math.abs(min.y),Math.abs(min.z),Math.abs(max.x),Math.abs(max.y),Math.abs(max.z));
  if(!Number.isFinite(magnitude))return {mesh,bounds:null};
  // Keep grazing and boundary rays in the exact narrow phase.
  bounds.expandByScalar(1e-7*magnitude);
  return {mesh,bounds};
 });
 const bounded:BoundedEntry[]=[],unbounded:number[]=[];
 entries.forEach(({bounds},index)=>{if(bounds)bounded.push({index,bounds});else unbounded.push(index);});
 const tree=bounded.length>=32?buildRayNode(bounded):undefined;
 const candidates:THREE.Mesh[]=[],indices:number[]=[];
 let candidatesTested=0,potentialTests=0,boundsTests=0;
 const hitPoint=new THREE.Vector3();
 const intersects=(ray:THREE.Ray,bounds:THREE.Box3,far:number)=>{
  boundsTests++;
  if(bounds.containsPoint(ray.origin))return true;
  const hit=ray.intersectBox(bounds,hitPoint);
  if(!hit)return false;
  // Bounding boxes are already padded. Keep a second tolerance at the
  // range boundary; uncertain/nonfinite distances go to the exact raycast.
  const distance=ray.origin.distanceTo(hit);
  return !Number.isFinite(distance)||distance<=far+1e-7*Math.max(1,far,distance);
 };
 const visit=(node:RayNode,ray:THREE.Ray,far:number)=>{
  if(!intersects(ray,node.bounds,far))return;
  if("entries" in node){for(const entry of node.entries)if(intersects(ray,entry.bounds,far))indices.push(entry.index);}
  else{visit(node.left,ray,far);visit(node.right,ray,far);}
 };
 return {
  get candidatesTested(){return candidatesTested;},
  get potentialTests(){return potentialTests;},
  get boundsTests(){return boundsTests;},
  intersect(raycaster:THREE.Raycaster,hits:THREE.Intersection[]){
   candidates.length=0;hits.length=0;
   potentialTests+=entries.length;
   // Three expects a normalized direction. For unusual input, retain the
   // previous unbounded broad phase rather than assume metric range.
   const {origin,direction}=raycaster.ray;
   const normalized=[origin.x,origin.y,origin.z,direction.x,direction.y,direction.z].every(Number.isFinite)&&Math.abs(direction.lengthSq()-1)<1e-9;
   if(!normalized){candidatesTested+=surfaces.length;return raycaster.intersectObjects(surfaces.slice(),false,hits);}
   const far=Number.isFinite(raycaster.far)&&raycaster.far>=0?raycaster.far:Infinity;
   if(tree){
    indices.length=0;
    for(const index of unbounded)indices.push(index);
    visit(tree,raycaster.ray,far);
    // Exact Three.js narrow phase and stable input ordering, including ties.
    indices.sort((a,b)=>a-b);
    for(const index of indices)candidates.push(entries[index].mesh);
   }else for(const {mesh,bounds} of entries)if(!bounds||intersects(raycaster.ray,bounds,far))candidates.push(mesh);
   candidatesTested+=candidates.length;
   return raycaster.intersectObjects(candidates,false,hits);
  }
 };
}
