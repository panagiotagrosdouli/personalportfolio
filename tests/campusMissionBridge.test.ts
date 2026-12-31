import {describe,it,expect} from "vitest";
import {CampusScaleMission} from "../lib/campusScaleMission";
import {CampusMetricWorld} from "../lib/campusMetricWorld";
import {exteriorIndoorAuthorization,campusChainedEvidence} from "../lib/campusMissionBridge";
import {CampusIndoorMultifloor} from "../lib/campusIndoorMultifloor";
const world=new CampusMetricWorld([{x:-20,z:-30},{x:20,z:-30},{x:20,z:30},{x:-20,z:30}]);
describe("exterior to indoor task authorization",()=>{
 it("does not grant access on startup, aerial-only completion or an exterior hold",()=>{
  const m=new CampusScaleMission(world,"cooperative");
  const s=m.summary();expect(exteriorIndoorAuthorization(s)).toBeNull();
  expect(exteriorIndoorAuthorization({...s,stage:"hold"})).toBeNull();
  expect(exteriorIndoorAuthorization({...s,mode:"aerial",stage:"reference-complete",aerialVerified:true})).toBeNull();
 });
 it("requires coherent handoff receipts, and does not invent a spatial transform",()=>{
  const s=new CampusScaleMission(world).summary();
  const a={schema:"pg-campus-handoff/1" as const,frame:"ece-local-metric-xz" as const,from:"uav" as const,to:"ugv" as const,seconds:10,revision:12,observations:100,uncertaintyM:.1};
  const g={...a,from:"ugv" as const,to:"humanoid" as const,seconds:20,revision:24,observations:24};
  const complete={...s,stage:"reference-complete" as const,seconds:30,aerialVerified:true,groundReturned:true,aerialScans:12,pointVoxels:100,mapRevision:24,groundScans:24,groundUncertaintyM:.1,humanoidDistanceM:2.16,handoffs:[a,g]};
  const source=exteriorIndoorAuthorization(complete);expect(source?.spatialTransform).toBeNull();
  expect(exteriorIndoorAuthorization({...complete,mapRevision:25})).toBeNull();
  expect(exteriorIndoorAuthorization({...complete,groundContacts:1})).toBeNull();
  for(const invalid of [{...complete,seconds:NaN},{...complete,humanoidDistanceM:Infinity},{...complete,handoffs:[a,{...g,seconds:NaN}]},{...complete,handoffs:[{...a,seconds:-1},g]},{...complete,handoffs:[a,{...g,uncertaintyM:NaN}]},{...complete,handoffs:[a,{...g,uncertaintyM:.2}]},{...complete,handoffs:[a,{...g,observations:23}]},{...complete,handoffs:[a,a,g]}]){
   expect(exteriorIndoorAuthorization(invalid)).toBeNull();
  }
  if(source)expect(campusChainedEvidence(source,new CampusIndoorMultifloor(),[]).stage).toBe("indoor-mapping");
 });
});
