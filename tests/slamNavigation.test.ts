import {describe,it,expect} from "vitest";
import {planKnownPath,followKnownPath} from "../lib/slamNavigation";
import {NX,NY} from "../lib/portfolioSlam";
describe("observed occupancy navigation",()=>{
 it("finds a route around inflated occupied cells",()=>{
  const map=new Float32Array(NX*NY).fill(-4);
  for(let y=10;y<30;y++)map[y*NX+40]=4;
  const path=planKnownPath(map,{x:205,y:205},{x:605,y:205});
  expect(path.length).toBeGreaterThan(40);
  expect(path.every(p=>!(Math.abs(p.x-405)<=30&&p.y>=105&&p.y<=295))).toBe(true);
 });
 it("rejects unknown destinations and stops without a plan",()=>{
  const map=new Float32Array(NX*NY).fill(-4);map[20*NX+60]=0;
  expect(planKnownPath(map,{x:205,y:205},{x:605,y:205})).toEqual([]);
  expect(followKnownPath({x:205,y:205,a:0},[])).toEqual({speed:0,turn:0});
 });
});
