export const CINEMATIC_PREVIEW_TIME_SCALE=3.5;

/** Scale simulated elapsed time while leaving each physics integrator's fixed step unchanged. */
export function simulationElapsed(wallElapsedSeconds:number,timeScale:number){
 const elapsed=Number.isFinite(wallElapsedSeconds)?Math.max(0,wallElapsedSeconds):0;
 const scale=Number.isFinite(timeScale)?Math.max(0,timeScale):1;
 return elapsed*scale;
}
