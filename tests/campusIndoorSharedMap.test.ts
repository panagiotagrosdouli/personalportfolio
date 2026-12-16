import {describe,it,expect} from "vitest";
import {CampusIndoorMultifloor} from "../lib/campusIndoorMultifloor";
import {CampusIndoorMission} from "../lib/campusIndoorMission";
import {serializeIndoorLayer,sharedIndoorMap} from "../lib/campusIndoorSharedMap";
describe("shared metric indoor map provenance",()=>{
 it("keeps unknown floor and cells absent without fabricating free space",()=>{
  const r=new CampusIndoorMultifloor(),snapshot=sharedIndoorMap(r,true);
  expect(snapshot.layers).toHaveLength(1);expect(snapshot.layers[0].cells).toEqual([]);expect(snapshot.layers[0].revision).toBe(0);
  expect(snapshot.layers[0].kind).toBe("online");
 });
 it("serializes floor elevations separately and preserves the online revision",()=>{
  const r=new CampusIndoorMultifloor();r.upper=new CampusIndoorMission(1,"ideal-buffered");
  r.ground.step();r.upper.step();
  const snapshot=sharedIndoorMap(r),[g,u]=snapshot.layers;
  expect(g.elevationM).toBe(0);expect(u.elevationM).toBe(3.2);
  expect(g.cells.length).toBe(r.ground.map.counts.free+r.ground.map.counts.occupied);
  expect(u.cells.length).toBe(r.upper.map.counts.free+r.upper.map.counts.occupied);
  expect(g.revision).toBe(r.ground.map.revision);expect(u.revision).toBe(r.upper.map.revision);
  expect(serializeIndoorLayer(r.upper,true).kind).toBe("online");
 });
});
