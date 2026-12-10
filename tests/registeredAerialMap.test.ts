import {describe,it,expect} from "vitest";
import {NX,NY} from "../lib/portfolioSlam";
import {RegisteredAerialMap,registeredPriorIndex} from "../lib/registeredAerialMap";
const origin={x:10,z:-10};
describe("registered aerial surface evidence",()=>{
 it("retains weak observed-ground priors with provenance and excludes elevated or unknown cells",()=>{
  const map=new RegisteredAerialMap(origin),prior=new Float32Array(NX*NY);
  const a={x:10.12,y:0,z:-9.88},b={x:12.12,y:1,z:-9.88},unknown={x:8.12,y:0,z:-9.88};
  for(const p of [a,b,unknown])prior[registeredPriorIndex(origin,p)]=-.18;
  map.observe(a,1,.1,"rgbd");map.observe(a,2,.2,"range");map.observe(b,2,.1,"rgbd");
  const {filtered,report}=map.finish(prior);
  expect(filtered[registeredPriorIndex(origin,a)]).toBeCloseTo(-.18);
  expect(filtered[registeredPriorIndex(origin,b)]).toBe(0);
  expect(filtered[registeredPriorIndex(origin,unknown)]).toBe(0);
  expect(report).toMatchObject({schema:"pg-aerial-map/1",weakPriorCells:1,excludedPriorCells:2,registration:{uncertaintyCalibrated:false}});
  expect(report.cells.find(c=>c.state==="ground-return")?.evidence).toMatchObject({sourceMask:3,first:1,last:2,maxPose2SigmaM:.2});
 });
 it("suppresses conflicting observations and rejects excessive uncertainty",()=>{
  const map=new RegisteredAerialMap(origin),prior=new Float32Array(NX*NY),p={x:10.12,y:0,z:-9.88};
  prior[registeredPriorIndex(origin,p)]=-.18;
  map.observe(p,1,.8,"range");
  expect(map.finish(prior).report.cells).toHaveLength(0);
  map.observe(p,2,.1,"range");map.observe({...p,y:1},3,.2,"rgbd");
  const out=map.finish(prior);
  expect(out.report.cells[0].state).toBe("ambiguous");
  expect(out.report.weakPriorCells).toBe(0);
 });
});
