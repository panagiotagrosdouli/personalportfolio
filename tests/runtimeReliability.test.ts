import {describe,it,expect} from "vitest";
import * as THREE from "three";
import {trackImageTranslation,flowVelocity} from "../lib/aerialOpticalFlow";
import {createAerialEstimator,advanceAerialEstimator} from "../lib/aerialLocalization";
import {createGroundDrive,stepGroundDrive,createCourtyardSimulation,advanceCourtyardSimulation,safeVelocity,NX,NY} from "../lib/portfolioSlam";
import {planKnownPath,planFrontier} from "../lib/slamNavigation";
import {clearView} from "../lib/slamCamera";

describe("runtime input and sensor failure boundaries",()=>{
 it("rejects impossible optical-flow predictions before entering search loops",()=>{
  const frame={width:32,height:32,pixels:new Uint8Array(1024)};
  for(const n of [Infinity,-Infinity,NaN,Number.MAX_VALUE])expect(trackImageTranslation(frame,frame,n,0)).toBeUndefined();
  expect(flowVelocity({dx:NaN,dy:1,tracks:5,spread:0},5,50,.25)).toBeUndefined();
 });
 it("does not poison the aerial estimator on invalid timing or inertial measurements",()=>{
  const state=createAerialEstimator({position:{x:0,y:2,z:0},velocity:{x:0,y:0,z:0},roll:0,pitch:0,yaw:0});
  const initial=JSON.stringify(state);
  const imu={specificForce:{x:0,y:9.81,z:0},gyro:{roll:0,pitch:0,yaw:0}};
  advanceAerialEstimator(state,imu,NaN);
  advanceAerialEstimator(state,{...imu,gyro:{roll:NaN,pitch:0,yaw:0}},.1);
  expect(JSON.stringify(state)).toBe(initial);
  advanceAerialEstimator(state,{...imu,gnss:{x:Infinity,y:0,z:0},barometer:NaN,attitude:{roll:NaN,pitch:0,yaw:0}},.1);
  expect(state.samples).toBe(1);expect(state.gnssUpdates).toBe(0);expect(state.barometerUpdates).toBe(0);
  expect(state.position.y).toBeCloseTo(2);
 });
 it("treats missing or invalid range data as unknown rather than free",()=>{
  expect(safeVelocity([],100)).toBe(0);
  expect(safeVelocity([{a:NaN,r:10,hit:true}],100)).toBe(0);
  expect(safeVelocity([{a:0,r:NaN,hit:true}],100)).toBe(0);
  const drive=createGroundDrive(),m=stepGroundDrive(drive,NaN,Infinity,1/60);
  expect(m.linear).toBe(0);expect(m.angular).toBe(0);
  const sim=createCourtyardSimulation();advanceCourtyardSimulation(sim,{speed:NaN,turn:Infinity});
  expect([sim.truth.x,sim.truth.y,sim.truth.a].every(Number.isFinite)).toBe(true);
 });
 it("rejects malformed or unknown occupancy input",()=>{
  const from={x:100,y:100},to={x:200,y:200};
  expect(planKnownPath(new Float32Array(2),from,to)).toEqual([]);
  expect(planFrontier(new Float32Array(2),from)).toBeUndefined();
  const map=new Float32Array(NX*NY).fill(NaN);
  expect(planKnownPath(map,from,to)).toEqual([]);
  expect(planFrontier(map,from)).toBeUndefined();
 });
 it("rejects invalid camera segments without sampling indefinitely",()=>{
  expect(clearView(new THREE.Vector3(Infinity,0,0),new THREE.Vector3(),()=>true)).toBe(false);
  expect(clearView(new THREE.Vector3(1e20,0,0),new THREE.Vector3(),()=>true)).toBe(false);
 });
});
