import type {MetricOccupancy,MetricPoint,GridCell} from "./metricOccupancy";
import type {CampusBounds} from "./campusMetricWorld";
const id=(c:GridCell)=>c.i+","+c.j;
const neighbors=[[1,0],[-1,0],[0,1],[0,-1]] as const;
const distance=(a:MetricPoint,b:MetricPoint)=>Math.hypot(a.x-b.x,a.z-b.z);
type Node={cell:GridCell;parent:number;depth:number};
export function withinCampusRegion(p:MetricPoint,b:CampusBounds,radius=0){
 return [p.x,p.z,radius,b.west,b.east,b.north,b.south].every(Number.isFinite)&&radius>=0&&p.x-radius>=b.west&&p.x+radius<=b.east&&p.z-radius>=b.north&&p.z+radius<=b.south;
}
/** Search only the measured-free connected component. Bounds are an explicit
 * mission geofence, not a simulator collision oracle. No unseen shortcut. */
function search(map:MetricOccupancy,start:MetricPoint,radius:number,bounds:CampusBounds,maxTravel:number,maxVisited:number,target?:GridCell){
 const root=map.cell(start);
 if(!root||!Number.isFinite(radius)||radius<0||radius>1.5||!Number.isFinite(maxTravel)||maxTravel<0||!Number.isSafeInteger(maxVisited)||maxVisited<1||maxVisited>250000||!map.clear(root,radius)||!withinCampusRegion(map.center(root),bounds,radius))return;
 const nodes:Node[]=[{cell:root,parent:-1,depth:0}],seen=new Map([[id(root),0]]),attempted=new Set([id(root)]);
 const maxDepth=Math.floor(maxTravel/map.resolution);
 let exhausted=true;
 for(let k=0;k<nodes.length;k++){
  const n=nodes[k];if(target&&id(n.cell)===id(target))break;
  if(n.depth>=maxDepth){exhausted=false;continue;}
  for(const [x,z] of neighbors){
   const c={i:n.cell.i+x,j:n.cell.j+z},key=id(c);
   if(attempted.has(key))continue;attempted.add(key);
   if(!withinCampusRegion(map.center(c),bounds,radius)||!map.clear(c,radius))continue;
   if(nodes.length>=maxVisited){exhausted=false;break;}
   seen.set(key,nodes.length);nodes.push({cell:c,parent:k,depth:n.depth+1});
  }
  if(nodes.length>=maxVisited)break;
 }
 return {nodes,seen,exhausted,path:(n:number)=>{
  const path:MetricPoint[]=[];for(let k=n;k>=0;k=nodes[k].parent)path.push(map.center(nodes[k].cell));return path.reverse();
 }};
}
type RouteNode={cell:GridCell;depth:number;h:number;parent?:RouteNode};
const priority=(a:RouteNode,b:RouteNode)=>a.depth+a.h-b.depth-b.h||a.h-b.h;
class RouteHeap{
 private items:RouteNode[]=[];
 get length(){return this.items.length;}
 push(n:RouteNode){const a=this.items;let i=a.length;a.push(n);while(i>0){const p=(i-1)>>1;if(priority(a[p],n)<=0)break;a[i]=a[p];i=p;}a[i]=n;}
 pop(){const a=this.items,first=a[0],last=a.pop();if(!last||!a.length)return first;let i=0;
  while(2*i+1<a.length){let c=2*i+1;if(c+1<a.length&&priority(a[c+1],a[c])<0)c++;if(priority(last,a[c])<=0)break;a[i]=a[c];i=c;}a[i]=last;return first;
 }
}
export type KnownRouteResult={kind:"route";revision:number;path:MetricPoint[];distanceM:number;expanded:number}|{kind:"unavailable";reason:"invalid-input"|"endpoint-not-clear"|"search-limit"|"distance-limit"|"disconnected";expanded:number};
/** Goal-directed A* with an admissible Manhattan heuristic. The original
 * exhaustive frontier search can consume its budget before discovering a
 * perfectly valid home path. This independent search distinguishes limited
 * computation from a genuinely disconnected measured-free component. */
