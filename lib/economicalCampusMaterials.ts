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
  m.color.copy(source.color);m.emissive.copy(source.emissive);
  m.emissiveIntensity=source.emissiveIntensity;m.opacity=source.opacity;m.visible=source.visible;
  return m;
 }
 render(scene:THREE.Scene,draw:()=>void){
  const original:{mesh:THREE.Mesh;material:THREE.Material|THREE.Material[]}[]=[];
  try{
   scene.traverseVisible(object=>{
    if(!(object instanceof THREE.Mesh))return;
    const material=object.material;
    const next=Array.isArray(material)?material.map(m=>this.simplified(m)):this.simplified(material);
    if(next!==material){original.push({mesh:object,material});object.material=next;}
   });
   draw();
  }finally{for(const {mesh,material} of original)mesh.material=material;}
 }
 dispose(){for(const material of this.cache.values())material.dispose();this.cache.clear();}
}
