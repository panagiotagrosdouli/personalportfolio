import {describe,it,expect} from "vitest";
import {wallDistanceSquared,sphereIntersectsWall,wallQuadKey} from "../lib/courtyardWallGeometry";
import {mapToScene,walls} from "../lib/portfolioSlam";
describe("physical courtyard wall clearance",()=>{
 it("does not treat the empty corner of a diagonal wall's AABB as solid",()=>{
  const [x,y,X,Y]=walls[7],a=mapToScene(x,y),b=mapToScene(X,Y);
  const wall={ax:a.x,az:a.z,bx:b.x,bz:b.z,bottom:.04,top:.52,clearance:.08};
  for(const [x,y] of [[225.46,297.15],[228.54,291.18],[245.62,256.98]]){
   const p={...mapToScene(x,y),y:.4};expect(Math.sqrt(wallDistanceSquared(p,wall))).toBeGreaterThan(.26);
   expect(sphereIntersectsWall(p,.18,wall)).toBe(false);
  }
  expect(sphereIntersectsWall({x:(a.x+b.x)/2,y:.4,z:(a.z+b.z)/2},.18,wall)).toBe(true);
  expect(sphereIntersectsWall({x:a.x,y:.52+.25,z:a.z},.18,wall)).toBe(true);
  expect(sphereIntersectsWall({x:a.x,y:.52+.27,z:a.z},.18,wall)).toBe(false);
 });
});

describe("mapped architectural wall pair identity",()=>{
 const a=[0,0,0],b=[1,0,0],c=[1,2,0],d=[0,2,0];
 const face=Float32Array.from([...a,...b,...c,...a,...c,...d]);
 const other=Float32Array.from([...d,...b,...a,...d,...c,...b]);
 const normal=Float32Array.from({length:18},(_,i)=>i%3===2?1:0);
 it("matches exact shared corners independently of vertex order and triangulation",()=>{
  expect(wallQuadKey(face,normal,0)).toBeDefined();
  expect(wallQuadKey(other,normal.map(v=>-v),0)).toBe(wallQuadKey(face,normal,0));
 });
 it("does not match distinct, nearby, partial or malformed walls",()=>{
  const shifted=face.map((v,i)=>i%3===2?v+.00001:v);
  expect(wallQuadKey(shifted,normal,0)).not.toBe(wallQuadKey(face,normal,0));
  expect(wallQuadKey(face.subarray(0,15),normal,0)).toBeUndefined();
  expect(wallQuadKey(face,normal,1)).toBeUndefined();
  expect(wallQuadKey(new Float32Array(18),normal,0)).toBeUndefined();
  const bad=face.slice();bad[0]=NaN;expect(wallQuadKey(bad,normal,0)).toBeUndefined();
  const wrong=normal.slice();wrong[5]=-1;expect(wallQuadKey(face,wrong,0)).toBeUndefined();
 });
});
