import type {LandingAssessment} from "./landingAssessment";
export const LANDING_RECOVERY_BUDGET_S=2;
export type LandingRecoveryState={usedSeconds:number;active:boolean};
export function createLandingRecovery():LandingRecoveryState{return {usedSeconds:0,active:false};}
/** A stale patch may temporarily brake with zero velocity reference, never
 * descend. Only a new candidate permits resumption; unsafe geometry, contact,
 * invalid timing or exhausted total budget aborts. This is a simulator policy,
 * not a certified physical hover or emergency landing controller. */
export function landingRecoveryDecision(state:LandingRecoveryState,assessment:LandingAssessment|undefined,dt:number,contact:boolean):"continue"|"restart-leg"|"brake"|"abort"{
 if(!Number.isFinite(dt)||dt<=0||!Number.isFinite(state.usedSeconds)||state.usedSeconds<0)return "abort";
 if(assessment?.status==="candidate"){
  const action=state.active?"restart-leg":"continue";state.active=false;return action;
 }
 if(assessment?.reason!=="stale-observations"||contact||state.usedSeconds+dt>LANDING_RECOVERY_BUDGET_S+1e-9)return "abort";
 state.usedSeconds+=dt;state.active=true;return "brake";
}
