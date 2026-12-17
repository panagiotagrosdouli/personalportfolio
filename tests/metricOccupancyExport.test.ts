import {describe,it,expect} from "vitest";
import {MetricOccupancy,exportMetricOccupancy} from "../lib/metricOccupancy";
describe("portable observed occupancy evidence",()=>{
 it("exports signed cell indices and excludes weak/unknown cells",()=>{
  const map=new MetricOccupancy(.25,{x:2,z:3});
  expect(map.replaceRaster(new Float32Array([-.35,-.18,0,.85]),4,1,7,{i:-2,j:-1})).toBe(true);
  const out=exportMetricOccupancy(map);
  expect(out.origin).toEqual({x:2,z:3});expect(out.resolutionM).toBe(.25);expect(out.revision).toBe(7);
  expect(out.cells.map(c=>c.slice(0,2))).toEqual([[-2,-1],[1,-1]]);
  expect(out.cells[0][2]).toBeCloseTo(-.35);expect(out.cells[1][2]).toBeCloseTo(.85);
  expect(out.counts).toEqual({free:1,occupied:1});
  expect(map.state(-1,-1)).toBe("unknown");
 });
});
