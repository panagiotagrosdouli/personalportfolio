import {describe,it,expect} from "vitest";
import {campusFrameDistance,campusOverviewWeight,findClearCameraAltitude} from "../lib/campusFraming";
describe("campus aerial composition",()=>{
 it("holds a complete overview through the aerial survey",()=>{
  expect(campusOverviewWeight(0)).toBe(0);
  expect(campusOverviewWeight(.10)).toBe(0);
  expect(campusOverviewWeight(.17)).toBeGreaterThan(0);
  expect(campusOverviewWeight(.17)).toBeLessThan(1);
  expect(campusOverviewWeight(.25)).toBe(1);
  expect(campusOverviewWeight(.5)).toBe(1);
  expect(campusOverviewWeight(1)).toBe(0);
 });
 it("fits the full bounding sphere on desktop and portrait screens",()=>{
  for(const aspect of [16/9,1,390/844]){
   const d=campusFrameDistance(50,60,aspect),half=Math.PI/6;
   expect(Math.asin(50/d)).toBeLessThan(Math.min(half,Math.atan(Math.tan(half)*aspect)));
  }
  expect(campusFrameDistance(50,60,.46)).toBeGreaterThan(campusFrameDistance(50,60,1.77));
 });
 it("searches above an invalid camera anchor until it clears mapped geometry",()=>{
  const visited:number[]=[];
  const altitude=findClearCameraAltitude(12,20,(height)=>{visited.push(height);return height>=16;},2);
  expect(altitude).toBe(16);
  expect(visited).toEqual([12,14,16]);
 });
 it("returns no recovery point when bounded clearance search fails",()=>{
  expect(findClearCameraAltitude(12,20,()=>false,2)).toBeNull();
  expect(findClearCameraAltitude(12,20,()=>true,0)).toBeNull();
  expect(findClearCameraAltitude(21,20,()=>true)).toBeNull();
 });
});
