import {describe,it,expect} from "vitest";
import {CampusMapArchive} from "../lib/campusMapRefinement";
import {MetricOccupancy} from "../lib/metricOccupancy";
import {SCENE_SCALE} from "../lib/portfolioSlam";
describe("bounded retrospective campus map replay",()=>{
 it("retains a complete scan archive and replaces no data before a justified closure",()=>{
  const archive=new CampusMapArchive(),map=new MetricOccupancy(.25);
  for(let i=1;i<=8;i++){
   const x=(i-1)*.025,pose={x:450+x/SCENE_SCALE,y:250,a:0},beams=[{a:0,r:1/SCENE_SCALE,hit:true},{a:Math.PI/2,r:1/SCENE_SCALE,hit:false}];
   expect(archive.add({scan:i,pose,beams})).toBe(true);
   expect(map.integrateScan({x,z:0},[{end:{x:x+1,z:0},hit:true},{end:{x,z:1},hit:false}],i)).toBe(true);
  }
  expect(archive.begin(map)).toBeUndefined(); // insufficient non-adjacent evidence
  expect(archive.refine(map,{x:999,y:250,a:0})).toBeUndefined();
  // Inject a separately accepted synthetic registration to exercise graph
  // optimization/replay without pretending it came from the sensor matcher.
  const replay=archive.refine(map,{x:450,y:250,a:0});
  expect(replay).toBeDefined();if(!replay)return;
  replay.advance(2);expect(replay.processed).toBe(2);expect(replay.done).toBe(false);expect(map.revision).toBe(8);
  while(!replay.done)replay.advance(2);
  expect(replay.failed).toBe(false);expect(replay.result.revision).toBeGreaterThan(map.revision);expect(replay.residualAfterM).toBeLessThan(replay.residualBeforeM);
  expect(replay.result.counts.free).toBeGreaterThan(0);
 });
 it("refuses a replay if the archive has missing scan provenance",()=>{
  const a=new CampusMapArchive(),m=new MetricOccupancy(.25);
  expect(a.add({scan:2,pose:{x:0,y:0,a:0},beams:[{a:0,r:10,hit:true}]})).toBe(false);
  expect(a.complete).toBe(false);expect(a.begin(m)).toBeUndefined();
 });
});
