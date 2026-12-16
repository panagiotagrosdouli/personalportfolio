import {describe,it,expect} from "vitest";
import {indoorLoopCandidates,indoorLoopEvidence,reciprocalIndoorLoop} from "../lib/campusLoopConstraints";
import {SCENE_SCALE} from "../lib/portfolioSlam";
import {CampusIndoorMission} from "../lib/campusIndoorMission";
const frame=(x:number,scan:number)=>({pose:{x:x/SCENE_SCALE,y:0,a:0},scan,beams:[]});
describe("bounded reciprocal indoor revisits",()=>{
 it("requires a nonadjacent excursion, not repeated stationary scans",()=>{
  expect(indoorLoopCandidates([frame(0,1),frame(0,80),frame(0,160)])).toEqual([]);
  const nodes=[frame(0,1),frame(3,40),frame(.1,100)];
  const pairs=indoorLoopCandidates(nodes);expect(pairs).toHaveLength(1);expect(pairs[0]).toMatchObject({from:0,to:2});expect(pairs[0].distance).toBeCloseTo(.1);
  expect(reciprocalIndoorLoop(nodes,0,2)).toBeUndefined();
 });
 it("rejects increased constraint residual and accepts a bounded improvement",()=>{
  const poses=[{x:0,y:0,a:0},{x:10,y:0,a:0}],edges=[{from:0,to:1,measurement:{x:0,y:0,a:0},weight:6}];
  expect(indoorLoopEvidence(poses,poses,edges)?.accepted).toBe(false);
  expect(indoorLoopEvidence(poses,[poses[0],{x:1,y:0,a:0}],edges)?.accepted).toBe(true);
 });
 it("leaves the live navigation experiment unchanged",()=>{
  const a=new CampusIndoorMission(0,"estimated-fine-loop"),b=new CampusIndoorMission(0,"estimated-fine-multiloop");
  for(let i=0;i<20;i++){a.step();b.step();}
  expect(b.position).toEqual(a.position);expect(b.map.counts).toEqual(a.map.counts);expect(b.summary().archivedScans).toBe(b.scans);
 });
});
