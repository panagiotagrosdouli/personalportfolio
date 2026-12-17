import assert from "node:assert/strict";
import {test} from "node:test";
import {squaredEdt3,observedDistanceField,distanceSnapshotJson} from "../lib/observedDistanceField.ts";
import {AerialOccupancy} from "../lib/aerialOccupancy.ts";
import {DownwardTsdf} from "../lib/downwardTsdf.ts";

test("exact separable EDT matches brute force, including empty sites",()=>{
 const size={x:7,y:5,z:6};let count=0;
 for(let seed=0;seed<12;seed++){
  const mask=new Uint8Array(210),sites=[];
  for(let i=0;i<mask.length;i++)if(seed!==0&&(i*37+seed*19)%53<seed){mask[i]=1;sites.push([i%7,Math.floor(i/7)%5,Math.floor(i/35)]);}
  const got=squaredEdt3(mask,size);
  for(let i=0;i<mask.length;i++){
   const p=[i%7,Math.floor(i/7)%5,Math.floor(i/35)];
   const want=sites.reduce((v,s)=>Math.min(v,s.reduce((sum,c,j)=>sum+(c-p[j])**2,0)),Infinity);
   assert.equal(got[i],want);count++;
  }
 }
 console.log(JSON.stringify({checkedVoxels:count,maxSquaredError:0}));
});
test("unknown masking, diagonal distance, crop boundary and TSDF clearance withholding",()=>{
 const field=observedDistanceField({x:-2,y:-2,z:-2},{x:5,y:5,z:5},.3,c=>c.x===0&&c.y===0&&c.z===0?2:c.x===2?0:1);
 const at=(x,y,z)=>((z+2)*5+(y+2))*5+x+2;
 assert.ok(Math.abs(field.signedM[at(1,1,1)]-Math.sqrt(3)*.3)<1e-6);
 assert.ok(Math.abs(field.signedM[at(0,0,0)]+.3)<1e-6);
 assert.ok(Math.abs(field.clearanceLowerM[at(1,1,1)]-(1-Math.sqrt(3)/2)*.3)<1e-6);
 assert.ok(Number.isNaN(field.signedM[at(2,0,0)]));
 const exported=JSON.parse(JSON.stringify(distanceSnapshotJson(field,"tsdf-sign-diagnostic",3)));
 assert.equal(exported.cells.length,100);assert.ok(exported.cells.every(c=>c[5]===null));
 const empty=observedDistanceField({x:0,y:0,z:0},{x:3,y:3,z:3},1,()=>1);
 assert.equal(empty.signedKnown,0);assert.ok(Math.abs(empty.clearanceLowerM[13]-(2-Math.sqrt(3)/2))<1e-6);
});
test("real ray occupancy snapshot expires rather than assigning unknown a distance",()=>{
 const m=new AerialOccupancy();
 m.observeRay({x:.5,y:3.5,z:.5},{x:3.5,y:3.5,z:.5},true,1);
 const snapshot=t=>observedDistanceField({x:0,y:3,z:0},{x:4,y:1,z:1},1,c=>{const s=m.state(c,t);return s==="free"?1:s==="occupied"?2:0;});
 const recent=snapshot(1);assert.equal(recent.knownNegative,1);assert.equal(recent.signedM[0],3);
 const expired=snapshot(5);assert.equal(expired.unknown,4);assert.equal(expired.signedKnown,0);
});
test("TSDF supported sign samples give diagnostic distances without marking unknown",()=>{
 const v=new DownwardTsdf(.25,.5),depth=new Float32Array(64*48).fill(5);
 for(let t=1;t<=2;t++)v.integrate(depth,64,48,60,{x:0,y:5,z:0},t,.1,2);
 const f=observedDistanceField({x:-4,y:-4,z:-4},{x:9,y:9,z:9},.25,c=>{const s=v.sample(c.x,c.y,c.z);return !s||s.frames<2?0:s.value>=0?1:2;});
 assert.ok(f.knownPositive>0&&f.knownNegative>0&&f.unknown>0&&f.signedKnown>0);
 const json=JSON.parse(JSON.stringify(distanceSnapshotJson(f,"tsdf-sign-diagnostic",2)));
 assert.ok(json.cells.every(c=>c[5]===null));
});
