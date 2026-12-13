/** Offline sensor policy: dither the angular sampling lattice when a recent
 * map-based motion veto coincides with fresh, near-rest motion estimates.
 * Never infer new free space from the choice of angle itself. */
export function adaptiveScanPhase(recentVeto:boolean,speedUnits:number,yawRate:number,missing:number,shiftedScans:number,beamCount:number){
 if(!recentVeto||![speedUnits,yawRate,missing,shiftedScans,beamCount].every(Number.isFinite)||missing!==0||Math.abs(speedUnits)>3||Math.abs(yawRate)>.1||!Number.isSafeInteger(shiftedScans)||shiftedScans<0||!Number.isSafeInteger(beamCount)||beamCount<1)return 0;
 return (shiftedScans%3+1)*Math.PI*2/(4*beamCount);
}
