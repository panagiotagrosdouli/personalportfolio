import type {FlightVector} from "./dronePhysics";
export type RoadPaint={positions:number[];indices:number[];dashCount:number};
/** World-space paint ribbons, in metres. The input centreline is schematic.
 * This does not claim that these paint markings exist at the real campus. */
export function roadPaintGeometry(points:readonly FlightVector[],halfWidth=3.1):RoadPaint{
 const positions:number[]=[],indices:number[]=[];let dashCount=0;
 if(points.length<2||!Number.isFinite(halfWidth)||halfWidth<1||points.some(p=>![p.x,p.y,p.z].every(Number.isFinite)))return {positions,indices,dashCount};
 const cumulative=[0];
 for(let i=1;i<points.length;i++)cumulative.push(cumulative[i-1]+Math.hypot(points[i].x-points[i-1].x,points[i].z-points[i-1].z));
 const total=cumulative.at(-1)!;
 if(total<=0||total>2000)return {positions,indices,dashCount};
 const at=(s:number)=>{
  let i=1;while(i<cumulative.length-1&&cumulative[i]<s)i++;
  const a=points[i-1],b=points[i],span=cumulative[i]-cumulative[i-1],t=span>0?Math.max(0,Math.min(1,(s-cumulative[i-1])/span)):0;
  return {x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t+.008,z:a.z+(b.z-a.z)*t,nx:span>0?-(b.z-a.z)/span:0,nz:span>0?(b.x-a.x)/span:0};
 };
 const strip=(start:number,end:number,offset:number,width:number)=>{
  const sections=Math.max(1,Math.ceil((end-start)/.45)),base=positions.length/3;
  for(let i=0;i<=sections;i++){
   const p=at(start+(end-start)*i/sections);
   for(const side of [-1,1]){const n=offset+side*width/2;positions.push(p.x+p.nx*n,p.y,p.z+p.nz*n);}
   if(i<sections){const k=base+i*2;indices.push(k,k+1,k+2,k+1,k+3,k+2);}
  }
 };
 for(const side of [-1,1])strip(0,total,side*(halfWidth-.18),.10);
 for(let start=1.5;start+1.5<=total-1;start+=5){strip(start,Math.min(start+2.5,total-1),0,.12);dashCount++;}
 return {positions,indices,dashCount};
}
export function parkingPaintGeometry(x:number,start:number,end:number,width=5.7):RoadPaint{
 const positions:number[]=[],indices:number[]=[];let dashCount=0;
 if(![x,start,end,width].every(Number.isFinite)||end<=start||width<=0||end-start>1000)return {positions,indices,dashCount};
 const rect=(x0:number,x1:number,z0:number,z1:number)=>{const k=positions.length/3;positions.push(x0,.056,z0,x1,.056,z0,x1,.056,z1,x0,.056,z1);indices.push(k,k+2,k+1,k,k+3,k+2);};
 for(let z=start;z<=end;z+=2.6){rect(x-width/2,x+width/2,z-.045,z+.045);dashCount++;}
 rect(x-width/2-.045,x-width/2+.045,start,end);
 return {positions,indices,dashCount};
}
