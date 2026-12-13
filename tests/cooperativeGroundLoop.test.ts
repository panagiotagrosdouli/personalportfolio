import {describe,expect,it} from "vitest";
import {CooperativeGroundLoop} from "../lib/cooperativeGroundLoop";
import {createCourtyardSimulation,SCENE_SCALE} from "../lib/portfolioSlam";
import {smoothRegistrationScan} from "../lib/slamRegistration";
import {selectHumanoidCorridor} from "../lib/humanoidHandoff";
import {planHumanoidRoute} from "../lib/humanoidRoute";
import {uncertaintyEllipse} from "../lib/slamFusion";

describe("cooperative ground control",()=>{
 it("returns after exploring with the measured pedestrian and produces a swept route",()=>{
  const sim=createCourtyardSimulation(2026,1.2,true,undefined,undefined,{robust:true,pedestrianPolicy:"uncertainty-cv",recedingClearance:true});
  const loop=new CooperativeGroundLoop(sim),initial={...sim.truth};
  while(!loop.settled(sim)&&sim.steps<4260)loop.tick(sim);
  const evidence=loop.mission.evidence(sim.time,sim.odometry);
  expect(loop.settled(sim)).toBe(true);
  expect(evidence.returnOutcome).toBe("returned");
  expect(evidence.frontiersReached).toBeGreaterThan(0);
  expect(sim.truthTravelMeters).toBeGreaterThan(1);
  expect(sim.blockedSteps).toBe(0);
  expect(sim.pedestrian?.conflictTicks).toBe(0);
  expect(sim.pedestrian?.observations).toBeGreaterThan(0);
  expect(Math.hypot(initial.x-sim.truth.x,initial.y-sim.truth.y)).toBeLessThan(3);
  const corridor=selectHumanoidCorridor(sim.map,sim.odometry,uncertaintyEllipse(sim.filter).major*SCENE_SCALE);
  expect(planHumanoidRoute(sim.map,corridor)?.steps.length).toBeGreaterThan(0);
 },30000);
 it("preserves constant ranges and never interpolates through a missing beam",()=>{
  const scan=Array.from({length:20},(_,i)=>({a:i*Math.PI/10,r:50,hit:true}));
  expect(smoothRegistrationScan(scan,4)).toEqual(scan);
  scan[2].hit=false;scan[0].r=54;
  const filtered=smoothRegistrationScan(scan,4);
  expect(filtered[0]).toBe(scan[0]);
  expect(filtered[2].hit).toBe(false);
  expect(scan[0].r).toBe(54);
 });
});
