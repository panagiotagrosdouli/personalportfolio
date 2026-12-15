import {describe,it,expect} from "vitest";
import {AerialOccupancy} from "../lib/aerialOccupancy";

const center=(x:number,y:number,z:number)=>({x:x+.5,y:y+.5,z:z+.5});
const observeCell=(map:AerialOccupancy,x:number,y:number,z:number,time=1)=>{
 const p=center(x,y,z);map.observeRay(p,{...p,x:p.x+.15},false,time);
};
const hitCell=(map:AerialOccupancy,x:number,y:number,z:number,time=1)=>{
 const p=center(x,y,z);map.observeRay(p,{...p,x:p.x+.15},true,time);
};
describe("expiring 3D occupancy and A*",()=>{
 it("distinguishes traversed ray cells, hit cells and unobserved space",()=>{
  const map=new AerialOccupancy();
  map.observeRay(center(0,5,0),center(4,5,0),true,1);
  expect(map.state({x:1,y:5,z:0},1)).toBe("free");
  expect(map.state({x:4,y:5,z:0},1)).toBe("occupied");
  expect(map.state({x:2,y:6,z:0},1)).toBe("unknown");
  expect(map.state({x:1,y:5,z:0},4.1)).toBe("unknown");
  expect(map.state({x:4,y:5,z:0},4.1)).toBe("unknown");
 });
 it("does not allow recent hits to be erased by one passing ray",()=>{
  const map=new AerialOccupancy();
  hitCell(map,2,5,0,1);observeCell(map,2,5,0,2);
  expect(map.state({x:2,y:5,z:0},2)).toBe("occupied");
  expect(map.state({x:2,y:5,z:0},4.1)).toBe("free");
 });
 it("holds for unknown starts and uncertain pose; only searches observed cells",()=>{
  const map=new AerialOccupancy(),start=center(0,5,0),goal=center(5,5,0);
  expect(map.plan(start,goal,1,.2).kind).toBe("hold");
  for(let x=0;x<=2;x++)observeCell(map,x,5,0);
  const partial=map.plan(start,goal,1,.2);
  expect(partial.kind).toBe("frontier");
  expect(partial.path.at(-1)).toEqual(center(2,5,0));
  expect(map.plan(start,goal,1,.7).kind).toBe("hold");
  expect(map.plan(start,goal,5,.2).kind).toBe("hold");
 });
 it("searches around an inflated obstacle rather than moving through it",()=>{
  const map=new AerialOccupancy();
  for(let x=0;x<=5;x++)for(let z=-3;z<=3;z++)observeCell(map,x,5,z);
  hitCell(map,2,5,0);
  const result=map.plan(center(0,5,0),center(5,5,0),1,.2);
  expect(result.kind).toBe("goal");
  expect(result.path.some(p=>Math.abs(p.z-.5)>=2)).toBe(true);
  for(const p of result.path){
   expect(map.state(map.cell(p),1)).toBe("free");
   expect(Math.hypot(p.x-2.5,p.y-5.5,p.z-.5)).toBeGreaterThan(1.45);
  }
 });
 it("can plan a vertical detour when the horizontal corridor is obstructed",()=>{
  const map=new AerialOccupancy();
  for(let x=0;x<=5;x++)for(let y=5;y<=6;y++)observeCell(map,x,y,0);
  hitCell(map,2,4,0);
  const result=map.plan(center(0,5,0),center(5,5,0),1,.2);
  expect(result.kind).toBe("goal");
  expect(result.path.some(p=>p.y===6.5)).toBe(true);
  for(let i=1;i<result.path.length;i++){
   const a=result.path[i-1],b=result.path[i];
   expect(Math.abs(a.x-b.x)+Math.abs(a.y-b.y)+Math.abs(a.z-b.z)).toBe(1);
  }
 });
});
