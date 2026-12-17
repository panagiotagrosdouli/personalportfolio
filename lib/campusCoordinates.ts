/** Local tangent-plane approximation retained from the pinned OSM source.
 * Render frame is right-handed: +X east, +Y up, +Z south.
 * ROS ENU is +X east, +Y north, +Z up (REP-103). Neither is a surveyed frame. */
export const CAMPUS_ORIGIN=Object.freeze({longitude:24.91409,latitude:41.13966});
const LAT_METRES=111319.49;
const LON_METRES=LAT_METRES*Math.cos(CAMPUS_ORIGIN.latitude*Math.PI/180);
export type Cartesian3={x:number;y:number;z:number};
export function campusMapPoint(lon:number,lat:number){
 if(![lon,lat].every(Number.isFinite))throw new RangeError("Invalid campus coordinate");
 return {x:(lon-CAMPUS_ORIGIN.longitude)*LON_METRES,z:-(lat-CAMPUS_ORIGIN.latitude)*LAT_METRES};
}
export function renderToEnu(p:Cartesian3):Cartesian3{return {x:p.x,y:-p.z,z:p.y};}
export function enuToRender(p:Cartesian3):Cartesian3{return {x:p.x,y:p.z,z:-p.y};}
