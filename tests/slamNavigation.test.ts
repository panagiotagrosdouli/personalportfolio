import {describe,it,expect} from "vitest";
import {planKnownPath,followKnownPath,planFrontier,observedActorGoal,actorDeparturePreference} from "../lib/slamNavigation";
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

it("uses fresh measured positions only and favors a departure increasing separation",()=>{
 const start={x:100,y:100},actor={x:100,y:30};
 expect(observedActorGoal({x:1.2,y:.36,t:1},1.25,.012)).toEqual(actor);
 expect(observedActorGoal({x:1.2,y:.36,t:1},1.51,.012)).toBeUndefined();
 expect(observedActorGoal({x:NaN,y:.36,t:1},1.25,.012)).toBeUndefined();
 expect(actorDeparturePreference(start,{x:100,y:120},actor)).toBeGreaterThan(actorDeparturePreference(start,{x:100,y:80},actor));
 expect(actorDeparturePreference(start,{x:100,y:80},undefined)).toBe(1);
});
it("routes around a nearby measured actor without opening unknown or inflated cells",()=>{
 const map=new Float32Array(NX*NY).fill(-1),start={x:102.5,y:202.5},goal={x:302.5,y:202.5},actor={x:202.5,y:202.5};
 const base=planKnownPath(map,start,goal),detour=planKnownPath(map,start,goal,actor);
 expect(detour.length).toBeGreaterThan(base.length);
 const min=(path:{x:number;y:number}[])=>Math.min(...path.map(p=>Math.hypot(p.x-actor.x,p.y-actor.y)));
 expect(min(detour)).toBeGreaterThan(min(base));
 expect(detour.every(p=>map[index(p.x,p.y)]<=-.34)).toBe(true);
 map[index(goal.x,goal.y)]=0;
 expect(planKnownPath(map,start,goal,actor)).toEqual([]);
});

it("requests bounded reverse pursuit of a mapped target behind the body without changing the legacy follower",()=>{
 const pose={x:200,y:200,a:0},path=[{x:195,y:200},{x:185,y:200},{x:175,y:200}];
 expect(followKnownPath(pose,path).speed).toBe(0);
 const reverse=followKnownPath(pose,path,true);
 expect(reverse.speed).toBe(-24);
 expect(reverse.turn).toBeCloseTo(0,10);
 expect(followKnownPath(pose,[{x:185,y:203},{x:175,y:203}],true).turn).toBeLessThan(0);
 expect(followKnownPath(pose,[{x:185,y:197},{x:175,y:197}],true).turn).toBeGreaterThan(0);
 expect(followKnownPath(pose,[{x:200,y:220}],true).speed).toBe(0);
 expect(followKnownPath(pose,[{x:220,y:200}],true)).toEqual(followKnownPath(pose,[{x:220,y:200}]));
 expect(followKnownPath(pose,[],true)).toEqual({speed:0,turn:0});
});
