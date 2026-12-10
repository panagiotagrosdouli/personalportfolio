import {describe,it,expect} from "vitest";
import {DOWNWARD_SENSOR_VERTICAL_FOV_DEG,focalPixelsFromVerticalFov} from "../lib/aerialCameraGeometry";
import {trackImageTranslation,flowVelocity,predictedImageShift,type GrayFrame} from "../lib/aerialOpticalFlow";
import {createAerialEstimator,createAerialSensors,createAerialLagHistory,advanceAerialEstimator,advanceAerialLagHistory,sampleAerialSensors,fuseAerialIntervalVelocity,createAerialEvaluation,recordAerialEvaluation,summarizeAerialEvaluation} from "../lib/aerialLocalization";

/** Controlled, genuinely image-derived synthetic planar translation.
 * Simulator truth moves the textured image and generates noisy sensors but
 * is never supplied as a measurement to either estimator. This is NOT a
 * rendered campus or a claim of hardware/field validation. */
function texturedScene(seed:number){
 const width=128,height=96,base=new Uint8Array(width*height);
 let state=seed>>>0;
 for(let i=0;i<base.length;i++){state=(Math.imul(state,1664525)+1013904223)>>>0;base[i]=state>>>24;}
 return (shift:number):GrayFrame=>{
  const pixels=new Uint8Array(base.length),offset=Math.round(shift);
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
   const source=x+offset;
   if(source>=0&&source<width)pixels[y*width+x]=base[y*width+source];
  }
  return {width,height,pixels};
 };
}

describe("paired image-derived velocity against identical noisy sensor baseline",()=>{
 for(const scenario of [{seed:17,speed:.8},{seed:42,speed:1.1},{seed:2026,speed:1.4}]){
  it(`retains accepted measured tracks and reports RMSE, seed ${scenario.seed} velocity ${scenario.speed} m/s`,()=>{
   const height=5,f=focalPixelsFromVerticalFov(96,DOWNWARD_SENSOR_VERTICAL_FOV_DEG),dt=.1;
   const truth={position:{x:0,y:height,z:0},velocity:{x:scenario.speed,y:0,z:0},roll:0,pitch:0,yaw:0};
   const sensors=createAerialSensors(truth,scenario.seed),baseline=createAerialEstimator(truth),fused=createAerialEstimator(truth);
   const history=createAerialLagHistory(fused,0),evaluation=createAerialEvaluation(),render=texturedScene(scenario.seed);
   let previousFrame=render(0),previousPose={...fused.position},accepted=0,matched=0;
   for(let i=1;i<=30;i++){
    const t=i*dt;truth.position.x=scenario.speed*t;
    const measurement=sampleAerialSensors(sensors,truth,dt);
    advanceAerialEstimator(baseline,measurement,dt);
    advanceAerialLagHistory(history,fused,measurement,dt,t);
    if(i%5===0){
     const current=render(truth.position.x*f/height),prediction=predictedImageShift(previousPose,fused.position,f);
     const flow=trackImageTranslation(previousFrame,current,prediction?.x??0,prediction?.y??0,true);
     if(flow){
      matched++;
      const observed=flowVelocity(flow,(previousPose.y+fused.position.y)/2,f,.5);
      if(observed&&fuseAerialIntervalVelocity(history,fused,observed,.16,t-.5,t)==="accepted")accepted++;
     }
     previousFrame=current;previousPose={...fused.position};
    }
    recordAerialEvaluation(evaluation,baseline,fused,truth,dt);
   }
   const result=summarizeAerialEvaluation(evaluation);
   console.info(JSON.stringify({kind:"controlled-image-derived-fusion",scenario,matched,accepted,result}));
   expect(matched).toBeGreaterThan(0);
   expect(accepted).toBeGreaterThan(0);
   expect(Number.isFinite(result.baselinePositionRmseM)).toBe(true);
   expect(Number.isFinite(result.fusedPositionRmseM)).toBe(true);
  });
 }
});
