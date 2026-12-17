import assert from "node:assert/strict";
import {test} from "node:test";
import {GeometricSurfaceMap,classifySurface} from "../lib/geometricSurfaceMap.ts";
import {downwardDepthNormal} from "../lib/depthReconstruction.ts";
test("measured flat and sloped depth surfaces give geometry labels",()=>{
 const w=9,h=9,f=h/(2*Math.tan(Math.PI/6)),a=Math.tan(30*Math.PI/180),d=new Float32Array(w*h);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++)d[y*w+x]=5/(1+a*(x+.5-w/2)/f);
 const normal=downwardDepthNormal(d,w,h,60,4,4);
 assert.ok(Math.abs(normal.slopeDeg-30)<1e-4);
 assert.equal(classifySurface(0,normal.slopeDeg),4);
 d.fill(5);assert.equal(classifySurface(0,downwardDepthNormal(d,w,h,60,4,4).slopeDeg),1);
 d[4*w+5]=NaN;assert.equal(downwardDepthNormal(d,w,h,60,4,4),undefined);
});
test("duplicate timestamp and conflicting observations cannot create confirmed class",()=>{
 const map=new GeometricSurfaceMap(.3,8),p={x:0,y:0,z:0,slopeDeg:2};
 map.integrate([p,p,p],1,.2);assert.equal(map.snapshot().cells[0].label,0);
 assert.equal(map.integrate([p],1,.2),0);
 map.integrate([p],2,.2);assert.equal(map.snapshot().cells[0].label,1);
 map.integrate([{...p,slopeDeg:40}],3,.2);assert.equal(map.snapshot().cells[0].label,0);
 assert.equal(map.snapshot().cells[0].supportFraction,2/3);
});
test("all descriptive classes, frame conflicts, uncertainty gate and hard capacity",()=>{
 const m=new GeometricSurfaceMap(.3,7),points=[{x:0,y:0,z:0,slopeDeg:2},{x:1,y:3,z:0,slopeDeg:1},{x:2,y:.8,z:0,slopeDeg:5},{x:3,y:0,z:0,slopeDeg:30},{x:4,y:0,z:0,slopeDeg:78},{x:5,y:0,z:0,slopeDeg:15},{x:6,y:0,z:0,slopeDeg:2},{x:6,y:0,z:0,slopeDeg:30}];
 assert.equal(m.integrate(points,0,.8),0);
 for(let t=1;t<=2;t++)m.integrate(points,t,.2);
 assert.deepEqual(m.snapshot().counts,[2,1,1,1,1,1]);
 m.integrate([{x:9,y:0,z:0,slopeDeg:0}],3,.2);assert.equal(m.snapshot().capacityDrops,1);
 m.clear();assert.equal(m.snapshot().cells.length,0);
});
