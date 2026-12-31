import {describe,it,expect} from "vitest";
import {CampusIndoorMultifloor,indoorLiftGate} from "../lib/campusIndoorMultifloor";
import {CampusIndoorMission} from "../lib/campusIndoorMission";
describe("synthetic floor transport",()=>{
 it("does not authorize an unobserved starting map",()=>{
  const m=new CampusIndoorMultifloor();expect(indoorLiftGate(m.ground)).toBe(false);expect(m.upper).toBeUndefined();expect(m.position.y).toBe(0);
 });
 it("copies the carried estimate and covariance, not the actual position",()=>{
  const g=new CampusIndoorMission(0,"estimated-fine-multiloop"),l=g.localization!;
  const estimate={...l.estimate,x:l.estimate.x+1},covariance=l.filter.covariance.map(r=>[...r]);
  const upper=new CampusIndoorMission(1,"estimated-fine-multiloop",6109,{actual:g.actualPosition,actualHeading:g.actualHeading,estimate,covariance});
  expect(upper.localization?.estimate).toEqual(estimate);expect(upper.position).not.toEqual(upper.actualPosition);expect(upper.map.revision).toBe(0);
  expect(upper.localization?.filter.covariance).toEqual(covariance);expect(upper.localization?.filter.covariance).not.toBe(covariance);
 });
 it("keeps ground evidence during the vertical service and preserves planar truth",()=>{
  const m=new CampusIndoorMultifloor(6109);
  while(m.stage==="ground"&&m.steps<3500)m.step();
  expect(m.stage).toBe("ascending");
  if(m.stage!=="ascending")return;
  const p=m.position,rev=m.ground.map.revision;
  for(let i=0;i<16;i++){m.step();expect(m.position.x).toBe(p.x);expect(m.position.z).toBe(p.z);expect(m.ground.map.revision).toBe(rev);}
  expect(m.stage).toBe("upper");expect(m.position.y).toBe(3.2);expect(m.upper?.map.revision).toBe(0);expect(m.transfers).toHaveLength(1);
 },30000);
});

it("initializes the furnished reference without bypassing the lift evidence gate",()=>{
 const m=new CampusIndoorMultifloor(6109,undefined,true);
 expect(m.furnished).toBe(true);
 expect(m.ground.world.fixtures).toHaveLength(6);
 expect(m.ground.world.clear(m.ground.world.spawn)).toBe(true);
 expect(indoorLiftGate(m.ground)).toBe(false);
 expect(m.upper).toBeUndefined();
 expect(m.summary().furnished).toBe(true);
});
