import {describe,expect,it} from "vitest";
import {BoundedExploration,FRONTIER_BUDGET_SECONDS} from "../lib/boundedExploration";
import {CELL,NX,NY} from "../lib/portfolioSlam";
describe("bounded map-driven mission extension",()=>{
 const pose={x:250,y:250,a:0};
 it("selects a known-free frontier and ends at the simulation budget",()=>{
  const map=new Float32Array(NX*NY);
  for(let y=20;y<80;y++)for(let x=20;x<100;x++)map[y*NX+x]=-1;
  const mission=new BoundedExploration(10,pose,0);
  mission.update(10,map,pose,0);
  expect(mission.frontier?.informationGain).toBeGreaterThan(0);
  expect(mission.frontier?.path.every(p=>map[Math.floor(p.y/CELL)*NX+Math.floor(p.x/CELL)]<=-.34)).toBe(true);
  expect(mission.update(10+FRONTIER_BUDGET_SECONDS,map,pose,0)).toEqual({speed:0,turn:0});
  expect(mission.reason).toBe("budget");
 });
 it("holds rather than driving through unknown or prior-only cells",()=>{
  const map=new Float32Array(NX*NY).fill(-.18);
  const mission=new BoundedExploration(0,pose,0);
  expect(mission.update(0,map,pose,0)).toEqual({speed:0,turn:0});
  expect(mission.reason).toBe("no-eligible-frontier");
 });
});
