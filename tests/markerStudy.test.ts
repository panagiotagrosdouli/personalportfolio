import {describe,it,expect} from "vitest";
import {runMarkerStudy} from "../lib/markerStudy";
import {markerPixels,axialBackprojection} from "../lib/markerPixels";
describe("synthetic RGB-D stress fixtures",()=>{
 it("returns all trials and separates abstention from target presence",()=>{
  const rows=runMarkerStudy("legacy");expect(rows).toHaveLength(180);
  expect(rows.filter(r=>r.detectable).every(r=>r.detected)).toBe(true);
  expect(rows.filter(r=>!r.detectable).every(r=>!r.detected)).toBe(true);
  expect(rows.filter(r=>r.detected).every(r=>r.positionErrorM!==null&&r.positionErrorM<.2)).toBe(true);
 });
 it("backprojects the optical centre and calibrated horizontal coordinate",()=>{
  expect(axialBackprojection(16,12,3,32,24,60,32/24)).toEqual({x:0,y:0,z:-3});
  expect(axialBackprojection(32,12,3,32,24,60,32/24).x).toBeCloseTo(4/Math.sqrt(3));
 });
});

it("recovers dim fixtures without changing labels or accepting ambiguous evidence",()=>{
 const before=runMarkerStudy("legacy"),after=runMarkerStudy();
 expect(after).toHaveLength(180);
 for(const [i,row] of after.entries()){
  const {condition,seed,present,detectable}=before[i];
  expect(row).toMatchObject({condition,seed,present,detectable});
  expect(row.detected).toBe(detectable||condition==="dim");
  if(row.detected)expect(row.positionErrorM!).toBeLessThan(.2);
 }
});

it("rejects low-signal, unbalanced and desaturated patches and invalid ranges",()=>{
 const depth=new Float32Array(16).fill(3);
 const patch=(r:number,g:number,b:number)=>Uint8Array.from(Array(16).fill([r,g,b,255]).flat());
 for(const rgb of [[45,5,45],[100,10,165],[150,70,150],[165,15,100]] as const)
  expect(markerPixels(patch(rgb[0],rgb[1],rgb[2]),depth,4,4)).toBeUndefined();
 expect(markerPixels(patch(125,18,120),depth,4,4)?.pixels).toBe(16);
 expect(markerPixels(patch(125,18,120),depth,4,4,NaN)).toBeUndefined();
});
