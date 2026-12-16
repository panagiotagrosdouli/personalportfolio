import {describe,expect,it} from "vitest";
import {CampusMetricWorld,perimeterCheckpoints,campusWorldFromGeoJSON} from "../lib/campusMetricWorld";
import {CampusScaleMission,campusFlightPlan,campusFrontierLimit,observedSegment} from "../lib/campusScaleMission";
import {MetricOccupancy} from "../lib/metricOccupancy";
import {evaluateCampusCoverage} from "../lib/campusCoverage";
const world=()=>new CampusMetricWorld([{x:-20,z:-30},{x:20,z:-30},{x:20,z:30},{x:-20,z:30}]);
describe("shared campus exterior engine",()=>{
 it("uses the same outline for facade, roof and ground rays and collisions",()=>{
  const w=world();
  expect(w.ray({x:30,y:2,z:0},{x:-1,y:0,z:0},30)).toMatchObject({range:10,surface:"facade",point:{x:20,y:2,z:0}});
  expect(w.ray({x:0,y:15,z:0},{x:0,y:-1,z:0},30)).toMatchObject({range:6,surface:"roof"});
  expect(w.ray({x:30,y:15,z:0},{x:0,y:-1,z:0},30)).toMatchObject({range:15,surface:"ground"});
  expect(w.groundClear({x:0,z:0},.4)).toBe(false);expect(w.flightClear({x:0,y:15,z:0})).toBe(true);
  expect(w.flightClear({x:0,y:5,z:0})).toBe(false);
 });
 it("rejects wrong or unclosed footprint data",()=>{
  expect(()=>campusWorldFromGeoJSON({})).toThrow();
  expect(()=>campusWorldFromGeoJSON({properties:{osm_way:468190902},geometry:{type:"Polygon",coordinates:[[[24.914,41.139],[24.915,41.139],[24.915,41.14],[24.914,41.14]]]}})).toThrow();
 });
 it("plans a closed full bounding perimeter and roof pass",()=>{
  const w=world(),p=perimeterCheckpoints(w.bounds);
  expect(p.length).toBeGreaterThan(60);expect(p.at(-1)).toEqual(p[0]);expect(p.every(q=>w.groundClear(q,.5))).toBe(true);
  const route=campusFlightPlan(w);
  expect(route.at(-1)).toEqual(route[0]);expect(route.some(q=>q.y===15)).toBe(true);expect(route.every(q=>w.flightClear(q))).toBe(true);
 });
 it("never authorizes unknown ground cells from a public outline",()=>{
  const grid=new MetricOccupancy(.25);
  expect(observedSegment(grid,{x:1,z:1},{x:2,z:1},.3)).toBe(false);
  const raster=new Float32Array(20*20).fill(-1);expect(grid.replaceRaster(raster,20,20,1)).toBe(true);
  expect(observedSegment(grid,{x:1,z:1},{x:2,z:1},.3)).toBe(true);
 });
 it("keeps disk clearance opt-in, covers continuous swept cells and includes collision radius",()=>{
  const a=new CampusScaleMission(world(),"ground",12),b=new CampusScaleMission(world(),"ground",12,"nominalCellDisk");
  expect(a.map.clearanceGeometry).toBe("square");expect(b.map.clearanceGeometry).toBe("cell-disk");expect(b.groundFootprintM).toBeGreaterThanOrEqual(.38);
  const grid=new MetricOccupancy(.25,{x:0,z:0},4096,"cell-disk"),w=40,h=40,data=new Float32Array(w*h).fill(-1);
  expect(grid.replaceRaster(data,w,h,1)).toBe(true);
  expect(observedSegment(grid,{x:2.125,z:2.125},{x:7.125,z:7.125},.38)).toBe(true);
  data[20*w+21]=0;expect(grid.replaceRaster(data,w,h,2)).toBe(true);
  expect(observedSegment(grid,{x:2.125,z:2.125},{x:7.125,z:7.125},.38)).toBe(false);
  expect(observedSegment(grid,{x:7.125,z:7.125},{x:2.125,z:2.125},.38)).toBe(false);
 });
 it("runs real deterministic ground scans without marking the interior as free",()=>{
  const a=new CampusScaleMission(world(),"ground",12),b=new CampusScaleMission(world(),"ground",12);
  for(let i=0;i<120;i++){a.step();b.step();}
  expect(a.summary()).toEqual(b.summary());expect(a.groundScans).toBeGreaterThan(0);
  expect(a.summary().groundFreeCells).toBeGreaterThan(0);const c=a.map.cell({x:0,z:0})!;expect(a.map.state(c.i,c.j)).toBe("unknown");
  expect(a.routePlan).toBeUndefined();expect(a.aerialVerified).toBe(false);
 });
 it("does not confuse a planned route or aerial geometry with observed coverage",()=>{
  const m=new CampusScaleMission(world(),"ground",12),c=evaluateCampusCoverage(m);
  expect(c.reachableGroundSamples).toBeGreaterThan(0);expect(c.reachableObservedFraction).toBe(0);expect(c.facadeFraction).toBe(0);expect(c.roofFraction).toBe(0);expect(m.summary().humanoidMaxFootErrorM).toBeNull();
 });
 it("uses a deterministic independently simulated actor scenario",()=>{
  const a=new CampusScaleMission(world(),"ground",14,"crossing"),b=new CampusScaleMission(world(),"ground",14,"crossing");
  expect(a.actorPosition()).toEqual(b.actorPosition());expect(a.actorPosition(3)).not.toEqual(a.actorPosition(0));
  expect(new CampusScaleMission(world(),"ground",14).actorPosition()).toBeUndefined();
  for(let i=0;i<60;i++){a.step();b.step();}expect(a.summary()).toEqual(b.summary());
 });
 it("keeps the GNSS-denied extra-speed ablation deterministic and never injects a position fix",()=>{
  const a=new CampusScaleMission(world(),"ground",6108,"gnssDeniedSpeed"),b=new CampusScaleMission(world(),"ground",6108,"gnssDeniedSpeed"),base=new CampusScaleMission(world(),"ground",6108,"gnssDenied");
  for(let i=0;i<120;i++){a.step();b.step();base.step();}
  expect(a.summary()).toEqual(b.summary());expect(a.groundFixes).toBe(0);expect(base.groundFixes).toBe(0);
  expect(a.groundSpeedObservationCount).toBeGreaterThan(0);expect(base.groundSpeedObservationCount).toBe(0);
  expect(a.summary().groundNeesSamples).toBeGreaterThan(0);expect(a.summary().groundFixAttempts).toBe(0);expect(a.summary().groundFixRejected).toBe(0);
 });
 it("isolates independent heading fusion in the GNSS-denied paired experiment",()=>{
  const a=new CampusScaleMission(world(),"ground",6108,"gnssDeniedSpeedHeading"),b=new CampusScaleMission(world(),"ground",6108,"gnssDeniedSpeedHeading"),base=new CampusScaleMission(world(),"ground",6108,"gnssDeniedSpeed");
  for(let i=0;i<240;i++){a.step();b.step();base.step();}
  expect(a.summary()).toEqual(b.summary());expect(a.summary().groundFixAttempts).toBe(0);
  expect(a.groundHeadingAccepted).toBeGreaterThan(0);expect(a.groundSpeedObservationCount).toBeGreaterThan(0);
  expect(base.groundHeadingAccepted).toBe(0);expect(base.groundHeadingFusion).toBe(false);
 });
 it("separates observed coverage from incorrect free or occupied labels",()=>{
  const m=new CampusScaleMission(world(),"ground",12),g=m.map;
  // Artificially inject one false free cell inside the shell and one
  // correctly free cell outside it, using evaluation lattice centers.
  const inside=g.cell({x:.5,z:.5})!,outside=g.cell({x:25.5,z:.5})!;
  const width=outside.i-inside.i+1,raster=new Float32Array(width);raster[0]=-1;raster[width-1]=-1;
  expect(g.replaceRaster(raster,width,1,1,inside)).toBe(true);
  const c=evaluateCampusCoverage(m);
  expect(c.falseFreeSamples).toBe(1);expect(c.trueFreeSamples).toBe(1);
  expect(c.freeLabelPrecision).toBe(.5);expect(c.labeledGroundAccuracy).toBe(.5);
 });
 it("declares perimeter and limited-frontier scopes independently without altering sensor or clearance configuration",()=>{
  const base=new CampusScaleMission(world(),"ground",6107),perimeter=new CampusScaleMission(world(),"ground",6107,"nominalPerimeter"),limited=new CampusScaleMission(world(),"ground",6107,"nominalLimitedFrontiers");
  expect(campusFrontierLimit("nominal")).toBe(40);expect(campusFrontierLimit("nominalSorties")).toBe(36);
  const sorties=new CampusScaleMission(world(),"ground",6107,"nominalSorties");expect(sorties.summary().sortieMode).toBe(true);expect(sorties.summary().sortieReturns).toEqual([]);expect(sorties.scenario).toEqual(base.scenario);
  expect(perimeter.summary().explorationGoalLimit).toBe(0);
  expect(limited.summary().explorationGoalLimit).toBe(12);
  expect(perimeter.summary().perimeterObservedRevision).toBeNull();
  expect(perimeter.scenario).toEqual(base.scenario);expect(limited.scenario).toEqual(base.scenario);
  expect(perimeter.map.clearanceGeometry).toBe(base.map.clearanceGeometry);
  for(let i=0;i<120;i++){base.step();perimeter.step();limited.step();}
  expect(perimeter.groundEstimate).toEqual(base.groundEstimate);expect(limited.groundEstimate).toEqual(base.groundEstimate);
  expect(perimeter.groundReturned).toBe(false);expect(perimeter.explorationGoals).toBe(0);
 });
 it("starts the cooperative robots in distinct positions and retains the simulated clock",()=>{
  const m=new CampusScaleMission(world());
  expect(m.stage).toBe("uav");expect(m.groundHome).not.toEqual(m.humanoidHome);expect(m.drone.position.z).not.toBe(m.groundHome.z);
  for(let i=0;i<60;i++)m.step();
  expect(m.seconds).toBe(1);expect(m.aerialVerified).toBe(false);expect(m.routePlan).toBeUndefined();
 });
});
