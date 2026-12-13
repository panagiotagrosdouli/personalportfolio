import {CELL,NX,NY,index,angleResidual,type Pose,type DriveCommand} from "./portfolioSlam";
export type Goal={x:number;y:number};
/** Fresh measured actor position, expressed in the estimated ground map.
 * A soft route preference only; never authorizes a motion or changes occupancy. */
export function observedActorGoal(last:{x:number;y:number;t:number}|undefined,time:number,scale:number):Goal|undefined{
 if(!last||![last.x,last.y,last.t,time,scale].every(Number.isFinite)||scale<=0||time-last.t<0||time-last.t>.5)return;
 return {x:last.x/scale,y:last.y/scale};
}
const actorValid=(actor:Goal|undefined):actor is Goal=>!!actor&&Number.isFinite(actor.x)&&Number.isFinite(actor.y);
function actorRouteCost(point:Goal,actor:Goal){
 return 18*Math.max(0,1-Math.hypot(point.x-actor.x,point.y-actor.y)/145)**2;
}
export function actorDeparturePreference(start:Goal,departure:Goal,actor:Goal|undefined){
 if(!actorValid(actor))return 1;
 const delta=Math.hypot(departure.x-actor.x,departure.y-actor.y)-Math.hypot(start.x-actor.x,start.y-actor.y);
 return Math.exp(Math.max(-1,Math.min(1,delta/20))*1.5)/(1+actorRouteCost(departure,actor));
}
// Reuse the exact circular inflation stencil; interior cells need no
// repeated Euclidean distance or coordinate-bound calculations.
const inflationRadius=Math.ceil(30/CELL);
const inflationOffsets:number[]=[];
const inflationX:number[]=[],inflationY:number[]=[];
for(let dy=-inflationRadius;dy<=inflationRadius;dy++)for(let dx=-inflationRadius;dx<=inflationRadius;dx++){
 if(Math.hypot(dx,dy)*CELL<=30){inflationOffsets.push(dy*NX+dx);inflationX.push(dx);inflationY.push(dy);}
}
const offsets=Int32Array.from(inflationOffsets),offsetX=Int32Array.from(inflationX),offsetY=Int32Array.from(inflationY);
type OpenEntry={cell:number;cost:number;order:number;distance:number};
/** Stable priority queue: same equal-f ordering as the original insertion-
 * ordered Set, including a lower cost discovered while a cell remains open. */
