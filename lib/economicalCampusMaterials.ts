import * as THREE from "three";

/** Display-only low-cost lighting for sustained rendering load. Geometry,
 * raster resolution, textures, depth ordering and the original sensor pass
 * remain unchanged. Never replace custom shaders or transmissive materials. */
export class EconomicalCampusMaterials {
 private readonly cache=new Map<THREE.MeshStandardMaterial,THREE.MeshLambertMaterial>();
 private simplified(source:THREE.Material):THREE.Material {
  if(!(source instanceof THREE.MeshStandardMaterial))return source;
  if(source instanceof THREE.MeshPhysicalMaterial&&source.transmission>0)return source;
  let m=this.cache.get(source);
  if(!m){
   m=new THREE.MeshLambertMaterial({
    map:source.map,alphaMap:source.alphaMap,vertexColors:source.vertexColors,
    side:source.side,flatShading:source.flatShading,transparent:source.transparent,
    depthTest:source.depthTest,depthWrite:source.depthWrite,alphaTest:source.alphaTest,
    blending:source.blending,polygonOffset:source.polygonOffset,
    polygonOffsetFactor:source.polygonOffsetFactor,polygonOffsetUnits:source.polygonOffsetUnits,
    emissiveMap:source.emissiveMap,wireframe:source.wireframe,visible:source.visible,
   });
   m.name=source.name+" · adaptive diffuse";
   this.cache.set(source,m);
  }
  if(m.map!==source.map){const shaderChanged=Boolean(m.map)!==Boolean(source.map);m.map=source.map;if(shaderChanged)m.needsUpdate=true;}
  m.color.copy(source.color);m.emissive.copy(source.emissive);
  m.emissiveIntensity=source.emissiveIntensity;m.opacity=source.opacity;m.visible=source.visible;
  return m;
 }
 render(scene:THREE.Scene,draw:()=>void){
  const original:{mesh:THREE.Mesh;material:THREE.Material|THREE.Material[]}[]=[];
  // Shared campus materials need synchronization only once per synchronous
  // display pass. Recompute on the next pass so animated colors still update.
  const resolved=new Map<THREE.Material,THREE.Material>(),arrays=new Map<THREE.Material[],THREE.Material[]>();
  const resolve=(source:THREE.Material)=>{
   const cached=resolved.get(source);if(cached)return cached;
   const next=this.simplified(source);resolved.set(source,next);return next;
  };
  const resolveArray=(source:THREE.Material[])=>{
   const cached=arrays.get(source);if(cached)return cached;
   const mapped=source.map(resolve),next=mapped.every((m,i)=>m===source[i])?source:mapped;
   arrays.set(source,next);return next;
  };
  try{
   scene.traverseVisible(object=>{
    if(!(object instanceof THREE.Mesh))return;
    const material=object.material;
    const next=Array.isArray(material)?resolveArray(material):resolve(material);
    if(next!==material){original.push({mesh:object,material});object.material=next;}
   });
   draw();
  }finally{for(const {mesh,material} of original)mesh.material=material;}
 }
 dispose(){for(const material of this.cache.values())material.dispose();this.cache.clear();}
}
