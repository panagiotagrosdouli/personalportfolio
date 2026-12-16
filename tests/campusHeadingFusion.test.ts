import {describe,it,expect} from "vitest";
import {createPoseFilter,normalizedSquaredError} from "../lib/slamFusion";
import {createCampusHeadingSensor,sampleCampusHeading,fuseCampusHeading} from "../lib/campusHeadingFusion";
describe("independent scalar campus heading measurement",()=>{
 it("wraps innovations and updates heading without inventing independent position information",()=>{
  const f=createPoseFilter(1);f.covariance=[[4,0,0],[0,9,0],[0,0,.01]];
  const p={x:10,y:20,a:Math.PI-.02},r=fuseCampusHeading(f,p,-Math.PI+.02);
  expect(r.accepted).toBe(true);expect(r.pose.x).toBe(10);expect(r.pose.y).toBe(20);
  expect(Math.abs(Math.atan2(Math.sin(r.pose.a+Math.PI-.02),Math.cos(r.pose.a+Math.PI-.02)))).toBeLessThan(.04);
  expect(f.covariance[0][0]).toBe(4);expect(f.covariance[1][1]).toBe(9);expect(f.covariance[2][2]).toBeLessThan(.01);
  expect(normalizedSquaredError([0,0,0],f.covariance)).toBe(0);
 });
 it("rejects large innovations and invalid covariance without mutating state",()=>{
  const f=createPoseFilter(1),p={x:0,y:0,a:0},before=f.covariance;
  expect(fuseCampusHeading(f,p,.6).accepted).toBe(false);expect(f.covariance).toBe(before);
  expect(fuseCampusHeading(f,p,NaN).accepted).toBe(false);
  f.covariance=[[1,0,0],[0,1,0],[0,0,-1]];const invalid=f.covariance;
  expect(fuseCampusHeading(f,p,0).accepted).toBe(false);expect(f.covariance).toBe(invalid);
 });
 it("reproduces independent heading samples from the same seed",()=>{
  const a=createCampusHeadingSensor(6108),b=createCampusHeadingSensor(6108);
  const x=Array.from({length:100},()=>sampleCampusHeading(a,.4)),y=Array.from({length:100},()=>sampleCampusHeading(b,.4));
  expect(x).toEqual(y);expect(x.some(v=>v===undefined)).toBe(true);
 });
});