export function findKnownCampusRoute(map:MetricOccupancy,start:MetricPoint,goal:MetricPoint,radius:number,bounds:CampusBounds,maxTravel=600,maxVisited=160000):KnownRouteResult{
 const root=map.cell(start),target=map.cell(goal);
 const fail=(reason:Extract<KnownRouteResult,{kind:"unavailable"}>["reason"],expanded=0):KnownRouteResult=>({kind:"unavailable",reason,expanded});
 if(!root||!target||!Number.isFinite(radius)||radius<0||radius>1.5||!Number.isFinite(maxTravel)||maxTravel<0||!Number.isSafeInteger(maxVisited)||maxVisited<1||maxVisited>250000)return fail("invalid-input");
 const valid=(c:GridCell)=>withinCampusRegion(map.center(c),bounds,radius)&&map.clear(c,radius);
 if(!withinCampusRegion(start,bounds,radius)||!withinCampusRegion(goal,bounds,radius)||!valid(root)||!valid(target))return fail("endpoint-not-clear");
 const h=(c:GridCell)=>Math.abs(c.i-target.i)+Math.abs(c.j-target.j);
 const limit=Math.floor(maxTravel/map.resolution);
 if(h(root)>limit)return fail("distance-limit");
 const heap=new RouteHeap(),initial={cell:root,depth:0,h:h(root)},best=new Map([[id(root),0]]),blocked=new Set<string>();
 heap.push(initial);let expanded=0,limited=false;
 while(heap.length){
  const n=heap.pop();if(best.get(id(n.cell))!==n.depth)continue;
  if(expanded>=maxVisited)return fail("search-limit",expanded);
  expanded++;
  if(n.h===0){
   const path:MetricPoint[]=[];let q:RouteNode|undefined=n;
   while(q){path.push(map.center(q.cell));q=q.parent;}
   path.reverse();
   // Follow cell centres with cardinal steps; exact start/end add at
   // most sqrt(2)*resolution of travel within validated endpoint cells.
   const route=[{...start},...path,{...goal}];
   const distanceM=route.slice(1).reduce((sum,p,i)=>sum+distance(route[i],p),0);
   if(distanceM>maxTravel+1e-8)return fail("distance-limit",expanded);
   return {kind:"route",revision:map.revision,path:route,distanceM,expanded};
  }
  for(const [x,z] of neighbors){
   const c={i:n.cell.i+x,j:n.cell.j+z},k=id(c),depth=n.depth+1,heuristic=h(c);
   if(depth+heuristic>limit){limited=true;continue;}
   if((best.get(k)??Infinity)<=depth||blocked.has(k))continue;
   if(!valid(c)){blocked.add(k);continue;}
   best.set(k,depth);heap.push({cell:c,depth,h:heuristic,parent:n});
  }
 }
 return fail(limited?"distance-limit":"disconnected",expanded);
}
export function planKnownCampusRoute(map:MetricOccupancy,start:MetricPoint,goal:MetricPoint,radius:number,bounds:CampusBounds,maxTravel=600,maxVisited=160000){
 const result=findKnownCampusRoute(map,start,goal,radius,bounds,maxTravel,maxVisited);
 return result.kind==="route"?result:undefined;
}
export const HOME_SETTLE_RADIUS_M=.45;
/** Select a measured-clear docking pose inside the existing return region.
 * A blocked nominal point is not silently cleared. A blocked current
 * footprint cannot authorize any movement. The alternative goal stays
 * within 0.30 m; a 0.10 m tracking tolerance leaves margin to the original
 * 0.45 m settle radius. No widening of the return acceptance region. */
