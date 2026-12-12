/** Authored deterministic textures; no Three.js or DOM dependency. */
const lerp=(a:number,b:number,t:number)=>(1-t)*a+t*b;
const clamp=(v:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,v));
export type Surface = "concrete" | "asphalt" | "grass";
export function createSurfaceData(kind:Surface,seed:number){
 const size=256,color=new Uint8Array(size*size*4),height=new Uint8Array(size*size*4),roughness=new Uint8Array(size*size*4);
 let state=seed>>>0;
 const rand=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;};
 // Periodic multiscale value noise avoids the conspicuous sinusoidal/checker pattern.
 // Precompute horizontal interpolation for each lattice row. Float64
 // retains the original JavaScript arithmetic and the same random stream.
 const fields=[4,9,23].map(n=>{
  const values=Float32Array.from({length:n*n},()=>rand());
  const coords=Array.from({length:size},(_,i)=>{const p=i/size*n,lo=Math.floor(p),v=p-lo;return {lo,hi:(lo+1)%n,w:v*v*(3-2*v)};});
  const rows=new Float64Array(n*size);
  for(let y=0;y<n;y++)for(let x=0;x<size;x++){const c=coords[x];rows[y*size+x]=lerp(values[y*n+c.lo],values[y*n+c.hi],c.w);}
  return {coords,rows};
 });
 const sample=(field:typeof fields[number],x:number,y:number)=>{
  const c=field.coords[y];
  return lerp(field.rows[c.lo*size+x],field.rows[c.hi*size+x],c.w)-.5;
 };
 const byte=(n:number)=>Math.round(255*clamp(n,0,1));
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const i=(y*size+x)*4;
  const broad=sample(fields[0],x,y)*1.3+sample(fields[1],x,y)*.75+sample(fields[2],x,y)*.35;
  const grain=rand()-.5,fleck=rand()<.035?-.12:0;
  // Macro-scale mottling survives optical downsampling. Fine grain alone
  // disappears in a 128x96 wide-angle sensor. These are authored surfaces,
  // not measured site textures or artificial tracking overlays.
  const v=kind==="concrete"?.83+grain*.12+broad*.10+fleck:kind==="asphalt"?.72+grain*.23+broad*.20+fleck:.76+grain*.25+broad*.24;
  const relief=kind==="concrete"?.5+grain*.25+fleck:kind==="asphalt"?.5+grain*.55+fleck:.5+grain*.6;
  const dry=kind==="grass"?Math.max(0,broad+.12)*.045:0;
  color[i]=byte(v+dry);color[i+1]=byte(v*(kind==="grass"?1.025:1)-dry*.28);color[i+2]=byte(v*(kind==="grass"?.86:.98)+dry*.35);color[i+3]=255;
  height[i]=height[i+1]=height[i+2]=byte(relief);height[i+3]=255;
  // Roughness is a linear scalar; it modulates the existing PBR material.
  const r=byte(clamp((kind==="concrete"?.92:.97)+broad*.055+grain*.035,.82,1));
  roughness[i]=roughness[i+1]=roughness[i+2]=r;roughness[i+3]=255;
 }
 return {size,color,height,roughness};
}
export type SurfaceData=ReturnType<typeof createSurfaceData>;
export const campusSurfaceSpecs=[["concrete",5],["asphalt",11],["grass",13]] as const;
export function createCampusSurfaceData(){return campusSurfaceSpecs.map(([kind,seed])=>createSurfaceData(kind,seed));}

/** Display-only 8 m colour tile from the unchanged 4 m source. Smooth periodic
 * weights mix four translated/rotated views at the same texel density.
 * The original sensor colour, height and roughness arrays are not modified. */
export const DISPLAY_GRASS_SIZE=512;
export function createDisplayGrass(source:Uint8Array){
 if(source.length!==256*256*4)throw Error("Expected 256px RGBA grass");
 const size=DISPLAY_GRASS_SIZE,out=new Uint8Array(size*size*4);
 const weights=Float64Array.from({length:size},(_,i)=>(1-Math.cos(2*Math.PI*i/size))/2);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const u=x&255,v=y&255,wx=weights[x],wy=weights[y];
  const a=(v*256+u)*4,b=(((u+73)&255)*256+((255-v+119)&255))*4;
  const c=(((255-v+41)&255)*256+((255-u+157)&255))*4,d=(((255-u+193)&255)*256+((v+29)&255))*4;
  const i=(y*size+x)*4;
  for(let k=0;k<3;k++){
   const top=(1-wx)*source[a+k]+wx*source[b+k],bottom=(1-wx)*source[c+k]+wx*source[d+k];
   out[i+k]=Math.round((1-wy)*top+wy*bottom);
  }
  out[i+3]=255;
 }
 return out;
}
