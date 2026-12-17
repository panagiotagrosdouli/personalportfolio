import type {FlightVector} from "./dronePhysics";
export type SurfaceStrip={positions:number[];uv:number[];indices:number[];length:number};
/** Flat, display-only pavement beside an illustrative road. The acceptance
 * predicate operates on each vertex; rejected spans are not bridged. No new
 * obstacle or sensor surface is implied by these visual finishes. */
export function roadsideStrip(points:readonly FlightVector[],inner:number,outer:number,accept:(x:number,z:number)=>boolean,height=.038):SurfaceStrip{
 const result:SurfaceStrip={positions:[],uv:[],indices:[],length:0};
 if(points.length<2||points.length>4096||![inner,outer,height].every(Number.isFinite)||inner>=outer||points.some(p=>![p.x,p.y,p.z].every(Number.isFinite)))return result;
 const sections=points.map((p,i)=>{
  const a=points[Math.max(0,i-1)],b=points[Math.min(points.length-1,i+1)],dx=b.x-a.x,dz=b.z-a.z,n=Math.hypot(dx,dz);
  if(n<1e-8)return undefined;
  const nx=-dz/n,nz=dx/n;
  return [inner,outer].map(o=>({x:p.x+nx*o,z:p.z+nz*o}));
 });
 let distance=0;
 for(let i=1;i<points.length;i++){
  const span=Math.hypot(points[i].x-points[i-1].x,points[i].z-points[i-1].z);
  const a=sections[i-1],b=sections[i];
  if(a&&b&&span>1e-8&&[...a,...b].every(p=>accept(p.x,p.z))&&accept((a[0].x+b[1].x)/2,(a[0].z+b[1].z)/2)){
   const k=result.positions.length/3;
   for(const p of [...a,...b])result.positions.push(p.x,height,p.z);
   result.uv.push(0,distance,1,distance,0,distance+span,1,distance+span);
   result.indices.push(k,k+1,k+2,k+1,k+3,k+2);
   result.length+=span;
  }
  distance+=span;
 }
 return result;
}
