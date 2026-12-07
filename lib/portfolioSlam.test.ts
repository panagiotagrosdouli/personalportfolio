import {describe,it,expect} from "vitest";
import {safeVelocity,occupancyProbability,angleResidual,mapToScene,route,createCourtyardSimulation,advanceCourtyardSimulation,courtyardRouteComplete,SLAM_DT,advancePose,wheelTravel,noisyScan,ray,scan,integrate,match,index,canMove,cameraFrame,NX,NY} from "./portfolioSlam";
describe("portfolio simulator",()=>{
 it("returns nearest wall intersection",()=>{const b=ray({x:100,y:100,a:Math.PI},0);expect(b.hit).toBe(true);expect(b.r).toBeCloseTo(60);});
 it("updates free space and occupied endpoints",()=>{const map=new Float32Array(NX*NY);integrate(map,{x:100,y:100,a:Math.PI},[{a:0,r:60,hit:true}]);expect(map[index(80,100)]).toBeLessThan(0);expect(map[index(40,100)]).toBeGreaterThan(0);});
 it("keeps the initial pose when matching an empty grid",()=>{const p={x:100,y:100,a:0};expect(match(new Float32Array(NX*NY),p,scan(p))).toEqual(p);});
 it("rejects collisions and computes camera pixel gradients",()=>{expect(canMove({x:40,y:100,a:0})).toBe(false);const f=cameraFrame({x:100,y:100,a:Math.PI});expect(f.rgb.length).toBe(160*80*4);expect(f.edges.length).toBe(f.rgb.length);expect(f.features).toBeGreaterThan(0);});
});

describe("differential motion and range noise",()=>{
 it("integrates straight and curved motion",()=>{expect(advancePose({x:0,y:0,a:0},10,0)).toEqual({x:10,y:0,a:0});const p=advancePose({x:0,y:0,a:0},Math.PI/2,Math.PI/2);expect(p.x).toBeCloseTo(1);expect(p.y).toBeCloseTo(1);});
 it("uses opposite wheel motion for a stationary turn",()=>{const w=wheelTravel(0,1,.17,.72);expect(w.left).toBeCloseTo(-w.right);expect(w.left).toBeGreaterThan(0);});
 it("keeps noisy ranges bounded and reproducible",()=>{const p={x:100,y:100,a:0};const a=noisyScan(p,()=>.5);expect(a).toEqual(noisyScan(p,()=>.5));expect(a.every(b=>b.r>=0&&b.r<=230)).toBe(true);expect(a.some((b,k)=>b.r!==scan(p)[k].r)).toBe(true);});
});

it("maps shared geometry to the centered scene frame",()=>{expect(mapToScene(450,250)).toEqual({x:0,z:0});expect(mapToScene(860,460).x).toBeCloseTo(4.92);expect(mapToScene(40,40).z).toBeCloseTo(-2.52);});

describe("range-based braking and probability",()=>{
 it("stops for close frontal returns and ignores returns behind forward motion",()=>{expect(safeVelocity([{a:0,r:25,hit:true}],100)).toBe(0);expect(safeVelocity([{a:Math.PI,r:25,hit:true}],100)).toBe(100);});
 it("limits reverse motion and preserves clear paths",()=>{expect(safeVelocity([{a:Math.PI,r:25,hit:true}],-100)).toBe(0);expect(safeVelocity([],100)).toBe(100);});
 it("maps log odds to probabilities and wraps heading error",()=>{expect(occupancyProbability(0)).toBe(.5);expect(occupancyProbability(4)).toBeGreaterThan(.98);expect(angleResidual(-Math.PI+.1,Math.PI-.1)).toBeCloseTo(.2);});
});

it("keeps the planned courtyard loop clear of modeled obstacles",()=>{for(let k=1;k<route.length;k++){const a=route[k-1],b=route[k];for(let j=0;j<=20;j++){const u=j/20;expect(canMove({x:a.x+(b.x-a.x)*u,y:a.y+(b.y-a.y)*u,a:0})).toBe(true);}}});

describe("complete autonomous courtyard simulation",()=>{
 it("completes every waypoint without collisions using five independent noise seeds",()=>{
  for(const seed of [1,42,2026,9999,123456]){
   const sim=createCourtyardSimulation(seed);
   for(let n=0;n<Math.ceil(25/SLAM_DT)&&!courtyardRouteComplete(sim);n++)advanceCourtyardSimulation(sim);
   expect(courtyardRouteComplete(sim),`seed ${seed}`).toBe(true);
   expect(sim.blockedSteps).toBe(0);
   expect(Math.sqrt(sim.squaredError/sim.scans)).toBeLessThan(20);
   expect(Math.hypot(sim.truth.x-route[0].x,sim.truth.y-route[0].y)).toBeLessThan(35);
  }
 });
});
