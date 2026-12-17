import {describe,it,expect} from "vitest";
import {DownwardTsdf,tsdfObj} from "../lib/downwardTsdf";
const w=64,h=48,fov=60,pose={x:0,y:5,z:0};
const plane=(height:number)=>new Float32Array(w*h).fill(pose.y-height);
describe("bounded observed narrow-band TSDF",()=>{
 it("extracts a metric plane from repeated independent frames and refuses single-frame support",()=>{
  const v=new DownwardTsdf(.25,.5);
  expect(v.integrate(plane(.05),w,h,fov,pose,1,.1,2)).toBeGreaterThan(0);
  expect(v.mesh().triangles).toBe(0);
  expect(v.integrate(plane(.05),w,h,fov,pose,1,.1,2)).toBe(0);
  expect(v.integrate(plane(.05),w,h,fov,{...pose,x:.15},2,.1,2)).toBeGreaterThan(0);
  const a=v.mesh();expect(a.triangles).toBeGreaterThan(0);
  for(let i=1;i<a.positions.length;i+=3)expect(a.positions[i]).toBeCloseTo(.05,5);
  // Free-side surface normals point up towards the camera.
  for(let i=0;i<a.positions.length;i+=9){
   const p=a.positions,ax=p[i+3]-p[i],az=p[i+5]-p[i+2],bx=p[i+6]-p[i],bz=p[i+8]-p[i+2];
   expect(az*bx-ax*bz).toBeGreaterThan(0);
  }
  expect(v.summary().frames).toBe(2);
  const obj=tsdfObj(a.positions);expect(obj.match(/^f /gm)?.length).toBe(a.triangles);
 });
 it("fuses two different observations once per voxel per frame",()=>{
  const v=new DownwardTsdf(.25,.5);
  v.integrate(plane(0),w,h,fov,pose,1,.1,1);
  const first=v.sample(0,0,0)!;
  expect(first.frames).toBe(1);expect(first.value).toBeCloseTo(.25);
  v.integrate(plane(.1),w,h,fov,pose,2,.1,1);
  expect(v.sample(0,0,0)?.frames).toBe(2);
  expect(v.sample(0,0,0)?.value).toBeCloseTo(.15,5);
  const a=v.mesh();expect(a.triangles).toBeGreaterThan(0);
  for(let i=1;i<a.positions.length;i+=3)expect(a.positions[i]).toBeCloseTo(.05,5);
 });
 it("does not bridge an unobserved stripe, or fabricate an invalid frame",()=>{
  const v=new DownwardTsdf(.25,.5),d=plane(0);
  for(let y=0;y<h;y++)for(let x=23;x<41;x++)d[y*w+x]=NaN;
  expect(v.integrate(d,w,h,fov,pose,1,.8,2)).toBe(0);
  expect(v.summary().voxels).toBe(0);
  v.integrate(d,w,h,fov,pose,2,.1,2);
  v.integrate(d,w,h,fov,pose,3,.1,2);
  const a=v.mesh();expect(a.triangles).toBeGreaterThan(0);
  for(let i=0;i<a.positions.length;i+=9){
   const xs=[a.positions[i],a.positions[i+3],a.positions[i+6]];
   expect(xs.every(x=>x<-.65)||xs.every(x=>x>.65)).toBe(true);
  }
 });
 it("rejects large depth jumps, bounds capacity and candidate work, and clears snapshots",()=>{
  const v=new DownwardTsdf(.25,.5,20,100),d=plane(0);
  for(let y=0;y<h;y++)for(let x=32;x<w;x++)d[y*w+x]=2;
  v.integrate(d,w,h,fov,pose,1,.1,1);
  expect(v.summary().voxels).toBeLessThanOrEqual(20);
  expect(v.summary().candidateLimitFrames).toBe(1);
  expect(v.summary().capacityDrops).toBeGreaterThan(0);
  v.clear();expect(v.summary().voxels).toBe(0);expect(v.mesh().triangles).toBe(0);
  expect(()=>new DownwardTsdf(.25,.1)).toThrow();
 });
 it("keeps the extraction triangle budget explicit",()=>{
  const v=new DownwardTsdf(.25,.5);
  for(let t=1;t<=2;t++)v.integrate(plane(0),w,h,fov,pose,t,.1,2);
  const a=v.mesh(2,5);expect(a.triangles).toBe(5);expect(a.truncated).toBe(true);
 });
});
