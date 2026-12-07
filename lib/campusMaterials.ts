import * as THREE from "three";
// Authored procedural material samples, not measured DUTH materials.
type Surface = "concrete" | "asphalt" | "grass";
export function createSurfaceMaps(kind:Surface,seed:number,anisotropy:number){
 const size=256,color=new Uint8Array(size*size*4),height=new Uint8Array(size*size*4);
 let state=seed>>>0;
 const rand=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;};
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const i=(y*size+x)*4;
  const broad=Math.sin(x*Math.PI/64)*Math.cos(y*Math.PI/32)+.5*Math.sin((x+y)*Math.PI/16);
  const grain=rand()-.5,fleck=rand()<.035?-.12:0;
  const v=kind==="concrete"?.83+grain*.12+broad*.025+fleck:kind==="asphalt"?.72+grain*.23+broad*.035+fleck:.76+grain*.25+broad*.07;
  const relief=kind==="concrete"?.5+grain*.25+fleck:kind==="asphalt"?.5+grain*.55+fleck:.5+grain*.6;
  const byte=(n:number)=>Math.round(255*THREE.MathUtils.clamp(n,0,1));
  color.set([byte(v),byte(v*(kind==="grass"?1.04:1)),byte(v*(kind==="grass"?.86:.98)),255],i);
  height.set([byte(relief),byte(relief),byte(relief),255],i);
 }
 const make=(data:Uint8Array,srgb:boolean)=>{const t=new THREE.DataTexture(data,size,size);t.colorSpace=srgb?THREE.SRGBColorSpace:THREE.NoColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=Math.min(8,anisotropy);t.needsUpdate=true;return t;};
 return {color:make(color,true),height:make(height,false)};
}
export function applySurfaceMaps(material:THREE.MeshStandardMaterial,maps:ReturnType<typeof createSurfaceMaps>,repeat:number,bump:number){
 material.map=maps.color.clone();material.bumpMap=maps.height.clone();
 for(const t of [material.map,material.bumpMap]){t.repeat.set(repeat,repeat);t.needsUpdate=true;}
 material.bumpScale=bump;material.needsUpdate=true;
}
