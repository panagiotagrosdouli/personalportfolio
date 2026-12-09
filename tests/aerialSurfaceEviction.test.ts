import {describe,it,expect} from "vitest";
import {createAerialVoxelMap,insertVoxelReturn,buildObservedSurface} from "../lib/aerialVoxelMap";
describe("surface buffer validity",()=>{
 it("tracks overwritten slots so shared-index surfaces can be invalidated",()=>{
  const map=createAerialVoxelMap(4,1);
  for(const [x,z] of [[0,0],[1,0],[0,1],[1,1]])insertVoxelReturn(map,x+.1,0,z+.1);
  expect(buildObservedSurface(map).length).toBe(6);
  expect(map.evictions).toBe(0);
  insertVoxelReturn(map,.2,0,.2);expect(map.evictions).toBe(0);
  insertVoxelReturn(map,100,0,100);expect(map.evictions).toBe(1);
  const surface=buildObservedSurface(map);
  for(let i=0;i<surface.length;i++)expect(surface[i]).toBeLessThan(map.count);
  expect(Array.from(surface)).not.toContain(0);
 });
});
