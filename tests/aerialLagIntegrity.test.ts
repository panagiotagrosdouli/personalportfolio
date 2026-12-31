import {describe,it,expect} from "vitest";
import {advanceAerialLagHistory,createAerialEstimator,createAerialLagHistory,fuseAerialIntervalVelocity,type AerialMeasurement} from "../lib/aerialLocalization";

const initial={position:{x:0,y:5,z:0},velocity:{x:0,y:0,z:0},roll:0,pitch:0,yaw:0};
const observation=():AerialMeasurement=>({specificForce:{x:1,y:9.81,z:0},gyro:{roll:0,pitch:0,yaw:0},attitude:{roll:0,pitch:0,yaw:0},gnss:{x:0,y:5,z:0},barometer:5});
describe("aerial fixed-lag observation integrity",()=>{
 it("does not mutate live or retained state on invalid timestamps or required measurements",()=>{
  const state=createAerialEstimator(initial),history=createAerialLagHistory(state,0);
  advanceAerialLagHistory(history,state,observation(),.1,.1);
  const expected=structuredClone(state),retained=structuredClone(history.entries);
  for(const time of [.1,0,NaN,Infinity])advanceAerialLagHistory(history,state,observation(),.1,time);
  for(const dt of [0,-1,NaN,Infinity])advanceAerialLagHistory(history,state,observation(),dt,.2);
  const invalid=observation();invalid.gyro.yaw=NaN;
  advanceAerialLagHistory(history,state,invalid,.1,.2);
  expect(state).toEqual(expected);expect(history.entries).toEqual(retained);
  advanceAerialLagHistory(history,state,observation(),.1,.2);
  expect(state.samples).toBe(2);expect(history.entries).toHaveLength(3);
 });
 it("replays the recorded observation even if the producer reuses its buffers",()=>{
  const a=createAerialEstimator(initial),b=createAerialEstimator(initial);
  const ah=createAerialLagHistory(a,0),bh=createAerialLagHistory(b,0);
  for(let i=1;i<=5;i++){
   const m=observation();
   advanceAerialLagHistory(ah,a,m,.1,i*.1);
   advanceAerialLagHistory(bh,b,observation(),.1,i*.1);
   m.specificForce.x=100;m.gyro.yaw=8;m.attitude!.pitch=2;m.gnss!.x=900;m.barometer=99;
  }
  expect(ah.entries).toEqual(bh.entries);
  expect(fuseAerialIntervalVelocity(ah,a,{x:.1,z:0},.2,.1,.3)).toBe("accepted");
  expect(fuseAerialIntervalVelocity(bh,b,{x:.1,z:0},.2,.1,.3)).toBe("accepted");
  expect(a).toEqual(b);
 });
});