export function findCampusDockRoute(map:MetricOccupancy,start:MetricPoint,home:MetricPoint,radius:number,bounds:CampusBounds,maxTravel=600,maxVisited=160000){
 const direct=findKnownCampusRoute(map,start,home,radius,bounds,maxTravel,maxVisited);
 const root=map.cell(start),target=map.cell(home);
 const diagnostics={startClear:!!root&&withinCampusRegion(start,bounds,radius)&&map.clear(root,radius),nominalClear:!!target&&withinCampusRegion(home,bounds,radius)&&map.clear(target,radius)};
 if(direct.kind==="route")return {...direct,goal:{...home},alternative:false,...diagnostics};
 if(!diagnostics.startClear||!target||direct.reason==="invalid-input"||direct.reason==="search-limit"||direct.reason==="distance-limit")return {...direct,...diagnostics};
 // Do not dock near a positively occupied nominal home. Alternatives
 // address discretization or unknown neighbouring cells, not obstacles.
 if(map.state(target.i,target.j)==="occupied")return {...direct,...diagnostics};
 const n=Math.ceil(.30/map.resolution)+1,candidates:MetricPoint[]=[];
 for(let j=-n;j<=n;j++)for(let i=-n;i<=n;i++){
  const c={i:target.i+i,j:target.j+j},p=map.center(c);
  if(distance(p,home)>.30||!map.clear(c,radius)||!withinCampusRegion(p,bounds,radius))continue;
  candidates.push(p);
 }
 candidates.sort((a,b)=>distance(a,home)-distance(b,home)||distance(a,start)-distance(b,start));
 for(const goal of candidates.slice(0,8)){
  const result=findKnownCampusRoute(map,start,goal,radius,bounds,maxTravel,maxVisited);
  if(result.kind==="route")return {...result,goal,alternative:true,...diagnostics};
 }
 return {...direct,...diagnostics};
}
export type CampusFrontierDecision={kind:"explore"|"return";goal:MetricPoint;path:MetricPoint[];revision:number;returnReserveM:number;unknownNeighbors:number;reason:string}|{kind:"hold";reason:string};
/** A frontier must have an observed-free path AND a known path back home.
 * Reserve conservatively by returning through the present position, plus a
 * fixed margin. Search limits or exclusions do not prove full coverage. */
/** Coarse information-gain estimate, using the observed map only. A
 * ray stops at an occupied cell or geofence. Unknown space is a potential
 * observation, never a traversable cell or a guaranteed visible surface. */
export function estimateFrontierGain(map:MetricOccupancy,position:MetricPoint,bounds:CampusBounds,rangeM=12,requestedRegion?:CampusBounds){
 if(!Number.isFinite(rangeM)||rangeM<=0||rangeM>12||!withinCampusRegion(position,bounds))return 0;
 const root=map.cell(position);if(!root||map.state(root.i,root.j)!=="free")return 0;
 const unknown=new Set<string>();
 for(let k=0;k<32;k++){
  const a=k*Math.PI/16,dx=Math.cos(a),dz=Math.sin(a);
  for(let d=map.resolution/2;d<=rangeM;d+=map.resolution/2){
   const p={x:position.x+d*dx,z:position.z+d*dz};
   if(!withinCampusRegion(p,bounds))break;
   const c=map.cell(p);if(!c)break;
   const state=map.state(c.i,c.j);if(state==="occupied")break;
   if(state==="unknown"){
    // Count only the first unobserved cell along a ray. Occlusion behind
    // an unknown cell is itself unknown.
    if(!requestedRegion||withinCampusRegion(map.center(c),requestedRegion))unknown.add(id(c));break;
   }
  }
 }
 return unknown.size;
}
export function chooseCampusFrontier(map:MetricOccupancy,start:MetricPoint,home:MetricPoint,radius:number,bounds:CampusBounds,travelBudgetM:number,excluded:readonly MetricPoint[]=[],maxVisited=160000,requestedRegion?:CampusBounds):CampusFrontierDecision{
 if(!Number.isFinite(travelBudgetM)||travelBudgetM<0)return {kind:"hold",reason:"invalid-travel-budget"};
 const back=findCampusDockRoute(map,start,home,radius,bounds,Math.min(700,travelBudgetM),Math.max(maxVisited,160000));
 if(back.kind!=="route")return {kind:"hold",reason:"return-"+back.reason};
 const returnReserveM=back.distanceM+3;
 if(returnReserveM>travelBudgetM)return {kind:"hold",reason:"insufficient-known-return-budget"};
 const returnDecision=(reason:string):CampusFrontierDecision=>({kind:"return",goal:back.goal,path:back.path,revision:map.revision,returnReserveM,unknownNeighbors:0,reason});
 // Spend the exploration search budget near the current pose first.
 // The independent home route is never subject to this local horizon.
 const outwardBudget=Math.max(0,(travelBudgetM-returnReserveM)/2);
 const s=search(map,start,radius,bounds,Math.min(45,outwardBudget),maxVisited);
 if(!s)return returnDecision("no-observed-exploration-start");
 const shortlist=new Map<string,{index:number;score:number;gain:number}>();
 const requestedShortlist=new Map<string,{index:number;score:number;gain:number}>();
 let best=-1,bestScore=-Infinity,bestGain=0;
 const reach=Math.ceil(radius/map.resolution)+1,probe=reach+Math.max(1,Math.floor(1/map.resolution));
 for(let k=1;k<s.nodes.length;k++){
  const n=s.nodes[k],d=n.depth*map.resolution,p=map.center(n.cell);
  if(d<1||2*(d+map.resolution)+returnReserveM>travelBudgetM||excluded.some(q=>distance(p,q)<1.5))continue;
  // Probe a ring outside the already validated footprint. Unknown beyond
  // the geofence cannot create an exploration objective.
  let gain=0;
  for(const [x,z] of neighbors)for(let q=reach;q<=probe;q++){
   const c={i:n.cell.i+x*q,j:n.cell.j+z*q};
   if(!withinCampusRegion(map.center(c),bounds,radius)||map.state(c.i,c.j)==="occupied")break;
   if(map.state(c.i,c.j)==="unknown")gain++;
  }
  if(!gain)continue;
  const score=gain/(1+.08*d);
  if(score>bestScore){best=k;bestScore=score;bestGain=gain;}
  // Retain distinct spatial candidates rather than 24 nearly identical
  // adjacent cells. Expensive sensor visibility is evaluated only below.
  const bucket=Math.floor(p.x/2)+","+Math.floor(p.z/2),old=shortlist.get(bucket);
  if(!old||score>old.score)shortlist.set(bucket,{index:k,score,gain});
  if(requestedRegion){
   const dx=Math.max(0,requestedRegion.west-p.x,p.x-requestedRegion.east),dz=Math.max(0,requestedRegion.north-p.z,p.z-requestedRegion.south),offset=Math.hypot(dx,dz);
   if(offset<=12){const taskScore=score/(1+offset),previous=requestedShortlist.get(bucket);if(!previous||taskScore>previous.score)requestedShortlist.set(bucket,{index:k,score:taskScore,gain});}
  }
 }
 if(best<0)return returnDecision(s.exhausted?"no-eligible-observed-frontier":"frontier-search-budget-or-distance-limit");
 // Rescore a bounded set by the unknown cells visible along modeled
 // range rays. Preserve the existing local frontier and return constraints.
 let chosen=-Infinity;
 const candidates=[...shortlist.values()].sort((a,b)=>b.score-a.score).slice(0,24);
 if(requestedRegion)for(const candidate of [...requestedShortlist.values()].sort((a,b)=>b.score-a.score).slice(0,24))if(!candidates.some(c=>c.index===candidate.index))candidates.push(candidate);
 for(const candidate of candidates){
  const node=s.nodes[candidate.index],p=map.center(node.cell),travel=node.depth*map.resolution;
  const taskGain=requestedRegion?estimateFrontierGain(map,p,bounds,12,requestedRegion):0;
  const score=(candidate.gain+estimateFrontierGain(map,p,bounds)+3*taskGain)/(1+.08*travel);
  if(score>chosen){chosen=score;best=candidate.index;bestGain=candidate.gain;}
 }
 const goal=map.center(s.nodes[best].cell);
 return {kind:"explore",goal,path:[start,...s.path(best).slice(1)],revision:map.revision,returnReserveM,unknownNeighbors:bestGain,reason:"observed-frontier-with-known-return"};
}

