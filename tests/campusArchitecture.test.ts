import {describe,it,expect} from "vitest";
import {ECE_ELEVATION,facadeOutwardNormal} from "../lib/campusArchitecture";
describe("ECE elevation reconstruction",()=>{
 it("represents ground and two upper levels without asserting a measured height",()=>{
  expect(ECE_ELEVATION.windowCenters).toHaveLength(3);
  for(const center of ECE_ELEVATION.windowCenters){expect(center-.9).toBeGreaterThan(0);expect(center+.9).toBeLessThan(ECE_ELEVATION.height);}
 });
 it("places south-facing facade details outside a CCW map ring's eastward southern edge",()=>{
  expect(facadeOutwardNormal(1,0,false).z).toBe(1);
 });
 it("keeps the same exterior when the polygon winding is reversed",()=>{
  expect(facadeOutwardNormal(-1,0,true).z).toBe(1);
 });
});
