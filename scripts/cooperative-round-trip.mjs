import {pairedForecasts} from "./paired-ground-forecast.mjs";
import {createRequire} from "node:module";
import {resolve} from "node:path";
import {readFileSync} from "node:fs";
import {inflateSync} from "node:zlib";
import {createHash} from "node:crypto";
const require=createRequire(import.meta.url);
const load=name=>require(resolve(process.argv[2],name+".js"));
const {CooperativeGroundLoop}=load("cooperativeGroundLoop");
const {createCourtyardSimulation,SCENE_SCALE}=load("portfolioSlam");
const {GROUND_SCENARIOS}=load("groundScenario");
const {selectHumanoidCorridor}=load("humanoidHandoff");
const {planHumanoidRoute}=load("humanoidRoute");
const {uncertaintyEllipse}=load("slamFusion");
const {predictGroundPedestrian,pedestrianAt}=load("groundPedestrian");
const capture=JSON.parse(readFileSync("docs/evidence/ground/accepted-aerial-prior-013297b.json"));
const bits=inflateSync(Buffer.from(capture.packed,"base64"),{maxOutputLength:2250});
const raster=Float32Array.from({length:18000},(_,i)=>bits[i>>3]&(1<<(i&7))?capture.nonzeroValue:0);
if(createHash("sha256").update(new Uint8Array(raster.buffer)).digest("hex")!==capture.sha256Float32LE)throw Error("Prior digest mismatch");
const rows=[];
for(const scenario of Object.values(GROUND_SCENARIOS))for(const prior of [undefined,raster])for(const batch of [2,15]){
 const sim=createCourtyardSimulation(scenario.seed,scenario.rangeSigmaUnits,true,prior,scenario.friction,{robust:true,pedestrianPolicy:"uncertainty-cv",recedingClearance:true});
 const loop=new CooperativeGroundLoop(sim),start={...sim.truth};
 const models=pairedForecasts(load("predictionStudy").forecastObserved),paired={};
 let eligible=0,available=0,ade=0,fde=0,covered=0;
 while(!loop.settled(sim)&&sim.steps<4260){
  for(let i=0;i<batch&&!loop.settled(sim);i++){
   loop.tick(sim);
   models.observe(sim.pedestrian.history.at(-1));
   if(sim.steps%15)continue;
   eligible++;
   const forecast=predictGroundPedestrian(sim.pedestrian,sim.time);
   if(!forecast)continue;
   available++;
   const comparison=models.predict(sim.time,forecast);
   // Evaluation only. Neither future actor positions nor plant pose enter control.
   for(let j=1;j<=8;j++){
    const p=forecast.points[j],q=pedestrianAt(sim.time+j/4,SCENE_SCALE);
    const error=Math.hypot(p.x-q.x,p.y-q.y);
    if(comparison)for(const [model,points] of Object.entries(comparison)){
     const stats=paired[model]??={samples:0,adeM:0,fdeM:0};
     const e=Math.hypot(points[j].x-q.x,points[j].y-q.y);
     stats.adeM+=e/8;
     if(j===8){stats.samples++;stats.fdeM+=e;}
    }
    ade+=error/8;
    if(j===8)fde+=error;
    covered+=Number(error<=forecast.radii[j]);
   }
  }
 }
 const e=loop.mission.evidence(sim.time,sim.odometry);
 const errorM=Math.hypot(sim.truth.x-start.x,sim.truth.y-start.y)*SCENE_SCALE;
 const uncertainty=uncertaintyEllipse(sim.filter).major*SCENE_SCALE;
 const verified=loop.settled(sim)&&e.returnOutcome==="returned"&&e.frontiersReached>0&&e.homeErrorUnits<3&&errorM<3*SCENE_SCALE&&!sim.blockedSteps&&!sim.pedestrian.conflictTicks;
 const plan=verified?planHumanoidRoute(sim.map,selectHumanoidCorridor(sim.map,sim.odometry,uncertainty)):undefined;
 for(const stats of Object.values(paired)){stats.adeM/=stats.samples;stats.fdeM/=stats.samples;}
 rows.push({paired,scenario:scenario.id,prior:!!prior,batch,steps:sim.steps,frontiers:e.frontiersReached,outcome:e.returnOutcome,travelM:sim.truthTravelMeters,errorM,verified,blocked:sim.blockedSteps,conflicts:sim.pedestrian.conflictTicks,minimumSeparationM:sim.pedestrian.minimumSeparationM,routeSteps:plan?.steps.length??0,eligible,available,adeM:available?ade/available:null,fdeM:available?fde/available:null,coverage:available?covered/(8*available):null});
}
console.log(JSON.stringify({priorDigest:capture.sha256Float32LE,rows},null,2));
if(rows.some(r=>!r.verified||!r.routeSteps))process.exitCode=1;
