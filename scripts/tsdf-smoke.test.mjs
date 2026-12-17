import assert from "node:assert/strict";
import {test} from "node:test";
import {DownwardTsdf,tsdfObj} from "../lib/downwardTsdf.ts";

const w=64,h=48,pose={x:0,y:5,z:0};
const plane=y=>new Float32Array(w*h).fill(5-y);

test("two captured-depth frames reconstruct an open plane",()=>{
 const volume=new DownwardTsdf(.25,.5);
 assert.ok(volume.integrate(plane(.05),w,h,60,pose,1,.1,2)>0);
 assert.equal(volume.mesh().triangles,0);
 assert.equal(volume.integrate(plane(.05),w,h,60,pose,1,.1,2),0);
 assert.ok(volume.integrate(plane(.05),w,h,60,{...pose,x:.15},2,.1,2)>0);
 const mesh=volume.mesh();assert.ok(mesh.triangles>0);
 let maxError=0;
 for(let i=1;i<mesh.positions.length;i+=3)maxError=Math.max(maxError,Math.abs(mesh.positions[i]-.05));
 assert.ok(maxError<1e-5);
 assert.equal(tsdfObj(mesh.positions).match(/^f /gm).length,mesh.triangles);
 console.log(JSON.stringify({kind:"controlled-plane",triangles:mesh.triangles,maxHeightErrorM:maxError}));
});

test("unknown stripe stays open and invalid pose is rejected",()=>{
 const volume=new DownwardTsdf(.25,.5),d=plane(0);
 for(let y=0;y<h;y++)for(let x=23;x<41;x++)d[y*w+x]=NaN;
 assert.equal(volume.integrate(d,w,h,60,pose,1,.8,2),0);
 for(let t=2;t<=3;t++)volume.integrate(d,w,h,60,pose,t,.1,2);
 const mesh=volume.mesh();assert.ok(mesh.triangles>0);
 for(let i=0;i<mesh.positions.length;i+=9){
  const xs=[mesh.positions[i],mesh.positions[i+3],mesh.positions[i+6]];
  assert.ok(xs.every(x=>x<-.65)||xs.every(x=>x>.65));
 }
 console.log(JSON.stringify({kind:"controlled-unknown-stripe",triangles:mesh.triangles,bridges:0}));
});
