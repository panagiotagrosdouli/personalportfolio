import * as THREE from "three";
/** Fit the actual projected bounding-box corners with margin on both axes.
 * The camera direction is unchanged; no alteration to model scale or geometry. */
export function studioCameraDistance(bounds:THREE.Box3,direction:THREE.Vector3,verticalFov:number,aspect:number,fill=.76){
 if(bounds.isEmpty()||!Number.isFinite(aspect)||aspect<=0||verticalFov<=0||verticalFov>=170||fill<=0||fill>=1||direction.lengthSq()<1e-8)throw new RangeError("Invalid studio framing");
 const outward=direction.clone().normalize(),right=new THREE.Vector3().crossVectors(new THREE.Vector3(0,1,0),outward).normalize(),up=new THREE.Vector3().crossVectors(outward,right).normalize();
 if(right.lengthSq()<1e-8)throw new RangeError("Vertical studio camera");
 const center=bounds.getCenter(new THREE.Vector3()),tan=Math.tan(verticalFov*Math.PI/360)*fill;
 let distance=0;
 for(const x of [bounds.min.x,bounds.max.x])for(const y of [bounds.min.y,bounds.max.y])for(const z of [bounds.min.z,bounds.max.z]){
  const p=new THREE.Vector3(x,y,z).sub(center),depth=p.dot(outward);
  distance=Math.max(distance,depth+Math.max(Math.abs(p.dot(up))/tan,Math.abs(p.dot(right))/(tan*aspect)));
 }
 return Math.max(.02,distance);
}
