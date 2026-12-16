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
export function planKnownCampusRoute(map:MetricOccupancy,start:MetricPoint,goal:MetricPoint,radius:number,bounds:CampusBounds,maxTravel=600,maxVisited=160000){
 const target=map.cell(goal),s=target?search(map,start,radius,bounds,maxTravel,maxVisited,target):undefined;
 if(!target||!s)return;
 const i=s.seen.get(id(target));if(i===undefined)return;
 const path=s.path(i);
 // The exact endpoint lies in the same validated cell; the caller checks
 // the swept segment before following it.
 return {revision:map.revision,path:[start,...path.slice(1),goal],distanceM:s.nodes[i].depth*map.resolution+map.resolution};
}
export type CampusFrontierDecision={kind:"explore"|"return";goal:MetricPoint;path:MetricPoint[];revision:number;returnReserveM:number;unknownNeighbors:number;reason:string}|{kind:"hold";reason:string};
/** A frontier must have an observed-free path AND a known path back home.
 * Reserve conservatively by returning through the present position, plus a
 * fixed margin. Search limits or exclusions do not prove full coverage. */
export function chooseCampusFrontier(map:MetricOccupancy,start:MetricPoint,home:MetricPoint,radius:number,bounds:CampusBounds,travelBudgetM:number,excluded:readonly MetricPoint[]=[],maxVisited=160000):CampusFrontierDecision{
 if(!Number.isFinite(travelBudgetM)||travelBudgetM<0)return {kind:"hold",reason:"invalid-travel-budget"};
 const s=search(map,start,radius,bounds,Math.min(700,Math.max(1,travelBudgetM)),maxVisited),h=map.cell(home);
 if(!s||!h)return {kind:"hold",reason:"no-observed-start-or-home"};
 const homeIndex=s.seen.get(id(h));
 if(homeIndex===undefined)return {kind:"hold",reason:"no-known-return-path"};
 const returnReserveM=s.nodes[homeIndex].depth*map.resolution+3;
 if(returnReserveM>travelBudgetM)return {kind:"hold",reason:"insufficient-known-return-budget"};
 const returnDecision=(reason:string):CampusFrontierDecision=>({kind:"return",goal:{...home},path:[start,...s.path(homeIndex).slice(1),home],revision:map.revision,returnReserveM,unknownNeighbors:0,reason});
 let best=-1,bestScore=-Infinity,bestGain=0;
 const reach=Math.ceil(radius/map.resolution)+1,probe=reach+Math.max(1,Math.floor(1/map.resolution));
 for(let k=1;k<s.nodes.length;k++){
  const n=s.nodes[k],d=n.depth*map.resolution,p=map.center(n.cell);
  if(d<1||2*d+returnReserveM>travelBudgetM||excluded.some(q=>distance(p,q)<1.5))continue;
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
 }
 if(best<0)return returnDecision(s.exhausted?"no-eligible-observed-frontier":"frontier-search-budget-or-distance-limit");
 const goal=map.center(s.nodes[best].cell);
 return {kind:"explore",goal,path:[start,...s.path(best).slice(1)],revision:map.revision,returnReserveM,unknownNeighbors:bestGain,reason:"observed-frontier-with-known-return"};
}
