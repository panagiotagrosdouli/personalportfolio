import {describe,expect,it} from "vitest";
import {MetricOccupancy,planMetricFrontier} from "../lib/metricOccupancy";
import {createCampusGroundLayer} from "../lib/campusGroundLayer";
import {createCampusEvidence,NX,NY,CELL,SCENE_SCALE} from "../lib/portfolioSlam";
describe("sparse metric occupancy",()=>{
 it("allocates only observed tiles at campus-scale coordinates, including negatives",()=>{
  const grid=new MetricOccupancy(.25);
  expect(grid.integrateScan({x:-70,z:-60},[{end:{x:-68,z:-60},hit:true}],1)).toBe(true);
  expect(grid.integrateScan({x:70,z:60},[{end:{x:72,z:60},hit:true}],2)).toBe(true);
  for(const p of [{x:-68,z:-60},{x:72,z:60}]){const c=grid.cell(p)!;expect(grid.state(c.i,c.j)).toBe("occupied");}
  expect(grid.state(0,0)).toBe("unknown");expect(grid.tileCount).toBeLessThan(8);
 });
 it("updates each cell only once and gives hits precedence over crossing free rays",()=>{
  const grid=new MetricOccupancy(.25),origin={x:.125,z:.125};
  expect(grid.integrateScan(origin,[{end:{x:1.125,z:.125},hit:true},{end:{x:2.125,z:.125},hit:false}],1)).toBe(true);
  expect(grid.value(4,0)).toBeCloseTo(.85);expect(grid.value(0,0)).toBeCloseTo(-.35);
  expect(grid.state(9,0)).toBe("unknown");
 });
 it("rejects malformed, stale or capacity-exceeding scans atomically",()=>{
  const grid=new MetricOccupancy(.25,{x:0,z:0},1);
  expect(grid.integrateScan({x:.125,z:.125},[{end:{x:1,z:.125},hit:true}],1)).toBe(true);
  const old=Array.from(grid.observed());
  expect(grid.integrateScan({x:.125,z:.125},[{end:{x:NaN,z:0},hit:true}],2)).toBe(false);
  expect(grid.integrateScan({x:0,z:0},[{end:{x:20,z:0},hit:true}],2)).toBe(false);
  expect(grid.integrateScan({x:0,z:0},[{end:{x:2,z:0},hit:true}],1)).toBe(false);
  expect(grid.revision).toBe(1);expect(Array.from(grid.observed())).toEqual(old);
 });
 it("replaces a corrected raster without accumulating duplicated posterior evidence",()=>{
  const grid=new MetricOccupancy(.25);
  expect(grid.replaceRaster(Float32Array.from([-1,-.18,1,0]),2,2,1)).toBe(true);
  expect(grid.state(1,0)).toBe("unknown");
  expect(grid.replaceRaster(Float32Array.from([0,-1,0,1]),2,2,2)).toBe(true);
  expect(grid.state(0,0)).toBe("unknown");expect(grid.state(1,0)).toBe("free");
  expect(grid.state(1,1)).toBe("occupied");
  expect(grid.replaceRaster(Float32Array.from([NaN,0,0,0]),2,2,3)).toBe(false);expect(grid.revision).toBe(2);
 });
 it("finds a reachable frontier across a 100 m corridor without entering unknown space",()=>{
  const grid=new MetricOccupancy(.25),width=400,height=5;
  const raster=new Float32Array(width*height).fill(-1);
  for(let i=0;i<width;i++){raster[i]=1;raster[(height-1)*width+i]=1;}
  for(let j=0;j<height;j++)raster[j*width]=1;
  expect(grid.replaceRaster(raster,width,height,1)).toBe(true);
  const start={x:1.125,z:.625};
  // Side walls are occupied; only the far end is a frontier.
  const path=planMetricFrontier(grid,start,.25,110);
  expect(path?.distanceM).toBeGreaterThan(95);
  expect(path?.path.every(p=>grid.clear(grid.cell(p)!, .25))).toBe(true);
  expect(planMetricFrontier(grid,start,.25,20)).toBeUndefined();
 });
 it("certifies a disk around every position in a source cell, not just its centre",()=>{
  const square=new MetricOccupancy(.25),disk=new MetricOccupancy(.25,{x:0,z:0},4096,"cell-disk"),w=20,h=20,values=new Float32Array(w*h).fill(-1),c={i:10,j:10};
  values[13*w+13]=0;
  expect(square.replaceRaster(values,w,h,1)).toBe(true);expect(disk.replaceRaster(values,w,h,1)).toBe(true);
  expect(square.clear(c,.55)).toBe(false);expect(disk.clear(c,.55)).toBe(true);
  // The axial cell can intersect the footprint from a source-cell edge.
  values[10*w+13]=0;expect(disk.replaceRaster(values,w,h,2)).toBe(true);expect(disk.clear(c,.55)).toBe(false);
  expect(disk.clear(c,.50)).toBe(false); // tangency counts as blocked
  values[10*w+13]=-1;values[12*w+12]=1;expect(disk.replaceRaster(values,w,h,3)).toBe(true);expect(disk.clear(c,.55)).toBe(false);
 });
 it("projects the actual local posterior into the declared schematic campus frame",()=>{
  const e=createCampusEvidence();e.localRegistration={kind:"launch-area-schematic",x:40,z:50};
  const posterior=new Float32Array(NX*NY);posterior[0]=-.18;posterior[1]=-1;posterior[2]=1;
  const layer=createCampusGroundLayer(e,posterior,12)!;
  expect(layer.revision).toBe(12);
  expect(layer.state(0,0)).toBe("unknown");expect(layer.state(1,0)).toBe("free");
  expect(layer.center({i:1,j:0}).x).toBeCloseTo(40-NX*CELL*SCENE_SCALE/2+1.5*CELL*SCENE_SCALE);
  expect(layer.center({i:1,j:0}).z).toBeCloseTo(50-NY*CELL*SCENE_SCALE/2+.5*CELL*SCENE_SCALE);
  posterior[1]=0;expect(layer.state(1,0)).toBe("free");
  expect(createCampusGroundLayer(createCampusEvidence(),posterior,12)).toBeUndefined();
 });
});
