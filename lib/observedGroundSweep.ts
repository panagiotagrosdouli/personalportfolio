import type {Point} from "./trajectoryDemo";
/** Conservative raster check: every cell intersecting the swept disk's
 * bounding circle at <= half-cell sample spacing must be observed free.
 * The added half-step and cell half-diagonal cover unsampled centres.
 * Inputs in metres, map values in log odds. No truth geometry. */
export function observedGroundSweep(map:Float32Array,nx:number,ny:number,cellM:number,points:readonly Point[],radiusM:number){
 if(!Number.isSafeInteger(nx)||!Number.isSafeInteger(ny)||nx<=0||ny<=0||map.length!==nx*ny||!Number.isFinite(cellM)||cellM<=0||!Number.isFinite(radiusM)||radiusM<=0||!points.length||points.some(p=>!Number.isFinite(p.x)||!Number.isFinite(p.y)))return false;
 const step=cellM/2,pad=radiusM+step/2+cellM/Math.sqrt(2);
 const clear=(x:number,y:number)=>{
  const left=Math.floor((x-pad)/cellM),right=Math.floor((x+pad)/cellM),top=Math.floor((y-pad)/cellM),bottom=Math.floor((y+pad)/cellM);
  if(left<0||top<0||right>=nx||bottom>=ny)return false;
  for(let j=top;j<=bottom;j++)for(let i=left;i<=right;i++){
   if(Math.hypot((i+.5)*cellM-x,(j+.5)*cellM-y)>pad)continue;
   const v=map[j*nx+i];if(!Number.isFinite(v)||v>-.34)return false;
  }
  return true;
 };
 if(!clear(points[0].x,points[0].y))return false;
 for(let i=1;i<points.length;i++){
  const a=points[i-1],b=points[i],n=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)/step));
  if(!Number.isSafeInteger(n)||n>10000)return false;
  for(let j=1;j<=n;j++){const t=j/n;if(!clear(a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t))return false;}
 }
 return true;
}
