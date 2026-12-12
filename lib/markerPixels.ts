/** Pixel-only fiducial component selection; no scene truth or camera pose. */
export function markerPixels(rgba:Uint8Array,depth:Float32Array,width:number,height:number,near=.04,maxRange=8,policy:"legacy"|"chroma"="chroma"){
 if(!Number.isFinite(near)||!Number.isFinite(maxRange)||near<=0||maxRange<=near)return;
 if(!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||rgba.length!==width*height*4||depth.length!==width*height)return;
 // Disconnected color speckles must not accumulate into a fictitious target.
 // A depth-consistent connected component supplies each candidate.
 const mask=new Uint8Array(depth.length);
 for(let k=0;k<depth.length;k++){
  const i=k*4,z=depth[k],r=rgba[i],g=rgba[i+1],b=rgba[i+2];
  if(!Number.isFinite(z)||z<near||z>maxRange)continue;
  const bright=r>170&&b>170&&g<85&&r-g>100&&b-g>100;
  // Extend to dim, saturated magenta only. Keep an absolute noise floor
  // and require balanced red and blue to reject red or violet distractors.
  const weaker=Math.min(r,b),stronger=Math.max(r,b);
  const dim=policy==="chroma"&&weaker-g>100&&weaker<=170&&
    4*g<=weaker&&5*weaker>=4*stronger;
  if(bright||dim)mask[k]=1;
 }
 let best:number[]=[],second=0;
 for(let k=0;k<mask.length;k++){
  if(!mask[k])continue;
  const component=[k];mask[k]=0;
  for(let i=0;i<component.length;i++){
   const p=component[i],x=p%width;
   const neighbors=[x>0?p-1:-1,x+1<width?p+1:-1,p-width,p+width];
   for(const q of neighbors)if(q>=0&&q<mask.length&&mask[q]&&Math.abs(depth[q]-depth[p])<.20){mask[q]=0;component.push(q);}
  }
  if(component.length>best.length){second=best.length;best=component;}else second=Math.max(second,component.length);
 }
 // Similar-sized competing components are ambiguous. A single fiducial is assumed.
 if(best.length<4||second>=4&&second>=best.length*.75)return;
 const samples=best.map(k=>({x:k%width,y:Math.floor(k/width),z:depth[k]}));
 const zs=samples.map(p=>p.z).sort((a,b)=>a-b),median=zs[Math.floor(zs.length/2)];
 const inliers=samples.filter(p=>Math.abs(p.z-median)<.20);
 if(inliers.length<4)return;
 const x=inliers.reduce((n,p)=>n+p.x+.5,0)/inliers.length,y=inliers.reduce((n,p)=>n+p.y+.5,0)/inliers.length;
 return {x,y,depth:median,pixels:inliers.length};
}
export function axialBackprojection(x:number,y:number,depth:number,width:number,height:number,fovDeg:number,aspect:number){
 const tan=Math.tan(fovDeg*Math.PI/360);
 return {x:(2*x/width-1)*tan*aspect*depth,y:(2*y/height-1)*tan*depth,z:-depth};
}
