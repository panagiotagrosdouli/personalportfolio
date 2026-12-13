import {describe,it,expect} from "vitest";
import {planKnownPath,planKnownPathDetailed,followKnownPath,planFrontier,knownPathLookahead} from "../lib/slamNavigation";
import {NX,NY,CELL,index} from "../lib/portfolioSlam";
describe("observed occupancy navigation",()=>{
 it("finds a route around inflated occupied cells",()=>{
  const map=new Float32Array(NX*NY).fill(-4);
  for(let y=105;y<=295;y+=CELL)map[index(405,y)]=4;
  const path=planKnownPath(map,{x:205,y:205},{x:605,y:205});
  expect(path.length).toBeGreaterThan(40);
  expect(path.every(p=>!(Math.abs(p.x-405)<=30&&p.y>=105&&p.y<=295))).toBe(true);
 });
 it("rejects unknown destinations and stops without a plan",()=>{
  const map=new Float32Array(NX*NY).fill(-4);map[index(605,205)]=0;
  expect(planKnownPath(map,{x:205,y:205},{x:605,y:205})).toEqual([]);
  expect(followKnownPath({x:205,y:205,a:0},[])).toEqual({speed:0,turn:0});
 });
});

it("rejects nonfinite occupancy rather than interpreting it as free or unobserved",()=>{
 const start={x:100,y:100},goal={x:140,y:100};
 for(const value of [NaN,Infinity,-Infinity]){
  const map=new Float32Array(NX*NY).fill(-1);map[index(200,200)]=value;
  expect(planKnownPath(map,start,goal)).toEqual([]);
  expect(planFrontier(map,start)).toBeUndefined();
 }
});
it("uses the same closed circular footprint near internal and boundary obstacles",()=>{
 const map=new Float32Array(NX*NY).fill(-1),start={x:102.5,y:102.5};
 map[index(132.5,102.5)]=1;
 expect(planKnownPath(map,start,{x:82.5,y:102.5})).toEqual([]);
 map[index(132.5,102.5)]=-1;map[index(132.5,107.5)]=1;
 expect(planKnownPath(map,start,{x:82.5,y:102.5}).length).toBeGreaterThan(0);
 // At the left boundary a stencil must not wrap into the previous row.
 map[index(2.5,252.5)]=1;
 expect(planKnownPath(map,{x:Wminus(),y:247.5},{x:Wminus(),y:222.5}).length).toBeGreaterThan(0);
 function Wminus(){return (NX-8+.5)*CELL;}
});

it("preserves exact baseline path ordering on seeded maps including unreachable goals",()=>{
 let seed=2026,reached=0,hash=2166136261;
 for(let i=0;i<32;i++){
  const map=new Float32Array(NX*NY).fill(-1);
  for(let b=0;b<12;b++){
   seed=(Math.imul(seed,1664525)+1013904223)>>>0;const x=20+seed%140;
   seed=(Math.imul(seed,1664525)+1013904223)>>>0;const y=15+seed%70;
   for(let j=0;j<8;j++)map[(y+j)*NX+x]=b%3===0?0:1;
  }
  const path=planKnownPath(map,{x:102.5,y:102.5},{x:702.5,y:352.5});
  reached+=Number(path.length>0);
  const sig=JSON.stringify(path);for(let j=0;j<sig.length;j++)hash=Math.imul(hash^sig.charCodeAt(j),16777619)>>>0;
 }
 expect(reached).toBe(29);expect(hash).toBe(3986748458);
},30000);

it("prefers another observed departure after a nearby rejected approach",()=>{
 const map=new Float32Array(NX*NY);
 for(let y=25;y<=74;y++)for(let x=65;x<=114;x++)map[y*NX+x]=-1;
 const home={x:447.5,y:247.5},first=planFrontier(map,home);
 if(!first)throw Error("frontier");
 const aim=first.path[3],heading=Math.atan2(aim.y-home.y,aim.x-home.x);
 const next=planFrontier(map,home,[],[{origin:home,heading}]);
 if(!next)throw Error("alternative frontier");
 const p=next.path[3],h=Math.atan2(p.y-home.y,p.x-home.x);
 expect(Math.abs(Math.atan2(Math.sin(h-heading),Math.cos(h-heading)))).toBeGreaterThan(Math.PI/4);
 expect(next.path.every(p=>map[index(p.x,p.y)]<=-.34)).toBe(true);
 expect(planFrontier(map,home,[],[{origin:{x:home.x+16,y:home.y},heading}])).toEqual(first);
 expect(planFrontier(new Float32Array(NX*NY),home,[],[{origin:home,heading}])).toBeUndefined();
});

it("distinguishes the actual A* rejection gates without relaxing traversability",()=>{
 const start={x:102.5,y:102.5},goal={x:302.5,y:102.5};
 const map=new Float32Array(NX*NY).fill(-1);
 expect(planKnownPathDetailed(map,start,goal)).toEqual({path:planKnownPath(map,start,goal),failure:null});
 const s=index(start.x,start.y),g=index(goal.x,goal.y);
 map[s]=0;
 expect(planKnownPathDetailed(map,start,goal).failure).toBe("start-not-observed-free");
 map[s]=-1;map[g]=-.18;
 expect(planKnownPathDetailed(map,start,goal).failure).toBe("goal-not-observed-free");
 map[g]=-1;map[index(132.5,102.5)]=1;
 expect(planKnownPathDetailed(map,start,goal).failure).toBe("start-inflated-obstacle");
 map[index(132.5,102.5)]=-1;map[index(332.5,102.5)]=1;
 expect(planKnownPathDetailed(map,start,goal).failure).toBe("goal-inflated-obstacle");
 map[index(332.5,102.5)]=-1;
 for(let y=0;y<NY;y++)map[y*NX+40]=0;
 expect(planKnownPathDetailed(map,start,goal)).toEqual({path:[],failure:"disconnected"});
 expect(planKnownPathDetailed(map,{x:-1,y:0},goal).failure).toBe("invalid-endpoint");
 expect(planKnownPathDetailed(map,{x:2.5,y:102.5},goal).failure).toBe("start-boundary");
 map[0]=NaN;
 expect(planKnownPathDetailed(map,start,goal).failure).toBe("invalid-map");
});

it("shares the pursuit target with the route-relative recovery comparator",()=>{
 const pose={x:100,y:100,a:0},path=[{x:105,y:100},{x:110,y:100},{x:115,y:100},{x:115,y:105},{x:100,y:150}];
 expect(knownPathLookahead(pose,path)).toEqual(path[2]);
 expect(knownPathLookahead(pose,[])).toBeUndefined();
 expect(followKnownPath(pose,path).turn).toBe(0);
 expect(followKnownPath(pose,path).speed).toBeGreaterThan(0);
});
