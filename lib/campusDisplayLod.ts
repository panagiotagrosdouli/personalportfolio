import * as THREE from "three";
/** Temporary presentation-only detail selection. The original visibility
 * flags are restored even if the display renderer fails. Never call this
 * around a sensor capture, collision query, or simulated observation. */
export type CampusDetailBatch={mesh:THREE.Object3D;center:THREE.Vector3;radius:number;kind:"trim"|"foliage"};
export function withCampusDisplayLod(batches:readonly CampusDetailBatch[],eye:THREE.Vector3,constrained:boolean,render:()=>void){
 const changed:THREE.Object3D[]=[];
 try{
  if(constrained)for(const item of batches){
   const distance=eye.distanceTo(item.center)-item.radius;
   if(item.mesh.visible&&distance>(item.kind==="trim"?22:36)){item.mesh.visible=false;changed.push(item.mesh);}
  }
  render();
  return changed.length;
 }finally{for(const mesh of changed)mesh.visible=true;}
}
