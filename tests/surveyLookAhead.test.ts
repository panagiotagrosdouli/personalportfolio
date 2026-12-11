import {describe,it,expect} from "vitest";
import {surveyLookAhead} from "../lib/flightTrajectory";
const p=(x:number,y:number,z:number)=>({x,y,z});
describe("continuous perimeter look-ahead",()=>{
 it("tracks a straight leg without jumping to its endpoint",()=>{
  expect(surveyLookAhead([p(0,6,0),p(20,6,0)],1,p(5,6,1),3)).toEqual(p(8,6,0));
 });
 it("keeps the look-ahead continuous across a rounded corner waypoint",()=>{
  const path=[p(0,6,0),p(10,6,0),p(14,6,4),p(14,6,20)];
  const before=surveyLookAhead(path,1,path[1],3),after=surveyLookAhead(path,2,path[1],3);
  expect(Math.hypot(before.x-after.x,before.z-after.z)).toBeLessThan(1e-9);
  expect(before.x).toBeGreaterThan(10);expect(before.z).toBeGreaterThan(0);
 });
 it("does not jump the reference when the rounded-waypoint index advances early",()=>{
  for(const angle of [Math.PI/6,Math.PI/4]){
   const path=[p(0,6,0),p(10,6,0),p(10+5*Math.cos(angle),6,5*Math.sin(angle)),p(20,6,10)];
   for(const remaining of [.2,.7,1.5]){
    const position=p(10-remaining,6,0);
    const before=surveyLookAhead(path,1,position,3),after=surveyLookAhead(path,2,position,3);
    expect(Math.hypot(before.x-after.x,before.z-after.z)).toBeLessThan(1e-9);
   }
  }
 });
 it("keeps takeoff and reversal boundaries isolated",()=>{
  const takeoff=[p(0,.18,0),p(0,6,0),p(10,6,0)];
  expect(surveyLookAhead(takeoff,2,p(-.1,6,0),3)).toEqual(p(3,6,0));
  const reversal=[p(0,6,0),p(10,6,0),p(0,6,0)];
  expect(surveyLookAhead(reversal,2,p(10.2,6,0),3)).toEqual(p(7,6,0));
 });
 it("does not anticipate descent or reverse a route",()=>{
  expect(surveyLookAhead([p(0,6,0),p(2,6,0),p(2,.18,0)],1,p(1,6,0),4)).toEqual(p(2,6,0));
  expect(surveyLookAhead([p(0,6,0),p(2,6,0),p(0,6,0)],1,p(1,6,0),4)).toEqual(p(2,6,0));
 });
});
