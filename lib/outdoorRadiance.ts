type RGB={r:number;g:number;b:number};
type XYZ={x:number;y:number;z:number};
/** Linear HDR equirectangular radiance. Latitude-dependent color and
 * trigonometry are evaluated once per row/column, not once per texel.
 * Same texel coordinates, color interpolation, sun lobe and Float32 output. */
export function createOutdoorRadiance(top:RGB,horizon:RGB,earth:RGB,sun:XYZ){
 const width=256,height=128,pixels=new Float32Array(width*height*4);
 const cosPhi=new Float64Array(width),sinPhi=new Float64Array(width);
 for(let x=0;x<width;x++){const phi=(x+.5)/width*2*Math.PI;cosPhi[x]=Math.cos(phi);sinPhi[x]=Math.sin(phi);}
 for(let y=0;y<height;y++){
  const theta=(y+.5)/height*Math.PI,h=Math.cos(theta),s=Math.sin(theta);
  const target=h>=0?top:earth,weight=h>=0?Math.pow(h,.55):Math.min(1,-h*4);
  const r=horizon.r+(target.r-horizon.r)*weight,g=horizon.g+(target.g-horizon.g)*weight,b=horizon.b+(target.b-horizon.b)*weight;
  for(let x=0;x<width;x++){
   const glow=Math.pow(Math.max(0,(-s*cosPhi[x])*sun.x+h*sun.y+(s*sinPhi[x])*sun.z),64)*1.6;
   const i=(y*width+x)*4;
   pixels[i]=r+glow;pixels[i+1]=g+glow*.91;pixels[i+2]=b+glow*.74;pixels[i+3]=1;
  }
 }
 return pixels;
}
