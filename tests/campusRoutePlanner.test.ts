import {describe,it,expect} from "vitest";
import {MetricOccupancy} from "../lib/metricOccupancy";
import {chooseCampusFrontier,findKnownCampusRoute,findCampusDockRoute,estimateFrontierGain,planHomeObservation,planKnownCampusRoute} from "../lib/campusRoutePlanner";
import {planCampusGait} from "../lib/campusGaitPlanner";
import {CampusScanReferences} from "../lib/campusScanMatching";
import {campusPlanningRadius} from "../lib/campusStoppingEnvelope";
const bounds={west:0,east:20,north:0,south:20};
function observedRoom(){const g=new MetricOccupancy(.25),w=40,h=40;const cells=new Float32Array(w*h).fill(-1);for(let z=0;z<h;z++)for(let x=0;x<w;x++)if(x===0||z===0||z===h-1)cells[z*w+x]=1;g.replaceRaster(cells,w,h,1);return g;}
describe("return-aware campus planning",()=>{
 it("selects only a measured-free frontier with sufficient return reserve",()=>{
  const g=observedRoom(),home={x:1.125,z:5.125},p={x:3.125,z:5.125};
  const r=chooseCampusFrontier(g,p,home,.25,bounds,30);
  expect(r.kind).toBe("explore");
  if(r.kind==="explore"){expect(r.returnReserveM).toBeGreaterThan(2);expect(r.path.every(q=>g.clear(g.cell(q)!, .25))).toBe(true);}
  expect(chooseCampusFrontier(g,p,home,.25,bounds,1).kind).toBe("hold");
 });
 it("finds a distant return on a large known map without exhausting a breadth-first budget",()=>{
  const g=new MetricOccupancy(.25),w=600,h=400;
  expect(g.replaceRaster(new Float32Array(w*h).fill(-1),w,h,1)).toBe(true);
  const a={x:2.125,z:50.125},b={x:142.125,z:50.125},region={west:0,east:150,north:0,south:100};
  const r=findKnownCampusRoute(g,a,b,.5,region,150,2000);
  expect(r.kind).toBe("route");if(r.kind==="route"){expect(r.distanceM).toBeCloseTo(140);expect(r.expanded).toBeLessThan(600);expect(r.path.every(q=>g.clear(g.cell(q)!, .5))).toBe(true);}
  const bounded=findKnownCampusRoute(g,a,b,.5,region,150,100);
  expect(bounded).toMatchObject({kind:"unavailable",reason:"search-limit"});
  expect(findKnownCampusRoute(g,a,b,.5,region,50,2000)).toMatchObject({kind:"unavailable",reason:"distance-limit"});
 });
 it("approaches a blocked home only from a separately measured-free observation position",()=>{
  const g=new MetricOccupancy(.25),w=80,h=80,values=new Float32Array(w*h).fill(-1);
  // A persistent occupied endpoint must not be overridden by return logic.
  const home={x:10.125,z:10.125},start={x:2.125,z:10.125},cell=g.cell(home)!;
  values[cell.j*w+cell.i]=1;expect(g.replaceRaster(values,w,h,1)).toBe(true);
  expect(findKnownCampusRoute(g,start,home,.5,bounds,50,10000)).toMatchObject({kind:"unavailable",reason:"endpoint-not-clear"});
  const observation=planHomeObservation(g,start,home,.5,bounds,50);
  expect(observation).toBeDefined();if(observation){
   expect(observation.goal).not.toEqual(home);expect(observation.path.every(p=>g.clear(g.cell(p)!, .5))).toBe(true);
   expect(g.state(cell.i,cell.j)).toBe("occupied");
  }
  expect(planHomeObservation(new MetricOccupancy(.25),start,home,.5,bounds,50)).toBeUndefined();
 });
 it("selects only a measured-free alternate dock within the existing home radius",()=>{
  const g=new MetricOccupancy(.25),w=80,h=80,values=new Float32Array(w*h).fill(-1);
  const home={x:10.125,z:10.125},start={x:6.125,z:10.125},c=g.cell(home)!;
  // Unknown cell on one edge of nominal footprint, not at the nominal point.
  values[c.j*w+c.i+2]=0;expect(g.replaceRaster(values,w,h,1)).toBe(true);
  expect(findKnownCampusRoute(g,start,home,.5,bounds,30,10000).kind).toBe("unavailable");
  const dock=findCampusDockRoute(g,start,home,.5,bounds,30,10000);
  expect(dock.kind).toBe("route");
  if(dock.kind==="route"){
   expect(dock.alternative).toBe(true);expect(dock.nominalClear).toBe(false);expect(dock.startClear).toBe(true);
   expect(Math.hypot(dock.goal.x-home.x,dock.goal.z-home.z)).toBeLessThanOrEqual(.30);
   expect(dock.path.every(p=>g.clear(g.cell(p)!, .5))).toBe(true);
  }
  values[c.j*w+c.i]=1;expect(g.replaceRaster(values,w,h,2)).toBe(true);
  expect(findCampusDockRoute(g,start,home,.5,bounds,30,10000).kind).toBe("unavailable");
  expect(findCampusDockRoute(g,home,start,.5,bounds,30,10000)).toMatchObject({kind:"unavailable",startClear:false});
 });
 it("does not award range gain beyond an observed occupied enclosure or the geofence",()=>{
  const g=new MetricOccupancy(.25),w=40,h=40,values=new Float32Array(w*h).fill(-1);
  // A completely closed ring of occupied cells around the sensor.
  for(let i=15;i<=25;i++){values[15*w+i]=1;values[25*w+i]=1;values[i*w+15]=1;values[i*w+25]=1;}
  for(let j=0;j<h;j++)for(let i=0;i<w;i++)if(i<15||i>25||j<15||j>25)values[j*w+i]=0;
  expect(g.replaceRaster(values,w,h,1)).toBe(true);
  expect(estimateFrontierGain(g,{x:5.125,z:5.125},bounds)).toBe(0);
  values[20*w+25]=0;expect(g.replaceRaster(values,w,h,2)).toBe(true);
  expect(estimateFrontierGain(g,{x:5.125,z:5.125},bounds)).toBeGreaterThan(0);
  expect(estimateFrontierGain(g,{x:5.125,z:5.125},{west:4.5,east:5.5,north:4.5,south:5.5})).toBe(0);
 });
 it("rejects a corridor that fits the body but not the crawl stopping envelope",()=>{
  const g=new MetricOccupancy(.25),w=80,h=80,values=new Float32Array(w*h);
  // A five-cell-wide, measured-free passage can fit a 2-cell square
  // inflation but not the 3-cell crawl envelope.
  for(let j=38;j<=42;j++)for(let i=0;i<w;i++)values[j*w+i]=-1;
  expect(g.replaceRaster(values,w,h,1)).toBe(true);
  const start={x:2.125,z:10.125},goal={x:17.125,z:10.125};
  expect(findKnownCampusRoute(g,start,goal,.4,bounds,30,10000).kind).toBe("route");
  expect(findKnownCampusRoute(g,start,goal,campusPlanningRadius(.4),bounds,30,10000)).toMatchObject({kind:"unavailable",reason:"endpoint-not-clear"});
 });
 it("does not mistake unreachable or unknown space for a route",()=>{
  const g=observedRoom(),p={x:3.125,z:5.125};
  expect(planKnownCampusRoute(g,p,{x:11,z:5},.25,bounds)).toBeUndefined();
  expect(planKnownCampusRoute(g,p,{x:6.125,z:5.125},.25,bounds)?.distanceM).toBeGreaterThan(2.9);
  expect(chooseCampusFrontier(g,p,{x:11,z:5},.25,bounds,30).kind).toBe("hold");
 });
 it("respects geofence and explicitly ends when there is no eligible frontier",()=>{
  const g=observedRoom(),p={x:3.125,z:5.125};
  const r=chooseCampusFrontier(g,p,p,.25,{west:1,east:8,north:1,south:8},30);
  expect(r.kind).toBe("return");
 });
 it("builds a longer gait reference only from a known corridor",()=>{
  const g=new MetricOccupancy(.25),values=new Float32Array(64*20).fill(-1);g.replaceRaster(values,64,20,1);
  const plan=planCampusGait(g,{x:1.5,z:2.5},[],.03);
  expect(plan?.distanceM).toBeGreaterThan(2.16);expect(plan?.distanceM).toBeLessThanOrEqual(10.8+1e-8);
  expect(planCampusGait(new MetricOccupancy(.25),{x:1.5,z:2.5},[],.03)).toBeUndefined();
 });
 it("retains detached spatial scan references and rejects absent match evidence",()=>{
  const r=new CampusScanReferences(),frame={scan:1,pose:{x:0,y:0,a:0},beams:Array.from({length:20},(_,i)=>({a:i*.1,r:50,hit:false}))};
  r.add(frame);expect(r.count).toBe(1);frame.pose.x=9999;
  expect(r.match({x:0,y:0,a:0},[],100)).toBeUndefined();
  r.add({...frame,scan:2,beams:[]});expect(r.count).toBe(1);
 });
});
