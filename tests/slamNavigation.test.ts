import {describe,it,expect} from "vitest";
import {planKnownPath,followKnownPath,planFrontier} from "../lib/slamNavigation";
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
