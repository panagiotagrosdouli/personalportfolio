import {describe,it,expect} from "vitest";
import {createCourtyardSimulation,advanceCourtyardSimulation,rebuildScanHistory,correctScanHistory,NX,NY,integrate} from "../lib/portfolioSlam";
import type {Keyframe} from "../lib/slamGraph";
describe("all-scan map reconstruction",()=>{
 it("replays every observation, including non-keyframes",()=>{
  const sim=createCourtyardSimulation(2026,1.2,false);
  for(let i=0;i<240;i++)advanceCourtyardSimulation(sim);
  expect(sim.scanHistory.length).toBe(sim.scans+1);
  expect(sim.scanHistory.length).toBeGreaterThan(sim.keyframes.length);
  const replay=new Float32Array(NX*NY);
  rebuildScanHistory(replay,sim.prefixMap,sim.scanHistory);
  expect(Array.from(replay)).toEqual(Array.from(sim.map));
 });
 it("corrects intermediate poses by scan time without changing the anchor",()=>{
  const frames:Keyframe[]=[0,5,10].map(scan=>({scan,pose:{x:scan,y:0,a:0},beams:[]}));
  correctScanHistory(frames,0,10,{x:10,y:0,a:0},{x:12,y:4,a:.1});
  expect(frames[0].pose).toEqual({x:0,y:0,a:0});
  expect(frames[1].pose.x).toBeCloseTo(6);
  expect(frames[1].pose.y).toBeCloseTo(2);
  expect(frames[2].pose.a).toBeCloseTo(.1);
 });
 it("preserves frozen prefix evidence during a rebuild",()=>{
  const sim=createCourtyardSimulation();
  integrate(sim.prefixMap,sim.estimate,sim.beams);
  const replay=new Float32Array(NX*NY);
  rebuildScanHistory(replay,sim.prefixMap,[]);
  expect(Array.from(replay)).toEqual(Array.from(sim.prefixMap));
 });
});
