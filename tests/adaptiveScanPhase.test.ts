import {describe,it,expect} from "vitest";
import {adaptiveScanPhase} from "../lib/adaptiveScanPhase";
import {scan,acquireLidar,SLAM_BEAM_COUNT} from "../lib/portfolioSlam";
describe("offline adaptive LiDAR angular lattice",()=>{
 it("selects three interleaved phases only under fresh near-rest veto evidence",()=>{
  const delta=2*Math.PI/180;
  for(let i=0;i<6;i++)expect(adaptiveScanPhase(true,0,0,0,i,180)).toBeCloseTo((i%3+1)*delta/4,12);
  for(const [v,s,y,m] of [[false,0,0,0],[true,4,0,0],[true,0,.2,0],[true,0,0,1],[true,NaN,0,0]] as const)expect(adaptiveScanPhase(v,s,y,m,0,180)).toBe(0);
 });
 it("keeps beam count and explicit beam bearings while changing real ray geometry",()=>{
  const pose={x:100,y:380,a:-1.2},phase=Math.PI/180;
  const base=scan(pose),shifted=scan(pose,undefined,phase);
  expect(scan(pose,undefined,0)).toEqual(base);
  expect(shifted).toHaveLength(SLAM_BEAM_COUNT);
  for(let i=0;i<base.length;i++)expect(shifted[i].a-base[i].a).toBeCloseTo(phase,12);
  expect(shifted.some((b,i)=>Math.abs(b.r-base[i].r)>1e-5)).toBe(true);
  const a=acquireLidar(pose,()=>.5,0,0,undefined,phase);
  expect(a).toHaveLength(SLAM_BEAM_COUNT);
  expect(a.map(b=>b.a)).toEqual(shifted.map(b=>b.a));
  expect(acquireLidar(pose,()=>.5,0,1,undefined,phase)).toEqual([]);
 });
});
