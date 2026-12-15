import {describe,it,expect} from "vitest";
import {scenarioGnssAvailable,scenarioWind,type AerialScenario} from "../lib/aerialScenario";
import {createAerialSensors,sampleAerialSensors,createAerialEstimator,advanceAerialEstimator} from "../lib/aerialLocalization";
import {campusWind,createQuadrotorDynamicsState,stepQuadrotorDynamics} from "../lib/dronePhysics";

describe("repeatable aerial experiments",()=>{
 const position={x:0,y:5,z:0};
 it("uses simulated time for outage onset and recovery",()=>{
  const s:AerialScenario={id:"gnss-outage",startedAt:10};
  expect(scenarioGnssAvailable(s,11.99)).toBe(true);
  expect(scenarioGnssAvailable(s,12)).toBe(false);
  expect(scenarioGnssAvailable(s,23.99)).toBe(false);
  expect(scenarioGnssAvailable(s,24)).toBe(true);
  expect(scenarioGnssAvailable({...s,id:"nominal"},15)).toBe(true);
 });
 it("withholds GNSS fixes without perturbing the other seeded sensor streams",()=>{
  const truth={position,velocity:{x:0,y:0,z:0},roll:0,pitch:0,yaw:0};
  const a=createAerialSensors(truth),b=createAerialSensors(truth);
  const ea=createAerialEstimator(truth),eb=createAerialEstimator(truth);
  const s:AerialScenario={id:"gnss-outage",startedAt:0};
  let missing=0;
  for(let i=1;i<=16*60;i++){
   const t=i/60,ma=sampleAerialSensors(a,truth,1/60),mb=sampleAerialSensors(b,truth,1/60,scenarioGnssAvailable(s,t));
   expect(mb.specificForce).toEqual(ma.specificForce);
   expect(mb.gyro).toEqual(ma.gyro);
   expect(mb.barometer).toEqual(ma.barometer);
   if(ma.gnss&&!mb.gnss)missing++;
   advanceAerialEstimator(ea,ma,1/60);advanceAerialEstimator(eb,mb,1/60);
   if(i===13*60)expect(eb.covariance[0][0]).toBeGreaterThan(ea.covariance[0][0]);
  }
  expect(missing).toBeGreaterThan(50);
  expect(ea.gnssUpdates-eb.gnssUpdates).toBe(missing);
  expect(eb.barometerUpdates).toBe(ea.barometerUpdates);
 });
 it("changes actual wind forcing while retaining repeatability and nominal behavior",()=>{
  const s:AerialScenario={id:"combined",startedAt:0};
  expect(scenarioWind({...s,id:"nominal"},position,3)).toEqual(campusWind(position,3));
  expect(scenarioWind(s,position,3)).not.toEqual(campusWind(position,3));
  const run=(scenario:AerialScenario)=>{
   const body=createQuadrotorDynamicsState(position);
   for(let i=0;i<240;i++)stepQuadrotorDynamics(body,{forward:0,right:0,climb:0,yaw:0,environment:{wind:scenarioWind(scenario,body.position,body.simulationTime),groundHeight:.18}},1/60);
   return body;
  };
  expect(run(s).position).toEqual(run(s).position);
  expect(run(s).position).not.toEqual(run({...s,id:"nominal"}).position);
 });
});