class OpenCells{
 private heap:OpenEntry[]=[];
 private orders=new Map<number,number>();
 private sequence=0;
 private before(a:OpenEntry,b:OpenEntry){return a.cost<b.cost||a.cost===b.cost&&a.order<b.order;}
 push(cell:number,cost:number,distance:number){
  let order=this.orders.get(cell);
  if(order===undefined){order=this.sequence++;this.orders.set(cell,order);}
  const entry={cell,cost,order,distance},heap=this.heap;
  let i=heap.length;heap.push(entry);
  while(i>0){const parent=(i-1)>>1;if(!this.before(entry,heap[parent]))break;heap[i]=heap[parent];i=parent;}
  heap[i]=entry;
 }
 pop(g:Float64Array){
  const heap=this.heap;
  while(heap.length){
   const first=heap[0],last=heap.pop()!;
   if(heap.length){let i=0;while(i*2+1<heap.length){let child=i*2+1;if(child+1<heap.length&&this.before(heap[child+1],heap[child]))child++;if(!this.before(heap[child],last))break;heap[i]=heap[child];i=child;}heap[i]=last;}
   if(this.orders.get(first.cell)!==first.order||g[first.cell]!==first.distance)continue;
   this.orders.delete(first.cell);return first.cell;
  }
  return -1;
 }
}
// Four-connected A* on observed free cells. Unknown cells are not traversable.
// Inflate occupied cells by the illustrative robot radius plus grid margin.
export function planKnownPath(map:Float32Array,start:Goal,goal:Goal,actor?:Goal,roundTrip=false):Goal[]{
 const from=index(start.x,start.y),to=index(goal.x,goal.y);
 if(map.length!==NX*NY||from<0||to<0)return [];
 for(const value of map)if(!Number.isFinite(value))return [];
 const inflation=Math.ceil(30/CELL);
 const cache=new Int8Array(NX*NY).fill(-1);
 const computeFree=(k:number)=>{
  if(!Number.isFinite(map[k])||map[k]>-.34)return false;
  const x=k%NX,y=Math.floor(k/NX);
  if(x<inflation||y<inflation||x>=NX-inflation||y>=NY-inflation)return false;
  for(let i=0;i<offsets.length;i++){
   if(map[k+offsets[i]]>.2)return false;
  }
  return true;
 };
 const free=(k:number)=>{if(cache[k]<0)cache[k]=computeFree(k)?1:0;return cache[k]===1;};
 if(!free(from)||!free(to))return [];
 // Soft clearance beyond hard inflation. Cache a truncated distance field
 // so avoiding a pedestrian does not push the stopping disk into a wall.
 const penalty=new Float32Array(NX*NY);
 if(roundTrip){
  const reach=11;
  for(let k=0;k<map.length;k++)if(map[k]>.2){
   const x=k%NX,y=Math.floor(k/NX);
   for(let j=Math.max(0,y-reach);j<=Math.min(NY-1,y+reach);j++){
    for(let i=Math.max(0,x-reach);i<=Math.min(NX-1,x+reach);i++){
     const d2=(x-i)**2+(y-j)**2;
     if(d2<reach**2)penalty[j*NX+i]=Math.max(penalty[j*NX+i],8*(1-d2/reach**2)**2);
    }
   }
  }
 }
 const g=new Float64Array(NX*NY).fill(Infinity),parent=new Int32Array(NX*NY).fill(-1),open=new OpenCells();
 const h=(k:number)=>Math.abs(k%NX-to%NX)+Math.abs(Math.floor(k/NX)-Math.floor(to/NX));
 g[from]=0;open.push(from,h(from),0);
 for(let k=open.pop(g);k>=0;k=open.pop(g)){
  if(k===to){const path:Goal[]=[];for(let n=to;n!==from;n=parent[n])path.push({x:(n%NX+.5)*CELL,y:(Math.floor(n/NX)+.5)*CELL});return path.reverse().concat([{x:goal.x,y:goal.y}]);}
  const x=k%NX,y=Math.floor(k/NX);
  for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
   const X=x+dx,Y=y+dy;if(X<0||X>=NX||Y<0||Y>=NY)continue;
   const n=Y*NX+X;if(!free(n))continue;
   const cost=g[k]+1+penalty[n]+(actorValid(actor)?actorRouteCost({x:(X+.5)*CELL,y:(Y+.5)*CELL},actor):0);
   if(cost>=g[n])continue;
   g[n]=cost;parent[n]=k;open.push(n,g[n]+h(n),g[n]);
  }
 }
 return [];
}
/** Pure pursuit with a footprint-aware short look-ahead. For a large
 * heading error rotate in place before following the path. */
export function followKnownPath(pose:Pose,path:Goal[],bidirectional=false):DriveCommand{
 if(!path.length)return {speed:0,turn:0};
 const final=path[path.length-1],remaining=Math.hypot(final.x-pose.x,final.y-pose.y);
 if(remaining<(bidirectional?1:3))return {speed:0,turn:0};
 let closest=0,best=Infinity;
 for(let i=0;i<path.length;i++){const d=Math.hypot(path[i].x-pose.x,path[i].y-pose.y);if(d<best){best=d;closest=i;}}
 let target=path[closest],travel=best;
 for(let i=closest+1;i<path.length&&travel<(bidirectional?27:13);i++){travel+=Math.hypot(path[i].x-target.x,path[i].y-target.y);target=path[i];}
 const distance=Math.max(1,Math.hypot(target.x-pose.x,target.y-pose.y));
 const forwardError=angleResidual(Math.atan2(target.y-pose.y,target.x-pose.x),pose.a);
 // Reverse only for targets clearly behind the body. The differential-drive
 // footprint is circular; the existing signed range and pedestrian gates
 // still decide whether the requested translation may execute.
 const reverse=bidirectional&&Math.abs(forwardError)>2*Math.PI/3;
 const error=reverse?angleResidual(forwardError,Math.PI):forwardError;
 if(Math.abs(error)>.65)return {speed:0,turn:Math.max(-2.5,Math.min(2.5,error*4))};
 const speed=Math.min(reverse?24:48,remaining*2.5,45/(1+Math.abs(2*Math.sin(error)/distance)*35));
 return {speed:reverse?-speed:speed,turn:Math.max(-2.5,Math.min(2.5,2*speed*Math.sin(error)/distance))};
}
export type FrontierPlan={goal:Goal;path:Goal[];informationGain:number};
export type RejectedApproach={origin:Goal;heading:number};
/** Reachability and information gain use only the accumulated occupancy map.
 * A breadth-first search excludes unknown cells, inflates occupied cells by
 * the robot footprint, and selects observed free viewpoints near unknown cells. */
