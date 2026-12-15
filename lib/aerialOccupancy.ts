import type {FlightVector} from "./dronePhysics";
export type VoxelCell={x:number;y:number;z:number};
export type Occupancy="unknown"|"free"|"occupied";
type Evidence={freeAt:number;hitAt:number};
const finite=(p:FlightVector)=>[p.x,p.y,p.z].every(Number.isFinite);
const key=(p:VoxelCell)=>p.x+","+p.y+","+p.z;
const manhattan=(a:VoxelCell,b:VoxelCell)=>Math.abs(a.x-b.x)+Math.abs(a.y-b.y)+Math.abs(a.z-b.z);
const neighbors:readonly VoxelCell[]=[{x:1,y:0,z:0},{x:-1,y:0,z:0},{x:0,y:1,z:0},{x:0,y:-1,z:0},{x:0,y:0,z:1},{x:0,y:0,z:-1}];
export type OccupancyPlan={kind:"goal"|"frontier"|"hold";path:FlightVector[];expanded:number};
/** Local, expiring ray evidence, not a proof of empty voxel volume.
 * Unknown/expired cells are never authorized by the search. */
export class AerialOccupancy{
 private evidence=new Map<string,Evidence>();
 readonly resolution=1;
 readonly maxAge=3;
 readonly capacity=6000;
 cell(p:FlightVector):VoxelCell{return {x:Math.floor(p.x),y:Math.floor(p.y),z:Math.floor(p.z)};}
 center(p:VoxelCell):FlightVector{return {x:p.x+.5,y:p.y+.5,z:p.z+.5};}
 clear(){this.evidence.clear();}
 private observe(p:VoxelCell,time:number,hit:boolean){
  const k=key(p),e=this.evidence.get(k)??{freeAt:-Infinity,hitAt:-Infinity};
  if(hit)e.hitAt=Math.max(e.hitAt,time);else e.freeAt=Math.max(e.freeAt,time);
  this.evidence.delete(k);this.evidence.set(k,e);
  if(this.evidence.size>this.capacity){const oldest=this.evidence.keys().next().value;if(oldest!==undefined)this.evidence.delete(oldest);}
 }
 observeRay(origin:FlightVector,end:FlightVector,hit:boolean,time:number){
  if(!finite(origin)||!finite(end)||!Number.isFinite(time)||time<0)return;
  const d=Math.hypot(end.x-origin.x,end.y-origin.y,end.z-origin.z);
  if(d<.05||d>12)return;
  const steps=Math.ceil(d/.22),endCell=this.cell(end);
  for(let i=0;i<steps;i++){
   const t=i/steps,p=this.cell({x:origin.x+(end.x-origin.x)*t,y:origin.y+(end.y-origin.y)*t,z:origin.z+(end.z-origin.z)*t});
   if(hit&&(key(p)===key(endCell)||d*(1-t)<.35))continue;
   this.observe(p,time,false);
  }
  if(hit)this.observe(endCell,time,true);
 }
 state(p:VoxelCell,time:number):Occupancy{
  const e=this.evidence.get(key(p));if(!e||!Number.isFinite(time))return "unknown";
  if(time>=e.hitAt&&time-e.hitAt<=this.maxAge)return "occupied";
  if(time>=e.freeAt&&time-e.freeAt<=this.maxAge&&e.freeAt>e.hitAt)return "free";
  return "unknown";
 }
 stats(time:number){
  let free=0,occupied=0;
  for(const k of this.evidence.keys()){const [x,y,z]=k.split(",").map(Number),state=this.state({x,y,z},time);if(state==="free")free++;else if(state==="occupied")occupied++;}
  return {free,occupied,retained:this.evidence.size};
 }
 plan(start:FlightVector,goal:FlightVector,time:number,uncertaintyM:number):OccupancyPlan{
  const hold=(expanded=0):OccupancyPlan=>({kind:"hold",path:[],expanded});
  if(!finite(start)||!finite(goal)||!Number.isFinite(time)||!Number.isFinite(uncertaintyM)||uncertaintyM<0||uncertaintyM>.65)return hold();
  const s=this.cell(start),g=this.cell(goal),sk=key(s);
  // Maintain the local flight altitude envelope; permit observed vertical
  // detours only in this bounded slab, never a descent to the ground.
  const low=Math.max(2,Math.min(s.y,g.y)-1),high=Math.max(s.y,g.y)+1;
  const cache=new Map<string,boolean>();
  const traversable=(p:VoxelCell)=>{
   const k=key(p),known=cache.get(k);if(known!==undefined)return known;
   let free=p.y>=low&&p.y<=high&&manhattan(s,p)<=12&&this.state(p,time)==="free";
   // Inflate recent occupied evidence. Sparse free observations are not
   // expanded into unknown space. The independent physical guard still applies.
   if(free)for(let dx=-2;dx<=2&&free;dx++)for(let dy=-2;dy<=2&&free;dy++)for(let dz=-2;dz<=2;dz++){
    if(Math.hypot(dx,dy,dz)>1.25+uncertaintyM)continue;
    if(this.state({x:p.x+dx,y:p.y+dy,z:p.z+dz},time)==="occupied"){free=false;break;}
   }
   cache.set(k,free);return free;
  };
  if(!traversable(s))return hold();
  type Node={p:VoxelCell;cost:number;score:number;parent?:string};
  const nodes=new Map<string,Node>([[sk,{p:s,cost:0,score:manhattan(s,g)}]]),open=new Set([sk]),closed=new Set<string>();
  let best=sk,bestH=manhattan(s,g),expanded=0,found=false;
  while(open.size&&expanded<1200){
   let current:string|undefined;
   for(const k of open)if(current===undefined||nodes.get(k)!.score<nodes.get(current)!.score)current=k;
   if(current===undefined)break;
   open.delete(current);closed.add(current);expanded++;
   const n=nodes.get(current)!,h=manhattan(n.p,g);
   if(h<bestH){best=current;bestH=h;}
   if(h===0){best=current;found=true;break;}
   for(const d of neighbors){
    const p={x:n.p.x+d.x,y:n.p.y+d.y,z:n.p.z+d.z},k=key(p),cost=n.cost+1;
    if(closed.has(k)||!traversable(p)||cost>=(nodes.get(k)?.cost??Infinity))continue;
    nodes.set(k,{p,cost,score:cost+manhattan(p,g),parent:current});open.add(k);
   }
  }
  if(best===sk)return hold(expanded);
  const path:FlightVector[]=[];
  for(let k:string|undefined=best;k!==undefined;k=nodes.get(k)?.parent)path.push(this.center(nodes.get(k)!.p));
  path.reverse();
  return {kind:found?"goal":"frontier",path,expanded};
 }
}
