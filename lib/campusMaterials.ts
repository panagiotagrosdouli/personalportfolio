import * as THREE from "three";
import {createSurfaceData,type SurfaceData,type Surface} from "./campusSurfaceData";
export function createSurfaceMaps(kind:Surface,seed:number,anisotropy:number){return surfaceTextures(createSurfaceData(kind,seed),anisotropy);}
export function surfaceTextures({size,color,height,roughness}:SurfaceData,anisotropy:number){
 const make=(data:Uint8Array,srgb:boolean)=>{const t=new THREE.DataTexture(data,size,size);t.colorSpace=srgb?THREE.SRGBColorSpace:THREE.NoColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=Math.min(8,anisotropy);t.needsUpdate=true;return t;};
 return {color:make(color,true),height:make(height,false),roughness:make(roughness,false)};
}
export function applySurfaceMaps(material:THREE.MeshStandardMaterial,maps:ReturnType<typeof createSurfaceMaps>,repeat:number,bump:number){
 material.map=maps.color.clone();material.bumpMap=maps.height.clone();material.roughnessMap=maps.roughness.clone();
 for(const t of [material.map,material.bumpMap,material.roughnessMap]){t.repeat.set(repeat,repeat);t.needsUpdate=true;}
 material.bumpScale=bump;material.needsUpdate=true;
}
