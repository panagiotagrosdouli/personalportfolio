import {CELL,NX,NY,SCENE_SCALE,type CampusEvidence} from "./portfolioSlam";
import {MetricOccupancy} from "./metricOccupancy";
/** Preserve the explicitly schematic launch-area transform. This adapter is
 * a common visual/diagnostic layer only, not a calibrated world registration.
 * Ground posterior snapshots replace prior snapshots after loop correction. */
export function createCampusGroundLayer(evidence:CampusEvidence|undefined,posterior:Float32Array,scans:number){
 const registration=evidence?.localRegistration;
 if(!registration||registration.kind!=="launch-area-schematic"||![registration.x,registration.z].every(Number.isFinite)||!Number.isSafeInteger(scans)||scans<1)return;
 const resolution=CELL*SCENE_SCALE;
 const origin={x:registration.x-NX*resolution/2,z:registration.z-NY*resolution/2};
 if(Math.abs(origin.x)>512||Math.abs(origin.z)>512)return;
 const grid=new MetricOccupancy(resolution,origin);
 return grid.replaceRaster(posterior,NX,NY,scans)?grid:undefined;
}
