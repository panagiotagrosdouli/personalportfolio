export const CINEMATIC_PREVIEW_TIME_SCALE=3.5;

/** Scale simulated elapsed time while leaving each physics integrator's fixed step unchanged. */
export function simulationElapsed(wallElapsedSeconds:number,timeScale:number){
 const elapsed=Number.isFinite(wallElapsedSeconds)?Math.max(0,wallElapsedSeconds):0;
 const scale=Number.isFinite(timeScale)?Math.max(0,timeScale):1;
 return elapsed*scale;
}

/** Slow the presentation clock under load; never discard previously accepted work. */
export const MAX_OUTSTANDING_SIM_SECONDS=1;
export function acceptSimulationDemand(requested:number,queued:number,inFlight:number){
 return Math.min(Math.max(0,requested),Math.max(0,MAX_OUTSTANDING_SIM_SECONDS-Math.max(0,queued)-Math.max(0,inFlight)));
}
