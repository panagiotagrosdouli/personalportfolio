import {describe,it,expect} from "vitest";
import {CampusMissionBudget,IndependentFixWatchdog} from "../lib/campusMissionBudget";
describe("measured-progress return budget",()=>{
 it("uses a conservative initial estimate and leaves time for settling and recovery",()=>{
  const b=new CampusMissionBudget();b.reset(0,{x:0,z:0});
  expect(b.rateMps).toBe(.30);expect(b.remainingTravelM(90)).toBe(0);
  expect(b.remainingTravelM(190)).toBeCloseTo(30);
  expect(b.estimatedReturnSeconds(30)).toBeCloseTo(190);
 });
 it("accounts for stopped time and refuses to plan more exploration on a stalled window",()=>{
  const b=new CampusMissionBudget();b.reset(0,{x:0,z:0});
  for(let i=1;i<=45;i++)b.observe(i,{x:i*.6,z:0});
  expect(b.rateMps).toBeCloseTo(.364);expect(b.remainingTravelM(190)).toBeCloseTo(36.4);
  for(let i=46;i<=60;i++)b.observe(i,{x:27,z:0});
  expect(b.rateMps).toBe(0);expect(b.remainingTravelM(190)).toBe(0);expect(b.estimatedReturnSeconds(10)).toBeNull();
 });
 it("does not interpret large localization jumps or small jitter as achieved progress",()=>{
  const b=new CampusMissionBudget();b.reset(0,{x:0,z:0});
  for(let i=1;i<=20;i++)b.observe(i,{x:i%2?.02:0,z:0});
  expect(b.rateMps).toBe(0);
  b.observe(21,{x:100,z:0});expect(b.rateMps).toBe(0);
  expect(b.remainingTravelM(NaN)).toBe(0);
 });
 it("separates rejected independent fixes from accepted updates and resets only on acceptance",()=>{
  const w=new IndependentFixWatchdog();for(let i=0;i<4;i++)expect(w.record(false)).toBe(false);
  expect(w.record(true)).toBe(false);expect(w.consecutiveRejected).toBe(0);
  for(let i=0;i<4;i++)expect(w.record(false)).toBe(false);
  expect(w.record(false)).toBe(true);
  expect(w).toMatchObject({attempts:10,accepted:1,rejected:9,consecutiveRejected:5});
 });
});
