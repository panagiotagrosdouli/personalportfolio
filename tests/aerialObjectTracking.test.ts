import {describe,it,expect} from "vitest";
import {AerialObjectTracker,clusterRangeReturns,predictedConflict,type AerialTrack,type RangeCluster} from "../lib/aerialObjectTracking";
const v=(x:number,y=5,z=0)=>({x,y,z});
const observation=(x:number,z=0):RangeCluster=>({center:v(x,5,z),radiusM:.5,returns:4});
describe("sensor-derived motion hypotheses",()=>{
 it("clusters nearby range returns and rejects isolated points",()=>{
  const result=clusterRangeReturns([v(0),v(.3),v(.6),v(4),v(4.4),v(9)]);
  expect(result).toHaveLength(2);
  expect(result[0].center.x).toBeCloseTo(.3);
  expect(result[0].returns).toBe(3);
  expect(result[1].center.x).toBeCloseTo(4.2);
 });
 it("associates the moving cluster over time without object identity",()=>{
  const tracker=new AerialObjectTracker();
  const first=tracker.update([observation(0),observation(4)],1);
  tracker.update([observation(4),observation(.2)],1.2);
  const third=tracker.update([observation(.4),observation(4)],1.4);
  const moving=third.find(t=>t.id===first[0].id)!;
  expect(moving.hits).toBe(3);expect(moving.moving).toBe(true);
  expect(moving.velocity.x).toBeCloseTo(1);
  expect(third.find(t=>t.id===first[1].id)?.moving).toBe(false);
  expect(tracker.update([],2.3)).toEqual([]);
 });
 it("does not mutate tracker state through returned snapshots",()=>{
  const tracker=new AerialObjectTracker();
  const first=tracker.update([observation(1)],1);
  first[0].position.x=900;
  expect(tracker.snapshot()[0].position.x).toBe(1);
  expect(tracker.update([observation(2)],.5)[0].hits).toBe(1);
 });
});
describe("relative-motion conflict prediction",()=>{
 const track:AerialTrack={id:1,position:v(2,5,2),velocity:v(-2,0,0),radiusM:.5,time:1,hits:4,misses:0,moving:true};
 it("predicts a crossing before contact",()=>{
  const risk=predictedConflict([track],v(0),v(0,0,2),1,.2)!;
  expect(risk.trackId).toBe(1);
  expect(risk.closestTime).toBeCloseTo(1);
  expect(risk.separationM).toBeCloseTo(0);
 });
 it("does not report a conflict on a diverging path",()=>{
  expect(predictedConflict([{...track,position:v(5),velocity:v(2,0,0)}],v(0),v(0,0,0),1,.2)).toBeUndefined();
 });
 it("accounts for vertical separation",()=>{
  expect(predictedConflict([{...track,position:v(2,10,2)}],v(0),v(0,0,2),1,.2)).toBeUndefined();
 });
 it("ignores stale, unconfirmed, stationary and future hypotheses",()=>{
  for(const sample of [{...track,time:0},{...track,hits:2},{...track,moving:false},{...track,time:2}]){
   expect(predictedConflict([sample],v(0),v(0,0,2),1,.2)).toBeUndefined();
  }
  expect(predictedConflict([track],v(0),v(0,0,2),1,.7)).toBeUndefined();
 });
});