/** Find a measured-free observation position near a home that is not
 * currently certified. This never authorizes driving into the home cell.
 * A subsequent scan must establish the home corridor independently. */
export function planHomeObservation(map:MetricOccupancy,start:MetricPoint,home:MetricPoint,radius:number,bounds:CampusBounds,maxTravel=600){
 if(![start.x,start.z,home.x,home.z,radius,maxTravel].every(Number.isFinite)||radius<0||radius>1.5||maxTravel<=0)return;
 const root=map.cell(start);if(!root||!map.clear(root,radius))return;
 const candidates:{goal:MetricPoint;score:number}[]=[];
 for(const dist of [2,3.5,5.5])for(let i=0;i<8;i++){
  const angle=i*Math.PI/4,p={x:home.x+dist*Math.cos(angle),z:home.z+dist*Math.sin(angle)},c=map.cell(p);
  if(!c||!map.clear(c,radius)||!withinCampusRegion(p,bounds,radius)||distance(start,p)<.65)continue;
  // Prefer a nearby, clear place from which the home can be observed.
  candidates.push({goal:p,score:distance(start,p)+2*dist});
 }
 candidates.sort((a,b)=>a.score-b.score);
 for(const {goal} of candidates.slice(0,8)){
  const route=planKnownCampusRoute(map,start,goal,radius,bounds,maxTravel,120000);
  if(route)return {goal,...route};
 }
}
