import type {CampusIndoorMultifloor} from "./campusIndoorMultifloor";
import type {CampusIndoorMission} from "./campusIndoorMission";
import {INDOOR_FLOOR_HEIGHT} from "./campusIndoorWorld";
import type {MetricOccupancy} from "./metricOccupancy";
export type IndoorMapLayer=Readonly<{
 floor:0|1;elevationM:number;kind:"online"|"retrospective";sourceRevision:number;revision:number;
 resolutionM:number;origin:{x:number;z:number};cells:readonly (readonly [number,number,0|1])[];
}>;
/** A floor is a separate 2D observed raster embedded in a known synthetic
 * metric frame. Unknown cells are omitted, not converted to free space.
 * No volumetric occupancy or estimated inter-floor transform is implied. */
export function indoorLayer(m:CampusIndoorMission,preferRefined=false):{meta:Omit<IndoorMapLayer,"cells">;map:MetricOccupancy}{
 const refined=preferRefined&&m.refinementStatus==="accepted"?m.refinedMap:undefined,map=refined??m.map;
 return {meta:{floor:m.world.floor,elevationM:m.world.floor*INDOOR_FLOOR_HEIGHT,kind:refined?"retrospective":"online",sourceRevision:m.map.revision,revision:map.revision,resolutionM:map.resolution,origin:{...map.origin}},map};
}
export function serializeIndoorLayer(m:CampusIndoorMission,preferRefined=false):IndoorMapLayer{
 const {meta,map}=indoorLayer(m,preferRefined);
 const cells:Array<readonly [number,number,0|1]>=[];
 for(const c of map.observed())cells.push([c.cell.i,c.cell.j,c.state==="free"?0:1]);
 return {...meta,cells};
}
export function sharedIndoorMap(run:CampusIndoorMultifloor,preferRefined=false){
 const missions=[run.ground,...(run.upper?[run.upper]:[])],layers=missions.map(m=>serializeIndoorLayer(m,preferRefined));
 return {schema:"pg-indoor-layered-map/1",frame:"synthetic-building-local-x-east-y-up-z-south",units:"m",cellEncoding:"[i,j,0 free / 1 occupied]; absent unknown",floorRegistration:"predefined aligned synthetic transform, not estimated",seed:run.seed,missionStage:run.stage,layers,transfers:run.transfers.map(t=>({...t,estimate:{...t.estimate}}))};
}
