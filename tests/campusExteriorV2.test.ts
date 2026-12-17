import {describe,it,expect} from "vitest";
import {turnAngleDegrees,facadeCornerDetails,lintelSpec,sweepProfile,leadingRunClearOfBox,curbProfile,sidewalkProfile} from "../lib/campusExteriorV2";
const edge={length:20,tx:1,tz:0,nx:0,nz:-1,cx:0,cz:0,angle:0,turnStartDeg:90,turnEndDeg:5};
describe("campus exterior V2 geometry",()=>{
 it("measures turning angle",()=>{expect(turnAngleDegrees(1,0,0,1)).toBeCloseTo(90);expect(turnAngleDegrees(1,0,1,0)).toBeCloseTo(0);expect(turnAngleDegrees(1,0,-1,0)).toBeCloseTo(180);});
 it("places quoins and downpipes only at real corners, inside the plinth and eaves bands",()=>{
  const d=facadeCornerDetails(edge);
  expect(d.map(p=>p.kind).sort()).toEqual(["downpipe","quoin"]);
  for(const p of d){expect(p.y-p.height/2).toBeGreaterThanOrEqual(.44-1e-9);expect(p.y+p.height/2).toBeLessThanOrEqual(8.66+1e-9);}
  const q=d.find(p=>p.kind==="quoin")!;expect(q.x).toBeCloseTo(-(10-.17));expect(q.z).toBeCloseTo(-.06);
  expect(facadeCornerDetails({...edge,turnStartDeg:3,turnEndDeg:4})).toEqual([]);
  expect(facadeCornerDetails({...edge,length:2})).toEqual([]);
 });
 it("keeps the lintel above and proud of the window frame",()=>{const l=lintelSpec(3,1.16);expect(l.v-l.height/2).toBeGreaterThan(1.16/2+.045);expect(l.width).toBeGreaterThan(3);expect(l.offset-l.depth/2).toBeGreaterThan(0);});
 it("sweeps a curb profile with valid indices and the requested heights",()=>{
  const path=[{x:0,z:0},{x:0,z:5},{x:0,z:10}],g=sweepProfile(path,curbProfile(3.1,.22,.14,1));
  expect(g.positions.length/3).toBe(12);expect(g.indices.length).toBe(2*3*3*2);
  expect(Math.max(...g.indices)).toBeLessThan(12);
  const ys=g.positions.filter((_,i)=>i%3===1);expect(Math.max(...ys)).toBeCloseTo(.14);expect(Math.min(...ys)).toBe(0);
  // Heading +z, left = (-tz,tx)=(-1,0): positive offset goes to -x.
  const xs=g.positions.filter((_,i)=>i%3===0);expect(Math.min(...xs)).toBeCloseTo(-3.32);expect(Math.max(...xs)).toBeCloseTo(-3.1);
  expect(g.uvs.length/2).toBe(12);
 });
 it("returns empty geometry for degenerate input",()=>{expect(sweepProfile([{x:0,z:0}],curbProfile()).indices).toEqual([]);expect(sweepProfile([{x:0,z:0},{x:1,z:0}],[{offset:0,y:0}]).indices).toEqual([]);});
 it("stops a sidewalk before it reaches the obstacle box",()=>{
  const path=Array.from({length:11},(_,i)=>({x:i,z:0}));
  // Heading +x: left=(0,1). Offset 3 → z=3. Box begins at x=6 spanning z in [2,10]; clearance 1 → x=5 is still clear (strict), x=6 is blocked.
  expect(leadingRunClearOfBox(path,3,{minX:6,maxX:20,minZ:2,maxZ:10},1)).toBe(6);
  expect(leadingRunClearOfBox(path,3,{minX:100,maxX:120,minZ:2,maxZ:10},1)).toBe(11);
 });
 it("builds a sidewalk section level with the curb top",()=>{const p=sidewalkProfile(3.1,.22,1.9,.14,1);expect(p[0].y).toBe(.14);expect(p[1].offset).toBeCloseTo(5.22);expect(p[2].y).toBe(0);});
});
