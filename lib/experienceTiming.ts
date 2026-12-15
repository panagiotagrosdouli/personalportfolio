// Accelerated presentation only; 1× research mode retains the original clock.
export const CINEMATIC_PREVIEW_TIME_SCALE=3;

/** Give aerial motion a calmer presentation than the 3× ground preview.
 * This changes wall-clock playback only, not the fixed-step physics. */
export const CINEMATIC_FLIGHT_TIME_SCALE=1.5;
export function cinematicFlightScale(automatic:boolean){
 return automatic?CINEMATIC_FLIGHT_TIME_SCALE:1;
}

/** Relative camera tracking follows integrated motion, not requested time.
 * Keep the final camera speed/rotation governor on wall time. */
export function flightTrackingElapsed(wallSeconds:number,integratedSeconds:number){
 const wall=Number.isFinite(wallSeconds)?Math.max(0,wallSeconds):0;
 const integrated=Number.isFinite(integratedSeconds)?Math.max(0,integratedSeconds):0;
 return Math.min(.2,Math.max(wall,integrated));
}

/** Scale simulated elapsed time while leaving each physics integrator's fixed step unchanged. */
export function simulationElapsed(wallElapsedSeconds:number,timeScale:number){
 const elapsed=Number.isFinite(wallElapsedSeconds)?Math.max(0,wallElapsedSeconds):0;
 const scale=Number.isFinite(timeScale)?Math.max(0,timeScale):1;
 return elapsed*scale;
}

/** Bound simulated translation between rendered survey frames, even in accelerated playback.
 * The flight controller still integrates at its fixed physics timestep.
 * Under rendering load the presentation slows rather than jumping ahead. */
export function boundedSurveyElapsed(wallElapsedSeconds:number,timeScale:number){
 return Math.min(.2,simulationElapsed(wallElapsedSeconds,timeScale));
}

/** Handoff after a visible landing hold and four visibly stopped motors.
 * A slow or hidden renderer must not consume the entire presentation in one frame. */
/** The visible aircraft pose must not traverse a long distance between
 * frames. Slow presentation on stalls, but keep the fixed-step integrator. */
export function visibleFlightElapsed(wallElapsedSeconds:number,timeScale:number){
 return Math.min(.12,boundedSurveyElapsed(wallElapsedSeconds,timeScale));
}
export const LANDING_HOLD_SECONDS=.85;
export const LANDING_ROTOR_THRESHOLD_RAD_S=5;
export function landingHoldElapsed(previous:number,visibleFrameSeconds:number){
 return Math.min(LANDING_HOLD_SECONDS,Math.max(0,Number.isFinite(previous)?previous:0)+boundedSurveyElapsed(visibleFrameSeconds,1));
}
export function landingHandoffReady(hold:number,rotorSpeeds:readonly number[]){
 return hold>=LANDING_HOLD_SECONDS&&rotorSpeeds.length===4&&rotorSpeeds.every(speed=>Number.isFinite(speed)&&Math.abs(speed)<=LANDING_ROTOR_THRESHOLD_RAD_S);
}

/** Slow the presentation clock under load; never discard previously accepted work. */
export const MAX_OUTSTANDING_SIM_SECONDS=1;
export function acceptSimulationDemand(requested:number,queued:number,inFlight:number){
 return Math.min(Math.max(0,requested),Math.max(0,MAX_OUTSTANDING_SIM_SECONDS-Math.max(0,queued)-Math.max(0,inFlight)));
}

/** Brief visible hold of the final map, independent of simulation time. */
export const SLAM_COMPLETION_HOLD_SECONDS=1.2;
export function completedMapHoldElapsed(previous:number,visibleFrameSeconds:number){
 return Math.min(SLAM_COMPLETION_HOLD_SECONDS,Math.max(0,previous)+Math.min(.25,Math.max(0,Number.isFinite(visibleFrameSeconds)?visibleFrameSeconds:0)));
}

/** First-visit startup wall-clock budget until the observed sensor milestone.
 * Continuous flight thereafter, explicit research and replay are not ended by this guard. */
export const AUTO_PREVIEW_BUDGET_MS=60000;
