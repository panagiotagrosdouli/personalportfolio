import * as THREE from "three";
/** Small procedural robot-only surface maps. The maps are illustrative
 * industrial material samples, not scans of the original robot. */
export function createRobotMicrotexture(kind:"carbon"|"paint",seed=91){
 const n=128,albedo=new Uint8Array(n*n*4),relief=new Uint8Array(n*n*4),roughness=new Uint8Array(n*n*4);
 let state=seed>>>0;
 const rand=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;};
 const byte=(x:number)=>Math.round(255*Math.max(0,Math.min(1,x)));
 const wave=Float64Array.from({length:n},(_,i)=>Math.sin(2*Math.PI*i/8));
 const detail=Float64Array.from({length:n*2-1},(_,i)=>.5+.5*Math.sin(2*Math.PI*i/4));
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const i=(y*n+x)*4,noise=rand()-.5;
  const warp=wave[x],weft=wave[y];
  const yarn=((Math.floor(x/16)+Math.floor(y/16))%2===0?warp:weft);
  const fine=detail[x+y];
  const scratch=kind==="paint"&&((x+3*y)%53===0)&&rand()<.13?.12:0;
  const color=kind==="carbon"?.77+.10*yarn+.025*fine+.035*noise:.98+.015*noise-scratch*.3;
  const bump=kind==="carbon"?.5+.18*yarn+.06*fine+.035*noise:.5+.08*noise-scratch;
  const rough=kind==="carbon"?.47+.1*yarn+.06*noise:.31+.05*noise+scratch;
  albedo[i]=albedo[i+1]=albedo[i+2]=byte(color);albedo[i+3]=255;
  relief[i]=relief[i+1]=relief[i+2]=byte(bump);relief[i+3]=255;
  roughness[i]=roughness[i+1]=roughness[i+2]=byte(rough);roughness[i+3]=255;
 }
 const texture=(data:Uint8Array,srgb=false)=>{
  const t=new THREE.DataTexture(data,n,n,THREE.RGBAFormat);
  t.colorSpace=srgb?THREE.SRGBColorSpace:THREE.NoColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;
  t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.anisotropy=4;t.needsUpdate=true;
  return t;
 };
 return {map:texture(albedo,true),bumpMap:texture(relief),roughnessMap:texture(roughness)};
}
