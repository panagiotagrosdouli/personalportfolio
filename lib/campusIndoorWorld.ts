import type {MetricPoint,MetricRay} from "./metricOccupancy";
import type {CampusBounds} from "./campusMetricWorld";
export type IndoorFloor=0|1;
export type IndoorWall=Readonly<CampusBounds>;
export type IndoorFixture=Readonly<{bounds:IndoorWall;kind:"storage"|"workbench";height:number}>;
export const INDOOR_BOUNDS=Object.freeze({west:0,east:24,north:0,south:18});
export const INDOOR_BODY_RADIUS=.38;
export const INDOOR_WALL_HEIGHT=2.8;
export const INDOOR_FLOOR_HEIGHT=3.2;
const finite=(p:MetricPoint)=>Number.isFinite(p.x)&&Number.isFinite(p.z);
const rect=(west:number,east:number,north:number,south:number):IndoorWall=>Object.freeze({west,east,north,south});
/** Entirely invented two-floor test building. This is not a DUTH floor
 * plan, nor a georegistered extension of the exterior prior. Each floor
 * has distinct walls and openings. Vertical transport is not modeled. */
export class CampusIndoorWorld{
 readonly bounds:Readonly<CampusBounds>;
 readonly walls:readonly IndoorWall[];
 readonly fixtures:readonly IndoorFixture[];
 readonly spawn:Readonly<MetricPoint>=Object.freeze({x:2.125,z:9.125});
 constructor(readonly floor:IndoorFloor=0,readonly layout:"sealed"|"open-entry"|"closed-entry"="sealed",readonly furnished=false){
  if(floor!==0&&floor!==1)throw new RangeError("Invalid synthetic floor");
  if(layout!=="sealed"&&floor!==0)throw new RangeError("Entry fixture is ground floor only");
  this.bounds=layout==="sealed"?INDOOR_BOUNDS:Object.freeze({west:-8,east:24,north:0,south:18});
  const west=layout==="open-entry"?[rect(0,.5,0,7.25),rect(0,.5,10.75,18)]:[rect(0,.5,0,18)];
  const walls=[...west,rect(23.5,24,0,18),rect(.5,23.5,0,.5),rect(.5,23.5,17.5,18)];
  // A central corridor and three rooms per side, connected by 2.5 m
  // openings. Door positions differ by floor; no door is traversed by fiat.
  for(const z of [7,11]){
   const openings=floor===0?[3,11,19]:[2,10,18];
   let x=.5;
   for(const a of openings){walls.push(rect(x,a,z-.25,z+.25));x=a+2.5;}
   walls.push(rect(x,23.5,z-.25,z+.25));
  }
  for(const x of [8,16]){
   walls.push(rect(x-.25,x+.25,.5,6.75),rect(x-.25,x+.25,11.25,17.5));
  }
  // An interior obstruction gives the upper-floor experiment a different
  // visibility pattern without changing the map coordinate convention.
  if(floor===1)walls.push(rect(13,14.25,2,4.75));
  // Optional furnished reference. The same solid floor-level rectangles are
  // used for the plant, sensor rays, clearance and visual fixture geometry.
  // Workbenches are closed-base units, not open tables a robot could enter.
  if(furnished&&layout!=="sealed")throw new RangeError("Furnished experiment requires a sealed floor");
  this.fixtures=Object.freeze(furnished?[
   {bounds:rect(1.05,2.1,1.05,3.35),kind:"storage" as const,height:1.75},
   {bounds:rect(9.1,11.55,1.1,2.1),kind:"workbench" as const,height:1.42},
   {bounds:rect(19,22,1.15,2.12),kind:"workbench" as const,height:1.42},
   {bounds:rect(1.1,3.45,15.3,16.55),kind:"storage" as const,height:1.65},
   {bounds:rect(10.3,12.85,15.4,16.48),kind:"workbench" as const,height:1.42},
   {bounds:rect(20.1,22.55,15.25,16.4),kind:"workbench" as const,height:1.42}
  ].map(item=>Object.freeze(item)):[]);
  this.walls=Object.freeze([...walls,...this.fixtures.map(f=>f.bounds)]);
 }
 contains(p:MetricPoint){return this.walls.some(w=>p.x>=w.west&&p.x<=w.east&&p.z>=w.north&&p.z<=w.south);}
 clear(p:MetricPoint,r=INDOOR_BODY_RADIUS){
  if(!finite(p)||!Number.isFinite(r)||r<0||p.x-r<this.bounds.west||p.x+r>this.bounds.east||p.z-r<this.bounds.north||p.z+r>this.bounds.south)return false;
  return this.walls.every(w=>Math.hypot(Math.max(w.west-p.x,0,p.x-w.east),Math.max(w.north-p.z,0,p.z-w.south))>r);
 }
 /** Exact 2-D segment / axis-aligned wall intersection, normalized range.
  * The same immutable rectangles are used for plant clearance and render. */
 ray(origin:MetricPoint,angle:number,maxRange=8):{range:number;hit:boolean}|undefined{
  if(!finite(origin)||!Number.isFinite(angle)||!Number.isFinite(maxRange)||maxRange<=0||maxRange>30||origin.x<this.bounds.west||origin.x>this.bounds.east||origin.z<this.bounds.north||origin.z>this.bounds.south||this.contains(origin))return;
  const dx=Math.cos(angle),dz=Math.sin(angle);let best=maxRange,hit=false;
  for(const w of this.walls){
   let lo=0,hi=best;
   for(const [p,v,min,max] of [[origin.x,dx,w.west,w.east],[origin.z,dz,w.north,w.south]]){
    if(Math.abs(v)<1e-12){if(p<min||p>max){hi=-1;break;}continue;}
    const a=(min-p)/v,b=(max-p)/v;lo=Math.max(lo,Math.min(a,b));hi=Math.min(hi,Math.max(a,b));
   }
   if(lo<=hi&&lo>0&&lo<=best){best=lo;hit=true;}
  }
  return {range:best,hit};
 }
 scan(p:MetricPoint,heading=0):MetricRay[]{
  if(!finite(p)||!Number.isFinite(heading))return [];
  const rays:MetricRay[]=[];
  for(let i=0;i<180;i++){
   const a=heading+i*Math.PI/90,r=this.ray(p,a);if(!r)continue;
   rays.push({end:{x:p.x+r.range*Math.cos(a),z:p.z+r.range*Math.sin(a)},hit:r.hit});
  }
  return rays;
 }
}
