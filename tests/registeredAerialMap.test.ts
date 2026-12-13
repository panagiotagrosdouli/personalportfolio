import {describe,it,expect} from "vitest";
import {NX,NY} from "../lib/portfolioSlam";
import {RegisteredAerialMap,registeredPriorIndex,verifiedRegisteredPriorPayload} from "../lib/registeredAerialMap";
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
  expect(report.accounting).toMatchObject({rawPriorCells:3,transferredPriorCells:1,excludedUnknownCells:1,excludedElevatedCells:1,excludedAmbiguousCells:0,excludedClearanceCells:0,inputShapeValid:true});
  expect(report.weakPriorCells+report.excludedPriorCells).toBe(prior.filter(value=>Number.isFinite(value)&&value<0).length);
  expect(report.accounting?.transferredPriorCells).toBe(filtered.filter(value=>Number.isFinite(value)&&value<0).length);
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
  expect(out.report.accounting).toMatchObject({rawPriorCells:1,transferredPriorCells:0,excludedAmbiguousCells:1});
 });
});

it("reports invalid prior dimensions without transferring any cell",()=>{
 const {filtered,report}=new RegisteredAerialMap(origin).finish(new Float32Array([-.18]));
 expect(filtered.some(value=>value!==0)).toBe(false);
 expect(report.accounting).toMatchObject({rawPriorCells:1,transferredPriorCells:0,inputShapeValid:false});
});

it("verifies the actual sender raster and rejects same-count substitution into unknown or elevated cells",()=>{
 const sender=new RegisteredAerialMap(origin),raw=new Float32Array(NX*NY);
 const good={x:10.12,y:0,z:-9.88},bad={x:12.12,y:1,z:-9.88},unknown={x:8.12,y:0,z:-9.88};
 const k=registeredPriorIndex(origin,good);raw[k]=-.18;
 sender.observe(good,1,.1,"rgbd");sender.observe(bad,2,.1,"range");
 const {filtered,report}=sender.finish(raw);
 expect(verifiedRegisteredPriorPayload(filtered,report)).toBe(true);
 for(const p of [bad,unknown]){
  const altered=filtered.slice();altered[k]=0;altered[registeredPriorIndex(origin,p)]=-.18;
  expect(verifiedRegisteredPriorPayload(altered,report)).toBe(false);
 }
 expect(verifiedRegisteredPriorPayload(filtered,{...report,cells:[...report.cells,report.cells[0]]})).toBe(false);
 expect(verifiedRegisteredPriorPayload(filtered,{...report,unknownCells:report.unknownCells+1})).toBe(false);
 expect(verifiedRegisteredPriorPayload(filtered,{...report,cols:report.cols+1})).toBe(false);
 expect(verifiedRegisteredPriorPayload(filtered,{...report,cells:report.cells.map(c=>({...c,evidence:{...c.evidence,sourceMask:0}}))})).toBe(false);
});
it("checks clearance exclusions even for a cell with ground returns",()=>{
 const sender=new RegisteredAerialMap(origin),raw=new Float32Array(NX*NY);
 const good={x:10.12,y:0,z:-9.88},near={x:11.22,y:0,z:-9.88},raised={x:11.46,y:1,z:-9.88};
 raw[registeredPriorIndex(origin,good)]=-.18;
 sender.observe(good,1,.1,"rgbd");sender.observe(near,1,.1,"rgbd");sender.observe(raised,2,.1,"range");
 const {filtered,report}=sender.finish(raw);
 expect(verifiedRegisteredPriorPayload(filtered,report)).toBe(true);
 const shifted=filtered.slice();shifted[registeredPriorIndex(origin,good)]=0;shifted[registeredPriorIndex(origin,near)]=-.18;
 expect(verifiedRegisteredPriorPayload(shifted,report)).toBe(false);
});
