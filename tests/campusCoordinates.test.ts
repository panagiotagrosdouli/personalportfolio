import {describe,it,expect} from "vitest";
import {campusMapPoint,CAMPUS_ORIGIN,renderToEnu,enuToRender} from "../lib/campusCoordinates";
import {CampusMetricWorld} from "../lib/campusMetricWorld";
describe("campus coordinate contract",()=>{
 it("preserves east, north, vertical and metric distance across the render/ENU rotation",()=>{
  expect(renderToEnu({x:1,y:0,z:0})).toEqual({x:1,y:-0,z:0});
  expect(renderToEnu({x:0,y:0,z:-1})).toEqual({x:0,y:1,z:0});
  expect(renderToEnu({x:0,y:1,z:0})).toEqual({x:0,y:-0,z:1});
  const p={x:3,y:7,z:-4};expect(enuToRender(renderToEnu(p))).toEqual(p);
  expect(Math.hypot(...Object.values(renderToEnu(p)))).toBeCloseTo(Math.hypot(3,7,4));
  expect(campusMapPoint(CAMPUS_ORIGIN.longitude,CAMPUS_ORIGIN.latitude).x).toBe(0);
  expect(campusMapPoint(CAMPUS_ORIGIN.longitude,CAMPUS_ORIGIN.latitude+.0001).z).toBeLessThan(0);
 });
 it("keeps an independently expected facade ray in the same frame and metres",()=>{
  const w=new CampusMetricWorld([{x:0,z:0},{x:10,z:0},{x:10,z:8},{x:0,z:8}]);
  const hit=w.ray({x:5,y:2,z:-3},{x:0,y:0,z:1},20);
  expect(hit?.range).toBeCloseTo(3);expect(hit?.surface).toBe("facade");
  expect(renderToEnu(hit!.point).z).toBeCloseTo(2);
  expect(w.groundClear({x:5,z:-3},.5)).toBe(true);
 });
});
