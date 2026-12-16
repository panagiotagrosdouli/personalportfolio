import type {FlightVector} from "./dronePhysics";
import type {MetricPoint} from "./metricOccupancy";
export type CampusBounds={west:number;east:number;north:number;south:number};
export type CampusReturn={point:FlightVector;range:number;surface:"ground"|"roof"|"facade";edge?:number};
const finite=(p:MetricPoint)=>[p.x,p.z].every(Number.isFinite)&&Math.abs(p.x)<250&&Math.abs(p.z)<250;
const cross=(ax:number,az:number,bx:number,bz:number)=>ax*bz-az*bx;
const segmentDistance=(p:MetricPoint,a:MetricPoint,b:MetricPoint)=>{
 const dx=b.x-a.x,dz=b.z-a.z,t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.z-a.z)*dz)/Math.max(1e-12,dx*dx+dz*dz)));
 return Math.hypot(p.x-a.x-t*dx,p.z-a.z-t*dz);
};
/** A single metric exterior world. The public OSM polygon is a mission prior;
 * the 9 m solid extrusion and flat ground are explicitly synthetic. The
 * same polygon drives render geometry, range returns and contact checks. */
export class CampusMetricWorld{
 readonly outline:readonly Readonly<MetricPoint>[];
 readonly bounds:CampusBounds;
 readonly limits:CampusBounds;
 readonly height=9;
 constructor(points:readonly MetricPoint[]){
  if(points.length<3||points.length>512||points.some(p=>!finite(p)))throw new RangeError("Invalid campus polygon");
  const area=points.reduce((sum,p,i)=>{const q=points[(i+1)%points.length];return sum+cross(p.x,p.z,q.x,q.z);},0)/2;
  if(Math.abs(area)<1||points.some((p,i)=>Math.hypot(p.x-points[(i+1)%points.length].x,p.z-points[(i+1)%points.length].z)<1e-5))throw new RangeError("Degenerate campus polygon");
  this.outline=Object.freeze(points.map(p=>Object.freeze({...p})));
  const xs=points.map(p=>p.x),zs=points.map(p=>p.z);
  this.bounds={west:Math.min(...xs),east:Math.max(...xs),north:Math.min(...zs),south:Math.max(...zs)};
  const b=this.bounds;this.limits={west:b.west-24,east:b.east+24,north:b.north-24,south:b.south+24};
 }
 contains(p:MetricPoint){
  let inside=false;
  for(let i=0,j=this.outline.length-1;i<this.outline.length;j=i++){
   const a=this.outline[i],b=this.outline[j];
   if((a.z>p.z)!==(b.z>p.z)&&p.x<(b.x-a.x)*(p.z-a.z)/(b.z-a.z)+a.x)inside=!inside;
  }
  return inside;
 }
 wallDistance(p:MetricPoint){
  let d=Infinity;
  for(let i=0;i<this.outline.length;i++)d=Math.min(d,segmentDistance(p,this.outline[i],this.outline[(i+1)%this.outline.length]));
  return d;
 }
 inBounds(p:MetricPoint,r=0){const b=this.limits;return finite(p)&&Number.isFinite(r)&&r>=0&&p.x-r>=b.west&&p.x+r<=b.east&&p.z-r>=b.north&&p.z+r<=b.south;}
 groundClear(p:MetricPoint,r:number){return this.inBounds(p,r)&&!this.contains(p)&&this.wallDistance(p)>r;}
 flightClear(p:FlightVector,r=.45){return this.inBounds(p,r)&&Number.isFinite(p.y)&&p.y>=.17&&p.y<=35&&(p.y-r>this.height||this.groundClear(p,r));}
 /** Simulator sensor boundary. Directions are normalized, range is metres.
  * The controller never receives this world as an occupancy oracle. */
 ray(origin:FlightVector,direction:FlightVector,maxRange:number):CampusReturn|undefined{
  const n=Math.hypot(direction.x,direction.y,direction.z);
  if(![origin.x,origin.y,origin.z,n,maxRange].every(Number.isFinite)||n<1e-8||maxRange<=0||maxRange>100)return;
  const dx=direction.x/n,dy=direction.y/n,dz=direction.z/n;
  let hit:CampusReturn|undefined;
  const accept=(t:number,surface:CampusReturn["surface"],edge?:number)=>{
   if(t<1e-6||t>maxRange||hit&&t>=hit.range)return;
   hit={point:{x:origin.x+t*dx,y:origin.y+t*dy,z:origin.z+t*dz},range:t,surface,edge};
  };
  if(Math.abs(dy)>1e-9){
   const t=-origin.y/dy;if(t>0)accept(t,"ground");
   const r=(this.height-origin.y)/dy;
   if(r>0&&this.contains({x:origin.x+r*dx,z:origin.z+r*dz}))accept(r,"roof");
  }
  for(let i=0;i<this.outline.length;i++){
   const a=this.outline[i],b=this.outline[(i+1)%this.outline.length],sx=b.x-a.x,sz=b.z-a.z,den=cross(dx,dz,sx,sz);
   if(Math.abs(den)<1e-10)continue;
   const qx=a.x-origin.x,qz=a.z-origin.z,t=cross(qx,qz,sx,sz)/den,u=cross(qx,qz,dx,dz)/den,y=origin.y+t*dy;
   if(u>=0&&u<=1&&y>=0&&y<=this.height)accept(t,"facade",i);
  }
  return hit;
 }
}
export function campusWorldFromGeoJSON(input:unknown){
 const f=input as {geometry?:{type?:unknown;coordinates?:unknown};properties?:{osm_way?:unknown}};
 if(!f||f.geometry?.type!=="Polygon"||f.properties?.osm_way!==468190902||!Array.isArray(f.geometry.coordinates)||f.geometry.coordinates.length!==1)throw Error("Expected source ECE polygon 468190902");
 const ring=f.geometry.coordinates[0];
 if(!Array.isArray(ring)||ring.length<4||ring.length>513||ring.some(p=>!Array.isArray(p)||p.length<2||!Number.isFinite(p[0])||!Number.isFinite(p[1])||Math.abs(p[0]-24.91409)>.01||Math.abs(p[1]-41.13966)>.01))throw Error("Invalid source coordinates");
 const first=ring[0],last=ring[ring.length-1];
 if(first[0]!==last[0]||first[1]!==last[1])throw Error("Unclosed source polygon");
 return new CampusMetricWorld(ring.slice(0,-1).map(([lon,lat])=>({x:(lon-24.91409)*111319.49*Math.cos(41.13966*Math.PI/180),z:-(lat-41.13966)*111319.49})));
}
export function perimeterCheckpoints(b:CampusBounds,offset=8,spacing=3,reverse=false){
 if(![b.west,b.east,b.north,b.south,offset,spacing].every(Number.isFinite)||b.west>=b.east||b.north>=b.south||offset<1||offset>20||spacing<1||spacing>10)throw Error("Invalid perimeter");
 const x=(b.west+b.east)/2,z=b.south+offset;
 const corners=[{x,z},{x:b.east+offset,z},{x:b.east+offset,z:b.north-offset},{x:b.west-offset,z:b.north-offset},{x:b.west-offset,z},{x,z}];
 if(reverse)corners.reverse();
 const route=[corners[0]];
 for(let i=1;i<corners.length;i++){
  const a=corners[i-1],p=corners[i],n=Math.ceil(Math.hypot(p.x-a.x,p.z-a.z)/spacing);
  for(let k=1;k<=n;k++)route.push({x:a.x+(p.x-a.x)*k/n,z:a.z+(p.z-a.z)*k/n});
 }
 return route;
}