export function planFrontier(map:Float32Array,start:Goal,excluded:readonly Goal[]=[],rejected:readonly RejectedApproach[]=[],actor?:Goal,roundTrip=false):FrontierPlan|undefined{
 const source=index(start.x,start.y);if(map.length!==NX*NY||source<0)return;
 const count=NX*NY,blocked=new Uint8Array(count),radius=Math.ceil(30/CELL);
 const integral=new Int32Array((NX+1)*(NY+1)),stride=NX+1;
 for(let y=0;y<NY;y++){
  let running=0;
  for(let x=0;x<NX;x++){
   const k=y*NX+x,v=map[k];if(!Number.isFinite(v))return;running+=Number(Math.abs(v)<=.2);
   integral[(y+1)*stride+x+1]=integral[y*stride+x+1]+running;
   if(v>.2){
    if(x>=radius&&x<NX-radius&&y>=radius&&y<NY-radius){for(let i=0;i<offsets.length;i++)blocked[k+offsets[i]]=1;}
    else for(let i=0;i<offsets.length;i++){const X=x+offsetX[i],Y=y+offsetY[i];if(X>=0&&X<NX&&Y>=0&&Y<NY)blocked[k+offsets[i]]=1;}
   }
  }
 }
 const free=(k:number)=>{const x=k%NX,y=Math.floor(k/NX);return map[k]<=-.34&&!blocked[k]&&x>=radius&&x<NX-radius&&y>=radius&&y<NY-radius;};
 if(!free(source))return;
 const unknown=(x:number,y:number,r:number)=>{
  const l=Math.max(0,x-r),t=Math.max(0,y-r),right=Math.min(NX,x+r+1),bottom=Math.min(NY,y+r+1);
  return integral[bottom*stride+right]-integral[t*stride+right]-integral[bottom*stride+l]+integral[t*stride+l];
 };
 const queue=new Int32Array(count),parent=new Int32Array(count).fill(-1),distance=new Int32Array(count).fill(-1);
 let head=0,tail=1,best=-1,bestScore=-Infinity,bestGain=0;queue[0]=source;distance[source]=0;
 const r=Math.ceil(55/CELL);
 // Re-rank only routes close to a previously rejected departure. This is
 // a preference, not new free-space evidence or a change to the safety gate.
 const nearby=rejected.filter(p=>Math.hypot(p.origin.x-start.x,p.origin.y-start.y)<=15&&Number.isFinite(p.heading));
 const departure=new Int32Array(count).fill(-1);
 while(head<tail){
  const k=queue[head++],x=k%NX,y=Math.floor(k/NX),goal={x:(x+.5)*CELL,y:(y+.5)*CELL};
  // Stay at least two robot radii away from the starting pose before selecting
  // a new viewpoint; reject excluded/stale target neighbourhoods.
  if(distance[k]*CELL>=40&&unknown(x,y,Math.ceil(25/CELL))>=3&&!excluded.some(p=>Math.hypot(p.x-goal.x,p.y-goal.y)<38)){
   const gain=unknown(x,y,r);
   const first=departure[k],heading=Math.atan2(Math.floor(first/NX)-Math.floor(source/NX),first%NX-source%NX);
   const repeated=nearby.some(p=>Math.abs(angleResidual(heading,p.heading))<=Math.PI/4);
   const aim={x:(first%NX+.5)*CELL,y:(Math.floor(first/NX)+.5)*CELL};
   // Saturate information utility once a substantial patch is visible.
   // Penalize outbound and return travel and approaches toward the observation.
   const separation=actorValid(actor)?Math.hypot(goal.x-actor.x,goal.y-actor.y):Infinity;
   const score=roundTrip?Math.min(gain,40)*(repeated?.25:1)*
     Math.min(1,separation/120)**2/(2*distance[k]*CELL)**2:gain/(1+distance[k]*CELL/100)*(repeated?.25:1)*actorDeparturePreference(start,aim,actor);
   if(gain>=16&&score>bestScore){bestScore=score;best=k;bestGain=gain;}
  }
  for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
   const X=x+dx,Y=y+dy;if(X<0||X>=NX||Y<0||Y>=NY)continue;
   const n=Y*NX+X;if(distance[n]>=0||!free(n))continue;
   distance[n]=distance[k]+1;parent[n]=k;departure[n]=distance[n]<=4?n:departure[k];queue[tail++]=n;
  }
 }
 if(best<0)return;
 const path:Goal[]=[];
 for(let k=best;k!==source;k=parent[k])path.push({x:(k%NX+.5)*CELL,y:(Math.floor(k/NX)+.5)*CELL});
 path.reverse();return {goal:path[path.length-1],path,informationGain:bestGain};
}
