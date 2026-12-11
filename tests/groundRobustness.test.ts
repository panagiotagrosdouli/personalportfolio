import {describe,it,expect} from "vitest";
import {createMotionMonitor,observeGroundMotion,boundedGroundCommand,simulateGroundSpeed} from "../lib/groundRobustness";
import {courtyardRouteComplete,groundWorld,ray,canMove,createCourtyardSimulation,advanceCourtyardSimulation} from "../lib/portfolioSlam";
describe("experimental ground robustness",()=>{
 it("uses only observations and reacts to a persistent encoder/speed disagreement",()=>{
  const m=createMotionMonitor(42);for(let i=0;i<60;i++)observeGroundMotion(m,2,30,0,0,1/60);
  expect(m.slip).toBeGreaterThan(.5);expect(m.speed).toBeLessThan(40);
  for(let i=0;i<120;i++)boundedGroundCommand(m,140,0,1/60);
  expect(m.previousCommand).toBeLessThan(100);
  for(let i=0;i<12;i++)observeGroundMotion(m,2,undefined,0,0,1/60);
  expect(boundedGroundCommand(m,140,1,1/60)).toEqual({speed:0,turn:0});
 });
 it("uses a separate deterministic sensor random stream",()=>{
  const a=createMotionMonitor(1),b=createMotionMonitor(1);
  expect(Array.from({length:50},()=>simulateGroundSpeed(a,40))).toEqual(Array.from({length:50},()=>simulateGroundSpeed(b,40)));
 });
 it("uses the same custom geometry for ranges and physical collision checks",()=>{
  const world=groundWorld("test",[[[150,100],[180,100],[180,150],[150,150]]]);
  expect(ray({x:100,y:125,a:0},0,world.segments).r).toBeCloseTo(50);
  expect(canMove({x:140,y:125,a:0},world)).toBe(false);
 });
 it("maintains finite robust state during low traction and full speed-sensor dropout",()=>{
  const sim=createCourtyardSimulation(901,1.2,true,undefined,.15,{robust:true,speedDropout:1});
  for(let i=0;i<180;i++)advanceCourtyardSimulation(sim);
  expect(sim.monitor?.observations).toBe(0);expect(sim.monitor?.previousCommand).toBe(0);
  expect(sim.recoveryTicks).toBe(0);expect(Math.abs(sim.angularVelocity)).toBeLessThan(.05);
  expect(Number.isFinite(sim.estimate.x)).toBe(true);
 });
});

it.each([.95,.35,.15])("completes the courtyard under friction %s without blocked steps",friction=>{
 const sim=createCourtyardSimulation(7101,1.2,true,undefined,friction,{robust:true});
 while(sim.steps<1500&&!courtyardRouteComplete(sim))advanceCourtyardSimulation(sim);
 expect(courtyardRouteComplete(sim)).toBe(true);
 expect(sim.blockedSteps).toBe(0);
},15000);
