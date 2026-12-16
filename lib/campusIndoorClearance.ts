import type {MetricOccupancy,MetricPoint,GridCell} from "./metricOccupancy";
import type {CampusBounds} from "./campusMetricWorld";
import {withinCampusRegion} from "./campusRoutePlanner";
/** Whole-cell circular clearance, with separate unknown and occupied
 * diagnostics. No geometry oracle and no write to the occupancy map. */
export function indoorClearanceReport(map:MetricOccupancy,p:MetricPoint,radius:number){
 const c=map.cell(p);if(!c||!Number.isFinite(radius)||radius<0||radius>2)return null;
 const n=Math.ceil(radius/map.resolution)+1,rr=radius*radius+1e-12;
 let free=0,unknown=0,occupied=0;
 for(let j=-n;j<=n;j++)for(let i=-n;i<=n;i++){
  const x=Math.max(0,Math.abs(i)-1)*map.resolution,z=Math.max(0,Math.abs(j)-1)*map.resolution;
  if(x*x+z*z>rr)continue;
  const state=map.state(c.i+i,c.j+j);
  if(state==="free")free++;else if(state==="unknown")unknown++;else occupied++;
 }
 return {free,unknown,occupied};
}
/** Every source cell traversed by a continuous segment must be clear
 * at the requested radius. Corner crossings conservatively check both
 * adjacent cells. Unlike equidistant samples, narrow crossings cannot
 * be missed. Valid for the indoor whole-cell disk map. */
export function indoorSweptClear(map:MetricOccupancy,a:MetricPoint,b:MetricPoint,radius:number,bounds:CampusBounds){
 const start=map.cell(a),end=map.cell(b);
 if(!start||!end||!withinCampusRegion(a,bounds,radius)||!withinCampusRegion(b,bounds,radius))return false;
 const valid=(c:GridCell)=>map.clear(c,radius);
 if(!valid(start))return false;
 const dx=b.x-a.x,dz=b.z-a.z,sx=Math.sign(dx),sz=Math.sign(dz),r=map.resolution;
 let i=start.i,j=start.j,tx=dx===0?Infinity:(map.origin.x+(i+(sx>0?1:0))*r-a.x)/dx,tz=dz===0?Infinity:(map.origin.z+(j+(sz>0?1:0))*r-a.z)/dz;
 const stepX=dx===0?Infinity:r/Math.abs(dx),stepZ=dz===0?Infinity:r/Math.abs(dz);
 while(i!==end.i||j!==end.j){
  const x=i===end.i?Infinity:tx,z=j===end.j?Infinity:tz;
  if(Math.abs(x-z)<1e-12){
   if(!valid({i:i+sx,j})||!valid({i,j:j+sz}))return false;
   i+=sx;j+=sz;tx+=stepX;tz+=stepZ;
  }else if(x<z){i+=sx;tx+=stepX;}else{j+=sz;tz+=stepZ;}
  if(!valid({i,j}))return false;
 }
 return true;
}
