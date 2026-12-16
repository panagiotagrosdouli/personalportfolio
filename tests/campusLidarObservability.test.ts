import {describe,it,expect} from "vitest";
import {lidarGeometry,CampusLidarObservability} from "../lib/campusLidarObservability";
import {SCENE_SCALE,type Beam} from "../lib/portfolioSlam";
function scan(corner:boolean):Beam[]{
 return Array.from({length:180},(_,i)=>{
  const a=i*Math.PI/90,c=Math.cos(a),s=Math.sin(a);
  const x=c>0?5/c:Infinity,y=corner&&s>0?5/s:Infinity,d=Math.min(x,y,12);
  return {a,r:d/SCENE_SCALE,hit:d<12};
 });
}
describe("LiDAR range geometry diagnostic",()=>{
 it("distinguishes a single wall from nonparallel wall returns without using a true pose",()=>{
  const wall=lidarGeometry(scan(false)),corner=lidarGeometry(scan(true));
  expect(wall.segments).toBeGreaterThan(12);
  expect(wall.diversity).toBeLessThan(1e-8);
  expect(corner.diversity).toBeGreaterThan(.1);
  expect(lidarGeometry([])).toEqual({hits:0,segments:0,diversity:null});
 });
 it("accounts for unavailable, accepted and rejected candidates separately",()=>{
  const d=new CampusLidarObservability(),wall=scan(false),corner=scan(true);
  d.record([],wall,"unavailable");d.record(wall,wall,"unavailable");d.record(corner,corner,"unavailable");d.record(corner,corner,"accepted");d.record(corner,corner,"rejected");
  expect(d.summary()).toMatchObject({comparisons:5,insufficientReturns:1,weakReferenceGeometry:1,fitUnavailable:1,fitsAccepted:1,fitsRejected:1});
 });
});
