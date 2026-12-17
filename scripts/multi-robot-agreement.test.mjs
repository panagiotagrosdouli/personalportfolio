import assert from "node:assert/strict";
import {test} from "node:test";
import {AerialGroundBand,compareRobotMaps} from "../lib/multiRobotAgreement.ts";
import {MetricOccupancy} from "../lib/metricOccupancy.ts";
const points=Array.from({length:36},(_,k)=>{
 const i=3+(k%6)*5,j=4+Math.floor(k/6)*5+(k%3);
 return {x:(i+.5)*.25,z:(j+.5)*.25,y:.35,seconds:10,pose2SigmaM:.2};
});
function fixture(corrupt=false){
 const m=new MetricOccupancy(.25),w=40,h=40,data=new Float32Array(w*h).fill(-.35);
 for(const p of points){
  const c=m.cell(p),check=Math.abs((Math.floor(c.i/4)+Math.floor(c.j/4))%3)===0;
  if(!corrupt||!check)data[(c.j-2)*w+c.i+1]=.85;
 }
 assert.equal(m.replaceRaster(data,w,h,1),true);
 return m;
}
test("aerial height, timestamps and per-cell deduplication do not use true surface classes",()=>{
 const band=new AerialGroundBand(),p=points[0];
 band.observe({...p,y:9});band.observe({...p,y:0});band.observe({...p,pose2SigmaM:.9});
 assert.equal(band.snapshot().length,0);
 band.observe(p);band.observe({...p,seconds:8});assert.equal(band.snapshot()[0].seconds,10);
 band.observe({...p,seconds:11});assert.equal(band.snapshot().length,1);assert.equal(band.snapshot()[0].seconds,11);
});
test("recover a known translation on held-out spatial blocks, without mutating ground posterior",()=>{
 const m=fixture(),before=m.counts,r=compareRobotMaps(points,m,20,19);
 assert.equal(r.hypothesis.status,"supported-diagnostic");
 assert.deepEqual(r.hypothesis.offsetM,{x:.25,z:-.5});
 assert.equal(r.hypothesis.heldOut.occupied,r.checkCells);
 assert.equal(r.hypothesis.applied,false);assert.equal(r.baseline.free,36);
 assert.deepEqual(m.counts,before);assert.equal(m.revision,1);
 console.log(JSON.stringify({fit:r.fitCells,checks:r.checkCells,offsetM:r.hypothesis.offsetM,heldOut:r.hypothesis.heldOut,baseline:r.baseline}));
});
test("reject failed holdout, unknown-only maps, future timestamps and missing ground scan receipt",()=>{
 const bad=compareRobotMaps(points,fixture(true),20,19);
 assert.equal(bad.hypothesis.status,"unverified");assert.equal(bad.hypothesis.heldOut.occupied,0);
 const m=new MetricOccupancy(.25),empty=compareRobotMaps(points,m,20,null);
 assert.equal(empty.baseline.unknown,36);assert.equal(empty.hypothesis.status,"unverified");
 assert.equal(compareRobotMaps(points,fixture(),5,null).aerialCells,0);
 assert.equal(compareRobotMaps(points,fixture(),20,null).hypothesis.status,"unverified");
});
