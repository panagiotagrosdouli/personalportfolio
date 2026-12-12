import {describe,it,expect} from "vitest";
import {wallDistanceSquared,sphereIntersectsWall} from "../lib/courtyardWallGeometry";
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
