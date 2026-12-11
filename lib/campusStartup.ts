import type {Object3D} from "three";
/** Use exactly the existing flight initialization deadlines. A pending
 * input is not a reason to run redundant temporary GPU passes. */
export function awaitingCampusAssets(elapsedMs:number,footprint:string|undefined,terrain:string|undefined,environment:string|undefined){
 return ((footprint==="loading"||terrain==="loading")&&elapsedMs<=20000)||(environment==="loading"&&elapsedMs<=4000);
}
/** Freeze only immutable, attached world-space subtrees. Their parent
 * transforms and their own transforms must never change thereafter.
 * Visibility, material, raycasting and sensor passes are unaffected. */
export function freezeStaticCampusTransforms(root:Object3D){
 root.updateWorldMatrix(true,true);
 let count=0;root.traverse(object=>{
  object.matrixAutoUpdate=false;object.matrixWorldAutoUpdate=false;object.matrixWorldNeedsUpdate=false;count++;
 });
 return count;
}
