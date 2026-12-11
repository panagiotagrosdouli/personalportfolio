import * as THREE from "three";
/** Scene-local ownership for immutable, dimensioned architecture geometry.
 * No mesh transforms, materials, UVs or draw ordering are pooled. */
export class StaticBoxGeometryPool {
 private readonly cache=new Map<string,THREE.BoxGeometry>();
 requests=0;
 get size(){return this.cache.size;}
 get(width:number,height:number,depth:number){
  const key=JSON.stringify([width,height,depth]);
  if(![width,height,depth].every(Number.isFinite))throw Error("Nonfinite box dimensions");
  this.requests++;
  let g=this.cache.get(key);
  if(!g){g=new THREE.BoxGeometry(width,height,depth);this.cache.set(key,g);}
  return g;
 }
 geometries(){return this.cache.values();}
 dispose(){for(const geometry of this.cache.values())geometry.dispose();this.cache.clear();}
}
