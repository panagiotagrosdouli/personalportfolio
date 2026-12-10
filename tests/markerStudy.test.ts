import {describe,it,expect} from "vitest";
import {runMarkerStudy} from "../lib/markerStudy";
import {axialBackprojection} from "../lib/markerPixels";
describe("synthetic RGB-D stress fixtures",()=>{
 it("returns all trials and separates abstention from target presence",()=>{
  const rows=runMarkerStudy();expect(rows).toHaveLength(180);
  expect(rows.filter(r=>r.detectable).every(r=>r.detected)).toBe(true);
  expect(rows.filter(r=>!r.detectable).every(r=>!r.detected)).toBe(true);
  expect(rows.filter(r=>r.detected).every(r=>r.positionErrorM!==null&&r.positionErrorM<.2)).toBe(true);
 });
 it("backprojects the optical centre and calibrated horizontal coordinate",()=>{
  expect(axialBackprojection(16,12,3,32,24,60,32/24)).toEqual({x:0,y:0,z:-3});
  expect(axialBackprojection(32,12,3,32,24,60,32/24).x).toBeCloseTo(4/Math.sqrt(3));
 });
});
